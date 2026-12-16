/* Synthetic, no backend access. Validate real rescue DOM and storage preservation. */
const assert=require('node:assert/strict'),path=require('node:path');
const engine=process.env.TMT_UI_BROWSER||'chromium';
const ROOT=path.resolve(__dirname,'..'),origin='https://t9a.tmt-pairing.com';
(async()=>{const browser=await require('playwright')[engine].launch({headless:true});try{
 const ctx=await browser.newContext({serviceWorkers:'block'}),unexpected=[],errors=[];
 const prefix='tmt-prod:yvgkebxvexsudifoaeqq:v1:',id='12345678-1234-1234-1234-123456789abc',ns=prefix+'demo:'+'a'.repeat(64)+':',secret='SYNTHETIC-PRIVATE-ACCESS-TEST';
 await ctx.route('**/*',async route=>{
  const u=new URL(route.request().url()),name=u.pathname.slice(1);
  if(u.origin===origin&&['secours.html','secours.js','off05-recovery.js','off07-context.js','off02-storage.js','privacy.html','privacy.css','tmt-logo.webp'].includes(name))return route.fulfill({path:path.join(ROOT,name),contentType:name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':name.endsWith('.webp')?'image/webp':'application/javascript'});
  if(u.origin===origin&&u.pathname==='/favicon.ico')return route.fulfill({status:404,body:''});
  unexpected.push(u.origin+u.pathname);return route.abort();
 });
 await ctx.addInitScript(({prefix,id,ns,secret})=>{
  localStorage.setItem(prefix+'session',JSON.stringify({user:{id},access_token:secret}));
  localStorage.setItem(prefix+'cache:'+id,JSON.stringify({privateData:secret}));
  localStorage.setItem(prefix+'queue:'+id,'{}');
  localStorage.setItem('other-app:session','untouched');
  sessionStorage.setItem(ns+prefix+'session',JSON.stringify({user:{id},access_token:secret}));
  sessionStorage.setItem(ns+'recovery-document',id);
 },{prefix,id,ns,secret});
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(origin+'/secours.html',{waitUntil:'domcontentloaded'});
 const before=await ctx.storageState();
 await page.locator('#inspect').click();
 await page.locator('#result').filter({hasText:'Lecture stable : oui'}).waitFor({timeout:20000});
 const out=await page.locator('#result').textContent();
 assert.match(out,/Stockage persistant\nSessions enregistrées : 1\nCaches de données : 1/);
 assert.match(out,/Onglet courant\nSessions enregistrées : 1\nCaches de données : 0/);
 assert.match(out,/Retour direct 0\.14\.6 : INTERDIT/);
 assert(!out.includes(secret)&&!out.includes(id)&&!out.includes('a'.repeat(64)),'private values leaked');
 assert.deepEqual(await ctx.storageState(),before,'persistent storage changed');
 assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
 await page.addScriptTag({url:origin+'/off02-storage.js'});
 const purge=await page.evaluate(async({prefix,id,ns})=>{
  const other='22345678-1234-1234-1234-123456789abc',a='32345678-1234-1234-1234-123456789abc',b='42345678-1234-1234-1234-123456789abc';
  const session=prefix+'session',previous=localStorage.getItem(session),k=prefix+'cache:'+id,k2=prefix+'cache:'+other;
  const setUser=(storageKey,account)=>localStorage.setItem(storageKey,JSON.stringify({user:{id:account}}));
  const d=window.TMTDurable.create({prefix,storage:localStorage,indexedDB});
  setUser(session,id);await d.checkpoint(id,[k]);const aBefore=await d.inspect(id);
  setUser(session,other);localStorage.setItem(k2,JSON.stringify({fixture:'other-account'}));await d.checkpoint(other,[k2]);const bBefore=await d.inspect(other);
  setUser(session,id);let signedInRejected=false;try{await d.purge(id);}catch{signedInRejected=true;}
  localStorage.removeItem(session);await d.purge(id);setUser(session,id);const aAfter=await d.inspect(id);
  setUser(session,other);const bAfter=await d.inspect(other);
  localStorage.setItem(session,previous);localStorage.removeItem(k2);
  const hostedSession=ns+session,hostedCache=ns+k;setUser(hostedSession,id);localStorage.setItem(hostedCache,JSON.stringify({fixture:'demo-cache'}));
  const da=window.TMTDurable.createHostedDemo({prefix,storage:localStorage,indexedDB,demoToken:'a'.repeat(64),snapshotId:a}),db=window.TMTDurable.createHostedDemo({prefix,storage:localStorage,indexedDB,demoToken:'a'.repeat(64),snapshotId:b});
  await da.checkpoint(id,[k]);await db.checkpoint(id,[k]);const daBefore=await da.inspect(id),dbBefore=await db.inspect(id);
  localStorage.removeItem(hostedSession);await da.purge(id);setUser(hostedSession,id);const daAfter=await da.inspect(id),dbAfter=await db.inspect(id);
  localStorage.removeItem(hostedSession);localStorage.removeItem(hostedCache);
  return {signedInRejected,aBefore:aBefore.length,aAfter:aAfter.length,bBefore:bBefore.length,otherPreserved:JSON.stringify(bBefore)===JSON.stringify(bAfter),daBefore:daBefore.length,daAfter:daAfter.length,dbBefore:dbBefore.length,otherSnapshotPreserved:JSON.stringify(dbBefore)===JSON.stringify(dbAfter),unrelated:localStorage.getItem('other-app:session')};
 },{prefix,id,ns});
 assert.deepEqual(purge,{signedInRejected:true,aBefore:1,aAfter:0,bBefore:1,otherPreserved:true,daBefore:1,daAfter:0,dbBefore:1,otherSnapshotPreserved:true,unrelated:'untouched'});
 // Storage key enumeration order is implementation-defined; compare all names and values in canonical order.
 const canonical=state=>({...state,origins:state.origins.map(o=>({...o,localStorage:[...o.localStorage].sort((a,b)=>a.name.localeCompare(b.name))})).sort((a,b)=>a.origin.localeCompare(b.origin))});
 assert.deepEqual(canonical(await ctx.storageState()),canonical(before),'checkpoint test altered persistent localStorage');
 console.log('PASS LOT2 SCOPED CHECKPOINT CLEANUP',engine);
 const titles={fr:'Confidentialité et données personnelles',en:'Privacy and personal data'};
 for(const lang of ['fr','en','de','it','es','pl']){
  await page.goto(origin+'/privacy.html?lang='+lang,{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('html').getAttribute('lang'),lang);
  assert.equal(await page.locator('article[lang]:visible').count(),1);
  const a=page.locator('#privacy-'+lang);
  assert(await a.isVisible());assert.equal(await a.locator('.pp-number').count(),8);
  assert.equal(await page.locator('.pp-langs a[aria-current=page]').getAttribute('hreflang'),lang);
  assert(await a.locator('.pp-draft').isVisible(),'provisional notice missing');
  assert(await a.locator('a[href="secours.html"]').isVisible());
  if(titles[lang])assert.equal(await a.locator('h1').textContent(),titles[lang]);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
 await ctx.close();console.log('PASS LOT2 LOCAL PRIVACY BROWSER AND SIX NOTICE LANGUAGES',engine);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
