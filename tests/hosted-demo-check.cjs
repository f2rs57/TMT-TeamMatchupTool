/* Hosted demo browser acceptance: real frontend, synthetic REST and auth only.
 * No requests to PREPROD or PROD. Exercises the 20-step guide (steps 3–20) and offline queue replay. */
const {chromium}=require('playwright');
const uiEngine=process.env.TMT_UI_BROWSER||'chromium';
if(!['chromium','firefox','webkit'].includes(uiEngine))throw Error('Unsupported UI browser: '+uiEngine);
const uiBrowser=require('playwright')[uiEngine];
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),HOME='https://t9a.tmt-pairing.com/',API='https://yvgkebxvexsudifoaeqq.supabase.co';
const compareLot4Styles=require('./lot4-style-equivalence.cjs');
async function settleNetwork(page){if(uiEngine!=='webkit'||page.isClosed())return;await page.waitForLoadState('networkidle',{timeout:15000});}
async function settleContext(ctx){if(uiEngine!=='webkit')return;for(const p of ctx.pages())await settleNetwork(p);}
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
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),token='a'.repeat(64),account=id(1),t=id(2),own=id(3),away=id(4),m=id(5);
const player=(side,i)=>({id:id((side===own?10:20)+i),team_id:side,name:(side===own?'A':'B')+i,nickname:(side===own?'A':'B')+i,faction:'Dread Elves',army_list:'4000 - Synthetic test army',army_points:4000,display_order:i});
const ours=Array.from({length:6},(_,i)=>player(own,i)),theirs=Array.from({length:6},(_,i)=>player(away,i));
const row=(p,q,estimate='10',source='player',explosive=false)=>({matchup_id:m,own_team_id:own,opponent_team_id:away,player_id:p.id,opponent_player_id:q.id,estimate,source,explosive,updated_at:'2026-12-13T10:00:00.000Z'});
const estimates=ours.flatMap((p,i)=>theirs.filter((_q,j)=>!(j===0&&(i===0||i===1))).map(q=>row(p,q)));
const tables={t9a_tournaments:[{id:t,name:'Synthetic demo',round_count:1,demo_number:1,tmt_dynamic_demo:true,created_at:'2026-12-13T10:00:00Z'}],t9a_teams:[{id:own,tournament_id:t,name:'Alpha',pairing_enabled:true},{id:away,tournament_id:t,name:'Beta',pairing_enabled:false}],t9a_members:[{id:id(6),team_id:own,user_id:account,player_id:ours[0].id,role:'captain'}],t9a_players:[...ours,...theirs],t9a_rounds:[{tournament_id:t,round_number:1,deployment:'Frontline Clash',primary_objective:'Secure Targets'}],t9a_matchups:[{id:m,tournament_id:t,round_number:1,own_team_id:own,opponent_team_id:away}],t9a_estimates:estimates,'rpc/t9a_list_captains':[{team_id:own,player_id:ours[0].id}],t9a_team_round_scenarios:[]};
(async()=>{
 const browser=await uiBrowser.launch({headless:true}),ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'en-GB',serviceWorkers:'allow',reducedMotion:'reduce'});
 await ctx.addInitScript(()=>{if(window===window.top){const d=Object.getOwnPropertyDescriptor(Navigator.prototype,'serviceWorker');if(d?.configurable)delete Navigator.prototype.serviceWorker;}});
 // Shape-valid mock JWT. All HTTP is intercepted; no real authentication or signing.
 const expires=Math.floor(Date.now()/1000)+3600;
 const jwt=[{alg:'HS256',typ:'JWT'},{sub:account,iss:API+'/auth/v1',exp:expires,role:'authenticated',is_anonymous:true}].map(x=>Buffer.from(JSON.stringify(x)).toString('base64url')).join('.')+'.synthetic-signature';
 let offline=false,signups=0,transition='normal';const writes=[],unexpected=[],errors=[],linkOps=[];
 const routeHandler=async (route,admin=false)=>{
  const req=route.request(),u=new URL(req.url()),method=req.method(),headers={'access-control-allow-origin':req.headers().origin||new URL(HOME).origin,'access-control-allow-headers':req.headers()['access-control-request-headers']||'authorization,apikey,content-type,prefer,range,x-client-info','access-control-allow-methods':'GET,POST,OPTIONS,PATCH','access-control-expose-headers':'content-range','vary':'Origin'};
  const json=(value,status=200)=>route.fulfill({json:value,status,headers});
  if(u.origin===API){
   if(offline)return route.abort('internetdisconnected');
   if(method==='OPTIONS')return route.fulfill({status:204,headers});
   if(u.pathname==='/auth/v1/signup'){signups++;return json({access_token:jwt,refresh_token:'synthetic-refresh',expires_in:3600,expires_at:expires,user:{id:account,is_anonymous:true}});}
   if(u.pathname==='/auth/v1/user')return json({id:account,is_anonymous:true});
   const endpoint=u.pathname.replace(/^\/rest\/v1\//,'');
   if(endpoint==='rpc/tmt_open_count_v162')return json(null);
   if(endpoint==='rpc/t9a_is_admin')return json(admin===true);
   if(admin===true&&['rpc/tmt_demo_list_v14','rpc/tmt_report_list_v14','rpc/t9a_list_invitations'].includes(endpoint))return json([]);
   if(endpoint==='rpc/t9a_create_shared_link'){const b=req.postDataJSON();assert.equal(b.p_team,own);assert.equal(b.p_captain,ours[0].id);linkOps.push('create');return json([{token:'b'.repeat(64)}]);}
   if(endpoint==='rpc/t9a_revoke_shared_link'){assert.equal(req.postDataJSON().p_team,own);linkOps.push('revoke');return json(null);}
   if(endpoint==='rpc/tmt_demo_open_v14'){assert.equal(req.postDataJSON().p_token,token);if(transition==='retired')return json({code:'PT409',message:'New sessions are no longer available for this demo'},409);if(transition==='expired')return json({tournament_id:id(900),team_id:id(901),away_id:id(902)});return json({tournament_id:t,team_id:own,away_id:away});}
   if(endpoint==='rpc/tmt_demo_catalog_v171')return json([{name:'Synthetic demo',team_size:6,token}]);
   if(endpoint==='rpc/tmt_player_estimate_v16'||endpoint==='rpc/tmt_captain_estimate_v16'){
    const b=req.postDataJSON(),p=ours.find(p=>p.id===b.p_player),q=theirs.find(q=>q.id===b.p_opponent),source=endpoint.includes('captain')?'captain':'player';
    assert(p&&q);assert.equal(b.p_matchup,m);assert.equal(source,p.id===ours[0].id?'player':'captain');
    const i=estimates.findIndex(e=>e.player_id===p.id&&e.opponent_player_id===q.id);
    assert.equal(b.p_expected,estimates[i]?.updated_at??null,'optimistic version mismatch');
    const result={...row(p,q,b.p_estimate,source,b.p_explosive),updated_at:new Date(Date.now()+writes.length).toISOString()};
    if(i===-1)estimates.push(result);else estimates[i]=result;writes.push(result);
    return json(result);
   }
   if(method==='POST'&&['t9a_team_round_scenarios','t9a_matchups'].includes(endpoint)){
    const row=req.postDataJSON();assert.equal(row.round_number,2);assert.equal(row.team_id||row.own_team_id,own);
    if(endpoint==='t9a_matchups')assert(tables.t9a_team_round_scenarios.some(r=>r.team_id===own&&r.round_number===2),'scenario must be synced before encounter');
    tables[endpoint].push(row);return json([row]);
   }
   if(method==='GET'&&Object.hasOwn(tables,endpoint)){
    let result=tables[endpoint];for(const [k,v] of u.searchParams)if(v.startsWith('eq.'))result=result.filter(r=>String(r[k])===v.slice(3));return json(result);
   }
   unexpected.push(method+' '+endpoint);return json({message:'Not allowed in test'},403);
  }
  if(u.origin===new URL(HOME).origin&&u.pathname.startsWith(new URL(HOME).pathname)){
   const rel=decodeURIComponent(u.pathname.slice(new URL(HOME).pathname.length))||'index.html',file=path.resolve(ROOT,rel);
   if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){unexpected.push(rel);return route.fulfill({status:404,body:'Missing fixture'});}
   if(rel==='preprod-config.js'){const content=fs.readFileSync(file,'utf8').replace(/base:'[^']*',key:'[^']*',origin:'[^']*'/,"base:'"+API+"',key:'sb_publishable_fake',origin:'https://f2rs57.github.io'");return route.fulfill({body:content,contentType:'application/javascript',headers});}
   return route.fulfill({path:file,headers});
  }
  unexpected.push(u.origin+u.pathname);return route.abort();
 };await ctx.route('**/*',routeHandler);
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack||String(e)));
 const stepRaw=async n=>{await page.waitForFunction(n=>{const e=document.querySelector('.a28-kicker');const m=e?.textContent.match(/(\d+)\s*\/\s*22/);return !!e?.getClientRects().length&&!e.closest('.a28-tip')?.hidden&&Number(m?.[1])===n;},n,{timeout:15000});};
 const step=n=>stepRaw(n>=13?n+2:n);
 const next=()=>page.locator('.a28-foot button.primary').click();
 const cell=(p,q)=>page.locator('.foe[data-tmt-estimate-player="'+p.id+'"][data-tmt-estimate-opponent="'+q.id+'"]');
 const score=v=>page.locator('#scores button').filter({hasText:new RegExp('^'+v+'$')}).click();
 const waitWrites=async n=>{for(let i=0;i<100&&writes.length<n;i++)await page.waitForTimeout(100);assert.equal(writes.length,n);};
 try{
  await page.goto(HOME+'#sandbox='+token,{waitUntil:'domcontentloaded'});
  await page.locator('#demoUnavailable').waitFor({state:'visible'});
  await page.locator('#demoUnavailableText').filter({hasText:'This demo link has been replaced'}).waitFor();
  assert.equal(signups,0,'legacy link must not create a new hosted session');
  assert.equal(writes.length,0);
  await page.evaluate(({token,jwt,account,expires})=>{
    const prefix="tmt-prod:yvgkebxvexsudifoaeqq:v1:";
    const k=prefix+'demo:'+token+':'+prefix+'session';
    sessionStorage.setItem(k,JSON.stringify({access_token:jwt,refresh_token:'synthetic-refresh',expires_at:expires,user:{id:account,is_anonymous:true}}));
  },{token,jwt,account,expires});
  await settleNetwork(page);await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#app').waitFor({state:'visible',timeout:20000});
  await page.locator('#demoUnavailable').waitFor({state:'hidden',timeout:20000});
  if(process.env.TMT_LOT2_TRANSITION_ONLY==='1'){
   // An existing authorised demo must keep its exact data identity on resumption.
   await page.locator('#teamRoster .r35-roster-row').first().waitFor({state:'visible',timeout:20000});
   const before=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.includes(':demo:')&&(k.endsWith('demo-authorized')||k.includes(':cache:')||k.includes(':queue:')||k.includes(':pairing09:'))).map(k=>[k,localStorage.getItem(k)])));
   assert(Object.keys(before).some(k=>k.endsWith('demo-authorized')),'missing saved authorization');assert(Object.keys(before).some(k=>k.includes(':cache:')),'missing saved cache');
   await settleNetwork(page);await page.reload({waitUntil:'domcontentloaded'});await page.locator('#teamRoster .r35-roster-row').first().waitFor({state:'visible',timeout:20000});assert.equal(await page.locator('#teamRoster .r35-roster-row').count(),6);
   // A retired model responds PT409 to a session that was not previously opened.
   const deniedCtx=await browser.newContext({locale:'en-GB',serviceWorkers:'allow'});try{
    await deniedCtx.addInitScript(()=>{if(window===window.top){const d=Object.getOwnPropertyDescriptor(Navigator.prototype,'serviceWorker');if(d?.configurable)delete Navigator.prototype.serviceWorker;}});
    await deniedCtx.route('**/*',routeHandler);
    const denied=await deniedCtx.newPage();denied.on('pageerror',e=>errors.push(String(e)));
    await denied.goto(HOME+'#sandbox='+token,{waitUntil:'domcontentloaded'});await denied.locator('#demoUnavailable').waitFor({state:'visible'});
    await denied.evaluate(({token,jwt,account,expires})=>{const p='tmt-prod:yvgkebxvexsudifoaeqq:v1:';sessionStorage.setItem(p+'demo:'+token+':'+p+'session',JSON.stringify({access_token:jwt,refresh_token:'synthetic-refresh',expires_at:expires,user:{id:account,is_anonymous:true}}));},{token,jwt,account,expires});
    transition='retired';await denied.reload({waitUntil:'domcontentloaded'});await denied.locator('#demoUnavailable').waitFor({state:'visible',timeout:20000});assert(!(await denied.locator('#app').isVisible()));await denied.locator('#demoUnavailableText').filter({hasText:'This older demo no longer accepts new sessions.'}).waitFor({timeout:20000});
    assert.equal(await denied.evaluate(()=>Object.keys(localStorage).filter(k=>k.endsWith('demo-authorized')).length),0);
   }finally{transition='normal';await deniedCtx.close();}
   // Expiration/recreation must never bind old work to a different tournament.
   transition='expired';await settleNetwork(page);await page.reload({waitUntil:'domcontentloaded'});await page.locator('#demoUnavailableText').filter({hasText:'Access denied.'}).waitFor({timeout:20000});assert(!(await page.locator('#app').isVisible()));
   const after=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(before));
   assert.deepEqual(after,before,'existing authorization/cache/queue changed after different identity');
   assert.equal(signups,0);assert.equal(writes.length,0);assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
   console.log('PASS LOT2 TRANSITION browser: same-session resume, retired new session denied, expired identity rejected, existing storage preserved',uiEngine);return;
  }
  // Reopening an existing session must not implicitly start the one-shot guide.
  await page.locator('#teamRoster .r35-roster-row').first().waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#teamRoster .r35-roster-row').count(),6);
  assert.equal(await page.locator('#tabTeam').getAttribute('aria-selected'),'true');
  assert(!(await page.locator('#invites').isVisible()),'demo must not expose real invitations');
  const restart=page.locator('.a28-restart');await restart.waitFor({state:'visible',timeout:20000});
  assert(!(await page.locator('.a28-tip').isVisible()),'restored session unexpectedly launched the guide');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await restart.click();await step(3);assert.equal(signups,0);
  await page.waitForFunction(()=>{const l=document.querySelector('.a28-layer');return l.classList.contains('a58-enter')&&getComputedStyle(l).visibility==='visible'&&l.querySelectorAll('svg>g>rect').length>0;});
  // The animated overlay retains real, viewport-clipped geometry.
  const overlayBounds=await page.locator('.a28-layer').evaluate(l=>{const s=l.querySelector(':scope>svg'),v=s.viewBox.baseVal;return [...s.querySelectorAll(':scope>g>rect')].every(r=>+r.getAttribute('x')>=-.5&&+r.getAttribute('y')>=-.5&&+r.getAttribute('x')+ +r.getAttribute('width')<=v.width+.5&&+r.getAttribute('y')+ +r.getAttribute('height')<=v.height+.5);});assert(overlayBounds,'spotlight must remain within its real viewport');
  await page.emulateMedia({reducedMotion:'reduce'});
  // R52: live targets follow the responsive round layout.
  const roundTarget=()=>page.evaluate(()=>{const t=TMPTour.roundTargets();return {key:t.key,valid:t.els.every(e=>e.parts?e.parts.some(p=>p?.getClientRects().length):e?.getClientRects().length),fallback:t.fallback.map(e=>e?.id)};});
  let rt=await roundTarget();assert(rt.valid);assert.match(rt.key,/wide/);assert(rt.fallback.includes('validateRound'));
  await page.setViewportSize({width:390,height:844});rt=await roundTarget();assert(rt.valid);assert.match(rt.key,/compact/);
  await page.setViewportSize({width:320,height:640});rt=await roundTarget();assert(rt.valid);assert.match(rt.key,/compact/);
  await page.setViewportSize({width:1440,height:900});rt=await roundTarget();assert(rt.valid);assert.match(rt.key,/wide/);
  await next();await step(4);
  await page.setViewportSize({width:390,height:844});await cell(ours[0],theirs[0]).click();await page.locator('#estimateDialog[open]').waitFor();
  await page.waitForFunction(()=>{const a=$('army'),l=document.querySelector('.a28-layer'),svg=l.querySelector(':scope>svg');if(!a||getComputedStyle(l).visibility!=='visible')return false;const b=a.getBoundingClientRect(),v=svg.getBoundingClientRect();return [...svg.querySelectorAll('mask g rect')].some(r=>{const y=+r.getAttribute('y')+v.top,h=+r.getAttribute('height');return y<=b.top+8&&y+h>=Math.min(b.bottom,v.bottom)-8&&h>=Math.min(80,b.height);});});
  await next();await step(5);await page.setViewportSize({width:1440,height:900});
  await page.evaluate(()=>{window.__tmtTestNetworkEvents=[];for(const type of ['online','offline'])window.addEventListener(type,()=>window.__tmtTestNetworkEvents.push({type,online:navigator.onLine}));});
  offline=true;await ctx.setOffline(true);
  await score('14-16');await step(6);assert.equal(writes.length,0,'offline estimate reached backend');
  // The pending value must survive navigation/reconnect through the actual queue.
  await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.includes(':queue:')&&localStorage.getItem(k)?.includes('14-16')));
  offline=false;await ctx.setOffline(false);
  if(uiEngine!=='chromium'){
   await page.waitForFunction(()=>navigator.onLine,{},{timeout:10000});
   const events=await page.evaluate(()=>window.__tmtTestNetworkEvents);console.log('NATIVE NETWORK EVENTS',uiEngine,JSON.stringify(events));
   if(!events.some(e=>e.type==='online')){console.warn('NATIVE ONLINE EVENT NOT OBSERVED: synthetic event for UI qualification only; native reconnect remains unqualified');await page.evaluate(()=>window.dispatchEvent(new Event('online')));}
  }
  await waitWrites(1);
  assert.equal(writes[0].estimate,'14-16');assert.equal(writes[0].source,'player');
  await page.waitForFunction(()=>Object.keys(localStorage).filter(k=>k.includes(':queue:')).every(k=>Object.keys(JSON.parse(localStorage.getItem(k)||'{}')).length===0));
  const toggle=page.locator('#captainSupplement .supplement-toggle');
  if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
  const head=page.locator('[data-supplement-anchor="player:'+ours[1].id+'"]');
  if(await head.getAttribute('aria-expanded')!=='true')await head.click();
  await cell(ours[1],theirs[0]).click();await score('11-13');await step(7);await waitWrites(2);
  assert.equal(writes[1].source,'captain');assert.equal(writes[1].estimate,'11-13');
  if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
  if(await head.getAttribute('aria-expanded')!=='true')await head.click();
  await cell(ours[1],theirs[1]).click();await page.locator('#a14Risk').check();await score('10');await step(8);await waitWrites(3);
  assert.equal(writes[2].explosive,true);
  await page.locator('#matrix').waitFor({state:'visible'});assert.equal(await page.locator('#matrix tbody tr').count(),6);
  // Complete the actual UI guide: no direct mutation of pairing state.
  const riskInside=async selector=>page.locator(selector).evaluateAll(cells=>cells.length>0&&cells.every(c=>{const b=c.getBoundingClientRect(),r=c.querySelector('.a14-risk-label').getBoundingClientRect();return r.top>=b.top-.5&&r.bottom<=b.bottom+.5&&r.left>=b.left-.5&&r.right<=b.right+.5;}));
  assert(await riskInside('#matrix td.a14-risk-cell'),'summary risk within cell');
  await page.waitForFunction(()=>document.querySelector('.a28-layer svg>g[mask] rect'));
  assert.equal(await page.locator('.a28-layer svg>g[mask]').getAttribute('mask'),'url(#a28-cutout)');
  await next();await step(9);
  const board=page.locator('#pairingDialog'),phase=async p=>{await page.waitForFunction(p=>document.getElementById('pairingDialog').dataset.phase===p,p);};
  await phase('def');
  await board.locator('.p-strategies input[value="balanced"]').check();
  await next();await step(10);
  await board.locator('.p-heading-row .p-focus').click();await step(11);
  await next();await step(12);assert.equal(await page.locator('#a28-title').textContent(),'Read the pairing matrix');
  await next();await stepRaw(13);assert.equal(await page.locator('#a28-title').textContent(),'The captain’s star');
  await next();await stepRaw(14);assert.equal(await page.locator('#a28-title').textContent(),'The explosive matchup ±5');
  await next();await step(13);assert.equal(await page.locator('#a28-title').textContent(),'Identify recommended players');
  await next();await step(14);
  const action=board.locator('.pv-action');
  const pick=async (side,index)=>board.locator('.p-pool.'+side+' .p-card[data-pairing-index="'+index+'"]').click();
  const confirm=async()=>{assert(await action.isEnabled(),'selection incomplete');await action.click();};
  let confirmations=0;
  page.on('dialog',async d=>{if(d.type()==='confirm'){confirmations++;await d.accept();}else await d.dismiss();});
  assert(await action.isDisabled());
  await pick('own',0);assert(await action.isDisabled());await pick('away',0);await confirm();
  await phase('offer');await step(15);
  assert(await riskInside('#pairingDialog .p-matrix td.a14-risk-cell'),'pairing risk within cell');
  await page.waitForFunction(()=>document.querySelector('.p-active-board')?.dataset.d16Fit);
  const cardSize=await board.locator('.p-pool.own .p-card').first().boundingBox();
  const poolBefore=await board.locator('.p-pool.own').boundingBox();
  const adviceFonts=()=>board.locator('.p-decision-hints .p-pool-advice strong').first().evaluate(n=>[getComputedStyle(n).fontSize,getComputedStyle(n).lineHeight,getComputedStyle(n.parentElement.querySelector('span')).fontSize]);
  const beforeFonts=await adviceFonts();
  await compareLot4Styles(page,'pairing-offer', ['#pairingDialog .p-decision-hints','#pairingDialog .p-controls','#pairingDialog .p-pool-advice strong','#pairingDialog .p-pool-advice span','#pairingDialog .p-pool.own .p-card','#pairingDialog .p-cycle-icon .p-icon-mobile','#pairingDialog .p-cycle-icon .p-icon-desktop']);
  await auditAccessibility(page,'pairing');
  await pick('own',1);await pick('own',2);await pick('away',1);await pick('away',2);await confirm();
  await phase('accept');await step(16);
  await page.waitForFunction(()=>document.querySelector('.p-active-board')?.dataset.d16Fit);
  await page.waitForFunction(()=>{const h=document.querySelector('#pairingDialog .p-decision-hints');return h&&getComputedStyle(h).overflowY==='hidden'&&h.scrollHeight<=h.clientHeight+1;});
  assert.deepEqual(await adviceFonts(),beforeFonts,'advice font changed across validation');
  const afterSize=await board.locator('.p-pool.own .p-card').first().boundingBox();const poolAfter=await board.locator('.p-pool.own').boundingBox();assert(Math.abs(cardSize.width-afterSize.width)<=1&&Math.abs(cardSize.height-afterSize.height)<=1,'card dimensions changed after attacker confirmation');assert(Math.abs(poolBefore.y-poolAfter.y)<=2,'pool position changed after attacker confirmation');
  await next();await step(17);assert(await action.isDisabled());
  await pick('own',1);await pick('away',1);await confirm();
  await phase('def');await step(18);assert.equal(await board.locator('.p-matrix .p-confirmed').count(),2);
  await next();await step(14);
  await pick('own',2);await pick('away',2);await confirm();await phase('offer');await step(15);
  await pick('own',3);await pick('own',4);await pick('away',3);await pick('away',4);await confirm();await phase('accept');await step(17);
  await pick('own',3);await pick('away',3);await confirm();await phase('done');await step(19);
  assert.equal(confirmations,2);
  assert.equal(await board.locator('.p-result').count(),6);
  assert.equal(await board.locator('.p-matrix .p-confirmed').count(),6);
  const resultRows=await board.locator('.p-result').allTextContents();
  assert.equal(new Set(resultRows.map(r=>r.match(/A\d/)?.[0])).size,6);
  assert.equal(new Set(resultRows.map(r=>r.match(/B\d/)?.[0])).size,6);
  await next();await step(20);
  await page.locator('#a16Guide[open]').waitFor();await next();
  await page.waitForFunction(()=>document.querySelector('.a28-tip')?.hidden===true);
  console.log('PASS guide steps 9–20: six unique matchups and final preparation book');
  // Verify the actual individual estimate badge on mobile.
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>selectWorkspaceTab('estimates'));await page.locator('#captainSupplement .supplement-toggle').waitFor({state:'visible'});if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();if(await head.getAttribute('aria-expanded')!=='true')await head.click();const badge=cell(ours[1],theirs[1]).locator('.mark.a14-risk-cell');await badge.waitFor({state:'visible'});assert(await badge.evaluate(e=>{const b=e.getBoundingClientRect(),s=e.querySelector('.a14-risk-score').getBoundingClientRect(),r=e.querySelector('.a14-risk-label').getBoundingClientRect();return s.top>=b.top-1&&r.bottom<=b.bottom+1&&r.top>=s.bottom-1&&parseFloat(getComputedStyle(e.querySelector('.a14-risk-label')).fontSize)>=10;}),'individual explosive badge must fit');await page.setViewportSize({width:1440,height:900});
  // Actual reload must keep the same session and complete pairing locally.
  await settleNetwork(page);await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#app').waitFor({state:'visible',timeout:20000});
  assert.equal(signups,0,'legacy recovery must not create a new session');
  await page.evaluate(()=>selectWorkspaceTab('pairing'));await phase('done');
  assert.deepEqual(await board.locator('.p-result').allTextContents(),resultRows,'pairing result changed after reload');
  assert.equal(writes.length,3,'pairing must not issue extra estimate writes');
  console.log('PASS guide steps 9–20: two six-player cycles, confirmations, all six unique matchups, guide completion, durable pairing and session after reload');
  // R35: normal tournament, separate fresh contexts, synthetic server only.
  // Never reuse a real account or an actual team link.
  tables.t9a_tournaments[0].demo_number=null;tables.t9a_tournaments[0].tmt_dynamic_demo=false;
  async function normalWorkspace(role,viewport){
   tables.t9a_members=[{id:id(6),team_id:own,user_id:account,player_id:ours[role==='captain'?0:1].id,role}];
   const state={access_token:jwt,refresh_token:'synthetic-refresh',expires_at:expires,user:{id:account,is_anonymous:true}};
   const normal=await browser.newContext({viewport,locale:'en-GB',serviceWorkers:'allow',reducedMotion:'reduce',storageState:{cookies:[],origins:[{origin:new URL(HOME).origin,localStorage:[{name:'tmt-prod:yvgkebxvexsudifoaeqq:v1:session',value:JSON.stringify(state)}]}]}});
   try{
    await normal.addInitScript(()=>{if(window===window.top){const d=Object.getOwnPropertyDescriptor(Navigator.prototype,'serviceWorker');if(d?.configurable)delete Navigator.prototype.serviceWorker;}});
    await normal.route('**/*',routeHandler);
    const p=await normal.newPage();p.on('pageerror',e=>errors.push(e.stack||String(e)));p.on('dialog',d=>d.accept());
    await p.goto(HOME,{waitUntil:'domcontentloaded'});
    await p.locator('#teamRoster .r35-roster-row').first().waitFor({state:'visible',timeout:20000});
    const captain=role==='captain',ids=['tabTeam','tabRound','tabEstimates','tabSummary',...(captain?['tabPairing']:[])];
    assert.deepEqual(await p.locator('#workspaceTabs [role=tab]:visible').evaluateAll(nodes=>nodes.map(n=>n.id)),ids);
    assert.equal(await p.locator('#teamRoster .r35-roster-row').count(),6);
    assert.equal(await p.locator('#teamRoster .r49-access-status').count(),6,'uniform textual access status for all roster cards');
    assert.equal(await p.locator('#teamRoster .r55-own-label').count(),1,'own profile marked for either role');
    assert.equal(await p.locator('#teamRoster .r49-access-mark').count(),0,'no access pictogram');
    assert.equal(await p.locator('#teamOverviewTitle').textContent(),'Alpha');
    assert(!(await p.locator('#workspaceRoundSlot').isVisible()),'round selector must be absent on team');
    assert(await p.locator('#a16GuideButton').isVisible(),'preparation guide must remain accessible');
    assert.equal(await p.locator('#invites').isVisible(),captain,'team access must be captain-only');
    const cardGeometry=await p.evaluate(()=>{const cards=[...document.querySelectorAll('#teamRoster .r35-roster-row')],roster=$('teamRoster').getBoundingClientRect(),inv=$('invites').getBoundingClientRect();return {widths:cards.map(c=>c.getBoundingClientRect().width),heights:cards.map(c=>c.getBoundingClientRect().height),offsets:cards.map(c=>c.querySelector('.tmt-player-name').getBoundingClientRect().left-c.getBoundingClientRect().left),roster:roster.width,inv:inv.width};});
    assert(Math.max(...cardGeometry.widths)-Math.min(...cardGeometry.widths)<=1,'roster widths');
    assert(Math.max(...cardGeometry.heights)-Math.min(...cardGeometry.heights)<=1,'roster heights '+JSON.stringify(cardGeometry));
    assert(Math.max(...cardGeometry.offsets)-Math.min(...cardGeometry.offsets)<=1,'captain star must not shift nickname');
    const cardContent=await p.locator('#teamRoster .r35-roster-row').evaluateAll(cards=>cards.map(c=>{const r=s=>c.querySelector(s).getBoundingClientRect();const button=r('.r35-army-list'),points=r('.r35-roster-detail'),foot=r('.r48-roster-access'),icon=r('.r54-roster-emblem'),name=r('.tmt-player-name');return {gap:foot.top-button.bottom,right:Math.abs(points.right-button.right),iconBefore:icon.right<=name.left,overflow:c.scrollWidth-c.clientWidth};}));
    assert(cardContent.every(c=>c.gap>=10&&c.right<=1&&c.iconBefore&&c.overflow<=1),'roster design B geometry '+JSON.stringify(cardContent));
    if(captain)assert(Math.abs(cardGeometry.roster-cardGeometry.inv)<=2,'team access width');
    await p.locator('#teamRoster .r35-army-list').first().click();await p.locator('#listDialog[open]').waitFor();
    assert.match(await p.locator('#listText').textContent(),/Synthetic test army/);await p.locator('#closeList').click();
    if(captain){
     await p.locator('#inviteTeam').click();await p.locator('#inviteResult').waitFor({state:'visible'});
     assert.equal(new URL(await p.locator('#inviteLink').inputValue()).hash,'#join='+'b'.repeat(64));
     // Exercise combined validation through the regular captain API/IndexedDB path.
     tables.t9a_tournaments[0].round_count=2;
     tables.t9a_rounds.push({tournament_id:t,round_number:2,deployment:null,primary_objective:null});
     await p.evaluate(()=>reload());
     await p.locator('#tabRound').click();
     await p.locator('#nextRound').click();
     assert.equal(await p.locator('#round').inputValue(),'2');
     await p.locator('#opponent').selectOption(away);
     await p.locator('#deploy').selectOption('Bottleneck');
     await p.locator('#primary').selectOption('Secure Targets');
     // R60: a dirty scenario status must not shift any of the three desktop controls.
     const previousViewport=p.viewportSize();await p.setViewportSize({width:1440,height:900});
     const fieldAxes=()=>p.evaluate(()=>['opponent','deploy','primary'].map(id=>{const e=document.getElementById(id);return {field:e.getBoundingClientRect().top,label:e.closest('label').getBoundingClientRect().top};}));
     const assertAxes=async()=>{const v=await fieldAxes();for(const k of ['field','label'])assert(Math.max(...v.map(x=>x[k]))-Math.min(...v.map(x=>x[k]))<=1.5,'round '+k+' axes '+JSON.stringify(v));};
     await assertAxes();
     await p.locator('#validateRound').click();
     await p.waitForFunction(()=>!!match()&&round().deployment==='Bottleneck'&&!pendingContext()&&!roundValidating&&!busy);
     assert.equal(tables.t9a_matchups.filter(r=>r.round_number===2).length,1);
     assert.equal(tables.t9a_team_round_scenarios.filter(r=>r.round_number===2).length,1);
     await assertAxes();await p.setViewportSize(previousViewport);
     await p.locator('#round').selectOption('1');await p.locator('#tabTeam').click();
     tables.t9a_tournaments[0].round_count=1;tables.t9a_rounds.pop();tables.t9a_matchups.pop();tables.t9a_team_round_scenarios.pop();
     await p.evaluate(()=>reload());
    }
    await p.locator('#tabTeam').focus();await p.keyboard.press('ArrowRight');
    await p.locator('#captainControls').waitFor({state:'visible'});
    assert(await p.locator('#workspaceRoundSlot').isVisible());
    assert.equal(await p.locator('#opponent').isDisabled(),!captain);
    assert.equal(await p.locator('#deploy').isDisabled(),!captain);
    assert.equal(await p.locator('#primary').isDisabled(),!captain);
    assert.equal(await p.locator('#playerRoundReadout').isVisible(),!captain);
    for(const s of ['#opponent','#deploy','#primary'])assert.equal(await p.locator(s).isVisible(),captain);
    if(!captain){
     assert.equal(await p.locator('#playerRoundOpponent').textContent(),'Beta');
     assert.equal(await p.locator('#playerRoundDeploy').textContent(),'Frontline Clash');
     assert.equal(await p.locator('#playerRoundPrimary').textContent(),'Secure Targets');
     const roundGrid=await p.locator('.r49-round-grid').evaluate(n=>({columns:getComputedStyle(n).gridTemplateColumns.split(' ').length,viewport:innerWidth,positions:[...n.querySelectorAll('dt')].map(c=>c.getBoundingClientRect().top)}));
     assert.equal(roundGrid.columns,roundGrid.viewport>760?3:1);
     if(roundGrid.columns===3)assert(Math.max(...roundGrid.positions)-Math.min(...roundGrid.positions)<=1,'round information aligned');
     assert(!(await p.locator('#playerRoundPending').isVisible()));
     // Server fixture allocates a round, but does not publish an encounter yet.
     tables.t9a_tournaments[0].round_count=2;
     tables.t9a_rounds.push({tournament_id:t,round_number:2,deployment:null,primary_objective:null});
     await p.evaluate(()=>reload());
     assert.equal(await p.locator('#round option[value="2"]').count(),0);
     assert(!(await p.locator('#nextRound').isVisible()));
     assert(!(await p.locator('#newRoundAlert').isVisible()));
     tables.t9a_matchups.push({id:id(501),tournament_id:t,round_number:2,own_team_id:own,opponent_team_id:away});
     await p.evaluate(()=>reload({quiet:true}));
     await p.locator('#newRoundAlert').waitFor({state:'visible'});
     assert.equal(await p.locator('#newRoundAlertText').textContent(),'New round available: Round no. 2');
     assert.equal(await p.locator('#round').inputValue(),'1','notification never changes current round');
     await p.locator('#openNewRound').click();
     assert.equal(await p.locator('#round').inputValue(),'2');
     assert.equal(await p.locator('#playerRoundOpponent').textContent(),'Beta');
     assert.equal(await p.locator('#playerRoundDeploy').textContent(),'Not set');
     assert.equal(await p.locator('#playerRoundPrimary').textContent(),'Not set');
     assert(await p.locator('#playerRoundPending').isVisible());
     assert(!(await p.locator('#newRoundAlert').isVisible()));
     await p.locator('#round').selectOption('1');
     await p.evaluate(()=>reload());
     assert(!(await p.locator('#newRoundAlert').isVisible()),'acknowledged round does not repeat');
     tables.t9a_tournaments[0].round_count=1;tables.t9a_rounds.pop();tables.t9a_matchups.pop();
     await p.evaluate(()=>reload());
     assert.equal(await p.locator('#playerRoundOpponent').textContent(),'Beta');
    }
    assert(!(await p.locator('#createMatch').isVisible()));
    assert(!(await p.locator('#saveRound').isVisible()));
    assert.equal(await p.locator('#validateRound').isVisible(),captain);
    assert(!(await p.locator('#matrixSection').isVisible()));
    await p.locator('#tabEstimates').click();await p.locator('#entrySection').waitFor({state:'visible'});
    if(!captain)assert(!(await p.locator('#captainSupplement').isVisible()));
    await p.locator('#tabSummary').click();await p.locator('#matrixSection').waitFor({state:'visible'});
    assert.equal(await p.locator('#matrix tbody tr').count(),6);assert(!(await p.locator('#captainControls').isVisible()));
    if(!captain){assert.equal(await p.locator('#matrix .tmt-missing-estimate').count(),0);assert(!(await p.locator('#tabPairing').isVisible()));}
    await p.locator('#tabTeam').click();await p.locator('#teamPanel').waitFor({state:'visible'});
    if(captain){
     assert(await p.locator('#inviteResult').isVisible(),'existing generated link must remain available across tabs');
     await p.locator('#revokeTeam').click();await p.locator('#inviteResult').waitFor({state:'hidden'});
    }
    else assert(!(await p.locator('#invites').isVisible()));
    await compareLot4Styles(p,'team-'+role,['#workspaceTabs .workspace-tab','#profileName .r02-status','#teamRoster .r35-roster-row','#r35TeamAccessHost #teamInvite:not([hidden])','#headerTitle .brand-copy','#headerTitle .tmt-brand-logo']);
    await auditAccessibility(p,'team-'+role);
    const nav=await p.locator('#workspaceTabs').evaluate(n=>({client:n.clientWidth,scroll:n.scrollWidth}));
    assert(nav.scroll<=nav.client+2,'tabs overflow at '+viewport.width+': '+JSON.stringify(nav));
    const rows=await p.locator('#workspaceTabs').evaluate(n=>{const b=n.getBoundingClientRect(),rs=[...n.querySelectorAll('.workspace-tab:not([hidden])')].map(e=>e.getBoundingClientRect());return {wrap:getComputedStyle(n).flexWrap,justify:getComputedStyle(n).justifyContent,lefts:rs.filter((r,i)=>!i||Math.abs(r.top-rs[i-1].top)>2).map(r=>r.left-b.left),heights:rs.map(r=>r.height)};});assert.equal(rows.wrap,'wrap');assert.equal(rows.justify,'flex-start');assert(rows.lefts.every(x=>Math.abs(x)<=2),'tabs must wrap from left '+JSON.stringify(rows));assert(Math.max(...rows.heights)-Math.min(...rows.heights)<=1);
    const localeRules=await p.locator('#workspaceTabs').evaluate(n=>{const root=document.documentElement,old=root.lang,out=[];try{for(const lang of ['fr','en','de','it','es','pl']){root.lang=lang;const cs=getComputedStyle(n),tabs=[...n.querySelectorAll('.workspace-tab:not([hidden])')];out.push({lang,wrap:cs.flexWrap,justify:cs.justifyContent,fonts:tabs.map(e=>getComputedStyle(e).fontSize),overflow:n.scrollWidth-n.clientWidth});}}finally{root.lang=old;}return out;});assert(localeRules.every(r=>r.wrap==='wrap'&&r.justify==='flex-start'&&r.fonts.every(f=>f==='15px')&&r.overflow<=2),'localized tab cascade '+JSON.stringify(localeRules));
    for(const lang of ['fr','de','it','es','pl','en']){await p.evaluate(lang=>localStorage.setItem('tmt-prod:yvgkebxvexsudifoaeqq:v1:ui-language',lang),lang);await settleNetwork(p);await p.reload({waitUntil:'domcontentloaded'});await p.locator('#teamRoster .r35-roster-row').first().waitFor({state:'visible'});const g=await p.locator('#workspaceTabs').evaluate(n=>{const b=n.getBoundingClientRect(),tabs=[...n.querySelectorAll('.workspace-tab:not([hidden])')],rs=tabs.map(e=>e.getBoundingClientRect());return {lang:TMTI18n.lang,overflow:n.scrollWidth-n.clientWidth,labels:tabs.map(e=>e.textContent),lefts:rs.filter((r,i)=>!i||Math.abs(r.top-rs[i-1].top)>2).map(r=>r.left-b.left),font:tabs.map(e=>getComputedStyle(e).fontSize)};});assert.equal(g.lang,lang);assert(g.overflow<=2&&g.lefts.every(v=>Math.abs(v)<=2)&&g.font.every(v=>v==='15px'),'real locale geometry '+JSON.stringify(g));}
    console.log('PASS R35',role,viewport.width,'team roster, army lists, permissions, round, estimates, matrix, navigation');
   }finally{try{await settleContext(normal);}finally{await normal.close();}}
  }
  await normalWorkspace('captain',{width:390,height:844});await normalWorkspace('player',{width:320,height:640});
  // All supported sizes, actual application UI with isolated synthetic team data.
  const savedFormat={players:tables.t9a_players,estimates:tables.t9a_estimates,members:tables.t9a_members};
  try{
   for(const n of [3,4,5,6,8]){
    const a=Array.from({length:n},(_,i)=>player(own,i)),b=Array.from({length:n},(_,i)=>player(away,i));
    tables.t9a_players=[...a,...b];tables.t9a_estimates=a.flatMap(p=>b.map(q=>row(p,q,'10','player',false)));
    tables.t9a_members=[{id:id(6),team_id:own,user_id:account,player_id:a[0].id,role:'captain'}];
    const state={access_token:jwt,refresh_token:'synthetic-refresh',expires_at:expires,user:{id:account,is_anonymous:true}};
    const fc=await browser.newContext({viewport:{width:1440,height:900},locale:'en-GB',serviceWorkers:'allow',reducedMotion:'reduce',storageState:{cookies:[],origins:[{origin:new URL(HOME).origin,localStorage:[{name:'tmt-prod:yvgkebxvexsudifoaeqq:v1:session',value:JSON.stringify(state)}]}]}});
    try{
     await fc.addInitScript(()=>{if(window===window.top){const d=Object.getOwnPropertyDescriptor(Navigator.prototype,'serviceWorker');if(d?.configurable)delete Navigator.prototype.serviceWorker;}});
     await fc.route('**/*',routeHandler);
     const fp=await fc.newPage();fp.on('pageerror',e=>errors.push(e.stack||String(e)));await fp.goto(HOME,{waitUntil:'domcontentloaded'});
     await fp.locator('#teamRoster .r35-roster-row').first().waitFor({state:'visible',timeout:20000});
     assert.equal(await fp.locator('#teamRoster .r35-roster-row').count(),n);
     for(const [width,height] of [[1440,900],[768,1024],[390,844],[320,640]]){
      await fp.setViewportSize({width,height});await fp.locator('#tabSummary').click();await fp.locator('#matrix').waitFor({state:'visible'});
      assert.equal(await fp.locator('#matrix tbody tr').count(),n);assert.equal(await fp.locator('#matrix tbody td').count(),n*n);
      const geometry=await fp.locator('#matrix').evaluate(m=>{const r=m.getBoundingClientRect();return {width:r.width,viewport:innerWidth,rows:[...m.tBodies[0].rows].map(tr=>[...tr.querySelectorAll('td')].map(td=>td.getBoundingClientRect().width))};});
      assert(geometry.rows.every(r=>r.every(w=>w>0)&&Math.max(...r)-Math.min(...r)<=1.5),'matrix cell geometry '+JSON.stringify({n,width,geometry}));
      await fp.locator('#tabPairing').click();await fp.locator('#pairingDialog .p-pool.own .p-card').first().waitFor({state:'visible',timeout:15000});
      assert.equal(await fp.locator('#pairingDialog .p-pool.own .p-card').count(),n);assert.equal(await fp.locator('#pairingDialog .p-pool.away .p-card').count(),n);
      await compareLot4Styles(fp,'pairing-'+n+'-'+width,['#pairingDialog .p-decision-hints','#pairingDialog .p-controls','#pairingDialog .p-pool.own .p-card','#pairingDialog .p-matrix td','#pairingDialog .p-cycle-icon .p-icon-mobile','#pairingDialog .p-cycle-icon .p-icon-desktop']);
      await fp.screenshot({path:'qualification-'+uiEngine+'-'+n+'-'+width+'.png',fullPage:true,animations:'disabled'});
      console.log('PASS FORMAT GEOMETRY',uiEngine,n,width,height);
     }
    }finally{try{await settleContext(fc);}finally{await fc.close();}}
   }
  }finally{tables.t9a_players=savedFormat.players;tables.t9a_estimates=savedFormat.estimates;tables.t9a_members=savedFormat.members;}
  // R36: the actual admin selector must open a local profile, without server access.
  const adminState={access_token:jwt,refresh_token:'synthetic-refresh',expires_at:expires,user:{id:account,is_anonymous:true}};
  const adminCtx=await browser.newContext({viewport:{width:1440,height:900},locale:'en-GB',serviceWorkers:'allow',reducedMotion:'reduce',storageState:{cookies:[],origins:[{origin:new URL(HOME).origin,localStorage:[{name:'tmt-prod:yvgkebxvexsudifoaeqq:v1:session',value:JSON.stringify(adminState)}]}]}});
  try{
   await adminCtx.addInitScript(()=>{if(window===window.top){const d=Object.getOwnPropertyDescriptor(Navigator.prototype,'serviceWorker');if(d?.configurable)delete Navigator.prototype.serviceWorker;}});
   const adminPage=await adminCtx.newPage();adminPage.on('pageerror',e=>errors.push(e.stack||String(e)));
   const previewRequests=[];
   await adminCtx.route('**/*',async route=>{
    if(new URL(route.request().url()).origin===API&&route.request().frame().page()!==adminPage){previewRequests.push(route.request().url());return route.abort();}
    return routeHandler(route,true);
   });
   await adminPage.goto(HOME+'?admin=1',{waitUntil:'domcontentloaded'});
   await adminPage.locator('#adminTabDemos').waitFor({state:'visible',timeout:20000});
   // Header geometry: all desktop controls share one axis; the lock never displaces the chain.
   await adminPage.waitForFunction(()=>document.querySelector('#r02Status .r02-glyph svg')&&document.querySelector('#tmtLangToggle')?.getClientRects().length);
   const headerGeometry=await adminPage.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect(),center=r=>r.y+r.height/2;
    const icon=document.querySelector('#r02Status'),old=icon.dataset.localCache,oldChain=icon.dataset.chainVisible;
    const xy=r=>[r.x+r.width/2,r.y+r.height/2];
    icon.dataset.chainVisible='true';icon.dataset.localCache='false';
    const solo=xy(rect('#r02Status .r02-glyph')),y0=rect('#r02Status .r02-glyph').y,pseudo0=xy(rect('#profileName .r02-pseudo'));
    icon.dataset.localCache='true';
    const combined=xy(rect('#r02Status .r02-glyph')),y1=rect('#r02Status .r02-glyph').y,overlay=xy(rect('#r02Status .r02-cache-lock')),pseudo1=xy(rect('#profileName .r02-pseudo'));
    icon.dataset.chainVisible='false';
    const lock=xy(rect('#r02Status .r02-cache-lock')),pseudo2=xy(rect('#profileName .r02-pseudo'));
    icon.dataset.localCache=old;icon.dataset.chainVisible=oldChain;
    const glyph=rect('#r02Status .r02-glyph'),pseudo=rect('#profileName .r02-pseudo'),refresh=rect('#refresh'),logout=rect('#logout'),lang=rect('#tmtLangToggle');
    return {centers:['#profileIdentity .profile-text','#refresh','#logout','#tmtLangToggle'].map(s=>center(rect(s))),y0,y1,solo,combined,overlay,lock,pseudo0,pseudo1,pseudo2,pseudoAxis:Math.abs(center(glyph)-center(pseudo)),actionGap:logout.left-refresh.right,languageGap:lang.left-logout.right};
   });
   assert(Math.max(...headerGeometry.centers)-Math.min(...headerGeometry.centers)<=2,'header axis '+JSON.stringify(headerGeometry));
   assert(Math.abs(headerGeometry.y0-headerGeometry.y1)<=.1,'status glyph moved '+JSON.stringify(headerGeometry));
   const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=.1);
   assert(near(headerGeometry.solo,headerGeometry.combined)&&near(headerGeometry.solo,headerGeometry.lock),'status centres '+JSON.stringify(headerGeometry));
   assert(near(headerGeometry.pseudo0,headerGeometry.pseudo1)&&near(headerGeometry.pseudo0,headerGeometry.pseudo2),'nickname moved '+JSON.stringify(headerGeometry));
   assert(near(headerGeometry.overlay,headerGeometry.solo.map(v=>v+7)),'45 degree overlay '+JSON.stringify(headerGeometry));
   assert(headerGeometry.pseudoAxis<=1,'nickname and glyph center '+JSON.stringify(headerGeometry));
   assert(Math.abs(headerGeometry.actionGap-headerGeometry.languageGap)<=2,'equal horizontal control gaps '+JSON.stringify(headerGeometry));
   await adminPage.setViewportSize({width:390,height:844});await adminPage.locator('#accountToggle').click();
   const mobileAxis=await adminPage.evaluate(()=>{const cy=s=>{const r=document.querySelector(s).getBoundingClientRect();return r.top+r.height/2;};return {glyph:Math.abs(cy('#r02Status .r02-glyph')-cy('#profileName .r02-pseudo')),controls:Math.abs(cy('#accountToggle')-cy('#tmtLangToggle'))};});assert(mobileAxis.glyph<=1.5&&mobileAxis.controls<=2,'mobile header '+JSON.stringify(mobileAxis));await adminPage.locator('#accountToggle').click();await adminPage.setViewportSize({width:1440,height:900});
   // Clicking the connection status exposes the five existing symbols without changing state.
   // Seed only synthetic Cache Storage entries. No network or real user data.
   const expectedCache=await adminPage.evaluate(async()=>{
    const root=new URL('./',location.href);
    const own=await caches.open('tmt-prod-yvgkebxvexsudifoaeqq-shell-v-r40-test'),foreign=await caches.open('tmt-preprod-shell-v-r40-test');
    await own.put(new URL('test-cache.bin',root),new Response(new Uint8Array(1234)));
    await own.put(new URL('https://f2rs57.github.io/TMT-PREPROD/outside-cache.bin'),new Response(new Uint8Array(777)));
    await foreign.put(new URL('test-cache.bin',root),new Response(new Uint8Array(999)));
    return new TextEncoder().encode(localStorage.getItem(cacheKey())).byteLength;
   });
   await adminPage.locator('#r02Status').click();
   await adminPage.locator('#r02Legend').waitFor({state:'visible'});
   assert.equal(await adminPage.locator('#r02Legend li svg').count(),5);
   assert.match(await adminPage.locator('#r02Legend').textContent(),/Symbol legend/);assert.match(await adminPage.locator('#r02Legend').textContent(),/Locally cached data/);
   await adminPage.locator('#r02CacheSize[data-total-bytes]').waitFor();
   assert.equal(await adminPage.locator('#r02CacheSize').getAttribute('data-asset-bytes'),'1234');
   assert.equal(await adminPage.locator('#r02CacheSize').getAttribute('data-data-bytes'),String(expectedCache));
   assert.equal(await adminPage.locator('#r02CacheSize').getAttribute('data-total-bytes'),String(expectedCache+1234));
   const weights=await adminPage.locator('#r02CacheSize .r40-cache-row').evaluateAll(rows=>rows.map(r=>[...r.children].map(c=>Number(getComputedStyle(c).fontWeight))));
   assert.deepEqual(weights,[[700,700],[400,400],[400,400]],'only cache total should be bold');
   await adminPage.evaluate(async()=>{await caches.delete('tmt-prod-yvgkebxvexsudifoaeqq-shell-v-r40-test');await caches.delete('tmt-preprod-shell-v-r40-test');});
   await adminPage.keyboard.press('Escape');
   assert(!(await adminPage.locator('#r02Legend').isVisible()));
   // A hidden retained login field cannot block an authenticated update.
   assert(await adminPage.evaluate(()=>{const e=$('email');e.value='test@example.invalid';const ok=releaseCanReload();e.value='';return ok;}));
   await adminPage.locator('#refresh').click();await adminPage.locator('#notice').filter({hasText:'Data refreshed.'}).waitFor();
   await adminPage.locator('#adminTabTournaments').click();
   await adminPage.locator('#importTournamentPanel summary').click();
   const importGeometry=await adminPage.evaluate(()=>['#tname','#nround','#teamSize','#importTournamentContent .upload-control'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {h:r.height,b:r.bottom,w:r.width,x:r.left};}));
   assert(importGeometry.every(x=>x.w>0&&x.h>0),'visible import fields');
   assert(Math.max(...importGeometry.map(x=>x.h))-Math.min(...importGeometry.map(x=>x.h))<=1,'import heights '+JSON.stringify(importGeometry));
   const [a,b,c,d]=importGeometry;
   assert(Math.abs(a.b-b.b)<=2&&Math.abs(c.b-d.b)<=2&&c.b>a.b,'import row baselines '+JSON.stringify(importGeometry));
   assert(Math.abs(a.x-c.x)<=2&&Math.abs(b.x-d.x)<=2&&b.x>a.x,'import two columns '+JSON.stringify(importGeometry));
   await adminPage.locator('#importTournamentPanel summary').click();
   await adminPage.locator('#adminTabDemos').click();
   await adminPage.locator('#previewTournament option[value="'+t+'"]').waitFor({state:'attached'});
   await adminPage.locator('#previewTournament').selectOption(t);await adminPage.locator('#previewTeam').selectOption(own);
   const options=await adminPage.locator('#previewPlayer option').allTextContents();
   assert.deepEqual(options.slice(1),ours.map(p=>p.nickname));
   const sizes=await adminPage.evaluate(()=>['#previewTournament','#previewTeam','#previewPlayer','#previewRole','#previewLaunch'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {h:r.height,b:r.bottom};}));
   assert(Math.max(...sizes.map(x=>x.h))-Math.min(...sizes.map(x=>x.h))<=1,'profile control heights '+JSON.stringify(sizes));
   assert(Math.max(...sizes.map(x=>x.b))-Math.min(...sizes.map(x=>x.b))<=2,'profile control axes '+JSON.stringify(sizes));
   const sourceSession=await adminPage.evaluate(()=>localStorage.getItem("tmt-prod:yvgkebxvexsudifoaeqq:v1:"+'session'));
   const originalEstimates=JSON.stringify(estimates);
   const demoId=id(500);
   tables.t9a_tournaments.push({id:demoId,name:'Synthetic hosted copy',round_count:1,demo_number:99,tmt_dynamic_demo:true});
   await adminPage.locator('#refresh').click();
   await adminPage.waitForFunction(id=>data.tournaments.some(t=>t.id===id),demoId);
   assert.equal(await adminPage.locator('#previewTournament option[value="'+demoId+'"]').count(),0);
   assert.equal(await adminPage.locator('#previewTournament option[value="'+t+'"]').count(),1);
   for(const [role,index] of [['captain',0],['player',1],['captain',1],['player',0]]){
    const player=ours[index];
    await adminPage.locator('#previewPlayer').selectOption(player.id);
    assert.equal(await adminPage.locator('#previewRole').inputValue(),index===0?'captain':'player','default follows registered role');
    await adminPage.locator('#previewRole').selectOption(role);
    const opened=adminCtx.waitForEvent('page');await adminPage.locator('#previewLaunch').click();const p=await opened;p.on('pageerror',e=>errors.push(e.stack||String(e)));
    await p.waitForURL(/#admin-preview=/);await p.locator('#teamRoster .r35-roster-row').first().waitFor({state:'visible',timeout:20000});
    assert.equal(await p.locator('#teamOverviewTitle').textContent(),'Alpha');
    const teamAxis=await p.evaluate(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect();const n=rect('#workspaceTabs'),t=rect('#teamPanel'),r=rect('#teamRoster');return {nav:[n.left,n.right],panel:[t.left,t.right],roster:[r.left,r.right],columns:getComputedStyle($('teamRoster')).gridTemplateColumns.split(' ').length};});
    assert(teamAxis.nav.every((x,i)=>Math.abs(x-teamAxis.panel[i])<=2),'team panel axis '+JSON.stringify(teamAxis));
    assert(teamAxis.nav.every((x,i)=>Math.abs(x-teamAxis.roster[i])<=2),'roster axis '+JSON.stringify(teamAxis));
    assert.equal(teamAxis.columns,3,'three roster columns on desktop');
    const starAxes=await p.locator('#teamRoster .captain-star').evaluateAll(nodes=>nodes.map(n=>{const a=n.getBoundingClientRect(),b=n.parentElement.getBoundingClientRect();return Math.abs((a.top+a.bottom-b.top-b.bottom)/2);}));
    assert(starAxes.every(d=>d<=1),'captain star vertical axis '+JSON.stringify(starAxes));
    const info=await p.evaluate(()=>({role:who().role,player:who().player_id,admin:data.admin,local:!!localDemo,opener:!!window.opener,previewKeys:Object.keys(localStorage).filter(k=>k.includes('admin-preview')),seed:sessionStorage.getItem(adminPreviewSeedKey(adminPreviewId))}));
    assert.equal(info.role,role);assert.equal(info.player,player.id);assert.equal(await p.evaluate(()=>isCaptain(roster(context.team).find(x=>x.id===who().player_id))),role==='captain');assert.equal(info.admin,false);assert.equal(info.local,true);assert.equal(info.opener,false);assert.deepEqual(info.previewKeys,[]);
    assert(!info.seed.includes(jwt)&&!info.seed.includes('synthetic-refresh'),'preview seed includes session credentials');
    assert.deepEqual(await p.locator('#workspaceTabs [role=tab]:visible').evaluateAll(nodes=>nodes.map(n=>n.id)),['tabTeam','tabRound','tabEstimates','tabSummary',...(role==='captain'?['tabPairing']:[])]);
    assert.equal(await p.locator('#invites').isVisible(),role==='captain');
    assert(await p.locator('#teamRoster .r35-assigned').filter({hasText:'Access activated'}).count()>=1);
    if(role==='captain'){
     assert(!(await p.locator('#inviteTeam').isDisabled()));assert(!(await p.locator('#revokeTeam').isDisabled()));
     assert(await p.locator('#inviteResult').isVisible());
     const original=await p.locator('#inviteLink').inputValue();assert.equal(new URL(original).hostname,'example.invalid');
      const geometry=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return {create:r('#inviteTeam').bottom,revoke:r('#revokeTeam').bottom,left:r('#inviteTeam').left,roster:r('#teamRoster').left,rosterTop:r('#teamRoster').top,accessBottom:r('#invites').bottom,link:r('#inviteLink').left,linkBottom:r('#inviteLink').bottom,copyBottom:r('#copyLink').bottom};});
      assert(Math.abs(geometry.create-geometry.revoke)<=2,'access action axes '+JSON.stringify(geometry));
      const linkStatusAxis=await p.evaluate(()=>{const a=$('r48LinkStatus').getBoundingClientRect(),b=$('inviteTeam').getBoundingClientRect();return Math.abs((a.top+a.bottom-b.top-b.bottom)/2);});assert(linkStatusAxis<=2,'link status shares action row');
      assert(Math.abs(geometry.left-geometry.roster)<=2&&Math.abs(geometry.link-geometry.roster)<=2,'access left axis '+JSON.stringify(geometry));
      assert(geometry.accessBottom<geometry.rosterTop,'shared access must precede roster');
      assert(Math.abs(geometry.linkBottom-geometry.copyBottom)<=2,'copy action axis '+JSON.stringify(geometry));
      assert(!(await p.locator('#captainPlayer').isVisible()),'assigned captain selector must be hidden');
      assert.equal(await p.locator('#members .row').count(),0,'no duplicate roster');
      assert.equal(await p.locator('#teamRoster .r48-roster-access').count(),6);
      const borders=await p.evaluate(()=>['#teamPanel','#invites'].map(s=>getComputedStyle(document.querySelector(s)).borderBottomWidth));
      assert.deepEqual(borders,['0px','1px']);
     const revokePlayers=p.locator('#teamRoster .r48-revoke-member');
     const count=await revokePlayers.count();assert(count>=2,'two revocable preview players');
     const activeBefore=await p.locator('#teamRoster .r35-assigned').count();
     p.once('dialog',d=>d.dismiss());await revokePlayers.first().click();assert.equal(await revokePlayers.count(),count,'cancel keeps player access');
     p.once('dialog',d=>d.accept());await revokePlayers.first().click();assert.equal(await revokePlayers.count(),count-1,'individual revocation removes only one access');
     assert.equal(await p.locator('#teamRoster .r35-assigned').count(),activeBefore-1);
     assert.equal(await p.locator('#teamRoster .r49-access-status').count(),6);
     assert.equal(await p.locator('#inviteLink').inputValue(),original,'individual revocation preserves common link');
     p.once('dialog',d=>d.accept());await p.locator('#revokeTeam').click();assert(!(await p.locator('#inviteResult').isVisible()));
     assert.equal(await revokePlayers.count(),count-1,'common link revocation preserves individual accesses');
     await p.locator('#inviteTeam').click();assert(await p.locator('#inviteResult').isVisible());
     const regenerated=await p.locator('#inviteLink').inputValue();assert.notEqual(original,regenerated);assert.equal(new URL(regenerated).hostname,'example.invalid');
    }
    await p.locator('#tabRound').click();await p.locator('#captainControls').waitFor({state:'visible'});
    const roundAxis=await p.evaluate(()=>{const n=$('workspaceTabs').getBoundingClientRect(),r=$('captainControls').getBoundingClientRect();return {nav:[n.left,n.right],panel:[r.left,r.right]};});
    assert(roundAxis.nav.every((x,i)=>Math.abs(x-roundAxis.panel[i])<=2),'round panel axis '+JSON.stringify(roundAxis));
    assert.equal(await p.locator('#deploy').inputValue(),'Frontline Clash');
    assert.equal(await p.locator('#deploy').isDisabled(),role==='player');
    assert.equal(await p.locator('#playerRoundReadout').isVisible(),role==='player');
    assert.equal(await p.locator('#deploy').isVisible(),role==='captain');
    if(role==='player')assert.equal(await p.locator('#playerRoundOpponent').textContent(),'Beta');
    if(role==='captain'){
     await p.evaluate(()=>{tour().round_count=3;data.rounds.push({tournament_id:context.t,round_number:2,deployment:null,primary_objective:null},{tournament_id:context.t,round_number:3,deployment:null,primary_objective:null});show();});
     assert.equal(await p.locator('#round option[value="2"]').count(),0);
     p.once('dialog',d=>d.dismiss());await p.locator('#nextRound').click();assert.equal(await p.locator('#round').inputValue(),'1');
     p.once('dialog',d=>{assert.match(d.message(),/reset/i);return d.accept();});await p.locator('#nextRound').click();
     assert.equal(await p.locator('#round').inputValue(),'2');
     assert.match(await p.locator('#roundEncounterTitle').textContent(),/2/);
     assert.equal(await p.locator('#round option[value="3"]').count(),0);
     assert(await p.locator('#nextRound').isDisabled());
     await p.locator('#opponent').selectOption(away);
     assert(await p.locator('#validateRound').isDisabled());
     await p.locator('#deploy').selectOption('Bottleneck');await p.locator('#primary').selectOption('Secure Targets');
     await p.locator('#validateRound').click();
     await p.waitForFunction(()=>!!match()&&round().deployment==='Bottleneck'&&round().primary_objective==='Secure Targets');
     assert.match(await p.locator('#roundValidationStatus').textContent(),/Round validated/);
     assert(!(await p.locator('#round option[value="2"]').isDisabled()));
     await p.locator('#round').selectOption('1');
     await p.locator('#deploy').selectOption('Bottleneck');await p.locator('#validateRound').click();await p.waitForFunction(()=>round().deployment==='Bottleneck');
    }
    await p.locator('#tabEstimates').click();
    const cell=p.locator('.foe[data-tmt-estimate-player="'+player.id+'"][data-tmt-estimate-opponent="'+theirs[0].id+'"]');
    await cell.click();await p.locator('#estimateDialog[open]').waitFor();await p.locator('#scores button').filter({hasText:/^0-3$/}).click();
    await p.waitForFunction(({mid,pid,qid})=>value(mid,pid,qid)==='0-3',{mid:m,pid:player.id,qid:theirs[0].id});
    await settleNetwork(p);await p.reload({waitUntil:'domcontentloaded'});await p.locator('#teamPanel').waitFor({state:'visible',timeout:20000});
    assert.equal(await p.evaluate(({mid,pid,qid})=>value(mid,pid,qid),{mid:m,pid:player.id,qid:theirs[0].id}),'0-3');
    assert.equal(await p.evaluate(()=>round().deployment),role==='captain'?'Bottleneck':'Frontline Clash');
    await settleNetwork(p);await p.close();
   }
   assert.deepEqual(previewRequests,[],'admin previews must never call Supabase');
   assert.equal(JSON.stringify(estimates),originalEstimates,'preview modified source estimates');
   assert.equal(await adminPage.evaluate(()=>localStorage.getItem("tmt-prod:yvgkebxvexsudifoaeqq:v1:"+'session')),sourceSession,'preview altered admin session');
   assert.equal(await adminPage.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.includes('admin-preview')).length),0,'preview seed leaked into parent tab');
   // A copied/expired preview URL has no transferable credentials or source data.
   const missing=await adminCtx.newPage();await missing.goto(HOME+'#admin-preview=12345678-1234-1234-1234-123456789abc');
   await missing.locator('#demoUnavailable').waitFor({state:'visible'});assert.match(await missing.locator('#demoUnavailableText').textContent(),/Preview unavailable/);await settleNetwork(missing);await missing.close();
   assert.deepEqual(previewRequests,[]);
   console.log('PASS R40 source-only selector, role overrides and cache scope/size; matched form geometry; PASS R36 admin profile selector: captain/player, separate tabs, local edits/reload, no server requests, unchanged admin session, absent seed rejected');
  }finally{try{await settleContext(adminCtx);}finally{await adminCtx.close();}}
  assert.deepEqual(linkOps,['create','revoke'],'only the captain may manage the synthetic link');
  assert.equal(writes.length,3,'navigation must not create estimate writes');
  await settleContext(ctx);
  assert.deepEqual(errors,[],'browser errors');assert.deepEqual(unexpected,[],'unexpected requests');
  console.log('PASS hosted demo steps 3–8: personal offline estimate, acknowledged replay, delegated estimate, explosive flag and matrix (synthetic REST)');
 }catch(e){console.error({error:String(e),errors,unexpected,writes,signups,url:page.url(),notice:await page.locator('#notice').textContent().catch(()=>null),demoUnavailable:await page.locator('#demoUnavailableText').textContent().catch(()=>null),step:await page.locator('.a28-kicker').textContent().catch(()=>null),guideState:await page.evaluate(()=>({view:document.body.dataset.workspaceView,triggerHidden:document.getElementById('a16GuideButton')?.hidden,triggerRects:document.getElementById('a16GuideButton')?.getClientRects().length,dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>e.id)})).catch(()=>null)});await page.screenshot({path:'browser-failure-demo.png',fullPage:true}).catch(()=>{});throw e;}finally{await ctx.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
