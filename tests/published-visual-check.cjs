const { chromium, webkit, devices } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

const sites = [
 { id:'prod', url:'https://t9a.tmt-pairing.com/', version:'0.18.9' },
 { id:'preprod', url:'https://f2rs57.github.io/TMT-Preproduction/', version:'0.18.8' }
];
const displays = [
 { id:'desktop', engine:chromium, options:{viewport:{width:1440,height:900}} },
 { id:'android-emule', engine:chromium, options:devices['Pixel 7'] },
 { id:'iphone-emule', engine:webkit, options:devices['iPhone 13'] }
];
const output='recette-visuelle';

async function measure(page) {
 return page.evaluate(() => {
  const box=el=>el.getBoundingClientRect();
  const corners=[...document.querySelectorAll('#tmtViewportCorners > :is(.tl,.tr)')].map(box);
  const icons=[...document.querySelectorAll('main > header :is(.tmt-brand-logo,#tmtLangToggle,#accountToggle,#tmtPublicAdminAccess)')]
   .filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible').map(box);
  const logoNode=document.querySelector('main > header .tmt-brand-logo');
  const logo=logoNode?box(logoNode):{left:0,top:0,height:0};
  const width=document.documentElement.clientWidth;
  const top=Math.min(...icons.map(i=>i.top));
  const right=width-Math.max(...icons.map(i=>i.right));
  const axis=Math.max(...icons.map(i=>Math.abs(i.top+i.height/2-logo.top-logo.height/2)));
  const clearance=Math.min(...corners.flatMap(a=>icons.map(b=>Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom))));
  const probe=document.createElement('div'),wide=document.createElement('div');
  probe.style.cssText='position:absolute;left:100%;top:0;width:80px;height:1px;overflow-x:auto;pointer-events:none';
  wide.style.cssText='width:200px;height:1px';
  probe.append(wide);document.body.append(probe);
  window.scrollTo(50,scrollY);probe.scrollLeft=50;
  const scroll={page:scrollX,nested:probe.scrollLeft};
  probe.remove();window.scrollTo(0,scrollY);
  return { viewport:innerWidth, top, left:logo.left, right, axis, scroll, horizontalOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth, corners:corners.length, icons:icons.length,
   cornerTop:Math.min(...corners.map(c=>c.top)), cornerSide:Math.min(corners[0]?.left??0,innerWidth-(corners[1]?.right??innerWidth)), clearance };
 });
}
async function run(site,display,browser){
 const context=await browser.newContext({...display.options,locale:'en-GB',reducedMotion:'reduce'});
 await context.route(url=>url.hostname.endsWith('.supabase.co'),route=>route.abort());
 const page=await context.newPage();
 const prefix=output+'/'+site.id+'-'+display.id;
 const version=async()=>{
  await page.waitForFunction(v=>document.querySelector('meta[name=tmt-version]')?.content===v,site.version);
 };
 const capture=async (view,checkHeader=false)=>{
  const geometry=await measure(page);
  assert(geometry.horizontalOverflow<=2,'Page overflow in '+view+' '+JSON.stringify(geometry));
  if(checkHeader){
   assert.equal(geometry.scroll.page,0,'document scroll must stay at zero');
   assert.equal(geometry.scroll.nested,50,'internal scrollers must still move');
   assert.equal(geometry.corners,2);
   assert(geometry.icons>=2);
   assert(Math.abs(geometry.left-geometry.top)<=1&&Math.abs(geometry.left-geometry.right)<=1,'Unequal edges '+JSON.stringify(geometry));
   assert(geometry.axis<=2,'Unequal control axes '+JSON.stringify(geometry));
   assert(geometry.cornerTop>=8&&geometry.cornerSide>=8,'Corner too close to screen edge '+JSON.stringify(geometry));
  }
  await page.screenshot({path:prefix+'-'+view+'.png',animations:'disabled'});
  console.log(site.id,display.id,view,JSON.stringify(geometry));
 };
 try{
  await page.goto(site.url,{waitUntil:'domcontentloaded'});
  await page.locator('#publicDemo').waitFor();
  await version();
  await capture('accueil',true);
  await page.locator('#tmtPublicAdminAccess').click();
  await page.locator('#login').waitFor();
  assert(!(await page.locator('#app').isVisible()));
  await capture('connexion',true);
  for(const size of [6,8]){
   await page.goto(site.url+'?offline-entry='+size+'#offline-demo='+size,{waitUntil:'domcontentloaded'});
   await page.locator('#teamRoster .r35-roster-row').first().waitFor();
   await version();
   assert.equal(await page.locator('#teamRoster .r35-roster-row').count(),size);
   if(size===8)await capture('capitaine-8',true);
   await page.locator('#tabSummary').click();
   await page.locator('#matrix').waitFor({state:'visible'});
   assert.equal(await page.locator('#matrix tbody tr').count(),size);
   assert.equal(await page.locator('#matrix tbody tr').first().locator('td,th').count(),size+1);
   await capture('matrice-'+size);
   if(size===8){
    await page.locator('#tabPairing').click();
    await page.getByRole('heading',{name:'Pairing assistant'}).waitFor();
    assert.equal(await page.getByRole('radiogroup',{name:'Pairing strategy'}).getByRole('radio').count(),3);
    await capture('appariement-8');
   }
  }
  await page.goto(site.url+'privacy.html?lang=fr',{waitUntil:'domcontentloaded'});
  await page.locator('#privacy-fr').waitFor({state:'visible'});
  await capture('confidentialite');
 }catch(error){
  await page.screenshot({path:prefix+'-echec.png',animations:'disabled'}).catch(()=>{});
  throw error;
 }finally{await context.close();}
}
(async()=>{
 await fs.mkdir(output,{recursive:true});
 const failures=[];
 for(const display of displays){
  const browser=await display.engine.launch();
  try{
   for(const site of sites)try{await run(site,display,browser);}
   catch(error){failures.push(site.id+' / '+display.id);console.error(site.id,display.id,error);}
  }finally{await browser.close();}
 }
 assert.deepEqual(failures,[]);
})().catch(error=>{console.error(error);process.exitCode=1;});
