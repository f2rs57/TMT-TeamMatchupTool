/* Browser acceptance tests against the exact checked-out PREPROD code.
 * All HTTP requests intercepted; no real backend, account or data. */
const {chromium}=require('playwright');
const uiEngine=process.env.TMT_UI_BROWSER||'chromium';
if(!['chromium','firefox','webkit'].includes(uiEngine))throw Error('Unsupported UI browser: '+uiEngine);
const uiBrowser=require('playwright')[uiEngine];
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),HOME='https://t9a.tmt-pairing.com/',API='https://yvgkebxvexsudifoaeqq.supabase.co';
const compareLot4Styles=require('./lot4-style-equivalence.cjs');
async function checkAccessibleRelationships(page){
 const result=await page.evaluate(()=>{
  const refs=[...document.querySelectorAll('#tmtLangToggle[aria-controls],#a16GuideButton[aria-controls]')].map(e=>{const id=e.getAttribute('aria-controls');const target=document.getElementById(id);return {id,unique:document.querySelectorAll('[id="'+id+'"]').length===1,expectedRole:id==='tmtLangMenu'?'menu':'dialog',role:target?.getAttribute('role')||(target?.tagName==='DIALOG'?'dialog':null),expanded:e.getAttribute('aria-expanded'),shown:target?!(target.hidden||(target.tagName==='DIALOG'&&!target.open)):false};});
  const lum=v=>{const c=v.match(/[\d.]+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const flow=[...document.querySelectorAll('#publicDemo .a30-number')].filter(e=>e.getClientRects().length).map(e=>{const c=getComputedStyle(e);return ratio(c.color,c.backgroundColor);});
  return {refs,flow};
 });
 assert(result.refs.every(r=>r.unique&&r.role===r.expectedRole&&((r.expanded==='true')===r.shown)),'ARIA control relationship '+JSON.stringify(result.refs));
 assert(result.flow.every(r=>r>=4.5),'number contrast '+JSON.stringify(result.flow));
 console.log('PASS MANUAL-TARGET CHECKS',uiEngine,JSON.stringify(result));
}
async function auditAccessibility(page,label){
 await checkAccessibleRelationships(page);
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const result=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),incomplete:r.incomplete.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})),passes:r.passes.length};});
 fs.writeFileSync('accessibility-'+uiEngine+'-'+label+'.json',JSON.stringify(result,null,2));
 console.log('ACCESSIBILITY',uiEngine,label,JSON.stringify({violations:result.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length})),incomplete:result.incomplete.length,passes:result.passes}));
 assert.equal(result.violations.length,0,'WCAG violations '+label+': '+JSON.stringify(result.violations));
 return result;
}
const near=(a,b,tol=1.5)=>assert(Math.abs(a-b)<=tol,JSON.stringify({a,b,tol}));
async function check(browser,width,height){
 const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'allow',locale:'en-GB',reducedMotion:'reduce'});
 // Do not use Playwright's serviceWorkers:block shim in opaque-origin iframes.
 // This suite tests the UI and IndexedDB, not actual service-worker registration.
 await ctx.addInitScript(()=>{if(window===window.top){const proto=Navigator.prototype;const descriptor=Object.getOwnPropertyDescriptor(proto,'serviceWorker');if(descriptor?.configurable)delete proto.serviceWorker;else throw Error('Cannot isolate service-worker API for this test');}});
 const unexpected=[],errors=[],requests=[];
 await ctx.route('**/*',async route=>{
  const u=new URL(route.request().url()),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
  if(u.origin===API){
   requests.push([route.request().method(),u.pathname]);
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(u.pathname==='/auth/v1/token')return route.fulfill({status:400,json:{code:'invalid_credentials',message:'Invalid login credentials'},headers});
   if(u.pathname==='/rest/v1/rpc/tmt_support_count_v163')return route.fulfill({json:true,headers});
   if(u.pathname==='/rest/v1/rpc/tmt_open_count_v162'){
    const body=route.request().postDataJSON();if(route.request().method()!=='POST'||!['home','demo','tournament'].includes(body?.p_category)){unexpected.push('invalid open-count request');return route.fulfill({status:400,json:{message:'Invalid test request'},headers});}
    return route.fulfill({json:true,headers});
   }
   unexpected.push(u.pathname);return route.fulfill({status:403,json:{message:'Blocked by test'},headers});
  }
  if(u.origin===new URL(HOME).origin&&u.pathname.startsWith(new URL(HOME).pathname)){
   const rel=decodeURIComponent(u.pathname.slice(new URL(HOME).pathname.length))||'index.html',file=path.resolve(ROOT,rel);
   if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){unexpected.push(rel);return route.fulfill({status:404,body:'Missing fixture'});}
   if(rel==='preprod-config.js'){
    const content=fs.readFileSync(file,'utf8').replace(/base:'[^']*',key:'[^']*',origin:'[^']*'/,"base:'"+API+"',key:'sb_publishable_fake',origin:'https://f2rs57.github.io'");
    return route.fulfill({body:content,contentType:'application/javascript',headers});
   }
   return route.fulfill({path:file,headers});
  }
  unexpected.push(u.origin+u.pathname);return route.abort();
 });
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack||String(e)));
 try{
  await page.goto(HOME,{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#tmtReleaseLabel').textContent(),'Version Beta 0.18.1');
  assert.equal(await page.evaluate(()=>typeof TMTPreprod),'undefined');
  assert(await page.evaluate(()=>!('serviceWorker' in navigator)),'Service worker API must be disabled only for this UI suite');
  await page.locator('#publicDemo .a27-card').first().waitFor({state:'visible',timeout:15000});
  const cards=page.locator('#publicDemo .a27-card input');
  assert.deepEqual(await cards.evaluateAll(es=>es.map(e=>e.value)),['offline:8','offline:6']);
  for(const size of [6,8])assert(await page.locator('#publicDemo input[value="offline:'+size+'"]').isDisabled(),'Demo requires an active verified SW');
  await page.locator('.a27-status[data-cache-state="unavailable"]').waitFor();
  assert.match(await page.locator('.a27-status').innerText(),/Offline cache unavailable or incomplete/);
  assert(await page.locator('.a27-cache-retry').isVisible());
  assert.equal(await page.locator('.a27-cache-icon svg').count(),1);
  assert.match(await page.locator('#publicDemo .a27-card').first().innerText(),/Fictional data/);
  assert.equal(await page.locator('#publicDemo .a30-flow-step').count(),5);
  await page.locator('.a57-demo-jump').click();
  await page.waitForFunction(()=>{const e=document.getElementById('publicDemoLaunch'),r=e.getBoundingClientRect();return document.activeElement===e&&r.top<innerHeight&&r.bottom>0;});
  assert.equal(await page.locator('#publicDemo .a27-card input:checked').count(),0,'shortcut must not select or launch a demo');
  assert.equal(await page.locator('#publicDemo .a30-preview').count(),5);
  await compareLot4Styles(page,'home-'+width,['#publicDemo .a30-number','#publicDemo .a30-flow-step','#tmtLangToggle','footer.site-brand','#headerTitle .brand-copy','#headerTitle .tmt-brand-logo']);
  await auditAccessibility(page,'home-'+width);
  assert(await page.locator('#tmtPublicAdminAccess').isVisible());
  const layout=await page.locator('#publicDemo .a30-preview').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
  const columns=width>850?4:2;
  for(let i=1;i<columns;i++){near(layout[i].y,layout[0].y);near(layout[i].w,layout[0].w);}
  assert(layout[4].y>layout[3].y);near(layout[4].x,layout[0].x);near(layout[4].w,layout[columns-1].x+layout[columns-1].w-layout[0].x);
  const strategy=page.locator('iframe.a42-real-strategy');await strategy.scrollIntoViewIfNeeded();
  const sf=strategy.contentFrame();await sf.locator('.a15-host').first().waitFor({timeout:15000});assert.equal(await sf.locator('.a15-host').count(),3);
  await page.locator('.r29-strategy-shell[data-ready=true]').waitFor();
  assert.equal(await page.locator('.r29-strategy-fallback .r29-strategy-row').count(),3);
  assert.equal(await sf.locator('.p-strategies input:checked').getAttribute('value'),'balanced');
  const pf=page.locator('iframe.a35-real-pairing');await pf.scrollIntoViewIfNeeded();const pframe=pf.contentFrame();
  await pframe.locator('.p-matrix').waitFor({state:'visible',timeout:15000});
  assert.equal(await pframe.locator('.p-pool.own .p-card').count(),6);
  assert.equal(await pframe.locator('.p-pool.away .p-card').count(),6);
  for(const f of [strategy,pf])assert.equal(await f.getAttribute('sandbox'),'allow-scripts');
  const footer=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};return [rect('#reportBug'),rect('#tmtSupport'),rect('.tmt-community-divider')];});
  for(const r of footer.slice(0,2)){near(r.w,38);near(r.h,38);}near(footer[0].y,footer[1].y);near((footer[0].x+19+footer[1].x+19)/2,footer[2].x+.5);assert(footer[1].x-footer[0].x<=120);
  const footerAxes=await page.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),c=s=>{const b=r(s);return b.left+b.width/2;};return {centers:['footer.site-brand','.footer-flourish','.t9a-footer-banner','.sponsor-footer','.tmt-community-divider','#tmtPrivacyLink'].map(c),partnerGap:r('.sponsor-seal').left-r('.sponsor-logo').right,gaps:[r('.footer-flourish').top-r('.tmt-footer-actions').bottom,r('.t9a-footer-banner').top-r('.footer-flourish').bottom,r('.sponsor-footer').top-r('.t9a-footer-banner').bottom,r('#tmtPrivacyLink').top-r('.sponsor-footer').bottom]};});
  assert(Math.max(...footerAxes.centers)-Math.min(...footerAxes.centers)<=2,'footer central axis '+JSON.stringify(footerAxes));
  assert.equal(await page.locator('.sponsor-divider').count(),0,'no partner divider');assert(footerAxes.partnerGap>=9&&footerAxes.partnerGap<=13,'compact partner lockup '+JSON.stringify(footerAxes));assert(footerAxes.gaps.every(g=>g>=7),'footer spacing and order '+JSON.stringify(footerAxes));
  const buttons=page.locator('#publicDemo .a27-actions > button');assert.equal(await buttons.count(),2);
  const a=await buttons.first().boundingBox(),b=await buttons.nth(1).boundingBox(),status=await page.locator('.a27-status').boundingBox();
  near(a.y,b.y);near(a.width,b.width);near(a.height,b.height);assert(status.y>=a.y+a.height);near(status.x,a.x);near(status.width,b.x+b.width-a.x);
  assert(await buttons.first().isDisabled());assert(await buttons.nth(1).isDisabled());
  await page.locator('.a27-cache-retry').click();await page.locator('.a27-status[data-cache-state="unavailable"]').waitFor();
  assert(await buttons.first().isDisabled());assert(await buttons.nth(1).isDisabled());
  // The actual guide launch/steps 1–2 are exercised below with the real service worker.
  await page.locator('#reportBug').click();await page.locator('#reportDialog[open]').waitFor();assert.equal(await page.locator('#reportDialog .r63-report-contact a').getAttribute('href'),'mailto:f2rs57@gmail.com');await page.keyboard.press('Escape');await page.locator('#reportDialog').waitFor({state:'hidden'});
  await page.locator('#tmtSupport').click();await page.locator('#tmtSupportDialog[open]').waitFor();assert.match(await page.locator('#tmtSupportDialog .tmt-support-paypal').getAttribute('href'),/^https:\/\/paypal\.me\//);await page.locator('#tmtSupportDialog .tmt-support-close').click();
  assert.equal(requests.filter(x=>x[1]==='/rest/v1/rpc/tmt_support_count_v163').length,1);
  // Real IndexedDB journal while the browser is offline; no remote writes.
  await ctx.setOffline(true);
  const durable=await page.evaluate(async()=>{
   const ids=Array.from({length:9},()=>crypto.randomUUID()),[account,matchup_id,own_team_id,opponent_team_id,player_id,opponent_player_id,revision,tournament_id,rev2]=ids;
   const prefix='browser-test:'+crypto.randomUUID()+':',scope='test',opts={prefix,indexedDB,account,scope,isCurrent:()=>true};
   const row={matchup_id,own_team_id,opponent_team_id,player_id,opponent_player_id};
   const key=[matchup_id,player_id,opponent_player_id].join(':'),queue={[key]:{row,value:'14-16',base:null,revision,source:'player',explosive:true}};
   const a=TMTRecovery.create(opts),record=await a.put(queue,'pending',null);await a.close();
   const b=TMTRecovery.create(opts),restored=await b.read();if(restored.hash!==record.hash||restored.queue[key].value!=='14-16'||!restored.queue[key].explosive)throw Error('journal restore');
   let stale=false;try{await b.put({},'settled',null);}catch{stale=true;}if(!stale)throw Error('journal accepted stale revision');
   const uncertain=await b.put(queue,'uncertain',restored,[revision]);if(uncertain.state!=='uncertain')throw Error('uncertain');const settled=await b.put({},'settled',uncertain);if(settled.state!=='settled')throw Error('settled');await b.close();
   const o=TMTContextOps.create(opts),r={tournament_id,team_id:own_team_id,round_number:1},k=TMTContextOps.scenarioKey(r);
   await o.replace(k,null,{kind:'scenario',row:r,value:{deploy:'Frontline Clash',primary:'Secure Targets'},base:null,revision:rev2});await o.close();
   const p=TMTContextOps.create(opts),ops=await p.read();if(ops[k]?.value.primary!=='Secure Targets')throw Error('context restore');await p.replace(k,rev2,null);if(Object.keys(await p.read()).length)throw Error('context deletion');await p.close();
   return true;
  });
  assert(durable);await ctx.setOffline(false);
  await page.locator('#tmtPublicAdminAccess').click();await page.locator('.a30-admin-back').waitFor({state:'visible'});assert(!(await page.locator('#publicDemo').isVisible()));
  const submit=page.locator('#loginSubmit');assert(await submit.isEnabled(),'login submit must be reachable before autofill');
  await submit.click();assert.equal(requests.filter(x=>x[0]==='POST'&&x[1]==='/auth/v1/token').length,0);
  await page.locator('#email').fill('test@example.invalid');await page.locator('#password').fill('synthetic-password');await submit.click();
  await page.locator('#loginFeedback').filter({hasText:/incorrect/i}).waitFor();assert.equal(requests.filter(x=>x[0]==='POST'&&x[1]==='/auth/v1/token').length,1);assert(await submit.isEnabled());
  // Fake newer metadata; no worker is available in this isolated UI suite.
  // Both the foreground refresh and the visible update banner must explain why no reload occurs.
  const newer=url=>url.pathname.endsWith('/release.json');
  await page.route(newer,route=>route.fulfill({json:{schema:1,version:'9.9.9',release:'9.9.9-prod-20261215-r99'}}));
  await page.evaluate(()=>TMTAppUpdate.refresh({}));
  await page.locator('#tmtReleaseUpdate').waitFor({state:'visible'});
  await page.locator('#tmtReleaseFeedback').filter({hasText:/Update not ready yet/}).waitFor();
  await page.locator('#tmtReleaseUpdate').click();
  await page.locator('#tmtReleaseFeedback').filter({hasText:/Update not ready yet/}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('admin'),'1');
  await page.unroute(newer);
  await page.locator('.a30-admin-back').click();await page.locator('#publicDemo .a27-card').first().waitFor({state:'visible'});
  assert.deepEqual(errors,[],'browser errors');assert.deepEqual(unexpected,[],'unexpected requests');
  console.log('PASS',width,height,'catalogue / previews / footer / guide steps 1–2 / support / admin / offline IndexedDB');
 }catch(e){await page.screenshot({path:'browser-failure-'+width+'.png',fullPage:true}).catch(()=>{});console.error({width,errors,unexpected,requests});throw e;}finally{await ctx.close();}
}
// Real service worker on an isolated local test origin; never a real backend.
async function checkPwa(browser){
 const http=require('node:https'), mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon'};
 let origin='',served=0,offline=false;const workerRequests=[];
 const server=http.createServer({key:fs.readFileSync(process.env.TMT_TLS_KEY),cert:fs.readFileSync(process.env.TMT_TLS_CERT)},(req,res)=>{
  try{
   const url=new URL(req.url,origin);if(url.origin!==origin){res.writeHead(403);res.end('External access blocked');return;}
   if(url.pathname.startsWith('/__sw-probe__/')){
    const worker=url.pathname.endsWith('/sw.js');
    res.writeHead(200,{'content-type':worker?'application/javascript':'text/html','cache-control':'no-store'});
    res.end(worker?"self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(new Response('<p>probe-worker</p>',{headers:{'Content-Type':'text/html'}}));});":"<p>probe-server</p>");
    return;
   }
   if(url.pathname==='/__tmt_bootstrap__.html'){
    res.writeHead(200,{'content-type':'text/html','cache-control':'no-store'});
    res.end('<!doctype html><meta charset="utf-8"><p>Bootstrap isolated TMT worker</p>');
    return;
   }
   const rel=decodeURIComponent(url.pathname.slice(1))||'index.html',file=path.resolve(ROOT,rel);
   if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
   served++;if(rel==='sw.js'||rel==='preprod-config.js'||rel==='index.html')workerRequests.push({path:url.pathname+url.search,referer:req.headers.referer||'',cache:req.headers['cache-control']||''});let body=fs.readFileSync(file);
   res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});res.end(body);
  }catch(e){res.writeHead(500);res.end(String(e));}
 });
 server.on('connect',(_req,socket)=>socket.destroy());
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(443,'127.0.0.1',resolve);});
 origin='https://t9a.tmt-pairing.com';
 const ctx=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844},locale:'en-GB',ignoreHTTPSErrors:true});
 const errors=[],unexpected=[];
 ctx.on('page',p=>p.on('console',m=>{if(/Content Security Policy/i.test(m.text()))errors.push(m.text());}));
 try{
  // No Playwright request routing in the PWA suite: it can bypass the active worker.
  // The loopback server also acts as a deny-all proxy for non-local traffic.
  // Independent minimal service-worker probe, same browser and origin.
  // This distinguishes a runner/automation problem from application behavior.
  const probePage=await ctx.newPage();
  const probeURL=origin+'/__sw-probe__/';
  await probePage.goto(probeURL);
  await probePage.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
  await probePage.waitForFunction(async()=>(await navigator.serviceWorker.getRegistration())?.active?.state==='activated');
  await Promise.all([probePage.waitForURL(probeURL+'controlled'),probePage.evaluate(()=>{location.assign('./controlled');})]);
  assert.equal(await probePage.locator('body').innerText(),'probe-worker','Independent worker did not handle a document navigation');
  assert(await probePage.evaluate(()=>!!navigator.serviceWorker.controller),'Independent worker controller absent');
  await probePage.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).unregister();});
  await probePage.close();
  console.log('PASS independent service-worker navigation probe (full Chromium)');
  // Register the exact TMT worker from a minimal bootstrap page. This separates
  // worker startup/lifecycle from all application scripts and opaque preview frames.
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
  ctx.on('serviceworker',w=>console.log('worker event',w.url()));
  await page.goto(origin+'/__tmt_bootstrap__.html',{waitUntil:'domcontentloaded'});
  await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;});
  await page.waitForFunction(async()=>(await navigator.serviceWorker.getRegistration())?.active?.state==='activated',null,{timeout:30000});
  const bootstrap=await page.evaluate(async()=>{
    const r=await navigator.serviceWorker.getRegistration();const names=await caches.keys();
    const counts=await Promise.all(names.map(async n=>[n,(await (await caches.open(n)).keys()).length]));
    return {scope:r.scope,script:r.active.scriptURL,state:r.active.state,cache:counts};
  });
  assert.equal(bootstrap.scope,origin+'/');assert.equal(bootstrap.script,origin+'/sw.js');
  assert.equal(bootstrap.cache.filter(([n])=>n.startsWith('tmt-prod-yvgkebxvexsudifoaeqq-shell-v')).length,1);
  assert.equal(bootstrap.cache.find(([n])=>n.startsWith('tmt-prod-yvgkebxvexsudifoaeqq-shell-v'))[1],64);
  console.log('PASS TMT bootstrap install/activation',bootstrap);

  // The initial document predates activation. A new normal navigation is controlled;
  // CDP reload can bypass the service worker and must not be used to acquire control.
  const controlled=page;
  const initialURL=origin+'/?controlled=1';
  const [initial]=await Promise.all([controlled.waitForResponse(r=>r.url()===initialURL&&r.request().isNavigationRequest()),controlled.waitForURL(initialURL),controlled.evaluate(url=>location.assign(url),initialURL)]);
  assert(initial.fromServiceWorker(),'Normal document navigation must be served by installed worker');
  assert(await controlled.evaluate(()=>!!navigator.serviceWorker.controller),'Normal navigation must be controlled');
  const cache=await controlled.evaluate(async()=>{
   const names=(await caches.keys()).filter(k=>k.startsWith('tmt-prod-yvgkebxvexsudifoaeqq-shell-v'));
   if(names.length!==1)throw Error('Expected exactly one PROD shell: '+names);
   const c=await caches.open(names[0]);return {name:names[0],paths:(await c.keys()).map(r=>new URL(r.url).pathname)};
  });
  assert.equal(cache.paths.length,64);
  await controlled.waitForFunction(()=>[6,8].every(n=>{const e=document.querySelector('#publicDemo input[value="offline:'+n+'"]');return e&&!e.disabled;}),null,{timeout:60000});
  assert(await controlled.evaluate(()=>!!navigator.serviceWorker.controller));
  assert.equal(await controlled.locator('#publicDemo .a27-card').count(),2);
  await controlled.locator('.a27-status[data-cache-state="ready"]').waitFor();
  assert.match(await controlled.locator('.a27-status').innerText(),/Demos available offline/);
  assert.equal(await controlled.locator('.a27-cache-icon svg').count(),1);
  // Real missing cache resource: readiness must become false, then recover.
  const held=await controlled.evaluate(async()=>{
    const c=await caches.open((await caches.keys()).find(k=>k.startsWith('tmt-prod-yvgkebxvexsudifoaeqq-shell-v')));
    const req=(await c.keys()).find(r=>new URL(r.url).pathname.endsWith('/demo.js'));
    const res=await c.match(req),body=Array.from(new Uint8Array(await res.arrayBuffer()));
    const meta={url:req.url,headers:[...res.headers],body};
    await c.delete(req);return meta;
  });
  await controlled.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await controlled.locator('.a27-status[data-cache-state="unavailable"]').waitFor();
  assert(await controlled.locator('#publicDemo input[value="offline:6"]').isDisabled());
  await controlled.evaluate(async m=>{
    const c=await caches.open((await caches.keys()).find(k=>k.startsWith('tmt-prod-yvgkebxvexsudifoaeqq-shell-v')));
    await c.put(m.url,new Response(new Uint8Array(m.body),{headers:m.headers}));
  },held);
  await controlled.locator('.a27-cache-retry').click();
  await controlled.locator('.a27-status[data-cache-state="ready"]').waitFor();
  await controlled.locator('#publicDemo .a27-actions > button').first().click();
  await controlled.locator('.a28-tip').waitFor({state:'visible'});
  assert(await controlled.locator('.a28-foot button.primary').isDisabled());
  await controlled.locator('#publicDemo input[value="offline:6"]').check();
  await controlled.locator('.a28-foot button.primary').click();
  assert.match(await controlled.locator('.a28-kicker').innerText(),/2\s*\/\s*22/);
  await controlled.keyboard.press('Escape');
  assert(!(await controlled.locator('.a28-tip').isVisible()));
  console.log('PASS unified catalogue and real cache ready/unavailable/retry; guide steps 1–2');

  for(const p of ['/index.html','/strategy-preview.html','/pairing-preview.html','/privacy.html','/secours.html','/app.js','/pairing-engine.js','/workspace-r35.css'])assert(cache.paths.includes(p),'Missing '+p);
  offline=true;await ctx.setOffline(true);const before=served;
  const offlineURL=origin+'/?offline=1';const [res]=await Promise.all([controlled.waitForResponse(r=>r.url()===offlineURL&&r.request().isNavigationRequest()),controlled.waitForURL(offlineURL),controlled.evaluate(url=>location.assign(url),offlineURL)]);assert(res.fromServiceWorker(),'Offline shell must come from the service worker');
  await controlled.waitForFunction(()=>!!window.TMTAppUpdate&&!!window.TMTRecovery);
  assert(await controlled.evaluate(()=>!!navigator.serviceWorker.controller&&!navigator.onLine));
  const preview=await ctx.newPage();preview.on('pageerror',e=>errors.push(String(e)));const pr=await preview.goto(origin+'/strategy-preview.html',{waitUntil:'domcontentloaded'});
  assert(pr?.fromServiceWorker(),'Offline strategy preview must come from the service worker');
  await preview.locator('.a15-host').first().waitFor({state:'visible',timeout:15000});
  assert.equal(await preview.locator('.a15-host').count(),3);
  const pair=await ctx.newPage();pair.on('pageerror',e=>errors.push(String(e)));await pair.setViewportSize({width:1440,height:1000});const pp=await pair.goto(origin+'/pairing-preview.html',{waitUntil:'domcontentloaded'});
  assert(pp?.fromServiceWorker(),'Offline pairing preview must come from the service worker');
  await pair.locator('.p-matrix').waitFor({state:'visible',timeout:15000});
  const boardBox=await pair.locator('#pairingDialog .p-active-board').boundingBox(),exitBox=await pair.locator('#pairingDialog .p-active-board > .p-focus-exit').boundingBox();
  assert(boardBox&&exitBox,'fullscreen preview exit must be rendered');
  const topGap=exitBox.y-boardBox.y,rightGap=boardBox.x+boardBox.width-exitBox.x-exitBox.width;
  assert(Math.abs(topGap-rightGap)<=2&&topGap>=7,'fullscreen exit inset '+JSON.stringify({topGap,rightGap}));
  const rescue=await ctx.newPage();rescue.on('pageerror',e=>errors.push(String(e)));
  const rescueResponse=await rescue.goto(origin+'/secours.html',{waitUntil:'domcontentloaded'});
  assert(rescueResponse?.fromServiceWorker(),'Offline recovery page must be cached');
  await rescue.locator('#inspect').click();
  // Strict rescue CSP intentionally disallows eval: poll actual rendered DOM via locator.
  let rescueResult='';
  for(let i=0;i<100;i++){rescueResult=await rescue.locator('#result').textContent();if(rescueResult.includes('Lecture stable :'))break;await rescue.waitForTimeout(100);}
  assert.match(rescueResult,/Lecture stable : oui/,'rescue diagnostic did not finish safely');
  assert.match(rescueResult,/Retour direct 0\.14\.6 : INTERDIT/);
  assert.match(await rescue.locator('#status').textContent(),/Aucune donnée modifiée/);
  await rescue.close();
  // Opaque sandbox frames cannot use the parent worker offline. Require the
  // explicit fallback in both cards, and no broken or less-isolated iframe.
  await controlled.locator('.a34-canvas.a41-strategy-canvas .a34-offline-preview').first().waitFor({state:'visible',timeout:15000});
  await controlled.locator('.a34-canvas.a35-pairing-canvas .a34-offline-preview').first().waitFor({state:'visible',timeout:15000});
  assert.equal(await controlled.locator('iframe.a42-real-strategy,iframe.a35-real-pairing').count(),0);
  assert.equal(served,before,'Offline reload should not reach the local HTTP server');
  assert.deepEqual(errors,[],'PWA page errors');assert.deepEqual(unexpected,[],'Unexpected external requests');
  // Restore native previews on reconnection, with the original sandbox intact.
  offline=false;await ctx.setOffline(false);
  const strategyFrame=controlled.locator('iframe.a42-real-strategy'),pairingFrame=controlled.locator('iframe.a35-real-pairing');
  await strategyFrame.scrollIntoViewIfNeeded();
  await strategyFrame.contentFrame().locator('.a15-host').first().waitFor({state:'visible',timeout:15000});
  await pairingFrame.scrollIntoViewIfNeeded();
  await pairingFrame.contentFrame().locator('.p-matrix').waitFor({state:'visible',timeout:15000});
  for(const f of [strategyFrame,pairingFrame])assert.equal(await f.getAttribute('sandbox'),'allow-scripts');
  console.log('PASS real PWA: 64 entries / offline shell / standalone previews / safe offline fallback / native frames restored online');
 }catch(e){console.error('PWA diagnostic',{origin,served,offline,errors,unexpected,workerRequests});for(const p of ctx.pages())console.error(await p.evaluate(async()=>({url:location.href,controller:!!navigator.serviceWorker.controller,registrations:(await navigator.serviceWorker.getRegistrations()).map(r=>({scope:r.scope,active:r.active?.state,waiting:r.waiting?.state,installing:r.installing?.state})),caches:await caches.keys()})).catch(x=>String(x)));throw e;}finally{await ctx.close();await new Promise(resolve=>server.close(resolve));}
}
(async()=>{
 const failures=[];
 if(!process.argv.includes('--pwa-only')){
  const browser=await uiBrowser.launch({headless:true});
  try{for(const [w,h] of [[1440,900],[768,1024],[390,844],[320,640]]){try{await check(browser,w,h);}catch(e){console.error('FAIL',w,h,e);failures.push(w);}}}finally{await browser.close();}
 }
 if(!process.argv.includes('--ui-only')){
  // Full Chromium (new headless), new browser process; no routed UI contexts.
  const browser=await chromium.launch({channel:'chromium',headless:true,args:['--host-resolver-rules=MAP t9a.tmt-pairing.com 127.0.0.1, MAP * ~NOTFOUND','--ignore-certificate-errors','--no-proxy-server']});
  try{await checkPwa(browser);}catch(e){console.error('FAIL real PWA',e);failures.push('PWA');}finally{await browser.close();}
 }
 if(failures.length)throw Error('Failed checks: '+failures.join(', '));
})().catch(e=>{console.error(e);process.exitCode=1;});
