/* Exact old and candidate runtime bytes, under simulated official HTTPS.
   No real requests: Chromium DNS is restricted to the local fixture. */
const {chromium}=require('playwright'),https=require('node:https'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const HOME='https://t9a.tmt-pairing.com/',oldRoot=process.env.TMT_OLD_ROOT,newRoot=path.resolve(__dirname,'..');
const prefix='tmt-prod:yvgkebxvexsudifoaeqq:v1:',oldRelease=JSON.parse(fs.readFileSync(path.join(oldRoot,'release.json'))).release,nextRelease=JSON.parse(fs.readFileSync(path.join(newRoot,'release.json'))).release;
let root=oldRoot;const traffic=[];const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon'};
const server=https.createServer({key:fs.readFileSync(process.env.TMT_TLS_KEY),cert:fs.readFileSync(process.env.TMT_TLS_CERT)},(req,res)=>{try{
 const u=new URL(req.url,HOME);if(/(?:sw\.js|release\.json|index\.html)$/.test(u.pathname))traffic.push([root===oldRoot?'old':'new',u.pathname+u.search]);if(u.origin!==new URL(HOME).origin||!['GET','HEAD'].includes(req.method)){res.writeHead(403);return res.end();}
 const f=path.resolve(root,decodeURIComponent(u.pathname.slice(1))||'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});res.end(fs.readFileSync(f));
 }catch(e){res.writeHead(500);res.end(String(e));}});
const run=async()=>{await new Promise((ok,no)=>{server.once('error',no);server.listen(8443,'127.0.0.1',ok)});
 const browser=await chromium.launch({channel:'chromium',headless:true,args:['--host-resolver-rules=MAP t9a.tmt-pairing.com 127.0.0.1:8443, MAP * ~NOTFOUND','--ignore-certificate-errors','--no-proxy-server']});
 const ctx=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:'allow',viewport:{width:1440,height:900}});
 await ctx.route('https://yvgkebxvexsudifoaeqq.supabase.co/**',route=>{
  const request=route.request(),url=new URL(request.url());
  const headers={'access-control-allow-origin':new URL(HOME).origin,'access-control-allow-headers':'apikey,authorization,content-type,prefer'};
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname==='/rest/v1/rpc/t9a_is_admin')return route.fulfill({json:true,headers});
  if(url.pathname.startsWith('/rest/v1/'))return route.fulfill({json:[],headers});
  return route.abort();
 });
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
 try{
  await page.goto(HOME+'?admin=1');await page.waitForFunction(()=>window.TMTAppUpdate&&window.TMTRecovery);await page.waitForFunction(async()=>!!navigator.serviceWorker.controller,null,{timeout:60000});
  assert.equal(await page.locator('meta[name=tmt-release]').getAttribute('content'),oldRelease);
  const marker=await page.evaluate(async prefix=>{
    const account=crypto.randomUUID(),scope='migration-test',ids=Array.from({length:6},()=>crypto.randomUUID());
    const [matchup_id,own_team_id,opponent_team_id,player_id,opponent_player_id,revision]=ids,row={matchup_id,own_team_id,opponent_team_id,player_id,opponent_player_id},key=[matchup_id,player_id,opponent_player_id].join(':');
    const queue={[key]:{row,value:'14-16',base:null,revision,source:'player',explosive:true}};
    const journal=TMTRecovery.create({prefix,indexedDB,account,scope,isCurrent:()=>true});const saved=await journal.put(queue,'pending',null);await journal.close();
    localStorage.setItem(prefix+'migration-test-sentinel','keep');localStorage.setItem('t9a-cloud-04:migration-test-sentinel','keep-legacy');localStorage.setItem('tmt-preprod:foreign:migration-test-sentinel','keep-foreign');
    localStorage.setItem(prefix+'ui-language','fr');
    const c=await caches.open('tmt-preprod-shell-v-migration-test');await c.put(new URL('foreign-test',location.href),new Response('keep'));
    const sessionId=crypto.randomUUID();
    const token='e30.'+btoa(JSON.stringify({iss:'https://yvgkebxvexsudifoaeqq.supabase.co/auth/v1',sub:sessionId,exp:Math.floor(Date.now()/1000)+3600})).replace(/=+$/,'')+'.fixture';
    const current={access_token:token,refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:sessionId,is_anonymous:false}};
    storeSession(current);
    return {account,scope,key,hash:saved.hash,sessionId};
  },prefix);
  root=newRoot;
  console.log('before migration',await page.evaluate(()=>({canReload:releaseCanReload(),feedback:document.querySelector('#tmtReleaseFeedback')?.textContent,online:navigator.onLine})));
  await page.evaluate(async()=>{await navigator.serviceWorker.getRegistration().then(r=>r.update());});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:30000});
  console.log('candidate worker waiting');
  await page.evaluate(()=>{void TMTAppUpdate.refresh();});
  await page.waitForFunction(release=>document.querySelector('meta[name=tmt-release]')?.content===release,nextRelease,{timeout:90000});
  await page.waitForFunction(()=>window.TMTAppUpdate&&window.TMTRecovery&&!!navigator.serviceWorker.controller);
  const result=await page.evaluate(async ({prefix,marker})=>{
    const journal=TMTRecovery.create({prefix,indexedDB,account:marker.account,scope:marker.scope,isCurrent:()=>true});const saved=await journal.read();await journal.close();
    const channel=new MessageChannel(),release=await new Promise(resolve=>{channel.port1.onmessage=e=>resolve(e.data.release);navigator.serviceWorker.controller.postMessage({type:'TMT_RELEASE_INFO'},[channel.port2]);});channel.port1.close();
    return {release,sessionId:JSON.parse(localStorage.getItem(prefix+'session'))?.user?.id,hash:saved.hash,estimate:saved.queue[marker.key].value,local:localStorage.getItem(prefix+'migration-test-sentinel'),legacy:localStorage.getItem('t9a-cloud-04:migration-test-sentinel'),foreign:localStorage.getItem('tmt-preprod:foreign:migration-test-sentinel'),language:document.documentElement.lang,caches:await caches.keys()};
  },{prefix,marker});
  assert.equal(result.release,nextRelease);assert.equal(result.sessionId,marker.sessionId);assert.equal(result.hash,marker.hash);assert.equal(result.estimate,'14-16');assert.equal(result.local,'keep');assert.equal(result.legacy,'keep-legacy');assert.equal(result.foreign,'keep-foreign');assert.equal(result.language,'fr');assert(result.caches.includes('tmt-preprod-shell-v-migration-test'));assert(!result.caches.includes('tmt-prod-yvgkebxvexsudifoaeqq-shell-v'+oldRelease));assert.deepEqual(errors,[]);
  console.log('PASS migration',oldRelease,'→',nextRelease,': worker activation, current session, pending IndexedDB journal, language and local/legacy/foreign stores preserved');
 }catch(e){console.error('migration diagnostic', {traffic,errors,state:await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {release:document.querySelector('meta[name=tmt-release]')?.content,canReload:releaseCanReload(),feedback:document.querySelector('#tmtReleaseFeedback')?.textContent,notice:document.querySelector('#notice')?.textContent,active:r?.active?.state,waiting:r?.waiting?.state,installing:r?.installing?.state,caches:await caches.keys(),remote:await fetch('./release.json',{cache:'no-store'}).then(x=>x.json()).catch(String)};}).catch(String)});await page.screenshot({path:'browser-failure-migration.png',fullPage:true}).catch(()=>{});throw e;}finally{await ctx.close();await browser.close();await new Promise(ok=>server.close(ok));}
};run().catch(e=>{console.error(e);process.exitCode=1;});
