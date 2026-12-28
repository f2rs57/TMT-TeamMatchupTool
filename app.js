'use strict';
let nrRefreshTarget=null;
const BASE='https://yvgkebxvexsudifoaeqq.supabase.co';
const KEY='sb_publishable_sy-DKyPfGv_u7l8hyp93yQ_MCwGA46h';
const $=id=>document.getElementById(id), uid=()=>crypto.randomUUID();
const factions=['Beast Herds','Daemon Legions','Dread Elves','Dwarven Holds','Empire of Sonnstahl','Highborn Elves','Infernal Dwarves','Kingdom of Equitaine','Ogre Khans','Orcs and Goblins','Saurian Ancients','Sylvan Elves','Undying Dynasties','Vampire Covenant','Vermin Swarm','Warriors of the Dark Gods'];
const scenarios={deploy:['Frontline Clash','Bottleneck','Spearhead','Encircle','Refused Flank','Assault at First Light'],primary:['Defend our Banners','Divide and Conquer','Breakthrough','Secure Targets','Hold the Centre','Skull of Harald Redstub'],secondary:['Settle the Score','Demonstrate Superiority','Slay the Beast','Assassinate','Capture their Banners','Prove your Worth']};
// Factions displayed in their canonical English form; user data is never passed through UI translation.
const factionLabel=f=>factions.find(x=>x.toLowerCase()===String(f||'').trim().toLowerCase())||f||'—', scenarioLabel=s=>TMTI18n.scenario(s), roleLabel=r=>({captain:TMTI18n.t("Capitaine"),player:TMTI18n.t("Joueur"),admin:TMTI18n.t("Administrateur")}[r]||TMTI18n.t("Profil"));
const prefix='tmt-prod:yvgkebxvexsudifoaeqq:v1:',sessionKey=prefix+'session'; // Legacy shared storage is deliberately left untouched; no automatic attribution.
const prodHost=()=>(location.origin==='https://f2rs57.github.io'&&location.pathname.startsWith('/TMT-TeamMatchupTool/'))||(location.origin==='https://t9a.tmt-pairing.com'&&['/','/index.html'].includes(location.pathname));
const roundDrafts=new Map();
let roundValidating=false;
let ctxStore=null,ctxOps={},ctxBlocked=false,ctxFlushing=false,ctxFailed=false;
const ctxConflicts=new Set();
const scenarioRow=()=>({tournament_id:context.t,team_id:context.team,round_number:+context.r});
const scenarioOpKey=()=>TMTContextOps.scenarioKey(scenarioRow());
const scenarioOp=()=>ctxOps[scenarioOpKey()];
const serverScenario=r=>data?.teamScenarios?.find(x=>x.team_id===r.team_id&&x.round_number===r.round_number)||null;
const scenarioValue=r=>r?roundValues(r):null;
const pendingContext=()=>Object.keys(ctxOps).length;
function contextAllowed(o,cache=data){return TMTContextOps.permitted(o,cache,session?.user?.id,recoveryDemo);}
function allContextMatches(cache=data){const list=cache?.matches||[];return [...list,...Object.values(ctxOps).filter(o=>o.kind==='match'&&contextAllowed(o,cache)&&!list.some(m=>m.id===o.row.id||TMTContextOps.matchKey(m)===TMTContextOps.matchKey(o.row))).map(o=>o.row)];}
function recoveryCache(cache=data){return cache?{...cache,matches:allContextMatches(cache)}:cache;}
async function initContextOps(account){ctxStore=null;ctxOps={};ctxBlocked=false;ctxFailed=false;ctxConflicts.clear();try{const scope=recoveryScope;ctxStore=TMTContextOps.create({prefix,indexedDB:window.indexedDB,account,scope,isCurrent:()=>recoveryCurrent(account)&&scope===recoveryScope});ctxOps=await ctxStore.read();}catch(e){ctxBlocked=true;console.warn('Context storage unavailable',e?.name||'Error');}}
async function editContextOp(k,op,expected){if(!ctxStore||ctxBlocked||recoveryBlocked||!navigator.locks)throw Error(recoveryMessage());const store=ctxStore;return navigator.locks.request(prefix+'context-ops:'+session.user.id+':'+recoveryScope,async()=>{if(store!==ctxStore)throw Error('Context changed');ctxOps=await store.replace(k,expected,op);ctxConflicts.delete(k);});}
async function syncContextOps(){if(localDemo||!session||matrixMode||!online||!navigator.onLine||ctxBlocked||recoveryBlocked||demoDenied()||ctxFlushing||!ctxStore)return;const store=ctxStore,account=session.user.id;ctxFlushing=true;ctxFailed=false;refreshOff01();try{await navigator.locks.request(prefix+'context-ops:'+account+':'+recoveryScope,async()=>{ctxOps=await store.read();for(const [k,entry] of Object.entries(ctxOps)){let o=entry;if(store!==ctxStore||!recoveryCurrent(account))throw Error('Context changed');if(!contextAllowed(o)){ctxConflicts.add(k);continue;}const r=o.row;let saved=null;
 if(o.kind==='match'){if(ctxOps[TMTContextOps.scenarioKey({tournament_id:r.tournament_id,team_id:r.own_team_id,round_number:r.round_number})])continue;const f={tournament_id:eq(r.tournament_id),own_team_id:eq(r.own_team_id),opponent_team_id:eq(r.opponent_team_id),round_number:eq(r.round_number)};const existing=(await api(query('t9a_matchups',f)))[0];if(existing){if(existing.id!==r.id){ctxConflicts.add(k);continue;}saved=existing;}else{try{const result=await api('t9a_matchups','POST',r,'return=representation');saved=result?.[0];}catch(e){if(e.code==='23505'){ctxConflicts.add(k);continue;}throw e;}}if(!saved||saved.id!==r.id||TMTContextOps.matchKey(saved)!==k)throw Error('Encounter not confirmed');data.matches=[...data.matches.filter(m=>m.id!==saved.id),saved];}
 else {const f={team_id:eq(r.team_id),round_number:eq(r.round_number)},current=(await api(query('t9a_team_round_scenarios',f)))[0]||null;const currentValue=scenarioValue(current);if(TMTContextOps.sameScenario(currentValue,o.value))saved=current;else if(o.attempted||!TMTContextOps.sameScenario(currentValue,o.base)){ctxConflicts.add(k);continue;}else{o={...o,attempted:true,revision:uid()};ctxOps=await store.replace(k,entry.revision,o);const body={deployment:o.value.deploy,primary_objective:o.value.primary};try{const changed=current?await api(query('t9a_team_round_scenarios',{...f,deployment:eq(current.deployment),primary_objective:eq(current.primary_objective)}),'PATCH',body,'return=representation'):await api('t9a_team_round_scenarios','POST',{team_id:r.team_id,round_number:r.round_number,...body},'return=representation');saved=changed?.[0];}catch(e){if(e.code==='23505'){ctxConflicts.add(k);continue;}throw e;}if(!saved){ctxConflicts.add(k);continue;}}if(saved.team_id!==r.team_id||saved.round_number!==r.round_number||!TMTContextOps.sameScenario(scenarioValue(saved),o.value))throw Error('Scenario not confirmed');data.teamScenarios=[...(data.teamScenarios||[]).filter(x=>x.team_id!==saved.team_id||x.round_number!==saved.round_number),saved];}
 write(cacheKey(),data);ctxOps=await store.replace(k,o.revision,null);ctxConflicts.delete(k);
 }});}catch(e){ctxFailed=true;if(!e.status)online=false;notify(TMTI18n.t('Envoi en attente : ')+e.message);}finally{ctxFlushing=false;refreshOff01();}}

const roundKey=()=>context.t+':'+context.team+':'+context.r;
function roundValues(r){return {deploy:r?.deployment||'',primary:r?.primary_objective||''};}
function draftRound(){const k=roundKey();if(!roundDrafts.has(k))roundDrafts.set(k,roundValues(round()));return roundDrafts.get(k);}
function readRoundForm(){const d=draftRound();for(const k of ['deploy','primary'])d[k]=$(k).value;return d;}
function renderRound(){const r=round(),d=roundDrafts.get(roundKey())||roundValues(r),editable=!!(r&&!data.admin&&who()?.role==='captain'&&!matrixMode&&(localDemo||data.teamScenariosAvailable)&&!scenarioBusy&&!ctxBlocked&&!recoveryBlocked);for(const k of ['deploy','primary']){const list=scenarios[k],v=d[k]||'';options(k,[...new Set([...list,...(v?[v]:[])])].map(x=>[x,scenarioLabel(x)]),v);$(k).disabled=!editable;} $('scenarioState').textContent=!localDemo&&who()?.role==='captain'&&!data.teamScenariosAvailable?TMTI18n.t("Configuration serveur indisponible : migration SQL 09 nécessaire."):roundDrafts.has(roundKey())?TMTI18n.t("Modifications non enregistrées"):'';if(scenarioOp())$('scenarioState').textContent=TMTI18n.t(ctxConflicts.has(scenarioOpKey())?'Conflit de synchronisation':'Modifications en attente de synchronisation');$('discardScenario').hidden=!scenarioOp()||!ctxConflicts.has(scenarioOpKey());$('saveRound').hidden=matrixMode||data.admin||who()?.role!=='captain';$('saveRound').disabled=!editable||(!roundDrafts.has(roundKey())&&!ctxConflicts.has(scenarioOpKey()))||!d.deploy||!d.primary;renderPlayerRoundReadout();updateRoundValidation();if($('nextRound'))$('nextRound').disabled=nextWorkspaceRound()===null;}
const params=new URLSearchParams(location.hash.slice(1));
const entryQuery=new URLSearchParams(location.search);
const adminRoute=entryQuery.get('admin')==='1';
const adminLoginRequested=adminRoute&&entryQuery.get('login')==='1';
// R36: tab-scoped administrator preview. An absent/invalid snapshot fails closed.
const adminPreviewRequested=params.has('admin-preview');
const adminPreviewId=adminPreviewRequested&&/^[a-f0-9-]{36}$/i.test(params.get('admin-preview')||'')&&!['local','sandbox','invite','join','view','offline-demo'].some(k=>params.has(k))?params.get('admin-preview'):null;
const adminPreviewRoot=id=>prefix+'admin-preview:'+id+':';
const adminPreviewSeedKey=id=>adminPreviewRoot(id)+'seed';
const adminPreviewAccount=id=>'local-admin-preview-'+id;
// R8 explicit public synthetic route, distinct from retired local=1 and authorised hosted sessions.
const offlineDemoSize=!adminPreviewRequested&&!['local','sandbox','invite','join','view'].some(k=>params.has(k))&&['3','6','8'].includes(params.get('offline-demo'))?Number(params.get('offline-demo')):0;
const playerDemo=!!offlineDemoSize&&params.get('demo-player')==='1';
const localDemo=adminPreviewRequested?'admin-preview-'+(adminPreviewId||'invalid'):offlineDemoSize?'offline-v1-'+offlineDemoSize:null;
const retiredLocalDemo=params.get('local')==='1'&&!params.has('sandbox')&&!params.has('invite')&&!params.has('join');
const dynamicDemo=!adminPreviewRequested&&/^[0-9a-f]{64}$/.test(params.get('sandbox')||'')?params.get('sandbox'):null;
let demoHash=null,demoPersistent=false;
const demoNamespace=()=>prefix+'demo:'+(demoPersistent?demoHash:dynamicDemo)+':';
const demoStorage=()=>demoPersistent?localStorage:sessionStorage;
// A known server refusal must survive a restart, without deleting local estimates.
function rememberDemoDenial(){if(!dynamicDemo)return;try{write('demo-denied',true);}catch{try{demoStorage().removeItem(demoNamespace()+'demo-authorized');}catch{}}}
function clearDemoDenial(){if(dynamicDemo)demoStorage().removeItem(demoNamespace()+'demo-denied');}
const demoDenied=()=>!!dynamicDemo&&!!read('demo-denied',false);
const explicitAccessDenial=e=>e?.status===401||e?.status===403||refreshRejected(e);
const transientNetwork=e=>e?.status!=null?e.status===408||e.status===429||e.status>=500:e?.network===true;
const demoIdentity=(j)=>j&&[j.tournament_id,j.team_id,j.away_id].every(v=>typeof v==='string'&&/^[0-9a-f-]{36}$/i.test(v));
function sameDemo(a,b){return demoIdentity(a)&&demoIdentity(b)&&['tournament_id','team_id','away_id'].every(k=>a[k]===b[k]);}
// Only an already server-authorised, account-bound local snapshot is eligible for offline use.
function validHostedSnapshot(s,prior,cache,denied){
 return !denied&&!!s?.user?.id&&TMTMigration.projectSession(s,BASE)&&demoIdentity(prior)&&prior.account===s.user.id&&!!cache&&!cache.admin&&Array.isArray(cache.members)&&Array.isArray(cache.tournaments)&&Array.isArray(cache.teams)&&cache.members.some(m=>m.user_id===s.user.id&&m.team_id===prior.team_id&&m.role==='captain')&&cache.tournaments.some(t=>t.id===prior.tournament_id)&&[prior.team_id,prior.away_id].every(id=>cache.teams.some(t=>t.id===id&&t.tournament_id===prior.tournament_id));
}
async function cachedPublicDemoReady(token){
 if(!/^[0-9a-f]{64}$/.test(token)||!prodHost())return false;
 try{const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join(''),ns=prefix+'demo:'+hash+':',readLocal=k=>JSON.parse(localStorage.getItem(ns+k)||'null'),s=readLocal(sessionKey);return validHostedSnapshot(s,readLocal('demo-authorized'),readLocal(prefix+'cache:'+s?.user?.id),readLocal('demo-denied'));}catch{return false;}
}
const offlineText=(key)=>({
 retry:['Réessayer la connexion','Retry connection','Verbindung erneut versuchen','Riprova la connessione','Reintentar conexión','Ponów połączenie'],
 initial:['Une première ouverture de cette démo nécessite une connexion. Réessaie lorsque le réseau revient.','Opening this demo for the first time requires a connection. Retry when the network returns.','Die erste Öffnung dieser Demo benötigt eine Verbindung. Versuche es erneut, sobald das Netz zurück ist.','La prima apertura di questa demo richiede una connessione. Riprova quando torna la rete.','La primera apertura de esta demo requiere conexión. Reintenta cuando vuelva la red.','Pierwsze otwarcie tej demonstracji wymaga połączenia. Spróbuj ponownie po powrocie sieci.'],
 unavailable:['Session non accessible pour le moment. Tes données locales sont conservées.','Session temporarily unavailable. Your local data is preserved.','Sitzung vorübergehend nicht verfügbar. Deine lokalen Daten bleiben erhalten.','Sessione temporaneamente non disponibile. I dati locali sono conservati.','Sesión no disponible temporalmente. Tus datos locales se conservan.','Sesja chwilowo niedostępna. Dane lokalne pozostają zachowane.'],
 pause:['Retour au catalogue (session conservée)','Back to catalogue (keep session)','Zum Katalog (Sitzung behalten)','Torna al catalogo (mantieni sessione)','Volver al catálogo (conservar sesión)','Wróć do katalogu (zachowaj sesję)']
}[key][Math.max(0,['fr','en','de','it','es','pl'].indexOf(TMTI18n.lang))]);
async function prepareHostedStorage(){demoHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(dynamicDemo))),b=>b.toString(16).padStart(2,'0')).join('');const ns=prefix+'demo:'+demoHash+':',raw=localStorage.getItem(ns+sessionKey);if(raw!==null){const saved=JSON.parse(raw);if(!saved?.user?.id||!saved.access_token||session&&session.user.id!==saved.user.id)throw Error(recoveryMessage());demoPersistent=true;session=saved;}}
function persistHostedSession(j){if(demoPersistent)return;const old=demoNamespace(),ns=prefix+'demo:'+demoHash+':',account=session.user.id;if(localStorage.getItem(ns+sessionKey)!==null)throw Error(recoveryMessage());const marker='recovery-document';const allowed=k=>[cacheKey(),queueKey(),contextKey(),recentContextKey(),'demo-opened',marker].includes(k)||k.startsWith(prefix+'pairing09:'+account+':');const entries=[];for(let i=0;i<sessionStorage.length;i++){const key=sessionStorage.key(i);if(key?.startsWith(old)&&allowed(key.slice(old.length)))entries.push([key.slice(old.length),sessionStorage.getItem(key)]);}for(const [k,v] of entries){const prior=localStorage.getItem(ns+k);if(prior!==null&&prior!==v)throw Error(recoveryMessage());}for(const [k,v] of entries)localStorage.setItem(ns+k,v);localStorage.setItem(ns+'demo-authorized',JSON.stringify({account,...j}));localStorage.setItem(ns+sessionKey,JSON.stringify(session));demoPersistent=true;}

const matrixMode=!adminPreviewRequested&&params.get('view')==='matrix',inviteToken=adminPreviewRequested?null:params.get('invite'),teamToken=adminPreviewRequested?null:params.get('join');
// A demo tab is isolated from other tabs and from the actual Supabase session.
const demoMemory=new Map();
const localDemoSize=offlineDemoSize||6;
const newLocalDemo=false;
const localDemoCaptain=newLocalDemo?+params.get('captain'):1;
const localDemoPrefix=()=>adminPreviewRequested?adminPreviewRoot(adminPreviewId)+'state:':prefix+'offline-demo:v1:'+localDemoSize+(playerDemo?':player:':':');
const localDemoStorage=()=>adminPreviewRequested||playerDemo?sessionStorage:localStorage;
let off01QueueReadFailed=false;
// OFF02.1: maintain redundant IndexedDB checkpoints without replacing the existing outbox.
// OFF03.1: hosted demos keep sessionStorage authoritative; separate per-document IDB snapshots.
let off02Store=null,off02Warned=false,off02Pending=new Map(),off02Scheduled=false;
// OFF05 dev.5: a second, transactional outbox journal; no automatic recovery of ambiguous schema-1 backups.
let recoveryStore=null,recoveryRecord=null,recoveryBlocked=false,recoveryStarting=true,recoveryDemo=null,recoveryScope=null;
const recoveryMessage=()=>TMTI18n.t('Restauration bloquée : les sauvegardes sont conservées. Ne vide pas le stockage.');
function recoveryStorage(){return dynamicDemo?demoStorage():localStorage;}
function recoveryPhysical(k){return dynamicDemo?demoNamespace()+k:k;}
function recoveryRaw(){const raw=recoveryStorage().getItem(recoveryPhysical(queueKey()));if(raw===null)return null;const q=JSON.parse(raw);if(!TMTRecovery.validQueue(q))throw Error("Invalid legacy queue");return q;}
function recoveryCurrent(account){return session?.user?.id===account&&read(sessionKey,null)?.user?.id===account;}
function recoveryFail(e){recoveryBlocked=true;console.warn('OFF05 recovery blocked',e?.name||'Error');notify(recoveryMessage());refreshOff01();}
async function initRecovery(demo=null){
 if(localDemo||!prodHost()||matrixMode||inviteToken||teamToken||!session)return;
 recoveryStarting=true;const account=session.user.id,k=queueKey();
 try{
  if(!navigator.locks||!window.TMTRecovery)throw Error('Recovery lock unavailable');
  recoveryDemo=demo;
  if(dynamicDemo){if(!demo?.tournament_id||!demo?.team_id)throw Error('Demo not authorised');const marker=demoNamespace()+'recovery-document';let id=demoStorage().getItem(marker);if(!/^[0-9a-f-]{36}$/i.test(id||'')){id=uid();demoStorage().setItem(marker,id);}recoveryScope='demo:'+demo.tournament_id+':'+demo.team_id+':'+id;}
  else recoveryScope='classic';
  await initContextOps(account);
  recoveryStore=TMTRecovery.create({prefix,indexedDB:window.indexedDB,account,scope:recoveryScope,isCurrent:()=>recoveryCurrent(account)});
  await navigator.locks.request(k+':write',async()=>{
   if(!recoveryCurrent(account))throw Error('Account changed');
   const legacy=recoveryRaw(),rec=await recoveryStore.read();let oldPending=false;
   if(!rec&&legacy===null&&off02Store){const old=await off02Store.inspect(account);oldPending=old.some(r=>(r.logicalKey||r.key)===k&&Object.keys(r.value||{}).length>0);}
   const choice=TMTRecovery.decide({legacy,record:rec,cache:recoveryCache(read(cacheKey(),null)),account,demo,oldPending});
   if(choice==='blocked')throw Error('Recovery conflict');
   if(choice==='seed'){recoveryRecord=await recoveryStore.put(legacy||{},legacy&&Object.keys(legacy).length?'uncertain':'settled',null);}
   else {recoveryRecord=rec;if(choice==='restore'){if(!recoveryCurrent(account)||recoveryRaw()!==null)throw Error('Recovery changed');write(k,rec.queue);}}
  });
  recoveryBlocked=false;
 }catch(e){recoveryFail(e);}finally{recoveryStarting=false;}
}
async function recoveryCheck(){
 if(recoveryStarting||recoveryBlocked||!recoveryStore)throw Error(recoveryMessage());
 const rec=await recoveryStore.read(),legacy=recoveryRaw();
 if(!rec||!TMTRecovery.validQueue(legacy??{})||JSON.stringify(legacy??{})!==JSON.stringify(rec.queue))throw Error('Recovery journal differs');
 recoveryRecord=rec;
}
async function recoveryCommit(next,attempted=recoveryRecord?.attempted||[]){
 const account=session?.user?.id,store=recoveryStore,k=queueKey();try{const live=new Set(Object.values(next).map(i=>i.revision));const rec=await store.put(next,'pending',recoveryRecord,attempted.filter(r=>live.has(r)));if(store!==recoveryStore||!recoveryCurrent(account))throw Error('Account changed');recoveryRecord=rec;write(k,next);}catch(e){recoveryFail(e);throw e;}
}
async function recoveryBeforeSend(item){if(!recoveryRecord.attempted.includes(item.revision))await recoveryCommit(queue,[...recoveryRecord.attempted,item.revision]);}

try{if(!localDemo&&!dynamicDemo&&prodHost())off02Store=TMTDurable.create({prefix,storage:localStorage,indexedDB:window.indexedDB});}catch(e){console.warn('OFF02 initialization failed',e);}
function enableHostedDemoCheckpoint(){
 if(!dynamicDemo||localDemo||!prodHost()||off02Store)return;
 try{off02Store=TMTDurable.createHostedDemo({prefix,storage:demoStorage(),indexedDB:window.indexedDB,demoToken:demoPersistent?demoHash:dynamicDemo,snapshotId:demoStorage().getItem(demoNamespace()+'recovery-document')||uid()});}catch(e){off02Warning(e);}
}
function off02Warning(e){console.warn('OFF02 checkpoint unavailable',e?.name||'Error');if(!off02Warned){off02Warned=true;notify(TMTI18n.t('Sauvegarde IndexedDB indisponible : stockage local habituel conservé.'));}}
async function off02Checkpoint(account,keys=null){if(!off02Store||!account||recoveryBlocked||recoveryStarting)return;try{await off02Store.checkpoint(account,keys);off02Warned=false;}catch(e){off02Warning(e);}}
function off02Schedule(k){const account=session?.user?.id;if(!off02Store||!account||!off02Store.allowed(account,k))return;if(!off02Pending.has(account))off02Pending.set(account,new Set());off02Pending.get(account).add(k);if(off02Scheduled)return;off02Scheduled=true;queueMicrotask(()=>{off02Scheduled=false;const pending=off02Pending;off02Pending=new Map();for(const [id,keys] of pending)void off02Checkpoint(id,[...keys]);});}
function removeCachedData(){const k=cacheKey();(dynamicDemo?demoStorage():localStorage).removeItem(dynamicDemo?demoNamespace()+k:k);off02Schedule(k);}

function read(k,d){if(localDemo){const raw=localDemoStorage().getItem(localDemoPrefix()+k);if(raw!==null)return JSON.parse(raw)??d;return d;}const isQueue=k.startsWith(prefix+'queue:');try{const result=JSON.parse((localDemo?sessionStorage:dynamicDemo?demoStorage():localStorage).getItem(localDemo?prefix+'demo:'+localDemo+':'+k:dynamicDemo?demoNamespace()+k:k))??d;if(isQueue){if(!result||typeof result!=='object'||Array.isArray(result))throw Error('Invalid queue');off01QueueReadFailed=false;}return result}catch{if(isQueue)off01QueueReadFailed=true;return d}}
function write(k,v){if(localDemo){localDemoStorage().setItem(localDemoPrefix()+k,JSON.stringify(v));demoMemory.set(k,structuredClone(v));return;}(dynamicDemo?demoStorage():localStorage).setItem(dynamicDemo?demoNamespace()+k:k,JSON.stringify(v));off02Schedule(k)}
const initialSession=retiredLocalDemo||localDemo?null:read(sessionKey,null);
const publicLanding=prodHost()&&!adminRoute&&!location.hash&&initialSession?.user?.is_anonymous!==true;
let session=publicLanding||retiredLocalDemo?null:localDemo?{user:{id:'local-'+localDemo,is_anonymous:true},access_token:'local-only'}:initialSession,data=null,context={},queue={},busy=false,flushing=false,online=!!localDemo;
// Reserve the authenticated mobile header geometry before the first async migration frame.
if(!retiredLocalDemo&&(session||dynamicDemo))document.body.classList.add('tmt-header-pending');
// Status messages are transient, outside the page flow, on every screen.
let noticeTimer=null,demoUnavailable=false,demoStartupRetryable=false,demoStarting=false;
function notify(t){
 const host=$('notice');clearTimeout(noticeTimer);noticeTimer=null;host.replaceChildren();
 if(!t)return;
 const button=el('button',String(t),'tmt-status-message');button.type='button';
 button.setAttribute('aria-label',String(t)+TMTI18n.t(" — Fermer"));
 button.addEventListener('click',()=>notify(''));
 button.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();notify('');}});
 host.append(button);noticeTimer=setTimeout(()=>notify(''),5000);
}
const cacheKey=()=>prefix+'cache:'+session?.user?.id,queueKey=()=>prefix+'queue:'+session?.user?.id,contextKey=()=>prefix+'context:'+session?.user?.id;
function storeSession(s){session=s;write(sessionKey,s)}
function loadLocal(){data=read(cacheKey(),null);queue=read(queueKey(),{});context=read(contextKey(),{});if(matrixMode)for(const k of ['t','team','r','away'])if(params.has(k))context[k]=params.get(k);void off02Checkpoint(session?.user?.id)}
function saveContext(){if(!matrixMode)write(contextKey(),context)}
function status(){renderDemoBanner();updateFormButtons();conflictStatus();renderIdentity();syncBackupMfaButton();$('demoPause').hidden=!(dynamicDemo&&session&&data&&!demoUnavailable);refreshOff01();}
function setProfileIcon(label=TMTI18n.t("Compte")){const b=$('accountToggle');b.innerHTML="<svg class=\"tmt-profile-icon\" viewBox=\"0 0 48 48\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"currentColor\" fill-rule=\"evenodd\"><path d=\"M23 3 Q9 4 11 20 L15 29 L26 33 L33 28 L31 23 L39 17 L35 10 Q31 3 23 3Z M17 18 L33 12 L35 16 L19 22Z\"/><path d=\"M16 32 L23 37 L30 33 L40 35 L46 43 L39 45 H9 L2 43 L8 35Z\"/></g></svg>";b.setAttribute("aria-label",label+TMTI18n.t(" — menu profil"));b.title=label;}
// OFF01: read-only indicator for existing personal-estimate queue; no new write paths.
let off01Failed=false, off01Checking=false;
function off01State({demo,network,backend,flushing,pending,conflict,failed,checking}) {
 if(demo)return 'local';
 if(!network)return 'offline';
 if(conflict||failed)return 'error';
 if(flushing||checking)return 'sync';
 if(!backend)return 'offline';
 return pending?'sync':'ready';
}
const off01Labels={local:'Démo locale — aucune synchronisation serveur',offline:'Connexion au serveur indisponible',error:'Échec de synchronisation ou conflit détecté',sync:'Synchronisation en cours ou en attente',ready:'Connecté — entièrement synchronisé'};
const r02Reduced=matchMedia('(prefers-reduced-motion: reduce)');
let r02Node=null,r02Mount=null,r02Lock=null,r02Tip=null,r02Text=null,r02Legend=null,r02Indicator=null,r02Raf=0,r02Pinned=false,r02CloseTimer=0;
let releasePhase='',releasePhaseText='';
let manualHeaderRefresh=null;
function setReleasePhase(phase,label=''){releasePhase=phase;releasePhaseText=label;document.body.classList.toggle('tmt-header-pending',!!phase&&!!(session||dynamicDemo)&&$('profileIdentity').hidden);refreshOff01();}
function mountReleaseR02(){
 const host=document.querySelector('main>header .header-account');if(!host)return;
 if(!r02Node)createR02Node();
 r02Node.dataset.releasePhase=releasePhase;
 if(r02Node.parentElement!==host)host.append(r02Node);
 if(r02Tip.parentElement!==document.body)document.body.append(r02Tip);
}
function cancelR02Close(){clearTimeout(r02CloseTimer);r02CloseTimer=0;}
function hideR02Tip(){cancelR02Close();r02Pinned=false;if(r02Tip)r02Tip.hidden=true;if(r02Legend)r02Legend.hidden=true;r02Node?.setAttribute('aria-expanded','false');}
function scheduleR02Close(){cancelR02Close();r02CloseTimer=setTimeout(()=>{if(!r02Pinned&&!r02Node?.matches(':hover')&&!r02Tip?.matches(':hover')&&document.activeElement!==r02Node&&!r02Tip?.contains(document.activeElement))hideR02Tip();},250);}
// A09: retain the original export action, including a recovery fallback when no profile can be shown.
function updateR02Export(state){
 const action=$('exportPending'),fallback=$('exportPendingFallback');
 const available=!!session&&!localDemo&&!matrixMode&&(pendingContext()>0||Object.keys(queue).length>0||recoveryBlocked||ctxBlocked);
 const inTip=!!state&&!!r02Tip;
 const target=inTip?r02Tip:fallback;
 if(action.parentElement!==target)target.append(action);
 action.hidden=!available||(inTip&&!['sync','offline','error'].includes(state));
 fallback.hidden=inTip||!available;
 if(inTip)r02Tip.dataset.action=String(!action.hidden);
}
// R02: fixed portal constrained to the visible viewport.
function positionR02Tip(){
 if(!r02Tip||r02Tip.hidden)return;
 if(!r02Node?.isConnected||!r02Node.getClientRects().length){hideR02Tip();return;}
 const a=r02Node.getBoundingClientRect(),v=window.visualViewport;
 const l=v?.offsetLeft||0,t=v?.offsetTop||0,w=v?.width||document.documentElement.clientWidth,h=v?.height||document.documentElement.clientHeight;
 const margin=8,gap=6,L=l+margin,T=t+margin,R=l+w-margin,B=t+h-margin;
 if(a.right<=l||a.left>=l+w||a.bottom<=t||a.top>=t+h||w<=2*margin||h<=2*margin){hideR02Tip();return;}
 const tip=r02Tip;tip.style.maxWidth=Math.min(r02Pinned?320:240,R-L)+'px';tip.style.maxHeight=(B-T)+'px';
 tip.style.left='0px';tip.style.top='0px';
 const rect=tip.getBoundingClientRect();
 const x=Math.max(L,Math.min(a.right-rect.width,R-rect.width));
 const above=a.top-gap-T,below=B-a.bottom-gap;
 const preferred=above>=rect.height?a.top-gap-rect.height:below>=rect.height?a.bottom+gap:above>=below?a.top-gap-rect.height:a.bottom+gap;
 const y=Math.max(T,Math.min(preferred,B-rect.height));
 tip.style.left=(x-rect.left)+'px';tip.style.top=(y-rect.top)+'px';
}
// R40: read-only measurement of this application's cache, not origin-wide quota.
function r02CacheSizeText(bytes){
 if(bytes===null)return TMTI18n.t('Indisponible');
 const [value,unit]=bytes>=1000000?[bytes/1000000,'megabyte']:bytes>=1000?[bytes/1000,'kilobyte']:[bytes,'byte'];
 return new Intl.NumberFormat(TMTI18n.locale,{style:'unit',unit,unitDisplay:'short',maximumFractionDigits:2}).format(value);
}
async function r02MeasureCache(){
 let dataBytes=null,assetBytes=null;
 try{
  if(!session?.user?.id)dataBytes=0;
  else{
   const storage=localDemo?(typeof localDemoStorage==='function'?localDemoStorage():localStorage):dynamicDemo?demoStorage():localStorage;
   const key=localDemo?localDemoPrefix()+cacheKey():dynamicDemo?demoNamespace()+cacheKey():cacheKey();
   const raw=storage.getItem(key);dataBytes=raw===null?0:new TextEncoder().encode(raw).byteLength;
  }
 }catch{}
 try{
  // PROD uses a project-specific shell namespace; PREPROD uses a separate one.
  const prod=prefix.match(/^tmt-prod:([a-z0-9]+):v1:$/);
  const namespace=prefix.startsWith('tmt-preprod:')?'tmt-preprod-shell-v':prod?'tmt-prod-'+prod[1]+'-shell-v':null;
  if(!namespace||!('caches' in window))throw Error('Cache unavailable');
  const scope=new URL('./',location.href);
  let bytes=0;
  for(const name of (await caches.keys()).filter(n=>n.startsWith(namespace))){
   const cache=await caches.open(name);
   for(const request of await cache.keys()){
    const u=new URL(request.url);if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))continue;
    const response=await cache.match(request);if(!response||response.type==='opaque')throw Error('Unreadable cache entry');
    bytes+=(await response.blob()).size;
   }
  }
  assetBytes=bytes;
 }catch{}
 return {dataBytes,assetBytes,total:dataBytes===null||assetBytes===null?null:dataBytes+assetBytes};
}
let r02MeasureSeq=0;
async function r02RefreshCacheSize(){
 const host=$('r02CacheSize');if(!host)return;
 const seq=++r02MeasureSeq;
 host.textContent=TMTI18n.t('Calcul de la taille du cache…');delete host.dataset.totalBytes;
 const v=await r02MeasureCache();
 if(seq!==r02MeasureSeq||!r02Pinned)return;
 const row=(key,bytes,total=false)=>{const e=el('div',null,'r40-cache-row'+(total?' r42-cache-total':''));e.append(el(total?'strong':'span',TMTI18n.t(key)),el(total?'strong':'span',r02CacheSizeText(bytes),'r42-cache-value'));return e;};
 host.replaceChildren(row('Taille du cache (estimée)',v.total,true),row('Ressources de l’application',v.assetBytes),row('Données du profil',v.dataBytes));
 if(v.total!==null)host.dataset.totalBytes=String(v.total);
 if(v.assetBytes!==null)host.dataset.assetBytes=String(v.assetBytes);
 else delete host.dataset.assetBytes;
 if(v.dataBytes!==null)host.dataset.dataBytes=String(v.dataBytes);
 else delete host.dataset.dataBytes;
 host.append(el('small',TMTI18n.t('Volume des contenus, hors sauvegardes redondantes et frais de stockage du navigateur.')));
 positionR02Tip();
}
function showR02Tip(){cancelR02Close();if(!r02Node?.isConnected)return;r02Tip.hidden=false;if(r02Legend)r02Legend.hidden=!r02Pinned;r02Node.setAttribute('aria-expanded','true');positionR02Tip();}
window.addEventListener('resize',positionR02Tip);
window.addEventListener('scroll',positionR02Tip,{capture:true,passive:true});
window.visualViewport?.addEventListener('resize',positionR02Tip);
window.visualViewport?.addEventListener('scroll',positionR02Tip);
function createR02Node(){
 const b=el('button',null,'r02-status');b.type='button';b.id='r02Status';
 const mount=el('span',null,'r02-glyph'),tip=el('div',null,'r02-tooltip'),text=el('span');tip.id='r02StatusTooltip';tip.setAttribute('role','group');tip.hidden=true;text.id='r02StatusText';tip.append(text);tip.setAttribute('aria-labelledby',text.id);
 // R39: reuse the existing R02 symbols, static in the legend.
 const legend=el('div',null,'r39-status-legend');legend.id='r02Legend';legend.hidden=true;
 legend.append(el('strong',TMTI18n.t('Légende des symboles'),'r39-legend-title'));
 const list=el('ul');
 for(const [state,label] of [['ready',off01Labels.ready],['sync',off01Labels.sync],['offline',off01Labels.offline],['error',off01Labels.error],['local','Données locales mises en cache']]){
  const row=el('li'),symbol=el('span',null,'r39-legend-symbol');
  R02Motion.draw(symbol,new R02Motion.Indicator(state,0).sample(0,true),R02SVGs);
  row.append(symbol,el('span',TMTI18n.t(label)));list.append(row);
 }
 const size=el('div',null,'r40-cache-size');size.id='r02CacheSize';size.setAttribute('role','status');
 legend.append(list,size,el('small',TMTI18n.t('En démo locale, aucune synchronisation serveur. Le cadenas ne signifie pas que les données sont chiffrées.')));
 tip.append(legend);
 const lock=el('span',null,'r02-cache-lock');lock.setAttribute('aria-hidden','true');
 lock.innerHTML=R02SVGs.local;
 lock.querySelector('svg').setAttribute('viewBox','11 7 34 43');
 b.append(mount,lock);b.setAttribute('aria-describedby',text.id);b.setAttribute('aria-controls',tip.id);b.setAttribute('aria-expanded','false');
 b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')showR02Tip();});
 b.addEventListener('pointerleave',scheduleR02Close);
 tip.addEventListener('pointerenter',cancelR02Close);tip.addEventListener('pointerleave',scheduleR02Close);
 b.addEventListener('focus',showR02Tip);b.addEventListener('blur',scheduleR02Close);
 tip.addEventListener('focusin',cancelR02Close);tip.addEventListener('focusout',scheduleR02Close);
 b.addEventListener('click',e=>{e.stopPropagation();if(r02Pinned)hideR02Tip();else{r02Pinned=true;showR02Tip();void r02RefreshCacheSize();}});
 function escape(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(document.activeElement!==b)b.focus();hideR02Tip();}}
 b.addEventListener('keydown',e=>{escape(e);if(e.key==='Tab'&&!e.shiftKey&&!tip.hidden&&!$('exportPending').hidden){e.preventDefault();$('exportPending').focus();}});
 tip.addEventListener('keydown',e=>{escape(e);if(e.key==='Tab'&&e.shiftKey&&document.activeElement===$('exportPending')){e.preventDefault();b.focus();}});
 document.addEventListener('pointerdown',e=>{if(!b.contains(e.target)&&!tip.contains(e.target))hideR02Tip();});
 r02Node=b;r02Mount=mount;r02Lock=lock;r02Tip=tip;r02Text=text;r02Legend=legend;return b;
}
function mountR02(){
 const host=$('profileName');if(!host||$('profileIdentity').hidden||!session)return;
 const name=host.querySelector('.tmt-player-name')||host;
 if(!name.querySelector('.r02-pseudo')){
   const pseudo=el('span',null,'r02-pseudo');for(const n of [...name.childNodes])if(n.nodeType===Node.TEXT_NODE)pseudo.append(n);name.append(pseudo);
 }
 if(!r02Node)createR02Node();
 if(r02Node.parentElement!==host)host.append(r02Node);
 if(r02Tip.parentElement!==document.body)document.body.append(r02Tip);
}
function paintR02(now){
 r02Raf=0;if(!r02Node?.isConnected||(!releasePhase&&(!session||$('profileIdentity').hidden))||!r02Indicator)return;
 const frame=r02Indicator.sample(now,r02Reduced.matches);R02Motion.draw(r02Mount,frame,R02SVGs);
 r02Node.style.setProperty('--r02-glow',frame.shape==='local'?'transparent':frame.color+'66');
 if(!r02Reduced.matches&&(r02Indicator.transition||['sync','offline'].includes(r02Indicator.state)))r02Raf=requestAnimationFrame(paintR02);
}
// The lock describes local data availability/use, not encryption or guaranteed durability.
function r02LocalSnapshot(){
 if(!session?.user?.id||!data)return false;
 try{
  const snapshot=read(cacheKey(),null);
  if(!snapshot||snapshot.admin!==data.admin||!Array.isArray(snapshot.players)||!Array.isArray(snapshot.estimates)||!Array.isArray(snapshot.members)||!Array.isArray(snapshot.tournaments)||!Array.isArray(snapshot.teams))return false;
  if(data.admin)return true;
  return !!snapshot.members.some(m=>m.user_id===session.user.id&&m.team_id===context.team)&&snapshot.tournaments.some(t=>t.id===context.t)&&snapshot.teams.some(t=>t.id===context.team&&t.tournament_id===context.t);
 }catch{return false;}
}
const r02CacheLabels=[
 'Données locales du cache utilisées','Using locally cached data','Lokal zwischengespeicherte Daten werden verwendet','Dati locali in cache in uso','Usando datos de la caché local','Używane są dane z pamięci lokalnej'
];
const r02CacheAvailableLabels=[
 'Données locales en cache disponibles','Locally cached data available','Lokal zwischengespeicherte Daten verfügbar','Dati locali in cache disponibili','Datos locales en caché disponibles','Dostępne dane w pamięci lokalnej'
];
function refreshOff01(){
 window.TMTGuide?.refresh();
 const refresh=$('refresh');if(refresh){refresh.querySelector('.off01-network')?.remove();refresh.removeAttribute('title');refresh.setAttribute('aria-label',TMTI18n.t('Actualiser'));}
 const hasProfile=!!session&&!$('profileIdentity').hidden;
 document.body.classList.toggle('tmt-header-pending',!!releasePhase&&!hasProfile&&!!(session||dynamicDemo));
 if(!hasProfile&&(!releasePhase||!(session||dynamicDemo))){if(r02Node){delete r02Node.dataset.releasePhase;r02Node.removeAttribute('aria-busy');r02Node.remove();}cancelAnimationFrame(r02Raf);r02Raf=0;r02Indicator=null;hideR02Tip();updateR02Export(null);return;}
 if(releasePhase&&!hasProfile)mountReleaseR02();else{if(r02Node)delete r02Node.dataset.releasePhase;mountR02();if(!releasePhase)r02Node?.removeAttribute('aria-busy');}
 if(!r02Node?.isConnected)return;
 const dataState=off01State({demo:!!localDemo,network:navigator.onLine,backend:online,flushing,pending:Object.keys(queue).length+pendingContext()>0,conflict:conflicts.size+ctxConflicts.size>0,failed:off01Failed||off01QueueReadFailed||recoveryBlocked||ctxBlocked||ctxFailed,checking:off01Checking||recoveryStarting||ctxFlushing});
 const refreshing=!!releasePhase||!!manualHeaderRefresh;
 const state=refreshing?'sync':dataState;
 // An authenticated, validated local snapshot can coexist with a live server connection.
 // No connection plus a valid snapshot is the lock-only state; no cache is never a lock.
 const cacheAvailable=hasProfile&&r02LocalSnapshot();
 const localOnly=cacheAvailable&&(!!localDemo||!navigator.onLine||!online);
 const glyph=refreshing?'sync':localOnly?'local':localDemo?'offline':state;
 const cacheLabel=cacheAvailable?(localOnly?r02CacheLabels:r02CacheAvailableLabels)[Math.max(0,['fr','en','de','it','es','pl'].indexOf(TMTI18n.lang))]:'';
 const dataLabel=hasProfile?(localDemo&&!navigator.onLine?TMTI18n.t(off01Labels.offline)+' · '+TMTI18n.t(off01Labels.local):TMTI18n.t(off01Labels[dataState])):'';
 const label=releasePhase?releasePhaseText:manualHeaderRefresh?TMTI18n.t('Actualisation en cours…'):dataLabel;
 const count=Object.keys(queue).length+pendingContext();
 const pendingLabel=count>0&&['offline','sync','error'].includes(dataState)?TMTI18n.t(count===1?'1 saisie en attente de synchronisation.':'{n} saisies en attente de synchronisation.').replace('{n}',new Intl.NumberFormat(TMTI18n.locale).format(count)):'';
 r02Node.dataset.state=state;r02Node.dataset.localCache=String(cacheAvailable);r02Node.dataset.chainVisible=String(refreshing||!localOnly);
 r02Node.setAttribute('aria-label',[label,cacheLabel].filter(Boolean).join(' '));
 if(refreshing)r02Node.setAttribute('aria-busy','true');
 r02Text.textContent=[label,releasePhase?dataLabel:'',cacheLabel,pendingLabel,recoveryBlocked?recoveryMessage():''].filter(Boolean).join('\n');updateR02Export(hasProfile?dataState:null);positionR02Tip();
 const now=performance.now();if(!r02Indicator)r02Indicator=new R02Motion.Indicator(glyph,now);else r02Indicator.set(glyph,now,r02Reduced.matches);
 cancelAnimationFrame(r02Raf);paintR02(now);
}
r02Reduced.addEventListener('change',()=>refreshOff01());
function renderIdentity(){const box=$('profileIdentity');if(manualHeaderRefresh&&manualHeaderRefresh.account===session?.user?.id&&data&&!box.hidden)return;box.hidden=true;const badge=$('profileEmblem');badge.hidden=true;badge.replaceChildren();box.classList.remove('profile-with-emblem');$('profileName').textContent='';$('profileRole').textContent='';setProfileIcon();if(!session||!data||inviteToken||teamToken)return;const w=who(),p=w&&roster(w.team_id).find(x=>x.id===w.player_id),team=w&&data.teams.find(t=>t.id===w.team_id);if(w&&!data.admin){const hasProfile=!!(p?.nickname||p?.name);$('profileName').replaceChildren(hasProfile?playerNameNode(p,'span','',w.role==='captain',roleLabel(w.role)):TMTI18n.t("Profil à sélectionner"));$('profileRole').textContent=hasProfile?[roleLabel(w.role),team?.name,factionLabel(p.faction)].filter(Boolean).join(' · '):'';}else if(data.admin){const u=session.user, m=u.user_metadata||{}; $('profileName').textContent=m.preferred_username||m.user_name||m.username||m.display_name||m.full_name||m.name||u.email?.split('@')[0]||TMTI18n.t("Administrateur");$('profileRole').textContent=TMTI18n.t("Administrateur · Gestion du tournoi");}else return;const dest=document.querySelector('.account-popup');if(box.parentElement!==dest)dest.prepend(box);if(p){badge.append(iconFor(p));badge.hidden=false;box.classList.add('profile-with-emblem');}$('profileRole').title=$('profileRole').textContent;box.hidden=false;setProfileIcon($('profileName').textContent);mountR02();}

// Error diagnostics contain a resource name, not a URL, query parameters or credentials.
function requestResource(path){return path.split('?')[0].replace(/^\/(rest|auth)\/v1\//,'$1/');}
function refreshRejected(e){return e?.resource==='auth/token'&&['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','invalid_grant'].includes(e?.code);}
async function request(path,{method='GET',body,token,prefer,auth=false}={}){
 if(localDemo)throw Error(TMTI18n.t("Mode démonstration : aucun accès au serveur."));
 if(!prodHost())throw Error(TMTI18n.t('Adresse TMT non autorisée. Ouvre le site officiel.'));
 const resource=requestResource(path),headers={apikey:KEY,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;if(prefer)headers.Prefer=prefer;
 let r;try{r=await fetch(BASE+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)});}catch(cause){const e=new Error(TMTI18n.t("Réseau indisponible (")+resource+').');e.resource=resource;e.network=true;throw e;}
 let txt;try{txt=await r.text();}catch(cause){const e=new Error(TMTI18n.t("Réseau indisponible (")+resource+').');e.resource=resource;e.network=true;if(!r.ok)e.status=r.status;throw e;}let j;try{j=txt?JSON.parse(txt):null}catch{j=txt}
 if(!r.ok){const raw=j?.message||j?.msg||j?.error_description||j?.error||'';const candidate=j?.error_code||j?.code||j?.error;const code=typeof candidate==='string'&&/^[A-Za-z0-9_]{1,60}$/.test(candidate)?candidate:undefined;
 const msg=(code==='42501'&&/Session administrateur/i.test(raw)?TMTI18n.t("Session administrateur : ouvre ce lien dans une fenêtre de navigation privée."):null)||({invalid_credentials:TMTI18n.t("Adresse e-mail ou mot de passe incorrect."),email_not_confirmed:TMTI18n.t("Adresse e-mail non confirmée."),over_request_rate_limit:TMTI18n.t("Trop de requêtes. Réessaie plus tard."),PGRST301:TMTI18n.t("Session expirée."),42501:TMTI18n.t("Accès refusé."),refresh_token_not_found:TMTI18n.t("Session expirée : reconnecte-toi."),refresh_token_already_used:TMTI18n.t("Session expirée : reconnecte-toi."),session_not_found:TMTI18n.t("Session introuvable : reconnecte-toi."),session_expired:TMTI18n.t("Session expirée : reconnecte-toi.")})[code]||(/Invalid login credentials/i.test(raw)?TMTI18n.t("Adresse e-mail ou mot de passe incorrect."):(/[àâçéèêëîïôùûüœ]/i.test(raw)||code==='P0001')?String(raw):TMTI18n.t("Erreur du serveur (HTTP ")+r.status+(code?' · '+code:'')+').');
 console.warn('TMT Supabase :',method,resource,'HTTP '+r.status,code||'code absent');if(raw&&resource.startsWith('rest/'))console.warn('Message Supabase :',raw);
 const e=new Error(msg);e.status=r.status;e.code=code;e.resource=resource;e.demoLinkUnavailable=resource==='rest/rpc/tmt_demo_open_v14'&&code==='42501'&&raw==='Démonstration indisponible';throw e;
 }return j;
}
async function auth(path,body){return request('/auth/v1/'+path,{method:'POST',body})}
const TMTAdminMfa=(()=>{
 const words={
 fr:['Double authentification','Configurer une application d’authentification','Scanne le QR code ou saisis la clé dans ton application.','Code à 6 chiffres','Vérifier','Annuler','Échec de la vérification. Vérifie le code ou reconnecte-toi.','Configurer','Sélectionner un facteur','Vérification annulée.'],
 en:['Two-factor authentication','Set up an authenticator app','Scan the QR code or enter the key in your app.','6-digit code','Verify','Cancel','Verification failed. Check the code or sign in again.','Set up','Select a factor','Verification cancelled.'],
 de:['Zwei-Faktor-Authentifizierung','Authenticator-App einrichten','Scanne den QR-Code oder gib den Schlüssel in der App ein.','6-stelliger Code','Prüfen','Abbrechen','Prüfung fehlgeschlagen. Code prüfen oder erneut anmelden.','Einrichten','Faktor auswählen','Prüfung abgebrochen.'],
 it:['Autenticazione a due fattori','Configura un’app di autenticazione','Scansiona il QR o inserisci la chiave nell’app.','Codice a 6 cifre','Verifica','Annulla','Verifica fallita. Controlla il codice o accedi di nuovo.','Configura','Seleziona un fattore','Verifica annullata.'],
 es:['Autenticación de dos factores','Configura una aplicación de autenticación','Escanea el QR o introduce la clave en la aplicación.','Código de 6 dígitos','Verificar','Cancelar','Verificación fallida. Comprueba el código o vuelve a iniciar sesión.','Configurar','Seleccionar un factor','Verificación cancelada.'],
 pl:['Uwierzytelnianie dwuskładnikowe','Skonfiguruj aplikację uwierzytelniającą','Zeskanuj kod QR lub wpisz klucz w aplikacji.','Kod 6-cyfrowy','Zweryfikuj','Anuluj','Weryfikacja nieudana. Sprawdź kod lub zaloguj się ponownie.','Skonfiguruj','Wybierz składnik','Weryfikacja anulowana.']};
 const w=()=>words[TMTI18n.lang]||words.en;
 const extra={
 fr:['Sur ton téléphone, installe Microsoft Authenticator ou Google Authenticator. Ajoute un compte puis scanne ce QR code.','Afficher la clé manuelle','Masquer la clé','Remplacer la configuration inachevée','Une configuration non vérifiée existe. Remplace-la pour créer une nouvelle clé.','QR code indisponible : utilise la clé manuelle.','Ouvre ton application et saisis le code temporaire.','Ne partage jamais le QR code ni la clé.'],
 en:['On your phone, install Microsoft Authenticator or Google Authenticator. Add an account and scan this QR code.','Show manual key','Hide key','Replace unfinished setup','An unverified setup exists. Replace it to generate a new key.','QR code unavailable: use the manual key.','Open your app and enter the temporary code.','Never share the QR code or key.'],
 de:['Installiere Microsoft Authenticator oder Google Authenticator auf deinem Telefon. Füge ein Konto hinzu und scanne den QR-Code.','Schlüssel anzeigen','Schlüssel ausblenden','Unvollständige Einrichtung ersetzen','Eine unbestätigte Einrichtung ist vorhanden. Ersetze sie durch einen neuen Schlüssel.','QR-Code nicht verfügbar: Schlüssel manuell eingeben.','Öffne die App und gib den temporären Code ein.','QR-Code und Schlüssel niemals teilen.'],
 it:['Installa Microsoft Authenticator o Google Authenticator sul telefono. Aggiungi un account e scansiona il QR.','Mostra chiave manuale','Nascondi chiave','Sostituisci configurazione incompleta','Esiste una configurazione non verificata. Sostituiscila per generare una nuova chiave.','QR non disponibile: usa la chiave manuale.','Apri l’app e inserisci il codice temporaneo.','Non condividere mai QR o chiave.'],
 es:['Instala Microsoft Authenticator o Google Authenticator en tu teléfono. Añade una cuenta y escanea el QR.','Mostrar clave manual','Ocultar clave','Sustituir configuración incompleta','Hay una configuración sin verificar. Sustitúyela para generar una nueva clave.','QR no disponible: usa la clave manual.','Abre la app e introduce el código temporal.','Nunca compartas el QR ni la clave.'],
 pl:['Zainstaluj Microsoft Authenticator lub Google Authenticator na telefonie. Dodaj konto i zeskanuj kod QR.','Pokaż klucz ręczny','Ukryj klucz','Zastąp niedokończoną konfigurację','Istnieje niezweryfikowana konfiguracja. Zastąp ją nowym kluczem.','Kod QR niedostępny: użyj klucza ręcznego.','Otwórz aplikację i wpisz kod tymczasowy.','Nigdy nie udostępniaj kodu QR ani klucza.']};
 const h=()=>extra[TMTI18n.lang]||extra.en;
 const mobileWords={
 fr:['Sur le même téléphone : copie la clé, ouvre ton application et ajoute un compte avec une clé de configuration (TOTP).','Copier la clé','Clé copiée. Colle-la dans ton application puis efface le presse-papiers.','Copie indisponible : sélectionne et copie la clé manuellement.'],
 en:['On the same phone: copy the key, open your authenticator and add an account using a setup key (TOTP).','Copy key','Key copied. Paste it into your app, then clear the clipboard.','Copy unavailable: select and copy the key manually.'],
 de:['Auf demselben Telefon: Schlüssel kopieren, Authenticator öffnen und ein Konto mit Einrichtungsschlüssel (TOTP) hinzufügen.','Schlüssel kopieren','Schlüssel kopiert. In die App einfügen, dann die Zwischenablage leeren.','Kopieren nicht möglich: Schlüssel manuell auswählen und kopieren.'],
 it:['Sullo stesso telefono: copia la chiave, apri l’app e aggiungi un account con chiave di configurazione (TOTP).','Copia chiave','Chiave copiata. Incollala nell’app, poi svuota gli appunti.','Copia non disponibile: seleziona e copia la chiave manualmente.'],
 es:['En el mismo teléfono: copia la clave, abre la aplicación y añade una cuenta con clave de configuración (TOTP).','Copiar clave','Clave copiada. Pégala en la aplicación y borra el portapapeles.','Copia no disponible: selecciona y copia la clave manualmente.'],
 pl:['Na tym samym telefonie: skopiuj klucz, otwórz aplikację i dodaj konto za pomocą klucza konfiguracji (TOTP).','Kopiuj klucz','Skopiowano klucz. Wklej go w aplikacji, a następnie wyczyść schowek.','Kopiowanie niedostępne: zaznacz i skopiuj klucz ręcznie.']};
 const m=()=>mobileWords[TMTI18n.lang]||mobileWords.en;
 const backupWords={
  fr:['MFA de secours','Confirmer le facteur actuel','Authentificateur de secours','Configure une nouvelle clé sur un appareil indépendant. Conserve ton authentificateur actuel.','Configurer le secours','Deux facteurs TOTP sont déjà vérifiés. Utilise le sélecteur lors de la connexion.','Facteur de secours vérifié. Teste-le dans une nouvelle fenêtre privée.','Principal','Secours','Utilise un autre appareil. Ne partage jamais la clé ni le QR code.','Une configuration de secours inachevée existe. Une nouvelle clé sera créée sans supprimer de facteur.'],
  en:['Backup MFA','Confirm current factor','Backup authenticator','Set up a new key on a separate device. Keep your current authenticator.','Set up backup','Two TOTP factors are already verified. Use the selector at sign-in.','Backup factor verified. Test it in a new private window.','Primary','Backup','Use a separate device. Never share the key or QR code.','An unfinished backup setup exists. A new key will be created without deleting any factor.'],
  de:['Backup-MFA','Aktuellen Faktor bestätigen','Backup-Authenticator','Richte einen neuen Schlüssel auf einem separaten Gerät ein. Behalte deinen aktuellen Authenticator.','Backup einrichten','Zwei TOTP-Faktoren sind bereits bestätigt. Wähle den Faktor bei der Anmeldung.','Backup-Faktor bestätigt. Teste ihn in einem neuen privaten Fenster.','Primär','Backup','Nutze ein separates Gerät. Teile niemals Schlüssel oder QR-Code.','Eine unvollständige Backup-Einrichtung ist vorhanden. Ein neuer Schlüssel wird erstellt, ohne Faktoren zu löschen.'],
  it:['MFA di riserva','Conferma fattore attuale','Autenticatore di riserva','Configura una nuova chiave su un dispositivo separato. Conserva l’autenticatore attuale.','Configura riserva','Due fattori TOTP sono già verificati. Usa il selettore all’accesso.','Fattore di riserva verificato. Provalo in una nuova finestra privata.','Principale','Riserva','Usa un dispositivo separato. Non condividere mai la chiave o il QR.','Esiste una configurazione di riserva incompleta. Verrà creata una nuova chiave senza eliminare fattori.'],
  es:['MFA de respaldo','Confirmar factor actual','Autenticador de respaldo','Configura una clave nueva en otro dispositivo. Conserva el autenticador actual.','Configurar respaldo','Ya hay dos factores TOTP verificados. Usa el selector al iniciar sesión.','Factor de respaldo verificado. Pruébalo en una nueva ventana privada.','Principal','Respaldo','Usa otro dispositivo. Nunca compartas la clave ni el QR.','Hay una configuración de respaldo incompleta. Se creará una clave nueva sin eliminar factores.'],
  pl:['Zapasowe MFA','Potwierdź obecny składnik','Zapasowy uwierzytelniacz','Skonfiguruj nowy klucz na osobnym urządzeniu. Zachowaj obecny uwierzytelniacz.','Skonfiguruj zapasowy','Dwa składniki TOTP są już zweryfikowane. Wybierz składnik przy logowaniu.','Zapasowy składnik zweryfikowany. Przetestuj go w nowym oknie prywatnym.','Główny','Zapasowy','Użyj osobnego urządzenia. Nigdy nie udostępniaj klucza ani kodu QR.','Istnieje niedokończona konfiguracja zapasowa. Nowy klucz zostanie utworzony bez usuwania składników.']};
 const b=()=>backupWords[TMTI18n.lang]||backupWords.en;
 const primaryPrefix='TMT ',backupPrefix='TMT secours ';
 const pendingPrefix=mode=>mode==='backup'?backupPrefix:primaryPrefix;
 const revokeWords={
  fr:['Révoquer le secours','Révoquer le facteur de secours ?','Saisis le code du facteur principal. Seul le facteur de secours sera révoqué.','Facteur de secours révoqué. Tu peux configurer KeePassXC.'],
  en:['Revoke backup','Revoke the backup factor?','Enter the code from your primary authenticator. Only the backup factor will be revoked.','Backup factor revoked. You can now set up KeePassXC.'],
  de:['Backup widerrufen','Backup-Faktor widerrufen?','Gib den Code des primären Authenticators ein. Nur der Backup-Faktor wird widerrufen.','Backup-Faktor widerrufen. Du kannst jetzt KeePassXC einrichten.'],
  it:['Revoca riserva','Revocare il fattore di riserva?','Inserisci il codice dell’autenticatore principale. Verrà revocato solo il fattore di riserva.','Fattore di riserva revocato. Ora puoi configurare KeePassXC.'],
  es:['Revocar respaldo','¿Revocar el factor de respaldo?','Introduce el código del autenticador principal. Solo se revocará el factor de respaldo.','Factor de respaldo revocado. Ya puedes configurar KeePassXC.'],
  pl:['Usuń zapasowy składnik','Usunąć zapasowy składnik?','Wpisz kod z głównego uwierzytelniacza. Usunięty zostanie tylko składnik zapasowy.','Zapasowy składnik usunięty. Możesz skonfigurować KeePassXC.']
 };
 const rw=()=>revokeWords[TMTI18n.lang]||revokeWords.en;
 function backupPair(user){
  if(!Array.isArray(user?.factors))return null;
  const verified=user.factors.filter(f=>f.status==='verified');
  if(verified.length!==2||verified.some(f=>f.factor_type!=='totp'||!uuid(f.id)))return null;
  const backup=verified.filter(f=>f.friendly_name?.startsWith(backupPrefix));
  const primary=verified.filter(f=>f.friendly_name?.startsWith(primaryPrefix)&&!f.friendly_name.startsWith(backupPrefix));
  return backup.length===1&&primary.length===1&&backup[0].id!==primary[0].id?{primary:primary[0],backup:backup[0]}:null;
 }
 function samePair(a,b){return !!(a&&b&&a.primary.id===b.primary.id&&a.backup.id===b.backup.id);}

 function qrImage(value){
  if(typeof value!=='string'||value.length>2000000)return null;
  try{
   let raw=value.trim();
   if(/^data:image\/svg\+xml(?:;charset=[a-z0-9-]+)?(?:;base64)?,/i.test(raw)){
    const comma=raw.indexOf(','),header=raw.slice(0,comma),payload=raw.slice(comma+1);
    raw=/;base64$/i.test(header)?atob(payload):/^\s*</.test(payload)?payload:decodeURIComponent(payload);
   }
   if(/<!DOCTYPE|<!ENTITY/i.test(raw))return null;
   const doc=new DOMParser().parseFromString(raw,'image/svg+xml'),root=doc.documentElement;
   if(root.localName!=='svg'||root.namespaceURI!=='http://www.w3.org/2000/svg'||doc.querySelector('parsererror'))return null;
   const allowed=new Set(['svg','g','rect','path','circle','line','polygon','polyline','title','desc','defs','clipPath']);
   for(const node of [root,...root.querySelectorAll('*')]){
    if(node.namespaceURI!==root.namespaceURI||!allowed.has(node.localName))return null;
    for(const attr of node.attributes)if(/^on/i.test(attr.localName)||/^(href|src)$/i.test(attr.localName)||/url\s*\(\s*[^#]/i.test(attr.value)||/javascript:/i.test(attr.value))return null;
   }
   return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(root));
  }catch{return null;}
 }
 const fail=()=>Error(w()[6]),cancelled=()=>Error(w()[9]);
 const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
 function claims(t){try{const p=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,'=')));}catch{return {};}}
 const isAal2=(t,id,fresh=true)=>{const c=claims(t);return c.aal==='aal2'&&c.sub===id&&c.iss===BASE+'/auth/v1'&&Number.isFinite(c.exp)&&(!fresh||c.exp>Date.now()/1000);};
 const call=(j,path,body)=>request('/auth/v1/'+path,{method:body===undefined?'GET':'POST',body,token:j.access_token});
 async function prepare(j,mode='login',expected=null){
  if(localDemo||!prodHost()||!navigator.onLine||!j?.access_token||!uuid(j?.user?.id))throw fail();
  if(j.user.is_anonymous===true){if(mode==='login')return {skip:true};throw fail();}
  const admin=await request('/rest/v1/rpc/t9a_admin_mfa_required',{method:'POST',body:{},token:j.access_token});
  if(admin===false&&mode==='login')return {skip:true};
  if(admin!==true)throw fail();
  const user=await call(j,'user');if(user?.id!==j.user.id||user.is_anonymous===true)throw fail();
  const aal2=isAal2(j.access_token,user.id);
  if(mode==='login'&&aal2)return {skip:true};
  if(mode!=='login'&&!aal2)throw fail();
  if(user.factors!=null&&!Array.isArray(user.factors))throw fail();
  const all=user.factors||[],verified=all.filter(f=>f.status==='verified');
  const factors=verified.filter(f=>f.factor_type==='totp'&&uuid(f.id));
  const priority=f=>f.friendly_name?.startsWith(backupPrefix)?2:f.friendly_name?.startsWith(primaryPrefix)?0:1;
  factors.sort((a,b)=>priority(a)-priority(b));
  if(verified.length&&!factors.length)throw fail();
  if(mode==='revoke'){
   const pair=backupPair(user);
   if(!samePair(pair,expected))throw fail();
   return {skip:false,factors:[pair.primary],pending:[]};
  }

  if(mode!=='login'){
   if(factors.length>=2)throw Error(b()[5]);
   if(factors.length!==1||verified.length!==1)throw fail();
   if(mode==='reauth')return {skip:false,factors,pending:[]};
   if(mode==='backup')return {skip:false,factors:[],keep:factors[0].id,pending:all.filter(f=>f.status==='unverified'&&f.factor_type==='totp'&&uuid(f.id)&&typeof f.friendly_name==='string'&&f.friendly_name.startsWith(backupPrefix)).map(f=>f.id)};
   throw fail();
  }
  return {skip:false,factors,pending:all.filter(f=>f.status==='unverified'&&f.factor_type==='totp'&&uuid(f.id)&&typeof f.friendly_name==='string'&&f.friendly_name.startsWith(primaryPrefix)).map(f=>f.id)};
 }
 async function replacePending(j,ids,mode='login'){
  if(!ids.length)return;
  const user=await call(j,'user');if(user?.id!==j.user.id||!Array.isArray(user.factors))throw fail();
  for(const id of ids){const f=user.factors.find(x=>x.id===id);if(!f)continue;if(f.status!=='unverified'||f.factor_type!=='totp'||!f.friendly_name?.startsWith(pendingPrefix(mode)))throw fail();await request('/auth/v1/factors/'+id,{method:'DELETE',token:j.access_token});}
 }
 async function enroll(j,mode='login'){
  const f=await call(j,'factors',{factor_type:'totp',friendly_name:pendingPrefix(mode)+new Date().toISOString(),issuer:mode==='backup'?'TMT secours':'TMT'});
  if(!uuid(f?.id)||typeof f?.totp?.secret!=='string'||!/^[A-Z2-7]{16,128}={0,6}$/i.test(f.totp.secret))throw fail();
  return f;
 }
 async function verify(j,id,code){
  if(!uuid(id)||!/^\d{6}$/.test(code))throw fail();
  const c=await call(j,'factors/'+id+'/challenge',{});
  if(!uuid(c?.id))throw fail();
  const v=await call(j,'factors/'+id+'/verify',{challenge_id:c.id,code});
  if(!v?.access_token||typeof v.refresh_token!=='string'||!v.refresh_token||v.user?.id!==j.user.id||!isAal2(v.access_token,j.user.id))throw fail();
  const user=await call(v,'user');
  if(user?.id!==j.user.id||user.is_anonymous===true||!Array.isArray(user.factors)||!user.factors.some(f=>f.id===id&&f.status==='verified'&&f.factor_type==='totp'))throw fail();
  return {...v,user};
 }
 async function revoke(j,expected){
  if(!isAal2(j.access_token,j.user.id))throw fail();
  const user=await call(j,'user');
  const pair=backupPair(user);
  if(user?.id!==j.user.id||!samePair(pair,expected))throw fail();
  await request('/auth/v1/factors/'+pair.backup.id,{method:'DELETE',token:j.access_token});
  const updated=await call(j,'user');
  if(updated?.id!==j.user.id||!Array.isArray(updated.factors)||
     updated.factors.some(f=>f.id===pair.backup.id)||
     !updated.factors.some(f=>f.id===pair.primary.id&&f.status==='verified'&&f.factor_type==='totp'))throw fail();
  return {...j,user:updated};
 }
 async function complete(j,mode='login',expected=null){
  const p=await prepare(j,mode,expected);if(p.skip)return j;
  const backup=mode==='backup',reauth=mode==='reauth',revoking=mode==='revoke';
  const l=w(),help=h(),prior=document.activeElement,dialog=document.createElement('dialog'),title=document.createElement('h2'),description=document.createElement('p'),setup=document.createElement('button'),form=document.createElement('form'),label=document.createElement('label'),code=document.createElement('input'),submit=document.createElement('button'),cancel=document.createElement('button'),status=document.createElement('p'),factorLabel=document.createElement('label'),factor=document.createElement('select'),qr=document.createElement('img'),secret=document.createElement('p'),manual=document.createElement('button'),copy=document.createElement('button'),copyRow=document.createElement('div'),mobileHelp=document.createElement('p'),scan=document.createElement('div'),warning=document.createElement('p'),row=document.createElement('div'),actions=document.createElement('div'),pending=document.createElement('p');
  dialog.id='tmtAdminMfa';dialog.setAttribute('aria-labelledby','tmtAdminMfaTitle');
  // Keep the mobile keyboard closed until the user taps the verification field.
  const touch=window.matchMedia('(pointer:coarse)').matches;
  if(touch){title.tabIndex=-1;title.setAttribute('autofocus','');}
  // Keep the dialog inside the visible viewport as the keyboard opens.
  let frame=0;const viewport=window.visualViewport;
  function place(){
   if(!dialog.open)return;
   const vw=viewport?.width||document.documentElement.clientWidth;
   const vh=viewport?.height||document.documentElement.clientHeight;
   const width=Math.min(440,Math.max(0,vw-24));
   const codeFocused=document.activeElement===code;
   const style=dialog.style;
   style.setProperty('position','fixed','important');
   style.setProperty('inset','auto','important');
   style.setProperty('margin','0','important');
   style.setProperty('box-sizing','border-box');
   style.setProperty('width',width+'px','important');
   style.setProperty('max-height',Math.max(0,vh-24)+'px','important');
   style.setProperty('overflow-y','auto','important');
   const left=(viewport?.offsetLeft||0)+(vw-width)/2;
   const top=(viewport?.offsetTop||0)+(touch&&codeFocused?12:Math.max(12,(vh-dialog.offsetHeight)/2));
   style.setProperty('left',left+'px','important');
   style.setProperty('top',top+'px','important');
   if(codeFocused){
    const bounds=dialog.getBoundingClientRect(),field=row.getBoundingClientRect();
    const lower=bounds.top+dialog.clientHeight-12,upper=bounds.top+12;
    if(field.bottom>lower)dialog.scrollTop+=field.bottom-lower;
    else if(field.top<upper)dialog.scrollTop-=upper-field.top;
   }
  }
  function schedulePlace(){if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=0;place();});}
  const focusControl=control=>{try{control.focus({preventScroll:true});}catch{control.focus();}place();schedulePlace();};
  const observer=new ResizeObserver(schedulePlace);
  title.id='tmtAdminMfaTitle';title.textContent=revoking?rw()[1]:backup?b()[2]:reauth?b()[1]:l[0];description.className='mfa-description';description.textContent=revoking?rw()[2]:backup?b()[3]:p.factors.length?help[6]:help[0];setup.type='button';setup.className='primary';setup.textContent=backup?b()[4]:p.pending.length?help[3]:l[7];setup.hidden=!!p.factors.length;
  pending.className='mfa-pending';pending.textContent=backup?b()[10]:help[4];pending.hidden=!!p.factors.length||!p.pending.length;
  factorLabel.textContent=l[8];factor.id='tmtMfaFactor';factorLabel.htmlFor=factor.id;factorLabel.hidden=factor.hidden=p.factors.length<2;
  for(const [i,f] of p.factors.entries()){const o=document.createElement('option');o.value=f.id;const name=f.friendly_name||'';o.textContent=name.startsWith(backupPrefix)?b()[8]+' · '+name.slice(backupPrefix.length):name.startsWith(primaryPrefix)?b()[7]+' · '+name.slice(primaryPrefix.length):name||('TOTP '+(i+1));factor.append(o);}
  scan.className='mfa-scan';scan.hidden=true;qr.hidden=true;qr.alt=l[2];manual.type='button';manual.className='mfa-manual';manual.textContent=help[1];manual.setAttribute('aria-expanded','false');secret.hidden=true;secret.className='mfa-secret';secret.id='tmtMfaManualKey';manual.setAttribute('aria-controls',secret.id);
  warning.className='mfa-warning';warning.textContent=help[7];mobileHelp.className='mfa-mobile-help';mobileHelp.textContent=backup?b()[9]:m()[0];copy.type='button';copy.className='mfa-copy';copy.textContent=m()[1];copyRow.className='mfa-copy-row';copyRow.append(copy,manual);scan.append(qr,mobileHelp,copyRow,secret,warning);
  label.textContent=l[3];code.id='tmtMfaCode';label.htmlFor=code.id;code.type='text';code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=6;code.pattern='[0-9]{6}';code.required=true;
  if(touch){label.tabIndex=-1;code.style.fontSize='16px';}
  code.addEventListener('focus',schedulePlace);
  submit.type='submit';submit.className='primary';submit.textContent=revoking?rw()[0]:l[4];cancel.type='button';cancel.textContent=l[5];status.className='mfa-status';status.setAttribute('role','status');form.hidden=!p.factors.length;
  row.className='mfa-code-row';row.append(code,submit);form.append(label,row);actions.className='mfa-actions';actions.append(cancel);dialog.append(title,description,pending,setup,scan,factorLabel,factor,form,status,actions);document.body.append(dialog);
  try{return await new Promise((resolve,reject)=>{
   let busy=false,done=false,enrolled=null;
   const locked=v=>{busy=v;setup.disabled=submit.disabled=cancel.disabled=factor.disabled=code.disabled=manual.disabled=copy.disabled=v;};
   const finish=(value,error)=>{if(done)return;done=true;code.value='';secret.textContent='';qr.removeAttribute('src');error?reject(error):resolve(value);};
   manual.onclick=()=>{if(!enrolled||busy)return;const open=secret.hidden;secret.textContent=open?enrolled.totp.secret:'';secret.hidden=!open;manual.textContent=open?help[2]:help[1];manual.setAttribute('aria-expanded',String(open));place();schedulePlace();};
   copy.onclick=async()=>{if(!enrolled||busy||done)return;try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(enrolled.totp.secret);if(!done)status.textContent=m()[2];}catch{if(done)return;if(secret.hidden)manual.click();status.textContent=m()[3];try{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(secret);selection.removeAllRanges();selection.addRange(range);}catch{}}};
   cancel.onclick=()=>{if(!busy)finish(null,cancelled());};
   dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)finish(null,cancelled());});
   dialog.addEventListener('close',()=>finish(null,cancelled()));
   setup.onclick=async()=>{if(busy||done||enrolled)return;locked(true);status.textContent='';try{
    if(!backup)await replacePending(j,p.pending,mode);enrolled=await enroll(j,mode);if(done)return;setup.hidden=true;pending.hidden=true;description.textContent=backup?b()[3]:help[0];scan.hidden=false;
    const image=qrImage(enrolled.totp.qr_code);
    qr.onerror=()=>{qr.hidden=true;qr.removeAttribute('src');status.textContent=help[5];};
    if(image){qr.src=image;qr.hidden=false;}else status.textContent=help[5];
    form.hidden=false;locked(false);focusControl(touch?label:code);
   }catch{status.textContent=l[6];locked(false);setup.disabled=true;}};
   form.onsubmit=async e=>{e.preventDefault();if(busy||done||!form.reportValidity())return;const value=code.value;locked(true);status.textContent='';try{const v=await verify(j,enrolled?.id||factor.value,value);
    if(backup&&(!enrolled||enrolled.id===p.keep||!v.user.factors.some(f=>f.id===p.keep&&f.status==='verified'&&f.factor_type==='totp')))throw fail();
    finish(v,null);}catch{code.value='';status.textContent=l[6];locked(false);focusControl(code);}};
   try{if(touch)prior?.blur();dialog.showModal();focusControl(touch?title:(p.factors.length?code:setup));observer.observe(dialog);window.addEventListener('resize',schedulePlace);window.addEventListener('scroll',schedulePlace,{passive:true});viewport?.addEventListener('resize',schedulePlace);viewport?.addEventListener('scroll',schedulePlace);window.addEventListener('pageshow',schedulePlace);document.addEventListener('visibilitychange',schedulePlace);}catch{finish(null,fail());}
  });}finally{observer.disconnect();window.removeEventListener('pageshow',schedulePlace);document.removeEventListener('visibilitychange',schedulePlace);cancelAnimationFrame(frame);window.removeEventListener('resize',schedulePlace);window.removeEventListener('scroll',schedulePlace);viewport?.removeEventListener('resize',schedulePlace);viewport?.removeEventListener('scroll',schedulePlace);code.value='';secret.textContent='';qr.removeAttribute('src');if(dialog.open)dialog.close();dialog.remove();if(prior?.isConnected)try{prior.focus()}catch{}}
 }
 return Object.freeze({complete,prepare,enroll,verify,isAal2,backupLabel:()=>b()[0],backupSuccess:()=>b()[6],backupPair,revoke,revokeLabel:()=>rw()[0],revokeSuccess:()=>rw()[3]});
})();
let mfaBackupBusy=false;
function backupMfaAvailable(){return !!(session&&data?.admin&&!matrixMode&&!localDemo&&!dynamicDemo&&!teamToken&&!inviteToken&&session.user?.is_anonymous!==true);}
function syncBackupMfaButton(){
 const control=$('adminBackupMfa');control.textContent=TMTAdminMfa.backupLabel();control.hidden=$('adminSecurityActions').hidden=!backupMfaAvailable();
 control.disabled=mfaBackupBusy||!navigator.onLine||!navigator.locks||!session||!TMTAdminMfa.isAal2(session.access_token,session.user.id,false);control.setAttribute('aria-busy',String(mfaBackupBusy));
 const revoke=$('adminRevokeBackupMfa');
 revoke.textContent=TMTAdminMfa.revokeLabel();
 revoke.hidden=control.hidden||!TMTAdminMfa.backupPair(session?.user);
 revoke.disabled=control.disabled;
 revoke.setAttribute('aria-busy',String(mfaBackupBusy));

}
async function configureBackupMfa(revoking=false){
 if(mfaBackupBusy||!backupMfaAvailable()||!navigator.onLine||!navigator.locks)return;
 const account=session.user.id,expected=revoking?TMTAdminMfa.backupPair(session.user):null;
 if(revoking&&!expected)return;
 mfaBackupBusy=true;syncBackupMfaButton();
 try{
  // Resolve any refresh before taking the same per-account refresh lock.
  await token();
  await navigator.locks.request(prefix+'refresh',async()=>{
   let saved=read(sessionKey,null);
   const current=()=>backupMfaAvailable()&&session?.user?.id===account&&read(sessionKey,null)?.access_token===saved?.access_token;
   const check=()=>{if(!current()||!TMTAdminMfa.isAal2(saved?.access_token||'',account))throw Error(TMTI18n.t('Session expirée : reconnecte-toi.'));};
   const persist=v=>{
    if(!current()||!TMTAdminMfa.isAal2(v?.access_token||'',account)||v.user?.id!==account||typeof v.refresh_token!=='string'||!v.refresh_token)throw Error(TMTI18n.t('Session expirée : reconnecte-toi.'));
    const fresh={...v,expires_at:v.expires_at||Math.floor(Date.now()/1000)+(v.expires_in||3600)};
    storeSession(fresh);saved=fresh;
   };
   check();
   if(revoking){
    persist(await TMTAdminMfa.complete(saved,'revoke',expected));
    check();
    persist(await TMTAdminMfa.revoke(saved,expected));
   }else{
    persist(await TMTAdminMfa.complete(saved,'reauth'));
    check();
    persist(await TMTAdminMfa.complete(saved,'backup'));
   }
  });
  notify(revoking?TMTAdminMfa.revokeSuccess():TMTAdminMfa.backupSuccess());
 }finally{mfaBackupBusy=false;syncBackupMfaButton();if($('adminBackupMfa').getClientRects().length)$('adminBackupMfa').focus();else if($('accountToggle').getClientRects().length)$('accountToggle').focus();}
}
async function acceptSession(j){if(!j?.access_token||!j?.user?.id)throw Error(TMTI18n.t("Session non reçue"));storeSession({...j,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600)});if(!dynamicDemo)await initRecovery();loadLocal()}
async function token(){if(localDemo)throw Error(TMTI18n.t("Mode démonstration : aucun jeton serveur."));if(!session)throw Error(TMTI18n.t("Connexion requise"));const refresh=async()=>{const saved=read(sessionKey,null);if(!saved||saved.user.id!==session.user.id)throw Error(TMTI18n.t("Session modifiée dans un autre onglet"));session=saved;if(session.expires_at>Date.now()/1000+60)return session.access_token;const j=await auth('token?grant_type=refresh_token',{refresh_token:session.refresh_token});if(j.user.id!==session.user.id)throw Error(TMTI18n.t("Identité inattendue"));storeSession({...j,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600)});return session.access_token};return navigator.locks?navigator.locks.request(prefix+'refresh',refresh):refresh()}
async function api(path,method='GET',body,prefer){return request('/rest/v1/'+path,{method,body,prefer,token:await token()})}
const rpc=(name,body={})=>api('rpc/'+name,'POST',body);
const query=(table,filters={})=>table+'?'+new URLSearchParams(filters).toString();
async function all(table,filters={}){let rows=[];for(let i=0;i<100;i++){const page=await api(query(table,{select:'*',...filters,limit:500,offset:500*i}));rows.push(...page);if(page.length<500)return rows}throw Error(TMTI18n.t("Limite de lecture dépassée"))}
const eq=x=>'eq.'+x;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
function options(id,items,value,placeholder=TMTI18n.t("— Choisir —")){const s=$(id);s.replaceChildren(new Option(placeholder,''),...items.map(([v,t])=>new Option(t,v)));s.value=String(value??'');if(!s.value)s.value='';if(id==='round')requestAnimationFrame(fitRoundSelect);return s.value}
function fitRoundSelect(){const s=$('round');if(!s||!s.getClientRects().length)return;const cs=getComputedStyle(s),ctx=document.createElement('canvas').getContext('2d');ctx.font=[cs.fontWeight,cs.fontSize,cs.fontFamily].join(' ');const label=s.selectedOptions[0]?.textContent||'';s.style.setProperty('--round-natural-width',Math.ceil(ctx.measureText(label).width+44)+'px');}
window.addEventListener('resize',fitRoundSelect);document.fonts?.ready.then(fitRoundSelect);$('round').addEventListener('change',()=>requestAnimationFrame(fitRoundSelect));
const who=()=>data?.members.find(m=>m.team_id===context.team&&m.user_id===session?.user?.id);
const isCaptain=p=>!!p&&[...(data?.captains||[]),...(data?.members||[]).filter(m=>m.role==='captain')].some(m=>m.player_id===(p.id||p.player_id)&&(!p.team_id||m.team_id===p.team_id));
function playerNameNode(p,tag='span',cls='',captain=isCaptain(p),fallback='—'){const n=el(tag,null,cls);n.classList.add('tmt-player-name');n.title=p?.nickname||p?.name||fallback;if(captain){const star=el('span','★','captain-star');star.title=TMTI18n.t("Capitaine");star.setAttribute('aria-label',TMTI18n.t("Capitaine"));n.append(star);}n.append(document.createTextNode(p?.nickname||p?.name||fallback));return n;}
const tour=()=>data?.tournaments.find(t=>t.id===context.t);
const teams=()=>data?.teams.filter(t=>t.tournament_id===context.t)||[];
const roster=t=>(data?.players.filter(p=>p.team_id===t)||[]).sort((a,b)=>a.display_order-b.display_order||a.name.localeCompare(b.name));
const round=()=>{const base=data?.rounds.find(r=>r.tournament_id===context.t&&r.round_number===+context.r);const op=scenarioOp(),scoped=op&&contextAllowed(op)?{deployment:op.value.deploy,primary_objective:op.value.primary}:data?.teamScenarios?.find(r=>r.team_id===context.team&&r.round_number===+context.r);return base&&scoped?{...base,...scoped}:base;};
const matches=()=>allContextMatches().filter(m=>m.tournament_id===context.t&&m.own_team_id===context.team&&m.round_number===+context.r)||[];
const match=()=>matches().find(m=>m.opponent_team_id===context.away);
// R45: preallocated tournament rounds are not yet team encounters.
const restrictedRounds=()=>!!who()&&!data?.admin&&!matrixMode&&(!localDemo||adminPreviewRequested);
function registeredRounds(serverOnly=false){
 const rows=serverOnly?(data?.matches||[]):allContextMatches(),limit=Number(tour()?.round_count)||0;
 return [...new Set(rows.filter(m=>m.tournament_id===context.t&&m.own_team_id===context.team&&Number.isInteger(+m.round_number)&&+m.round_number>=1&&+m.round_number<=limit).map(m=>+m.round_number))].sort((a,b)=>a-b);
}
function roundChoices(){
 const count=Number(tour()?.round_count)||0;
 if(!restrictedRounds())return Array.from({length:count},(_,i)=>i+1);
 if(!count)return [];
 const captain=who()?.role==='captain',created=registeredRounds(!captain),last=created.at(-1)||0,current=Number(context.r);
 const available=created.length?[...created]:[1];
 if(captain&&current===last+1&&current<=count&&!available.includes(current))available.push(current);
 return available;
}
function roundIsValidated(){
 const m=match(),r=round();
 return !!(m&&r?.deployment&&r?.primary_objective&&!roundDrafts.has(roundKey())&&!ctxConflicts.has(scenarioOpKey())&&!ctxConflicts.has(TMTContextOps.matchKey(m)));
}
function updateRoundValidation(){
 const b=$('validateRound'),d=roundDrafts.get(roundKey())||roundValues(round());
 const captain=inWorkspace()&&who()?.role==='captain';
 const editable=captain&&!!round()&&(localDemo||data.teamScenariosAvailable)&&!scenarioBusy&&!roundValidating&&!ctxBlocked&&!recoveryBlocked&&!busy&&!ctxFlushing;
 b.hidden=!captain;
 if(roundValidating&&captain)for(const id of ['round','opponent','deploy','primary'])$(id).disabled=true;
 b.disabled=!editable||!context.away||!d.deploy||!d.primary||(localDemo&&!adminPreviewRequested&&!match())||!!(match()&&roundIsValidated());
 const status=$('roundValidationStatus');
 status.textContent=captain&&roundIsValidated()?TMTI18n.t('Ronde validée'):'';
 if(captain&&roundIsValidated()&&(scenarioOp()||Object.values(ctxOps).some(o=>o.kind==='match'&&o.row.id===match()?.id)))status.textContent=TMTI18n.t('Ronde validée localement — synchronisation en attente');
}
function nextWorkspaceRound(){
 if(!restrictedRounds()||who()?.role!=='captain'||!roundIsValidated()||roundValidating||scenarioBusy||ctxBlocked||recoveryBlocked||busy||ctxFlushing)return null;
 const n=Number(context.r)+1,created=registeredRounds();
 if(n>Number(tour()?.round_count)||!data.rounds.some(r=>r.tournament_id===context.t&&+r.round_number===n))return null;
 return created.includes(n)||n===(created.at(-1)||0)+1?n:null;
}
const roundAlertMemory=new Map();
const roundAlertKey=()=>prefix+'round-seen:'+session?.user?.id+':'+context.t+':'+context.team;
function seenRound(){
 const key=roundAlertKey();if(roundAlertMemory.has(key))return roundAlertMemory.get(key);
 let value=null;try{value=read(key,null);}catch{}
 if(!Number.isInteger(value)||value<0){
  const created=registeredRounds(true),latest=created.at(-1)||0;
  value=created.includes(Number(context.r))?Number(context.r):Math.min(latest,1);
 }
 roundAlertMemory.set(key,value);try{write(key,value);}catch{}return value;
}
function acknowledgeRound(n){
 const key=roundAlertKey(),value=Math.max(seenRound(),Number(n)||0);
 roundAlertMemory.set(key,value);try{write(key,value);}catch{}
}
function renderRoundAlert(){
 const host=$('newRoundAlert');host.hidden=true;host.dataset.round='';
 if(!session||!data||!restrictedRounds()||localDemo||who()?.role!=='player'||inviteToken||teamToken)return;
 const latest=registeredRounds(true).at(-1)||0;
 if(latest<=seenRound())return;
 host.dataset.round=String(latest);
 $('newRoundAlertText').textContent=TMTI18n.t('Nouvelle ronde disponible : Ronde n°{n}').replace('{n}',String(latest));
 host.hidden=false;
}
$('nextRound').onclick=()=>{const n=nextWorkspaceRound();if(n===null)return;const existing=registeredRounds().includes(n);const message=existing?'Passer à la ronde {n} déjà enregistrée ? Les données précédentes restent conservées.':'Passer à la ronde {n} ? Le formulaire de la nouvelle ronde sera réinitialisé. Les rencontres, scénarios, estimations et appariements précédents restent conservés.';if(!confirm(TMTI18n.t(message).replace('{n}',String(n))))return;context.r=String(n);context.away='';show();};
$('openNewRound').onclick=()=>{const n=Number($('newRoundAlert').dataset.round);if(!registeredRounds(true).includes(n)||who()?.role!=='player'||document.querySelector('dialog[open]'))return;acknowledgeRound(n);context.r=String(n);context.away='';selectWorkspaceTab('round');};
$('dismissNewRound').onclick=()=>{const n=Number($('newRoundAlert').dataset.round);if(who()?.role==='player'&&registeredRounds(true).includes(n)){acknowledgeRound(n);renderRoundAlert();}};

const canManage=()=>data?.admin||who()?.role==='captain';
const key=(m,p,q)=>[m,p,q].join(':');
const record=(m,p,q)=>data?.estimates.find(e=>e.matchup_id===m&&e.player_id===p&&e.opponent_player_id===q);
const value=(m,p,q)=>queue[key(m,p,q)]?.value??record(m,p,q)?.estimate??'';
const riskOf=row=>row?.explosive===true;
const explosive=(m,p,q)=>{const pending=queue[key(m,p,q)];return labels.includes(value(m,p,q))&&(typeof pending?.explosive==='boolean'?pending.explosive:riskOf(record(m,p,q)));};
function markExplosive(td,m,p,q){if(!explosive(m,p,q))return;td.classList.add('a14-risk-cell');const flag=el('span','±5','a14-risk-label');flag.title=TMTI18n.t('Matchup explosif (±5 points)');if(td.matches('td,.mark')){const stack=el('span',null,'a14-risk-stack'),score=el('span',null,'a14-risk-score');for(const node of [...td.childNodes])if(node.nodeType===Node.TEXT_NODE)score.append(node);stack.append(score,flag);td.prepend(stack);}else td.append(flag);}

const labels=['0-3','4-6','7-9','10','11-13','14-16','17-20'];
const estimateBounds=[[0,3],[4,6],[7,9],[10,10],[11,13],[14,16],[17,20]];
const estimateMidpoints=estimateBounds.map(([lo,hi])=>(lo+hi)/2);
const factionCodes=Object.fromEntries(factions.map((f,i)=>[f,['BH','DL','DE','DH','EOS','HE','ID','KOE','OK','ONG','SA','SE','UD','VC','VS','WDG'][i]]));
function iconFor(p){const code=factionCodes[p.faction];if(!code)return el('span','?');const img=el('img',null,'faction-icon');img.src='./emblems/'+code+'.webp?v=0.10.38';img.alt='';return img}
function emblem(p){const e=el('span',null,'emblem');e.append(iconFor(p));return e}
function color(v){const i=labels.indexOf(v);return i<0?'':'c'+i}
const factionTints={"BH":"#753800","DL":"#a66ac5","DE":"#5a3286","DH":"#c3a300","EOS":"#ff0000","HE":"#219acf","ID":"#ff8000","KOE":"#0a53a8","OK":"#dc8274","ONG":"#11734b","SA":"#38e2c9","SE":"#72a448","UD":"#a49a48","VC":"#ad2f1d","VS":"#27ff00","WDG":"#000000"};
// A single tooltip fits the contents of the current list. Links to the full
// formatted list and the card selection buttons retain their usual actions.
function installArmyTooltip(){
 const tip=$('armyTooltip');
 let anchor=null,owner=null,openTimer,closeTimer,checkFrame=0,openingPoint=null,pendingTarget=null,pendingPoint=null,lastPointer=null;
 const observer=new MutationObserver(()=>{
   const current=anchor||pendingTarget;
   if(!current||current.isConnected&&current.getClientRects().length)return;
   const point=lastPointer;hide();
   // Pairing can replace the matrix while the mouse is stationary. Reacquire
   // the live trigger underneath the pointer instead of losing the hover.
   if(point)requestAnimationFrame(()=>{
     if(lastPointer!==point)return;
     const next=trigger(document.elementFromPoint(point.x,point.y));
     if(next)show(next,point);
   });
 });
 function hide(){
   clearTimeout(openTimer);clearTimeout(closeTimer);cancelAnimationFrame(checkFrame);checkFrame=0;observer.disconnect();
   owner?.removeAttribute('aria-describedby');anchor=null;owner=null;openingPoint=null;pendingTarget=null;pendingPoint=null;
   if(topLayer&&tip.matches(':popover-open'))tip.hidePopover();tip.hidden=true;
 }
 // Use a manual top-layer popover when available: it cannot be clipped by
 // a scrolled/transformed matrix. Keep the fixed-position fallback for older browsers.
 const topLayer=typeof tip.showPopover==='function'&&typeof tip.hidePopover==='function';
 if(topLayer)tip.setAttribute('popover','manual');
 function place(){
   if(!anchor||tip.hidden)return;
   const a=anchor.getBoundingClientRect(),v=window.visualViewport,root=document.documentElement;
   const vw=root.clientWidth||innerWidth,vh=root.clientHeight||innerHeight;
   const left=Math.max(0,v?.offsetLeft||0,root.clientLeft||0),top=Math.max(0,v?.offsetTop||0);
   const right=Math.min(vw,(v?.offsetLeft||0)+(v?.width||vw)),bottom=Math.min(vh,(v?.offsetTop||0)+(v?.height||vh));
   if(!anchor.isConnected||!a.width||!a.height||a.bottom<=top||a.top>=bottom||a.right<=left||a.left>=right){hide();return;}
   const margin=12,bounds={left:left+margin,top:top+margin,right:right-margin,bottom:bottom-margin};
   const availW=Math.floor(bounds.right-bounds.left),availH=Math.floor(bounds.bottom-bounds.top);
   if(availW<1||availH<1){hide();return;}
   const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,Math.max(lo,hi)));
   tip.style.visibility='hidden';tip.classList.remove('tip-columns','tip-flow','tip-overflow');
   Object.assign(tip.style,{left:'0px',top:'0px',right:'auto',bottom:'auto',width:'max-content',maxWidth:availW+'px',height:'auto',maxHeight:'none'});
   // Measure CSS coordinate scale and the actual origin (including browser gutters).
   const zero=tip.getBoundingClientRect();tip.style.left='100px';tip.style.top='100px';
   const probe=tip.getBoundingClientRect();const sx=(probe.left-zero.left)/100||1,sy=(probe.top-zero.top)/100||1;
   tip.style.left='0px';tip.style.top='0px';
   // Bound the bubble itself, not just its text; use one wrapping column.
   const w=Math.max(1,Math.min(560,Math.floor(availW/sx))),h=Math.max(1,Math.floor(availH/sy));
   tip.style.setProperty('--tmt-tip-max-inline',w+'px');tip.style.maxWidth=w+'px';
   tip.style.width=Math.min(w,Math.ceil(tip.getBoundingClientRect().width/sx))+'px';
   if(tip.getBoundingClientRect().height>availH){tip.classList.add('tip-overflow');tip.style.maxHeight=h+'px';}
   let rect=tip.getBoundingClientRect();const px=openingPoint?.x??a.left,py=openingPoint?.y??a.bottom,gap=12;
   let x=px+gap,y=py+gap;
   if(x+rect.width>bounds.right&&px-gap-rect.width>=bounds.left)x=px-gap-rect.width;
   if(y+rect.height>bounds.bottom&&py-gap-rect.height>=bounds.top)y=py-gap-rect.height;
   x=clamp(x,bounds.left,bounds.right-rect.width);y=clamp(y,bounds.top,bounds.bottom-rect.height);
   tip.style.left=(x-rect.left)/sx+'px';tip.style.top=(y-rect.top)/sy+'px';
   const correct=()=>{if(!anchor||tip.hidden)return;for(let i=0;i<4;i++){const r=tip.getBoundingClientRect();const dx=clamp(r.left,bounds.left,bounds.right-r.width)-r.left,dy=clamp(r.top,bounds.top,bounds.bottom-r.height)-r.top;if(Math.abs(dx)<.1&&Math.abs(dy)<.1)break;tip.style.left=(parseFloat(tip.style.left)+dx/sx)+'px';tip.style.top=(parseFloat(tip.style.top)+dy/sy)+'px';}};
   correct();cancelAnimationFrame(checkFrame);const current=anchor;checkFrame=requestAnimationFrame(()=>{checkFrame=0;if(anchor===current)correct();});tip.style.visibility='visible';
 }
 function show(target,point=null){
   clearTimeout(closeTimer);if(target===anchor&&!tip.hidden)return;hide();
   if(!target.isConnected||!target.getClientRects().length)return;
   const player=data?.players.find(p=>String(p.id)===target.dataset.armyPlayer);if(!player)return;
   const lines=String(player.army_list??'').split(/[\r\n\u2028\u2029]+/).map(s=>s.trim()).filter(Boolean);
   tip.replaceChildren(...(lines.length?lines.map(line=>el('div',line.replace(/^(\d+)\s*([-–—])\s*(\S+)/,'$1\u00a0$2\u00a0$3'),'army-tooltip-entry')):[el('div',TMTI18n.t("Liste d’armée non renseignée."),'army-tooltip-entry')]));
   anchor=target;openingPoint=point;owner=target.closest('button')||target;owner.setAttribute('aria-describedby',tip.id);
   tip.style.visibility='hidden';tip.hidden=false;
   if(topLayer&&tip.hasAttribute('popover')&&!tip.matches(':popover-open')){try{tip.showPopover();}catch{tip.removeAttribute('popover');}}
   tip.scrollTop=0;tip.scrollLeft=0;place();
   observer.observe($('app'),{childList:true,subtree:true});
 }
 function dismissSoon(){
   clearTimeout(openTimer);pendingTarget=null;pendingPoint=null;clearTimeout(closeTimer);
   closeTimer=setTimeout(()=>{if(!tip.matches(':hover')&&!anchor?.matches(':hover')&&!owner?.matches(':focus-visible'))hide();},150);
 }
 const trigger=node=>node instanceof Element?node.closest('[data-army-player]'):null;
 function queueHover(target,point){
   if(!target)return;
   clearTimeout(closeTimer);
   if(target===anchor&&!tip.hidden)return;
   if(target===pendingTarget){pendingPoint=point;return;}
   clearTimeout(openTimer);pendingTarget=target;pendingPoint=point;
   observer.observe($('app'),{childList:true,subtree:true});
   openTimer=setTimeout(()=>{
     const p=pendingPoint;pendingTarget=null;pendingPoint=null;
     if(!p)return;
     const live=trigger(document.elementFromPoint(p.x,p.y));
     if(live)show(live,p);else hide();
   },180);
 }
 document.addEventListener('pointerover',e=>{
   if(e.pointerType==='touch')return;
   lastPointer={x:e.clientX,y:e.clientY};
   if(tip.contains(e.target)){clearTimeout(closeTimer);return;}
   const target=trigger(e.target);if(target)queueHover(target,lastPointer);
 });
 document.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch')return;
   lastPointer={x:e.clientX,y:e.clientY};
   const target=trigger(e.target);if(target)queueHover(target,lastPointer);
 },{passive:true});
 document.addEventListener('pointerout',e=>{
   if(e.pointerType==='touch')return;
   const target=trigger(e.target);
   if(tip.contains(e.target)||target&&!target.contains(e.relatedTarget))dismissSoon();
 });
 document.addEventListener('focusin',e=>{
   const target=trigger(e.target)||e.target.closest('.p-card')?.querySelector('[data-army-player]');
   if(target&&e.target.matches(':focus-visible'))show(target);
 });
 document.addEventListener('focusout',()=>{if(anchor)dismissSoon();});
 document.addEventListener('pointerdown',e=>{if(!tip.contains(e.target))hide();},true);
 document.addEventListener('click',e=>{if(!tip.contains(e.target))hide();},true);
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'){if(!tip.hidden){e.preventDefault();e.stopPropagation();}hide();return;}
 });
 document.fonts?.ready.then(()=>{if(anchor)place();});
 window.addEventListener('resize',place);
 window.visualViewport?.addEventListener('resize',place);
 window.visualViewport?.addEventListener('scroll',place);
 window.addEventListener('scroll',e=>{if(e.target!==tip)place();},{capture:true,passive:true});
 window.addEventListener('blur',hide);
}
installArmyTooltip();

function person(p){
 const b=el('button',null,'person short-faction'), code=factionCodes[p.faction]||'?', faction=factionLabel(p.faction);
 const name=playerNameNode(p), handle=el('span',null,'index-handle');
 b.dataset.nickname=name.title;b.dataset.armyPlayer=p.id;name.removeAttribute('title');
 name.querySelector('.captain-star')?.removeAttribute('title');
 handle.append(...name.childNodes);name.append(handle);
 b.type='button';b.dataset.faction=code;b.style.setProperty('--faction-tint',factionTints[code]||'#ede9df');
 const identity=el('span',null,'matrix-id'),line=el('span',null,'faction-line'),text=el('span',null,'faction-text');
 text.append(el('span',faction,'faction-full'),el('span',code,'faction-code'));
 const divider=el('span','|','faction-divider');divider.setAttribute('aria-hidden','true');line.append(iconFor(p),divider,text);identity.append(name,line);b.append(identity);
 b.setAttribute('aria-label',b.dataset.nickname+' · '+faction+(isCaptain(p)?TMTI18n.t(" · Capitaine"):''));
 b.onclick=()=>{$('listTitle').textContent=p.name+' · '+faction+' · '+(p.army_points??'—')+' pts';$('listText').textContent=p.army_list;$('listDialog').showModal();};
 return b;
}
// Every estimate stays on the table. A short header links to its full name below if space runs out.
function fitMatrix(frame){
 const table=frame.querySelector('table');
 let key=frame.nextElementSibling?.matches('.matrix-key')?frame.nextElementSibling:null;
 const header=table?.tHead?.rows[0];
 if(!header||header.cells.length<2){key?.remove();return;}
 if(!frame.clientWidth)return;
 const opponents=Array.from(header.cells).slice(1).map(th=>th.querySelector('.person'));
 const players=Array.from(table.tBodies[0].rows,tr=>tr.cells[0].querySelector('.person'));
 // The browser lays out equally sized columns. Names are fitted to the resulting cell, never the reverse.
 const buttons=[...players,...opponents];
 const base=table.id==='matrix'?(frame.clientWidth<=460?12:14):(innerWidth>=1024&&innerHeight>=601?Math.max(13,Math.min(22,innerHeight*.013)):document.body.classList.contains('workspace-focused')&&innerHeight>=700?13:12);
 table.style.setProperty('--matrix-name-size',base+'px');
 table.style.setProperty('--matrix-name-scale','1');
 table.style.setProperty('--matrix-tracking','0px');
 // One font size per table and per label type; no wrapping or nickname inflation.
 const phoneMatrix=matchMedia('(max-width:700px), (any-pointer:coarse) and (max-width:950px) and (max-height:600px)').matches;
 table.classList.toggle('tmt-matrix-desktop',!phoneMatrix);
 const summary=table.id==='matrix'&&!phoneMatrix;
 for(const button of buttons){button.classList.remove('coded');button.classList.toggle('short-faction',!summary);}
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 function widthAt(node,size){const c=getComputedStyle(node);ctx.font=`${c.fontStyle} ${c.fontWeight} ${size}px ${c.fontFamily}`;return ctx.measureText(node.textContent).width;}
 function available(button){const el=button.querySelector('.matrix-id'),c=getComputedStyle(el);return Math.max(1,el.clientWidth-parseFloat(c.paddingLeft||0)-parseFloat(c.paddingRight||0)-2);}
 // A17: reserve only the height required for the rotated opponent identities.
 if(table.id==='matrix'){
  if(phoneMatrix){const required=Math.max(100,...opponents.map(button=>{const name=button.querySelector('.tmt-player-name'),code=button.querySelector('.faction-code');return Math.ceil(Math.max(widthAt(name,11),widthAt(code,8)+23)+12);}));const size=Math.min(170,required)+'px';if(table.style.getPropertyValue('--a17-summary-head')!==size)table.style.setProperty('--a17-summary-head',size);}
  else table.style.removeProperty('--a17-summary-head');
 }
 const compactDesktop=!summary&&!phoneMatrix;
 const compactPhone=phoneMatrix&&table.id!=='matrix';
 const nickBase=phoneMatrix?11:summary?15:base;let nickSize=nickBase;
 for(const button of buttons){const n=button.querySelector('.tmt-player-name');const star=n.querySelector('.captain-star');const width=widthAt(n,nickBase)-(star?widthAt(star,nickBase):0);const reserve=0;nickSize=Math.min(nickSize,nickBase*Math.max(1,available(button)-reserve)/Math.max(1,width+2));}
 nickSize=phoneMatrix?11:compactDesktop?Math.min(nickBase,Math.max(innerWidth>=1024&&innerHeight>=601?12:11,Math.floor(frame.clientWidth/(opponents.length+1)*.12*10)/10)):Math.max(1,Math.floor(nickSize*10)/10);
 const factionBase=summary?13.5:compactDesktop?(innerWidth>=1024?Math.max(9,Math.min(16,innerHeight*.009)):9):Math.min(10,nickSize*.82);let factionSize=factionBase;
 for(const button of buttons){const node=button.querySelector(summary?'.faction-full':'.faction-code'),line=button.querySelector('.faction-line'),c=getComputedStyle(line);const icon=line.querySelector('.faction-icon'),divider=line.querySelector('.faction-divider');const gap=parseFloat(c.columnGap)||0;const room=Math.max(1,available(button)-(icon?.offsetWidth||0)-(divider?.offsetWidth||0)-gap*2);factionSize=Math.min(factionSize,factionBase*room/Math.max(1,widthAt(node,factionBase)));}
 factionSize=Math.max(1,Math.floor((summary?factionSize:Math.min(factionSize,nickSize*.92))*10)/10);
 // Desktop nicknames are fitted independently of faction labels.
 // A long faction must never reduce every nickname.
 if(summary){nickSize=Math.max(10,nickSize);factionSize=Math.max(9,factionSize);}
 if(compactDesktop)factionSize=Math.max(7,factionSize);
 if(phoneMatrix)factionSize=8;
 for(const button of buttons){const nick=button.querySelector('.tmt-player-name'),handle=nick.querySelector('.index-handle');nick.style.setProperty('font-size',nickSize+'px','important');let scale=1;if(compactDesktop||phoneMatrix){const star=nick.querySelector('.captain-star'),width=widthAt(nick,nickSize)-(star?widthAt(star,nickSize):0);scale=Math.min(1,Math.max(1,available(button))/Math.max(1,width));}handle.style.setProperty('transform',scale<1?'scaleX('+scale+')':'none','important');button.querySelector(summary?'.faction-full':'.faction-code').style.setProperty('font-size',factionSize+'px','important');}
 // S49: keep one score font per phone matrix, shrinking only if a full range cannot fit.
 table.style.removeProperty('--s49-score-size');
 if(phoneMatrix){
  const cells=Array.from(table.tBodies[0].querySelectorAll('td'));
  if(cells.length){
   const first=cells[0],style=getComputedStyle(first),baseSize=parseFloat(style.fontSize);
   ctx.font=`${style.fontStyle} ${style.fontWeight} ${baseSize}px ${style.fontFamily}`;
   const longest=Math.max(...['0-3','4-6','7-9','10','11-13','14-16','17-20'].map(v=>ctx.measureText(v).width));
   const room=Math.min(...cells.map(td=>{const c=getComputedStyle(td);return td.clientWidth-parseFloat(c.paddingLeft||0)-parseFloat(c.paddingRight||0)-2;}));
   if(longest>room&&room>0)table.style.setProperty('--s49-score-size',Math.max(1,Math.floor(baseSize*room/longest*10)/10)+'px');
  }
 }
 key?.remove();
}
function fitSummaryHeight(){
 const table=$('matrix');document.body.classList.remove('summary-tight');
 if(table)table.style.removeProperty('--summary-fit-row');
 // The summary is a reading surface; do not compress identities to fit the viewport.
}
let matrixLayoutFrame=0;
function updateMatrixLayout(){
 if(matrixLayoutFrame)return;
 matrixLayoutFrame=requestAnimationFrame(()=>{
   matrixLayoutFrame=0;
   fitSummaryHeight();
   document.querySelectorAll('.matrix-scroll').forEach(fitMatrix);
 });
}
window.addEventListener('resize',updateMatrixLayout);
document.fonts?.ready.then(()=>{updateMatrixLayout();window.dispatchEvent(new Event('resize'));});

// Captain supplement uses the same modal and score controls as personal estimates.
let supplementOpen=false,supplementPlayer='',supplementContext='',supplementSaving=false,supplementDialogAnchor=null;
const isDelegated=(p)=>who()?.role==='captain'&&p.id!==who()?.player_id;
function renderArmy(army,p){army.replaceChildren();for(const line of String(p.army_list||'').split(/\r?\n/)){if(!line.trim()||/^\s*\d+\s*$/.test(line))continue;const parts=line.match(/^\s*(\d+)\s*[-–—]\s*(.*)$/),row=el('div',null,'unit');row.append(el('span',parts?.[1]||'','points'),el('span',parts?.[2]||line));army.append(row)}const total=el('div',null,'total');total.append(el('span',TMTI18n.t("Total")),el('span',(p.army_points??'—')+' pts'));army.append(total);army.scrollTop=0;}
function markSummaryPairing(td,m,p,q){
 if(!session||!m||who()?.role!=='captain')return;
 const own=roster(context.team),away=roster(context.away),saved=read(prefix+'pairing09:'+session.user.id+':'+m.id,null);
 if(saved?.version!==1||JSON.stringify(saved.rosters)!==JSON.stringify([own.map(x=>x.id),away.map(x=>x.id)])||!Array.isArray(saved.state?.matches))return;
 if(saved.state.matches.some(pair=>Array.isArray(pair)&&own[pair[0]]?.id===p&&away[pair[1]]?.id===q)){const mark=el('span','✓','p-matrix-check');mark.title=TMTI18n.t("Appariement validé");mark.setAttribute('aria-label',mark.title);td.append(mark);}
}
// Missing cells use the existing personal/delegated estimate modal and RPCs.
function wireMissingEstimate(td,m,p,q){
 const w=who();
 if(!m||!p||!q||matrixMode||data?.admin||w?.role!=='captain'||!w.player_id||p.team_id!==m.own_team_id||q.team_id!==m.opponent_team_id||value(m.id,p.id,q.id))return;
 const b=el('button',null,'tmt-missing-estimate');b.type='button';
 b.setAttribute('aria-label',(p.nickname||p.name)+' / '+(q.nickname||q.name)+' : '+TMTI18n.t("à renseigner"));
 b.onclick=()=>{
  const current=match(),member=who();
  if(matrixMode||data?.admin||member?.role!=='captain'||!member.player_id||current?.id!==m.id||current.own_team_id!==p.team_id||current.opponent_team_id!==q.team_id||value(m.id,p.id,q.id)||$('estimateDialog').open)return;
  const own=roster(current.own_team_id).find(x=>x.id===p.id),away=roster(current.opponent_team_id).find(x=>x.id===q.id);
  if(own&&away)detail(current,own,away);
 };
 td.classList.add('tmt-editable-empty');td.append(b);
}
function markCaptainEstimate(td,m,p,q){if(!td.classList.contains('score'))markExplosive(td,m,p,q);if((queue[key(m,p,q)]?queue[key(m,p,q)].source:record(m,p,q)?.source)==='captain'){td.classList.add('captain-estimate');const tag=el('span',null,'captain-estimate-mark');tag.innerHTML='<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path fill="currentColor" d="M5 0L6.5 3.2L10 3.8L7.5 6.3L8.1 10L5 8.3L1.9 10L2.5 6.3L0 3.8L3.5 3.2Z"/></svg>';tag.title=TMTI18n.t("Estimation renseignée par le capitaine");tag.setAttribute('aria-label',tag.title);td.append(tag);}}
function estimateRow(m,p,q,delegated=false){const v=value(m.id,p.id,q.id),source=record(m.id,p.id,q.id)?.source,row=el('button',null,'foe '+(labels.includes(v)?'done':'todo')),identity=el('span');row.type='button';row.dataset.tmtEstimatePlayer=p.id;row.dataset.tmtEstimateOpponent=q.id;identity.append(playerNameNode(q,'strong'),el('small',factionLabel(q.faction)));const mark=el('span',v||'…','mark '+(color(v)||''));if(v&&!labels.includes(v))mark.title=TMTI18n.t("Ancienne estimation à actualiser");markCaptainEstimate(mark,m.id,p.id,q.id);row.append(emblem(q),identity,mark);if(delegated)row.dataset.supplementAnchor='estimate:'+p.id+':'+q.id;row.onclick=()=>{if(delegated)supplementDialogAnchor=supplementAnchor(row);detail(m,p,q)};return row;}
function dropdownChevron(cls){const span=el('span',null,cls);span.setAttribute('aria-hidden','true');span.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';return span;}
$('importTournamentPanel').querySelector('summary').append(dropdownChevron('supplement-chevron tmt-import-chevron'));
// Preserve the clicked control's viewport position across accordion rebuilds.
function supplementAnchor(button){return {id:button.dataset.supplementAnchor,top:button.getBoundingClientRect().top,scope:supplementContext};}
function restoreSupplementAnchor(anchor,{reveal=false}={}){
 if(!anchor||anchor.scope!==supplementContext||$('entrySection').hidden||$('captainSupplement').hidden)return;
 const button=Array.from($('captainSupplement').querySelectorAll('[data-supplement-anchor]')).find(b=>b.dataset.supplementAnchor===anchor.id);
 if(!button||!button.getClientRects().length)return;
 button.focus({preventScroll:true});
 window.scrollTo({top:window.scrollY+button.getBoundingClientRect().top-anchor.top,behavior:'instant'});
 // If opened at the bottom of the viewport, reveal the first new control without hiding its header.
 if(reveal&&button.getAttribute('aria-expanded')==='true'){
  const next=button.classList.contains('supplement-toggle')?$('captainSupplement').querySelector('.supplement-head'):button.parentElement.querySelector('.supplement-rows .foe');
  if(next){const b=button.getBoundingClientRect(),n=next.getBoundingClientRect(),bottom=window.visualViewport?.height||window.innerHeight;
   const delta=Math.min(Math.max(0,n.bottom+8-bottom),Math.max(0,b.top-12));
   if(delta>0)window.scrollTo({top:window.scrollY+delta,behavior:'instant'});
  }
 }
}
function styleEstimateTrack(track,fill,completed,total){
 track.style.backgroundColor='rgba(114,125,87,0.22)';
 track.style.boxShadow='inset 0 0 0 1px rgba(114,125,87,0.28)';
 track.setAttribute('aria-hidden','true');
 fill.style.backgroundColor='#727d57';
 fill.style.width=(total?100*completed/total:0)+'%';
}
function setOwnEstimatesOpen(open){
 const toggle=$('ownEstimatesToggle');
 if(!toggle)return;
 toggle.setAttribute('aria-expanded',String(open));
 $('entries').hidden=!open;
 $('entryHelp').hidden=!open;
}
function alignEstimateHeading(heading,title,count,chevron){
 heading.style.display='grid';
 heading.style.gridTemplateColumns=chevron?'minmax(0,1fr) auto 16px':'minmax(0,1fr) auto';
 heading.style.alignItems='center';
 heading.style.columnGap='8px';
 heading.style.textAlign='start';
 title.style.minWidth='0';
 title.style.overflowWrap='anywhere';
 if(chevron){
  title.style.font='inherit';
  count.style.font='inherit';
  count.style.fontSize='0.85em';
 }
 count.style.fontVariantNumeric='tabular-nums';
 count.style.textAlign='end';
 heading.append(title,count);
 if(chevron)heading.append(chevron);
}
function setupOwnEstimatesToggle(){
 if($('ownEstimatesToggle'))return;
 const title=$('awayTitle'),progress=$('progress'),heading=title.parentElement;
 const toggle=el('button',null,'supplement-toggle estimate-progress-toggle');
 toggle.type='button';
 toggle.id='ownEstimatesToggle';
 toggle.style.width='100%';
 toggle.setAttribute('aria-controls','entries');
 toggle.onclick=()=>setOwnEstimatesOpen(toggle.getAttribute('aria-expanded')!=='true');
 alignEstimateHeading(toggle,title,progress,dropdownChevron('supplement-chevron'));
 const track=$('entryTrack');
 const bar=el('span',null,'track estimate-toggle-track');
 bar.id=track.id;
 bar.hidden=track.hidden;
 bar.append($('entryBar'));
 track.remove();
 toggle.append(bar);
 heading.replaceChildren(toggle);
 setOwnEstimatesOpen(true);
}
function renderTeamEstimateTotal(m,opponents,member){
 let header=$('teamEstimateTotal');
 if(!header){
  header=el('h2');header.id='teamEstimateTotal';
  header.style.fontSize='clamp(23px,3vw,30px)';
  $('entrySection').prepend(header);
 }
 const team=member&&teams().find(t=>t.id===member.team_id);
 header.hidden=!team||!m||!opponents.length||matrixMode;
 if(header.hidden)return;
 const players=roster(team.id);
 const completed=players.reduce((total,p)=>total+opponents.filter(q=>labels.includes(value(m.id,p.id,q.id))).length,0);
 const count=el('small',completed+'/'+players.length*opponents.length+' '+TMTI18n.t('estimations renseignées'),'muted');
 const track=el('span',null,'track'),fill=el('i');
 track.style.display='block';
 track.style.flexBasis='100%';
 styleEstimateTrack(track,fill,completed,players.length*opponents.length);
 track.append(fill);
 header.replaceChildren();
 alignEstimateHeading(header,el('span',team.name),count);
 track.style.gridColumn='1 / -1';
 header.append(track);
}
function renderSupplement(m,p,opps,w,anchor=null){const host=$('captainSupplement');host.hidden=!(m&&p&&w?.role==='captain'&&!matrixMode);if(host.hidden){host.replaceChildren();return;}const content=document.createDocumentFragment();const scope=m.id+':'+w.id;if(scope!==supplementContext){supplementContext=scope;supplementOpen=false;supplementPlayer='';}const wrap=el('div',null,'supplement-toggle-row'),button=el('button',null,'supplement-toggle estimate-progress-toggle');button.type='button';const teammates=roster(context.team).filter(player=>player.id!==w.player_id);
 const completed=teammates.reduce((total,player)=>total+opps.filter(q=>labels.includes(value(m.id,player.id,q.id))).length,0);
 const total=teammates.length*opps.length;
 const counter=el('small',completed+'/'+total+TMTI18n.t(" estimations"),'muted');
 alignEstimateHeading(button,el('span',TMTI18n.t("Estimations de mes coéquipiers")),counter,dropdownChevron('supplement-chevron'));
 button.style.width='100%';
 const teamTrack=el('span',null,'track estimate-toggle-track'),teamFill=el('i');
 styleEstimateTrack(teamTrack,teamFill,completed,total);
 teamTrack.append(teamFill);
 button.setAttribute('aria-expanded',String(supplementOpen));button.dataset.supplementAnchor='toggle';button.onclick=()=>{const anchor=supplementAnchor(button);supplementOpen=!supplementOpen;renderSupplement(m,p,opps,w,anchor)};button.append(teamTrack);wrap.append(button);content.append(wrap);if(!supplementOpen){host.replaceChildren(content);restoreSupplementAnchor(anchor);return;}
 let count=0;for(const player of teammates){const eligible=opps;if(!eligible.length)continue;count++;const valid=opps.filter(q=>labels.includes(value(m.id,player.id,q.id))).length,missing=eligible.filter(q=>!record(m.id,player.id,q.id)).length;const panel=el('div',null,'supplement-panel'),head=el('button',null,'supplement-head'),identity=el('span',null,'supplement-identity'),progress=el('span',null,'supplement-progress'),track=el('span',null,'track'),fill=el('i');identity.append(playerNameNode(player,'strong'),el('small',factionLabel(player.faction)));styleEstimateTrack(track,fill,valid,opps.length);track.append(fill);progress.append(el('small',valid+'/'+opps.length+TMTI18n.t(" estimations")),track);head.type='button';head.setAttribute('aria-expanded',String(supplementPlayer===player.id));head.append(emblem(player),identity,progress,dropdownChevron('supplement-chevron'));head.dataset.supplementAnchor='player:'+player.id;head.onclick=()=>{const anchor=supplementAnchor(head);supplementPlayer=supplementPlayer===player.id?'':player.id;renderSupplement(m,p,opps,w,anchor)};panel.append(head);if(supplementPlayer===player.id){const rows=el('div',null,'supplement-rows');rows.append(el('small',missing+TMTI18n.t(" estimation(s) manquante(s)"),'muted'));for(const q of eligible)rows.append(estimateRow(m,player,q,true));panel.append(rows)}content.append(panel)}if(!count)content.append(el('p',TMTI18n.t("Toutes les estimations des coéquipiers sont renseignées par les joueurs."),'muted'));host.replaceChildren(content);restoreSupplementAnchor(anchor,{reveal:true});}
async function saveSupplement(m,p,q,v,expected,risk=false){if(supplementSaving||!isDelegated(p)||!labels.includes(v))return false;supplementSaving=true;try{return await saveEstimate(m,p,q,v,expected,'captain',risk);}finally{supplementSaving=false;}}
function detail(m,p,q){const dlg=$('estimateDialog'),delegated=isDelegated(p),expected=versionOf(record(m.id,p.id,q.id));dlg.dataset.tmtEstimatePlayer=p.id;dlg.dataset.tmtEstimateOpponent=q.id;dlg.classList.toggle('estimate-comparison',delegated);$('estimateOwn').hidden=!delegated;$('estimateAwayName').hidden=!delegated;$('estimateAwayName').replaceChildren(listIdentity(q));$('estimateOwnName').replaceChildren(listIdentity(p));$('estimateFor').hidden=!delegated;$('estimateFor').textContent=delegated?TMTI18n.t("Saisie pour ")+(p.nickname||p.name):'';$('estimateModeTitle').textContent=delegated?TMTI18n.t("Estimation de ")+(p.nickname||p.name):TMTI18n.t("Mon estimation");$('estimateHint').textContent=TMTI18n.t("Enregistrement au clic");$('backTeam').textContent=teams().find(t=>t.id===q.team_id)?.name||TMTI18n.t("Équipe adverse");$('detailIcon').replaceChildren(iconFor(q));$('detailName').textContent=q.nickname||q.name;$('detailFaction').textContent=factionLabel(q.faction);$('detailPoints').textContent=(q.army_points??'—')+' pts';if(delegated)renderArmy($('ownArmy'),p);else $('ownArmy').replaceChildren();renderArmy($('army'),q);const v=value(m.id,p.id,q.id);$('chosen').textContent=v||'…';$('a14Risk').checked=explosive(m.id,p.id,q.id);$('a14Risk').disabled=false;$('scores').replaceChildren();for(const label of labels){const b=el('button',label,'score '+color(label));b.type='button';b.setAttribute('aria-pressed',String(v===label));if(v===label)markCaptainEstimate(b,m.id,p.id,q.id);b.onclick=async()=>{if(supplementSaving)return;for(const btn of $('scores').querySelectorAll('button'))btn.disabled=true;const risk=$('a14Risk').checked;$('a14Risk').disabled=true;const ok=await (delegated?saveSupplement(m,p,q,label,expected,risk):saveEstimate(m,p,q,label,expected,'player',risk));$('a14Risk').disabled=false;if(ok&&dlg.open){dlg.close();document.dispatchEvent(new CustomEvent('tmt:estimate-saved',{detail:{matchId:m.id,playerId:p.id,opponentId:q.id,delegated,estimate:label,previousEstimate:v,risk}}));}else for(const btn of $('scores').querySelectorAll('button'))btn.disabled=false;};$('scores').append(b)}dlg.showModal();$('army').scrollTop=0;$('ownArmy').scrollTop=0;}
$('estimateBack').onclick=()=>$('estimateDialog').close();
$('estimateDialog').addEventListener('close',()=>{const anchor=supplementDialogAnchor;supplementDialogAnchor=null;restoreSupplementAnchor(anchor);});
let profileBusy=false;
async function checkInvitationSession(){
 if(!session)return;
 if(await rpc('t9a_is_admin'))throw Error(TMTI18n.t("Session administrateur : ouvre ce lien dans une fenêtre de navigation privée. Ta session administrateur reste intacte."));
}
function acknowledgePlayerPrivacy(){
 const dialog=$('playerPrivacyDialog');
 if(dialog.open)return Promise.resolve(false);
 const notice=new URL('./privacy.html',location.href);
 notice.searchParams.set('lang',TMTI18n.lang);
 $('playerPrivacyNotice').href=notice.href;
 dialog.returnValue='declined';
 return new Promise(resolve=>{
  dialog.showModal();
  dialog.addEventListener('close',()=>resolve(dialog.returnValue==='accepted'),{once:true});
 });
}
async function openTeamLink(){if(!teamToken||profileBusy)return;profileBusy=true;try{if(!/^[a-f0-9]{64}$/.test(teamToken))throw Error(TMTI18n.t("Lien invalide"));await checkInvitationSession();if(!session)await acceptSession(await auth('signup',{data:{}}));const rows=await rpc('t9a_team_link_profiles',{p_token:teamToken});if(!rows.length)throw Error(TMTI18n.t("Aucun profil disponible"));if(rows[0].already_member){await resumeAccess(null,rows[0].player_id);location.replace(location.pathname+location.search);return;}$('profileTournament').textContent=rows[0].tournament_name;$('profileTeam').textContent=rows[0].team_name;$('profileGrid').replaceChildren();for(const p of rows){const item=el('div',null,'profile'),b=el('button',null,'emblem');b.append(iconFor(p));b.setAttribute('aria-label',TMTI18n.t("Rejoindre comme ")+(p.nickname||p.name));b.disabled=!p.available;b.onclick=()=>action(async()=>{if(!await acknowledgePlayerPrivacy()||!b.isConnected||b.disabled)return;for(const n of $('profileGrid').querySelectorAll('button'))n.disabled=true;try{await rpc('t9a_claim_team_profile',{p_token:teamToken,p_player:p.player_id});await resumeAccess(null,p.player_id);location.replace(location.pathname+location.search)}catch(e){profileBusy=false;await openTeamLink();throw e}});item.append(b,playerNameNode(p,'strong','',!p.available),el('small',factionLabel(p.faction)+(p.available?'':TMTI18n.t(" · Capitaine"))));$('profileGrid').append(item)}$('chooseProfile').hidden=false;$('join').hidden=true;notify('')}catch(e){$('join').hidden=false;$('chooseProfile').hidden=true;notify(e.message)}finally{profileBusy=false}}
// Reprendre un tournoi existant sans modifier ses identifiants ni ses données.
const recentContextKey=()=>prefix+'tournament-contexts:'+session?.user?.id;
function rememberTournament(){if(!matrixMode&&context.t&&session){const saved=read(recentContextKey(),{});saved[context.t]={...context};write(recentContextKey(),saved);}}
const visibleTournaments=()=> (data?.tournaments||[]).filter(t=>!data?.admin||t.demo_number==null);
function openTournament(id,{scroll=false}={}){if(!visibleTournaments().some(t=>t.id===id))return;if(data.admin&&!matrixMode)adminTab='tournaments';rememberTournament();const saved=read(recentContextKey(),{})[id];context=saved?{...saved}:{t:id,team:'',r:'1',away:''};$('inviteResult').hidden=true;$('inviteLink').value='';show();if(scroll)$('contextSection').scrollIntoView({block:'start',behavior:'smooth'});}
function toggleAdminTournament(id){if(linkBusy)return;linkTournament=linkTournament===id?'':id;++linkReadEpoch;captainLinks.clear();linkTeam='';linkStatusEpoch++;linkStatusBusy=false;$('linkStatusNotice').textContent='';$('importTournamentPanel').open=false;show();if(linkTournament)void refreshAdminLinkStatuses(true);}
function tournamentIcon(kind){const b=el('button',null,'tournament-icon '+kind);b.type='button';b.title=kind==='rename'?TMTI18n.t("Renommer le tournoi"):TMTI18n.t("Supprimer le tournoi");b.setAttribute('aria-label',b.title);b.innerHTML=kind==='rename'?`<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M12 49 C8 29 22 6 55 3 C41 12 47 20 34 31 L27 32 L30 36 Q20 49 12 49Z"/><path d="M8 60 Q16 35 44 12" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M13 46 Q24 22 44 12" stroke="var(--bg)" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`;return b;}
let tournamentListSignature=null;
let tournamentArchiveSearch='';
const nrTournamentAvailability=new Map();
let nrBulkRefreshBusy=false;
function setNrTournamentAvailability(id,available){
 nrTournamentAvailability.set(id,available);
 const badge=document.getElementById('nr-update-'+id);
 if(badge)badge.hidden=!available;
}
async function refreshAllNrTournaments(button,status){
 if(nrBulkRefreshBusy||!online||!data?.admin)return;
 const linked=data.tournaments.filter(t=>t.demo_number==null&&!t.archived_at&&t.nr_source_id);
 nrBulkRefreshBusy=true;button.disabled=true;
 status.textContent='Vérification New Recruit en cours…';
 const pending=[],errors=[];
 let updated=0,applied=0;
 try{
  for(const tournament of linked){
   try{
    const result=await nrImportRequest({action:'detail',id:tournament.nr_source_id});
    const {players,warnings}=parseNrTournament(result,{partial:true});
    const {changes,issues}=planNrListChanges(tournament,players,warnings);
    if(issues.length)errors.push(tournament.name+' · Vérification partielle. '+issues.slice(0,3).join(' '));
    setNrTournamentAvailability(tournament.id,changes.length>0);
    if(changes.length)pending.push({tournament,changes});
   }catch(error){errors.push(tournament.name+' · '+error.message);}
  }
  if(pending.length&&confirm(['Appliquer les mises à jour New Recruit ?',...pending.map(({tournament,changes})=>tournament.name+' · '+changes.length+' liste(s)')].join('\n'))){
   for(const {tournament,changes} of pending){
    try{
     updated+=await rpc('t9a_refresh_nr_lists',{p_tournament:tournament.id,p_source:String(tournament.nr_source_id),p_changes:changes});
     applied++;
     setNrTournamentAvailability(tournament.id,false);
    }catch(error){errors.push(tournament.name+' · '+error.message);}
   }
   if(applied)await reload();
  }
  const remaining=pending.length-applied;
  const output=document.getElementById('nr-bulk-status')||status;
  output.textContent=[linked.length+' tournoi(s) vérifié(s) · '+updated+' liste(s) actualisée(s).',remaining?remaining+' mise(s) à jour en attente.':'',...errors].filter(Boolean).join(' ');
 }finally{nrBulkRefreshBusy=false;button.disabled=false;const current=document.querySelector('.tournament-bulk-actions button');if(current)current.disabled=false;}
}
function renderTournamentList(){const list=$('tournamentList'),access=$('adminPanelLinks');const real=(data?.admin?data.tournaments:[]).filter(t=>t.demo_number==null);if(!real.some(t=>t.id===linkTournament)){linkTournament='';linkTeam='';}if($('tournamentTeamsDialog').open&&(!data?.admin||!linkTournament||adminTab!=='tournaments'))$('tournamentTeamsDialog').close();const signature=JSON.stringify([!!data?.admin,adminTab,linkTournament,real.map(t=>[t.id,t.name,t.round_count,t.owner_id,t.nr_source_id,t.archived_at,data.teams.filter(x=>x.tournament_id===t.id).length]),data?.players?.map(x=>[x.id,x.team_id])]);if(signature===tournamentListSignature)return;tournamentListSignature=signature;const teamDialog=$('tournamentTeamsDialog');if(access.parentElement!==teamDialog)teamDialog.append(access);list.replaceChildren();if(!data?.admin)return;
 const active=real.filter(t=>!t.archived_at);
 const heading=el('div',null,'tournament-list-heading');
 const tools=el('div',null,'tournament-bulk-actions');
 const refreshAll=el('button',TMTI18n.t('Actualiser tous les tournois'));
 const bulkStatus=el('p');bulkStatus.setAttribute('role','status');bulkStatus.id='nr-bulk-status';
 refreshAll.type='button';refreshAll.disabled=nrBulkRefreshBusy||!active.some(t=>t.nr_source_id);
 refreshAll.onclick=()=>void refreshAllNrTournaments(refreshAll,bulkStatus);
 tools.append(refreshAll);heading.append(el('h3',TMTI18n.t('Tournois actifs')),tools);
 const activeList=el('div',null,'tournament-active-list');
 const archived=el('section',null,'tournament-archive-list');
 const archiveHeading=el('h3',TMTI18n.t('Tournois archivés'));
 const search=el('input');search.type='search';search.placeholder=TMTI18n.t('Rechercher par nom');
 search.setAttribute('aria-label',TMTI18n.t('Rechercher un tournoi archivé par nom'));
 search.value=tournamentArchiveSearch;
 const archivedRows=el('div'),emptyArchive=el('p',null,'muted');
 const filterArchive=()=>{
  tournamentArchiveSearch=search.value;
  const query=tournamentArchiveSearch.trim().toLocaleLowerCase();
  let visible=0;
  for(const row of archivedRows.children){
   row.hidden=!row.dataset.tournamentName.toLocaleLowerCase().includes(query);
   if(!row.hidden)visible++;
  }
  emptyArchive.hidden=visible>0;
  emptyArchive.textContent=TMTI18n.t(query?'Aucun tournoi archivé correspondant.':'Aucun tournoi archivé.');
 };
 search.oninput=filterArchive;
 archived.append(archiveHeading,search,archivedRows,emptyArchive);
 list.append(heading,bulkStatus,activeList,archived);
 if(!active.length)activeList.append(el('p',TMTI18n.t('Aucun tournoi actif.'),'muted'));
 for(const t of real){const expanded=linkTournament===t.id&&adminTab==='tournaments',row=el('div',null,'tournament-accordion'),head=el('div',null,'tournament-accordion-head'),b=el('button',null,'tournament-toggle'),rename=tournamentIcon('rename'),del=tournamentIcon('delete');b.type='button';b.setAttribute('aria-expanded',String(expanded));b.setAttribute('aria-label',TMTI18n.t('Gérer le tournoi')+' '+t.name);const badge=el('span',TMTI18n.t('Mise à jour disponible'),'tournament-update-badge');
 badge.id='nr-update-'+t.id;badge.hidden=!nrTournamentAvailability.get(t.id);
 b.append(badge,dropdownChevron('tournament-chevron'));b.onclick=()=>toggleAdminTournament(t.id);rename.dataset.realRename=t.id;del.dataset.realDelete=t.id;del.className='tournament-delete-action';del.textContent=TMTI18n.t('Supprimer le tournoi');rename.onclick=e=>{e.preventDefault();e.stopPropagation();openManager('real',t.id,'rename');};del.onclick=e=>{e.preventDefault();e.stopPropagation();openManager('real',t.id,'delete');};head.append(el('strong',t.name),rename,b);row.append(head);if(expanded){
 const management=el('div',null,'tournament-management');
 const form=el('form',null,'tournament-settings');
 const middle=el('div',null,'tournament-settings-middle');
 const field=el('input');field.type='number';field.min='1';field.max='100';field.required=true;field.value=String(t.round_count);
 const label=el('label',TMTI18n.t('Nombre de rondes'));label.append(field);
 const save=el('button',TMTI18n.t('Enregistrer les modifications'));save.type='submit';save.disabled=true;
 const status=el('p');status.setAttribute('role','status');
 field.oninput=()=>{save.disabled=!field.validity.valid||Number(field.value)===t.round_count;};
 form.onsubmit=event=>{
  event.preventDefault();
  if(save.disabled||!online||!data?.admin)return;
  void action(async()=>{
   field.disabled=true;save.disabled=true;status.textContent='';
   try{
    await rpc('t9a_set_round_count',{p_tournament:t.id,p_expected:t.round_count,p_count:Number(field.value)});
    await reload();
    notify(TMTI18n.t('Nombre de rondes mis à jour.'));
   }catch(error){status.textContent=error.message;}
   finally{field.disabled=false;field.oninput();}
  });
 };
 const source=el('div',null,'tournament-nr-actions');
 source.append(el('strong','New Recruit'));
 if(t.archived_at){
  source.hidden=true;
 }else if(t.nr_source_id){
  const progress=el('p');progress.setAttribute('role','status');
  const refresh=el('button',TMTI18n.t('Actualiser depuis New Recruit'));
  const retry=el('button',TMTI18n.t('Réessayer'));
  refresh.type=retry.type='button';refresh.hidden=retry.hidden=true;
  const check=async()=>{
   progress.textContent=TMTI18n.t('Vérification New Recruit en cours…');
   refresh.hidden=retry.hidden=true;
   try{
    const result=await nrImportRequest({action:'detail',id:t.nr_source_id});
    const {players,warnings}=parseNrTournament(result,{partial:true});
    const {changes,issues}=planNrListChanges(t,players,warnings);
    progress.textContent=changes.length?TMTI18n.t('Mise à jour des listes disponible.') : issues.length?TMTI18n.t('Aucune mise à jour confirmée.') : TMTI18n.t('Les listes sont à jour.');
    if(issues.length)progress.textContent+=' '+TMTI18n.t('Vérification partielle.')+' '+issues.slice(0,3).join(' ');
    setNrTournamentAvailability(t.id,changes.length>0);
    refresh.hidden=!changes.length;
    refresh.onclick=()=>action(async()=>{
     refresh.disabled=true;
     try{await refreshNrLists(t,t.nr_source_id,result,players,warnings);if(source.isConnected)await check();}
     catch(error){progress.textContent=error.message;retry.hidden=false;refresh.hidden=true;}
     finally{refresh.disabled=false;}
    });
   }catch(error){progress.textContent=TMTI18n.t('Vérification indisponible.')+' '+error.message;retry.hidden=false;}
  };
  retry.onclick=check;
  source.append(progress,refresh,retry);
  void check();
 }else{
  source.firstChild.remove();
  source.append(tournamentNrAssociation(t));
 }
 const actions=el('div',null,'tournament-lifecycle-actions');
 const archive=el('button',TMTI18n.t(t.archived_at?'Restaurer le tournoi':'Archiver le tournoi'));
 archive.type='button';
 archive.onclick=()=>action(async()=>{
  archive.disabled=true;
  try{
   await rpc('t9a_set_tournament_archived',{p_tournament:t.id,p_archived:!t.archived_at});
   setNrTournamentAvailability(t.id,false);
   await reload();
   notify(TMTI18n.t(t.archived_at?'Tournoi restauré.':'Tournoi archivé.'));
  }finally{archive.disabled=false;}
 });
 actions.append(save,archive,del);
 const teamsButton=el('button',TMTI18n.t('Gérer les équipes'));
 teamsButton.type='button';
 teamsButton.setAttribute('aria-haspopup','dialog');
 teamsButton.onclick=()=>{
  $('tournamentTeamsTitle').textContent=t.name;
  if(!teamDialog.open)teamDialog.showModal();
 };
 middle.append(teamsButton,label);
 form.append(middle,actions,status);
 management.append(source,form);
 row.append(management);
}row.dataset.tournamentName=t.name;(t.archived_at?archivedRows:activeList).append(row);}filterArchive();}
// Après une réactivation par lien, retrouver le tournoi et la rencontre existants.
async function resumeAccess(teamId,playerId){try{if(!teamId&&playerId){const rows=await api(query('t9a_players',{id:eq(playerId),select:'team_id'}));teamId=rows[0]?.team_id;}if(!teamId)return;const ts=await api(query('t9a_teams',{id:eq(teamId),select:'id,tournament_id'}));const t=ts[0]?.tournament_id;if(!t)return;const saved=read(recentContextKey(),{})[t];if(saved?.team===teamId){context={...saved};}else{const ms=await api(query('t9a_matchups',{own_team_id:eq(teamId),tournament_id:eq(t),select:'round_number,opponent_team_id',order:'round_number.desc'}));const latest=ms[0];context={t,team:teamId,r:String(latest?.round_number||1),away:latest?.opponent_team_id||''};}saveContext();rememberTournament();}catch(e){console.warn('Reprise du contexte :',e.message);}}
// Shared captain/player workspace. Existing matrix-only URLs remain read-only.
const restoredWorkspaceTab=TMTI18n.resume.workspaceTab==='links'?'team':TMTI18n.resume.workspaceTab;
let workspaceTab=['team','round','estimates','summary','pairing'].includes(restoredWorkspaceTab)?restoredWorkspaceTab:'team';
// Keep the internal summary identifier for the existing matrix and pairing layout.
const tabNames={team:'tabTeam',round:'tabRound',estimates:'tabEstimates',summary:'tabSummary',pairing:'tabPairing'};
// Le serveur conserve le réglage par équipe; les démonstrations restent ouvertes.
const pairingEnabled=()=>!!(who()?.role==='captain'&&((localDemo&&!adminPreviewRequested)||tour()?.demo_number!=null||teams().find(t=>t.id===context.team)?.pairing_enabled===true));
const inWorkspace=()=>!!(session&&data&&!data.admin&&!matrixMode&&who()&&!inviteToken&&!teamToken);
const demoBannerAnchor=document.createComment('demo-banner');
$('demoBanner').before(demoBannerAnchor);
function positionDemoBanner(compact){
 if(!localDemo)return;
 const banner=$('demoBanner');
 if(compact){if(banner.parentElement!==$('roundIntro'))$('roundIntro').append(banner);}
 else if(banner.previousSibling!==demoBannerAnchor)demoBannerAnchor.after(banner);
}
function workspaceFocusButton(){
 const b=el('button',null,'workspace-focus');b.type='button';
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
 icon.setAttribute('viewBox','0 0 20 20');icon.setAttribute('aria-hidden','true');
 const path=document.createElementNS(icon.namespaceURI,'path');
 path.setAttribute('d','M2 8V2h6m4 0h6v6m0 4v6h-6m-4 0H2v-6');
 path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');
 icon.append(path);b.append(icon);
 b.onclick=()=>{if(summaryPhone()&&document.body.dataset.workspaceView==='summary')return;document.body.classList.toggle('workspace-focused');syncWorkspaceFocus();window.scrollTo(0,0);};
 return b;
}
function syncWorkspaceFocus(){
 const focused=document.body.classList.contains('workspace-focused');
 for(const b of document.querySelectorAll('.workspace-focus')){
   const label=focused?TMTI18n.t("Revenir aux onglets"):TMTI18n.t("Agrandir la vue");
   b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(focused));
 }
 updateMatrixLayout();
}
$('matrixSection').prepend(workspaceFocusButton());
const summaryPhone=()=>matchMedia('(max-width:700px), (any-pointer:coarse) and (max-width:950px)').matches;
function reconcileSummaryFocus(){if(summaryPhone()&&document.body.dataset.workspaceView==='summary'&&document.body.classList.contains('workspace-focused')){document.body.classList.remove('workspace-focused');syncWorkspaceFocus();}}
window.addEventListener('resize',reconcileSummaryFocus);
window.visualViewport?.addEventListener('resize',reconcileSummaryFocus);
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.body.classList.contains('workspace-focused')&&!document.querySelector('dialog[open],.p-settings[open]')){
   if(document.body.dataset.workspaceView==='pairing'&&window.PairingUI?.exitFocus()){
     event.preventDefault();
     return;
   }
   document.body.classList.remove('workspace-focused');syncWorkspaceFocus();
 }
});
const originalRoundParent=$('round').closest('label').parentElement;
const roundLabelField=$('round').closest('label');
// One round selector in the secondary context strip at every viewport.
function placeWorkspaceRoundSlot(){ $('workspaceRoundSlot').hidden=!inWorkspace(); }
function renderRoundStrip(r){
 const fields=[['workspaceDeployment','Déploiement',r?.deployment],['workspaceScenario','Scénario',r?.primary_objective]];
 for(const [id,key,value] of fields){const node=$(id),label=TMTI18n.t(key),text=value?scenarioLabel(value):label+' '+TMTI18n.t('n.c.');node.textContent=text;node.title=value?label+' : '+text:text;node.classList.toggle('is-unset',!value);}
}

const originalOpponentParent=$('opponent').closest('label').parentElement;
const originalMatchParent=$('createMatch').parentElement;
const scenarioPanel=$('contextSection').querySelector('.scenario-panel'),scenarioHome=scenarioPanel.parentElement;
function selectWorkspaceTab(tab){if(!inWorkspace()||!Object.hasOwn(tabNames,tab))return;if(tab==='pairing'&&!pairingEnabled())return;if(workspaceTab!==tab)document.body.classList.remove('workspace-focused');const enteringPairing=tab==='pairing'&&workspaceTab!==tab;workspaceTab=tab;if(tab==='pairing'&&$('notice').textContent===TMTI18n.t("Exemple guidé chargé. Ouvre Appariement pour suivre le scénario."))notify('');show();if(enteringPairing)window.scrollTo({top:0,behavior:'instant'});}
const accountToggle=$('accountToggle');
function closeAccountMenu(){accountToggle.setAttribute('aria-expanded','false');positionR02Tip();}
accountToggle.onclick=()=>{accountToggle.setAttribute('aria-expanded',String(accountToggle.getAttribute('aria-expanded')!=='true'));positionR02Tip();};
document.addEventListener('click',e=>{if((!e.target.closest('.header-account')&&!e.target.closest('#r02StatusTooltip'))||e.target.closest('#accountActions button'))closeAccountMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&accountToggle.getAttribute('aria-expanded')==='true'){closeAccountMenu();accountToggle.focus();}});
// R35: permanent team information, followed by the four round preparation surfaces.
const r48SharedLinks=new Map(),r48LinkKey=()=>JSON.stringify([session?.user?.id,who()?.id,context.team]);
function renderTeamOverview(w){
 const team=teams().find(t=>t.id===context.team),players=roster(context.team);
 $('teamOverviewTitle').textContent=team?.name||TMTI18n.t('Notre équipe');
 const cap=players.find(p=>isCaptain(p));
 $('teamOverviewMeta').textContent=[tour()?.name||'',(tour()?.round_count??0)+' '+TMTI18n.t('rondes')].filter(Boolean).join(' · ');
 $('teamOverviewCaptain').hidden=!cap;
 $('teamOverviewCaptain').textContent=cap?TMTI18n.t('Capitaine')+' : '+(cap.nickname||cap.name):'';
 const teamMembers=(data.members||[]).filter(m=>m.team_id===context.team);
 const encounters=(data.matches||[]).filter(m=>m.own_team_id===context.team);
 const estimates=(data.estimates||[]).filter(e=>e.own_team_id===context.team||(!e.own_team_id&&encounters.some(m=>m.id===e.matchup_id)));
 const accessKnown=w?.role==='captain'&&!dynamicDemo&&(!localDemo||adminPreviewRequested);
 const assigned=new Set(teamMembers.map(m=>m.player_id).filter(id=>players.some(p=>p.id===id))).size;
 const captain=w?.role==='captain';
 const metrics=[accessKnown?[assigned+'/'+players.length,'Profils attribués']:[players.length,'Joueurs de l’équipe'],[encounters.length,'Rencontres enregistrées'],[captain?estimates.length:estimates.filter(e=>e.player_id===w?.player_id).length,captain?'Estimations synchronisées':'Mes estimations synchronisées']];
 $('teamOverviewMetrics').replaceChildren(...metrics.map(([value,label])=>{const cell=el('div',null,'r65-team-metric');cell.append(el('strong',String(value),'r65-metric-value'),el('span',TMTI18n.t(label),'r65-metric-label'));return cell;}));
 const host=$('teamRoster');host.dataset.count=String(players.length);host.replaceChildren();
 for(const p of players){
  // R54: roster-specific identity, preserving the original faction emblem and captain marker.
  const row=el('div',null,'r35-roster-row'),identity=el('div',null,'list-identity r54-roster-identity'),copy=el('div',null,'r54-identity-copy'),emblemSlot=el('div',null,'r54-roster-emblem');
  emblemSlot.append(iconFor(p));copy.append(playerNameNode(p,'strong'),el('span',factionLabel(p.faction),'r54-faction-name'));
  identity.append(emblemSlot,copy);identity.setAttribute('aria-label',(p.nickname||p.name)+' · '+TMTI18n.t(isCaptain(p)?'Capitaine':'Joueur'));
  if(p.id===w?.player_id)row.classList.add('r35-own-player');
  const detail=el('div',null,'r35-roster-detail');detail.append(el('small',(p.army_points??'—')+' pts'));
  // R48: assignment and individual revocation belong to the same roster card.
  const accessVisible=(!localDemo||adminPreviewRequested)&&!dynamicDemo;
  const assigned=accessVisible?data.members.filter(m=>m.team_id===context.team&&m.player_id===p.id):[];
  const captain=w?.role==='captain',revocable=assigned.filter(m=>m.role==='player'&&m.id!==w?.id);
  const b=el('button',TMTI18n.t('Liste d’armée'),'r35-army-list');b.type='button';b.disabled=!String(p.army_list||'').trim();
  b.setAttribute('aria-label',TMTI18n.t('Liste d’armée')+' · '+(p.nickname||p.name));
  b.onclick=()=>{$('listTitle').textContent=p.name+' · '+factionLabel(p.faction)+' · '+(p.army_points??'—')+' pts';$('listText').textContent=p.army_list;$('listDialog').showModal();};
  const actions=el('div',null,'r54-roster-actions');actions.append(detail,b);
  row.append(identity,actions);
  if(accessVisible){
   const active=assigned.length>0,confirmedAbsent=(captain&&online&&!localDemo)||adminPreviewRequested;
   const access=el('div',null,'r48-roster-access'),status=el('small',null,active?'r35-assigned r49-access-status':'muted r49-access-status');
   status.textContent=TMTI18n.t(active?'Accès activé':confirmedAbsent?'Accès non activé':'Accès non confirmé');
   if(active&&['player','captain'].includes(w?.role)&&p.id===w.player_id){const own=el('span',' · '+TMTI18n.t('Mon profil'),'r55-own-label');status.append(own);}
   access.append(status);
   if(captain&&revocable.length&&p.id!==w?.player_id&&!isCaptain(p)){
    const revoke=el('button',TMTI18n.t('Révoquer'),'r48-revoke-member');revoke.type='button';revoke.disabled=(!!localDemo&&!adminPreviewRequested)||(!online&&!adminPreviewRequested);
    revoke.setAttribute('aria-label',TMTI18n.t('Révoquer')+' · '+(p.nickname||p.name));
    revoke.onclick=()=>action(async()=>{if((localDemo&&!adminPreviewRequested)||(!online&&!adminPreviewRequested)||who()?.role!=='captain'||who()?.id!==w.id||context.team!==w.team_id)return;
     const current=data.members.filter(m=>m.team_id===context.team&&m.player_id===p.id&&m.role==='player'&&m.id!==who()?.id);
     if(!current.length||!confirm(TMTI18n.t("Révoquer cette session joueur ? Les estimations restent. Le profil pourra être repris via le lien commun encore actif.")))return;
     revoke.disabled=true;
     if(adminPreviewRequested){const ids=new Set(current.map(m=>m.id));data.members=data.members.filter(m=>!ids.has(m.id));write(cacheKey(),data);show();return;}
     try{for(const m of current)await rpc('t9a_revoke_member',{p_member:m.id});}finally{await reload();}});
    access.append(revoke);
   }
   row.append(access);
  }host.append(row);
 }
}
function renderPlayerRoundReadout(){
 if(!inWorkspace()||who()?.role!=='player')return;
 const m=match(),r=round(),opponent=m&&teams().find(t=>t.id===m.opponent_team_id),unset=TMTI18n.t('Non renseigné');
 $('playerRoundOpponent').textContent=opponent?.name||unset;
 $('playerRoundDeploy').textContent=r?.deployment?scenarioLabel(r.deployment):unset;
 $('playerRoundPrimary').textContent=r?.primary_objective?scenarioLabel(r.primary_objective):unset;
 const missing=!m||!r?.deployment||!r?.primary_objective;
 $('playerRoundPending').hidden=!missing;
 $('playerRoundPending').textContent=missing?TMTI18n.t('En attente des informations du capitaine.'):''; 
}
const workspaceLogo=document.querySelector('#headerTitle > .tmt-brand-logo');
function firstWorkspaceTab(){
 return Object.keys(tabNames).find(tab=>!$(tabNames[tab]).hidden&&!$(tabNames[tab]).disabled);
}
function openWorkspaceHome(){
 if(!inWorkspace()||realGuestWorkspace())return;
 const tab=firstWorkspaceTab();
 if(tab)selectWorkspaceTab(tab);
}
function realGuestWorkspace(){
 return document.body.classList.contains('tmt-real-live-guest');
}
workspaceLogo.addEventListener('click',openWorkspaceHome);
workspaceLogo.addEventListener('keydown',event=>{
 if(workspaceLogo.getAttribute('role')!=='button'||!['Enter',' '].includes(event.key))return;
 event.preventDefault();openWorkspaceHome();
});
function renderWorkspace(w){const enabled=inWorkspace(),captain=enabled&&w?.role==='captain';
 document.body.classList.toggle('team-workspace',enabled);document.body.classList.toggle('captain-workspace',captain);
 syncWorkspaceFocus();positionDemoBanner(enabled||matrixMode);
 $('workspaceNavigation').hidden=!enabled;$('workspaceTabs').hidden=!enabled;
 if(enabled){if(roundLabelField.parentElement!==$('workspaceRoundSlot'))$('workspaceRoundSlot').append(roundLabelField);}else if(roundLabelField.parentElement!==originalRoundParent){originalRoundParent.insertBefore(roundLabelField,originalRoundParent.querySelector('label:has(#opponent)'));}
 placeWorkspaceRoundSlot();
 roundLabelField.classList.toggle('workspace-round-field',enabled);$('tabPairing').hidden=!captain||!pairingEnabled();
 if(enabled&&!realGuestWorkspace()&&firstWorkspaceTab()){
  workspaceLogo.tabIndex=0;
  workspaceLogo.setAttribute('role','button');
  workspaceLogo.setAttribute('aria-label',TMTI18n.t('Revenir au premier onglet'));
 }else{
  for(const name of ['tabindex','role','aria-label'])workspaceLogo.removeAttribute(name);
 }
 if(workspaceTab==='pairing'&&!pairingEnabled()){workspaceTab='summary';document.body.classList.remove('workspace-focused');syncWorkspaceFocus();}
 const teamView=enabled&&workspaceTab==='team',roundView=enabled&&workspaceTab==='round';
 document.body.dataset.workspaceView=enabled?workspaceTab:matrixMode?'matrix':'';
 // Keep the guide/restart controls available even on the permanent team page.
 $('workspaceScenarioPair').hidden=teamView;$('workspaceRoundSlot').hidden=!enabled||teamView;
 $('roundTitle').hidden=teamView;$('scenarioBadges').hidden=teamView;
 const op=$('opponent').closest('label'),btn=$('createMatch'),form=$('captainMatchForm'),controls=$('captainControls');
 if(enabled){if(op.parentElement!==form)form.prepend(op);if(btn.parentElement!==form)form.append(btn);
  // Players may select an already assigned encounter but never create one.
  $('opponent').disabled=!captain&&matches().length<=1;
  if(scenarioPanel.parentElement!==controls)controls.insertBefore(scenarioPanel,controls.querySelector('.r47-round-actions'));scenarioPanel.hidden=false;
 }else{
  $('opponent').disabled=false;if(op.parentElement!==originalOpponentParent)originalOpponentParent.append(op);if(btn.parentElement!==originalMatchParent)originalMatchParent.prepend(btn);
  if(scenarioPanel.parentElement!==scenarioHome)scenarioHome.insertBefore(scenarioPanel,originalMatchParent);scenarioPanel.hidden=false;
 }
 const player=enabled&&!captain;
 $('playerRoundReadout').hidden=!player;
 // An existing multiple-match round is navigable, but never editable by a player.
 form.hidden=player&&matches().length<=1;
 scenarioPanel.hidden=player;
 if(player)renderPlayerRoundReadout();
 $('roundEncounterTitle').textContent=TMTI18n.t('Rencontre de la ronde')+(context.r?' '+context.r:'');$('playerEncounterTitle').textContent=$('roundEncounterTitle').textContent;
 const next=$('nextRound');next.hidden=!captain||!restrictedRounds()||Number(context.r)>=Number(tour()?.round_count);next.disabled=nextWorkspaceRound()===null;
 controls.hidden=!roundView;$('teamPanel').hidden=!teamView;updateRoundValidation();
 renderRoundAlert();
 const invites=$('invites'),accessHost=$('r35TeamAccessHost');
 if(enabled&&invites.parentElement!==accessHost)accessHost.append(invites);
 $('summaryPanel').hidden=enabled&&workspaceTab!=='summary';
 if(enabled){
  $('roundIntro').hidden=false;$('openMatrix').hidden=true;$('openPairing').hidden=true;
  $('entrySection').hidden=workspaceTab!=='estimates';$('matrixSection').hidden=workspaceTab!=='summary';
  invites.hidden=!teamView||!captain||!context.team;
  if(teamView){renderTeamOverview(w);$('captainPlayer').closest('label').hidden=!!w?.player_id;if(captain){if(publicDemoAccess())renderDemoAccessKey();else renderSharedLinkStatus();}}
 }else if(matrixMode){$('summaryPanel').hidden=false;}
 for(const [tab,id] of Object.entries(tabNames)){const b=$(id),on=tab===workspaceTab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
 const panels={team:'teamPanel',round:'captainControls',estimates:'entrySection',summary:'summaryPanel',pairing:'pairingDialog'};
 for(const [tab,id] of Object.entries(panels)){const panel=$(id);if(enabled){panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tabNames[tab]);}else{panel.removeAttribute('role');panel.removeAttribute('aria-labelledby');}}
}
for(const [tab,id] of Object.entries(tabNames))$(id).onclick=()=>selectWorkspaceTab(tab);
$('workspaceTabs').addEventListener('keydown',e=>{const tabs=Object.entries(tabNames).filter(([t,id])=>!$(id).hidden);const i=tabs.findIndex(([t,id])=>$(id)===document.activeElement);if(i<0)return;let j;if(e.key==='ArrowRight')j=(i+1)%tabs.length;else if(e.key==='ArrowLeft')j=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')j=0;else if(e.key==='End')j=tabs.length-1;else return;e.preventDefault();selectWorkspaceTab(tabs[j][0]);$(tabs[j][1]).focus();});
// Administration: tabs and independent access selectors. No new database permissions.
let adminTab=['demos','reports','stats'].includes(TMTI18n.resume.adminTab)?TMTI18n.resume.adminTab:'tournaments',linkTournament='',linkTeam='',linkBusy=false,linkStatusBusy=false,linkStatusEpoch=0;
const adminTabs={tournaments:'Tournaments',reports:'Reports',demos:'Demos',stats:'Stats'};
let scenarioBusy=false;
const captainLinks=new Map(),linkStatuses=new Map();let linkReadEpoch=0; // raw tokens in memory only, never persisted
const adminLinkMode=()=>!!(session&&data?.admin&&!matrixMode&&adminTab==='tournaments'&&linkTournament);
const inviteTeamId=()=>data?.admin?linkTeam:context.team;
function adminButtonStates(){const ready=adminLinkMode()&&online&&!busy&&!linkBusy&&!!linkTeam&&data.teams.some(t=>t.id===linkTeam&&t.tournament_id===linkTournament);$('inviteCaptain').disabled=!ready;$('revokeCaptain').disabled=!ready;$('linkTournament').disabled=linkBusy;$('linkTeam').disabled=linkBusy||linkStatusBusy||!linkTournament||!online||$('linkTeam').options.length<=1;syncTeamPicker();$('generateNewTeamLink').disabled=linkBusy||linkStatusBusy||busy||!online||!$('linkTeam').value||linkStatuses.get($('linkTeam').value)!==false;$('refreshLinkStatuses').disabled=!adminLinkMode()||!online||!linkTournament||linkStatusBusy||linkBusy;for(const b of $('adminAccessList').querySelectorAll('[data-access-team]')){const blocked=!adminLinkMode()||!online||busy||linkBusy||linkStatusBusy; b.disabled=b.classList.contains('access-details')?linkBusy:blocked||(b.classList.contains('access-pairing')&&b.dataset.settingKnown!=='true')||(b.classList.contains('access-revoke')&&linkStatuses.get(b.dataset.accessTeam)!==true);}}
function showAdminLink(){$('inviteResult').querySelector('small').textContent=TMTI18n.t("Lien d’équipe à transmettre en privé à la personne chargée de l’équipe. Il reste valable jusqu’à sa désactivation ou son renouvellement.");const url=captainLinks.get(linkTeam)||'';$('inviteLink').value=url;$('inviteResult').hidden=!url;const help=$('adminLinkCopyHelp');if(help){help.hidden=!!url||linkStatuses.get(linkTeam)!==true;} }
function captainLinkUrl(token){const u=new URL(location.pathname+location.search,location.origin);u.hash=new URLSearchParams({invite:token}).toString();return u.href;}
async function retrieveCaptainLink(id){
 if(!adminLinkMode()||!online||linkStatuses.get(id)!==true)throw Error(TMTI18n.t("Lien actif non vérifié."));
 const user=session.user.id,tournament=linkTournament;
 const rows=await rpc('t9a_get_captain_link',{p_team:id});
 if(!adminLinkMode()||session.user.id!==user||linkTournament!==tournament||linkStatuses.get(id)!==true)throw Error(TMTI18n.t("Contexte modifié."));
 const raw=rows?.[0]?.token;if(!/^[a-f0-9]{64}$/.test(raw||'')){captainLinks.delete(id);return '';}
 return captainLinkUrl(raw);
}
function selectAccessTeam(id,{retrieve=true}={}){linkTeam=id;const epoch=++linkReadEpoch;if(retrieve)captainLinks.delete(id);showAdminLink();$('invites').hidden=false;renderAdminAccessList();renderMembers();adminButtonStates();
 if(!retrieve||linkStatuses.get(id)!==true||!online)return;
 const help=$('adminLinkCopyHelp');help.textContent=TMTI18n.t("Récupération du lien sécurisé…");help.hidden=false;
 void (async()=>{try{const url=await retrieveCaptainLink(id);if(epoch!==linkReadEpoch||linkTeam!==id)return;if(url)captainLinks.set(id,url);help.textContent=TMTI18n.t("Ancien lien non récupérable : renouvelle-le une seule fois pour activer la récupération sécurisée.");showAdminLink();}catch(e){if(epoch===linkReadEpoch&&linkTeam===id){help.textContent=TMTI18n.t("Récupération impossible. ")+e.message;help.hidden=false;}}})();
}
async function toggleTeamPairing(id){
 if(!adminLinkMode()||!online||busy||linkBusy||linkStatusBusy||linkStatuses.get(id)!==true)return;
 const t=data.teams.find(x=>x.id===id&&x.tournament_id===linkTournament);if(!t)return;
 if(typeof t.pairing_enabled!=='boolean'){notify(TMTI18n.t("Migration SQL v0.11.6 requise."));return;}
 const next=!t.pairing_enabled;busy=true;linkBusy=true;adminButtonStates();
 try{const rows=await api(query('t9a_teams',{id:eq(id),tournament_id:eq(t.tournament_id),select:'id,pairing_enabled'}),'PATCH',{pairing_enabled:next},'return=representation');if(!Array.isArray(rows)||rows.length!==1||rows[0].pairing_enabled!==next)throw Error(TMTI18n.t("Le réglage n’a pas été enregistré. Actualise les données."));t.pairing_enabled=next;write(cacheKey(),data);notify(TMTI18n.t("Assistant d’appariement ")+(next?TMTI18n.t("activé"):TMTI18n.t("désactivé"))+TMTI18n.t(" pour ")+t.name+'.');}finally{busy=false;linkBusy=false;renderAdminAccessList();}
}
const adminOpenTeamCards=new Set();
function renderAdminAccessList(){const box=$('adminAccessList'),host=$('adminInviteHost');if(host.parentElement!==$('adminPanelLinks'))$('adminPanelLinks').append(host);box.replaceChildren();if(!adminLinkMode())return;
 const activeTeams=data.teams.filter(t=>t.tournament_id===linkTournament&&linkStatuses.get(t.id)===true).sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true,sensitivity:'base'}));
 $('activeLinksCount').textContent=activeTeams.length+' '+TMTI18n.t(activeTeams.length===1?'Lien d’équipe actif':'Liens d’équipe actifs');
 if(!activeTeams.length)box.append(el('p',linkStatusBusy?TMTI18n.t("Vérification en cours…"):TMTI18n.t("Aucun lien actif confirmé."),'muted'));
 for(const t of activeTeams){
  const member=data.members.find(m=>m.team_id===t.id&&m.role==='captain'),captain=member||(data.captains||[]).find(m=>m.team_id===t.id),p=captain&&roster(t.id).find(x=>x.id===captain.player_id),known=linkStatuses.get(t.id),group=el('div',null,'admin-team-group'),row=el('div',null,'tournament-item admin-access-item'),desc=el('div',null,'grow');const state=known===true?TMTI18n.t("Lien d’équipe actif"):known===false?TMTI18n.t("Aucun lien d’équipe actif"):TMTI18n.t("Statut non vérifié");desc.append(el('small',[state,p?TMTI18n.t("Capitaine : ")+(p.nickname||p.name):captain?TMTI18n.t("Capitaine : profil à choisir"):TMTI18n.t("Capitaine non identifié")].join(' · ')));if(t.id===linkTeam)row.classList.add('access-selected');const toggle=el('button',null,'admin-team-toggle');
  toggle.type='button';
  toggle.append(el('strong',t.name),dropdownChevron('tournament-chevron'));
  const detail=el('div',null,'admin-team-details');
  detail.id='admin-team-details-'+t.id;
  toggle.setAttribute('aria-controls',detail.id);
  const expanded=()=>adminOpenTeamCards.has(t.id)||t.id===linkTeam;
  const sync=()=>{const open=expanded();toggle.setAttribute('aria-expanded',String(open));detail.hidden=!open;};
  toggle.onclick=()=>{
   if(expanded()){
    adminOpenTeamCards.delete(t.id);
    if(linkTeam===t.id){
     ++linkReadEpoch;captainLinks.delete(t.id);linkTeam='';$('invites').hidden=true;
     renderAdminAccessList();renderMembers();adminButtonStates();
     document.getElementById(detail.id)?.previousElementSibling?.focus();
     return;
    }
   }else adminOpenTeamCards.add(t.id);
   sync();
  };
  sync();
  const actions=el('div',null,'access-actions');const button=(label,kind,fn,disabled=false)=>{const b=el('button',label,'access-action '+kind);b.type='button';b.dataset.accessTeam=t.id;b.disabled=disabled;b.onclick=fn;actions.append(b);return b;};
  const enabled=t.pairing_enabled===true,settingKnown=typeof t.pairing_enabled==='boolean';
  const pairing=button(null,'access-pairing',()=>action(()=>toggleTeamPairing(t.id)),!settingKnown);pairing.setAttribute('aria-pressed',String(enabled));pairing.dataset.settingKnown=String(settingKnown);pairing.title=settingKnown?(enabled?TMTI18n.t("Désactiver l’assistant d’appariement pour cette équipe"):TMTI18n.t("Activer l’assistant d’appariement pour cette équipe")):TMTI18n.t("Migration SQL v0.11.6 requise");pairing.setAttribute('aria-label',TMTI18n.t("Assistant d’appariement — ")+(enabled?TMTI18n.t("activé ; désactiver"):TMTI18n.t("désactivé ; activer")));
  const premiumState=(label,kind,remove=false)=>{const span=el('span',null,'premium-state '+kind);span.setAttribute('aria-hidden','true');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.65');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',remove?'M6 6l12 12M18 6L6 18':'M2 5l5 4 5-6 5 6 5-4-3 13H5L2 5zM5 21h14');svg.append(path);span.append(svg,el('span',label));return span;};
  pairing.append(premiumState(enabled?TMTI18n.t("Assistant activé"):TMTI18n.t("Activer l’assistant"),'premium-normal'),premiumState(TMTI18n.t("Désactiver l’assistant"),'premium-remove',true));
  button(known===true?TMTI18n.t("Renouveler le lien"):known===false?TMTI18n.t("Générer le lien"):TMTI18n.t("Générer / renouveler"),'access-generate',()=>{selectAccessTeam(t.id,{retrieve:false});$('inviteCaptain').click();});
  const revoke=button(TMTI18n.t("Désactiver"),'access-revoke',()=>{selectAccessTeam(t.id,{retrieve:false});$('revokeCaptain').click();},known!==true);revoke.title=TMTI18n.t("Désactiver le lien d’équipe sans révoquer les accès déjà activés");
  button(t.id===linkTeam?TMTI18n.t("Masquer"):TMTI18n.t("Détails"),'access-details',()=>{if(linkTeam===t.id){++linkReadEpoch;captainLinks.delete(t.id);linkTeam='';$('invites').hidden=true;renderAdminAccessList();renderMembers();adminButtonStates();}else selectAccessTeam(t.id);});
  button(TMTI18n.t("Copier"),'access-copy',()=>action(async()=>{const url=await retrieveCaptainLink(t.id);if(!url)throw Error(TMTI18n.t("Ancien lien non récupérable. Renouvelle-le une seule fois."));try{await navigator.clipboard.writeText(url);notify(TMTI18n.t("Lien d’équipe copié."));}catch{captainLinks.set(t.id,url);selectAccessTeam(t.id,{retrieve:false});$('inviteLink').focus();$('inviteLink').select();notify(TMTI18n.t("Copie manuellement le lien sélectionné."));}}));
  row.append(desc,actions);detail.append(row);if(t.id===linkTeam)detail.append(host);group.append(toggle,detail);box.append(group);
 }adminButtonStates();}
function renderAdminLinkSelectors(){const real=data.tournaments.filter(t=>t.demo_number==null);linkTournament=options('linkTournament',real.map(t=>[t.id,t.name]),linkTournament);const pending=data.teams.filter(t=>t.tournament_id===linkTournament&&linkStatuses.get(t.id)===false).sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true,sensitivity:'base'}));const unknown=data.teams.some(t=>t.tournament_id===linkTournament&&!linkStatuses.has(t.id));options('linkTeam',pending.map(t=>[t.id,t.name]),$('linkTeam').value,linkStatusBusy?TMTI18n.t("— Vérification des statuts —"):pending.length?TMTI18n.t("— Sélectionner une équipe —"):unknown?TMTI18n.t("— Statuts à vérifier —"):TMTI18n.t("— Aucune équipe sans lien —"));if(!data.teams.some(t=>t.id===linkTeam&&t.tournament_id===linkTournament&&linkStatuses.get(t.id)===true))linkTeam='';$('captainInvite').hidden=true;$('teamInvite').hidden=true;$('invites').hidden=!linkTeam;showAdminLink();renderAdminAccessList();adminButtonStates();}
async function refreshAdminLinkStatuses(allTeams=false){if(!adminLinkMode()||!online||!linkTournament)return;const tournament=linkTournament,epoch=++linkStatusEpoch,ts=data.teams.filter(t=>t.tournament_id===tournament&&(allTeams||t.id===linkTeam));linkStatusBusy=true;$('linkStatusNotice').textContent=TMTI18n.t("Vérification des liens…");renderAdminLinkSelectors();let failed=0;for(let i=0;i<ts.length;i+=6){if(epoch!==linkStatusEpoch)break;await Promise.all(ts.slice(i,i+6).map(async t=>{try{const rows=await rpc('t9a_list_invitations',{p_team:t.id});if(epoch===linkStatusEpoch){const active=rows.some(x=>x.role==='captain'&&!x.revoked_at&&Date.parse(x.expires_at)>Date.now());linkStatuses.set(t.id,active);if(!active)captainLinks.delete(t.id);}}catch{if(epoch===linkStatusEpoch){linkStatuses.delete(t.id);failed++;}}}));}if(epoch!==linkStatusEpoch)return;linkStatusBusy=false;$('linkStatusNotice').textContent=failed?TMTI18n.t("Certains statuts n’ont pas pu être vérifiés. Réessaie avec Actualiser les statuts."):'';if(adminLinkMode()){renderAdminLinkSelectors();renderMembers();if(linkTeam&&linkStatuses.get(linkTeam)===true)selectAccessTeam(linkTeam);}else adminButtonStates();}
function selectAdminTab(tab){if(!data?.admin||matrixMode||linkBusy||!adminTabs[tab])return;if(tab!==adminTab)clearDemoResult();adminTab=tab;show();if(adminLinkMode())void refreshAdminLinkStatuses(true);}
function renderAdmin(){const enabled=!!(data?.admin&&!matrixMode),isLinks=enabled&&adminTab==='tournaments'&&!!linkTournament;document.body.classList.toggle('admin-workspace',enabled);const invites=$('invites'),host=$('adminInviteHost'),anchor=$('teamInviteAnchor');if(enabled){if(invites.parentElement!==host)host.append(invites);}else if(invites.parentElement===host){anchor.after(invites);$('inviteResult').hidden=true;$('inviteLink').value='';}if(!enabled)return;
 for(const [tab,suffix] of Object.entries(adminTabs)){const on=tab===adminTab,b=$('adminTab'+suffix);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;$('adminPanel'+suffix).hidden=!on;}
 $('contextSection').hidden=true;$('summaryPanel').hidden=true;$('entrySection').hidden=true;$('adminPanelLinks').hidden=!isLinks;
 $('invites').hidden=true;window.TMT014?.adminRender();if(isLinks){renderAdminLinkSelectors();renderMembers();}else adminButtonStates();
}
for(const [tab,suffix] of Object.entries(adminTabs))$('adminTab'+suffix).onclick=()=>selectAdminTab(tab);
$('adminTabs').addEventListener('keydown',e=>{const tabs=Object.entries(adminTabs),i=tabs.findIndex(([t,s])=>$('adminTab'+s)===document.activeElement);if(i<0)return;const j=e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:-1;if(j<0)return;e.preventDefault();selectAdminTab(tabs[j][0]);$('adminTab'+tabs[j][1]).focus();});
$('linkTournament').onchange=()=>{linkTournament=$('linkTournament').value;linkTeam='';linkStatusEpoch++;linkStatusBusy=false;renderAdminLinkSelectors();renderMembers();void refreshAdminLinkStatuses(true);};
// Accessible, downward-only team picker; the select remains the canonical form state.
let teamPickerSignature='';
function closeTeamPicker(focus=false){const toggle=$('linkTeamToggle'),menu=$('linkTeamMenu');menu.hidden=true;toggle.setAttribute('aria-expanded','false');if(focus&&!toggle.disabled)toggle.focus();}
function syncTeamPicker(){const select=$('linkTeam'),toggle=$('linkTeamToggle'),menu=$('linkTeamMenu');toggle.disabled=select.disabled;const selected=select.selectedOptions[0];$('linkTeamCurrent').textContent=selected?.textContent||TMTI18n.t("— Sélectionner une équipe —");const signature=JSON.stringify(Array.from(select.options,o=>[o.value,o.textContent]));if(signature!==teamPickerSignature){teamPickerSignature=signature;closeTeamPicker();menu.replaceChildren();for(const option of select.options){if(!option.value)continue;const item=el('button',option.textContent,'team-picker-option');item.type='button';item.setAttribute('role','option');item.dataset.value=option.value;item.tabIndex=-1;item.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));closeTeamPicker(true);};menu.append(item);}}for(const item of menu.children)item.setAttribute('aria-selected',String(item.dataset.value===select.value));if(select.disabled)closeTeamPicker();}
function openTeamPicker(last=false){const toggle=$('linkTeamToggle'),menu=$('linkTeamMenu');if(toggle.disabled||!menu.children.length)return;menu.hidden=false;toggle.setAttribute('aria-expanded','true');const selected=Array.from(menu.children).find(b=>b.getAttribute('aria-selected')==='true');(selected||(last?menu.lastElementChild:menu.firstElementChild))?.focus({preventScroll:true});}
$('linkTeamToggle').onclick=()=>{$('linkTeamMenu').hidden?openTeamPicker():closeTeamPicker(true);};
$('linkTeamToggle').onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openTeamPicker(e.key==='ArrowUp');}else if(e.key==='Escape')closeTeamPicker(true);};
$('linkTeamMenu').onkeydown=e=>{const menu=$('linkTeamMenu'),items=Array.from(menu.children),i=items.indexOf(document.activeElement);if(e.key==='Escape'){e.preventDefault();closeTeamPicker(true);}else if(e.key==='Tab'){closeTeamPicker(true);}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?items.length-1:Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowDown'?1:-1)));items[next]?.focus();}else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key!==' '){const found=items.slice(i+1).concat(items.slice(0,i+1)).find(b=>b.textContent.toLocaleLowerCase('fr').startsWith(e.key.toLocaleLowerCase('fr')));if(found){e.preventDefault();found.focus();}}};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.team-picker'))closeTeamPicker();});
$('linkTeam').onchange=()=>adminButtonStates();
$('generateNewTeamLink').onclick=()=>{const id=$('linkTeam').value;if($('generateNewTeamLink').disabled||linkStatuses.get(id)!==false)return;selectAccessTeam(id,{retrieve:false});$('inviteCaptain').click();};
$('refreshLinkStatuses').onclick=()=>void refreshAdminLinkStatuses(true);
$('importTournamentPanel').addEventListener('toggle',()=>{if($('importTournamentPanel').open&&linkTournament){if(linkBusy){$('importTournamentPanel').open=false;return;}linkTournament='';linkTeam='';linkStatusEpoch++;linkStatusBusy=false;show();}});
let captainProfileBusy=false,captainProfileSignature='';
function renderInitialCaptainProfile(w){
 const needed=!!(!localDemo&&!matrixMode&&!data?.admin&&w?.role==='captain'&&!w.player_id);
 if(!needed){$('chooseProfile').hidden=true;captainProfileSignature='';return false;}
 const players=roster(w.team_id),claimed=new Set(data.members.filter(m=>m.team_id===w.team_id&&m.id!==w.id&&m.player_id).map(m=>m.player_id));
 $('profileTournament').textContent=tour()?.name||'';
 $('profileTeam').textContent=teams().find(t=>t.id===w.team_id)?.name||'';
 $('profileHelp').textContent=TMTI18n.t("Sélectionne ton propre profil de capitaine pour accéder à ton équipe. Les profils déjà attribués ne peuvent pas être sélectionnés.");
 $('chooseProfile').hidden=false;$('app').hidden=true;$('join').hidden=true;
 const sig=JSON.stringify([w.id,online,captainProfileBusy,players.map(p=>[p.id,p.nickname,p.name,p.faction,claimed.has(p.id)])]);
 if(sig!==captainProfileSignature){captainProfileSignature=sig;$('profileGrid').replaceChildren();
  for(const p of players){const item=el('div',null,'profile'),b=el('button',null,'emblem');b.type='button';b.append(iconFor(p));b.setAttribute('aria-label',TMTI18n.t("Choisir ")+(p.nickname||p.name)+TMTI18n.t(" comme capitaine"));b.disabled=!online||captainProfileBusy||claimed.has(p.id);
   b.onclick=()=>action(async()=>{if(captainProfileBusy||!online||who()?.id!==w.id||who()?.player_id)return;if(!confirm(TMTI18n.t("Confirmer ton profil de capitaine : ")+(p.nickname||p.name)+' ?'))return;captainProfileBusy=true;renderInitialCaptainProfile(w);try{await rpc('t9a_claim_captain_profile',{p_team:w.team_id,p_player:p.id});await reload();if(who()?.player_id!==p.id)throw Error(TMTI18n.t("Profil non confirmé. Actualise les données."));}finally{captainProfileBusy=false;captainProfileSignature='';show();}});
   item.append(b,playerNameNode(p,'strong','',false),el('small',factionLabel(p.faction)+(claimed.has(p.id)?TMTI18n.t(" · Déjà attribué"):'')));$('profileGrid').append(item);}
  if(!players.length)$('profileGrid').append(el('p',TMTI18n.t("Aucun profil disponible. Actualise les données."),'muted'));
 }
 document.body.classList.remove('team-workspace','captain-workspace','admin-workspace','workspace-focused');document.body.removeAttribute('data-workspace-view');window.PairingUI?.refresh();status();return true;
}
let openedLiveMatch=false;
function show(){
 if(!openedLiveMatch&&!localDemo&&session&&data&&!data.admin&&params.has('live-match')){
  const requested=data.matches?.find(m=>m.id===params.get('live-match')&&data.members.some(member=>
   member.team_id===m.own_team_id&&member.role==='captain'&&member.user_id===session.user.id));
  if(requested){
   Object.assign(context,{t:requested.tournament_id,team:requested.own_team_id,r:String(requested.round_number),away:requested.opponent_team_id});
   workspaceTab='pairing';
   openedLiveMatch=true;
  }
 }
 if(data?.admin&&!adminPreviewRequested&&!TMTAdminMfa.isAal2(session?.access_token||'',session?.user?.id,false)){
  data=null;
  $('app').hidden=true;$('admin').hidden=true;$('login').hidden=false;
  loginFeedback(TMTI18n.t('Reconnecte-toi pour vérifier le code administrateur.'));
  return;
 }
 if(publicLanding){window.TMTPublicDemo?.sync();return;}queueMicrotask(()=>window.TMTStats?.sync());window.TMT014?.syncReportBadge();const logged=!!session&&!loggingIn&&(!adminRoute||data?.admin===true); $('login').hidden=logged||!!inviteToken||!!teamToken;$('join').hidden=(!inviteToken&&!teamToken)||matrixMode||!$('chooseProfile').hidden;$('app').hidden=!logged||!data||!!inviteToken||!!teamToken;$('refresh').hidden=!logged||!!teamToken||!!inviteToken;$('logout').hidden=!logged||matrixMode||!!teamToken||!!inviteToken;document.body.classList.toggle('invite-mode',!!teamToken||!!inviteToken);status();window.TMTPublicDemo?.sync();if(!logged||!data||inviteToken||teamToken){document.body.classList.remove('team-workspace','captain-workspace','admin-workspace','workspace-focused');document.body.removeAttribute('data-workspace-view');window.PairingUI?.refresh();return;}
 $('admin').hidden=matrixMode||!data.admin;$('contextSection').hidden=false;
 const visible=visibleTournaments();if(data.admin&&context.t&&!visible.some(t=>t.id===context.t))context={t:'',team:'',r:'1',away:''};context.t=options('tournament',visible.map(t=>[t.id,t.name]),context.t);if(!context.t&&visible.length===1){const id=visible[0].id;const saved=read(recentContextKey(),{})[id];context=saved?{...saved}:{t:id,r:'1'};$('tournament').value=id}renderTournamentList();renderDemoList();$('currentTournamentTitle').hidden=!data.admin||!tour();$('currentTournamentTitle').textContent=tour()?.name||'';updateManagerButtons();
 const available=teams().filter(t=>data.admin||data.members.some(m=>m.team_id===t.id&&m.user_id===session.user.id));context.team=options('team',available.map(t=>[t.id,t.name]),context.team);if(!context.team&&available.length===1){context.team=available[0].id;$('team').value=context.team}
 const rr=roundChoices().map(n=>[n,TMTI18n.t("Ronde ")+n]);context.r=options('round',rr,context.r||1);if(!context.r&&rr.length){context.r=String(rr[rr.length-1][0]);$('round').value=context.r;context.away='';}
 if(restrictedRounds()){const sel=$('round');sel.querySelector('option[value=""]')?.remove();const created=registeredRounds(who()?.role!=='captain');for(const opt of sel.options)if(!created.includes(Number(opt.value)))opt.disabled=true;sel.disabled=created.filter(n=>String(n)!==context.r).length===0;requestAnimationFrame(fitRoundSelect);}else $('round').disabled=false;
 const a=teams().filter(t=>t.id!==context.team&&(canManage()||matches().some(m=>m.opponent_team_id===t.id)));context.away=options('opponent',a.map(t=>[t.id,t.name]),context.away);if(!context.away&&matches().length===1){context.away=matches()[0].opponent_team_id;$('opponent').value=context.away}
 const r=round();renderRound();
 $('createMatch').hidden=matrixMode||!canManage();$('createMatch').disabled=(data.admin&&!online)||ctxBlocked||recoveryBlocked||!context.team||!context.away||!r||!!match();$('openMatrix').hidden=matrixMode||!who();$('openMatrix').disabled=!match();
 const w=who(),p=roster(context.team).find(x=>x.id===w?.player_id);if(renderDemoProfile(w)||renderInitialCaptainProfile(w))return;resetDemo.hidden=!localDemo;document.body.classList.toggle('player-mode',!!w&&!canManage());document.body.classList.toggle('matrix-mode',matrixMode);document.body.classList.toggle('multiple-opponents',matches().length>1);document.body.classList.toggle('multiple-tournaments',visible.length>1);document.body.classList.toggle('multiple-teams',available.length>1);$('roundIntro').hidden=!(w&&!canManage()||matrixMode);$('roundLabel').hidden=!!localDemo&&!adminPreviewRequested;$('roundLabel').textContent=(tour()?.name||'')+' · '+(teams().find(t=>t.id===context.team)?.name||'');$('roundTitle').textContent=TMTI18n.t("Ronde ")+context.r;$('scenarioBadges').replaceChildren(...[r?.deployment,r?.primary_objective].filter(Boolean).map(v=>el('span',scenarioLabel(v),'tag')));renderRoundStrip(r);$('who').textContent=p?(p.nickname||p.name)+' · '+factionLabel(p.faction):(w?.role==='captain'?TMTI18n.t("Capitaine sans joueur"):data.admin?TMTI18n.t("Administrateur"):TMTI18n.t("Pas de joueur associé"));
 $('invites').hidden=matrixMode||!canManage()||!context.team; $('captainInvite').hidden=!data.admin||tour()?.demo_number!=null; $('teamInvite').hidden=w?.role!=='captain';const sel=$('captainPlayer').value;options('captainPlayer',roster(context.team).map(p=>[p.id,(isCaptain(p)?'★\u2002':'')+(p.nickname||p.name)]),w?.player_id||sel);$('captainPlayer').disabled=!!w?.player_id||!online;$('inviteCaptain').disabled=!online;$('revokeCaptain').disabled=!online;$('inviteTeam').disabled=!online||!$('captainPlayer').value;$('revokeTeam').disabled=!online;if(!data.admin){$('inviteResult').querySelector('small').textContent=TMTI18n.t("À partager en privé uniquement. Les liens restent valables jusqu’à leur révocation ou leur renouvellement. Toute personne possédant le lien commun peut reprendre un profil joueur.");renderMembers();}
 $('entrySection').hidden=matrixMode||(!w&&data.admin);$('matrixSection').hidden=!matrixMode;const m=match(),opps=roster(context.away);renderTeamEstimateTotal(m,opps,w);setupOwnEstimatesToggle();$('awayTitle').textContent=TMTI18n.t("Mes estimations");$('entries').replaceChildren();$('progress').textContent='';$('entryTrack').hidden=true;$('entryHelp').textContent=!m?TMTI18n.t("Le capitaine doit enregistrer une rencontre pour cette ronde."):!p?TMTI18n.t("Un accès lié à un joueur est nécessaire pour saisir des estimations."):(p.nickname||p.name)+" · "+(teams().find(t=>t.id===context.away)?.name||TMTI18n.t("Équipe adverse"))+TMTI18n.t(" — sélectionne un adversaire.");
 if(m&&p&&!matrixMode){const n=opps.filter(q=>labels.includes(value(m.id,p.id,q.id))).length;$('progress').textContent=n+'/'+opps.length+TMTI18n.t(" estimations");$('entryTrack').hidden=false;styleEstimateTrack($('entryTrack'),$('entryBar'),n,opps.length);for(const q of opps)$('entries').append(estimateRow(m,p,q));}renderSupplement(m,p,opps,w);
 if(matrixMode||inWorkspace()){const tbl=$('matrix');tbl.replaceChildren();$('matrixContext').textContent=TMTI18n.t("Ronde ")+context.r+' · '+(teams().find(t=>t.id===context.team)?.name||'—')+' / '+(teams().find(t=>t.id===context.away)?.name||'—');if(m&&w){const head=tbl.createTHead(),h=head.insertRow();h.append(el('th',''));for(const q of opps){const th=el('th');th.scope='col';th.append(person(q));h.append(th)}const body=tbl.createTBody();for(const p of roster(context.team)){const tr=el('tr'),th=el('th');th.scope='row';th.append(person(p));tr.append(th);for(const q of opps){const v=value(m.id,p.id,q.id),td=el('td',v||'…',v?(color(v)||'legacy'):'empty');markCaptainEstimate(td,m.id,p.id,q.id);markSummaryPairing(td,m,p.id,q.id);wireMissingEstimate(td,m,p,q);tr.append(td)}body.append(tr)}}else tbl.append(el('caption',w?TMTI18n.t("Aucune rencontre enregistrée pour cette ronde."):TMTI18n.t("Une invitation de cette équipe est nécessaire pour consulter ses estimations.")))}
 renderWorkspace(w);updateMatrixLayout();renderAdmin();$('demoGuideSetup').hidden=true;if(dynamicDemo||(localDemo&&!adminPreviewRequested)){$('captainInvite').hidden=true;$('openMatrix').hidden=true;$('logout').textContent=TMTI18n.t('Quitter la démo');}if(localDemo){$('captainInvite').hidden=true;$('inviteResult').hidden=true;$('copyLocalDemo').hidden=true;$('refresh').hidden=true;for(const b of $('members').querySelectorAll('button'))b.hidden=true;if(adminPreviewRequested){$('demoLinksNotice').textContent=TMTI18n.t('Aperçu local');$('demoLinksNotice').title=TMTI18n.t('Aperçu local : lien fictif, aucune modification des accès réels.');$('demoLinksNotice').hidden=w?.role!=='captain';renderPreviewSharedLink();$('logout').textContent=TMTI18n.t('Fermer le test');}else{$('createMatch').hidden=true;}}if(publicDemoAccess()&&w?.role==='captain')renderDemoAccessKey();saveContext();rememberTournament();status();window.PairingUI?.refresh();}
function listIdentity(p,role='',captain=isCaptain(p),fallback='—'){const box=el('div',null,'list-identity');box.append(playerNameNode(p,'strong','',captain,fallback));if(p){const line=el('div',null,'list-faction');line.append(iconFor(p),el('span','|','list-faction-divider'),el('span',factionLabel(p.faction)));box.append(line);}if(role)box.setAttribute('aria-label',(p?.nickname||p?.name||fallback)+' · '+role);return box;}
function renderMembers(){const box=$('members');box.replaceChildren();$('teamAccessSummary').textContent='';if($('invites').hidden)return;const selected=inviteTeamId();const members=data.members.filter(m=>m.team_id===selected);const assigned=members.filter(m=>m.player_id).length;const num=roster(selected).length;$('teamAccessSummary').textContent=(data.admin?assigned:new Set(members.filter(m=>m.player_id).map(m=>m.player_id)).size)+'/'+num+TMTI18n.t(" profils attribués · ")+data.matches.filter(m=>m.own_team_id===selected).length+TMTI18n.t(" rencontres enregistrées")+(!data.admin&&who()?' · '+data.estimates.filter(e=>e.own_team_id===selected).length+TMTI18n.t(" estimations synchronisées"):'');if(!data.admin&&who()?.role==='captain')return;for(const m of members.filter(m=>!data.admin||m.role==='captain').sort((a,b)=>Number(b.role==='captain')-Number(a.role==='captain')||(roster(selected).find(p=>p.id===a.player_id)?.display_order??999)-(roster(selected).find(p=>p.id===b.player_id)?.display_order??999))){const p=roster(m.team_id).find(p=>p.id===m.player_id);const row=el('div',null,'row');const label=listIdentity(p,roleLabel(m.role),m.role==='captain',m.role==='captain'?TMTI18n.t("Capitaine"):TMTI18n.t("Joueur"));label.classList.add('grow');row.append(label,el('small',roleLabel(m.role),'member-role'));if(!data.admin)row.classList.add('r46-member-row');if(data.admin||m.role==='player'){const b=el('button',TMTI18n.t("Révoquer"));b.disabled=!!localDemo||!online;b.onclick=()=>action(async()=>{if(localDemo)return;if(confirm(m.role==='captain'?TMTI18n.t("Révoquer ce capitaine et désactiver les liens de cette équipe ? Les estimations restent."):TMTI18n.t("Révoquer cette session joueur ? Les estimations restent. Le profil pourra être repris via le lien commun encore actif."))){await rpc('t9a_revoke_member',{p_member:m.id});if(data.admin&&m.role==='captain'){captainLinks.delete(m.team_id);linkStatuses.delete(m.team_id);}await reload();if(adminLinkMode())void refreshAdminLinkStatuses(true);}});row.append(b)}box.append(row)}}
async function reload({quiet=false}={}){if(demoUnavailable)return;if(localDemo){online=true;show();return;}if(!session||busy||recoveryStarting||!navigator.onLine||(quiet&&($('tournamentManager').open||demoBusy)))return;busy=true;off01Checking=true;refreshOff01();try{if(dynamicDemo){const j=await rpc('tmt_demo_open_v14',{p_token:dynamicDemo});if(!sameDemo(j,recoveryDemo))throw Object.assign(Error(TMTI18n.t('Accès refusé.')),{status:403});clearDemoDenial();}const admin=await rpc('t9a_is_admin');const [tournaments,teams,members]=await Promise.all([all('t9a_tournaments',{order:'created_at.desc,id'}),all('t9a_teams',{order:'name,id'}),all('t9a_members',{order:'id'})]);const [players,rounds,matches,estimates]=await Promise.all([all('t9a_players',{order:'id'}),all('t9a_rounds',{order:'tournament_id,round_number'}),all('t9a_matchups',{order:'id'}),all('t9a_estimates',{order:'matchup_id,player_id,opponent_player_id'})]);const captains=await all('rpc/t9a_list_captains',{order:'team_id,player_id'}).catch(e=>{if(e.code==='PGRST202'||e.status===404){console.warn(TMTI18n.t("Migration 07 : identités capitaine non disponibles"));return [];}throw e;});let teamScenarios=[],teamScenariosAvailable=false;if(!admin){try{teamScenarios=await all('t9a_team_round_scenarios',{order:'team_id,round_number'});teamScenariosAvailable=true;}catch(e){if(e.code!=='PGRST205'&&e.code!=='42P01'&&e.status!==404)throw e;}}data={admin,tournaments,teams,members,players,rounds,matches,estimates,captains,teamScenarios,teamScenariosAvailable};online=true;off01Failed=false;write(cacheKey(),data);if(!matrixMode)await syncContextOps();if(!quiet||matrixMode||window.PairingUI?.isOpen()||!document.activeElement?.matches('input,select,textarea'))show();else renderRoundAlert();if(!flushing&&!matrixMode&&Object.keys(queue).length)await flush();}catch(e){online=false;off01Failed=!!e.status||Object.keys(queue).length>0;if(refreshRejected(e)&&!dynamicDemo&&!localDemo&&!matrixMode&&!inviteToken&&!teamToken){
  session=null;data=null;context={};queue={};conflicts.clear();deferredConflicts.clear();
  recoveryStarting=false;online=false;off01Failed=false;
  // Old account-bound storage remains untouched; no new signup or transfer.
  notify(['Session expirée. Tes données locales sont conservées.','Session expired. Your local data is preserved.','Sitzung abgelaufen. Lokale Daten bleiben erhalten.','Sessione scaduta. I dati locali sono conservati.','Sesión caducada. Tus datos locales se conservan.','Sesja wygasła. Dane lokalne zostały zachowane.'][Math.max(0,['fr','en','de','it','es','pl'].indexOf(TMTI18n.lang))]);
 }else if(explicitAccessDenial(e)){data=null;if(dynamicDemo)rememberDemoDenial();else removeCachedData();notify(TMTI18n.t("Accès refusé ou session expirée."))}else if(!quiet)notify(TMTI18n.t("Connexion indisponible : ")+e.message+(e.resource?' ['+e.resource+(e.code?' · '+e.code:'')+']':''));if(!data||explicitAccessDenial(e)||!transientNetwork(e))show();else window.PairingUI?.syncStatus();}finally{busy=false;off01Checking=false;status();if(data&&!data.admin&&who())renderRound();if(data?.admin)adminButtonStates();renderConflict()}}
async function action(fn){try{notify('');await fn()}catch(e){notify(e.message||String(e))}}
// Queue resolution: compare the precise server version shown to the user before writing.
const conflicts=new Map(), deferredConflicts=new Set();
let resolvingConflict=false, queueTail=Promise.resolve();
const sameItem=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const versionOf=row=>row?.updated_at??null;
const scoreOf=row=>row?.estimate??'';
const sameVersion=(a,b)=>versionOf(a)===versionOf(b)&&scoreOf(a)===scoreOf(b)&&a?.source===b?.source&&riskOf(a)===riskOf(b);
const sameAcknowledgement=(item,current)=>scoreOf(current)===item.value&&current?.source===(item.source||'player')&&(typeof item.explosive!=='boolean'||current?.explosive===item.explosive);
const estimateFilters=r=>({matchup_id:eq(r.matchup_id),player_id:eq(r.player_id),opponent_player_id:eq(r.opponent_player_id)});
function queueLock(fn){const account=session?.user?.id,k=queueKey();const run=()=>{if(!recoveryCurrent(account))throw Error("Account changed");const work=async()=>{if(!recoveryCurrent(account))throw Error("Account changed");try{await recoveryCheck();}catch(e){recoveryFail(e);throw e;}try{return await fn();}finally{await off02Checkpoint(account,[k]);}};return navigator.locks?navigator.locks.request(k+':write',work):work();};const task=queueTail.then(run,run);queueTail=task.catch(()=>{});return task;}
function refreshQueue(){queue=read(queueKey(),{});for(const [k,c] of conflicts)if(!sameItem(queue[k],c.item))conflicts.delete(k);}
function cacheEstimate(k,row){if(!data)return;const estimates=data.estimates.filter(e=>key(e.matchup_id,e.player_id,e.opponent_player_id)!==k);if(row)estimates.push(row);const updated={...data,estimates};write(cacheKey(),updated);data=updated;}
async function forgetQueueItem(k,item){refreshQueue();if(off01QueueReadFailed)throw Error("Queue unreadable");if(!sameItem(queue[k],item))return false;const next={...queue};delete next[k];await recoveryCommit(next);queue=next;conflicts.delete(k);return true;}
function setConflict(k,item,current){cacheEstimate(k,current);const signature=JSON.stringify([k,item,versionOf(current),scoreOf(current),riskOf(current),current?.source]);conflicts.set(k,{k,item,current,signature});}
function conflictStatus(){refreshQueue();const n=conflicts.size,b=$('resolveConflicts');b.hidden=!session||matrixMode||!!teamToken||!!inviteToken||!n;b.textContent=n===1?TMTI18n.t("Résoudre le conflit"):TMTI18n.t("Résoudre les ")+n+TMTI18n.t(" conflits");b.disabled=resolvingConflict;}
function conflictScore(id,v,risk){const n=$(id);n.className='conflict-score '+(color(v)||'legacy');n.textContent=v||TMTI18n.t("Non renseignée");if(risk)n.append(el('span','±5','a14-conflict-risk'));}
// R33: illustrative provenance only, never a claim about a remote user's live connectivity.
{
 const dlg=$('conflictDialog');
 dlg.querySelector('.r33-conflict-title-glyph').innerHTML=R02SVGs.error;
 for(const node of dlg.querySelectorAll('[data-r33-shape]'))node.innerHTML=R02SVGs[node.dataset.r33Shape];
 const lock=dlg.querySelector('.r33-conflict-lock');
 lock.innerHTML=R02SVGs.local;
 lock.querySelector('svg').setAttribute('viewBox','11 7 34 43');
}
function renderConflict({force=false}={}){conflictStatus();const dlg=$('conflictDialog');if(resolvingConflict)return;if(!conflicts.size){if(dlg.open)dlg.close();return;}if(!session||matrixMode||inviteToken||teamToken)return;
 const c=conflicts.get(dlg.dataset.key)||[...conflicts.values()].find(x=>force||!deferredConflicts.has(x.signature));if(!c)return;
 if(!dlg.open&&!force&&deferredConflicts.has(c.signature))return;
 if(!dlg.open&&['estimateDialog','listDialog','tournamentManager'].some(id=>$(id).open))return;
 const changed=dlg.dataset.signature!==c.signature;dlg.dataset.key=c.k;dlg.dataset.signature=c.signature;const r=c.item.row,m=data?.matches.find(x=>x.id===r.matchup_id),p=data?.players.find(x=>x.id===r.player_id),q=data?.players.find(x=>x.id===r.opponent_player_id),t=data?.tournaments.find(x=>x.id===m?.tournament_id),own=data?.teams.find(x=>x.id===r.own_team_id),away=data?.teams.find(x=>x.id===r.opponent_team_id);
 $('conflictMatch').textContent=[t?.name,m?TMTI18n.t("Ronde ")+m.round_number:TMTI18n.t("Rencontre"),own?.name&&away?.name?own.name+' / '+away.name:away?.name].filter(Boolean).join(' · ');
 $('conflictPlayers').textContent=(p?.nickname||p?.name||TMTI18n.t("Mon profil"))+TMTI18n.t(" contre ")+(q?.nickname||q?.name||TMTI18n.t("Adversaire"));$('conflictCount').textContent=conflicts.size+TMTI18n.t(" conflit(s) à résoudre");conflictScore('conflictServer',scoreOf(c.current),riskOf(c.current));conflictScore('conflictLocal',c.item.value,typeof c.item.explosive==='boolean'?c.item.explosive:riskOf(c.current));
 $('conflictKeepServer').disabled=!online;$('conflictKeepLocal').disabled=!online||!labels.includes(c.item.value);$('conflictLater').disabled=false;if(changed)$('conflictNotice').textContent='';if(!dlg.open){dlg.showModal();$('conflictLater').focus();}}
function deferConflict(){if(resolvingConflict)return;const dlg=$('conflictDialog'),c=conflicts.get(dlg.dataset.key);if(c)deferredConflicts.add(c.signature);dlg.close();delete dlg.dataset.key;}
$('resolveConflicts').onclick=()=>renderConflict({force:true});$('conflictLater').onclick=deferConflict;$('conflictDialog').addEventListener('cancel',e=>{e.preventDefault();deferConflict();});
for(const id of ['estimateDialog','listDialog','tournamentManager'])$(id).addEventListener('close',()=>renderConflict());
async function readEstimate(r){return (await api(query('t9a_estimates',estimateFilters(r))))[0]||null;}
async function guardedWrite(item,current){const r=item.row;try{const source=item.source||'player',explicit=typeof item.explosive==='boolean';const result=await rpc('tmt_'+source+'_estimate_'+(explicit?'v16':'v14'),{p_matchup:r.matchup_id,p_player:r.player_id,p_opponent:r.opponent_player_id,p_estimate:item.value,p_expected:versionOf(current),...(explicit?{p_explosive:item.explosive}:{})});if(!result||result.source!==source||result.matchup_id!==r.matchup_id||result.own_team_id!==r.own_team_id||result.opponent_team_id!==r.opponent_team_id||result.player_id!==r.player_id||result.opponent_player_id!==r.opponent_player_id||result.estimate!==item.value||(explicit&&result.explosive!==item.explosive)||!result.updated_at)throw Error(TMTI18n.t("Enregistrement non confirmé par le serveur."));return result;}catch(e){if(e.code==='PT409'||e.code==='23505')return null;throw e;}}
async function resolveConflict(keepLocal){if(resolvingConflict||!online)return;const dlg=$('conflictDialog'),c=conflicts.get(dlg.dataset.key);if(!c||dlg.dataset.signature!==c.signature)return;if(keepLocal&&!labels.includes(c.item.value))return;resolvingConflict=true;for(const id of ['conflictKeepServer','conflictKeepLocal','conflictLater','resolveConflicts'])$(id).disabled=true;$('conflictNotice').textContent=TMTI18n.t("Vérification de la version serveur…");let completed=false,changed=false;
 try{await queueLock(async()=>{refreshQueue();if(off01QueueReadFailed)throw Error("Queue unreadable");if(!sameItem(queue[c.k],c.item)){changed=true;return;}const r=c.item.row;if(!TMTRecovery.permitted({[c.k]:c.item},data,session.user.id,recoveryDemo))throw Error(TMTI18n.t('Accès refusé.'));const current=await readEstimate(r);if(!sameVersion(current,c.current)){setConflict(c.k,c.item,current);changed=true;return;}
 let result=current;if(keepLocal&&(!sameAcknowledgement(c.item,current))){await recoveryBeforeSend(c.item);result=await guardedWrite(c.item,current);if(!result){setConflict(c.k,c.item,await readEstimate(r));changed=true;return;}}
 cacheEstimate(c.k,result);completed=await forgetQueueItem(c.k,c.item);});if(completed){dlg.close();delete dlg.dataset.key;notify(TMTI18n.t("Conflit résolu. ")+(keepLocal?TMTI18n.t("Ton estimation a été enregistrée."):TMTI18n.t("L’estimation serveur est conservée.")));}else if(changed){$('conflictNotice').textContent=TMTI18n.t("Les données ont encore changé. Vérifie les nouvelles valeurs avant de choisir.");}}
 catch(e){$('conflictNotice').textContent=TMTI18n.t("Résolution impossible : ")+e.message+TMTI18n.t(" La saisie reste en attente.");}
 finally{resolvingConflict=false;show();renderConflict({force:completed||changed});if(changed&&dlg.open)$('conflictNotice').textContent=TMTI18n.t("Les données ont encore changé. Vérifie les nouvelles valeurs avant de choisir.");if(completed)void flush();}}
$('conflictKeepServer').onclick=()=>void resolveConflict(false);$('conflictKeepLocal').onclick=()=>void resolveConflict(true);
async function saveEstimate(m,p,q,v,expected=versionOf(record(m.id,p.id,q.id)),source='player',risk=false){v=v.trim();if(!labels.includes(v)){notify(TMTI18n.t("Estimation invalide."));return false;}const k=key(m.id,p.id,q.id),seenVersion=expected;if(localDemo){if(source==='captain'?!isDelegated(p):p.id!==who()?.player_id)return false;try{cacheEstimate(k,{matchup_id:m.id,own_team_id:m.own_team_id,opponent_team_id:m.opponent_team_id,player_id:p.id,opponent_player_id:q.id,estimate:v,source,explosive:risk===true,updated_at:new Date().toISOString()});show();return true;}catch(e){notify(TMTI18n.t('Stockage local indisponible : estimation non enregistrée.'));return false;}}try{await queueLock(async()=>{refreshQueue();if(off01QueueReadFailed)throw Error("Queue unreadable");const prior=queue[k];if(prior&&recoveryRecord.attempted.includes(prior.revision))throw Error(TMTI18n.t('Conflit de synchronisation : compare les estimations et choisis celle à conserver.'));const next={...queue,[k]:{row:{matchup_id:m.id,own_team_id:m.own_team_id,opponent_team_id:m.opponent_team_id,player_id:p.id,opponent_player_id:q.id},value:v,explosive:risk===true,base:prior?prior.base:seenVersion,revision:uid(),...(source==='captain'?{source}:{})}};if(!TMTRecovery.permitted(next,recoveryCache(),session.user.id,recoveryDemo))throw Error(recoveryMessage());await recoveryCommit(next);queue=next;conflicts.delete(k);});}catch(e){refreshQueue();off01Failed=true;refreshOff01();notify(TMTI18n.t("Stockage local indisponible : estimation non enregistrée."));return false;}show();void flush();return true;}
async function flush(){if(localDemo)return;if(flushing||!session||matrixMode||recoveryStarting||recoveryBlocked||demoDenied()||!navigator.onLine||!Object.keys(read(queueKey(),queue)).length)return;flushing=true;refreshOff01();try{await queueLock(async()=>{refreshQueue();if(off01QueueReadFailed)throw Error("Queue unreadable");for(const [k,item] of Object.entries(queue)){if(!TMTRecovery.permitted({[k]:item},data,session.user.id,recoveryDemo)){off01Failed=true;continue;}const current=await readEstimate(item.row);if(!sameAcknowledgement(item,current)){if(recoveryRecord.attempted.includes(item.revision)||versionOf(current)!==item.base||!labels.includes(item.value)){setConflict(k,item,current);continue;}await recoveryBeforeSend(item);let result=await guardedWrite(item,current);if(!result){if(!result){setConflict(k,item,await readEstimate(item.row));continue;}}cacheEstimate(k,result);}else cacheEstimate(k,current);await forgetQueueItem(k,item);}online=true;off01Failed=Object.values(queue).some(item=>!TMTRecovery.permitted({[key(item.row.matchup_id,item.row.player_id,item.row.opponent_player_id)]:item},data,session.user.id,recoveryDemo));});if(conflicts.size)notify(TMTI18n.t("Conflit de synchronisation : compare les estimations et choisis celle à conserver."));else if($('notice').textContent.startsWith(TMTI18n.t("Conflit de synchronisation")))notify('');}catch(e){off01Failed=true;if(!e.status)online=false;notify(TMTI18n.t("Envoi en attente : ")+e.message);}finally{flushing=false;show();renderConflict();}}
// Localised import aliases only. Stored and displayed faction names remain canonical English.
const importFactionAliases={"Beast Herds":["Hordes Bestiales","Tiermenschen","Orde Bestiali","Rebaños de Bestias"],"Daemon Legions":["Légions Démoniaques","Dämonenlegionen","Legioni Demoniache","Legiones Demoníacas"],"Dread Elves":["Elfes Noirs","Dunkelelfen","Elfi Oscuri","Elfos Oscuros"],"Dwarven Holds":["Forteresses Naines","Zwergenfestungen","Roccaforti Naniche","Fortalezas Enanas"],"Empire of Sonnstahl":["Empire de Sonnstahl","Imperium von Sonnstahl","Impero di Sonnstahl","Imperio de Sonnstahl"],"Highborn Elves":["Hauts Elfes","Hochelfen","Alti Elfi","Altos Elfos","Hautes Lignées elfiques"],"Infernal Dwarves":["Nains Infernaux","Infernalische Zwerge","Nani Infernali","Enanos Infernales"],"Kingdom of Equitaine":["Royaume d’Équitaine","Königreich Equitanien","Regno di Equitania","Reino de Equitania"],"Ogre Khans":["Khans Ogres","Ogerkhane","Khan Ogre","Kanes Ogros"],"Orcs and Goblins":["Orques et Gobelins","Orks und Goblins","Orchi e Goblin","Orcos y Goblins"],"Saurian Ancients":["Anciens Sauriens","Echsenmenschen","Sauri Antichi","Ancestrales Saurios"],"Sylvan Elves":["Elfes Sylvains","Waldelfen","Elfi Silvani","Elfos Silvanos"],"Undying Dynasties":["Dynasties Immortelles","Unsterbliche Dynastien","Dinastie Immortali","Dinastías Inmortales"],"Vampire Covenant":["Conclave Vampirique","Vampirbund","Congrega dei Vampiri","Cónclave Vampírico"],"Vermin Swarm":["Nuées de Vermines","Ungezieferhorde","Sciame di Parassiti","Enjambre de Alimañas","Marée de Vermine"],"Warriors of the Dark Gods":["Guerriers des Dieux Sombres","Krieger der Dunklen Götter","Guerrieri degli Dei Oscuri","Guerreros de los Dioses Oscuros"]};
function parse(text,filename,def,apiPlayerName=''){
 const norm=t=>String(t).normalize('NFD').replace(/\p{M}/gu,'').replace(/[’‘ʼ]/g,"'").trim().replace(/\s+/g,' ').toLowerCase();
 const alias=new Map();for(const f of factions)for(const x of [f,...(importFactionAliases[f]||[])]){const k=norm(x);if(alias.has(k)&&alias.get(k)!==f)throw Error('Ambiguous faction alias');alias.set(k,f);}
 const faction=t=>alias.get(norm(t));
 const source=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n').map((raw,i)=>({raw,t:raw.trim(),n:i+1})).filter(x=>x.t&&!/^Created with newrecruit\.eu\b/i.test(x.t));
 const same=(a,b)=>a.trim().replace(/\s+/g,' ').toLowerCase()===b.trim().replace(/\s+/g,' ').toLowerCase();
 const total=/^(\d+)$/,sep=/\s+[-–—]\s+/;
 const prefix=/^(\d+)\s+[-–—]\s+(.+)$/,suffix=/^(.+)\s+[-–—]\s+(\d+)$/;
 // Only recognised category totals, never arbitrary unpriced lines.
 const category=/^(?:Characters|Core|Special|Rare|The Menagerie|Personnages|Base|Spécial(?:es)?|Rares?|La Ménagerie|Charaktermodelle|Kern|Elite|Selten|Personaggi|Truppe di Base|Speciali|Rare|Personajes|Básicas|Especiales|Singulares)\s*(?:\([^()]*\d+\s*%[^()]*\))?\s*:\s*\d+(?:\s*\/\s*\d+)?$/i;
 const limitedCategory=/^[^:]+\((?:Max\.?|Min\.?)\s*\d+\s*%\)\s*:\s*\d+(?:\s*\/\s*\d+)?$/i;
 const summary=t=>category.test(t)||limitedCategory.test(t);
 const unit=t=>{const a=t.match(prefix),b=t.match(suffix);if(a&&b&&b[1]!==a[1])return {ambiguous:true};return a?{points:Number(a[1]),text:null}:b?{points:Number(b[2]),text:b[2]+' - '+b[1]}:null;};
 const header=i=>{const v=source[i]?.t;if(!v)return null;const m=v.match(/^(.*)\s+[-–—]\s+(.+)$/);if(m&&faction(m[2]))return {name:m[1],army:faction(m[2]),skip:0};const n=source[i+1]?.t;if(n&&faction(n)&&!unit(v)&&!total.test(v)&&!summary(v)&&!faction(v))return {name:v,army:faction(n),skip:1};return null;};
 let team=def||'',cur=null,out=[],warnings=[];
 function fail(x,m){throw Error(filename+TMTI18n.t(" · ligne ")+x.n+' : '+m+' ('+x.t.slice(0,100)+')')}
 function start(x,h){if(!team)fail(x,TMTI18n.t("équipe absente — renseigne l’équipe par défaut"));let name=h.name;if(h.skip){const parts=name.split(sep);for(let j=parts.length-1;j>=1;j--){if(same(parts.slice(0,j).join(' - '),team)){name=parts.slice(j).join(' - ');break}}}if(!name.trim())fail(x,TMTI18n.t("nom de joueur absent"));cur={id:uid(),team,name:name.trim(),army:h.army,listLines:[],sum:0,header:x.n};}
 function finish(x,inferred=false){if(!cur.listLines.length)fail(x,TMTI18n.t("liste vide"));const pts=inferred?cur.sum:Number(x.t);if(!Number.isSafeInteger(pts)||pts<=0)fail(x,TMTI18n.t("Coût en points invalide."));if(inferred)warnings.push(cur.team+' / '+cur.name+TMTI18n.t(" : total absent, calculé à ")+pts+TMTI18n.t(" points. Vérifie que la liste est complète."));else if(pts!==cur.sum)warnings.push(cur.team+' / '+cur.name+TMTI18n.t(" : total déclaré ")+pts+TMTI18n.t(" ≠ somme ")+cur.sum);out.push({id:cur.id,team:cur.team,name:cur.name,army:cur.army,list:[...cur.listLines,'',inferred?String(pts):x.raw].join('\n'),points:pts});cur=null;}
 const teamBoundary=i=>{const v=source[i]?.t;return !!(v&&!unit(v)&&!total.test(v)&&!summary(v)&&!faction(v)&&!header(i)&&header(i+1));};
 for(let i=0;i<source.length;i++){
   const x=source[i],v=x.t,h=header(i),u=unit(v);
   if(cur){
     if(summary(v)){continue;}
     if(u){if(u.ambiguous||!Number.isSafeInteger(u.points)||u.points<=0||!Number.isSafeInteger(cur.sum+u.points))fail(x,TMTI18n.t("Coût en points invalide ou ambigu."));cur.listLines.push(u.text??x.raw);cur.sum+=u.points;continue;}
     if(total.test(v)){finish(x);continue;}
     // Infer only at a recognised next roster boundary; EOF may be a truncated upload.
     if(h||teamBoundary(i)){finish(x,true);}else fail(x,TMTI18n.t("fin de liste attendue (total numérique)"));
   }
   if(u||total.test(v)||summary(v))fail(x,TMTI18n.t("liste sans en-tête de joueur"));
   if(h){start(x,h);i+=h.skip;continue;}
   const headerFaction=faction(v);
   if(i===0&&headerFaction&&apiPlayerName.trim()){
     start(x,{name:apiPlayerName,army:headerFaction,skip:0});
     continue;
   }
   if(headerFaction)fail(x,TMTI18n.t("nom de joueur manquant"));
   if(teamBoundary(i)){team=v;continue;}
   fail(x,TMTI18n.t("en-tête non reconnu"));
 }
 if(cur)throw Error(filename+TMTI18n.t(" · liste incomplète à partir de la ligne ")+cur.header+TMTI18n.t(" : total manquant"));
 if(!out.length)throw Error(filename+TMTI18n.t(" : aucune liste NewRecruit reconnue"));
 return {players:out,warnings};
}

// Demonstrations : identifiant lisible distinct du jeton secret, donnees isolees par tournoi.
const demoId=n=>'demo'+String(n).padStart(2,'0');
let demoBusy=false,demoResultId=null;
const demosByName=()=> (data?.tournaments||[]).filter(t=>t.demo_number!=null&&!t.tmt_dynamic_demo).sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true,sensitivity:'base'})||String(a.id).localeCompare(String(b.id)));
function nextDemoName(){const names=new Set(demosByName().map(t=>t.name.trim().toLowerCase()));let n=1;while(names.has(demoId(n)))n++;return demoId(n);}
function demoNameTaken(name,id){return demosByName().some(t=>t.id!==id&&t.name.trim().toLowerCase()===name.trim().toLowerCase());}

const demoLinks=new Map(); // raw tokens live in memory only, never persisted server-side
function renderDemoBanner(){if(localDemo){const b=$('demoBanner');b.hidden=!!offlineDemoSize&&!$('chooseProfile').hidden;b.classList.add('r29-demo-banner');let label=b.querySelector('.r29-demo-copy');
 if(!label){label=el('span',null,'r29-demo-copy');label.append(el('strong',null,'r29-demo-title'),el('small',null,'r29-demo-note'));b.replaceChildren(label);}
 if(adminPreviewRequested){const w=who(),p=roster(context.team).find(x=>x.id===w?.player_id);label.querySelector('strong').textContent=TMTI18n.t('Aperçu administrateur')+' · '+(p?.nickname||p?.name||'')+' · '+roleLabel(w?.role);label.querySelector('small').textContent=TMTI18n.t('Copie locale de test · aucune modification du tournoi source');return;}
 if(playerDemo){label.querySelector('strong').textContent=TMTI18n.t('Démo côté joueur');label.querySelector('small').textContent=TMTI18n.t("Ce lien ouvre la démo côté joueur, avec une équipe et des estimations fictives.");return;}
 label.querySelector('strong').textContent=({3:'3 vs 3',6:'Inter-Régions',8:'ETC'}[offlineDemoSize])+' · '+(teams().find(t=>t.id===context.team)?.name||'Team Alpha');
 label.querySelector('small').textContent=['Démonstration uniquement · données fictives','Demo only · fictional data','Nur Demo · fiktive Daten','Solo demo · dati fittizi','Solo demo · datos ficticios','Tylko demo · dane fikcyjne'][Math.max(0,['fr','en','de','it','es','pl'].indexOf(TMTI18n.lang))];return;}const d=session&&data&&!data.admin&&!inviteToken&&!teamToken?tour()?.demo_number:null;const hint=(inviteToken||teamToken)&&/^demo\d{2,}$/.test(params.get('demo')||'')?params.get('demo'):null;const b=$('demoBanner');b.hidden=d==null&&!hint;b.textContent=d!=null?TMTI18n.t("Mode démonstration · ")+(tour()?.name||TMTI18n.t("Démo"))+TMTI18n.t(" — estimations fictives"):hint?TMTI18n.t("Invitation de démonstration · ")+hint:'';}
function clearDemoResult(){$('demoResult').hidden=true;$('demoResultLabel').textContent='';$('demoLink').value='';demoResultId=null;}
function renderDemoList(){ $('legacyDemoManagement').hidden=true; $('demoList').replaceChildren(); }
async function copyDemoLink(url){if(!url)throw Error(TMTI18n.t("Lien indisponible : renouvelle-le."));try{await navigator.clipboard.writeText(url);notify(TMTI18n.t("Lien de démonstration copié."));}catch{if(localDemo){notify(TMTI18n.t("Copie manuellement cette adresse : ")+url);return;}if(new URL(url,location.href).hash.includes('sandbox=')){window.prompt(TMTI18n.t("Copie manuellement le lien sélectionné."),url);return;}const input=$('demoLink');if(input.value!==url){input.value=url;$('demoResultLabel').textContent=TMTI18n.t("Lien de démonstration");$('demoResult').hidden=false;}input.focus();input.select();notify(TMTI18n.t("Copie manuellement le lien sélectionné."));}}
$('copyDemo').onclick=()=>action(()=>copyDemoLink($('demoLink').value));
function loginFeedback(message=''){const e=$('loginFeedback');e.textContent=message;e.hidden=!message;}
$('loginForm').onsubmit=async e=>{
 e.preventDefault();if(loggingIn||!$('loginForm').reportValidity())return;
 loggingIn=true;updateFormButtons();loginFeedback(TMTI18n.t('Connexion en cours…'));notify('');
 try{const j=await auth('token?grant_type=password',{email:$('email').value.trim(),password:$('password').value});$('password').value='';$('email').value='';const verified=await TMTAdminMfa.complete(j);await acceptSession(verified);if(adminRoute)data=null;await reload();if(adminRoute&&data?.admin===true&&adminLoginRequested){const u=new URL(location.href);u.searchParams.delete('login');history.replaceState(history.state,'',u.href);}if(adminRoute&&data?.admin===false)loginFeedback(TMTI18n.t('Accès refusé.'));else if(data)loginFeedback();}
 catch(error){loginFeedback(error.message||String(error));}
 finally{loggingIn=false;show();updateFormButtons();}
};
$('loginForm').addEventListener('input',()=>{if(!loggingIn)loginFeedback();});
$('accept').onclick=()=>{if(teamToken){void openTeamLink();return;}return action(async()=>{if(!/^[a-f0-9]{64}$/.test(inviteToken))throw Error(TMTI18n.t("Lien invalide"));await checkInvitationSession();if(params.has('demo')&&session&&!session.user.is_anonymous)throw Error(TMTI18n.t("Ouvre le lien de démonstration dans une fenêtre de navigation privée pour conserver ta session administrateur."));if(!session){await acceptSession(await auth('signup',{data:{}}))}const joined=await rpc('t9a_redeem_invitation',{p_token:inviteToken});await resumeAccess(joined?.[0]?.team_id,joined?.[0]?.player_id);location.replace(location.pathname+location.search)});};
const resetDemo=document.createElement('button');resetDemo.type='button';resetDemo.hidden=!localDemo;resetDemo.textContent=['Réinitialiser la démo','Reset demo','Demo zurücksetzen','Reimposta demo','Restablecer demo','Zresetuj demo'][Math.max(0,['fr','en','de','it','es','pl'].indexOf(TMTI18n.lang))];$('logout').before(resetDemo);$('accountActions').classList.toggle('demo-account-actions',!!localDemo);resetDemo.onclick=()=>action(async()=>{if(roundValidating||!localDemo||!confirm(resetDemo.textContent+' ?'))return;const ns=localDemoPrefix(),storage=localDemoStorage();for(const k of Object.keys(storage))if(k.startsWith(ns))storage.removeItem(k);if(adminPreviewRequested){location.reload();return;}const u=new URL(location.href);u.searchParams.set('offline-entry',String(localDemoSize));u.searchParams.set('offline-reset',uid());location.replace(u.href);});
$('demoPause').textContent=offlineText('pause');
$('demoPause').onclick=()=>action(async()=>{
 if(!dynamicDemo||!demoPersistent||!session||!data||demoDenied())throw Error(recoveryMessage());
 const blocked=()=>busy||flushing||ctxFlushing||scenarioBusy||supplementSaving||profileBusy||captainProfileBusy||recoveryStarting||recoveryBlocked||ctxBlocked||roundDrafts.size||off01QueueReadFailed;
 if(blocked())throw Error(TMTI18n.t('Une opération est en cours. Réessaie dans un instant.'));
 await queueLock(async()=>{if(blocked())throw Error(TMTI18n.t('Une opération est en cours. Réessaie dans un instant.'));if(ctxStore)await ctxStore.read();});
 if(blocked())throw Error(TMTI18n.t('Une opération est en cours. Réessaie dans un instant.'));
 // Preserve the authorised snapshot, journals and pairing. A deliberate logout still purges as before.
 history.replaceState(null,'',location.pathname+location.search);location.reload();
});
$('logout').onclick=()=>action(async()=>{if(roundValidating)return;if(!localDemo){if(ctxStore&&!ctxBlocked)ctxOps=await ctxStore.read();if(ctxBlocked||pendingContext()||ctxFlushing)throw Error(TMTI18n.t('Des estimations restent à synchroniser. Ne te déconnecte pas maintenant.'));if(recoveryBlocked||recoveryStarting)throw Error(recoveryMessage());await queueLock(async()=>{if(Object.keys(recoveryRecord.queue).length)throw Error(TMTI18n.t("Des estimations restent à synchroniser. Ne te déconnecte pas maintenant."));});}if(dynamicDemo){if(flushing||Object.keys(read(queueKey(),queue)).length||off01QueueReadFailed)throw Error(TMTI18n.t("Des estimations restent à synchroniser. Ne te déconnecte pas maintenant."));const account=session?.user?.id;for(const k of [cacheKey(),queueKey(),contextKey(),sessionKey,'demo-authorized'])demoStorage().removeItem(demoNamespace()+k);sessionStorage.removeItem(prefix+'demo:'+dynamicDemo+':'+sessionKey);if(off02Store&&account)try{await off02Store.purge(account);}catch(e){console.warn('OFF03 demo cleanup failed',e?.name||'Error');}history.replaceState(null,'',location.pathname+location.search);location.reload();return;}if(localDemo){if(adminPreviewRequested){closeAdminPreview();return;}const u=new URL(location.href);u.searchParams.delete('offline-entry');u.searchParams.delete('offline-reset');u.hash='';location.assign(u.href);return;}if(Object.keys(read(queueKey(),queue)).length||off01QueueReadFailed)throw Error(TMTI18n.t("Des estimations restent à synchroniser. Ne te déconnecte pas maintenant."));if(roundDrafts.size&&!confirm(TMTI18n.t("Des scénarios non enregistrés seront perdus. Continuer ?")))return;if(session.user.is_anonymous&&!confirm(TMTI18n.t("Tu pourras retrouver ton profil avec le même lien d’accès. Les données non synchronisées sur un autre appareil ne sont pas récupérables. Continuer ?")))return;try{await request('/auth/v1/logout',{method:'POST',token:await token()});}catch(e){if(!refreshRejected(e)||session.user.is_anonymous)throw e;if(!confirm(TMTI18n.t("La session serveur a expiré. Déconnecter ce navigateur pour te reconnecter ?")))return;}const account=session.user.id;const markerPrefix=prefix+'round-seen:'+account+':';const markers=Object.keys(localStorage).filter(key=>key.startsWith(markerPrefix)&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(key.slice(markerPrefix.length)));for(const k of [cacheKey(),queueKey(),contextKey(),sessionKey,...markers])localStorage.removeItem(k);if(off02Store)try{await off02Store.purge(account);}catch(e){console.warn('OFF02 logout cleanup failed',e?.name||'Error');}roundDrafts.clear();location.replace(location.pathname+location.search)});
// Application update checks never clear local data. Automatic reload is restricted to an untouched anonymous landing.
function releaseCanReload(){
 if(!navigator.onLine)return false;
 if(busy||flushing||ctxFlushing||scenarioBusy||roundValidating||linkBusy||demoBusy||managerBusy||supplementSaving||profileBusy||captainProfileBusy||recoveryStarting||importing||loggingIn||recoveryBlocked||ctxBlocked||demoUnavailable||window.TMT014?.busy?.()||window.PairingUI?.isOpen?.()||roundDrafts.size||Object.keys(queue).length||pendingContext()||off01QueueReadFailed||document.querySelector('dialog[open]')||document.querySelector('.a28-layer:not([hidden])'))return false;
 if(document.querySelector('#txt')?.files?.length||document.querySelector('#tname')?.value||document.querySelector('#demoName')?.value||(!$('login').hidden&&[...document.querySelectorAll('#loginForm input')].some(e=>e.value)))return false;
 // Unknown or other-account local work is never cleared by the version mechanism.
 if(session&&Object.keys(read(queueKey(),{})).length)return false;
 return !off01QueueReadFailed;
}
const releaseOptions={
 hostOK:prodHost,refreshData:async()=>{if(!session||busy||recoveryStarting||!navigator.onLine||demoUnavailable)return false;await reload();return online&&!off01Failed;},canReload:releaseCanReload,
 canAutoReload:()=>!session&&!dynamicDemo&&!inviteToken&&!teamToken&&!matrixMode&&!location.hash&&new URLSearchParams(location.search).get('admin')!=='1'&&document.body.classList.contains('a30-public-home')&&document.visibilityState==='visible',
 notify:message=>notify(message),onPhase:setReleasePhase
};
$('refresh').onclick=async()=>{
 if(manualHeaderRefresh)return;
 manualHeaderRefresh={account:session?.user?.id};
 refreshOff01();
 try{await TMTAppUpdate.refresh(releaseOptions);}
 finally{manualHeaderRefresh=null;renderIdentity();refreshOff01();}
};
$('exportPending').onclick=()=>action(async()=>{if(!session||localDemo||matrixMode)return;const account=session.user.id;if(!confirm(TMTI18n.t('Exporter les saisies en attente ? Ce fichier privé contient des données de tournoi.')))return;const payload={schema:1,environment:'PROD',account,scope:recoveryScope,queue:read(queueKey(),{}),journal:null,contextOperations:ctxOps,errors:[]};try{payload.journal=await recoveryStore?.read()||null;}catch{payload.errors.push('journal illisible');}try{payload.contextOperations=await ctxStore?.read()||ctxOps;}catch{payload.errors.push('contexte illisible');}if(!recoveryCurrent(account))throw Error('Account changed');const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='TMT-PROD-saisies-en-attente.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('closeList').onclick=()=>$('listDialog').close();
for(const [id,k] of [['tournament','t'],['team','team'],['round','r'],['opponent','away']])$(id).onchange=e=>{if(localDemo&&!adminPreviewRequested)return;if(adminPreviewRequested&&['t','team'].includes(k))return;if(roundValidating){show();return;}if(k==='t'&&e.target.value){openTournament(e.target.value);return;}context[k]=e.target.value;if(k==='t'){context.team='';context.r='1';context.away=''}if(k==='team'||k==='r')context.away='';if(k==='r'&&restrictedRounds()&&who()?.role==='player'&&registeredRounds(true).includes(Number(context.r)))acknowledgeRound(context.r);if(k==='team'||k==='t'){$('inviteResult').hidden=true;$('inviteLink').value='';}show()};
$('openMatrix').onclick=()=>{const u=new URL(location.href);u.hash=new URLSearchParams({view:'matrix',t:context.t,team:context.team,r:context.r,away:context.away}).toString();window.open(u,'_blank','noopener')};
for(const k of ['deploy','primary'])$(k).onchange=()=>{if(roundValidating){renderRound();return;}readRoundForm();renderRound()};
async function persistRoundScenario(){if($('saveRound').disabled||scenarioBusy||data.admin||who()?.role!=='captain')return false;const k=roundKey(),d={...readRoundForm()},r=scenarioRow();scenarioBusy=true;renderRound();try{if(localDemo){const next={...data,teamScenarios:[...(data.teamScenarios||[]).filter(x=>x.team_id!==r.team_id||x.round_number!==r.round_number),{team_id:r.team_id,round_number:r.round_number,deployment:d.deploy,primary_objective:d.primary}]};write(cacheKey(),next);data=next;}else{const opKey=TMTContextOps.scenarioKey(r),prior=ctxOps[opKey];let base=prior?prior.base:scenarioValue(serverScenario(r));if(prior?.attempted&&!ctxConflicts.has(opKey))throw Error(TMTI18n.t("Synchronisation en cours. Réessaie dès sa fin."));if(ctxConflicts.has(opKey)){if(!online)throw Error(TMTI18n.t('Connexion nécessaire.'));const current=(await api(query('t9a_team_round_scenarios',{team_id:eq(r.team_id),round_number:eq(r.round_number)})))[0]||null;if(!confirm(TMTI18n.t('Conserver les modifications locales ?')+'\n'+JSON.stringify(scenarioValue(current))+' → '+JSON.stringify(d)))return false;base=scenarioValue(current);}const op={kind:'scenario',row:r,value:d,base,revision:uid()};if(!contextAllowed(op))throw Error(TMTI18n.t('Accès refusé.'));await editContextOp(opKey,op,prior?.revision||null);}if(JSON.stringify(roundDrafts.get(k))===JSON.stringify(d))roundDrafts.delete(k);notify(TMTI18n.t(localDemo?'Scénarios enregistrés.':'Modifications en attente de synchronisation'));}finally{scenarioBusy=false;show();}if(!localDemo&&online&&!roundValidating)await reload();return true;}
$('saveRound').onclick=()=>action(persistRoundScenario);
$('discardScenario').onclick=()=>action(async()=>{const k=scenarioOpKey(),op=ctxOps[k];if(!op||!online||!ctxConflicts.has(k))return;if(!confirm(TMTI18n.t('Confirmer la conservation du scénario serveur ?')))return;await editContextOp(k,null,op.revision);roundDrafts.delete(roundKey());await reload();});
async function persistRoundMatch(){if($('createMatch').disabled||match()||localDemo&&!adminPreviewRequested)return false;const r={id:uid(),tournament_id:context.t,round_number:+context.r,own_team_id:context.team,opponent_team_id:context.away};if(adminPreviewRequested){if(who()?.role!=='captain'||!round()||!teams().some(t=>t.id===r.opponent_team_id&&t.id!==context.team))return;const next={...data,matches:[...data.matches,r]};write(cacheKey(),next);data=next;show();return true;}if(data.admin){if(!online)return false;await api('t9a_matchups','POST',r,'return=representation');await reload();return true;}const op={kind:'match',row:r,revision:uid()},k=TMTContextOps.matchKey(r);if(!contextAllowed(op)||ctxOps[k])throw Error(TMTI18n.t('Accès refusé.'));await editContextOp(k,op,null);show();if(online&&!roundValidating)await reload();return true;}
$('createMatch').onclick=()=>action(persistRoundMatch);
$('validateRound').onclick=()=>action(async()=>{
 if($('validateRound').disabled||roundValidating||!inWorkspace()||who()?.role!=='captain')return;
 const initial=[context.t,context.team,context.r,context.away].join(':');
 roundValidating=true;updateRoundValidation();$('nextRound').disabled=true;
 try{
  // Save scenarios first so a newly published encounter follows the scenario operation.
  if(roundDrafts.has(roundKey())||ctxConflicts.has(scenarioOpKey())){
   if(!await persistRoundScenario())return;
  }
  if(initial!==[context.t,context.team,context.r,context.away].join(':'))throw Error(TMTI18n.t('Contexte modifié.'));
  if(!round()?.deployment||!round()?.primary_objective)throw Error(TMTI18n.t('Renseigne le déploiement et l’objectif principal.'));
  if(!match()&&!await persistRoundMatch())return;
  if(!localDemo&&online)await reload();
  notify(TMTI18n.t(roundIsValidated()?(scenarioOp()||Object.values(ctxOps).some(o=>o.kind==='match'&&o.row.id===match()?.id)?'Ronde validée localement — synchronisation en attente':'Ronde validée'):'Modifications en attente de synchronisation'));
 }finally{roundValidating=false;show();}
});
// R48: status is only confirmed by the current session; raw common links are never persisted.
const publicDemoAccess=()=>!!((dynamicDemo||localDemo)&&!adminPreviewRequested);
const demoClaimsKey=()=>prefix+'player-demo-claims:'+offlineDemoSize;
function readDemoClaims(){
 try{return JSON.parse(localStorage.getItem(demoClaimsKey())||'{}')??{};}catch{return {};}
}
function demoPlayerUrl(captain){
 const url=new URL(location.pathname,location.origin);
 url.hash=new URLSearchParams({'offline-demo':String(offlineDemoSize||6),'demo-player':'1','demo-key':uid(),'demo-captain':String(captain?.display_order??0)}).toString();
 return url.href;
}
function renderDemoProfile(w){
 if(!offlineDemoSize||!w)return false;
 const claims=readDemoClaims();
 if(playerDemo&&w.player_id&&claims[w.player_id]!==read('demo-player-owner','')){
  w.player_id=null;
  write(cacheKey(),data);
 }
 if(w.player_id)return false;
 closeAccountMenu();
 $('refresh').hidden=true;
 resetDemo.hidden=true;
 $('logout').hidden=true;
 $('profileTournament').textContent=tour()?.name||'';
 $('profileTeam').textContent=teams().find(t=>t.id===w.team_id)?.name||'';
 $('profileHelp').textContent=TMTI18n.t(playerDemo?"Sélectionne ton emblème pour retrouver ton profil.":"Sélectionne ton propre profil de capitaine pour accéder à ton équipe. Les profils déjà attribués ne peuvent pas être sélectionnés.");
 $('chooseProfile').hidden=false;
 $('demoBanner').hidden=true;
 $('app').hidden=true;
 $('join').hidden=true;
 document.body.classList.remove('captain-workspace','workspace-focused');
 document.body.classList.add('team-workspace');
 document.body.removeAttribute('data-workspace-view');
 const grid=$('profileGrid');grid.replaceChildren();
 for(const p of roster(w.team_id)){
  const item=el('div',null,'profile');
  const pick=el('button',null,'emblem');
  pick.type='button';
  pick.onclick=()=>{
   if(w.player_id)return;
   if(playerDemo){
    const fresh=readDemoClaims();
    if(fresh[p.id]){renderDemoProfile(w);return;}
    const owner=uid();
    write('demo-player-owner',owner);
    localStorage.setItem(demoClaimsKey(),JSON.stringify({...fresh,[p.id]:owner}));
   }else{
    data.captains=[{team_id:w.team_id,player_id:p.id}];
    if(read(demoAccessKeySlot(),null)===null)write(demoAccessKeySlot(),demoPlayerUrl(p));
   }
   w.player_id=p.id;
   write(cacheKey(),data);
   show();
   selectWorkspaceTab(playerDemo?'estimates':'team');
  };
  pick.disabled=playerDemo&&(isCaptain(p)||!!claims[p.id]);
  pick.setAttribute('aria-label',TMTI18n.t('Choisir ')+nameForDemoProfile(p));
  pick.append(iconFor(p));
  item.append(pick,playerNameNode(p,'strong','',false),el('small',factionLabel(p.faction)));
  grid.append(item);
 }
 return true;
}
function nameForDemoProfile(p){return p.nickname||p.name;}

const demoAccessKeySlot=()=>'sample-team-access:'+context.team;
function renderDemoAccessKey(){
 const saved=read(demoAccessKeySlot(),'');
 const url=typeof saved==='string'&&saved.startsWith('https://example.invalid/')?'':saved;
 const result=$('inviteResult');
 let open=$('openDemoPlayerView');
 if(!open){
  open=el('a',TMTI18n.t('Ouvrir la vue joueur'));
  open.id='openDemoPlayerView';open.target='_blank';open.rel='noopener noreferrer';
  result.append(open);
 }
 open.hidden=!url;
 if(url)open.href=url;else open.removeAttribute('href');
 $('demoLinksNotice').textContent=TMTI18n.t('Clé d’accès de démonstration');
 $('demoLinksNotice').hidden=false;
 $('inviteLink').value=url;
 $('inviteResult').querySelector('small').textContent=TMTI18n.t('Ce lien ouvre la démo côté joueur, avec une équipe et des estimations fictives.');
 $('inviteResult').hidden=!url;
 $('r48LinkStatus').hidden=true;
 $('inviteTeam').disabled=false;
 $('inviteTeam').textContent=TMTI18n.t(url?'Renouveler la clé d’accès':'Créer la clé d’accès');
 $('revokeTeam').disabled=!url;
 $('revokeTeam').textContent=TMTI18n.t('Désactiver la clé d’accès');
 if(offlineDemoSize){
  const members=$('members');members.replaceChildren();
  const claims=readDemoClaims();
  for(const player of roster(context.team).filter(p=>claims[p.id])){
   const revoke=el('button',TMTI18n.t('Révoquer l’accès de')+' '+nameForDemoProfile(player));
   revoke.type='button';
   revoke.onclick=()=>{
    const current=readDemoClaims();delete current[player.id];
    localStorage.setItem(demoClaimsKey(),JSON.stringify(current));
    renderDemoAccessKey();
   };
   members.append(revoke);
  }
 }
}
function renderSharedLinkStatus(){
 const status=$('r48LinkStatus');status.hidden=!!data?.admin||who()?.role!=='captain';
 if(status.hidden)return;
 const known=adminPreviewRequested?{url:previewSharedLink()}:r48SharedLinks.get(r48LinkKey());
 const url=known?.url||'';
 $('inviteLink').value=url;$('inviteResult').hidden=!url;
 status.textContent=TMTI18n.t(known?(url?'Lien actif':'Lien désactivé'):'Statut non vérifié');
 status.classList.toggle('r48-link-active',!!url);
 $('inviteTeam').textContent=TMTI18n.t(url?'Renouveler le lien':'Créer / renouveler le lien commun');
 $('revokeTeam').textContent=TMTI18n.t('Révoquer le lien');
}
// R46: preview controls operate exclusively on the isolated local snapshot.
function previewSharedLink(){
 if(!adminPreviewRequested||who()?.role!=='captain')return '';
 return read('preview-shared-link','https://example.invalid/tmt#demo-link='+adminPreviewId);
}
function renderPreviewSharedLink(){
 if(!adminPreviewRequested)return;
 const captain=who()?.role==='captain',url=captain?previewSharedLink():'';
 $('inviteLink').value=url;$('inviteResult').hidden=!captain||!url;
 $('inviteResult').querySelector('small').textContent='';
 $('inviteTeam').disabled=!captain;$('revokeTeam').disabled=!captain||!url;renderSharedLinkStatus();
}
function showLink(type,token){const u=new URL(location.href);u.hash=new URLSearchParams({[type]:token,...(tour()?.demo_number!=null?{demo:demoId(tour().demo_number)}:{})}).toString();$('inviteLink').value=u.href;$('inviteResult').hidden=false;if(type==='join'){r48SharedLinks.set(r48LinkKey(),{url:u.href});renderSharedLinkStatus();}notify(TMTI18n.t("Lien créé. Copie-le maintenant."))}
$('inviteCaptain').onclick=()=>action(async()=>{if(!adminLinkMode()||$('inviteCaptain').disabled)return;const selected=linkTeam;if(!confirm((linkStatuses.get(selected)===true?TMTI18n.t("Renouveler le lien d’équipe pour "):TMTI18n.t("Générer un lien d’équipe pour "))+(data.teams.find(t=>t.id===selected)?.name||TMTI18n.t("cette équipe"))+TMTI18n.t(" ? Le précédent lien sera désactivé. Les accès actifs, les rencontres et les estimations synchronisées sont conservés.")))return;linkBusy=true;linkStatusEpoch++;linkStatusBusy=false;adminButtonStates();renderAdminAccessList();try{const j=await rpc('t9a_create_captain_link',{p_team:selected});if(!j?.[0]?.token)throw Error(TMTI18n.t("Lien non confirmé par le serveur."));const u=new URL(location.href);u.hash=new URLSearchParams({invite:j[0].token}).toString();captainLinks.set(selected,u.href);linkStatuses.set(selected,true);showAdminLink();notify(TMTI18n.t("Lien créé. Tu peux le récupérer dans Détails."));}finally{linkBusy=false;$('linkStatusNotice').textContent='';renderAdminLinkSelectors();renderMembers();updateManagerButtons();}});
$('revokeCaptain').onclick=()=>action(async()=>{if(!adminLinkMode()||$('revokeCaptain').disabled)return;const selected=linkTeam;if(!confirm(TMTI18n.t("Désactiver le lien d’équipe pour ")+(data.teams.find(t=>t.id===selected)?.name||TMTI18n.t("cette équipe"))+TMTI18n.t(" ? Les accès déjà actifs restent valables ; révoque le membre pour les retirer.")))return;linkBusy=true;linkStatusEpoch++;linkStatusBusy=false;adminButtonStates();renderAdminAccessList();try{await rpc('t9a_revoke_captain_link',{p_team:selected});captainLinks.delete(selected);linkStatuses.set(selected,false);showAdminLink();notify(TMTI18n.t("Lien d’équipe désactivé."));}finally{linkBusy=false;$('linkStatusNotice').textContent='';renderAdminLinkSelectors();renderMembers();updateManagerButtons();}});
$('inviteTeam').onclick=()=>action(async()=>{
 if(publicDemoAccess()){
  if(who()?.role!=='captain')return;
  write(demoAccessKeySlot(),demoPlayerUrl(roster(context.team).find(p=>p.id===who()?.player_id)));
  renderDemoAccessKey();
  return;
 }
 const preview=adminPreviewRequested;
 if(preview?who()?.role!=='captain':localDemo)return;
 const player=$('captainPlayer').value;
 if(!preview&&!player)throw Error(TMTI18n.t("Sélectionne ton profil de capitaine."));
 const create=TMTI18n.t("Créer un nouveau lien commun ? Le précédent lien sera désactivé. Les profils et les estimations synchronisées restent conservés.");
 const privacy=TMTI18n.t("En confirmant, tu t’engages à transmettre le lien Confidentialité de TMT à tous les joueurs de ton équipe avec le lien commun.");
 if(!confirm(create+'\n\n'+privacy))return;
 if(preview){
  write('preview-shared-link','https://example.invalid/tmt#demo-link='+uid());
  renderPreviewSharedLink();
  return;
 }
 const result=await rpc('t9a_create_shared_link',{p_team:context.team,p_captain:player});
 await reload();
 showLink('join',result[0].token);
});
$('revokeTeam').onclick=()=>action(async()=>{
 if(publicDemoAccess()){
  if(who()?.role!=='captain')return;
  write(demoAccessKeySlot(),'');renderDemoAccessKey();return;
 }
 if(adminPreviewRequested){if(who()?.role!=='captain'||!previewSharedLink())return;if(!confirm(TMTI18n.t("Désactiver le lien commun ? Les accès déjà activés restent actifs.")))return;write('preview-shared-link','');renderPreviewSharedLink();return;}if(localDemo)return;if(confirm(TMTI18n.t("Désactiver le lien commun ? Les accès déjà activés restent actifs."))){await rpc('t9a_revoke_shared_link',{p_team:context.team});r48SharedLinks.set(r48LinkKey(),{url:''});renderSharedLinkStatus();notify(TMTI18n.t("Lien commun désactivé."))}});
$('copyLink').onclick=()=>action(async()=>{const url=data?.admin?await retrieveCaptainLink(linkTeam):$('inviteLink').value;if(!url)throw Error(TMTI18n.t("Lien indisponible."));await navigator.clipboard.writeText(url);notify(TMTI18n.t("Lien copié."))});
// Gestion administrative : les politiques RLS existantes autorisent les opérations.
let managerBusy=false,managerMode='real',managerTargetId='',managerExpectedName='';
const managerItems=()=>managerMode==='demo'?demosByName():(data?.tournaments||[]).filter(t=>t.demo_number==null);
const managedTournament=()=>managerItems().find(t=>t.id===(managerMode==='real'?managerTargetId:$('managerSelect').value));
const managerReady=()=>!!(session&&data?.admin&&online&&!matrixMode&&!managerBusy&&!demoBusy&&!busy&&!flushing&&!linkBusy);
function updateManagerButtons(){const t=managedTournament(),ready=managerReady();for(const b of document.querySelectorAll('[data-real-rename],[data-real-delete]'))b.disabled=!session||!data?.admin||matrixMode||managerBusy;for(const b of $('demoList').querySelectorAll('[data-demo-manage]'))b.disabled=!ready;$('managerSelect').disabled=managerBusy;$('managerOpen').disabled=!ready||!t;const canRename=!!t&&(managerMode==='real'||t.owner_id===session?.user?.id);$('managerName').disabled=managerBusy||!canRename;$('managerRename').disabled=!ready||!canRename||!$('managerName').value.trim()||$('managerName').value.trim()===managerExpectedName;$('managerDelete').disabled=!ready||!t||Object.keys(queue).length>0||roundDrafts.size>0;$('managerExecute').disabled=$('managerDelete').disabled||$('managerConfirm').hidden||$('managerConfirmName').value!==managerExpectedName;$('managerClose').disabled=managerBusy;$('managerCancel').disabled=managerBusy;$('managerConfirmName').disabled=managerBusy;if(ready&&$('tournamentManager').open&&$('managerNotice').textContent.startsWith(TMTI18n.t("Synchronisation en cours.")))managerMessage(managerMode==='demo'&&t&&t.owner_id!==session?.user?.id&&!$('managerNameField').hidden?TMTI18n.t("Seul le propriétaire peut renommer cette démonstration."):'');}
function managerMessage(t){$('managerNotice').textContent=t||'';}
function managerResetConfirmation(){$('managerConfirm').hidden=true;$('managerConfirmName').value='';}
function renderManagedTournament(){const t=managedTournament(),teamIds=new Set((data?.teams||[]).filter(x=>x.tournament_id===t?.id).map(x=>x.id));managerExpectedName=t?.name||'';$('managerName').value=managerExpectedName;$('managerSummary').textContent=t?t.name+' · '+teamIds.size+TMTI18n.t(" équipes · ")+(data.players||[]).filter(x=>teamIds.has(x.team_id)).length+TMTI18n.t(" joueurs · ")+t.round_count+TMTI18n.t(" rondes"):'';managerResetConfirmation();managerMessage(managerMode==='demo'&&t&&t.owner_id!==session?.user?.id?TMTI18n.t("Seul le propriétaire peut renommer cette démonstration."):'');updateManagerButtons();}
function managerOptions(preferred){const items=managerItems();options('managerSelect',items.map(t=>[t.id,t.name+' · '+new Date(t.created_at).toLocaleDateString(TMTI18n.locale)]),preferred);if(managerMode==='demo'&&!$('managerSelect').value&&items.length)$('managerSelect').value=items[0].id;renderManagedTournament();}
function openManager(mode,id,kind='all'){if(!session||!data?.admin||matrixMode||managerBusy)return;if(mode==='demo'&&!managerReady())return;if($('tournamentManager').open)return;managerMode=mode;managerTargetId=id||'';const demo=mode==='demo';if(!demo&&!managedTournament()){notify(TMTI18n.t("Tournoi introuvable. Actualise les données."));return;}$('manageTitle').textContent=demo?TMTI18n.t("Gestion des démonstrations"):kind==='rename'?TMTI18n.t("Renommer le tournoi"):TMTI18n.t("Supprimer le tournoi");$('managerSelectLabel').textContent=demo?TMTI18n.t("Démonstration à gérer"):TMTI18n.t("Tournoi à gérer");$('managerOpen').textContent=demo?TMTI18n.t("Ouvrir la démo"):TMTI18n.t("Ouvrir ce tournoi");$('managerNameLabel').textContent=demo?TMTI18n.t("Nouveau nom ou numéro de la démo"):TMTI18n.t("Nouveau nom");$('managerDeleteHelp').textContent=demo?TMTI18n.t("Supprime la démo enregistrée et ses données serveur."):TMTI18n.t("Supprime le tournoi et toutes ses données associées.");$('managerDeleteWarning').textContent=demo?TMTI18n.t("Les données serveur de cette démo seront supprimées. Les liens locaux déjà partagés restent utilisables. Aucun tournoi réel ne sera modifié."):TMTI18n.t("Les équipes, listes, rondes, rencontres, estimations et invitations seront supprimées de la base. Les accès au tournoi seront révoqués. Cette action est irréversible sans sauvegarde.");$('managerConfirmLabel').textContent=TMTI18n.t("Recopie exactement le nom ")+(demo?TMTI18n.t("de la démonstration"):TMTI18n.t("du tournoi"))+TMTI18n.t(" pour confirmer");managerOptions(id);$('managerSelectField').hidden=mode==='real';$('managerOpenActions').hidden=mode==='real';$('managerNameField').hidden=kind==='delete';$('managerRenameActions').hidden=kind==='delete';$('managerDeleteBlock').hidden=kind==='rename';$('managerDelete').hidden=mode==='real'&&kind==='delete';$('tournamentManager').showModal();if(kind==='delete'){$('managerConfirm').hidden=false;$('managerConfirmName').value='';$('managerConfirmName').focus();updateManagerButtons();}if(kind==='rename'&&!$('managerName').disabled)$('managerName').focus();if(!online)managerMessage(TMTI18n.t("Connexion indisponible. Actualise les données avant de modifier ce tournoi."));else if(!managerReady()||linkBusy)managerMessage(TMTI18n.t("Synchronisation en cours. Les actions seront disponibles dès sa fin."));else if(demo&&kind==='rename'&&managedTournament()?.owner_id!==session?.user?.id)managerMessage(TMTI18n.t("Seul le propriétaire du tournoi peut le renommer selon les permissions actuelles."));else if(kind==='delete'&&$('managerDelete').disabled)managerMessage(TMTI18n.t("Enregistre ou synchronise les modifications en cours avant de supprimer."));}
$('managerOpen').onclick=()=>{const t=managedTournament();if(!t||!managerReady())return;$('tournamentManager').close();if(managerMode!=='demo')openTournament(t.id,{scroll:true});};
$('managerClose').onclick=()=>{if(!managerBusy)$('tournamentManager').close();};
$('tournamentManager').addEventListener('cancel',e=>{if(managerBusy)e.preventDefault();});
$('managerSelect').onchange=renderManagedTournament;
$('managerName').oninput=updateManagerButtons;
$('managerConfirmName').oninput=updateManagerButtons;
$('managerDelete').onclick=()=>{if($('managerDelete').disabled)return;$('managerConfirm').hidden=false;$('managerConfirmName').value='';$('managerConfirmName').focus();updateManagerButtons();};
$('managerCancel').onclick=()=>{if(managerBusy)return;if(managerMode==='real')$('tournamentManager').close();else{managerResetConfirmation();updateManagerButtons();}};
async function managerMutation(kind){const t=managedTournament();if(!t){managerMessage(TMTI18n.t("Tournoi introuvable. Actualise les données."));return;}if(!managerReady()){managerMessage(online?TMTI18n.t("Synchronisation en cours. Réessaie dès sa fin."):TMTI18n.t("Connexion indisponible. Actualise les données."));return;}if($(kind==='rename'?'managerRename':'managerExecute').disabled)return;if(t.name!==managerExpectedName){managerMessage(TMTI18n.t("Le nom du tournoi a changé. Ferme cette fenêtre et recommence."));return;}const id=t.id,name=$('managerName').value.trim();if(kind==='rename'&&managerMode==='demo'&&demoNameTaken(name,id)){managerMessage(TMTI18n.t("Ce nom de démonstration existe déjà. Choisis un autre numéro ou nom."));return;}if(kind==='delete'&&(Object.keys(read(queueKey(),queue)).length||roundDrafts.size)){managerMessage(TMTI18n.t("Enregistre ou synchronise les modifications en cours avant de supprimer."));return;}managerBusy=true;updateManagerButtons();managerMessage('');try{if(managerMode==='real'){const result=await rpc('t9a_manage_tournament',{p_tournament:id,p_action:kind,p_expected_name:managerExpectedName,p_new_name:kind==='rename'?name:null});if(result!==id)throw Error(TMTI18n.t("Modification non confirmée par le serveur. Actualise avant de réessayer."));}else{const result=await api(query('t9a_tournaments',{id:eq(id),demo_number:eq(t.demo_number)}),kind==='rename'?'PATCH':'DELETE',kind==='rename'?{name}:undefined,'return=representation');if(!Array.isArray(result)||result.length!==1||result[0].id!==id)throw Error(TMTI18n.t("Modification non confirmée par le serveur. Actualise avant de réessayer."));}if(kind==='delete'){demoLinks.delete(id);if(demoResultId===id){demoResultId=null;$('demoResult').hidden=true;$('demoLink').value='';}const tids=new Set(data.teams.filter(x=>x.tournament_id===id).map(x=>x.id)),mids=new Set(data.matches.filter(x=>x.tournament_id===id).map(x=>x.id));data.tournaments=data.tournaments.filter(x=>x.id!==id);for(const tid of tids){captainLinks.delete(tid);linkStatuses.delete(tid);}if(linkTournament===id){linkTournament='';linkTeam='';linkStatusEpoch++;linkStatusBusy=false;}data.teams=data.teams.filter(x=>!tids.has(x.id));data.members=data.members.filter(x=>!tids.has(x.team_id));data.players=data.players.filter(x=>!tids.has(x.team_id));data.rounds=data.rounds.filter(x=>x.tournament_id!==id);data.matches=data.matches.filter(x=>!mids.has(x.id));data.estimates=data.estimates.filter(x=>!mids.has(x.matchup_id));if(context.t===id)context={t:'',team:'',r:'1',away:''};$('inviteResult').hidden=true;$('inviteLink').value='';}else{data.tournaments=data.tournaments.map(x=>x.id===id?{...x,name}:x);if(managerMode==='demo'&&demoResultId===id)$('demoResultLabel').textContent=name+TMTI18n.t(" · lien d’équipe de démonstration");}write(cacheKey(),data);saveContext();await reload();show();if(managerMode==='real'||!data?.admin||!managerItems().length){$('tournamentManager').close();}else managerOptions(kind==='rename'?id:context.t);notify(kind==='rename'?TMTI18n.t("Nom enregistré."):(managerMode==='demo'?TMTI18n.t("Démonstration supprimée de la base. Les liens locaux existants restent utilisables."):TMTI18n.t("Tournoi supprimé de la base.")));if($('tournamentManager').open)managerMessage(kind==='rename'?TMTI18n.t("Nom enregistré."):(managerMode==='demo'?TMTI18n.t("Démonstration supprimée."):TMTI18n.t("Tournoi supprimé.")));}catch(e){managerMessage(e.code==='PGRST202'?TMTI18n.t("La migration SQL de gestion des tournois v0.11.6 est nécessaire."):(e.message||String(e)));}finally{managerBusy=false;updateManagerButtons();}}
$('managerRename').onclick=()=>void managerMutation('rename');
$('managerExecute').onclick=()=>void managerMutation('delete');
$('adminBackupMfa').onclick=()=>action(()=>configureBackupMfa());
$('adminRevokeBackupMfa').onclick=()=>action(()=>configureBackupMfa(true));
$('chooseFiles').onclick=()=>$('txt').click();
let importing=false,loggingIn=false,nrImportPage=1,nrImportMore=false,nrImportBusy=false,nrSelected=null;
function checkTeamSize(players,size){if(![3,4,5,6,8].includes(size))throw Error(TMTI18n.t("Choisis un format de 3, 4, 5, 6 ou 8 joueurs."));const counts=new Map();for(const p of players)counts.set(p.team,(counts.get(p.team)||0)+1);if(!counts.size)throw Error(TMTI18n.t("Aucune équipe trouvée dans les fichiers TXT."));const wrong=[...counts].filter(([,n])=>n!==size);if(wrong.length)throw Error(TMTI18n.t("Format attendu : ")+size+TMTI18n.t(" joueurs par équipe. Vérifie les équipes suivantes :\n")+wrong.map(([name,n])=>name+' : '+n+TMTI18n.t(" joueur(s)")).join('\n'));}
function updateFormButtons(){updateManagerButtons();nrImportControls();$('createDemo').disabled=true;$('demoName').disabled=true;const n=Number($('nround').value);$('import').disabled=importing||!online||!data?.admin||!$('tname').value.trim()||!Number.isInteger(n)||n<1||n>100||![3,4,5,6,8].includes(Number($('teamSize').value))||!$('txt').files.length;$('loginSubmit').disabled=loggingIn;$('loginSubmit').setAttribute('aria-busy',String(loggingIn));$('inviteTeam').disabled=!!localDemo||!online||!$('captainPlayer').value;if(localDemo)$('revokeTeam').disabled=true;if(adminPreviewRequested&&data&&who()?.role==='captain'){$('inviteTeam').disabled=false;$('revokeTeam').disabled=!previewSharedLink();}adminButtonStates();}
for(const id of ['tname','nround','teamSize','email','password','captainPlayer'])for(const event of ['input','change'])$(id).addEventListener(event,updateFormButtons);

function showFiles(){const f=[...$('txt').files],label=f.length===0?TMTI18n.t("Aucun fichier sélectionné"):f.length===1?f[0].name:f.length+TMTI18n.t(" fichiers sélectionnés");$('fileNames').textContent=label;$('fileNames').title=f.map(x=>x.name).join(' · ');updateFormButtons();}
$('txt').addEventListener('change',showFiles);showFiles();
async function saveImportedTournament(name,n,size,ps,warnings){
 if(!name||!Number.isInteger(n)||n<1||n>100)throw Error(TMTI18n.t('Renseigne le nom du tournoi et le nombre de rondes.'));
 const unique=new Set();for(const p of ps){const k=p.team.toLowerCase()+'\0'+p.name.toLowerCase();if(unique.has(k))throw Error(TMTI18n.t("Doublon : ")+p.name);unique.add(k)}checkTeamSize(ps,size);const names=[...new Set(ps.map(p=>p.team))];if(warnings.length&&!confirm(warnings.join('\n')+TMTI18n.t("\nContinuer ?")))return;if(!confirm(TMTI18n.t("Importer ")+name+' : '+names.length+TMTI18n.t(" équipes de ")+size+TMTI18n.t(" joueurs (")+ps.length+TMTI18n.t(" joueurs au total), ")+n+TMTI18n.t(" rondes ?")))return;const id=uid(),map=new Map(names.map(x=>[x,uid()]));try{await api('t9a_tournaments','POST',{id,name,round_count:n,owner_id:session.user.id},'return=representation');await api('t9a_teams','POST',names.map(x=>({id:map.get(x),name:x,tournament_id:id,pairing_enabled:true})),'return=minimal');const rows=ps.map((p,i)=>{const nick=p.name.match(/^(.*?)\s*\(([^()]*)\)\s*$/);return {team_id:map.get(p.team),name:nick?.[1].trim()||p.name,nickname:nick?.[2].trim()||null,faction:p.army,army_list:p.list,army_points:p.points,display_order:i}});for(let i=0;i<rows.length;i+=40)await api('t9a_players','POST',rows.slice(i,i+40),'return=minimal');await api('t9a_rounds','POST',Array.from({length:n},(_,i)=>({tournament_id:id,round_number:i+1})),'return=minimal');context={t:id,r:'1'};adminTab='tournaments';linkTournament=id;linkTeam='';$('importTournamentPanel').open=false;await reload();void refreshAdminLinkStatuses(true);notify(TMTI18n.t("Import terminé : ")+names.length+TMTI18n.t(" équipes, ")+ps.length+TMTI18n.t(" joueurs."))}catch(e){try{await api(query('t9a_tournaments',{id:eq(id)}),'DELETE',undefined,'return=minimal')}catch{throw Error(TMTI18n.t("Import interrompu : ")+e.message+TMTI18n.t(" ; nettoyage non confirmé. Vérifie le tournoi dans Supabase avant de réessayer."))}throw Error(TMTI18n.t("Import interrompu ; suppression du tournoi partiel demandée : ")+e.message)}
}
$('import').onclick=()=>action(async()=>{
 if(importing||$('import').disabled)return;
 importing=true;updateFormButtons();
 try{
  const players=[],warnings=[];
  for(const file of $('txt').files){
   const parsed=parse(await file.text(),file.name,'');
   players.push(...parsed.players);warnings.push(...parsed.warnings);
  }
  await saveImportedTournament($('tname').value.trim(),+$('nround').value,+$('teamSize').value,players,warnings);
 }finally{importing=false;updateFormButtons();}
});
const nrNotice=message=>{$('nrImportNotice').textContent=TMTI18n.t(message);};
function nrPeriod(){
 return {year:$('nrImportYear').value?Number($('nrImportYear').value):null,
  month:$('nrImportMonth').value?Number($('nrImportMonth').value):null};
}
function nrLocalDay(){
 const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
document.addEventListener('click',event=>{
 if(event.target instanceof Element&&event.target.closest('#importTournamentPanel > summary')){
  nrRefreshTarget=null;
  nrClearSelection();
  nrImportControls();
 }
});
$('nrRefreshCancel').onclick=()=>{
 nrRefreshTarget=null;
 nrClearSelection();
 nrNotice('');
 nrImportControls();
};
function beginNrRefresh(tournament){
 if(importing||nrImportBusy)return;
 nrRefreshTarget=tournament;
 nrClearSelection();
 $('nrImportResults').replaceChildren();
 $('nrImportNavigation').hidden=true;
 const panel=$('importTournamentPanel');
 panel.open=true;
 nrNotice(tournament.nr_source_id?'Vérification des listes New Recruit…':'Sélectionne le tournoi New Recruit correspondant.');
 nrImportControls();
 panel.scrollIntoView({block:'start'});
 if(tournament.nr_source_id)void submitNrImport(tournament.nr_source_id);
}
function tournamentNrAssociation(tournament){
 const form=el('form',null,'tournament-nr-association');
 const label=el('label',TMTI18n.t('Associer un tournoi New Recruit'));
 const input=el('input');input.type='search';input.maxLength=100;
 input.placeholder=TMTI18n.t('Rechercher par nom');
 input.id='nr-association-'+tournament.id;label.htmlFor=input.id;
 const save=el('button',TMTI18n.t('Enregistrer'));save.type='submit';save.disabled=true;
 const results=el('div',null,'tournament-nr-results');results.hidden=true;
 const status=el('p');status.setAttribute('role','status');
 let timer,request=0,selected=null;
 const search=async(query,version)=>{
  if(!form.isConnected)return;
  status.textContent=TMTI18n.t('Recherche en cours…');
  try{
   const statedYear=query.match(/\b(20\d{2})\b/);
   const current=Number(nrLocalDay().slice(0,4));
   const years=statedYear?[Number(statedYear[1])]:[current,current+1];
   const name=statedYear?query.replace(statedYear[0],'').trim():query;
   const pages=await Promise.all(years.map(year=>nrImportRequest({action:'list',year,today:nrLocalDay(),status:'all',name,page:1})));
   if(version!==request||!form.isConnected)return;
   const events=[...new Map(pages.flatMap(page=>page.tournaments).map(event=>[event.id,event])).values()];
   status.textContent=events.length?'':TMTI18n.t(pages.some(page=>page.partial)?'Aucun résultat dans la recherche partielle. Précise le nom et l’année.':'Aucun tournoi trouvé. Vérifie le nom ou ajoute l’année.');
   for(const event of events){
    const date=event.start?new Intl.DateTimeFormat(TMTI18n.locale||'fr',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(event.start+'T12:00:00Z')):'';
    const row=el('button',[event.name,date].filter(Boolean).join(' · '));row.type='button';
    row.onclick=()=>{selected=event;input.value=event.name;results.hidden=true;save.disabled=false;save.focus();};
    results.append(row);
   }
   results.hidden=!events.length;
  }catch(error){if(version===request&&form.isConnected)status.textContent=error.message;}
 };
 input.oninput=()=>{
  const version=++request,query=input.value.trim();
  clearTimeout(timer);selected=null;save.disabled=true;results.replaceChildren();results.hidden=true;status.textContent='';
  if(query.length>=2)timer=setTimeout(()=>void search(query,version),450);
 };
 form.onsubmit=event=>{
  event.preventDefault();
  if(!selected||save.disabled||!online||!data?.admin)return;
  void action(async()=>{
   save.disabled=true;input.disabled=true;
   try{
    await rpc('t9a_refresh_nr_lists',{p_tournament:tournament.id,p_source:String(selected.id),p_changes:[]});
    await reload();
    notify(TMTI18n.t('Tournoi New Recruit associé.'));
   }catch(error){status.textContent=error.message;}
   finally{input.disabled=false;save.disabled=!selected;}
  });
 };
 form.append(label,input,save,results,status);
 return form;
}
function planNrListChanges(tournament,players,warnings){
 const issues=[...warnings];
 const teams=new Map(data.teams.filter(team=>team.tournament_id===tournament.id).map(team=>[team.id,team.name]));
 const current=data.players.filter(player=>teams.has(player.team_id));
 const identity=(team,name,nickname)=>JSON.stringify([team.trim(),name.trim(),nickname||null]);
 const incoming=new Map(),duplicates=new Set();
 for(const player of players){
  const nick=player.name.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  const key=identity(player.team,nick?.[1].trim()||player.name,nick?.[2].trim());
  if(duplicates.has(key))continue;
  if(incoming.has(key)){incoming.delete(key);duplicates.add(key);issues.push('Profil New Recruit en double : '+player.name);continue;}
  incoming.set(key,player);
 }
 const changes=[],skipped=[],seen=new Set(),duplicateLocal=new Set();
 for(const player of current){
  const key=identity(teams.get(player.team_id),player.name,player.nickname);
  if(seen.has(key))duplicateLocal.add(key);
  seen.add(key);
 }
 for(const player of current){
  const team=teams.get(player.team_id);
  const key=identity(team,player.name,player.nickname);
  const source=incoming.get(key);
  incoming.delete(key);
  if(!source||source.army!==player.faction||duplicateLocal.has(key)){skipped.push(player.nickname||player.name);continue;}
  if(source.list===player.army_list&&source.points===player.army_points)continue;
  changes.push({id:player.id,team,name:player.name,nickname:player.nickname,faction:player.faction,
   previous_list:player.army_list,previous_points:player.army_points,army_list:source.list,army_points:source.points});
 }
 if(skipped.length)issues.push('Profils TMT conservés sans changement : '+skipped.slice(0,8).join(', ')+(skipped.length>8?'…':'.'));
 if(incoming.size)issues.push('Profils New Recruit sans correspondance : '+[...incoming.values()].slice(0,8).map(player=>player.name).join(', ')+(incoming.size>8?'…':'.'));
 if(!current.length)issues.push('Aucun profil TMT à vérifier.');
 return {changes,issues};
}
async function refreshNrLists(tournament,id,result,players,warnings){
 const {changes,issues}=planNrListChanges(tournament,players,warnings);
 const summary=tournament.name+' ← '+result.name+'\n'+changes.length+' liste(s) à actualiser.';
 if((changes.length||!tournament.nr_source_id)&&!confirm([summary,...issues.slice(0,5),'Appliquer ?'].join('\n')))return;
 const count=changes.length||!tournament.nr_source_id
  ?await rpc('t9a_refresh_nr_lists',{p_tournament:tournament.id,p_source:String(id),p_changes:changes})
  :0;
 await reload();
 if(nrRefreshTarget?.id===tournament.id)nrRefreshTarget=data.tournaments.find(t=>t.id===tournament.id)||tournament;
 if(count)notify(count+' liste(s) actualisée(s).'+(issues.length?' Vérification partielle.':''));
 nrNotice(count?count+' liste(s) actualisée(s).':issues.length?'Aucune mise à jour confirmée.':'Les listes sont déjà à jour.');
}
function nrImportControls(){
 const enabled=!!data?.admin&&online&&!nrImportBusy&&!importing;
 const roundsInput=$('nrImportRounds');
 roundsInput.closest('label').hidden=!!nrRefreshTarget;
 $('nrImportConfirm').textContent=TMTI18n.t(nrRefreshTarget?'Vérifier les listes New Recruit':'Importer depuis New Recruit');
 $('nrRefreshContext').hidden=!nrRefreshTarget;
 $('nrRefreshTitle').textContent=nrRefreshTarget?nrRefreshTarget.name:'';
 $('nrImportSearch').disabled=!enabled||!$('nrImportYear').validity.valid;
 $('nrImportPrevious').disabled=!enabled||nrImportPage<=1;
 $('nrImportNext').disabled=!enabled||!nrImportMore;
 const rounds=Number($('nrImportRounds').value);
 $('nrImportConfirm').disabled=!enabled||!nrSelected||(!nrRefreshTarget&&(!Number.isInteger(rounds)||rounds<1||rounds>100));
}
function nrClearSelection(){
 nrSelected=null;$('nrImportSelection').hidden=true;$('nrImportSelectedName').textContent='';
}
function renderNrResults(events){
 const host=$('nrImportResults');host.replaceChildren();host.scrollTop=0;
 let month='',group;
 const locale=TMTI18n.locale||'fr';
 for(const event of events){
  const date=new Date(event.start+'T12:00:00Z'),key=event.start.slice(0,7);
  const title=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(date);
  if(month!==key){
   month=key;group=el('section',null,'nr-search-group');group.append(el('h4',title));host.append(group);
  }
  const row=el('label',null,'nr-search-result'),radio=el('input');radio.type='radio';radio.name='nrTournamentResult';radio.value=event.id;
  const body=el('span',null,'nr-result-details');
  const fullDate=new Intl.DateTimeFormat(locale,{dateStyle:'full',timeZone:'UTC'}).format(date);
  body.append(el('strong',event.name),el('small',fullDate));
  radio.addEventListener('change',()=>{
   nrSelected=event;$('nrImportSelectedName').textContent=event.name;$('nrImportSelection').hidden=false;nrImportControls();
  });
  row.append(radio,body);group.append(row);
 }
}
async function nrImportRequest(body){
 const response=await fetch(BASE+'/functions/v1/nr-tournament-import',{
  method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},
  body:JSON.stringify(body),signal:AbortSignal.timeout(22000)
 });
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data){
  const messages={
   nr_not_configured:'L’accès à l’API New Recruit reste à configurer côté serveur.',
   nr_auth_rejected:'New Recruit refuse les identifiants API. Vérifie ton identifiant et ton accès API auprès de New Recruit.',
   nr_systems_missing:'Aucune version du Neuvième Âge n’a été trouvée dans le catalogue New Recruit.',
   nr_upstream_input:'New Recruit a refusé la requête. Vérifie la période sélectionnée.',
   nr_upstream_timeout:'New Recruit met trop de temps à répondre. Réessaie avec une période plus courte.',
   admin_required:'Reconnecte-toi à TMT en tant qu’administrateur.'
  };
  throw Error(messages[data?.code]||'Impossible de récupérer les données New Recruit.');
 }
 return data;
}
async function searchNrTournaments(page){
 if(nrImportBusy||importing||!data?.admin)return;
 nrImportBusy=true;nrClearSelection();$('nrImportResults').replaceChildren();$('nrImportNavigation').hidden=true;
 nrImportControls();nrNotice('Recherche en cours…');
 try{
  const status=document.querySelector('[name="nrImportStatus"]:checked').value;
  const result=await nrImportRequest({action:'list',...nrPeriod(),page,status,today:nrLocalDay(),
   name:$('nrImportName').value.trim(),oldest:$('nrImportOrder').value==='oldest'});
  renderNrResults(result.tournaments);
  nrImportPage=page;nrImportMore=page*50<result.total;
  $('nrImportNavigation').hidden=page===1&&!nrImportMore;
  $('nrImportPageLabel').textContent=TMTI18n.t('Page')+' '+page;
  nrNotice(result.partial?'Recherche partielle. Réduis la période pour voir tous les résultats.':result.tournaments.length?'':'Aucun tournoi New Recruit ne correspond aux filtres.');
 }catch(error){nrImportPage=1;nrImportMore=false;nrNotice(error.message);}
 finally{nrImportBusy=false;nrImportControls();}
}
function parseNrTournament(result,{partial=false}={}){
 const players=[],warnings=[];
 for(const team of result.teams){
  if(!team.name.trim()||!team.players.length){
   const message=(team.name?team.name+' · ':'')+'Équipe New Recruit vide ou sans nom.';
   if(!partial)throw Error(message);
   warnings.push(message);continue;
  }
  for(const player of team.players){
   try{
    if(!player.name.trim()||player.lists.length!==1)throw Error(player.name+' · '+TMTI18n.t('Une liste complète et unique est nécessaire.'));
    const parsed=parse(player.lists[0],player.name,team.name,player.name);
    if(parsed.players.length!==1)throw Error(player.name+' · '+TMTI18n.t('Plusieurs listes reconnues.'));
    if(!partial||!parsed.warnings.length)players.push({...parsed.players[0],team:team.name,name:player.name});
    warnings.push(...parsed.warnings);
   }catch(error){
    if(!partial)throw error;
    warnings.push(error.message);
   }
  }
 }
 return {players,warnings,size:result.teams[0]?.players.length??0};
}
$('nrImportForm').onsubmit=event=>{event.preventDefault();void searchNrTournaments(1);};
$('nrImportPrevious').onclick=()=>searchNrTournaments(nrImportPage-1);
$('nrImportNext').onclick=()=>searchNrTournaments(nrImportPage+1);
$('nrImportForm').addEventListener('change',event=>{
 if(event.target.id==='nrImportRounds'){nrImportControls();return;}
 if(event.target.name==='nrTournamentResult')return;
 nrClearSelection();$('nrImportResults').replaceChildren();$('nrImportNavigation').hidden=true;
 nrImportPage=1;nrImportMore=false;nrNotice('');
 nrImportControls();
});
$('nrImportConfirm').onclick=()=>{
 if(!$('nrImportConfirm').disabled&&nrSelected)void submitNrImport(nrSelected.id);
};
async function submitNrImport(id){
 const target=nrRefreshTarget,n=Number($('nrImportRounds').value);
 importing=true;updateFormButtons();
 try{
  const result=await nrImportRequest({action:'detail',id});
  const {players,warnings,size}=parseNrTournament(result,{partial:!!target});
  if(target)await refreshNrLists(target,id,result,players,warnings);
  else await saveImportedTournament(result.name.trim(),n,size,players,warnings);
 }catch(error){nrNotice(error.message);}
 finally{importing=false;updateFormButtons();}
}
nrImportControls();

window.addEventListener('storage',e=>{
 if(offlineDemoSize&&e.key===demoClaimsKey()){if(data)show();return;}
 if(localDemo){if(e.key===localDemoPrefix()+cacheKey()&&e.newValue){try{data=JSON.parse(e.newValue);show();}catch{}}return;}if(dynamicDemo){if(demoPersistent&&e.key===demoNamespace()+'demo-denied'&&e.newValue!==null){data=null;demoUnavailable=true;show();$('login').hidden=true;$('app').hidden=true;$('demoUnavailableText').textContent=TMTI18n.t('Accès refusé.');$('demoUnavailableExit').textContent=TMTI18n.t('Quitter la démo');$('demoUnavailableExit').onclick=()=>location.replace(location.pathname+location.search);$('demoUnavailable').hidden=false;}return;}if(e.key===sessionKey){const s=read(sessionKey,null);if(!s||s.user.id!==session?.user?.id){location.reload();return}session=s}if(session&&e.key)off02Schedule(e.key);if(session&&(e.key===cacheKey()||e.key===queueKey())){data=read(cacheKey(),data);refreshQueue();if(matrixMode||inWorkspace()||window.PairingUI?.isOpen()||e.key===queueKey())show();if(!matrixMode&&e.key===queueKey()){renderConflict();void flush();}}});
window.addEventListener('hashchange',()=>{const next=new URLSearchParams(location.hash.slice(1));if(retiredLocalDemo||dynamicDemo||next.has('sandbox')||next.has('offline-demo')||next.has('admin-preview')||localDemo||inviteToken||teamToken||next.get('local')==='1'||next.has('invite')||next.has('join'))location.reload();});
window.addEventListener('beforeunload',e=>{if(roundDrafts.size){e.preventDefault();e.returnValue='';}});
window.addEventListener('online',()=>{if(dynamicDemo&&demoUnavailable&&demoStartupRetryable&&session)void startDynamicDemo();else void reload({quiet:true});});window.addEventListener('offline',()=>{if(localDemo){refreshOff01();return;}online=false;status();renderConflict();window.PairingUI?.syncStatus()});
if('serviceWorker' in navigator&&prodHost())navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(e=>notify(TMTI18n.t("Cache hors ligne indisponible : ")+e.message));
function showRetiredDemo(){demoUnavailable=true;show();for(const id of ['login','app','join','demoBanner','refresh','logout','chooseProfile'])$(id).hidden=true;$('demoUnavailableText').textContent=['Ce lien de démonstration a été remplacé. Reviens à l’accueil pour choisir ETC ou Inter-Régions. Les anciennes données locales sont conservées.','This demo link has been replaced. Return home to choose ETC or Inter-Régions. Existing local data is preserved.','Dieser Demo-Link wurde ersetzt. Kehre zur Startseite zurück und wähle ETC oder Inter-Régions. Alte lokale Daten bleiben erhalten.','Questo link demo è stato sostituito. Torna alla home e scegli ETC o Inter-Régions. I vecchi dati locali sono conservati.','Este enlace de demostración ha sido sustituido. Vuelve al inicio y elige ETC o Inter-Régions. Se conservan los datos locales anteriores.','Ten link demonstracyjny został zastąpiony. Wróć na stronę główną i wybierz ETC lub Inter-Régions. Dotychczasowe dane lokalne są zachowane.'][Math.max(0,['fr','en','de','it','es','pl'].indexOf(TMTI18n.lang))];$('demoUnavailableExit').textContent=TMTI18n.t('Quitter la démo');$('demoUnavailableExit').onclick=()=>location.replace(location.pathname+location.search);$('demoUnavailableRetry').hidden=true;$('demoUnavailable').hidden=false;}
// MIG: explicit-token snapshot, no mutable global session during authorization.
async function migrationSnapshot(accessToken){
 const get=async(table,order)=>{const rows=[];for(let i=0;i<100;i++){const page=await request('/rest/v1/'+query(table,{select:'*',order,limit:500,offset:500*i}),{token:accessToken});if(!Array.isArray(page))throw Error('Invalid migration snapshot');rows.push(...page);if(page.length<500)return rows;}throw Error('Migration snapshot limit');};
 const admin=await request('/rest/v1/rpc/t9a_is_admin',{method:'POST',body:{},token:accessToken});if(typeof admin!=='boolean')throw Error('Invalid admin flag');
 const [tournaments,teams,members,players,rounds,matches,estimates,captains]=await Promise.all([get('t9a_tournaments','created_at.desc,id'),get('t9a_teams','name,id'),get('t9a_members','id'),get('t9a_players','id'),get('t9a_rounds','tournament_id,round_number'),get('t9a_matchups','id'),get('t9a_estimates','matchup_id,player_id,opponent_player_id'),get('rpc/t9a_list_captains','team_id,player_id')]);
 const teamScenarios=admin?[]:await get('t9a_team_round_scenarios','team_id,round_number');
 return {admin,tournaments,teams,members,players,rounds,matches,estimates,captains,teamScenarios,teamScenariosAvailable:!admin};
}
function migrationScreen(message,retry=true){for(const id of ['login','app','join','chooseProfile','refresh','logout','demoBanner'])$(id).hidden=true;$('demoUnavailableText').textContent=message;$('demoUnavailableExit').textContent=retry?TMTI18n.t('Réessayer'):TMTI18n.t('Actualiser');$('demoUnavailableExit').hidden=false;$('demoUnavailableExit').onclick=()=>location.reload();$('demoUnavailable').hidden=false;}
function closeAdminPreview(){
 let sameTab=false;
 if(adminPreviewId)try{sameTab=JSON.parse(sessionStorage.getItem(adminPreviewSeedKey(adminPreviewId))||'null')?.sameTab===true;}catch{}

 if(adminPreviewId)try{const root=adminPreviewRoot(adminPreviewId);for(const k of Object.keys(sessionStorage))if(k.startsWith(root))sessionStorage.removeItem(k);}catch{}
 // Only this preview tab is closed; the administrator's session is untouched.
 if(!sameTab)window.close();
 if(sameTab||!window.closed){const u=new URL(location.href);u.hash='';u.searchParams.set('admin','1');location.replace(u.href);}
}
function startAdminPreview(){
 try{
  if(!adminPreviewId||!prodHost())throw Error('Invalid preview route');
  const seed=JSON.parse(sessionStorage.getItem(adminPreviewSeedKey(adminPreviewId))||'null');
  const member=seed?.data?.members?.[0];
  if(seed?.schema!==1||seed.data.admin!==false||member?.user_id!==adminPreviewAccount(adminPreviewId)||!['captain','player'].includes(member.role)||!seed.data.players.some(p=>p.id===member.player_id&&p.team_id===member.team_id)||seed.context.team!==member.team_id)throw Error('Invalid preview seed');
  if(!read(cacheKey(),null)){write(cacheKey(),seed.data);write(contextKey(),seed.context);}
  loadLocal();if(data?.admin!==false||data.members?.[0]?.user_id!==session.user.id||data.members[0].player_id!==member.player_id||data.members[0].role!==member.role)throw Error('Invalid preview state');
  context={...seed.context,...context,t:seed.context.t,team:seed.context.team};recoveryStarting=false;show();
 }catch(e){recoveryStarting=false;demoUnavailable=true;data=null;migrationScreen(TMTI18n.t('Aperçu indisponible : relance le test depuis l’administration.'));$('demoUnavailableExit').textContent=TMTI18n.t('Fermer le test');$('demoUnavailableExit').onclick=closeAdminPreview;}
}
async function startMigratedApplication(){
 if(publicLanding){recoveryStarting=false;show();return;}
 if(adminPreviewRequested){startAdminPreview();return;}
 if(localDemo&&prodHost()){try{const seed=TMTOfflineDemo.build(localDemoSize);
 const liveRequest=!playerDemo&&params.has('live-room');
 if(!liveRequest){
  seed.data.members[0].player_id=null;
  if(playerDemo){
   seed.data.members[0].role='player';
   const captain=seed.data.players.find(p=>p.team_id===seed.context.team&&p.display_order===Number(params.get('demo-captain')));
   if(captain)seed.data.captains=[{team_id:seed.context.team,player_id:captain.id}];
  }
 }
 if(!read(cacheKey(),null)){write(cacheKey(),seed.data);write(contextKey(),seed.context);}
 loadLocal();
 if(!data||data.admin!==false||data.members?.[0]?.user_id!==session.user.id)throw Error('Invalid offline demo');
 const seededPlayers=new Map(seed.data.players.map(player=>[player.id,player]));
 let armyListsUpdated=false;
 for(const player of data.players){
  const seeded=seededPlayers.get(player.id);
  if(seeded?.faction===player.faction&&(player.army_list!==seeded.army_list||player.army_points!==seeded.army_points)){
   player.army_list=seeded.army_list;
   player.army_points=seeded.army_points;
   armyListsUpdated=true;
  }
 }
 if(armyListsUpdated)write(cacheKey(),data);
 if(!liveRequest&&!read('demo-onboarding-v1',false)){
  data.members[0].player_id=null;
  write(cacheKey(),data);
  write('demo-onboarding-v1',true);
 }
 if(liveRequest&&!playerDemo&&!data.members[0].player_id){
  data.members[0].player_id=seed.data.members[0].player_id;
  write(cacheKey(),data);
 }
 context={...seed.context,...context};recoveryStarting=false;show();
 if(liveRequest&&[6,8].includes(offlineDemoSize)){if(params.get('real-guest')==='1')document.body.classList.add('tmt-real-live-guest');selectWorkspaceTab('pairing');}}catch(e){recoveryStarting=false;demoUnavailable=true;migrationScreen(TMTI18n.t('Stockage local indisponible : estimation non enregistrée.'));}return;}
 if(retiredLocalDemo){recoveryStarting=false;showRetiredDemo();return;}
 if(!prodHost()){recoveryStarting=false;demoUnavailable=true;migrationScreen(TMTI18n.t('Adresse TMT non autorisée. Ouvre le site officiel.'));return;}
 // Do not expose login or auto-create an anonymous profile while legacy recovery is pending.
 migrationScreen(TMTI18n.t('Vérification de la session existante…'));$('demoUnavailableExit').hidden=true;
 recoveryStarting=true;
 try{
  const result=await TMTMigration.run({base:BASE,prefix,storage:localStorage,tabStorage:sessionStorage,demoToken:dynamicDemo,hostOK:prodHost(),online:navigator.onLine,locks:navigator.locks,request,loadSnapshot:migrationSnapshot,recovery:TMTRecovery});
  if(dynamicDemo){if(result.state==='foreign-or-unverifiable')throw Error('Legacy demo identity ambiguous');await prepareHostedStorage();}
  else session=adminLoginRequested?null:read(sessionKey,null);
  if(session&&!localDemo&&!dynamicDemo&&!session.user?.is_anonymous&&!TMTAdminMfa.isAal2(session.access_token,session.user.id,false)){
   const requireCode=await request('/rest/v1/rpc/t9a_admin_mfa_required',{method:'POST',body:{},token:await token()});
   if(requireCode){session=null;data=null;localStorage.removeItem(sessionKey);}
  }
  $('demoUnavailable').hidden=true;$('demoUnavailableExit').hidden=false;recoveryStarting=false;
  if(dynamicDemo)await startDynamicDemo();else if(teamToken){show();await openTeamLink();}else if(session){await initRecovery();loadLocal();if(adminRoute)data=null;else show();if(!inviteToken)await reload();}else show();
  if(result.state==='orphaned'||result.state==='migrated'&&result.skipped)notify(TMTI18n.t('Certaines données anciennes restent conservées sans import automatique.'));
 }catch(e){if(dynamicDemo&&explicitAccessDenial(e))rememberDemoDenial();demoUnavailable=true;data=null;session=null;migrationScreen(TMTI18n.t('Migration suspendue : reconnecte ce navigateur et réessaie. Les données anciennes sont conservées. Ne vide pas le stockage.'));console.warn('TMT legacy migration blocked',e?.name||'Error');}finally{recoveryStarting=false;}
}
// Read-only current-account preflight. No token, player name, estimate or link is returned.
window.TMTRollbackAudit=async()=>{
 const account=session?.user?.id,scope=recoveryScope;
 if(!account||!scope||!recoveryStore||!ctxStore||!navigator.locks)return {blockers:['RECOVERY_NOT_INITIALIZED'],bridgeRequired:[],eligibleForLocalBridge:false,directRollbackAuthorized:false};
 try{return await navigator.locks.request(queueKey()+':write',async()=>navigator.locks.request(prefix+'context-ops:'+account+':'+scope,async()=>navigator.locks.request(prefix+'refresh',async()=>{
  if(!recoveryCurrent(account)||scope!==recoveryScope)throw Error('Account changed');
  const dst=dynamicDemo?demoStorage():localStorage,ns=dynamicDemo?demoNamespace():'',src=dynamicDemo?sessionStorage:localStorage,oldRoot=(dynamicDemo?'tmt-demo:'+dynamicDemo+':':'')+'t9a-cloud-04:';
  const oldRaw=src.getItem(oldRoot+'session'),oldSession=JSON.parse(oldRaw),oldQueueRaw=src.getItem(oldRoot+'queue:'+account),legacyQueue=JSON.parse(oldQueueRaw)??{},receipt=JSON.parse(dst.getItem(ns+prefix+'migration-v146'));
  const currentSession=read(sessionKey,null),journal=await recoveryStore.read(),operations=await ctxStore.read(),q=recoveryRaw()??{};
  const keys=(st,root)=>Array.from({length:st.length},(_,i)=>st.key(i)).filter(k=>k?.startsWith(root+'pairing09:'+account+':')).map(k=>k.slice(root.length));
  const pairKeys=new Set([...keys(src,oldRoot),...keys(dst,ns+prefix)]);
  const changedPairings=[...pairKeys].some(k=>src.getItem(oldRoot+k)!==dst.getItem(ns+prefix+k));
  const changedContext=['context:','tournament-contexts:'].some(k=>src.getItem(oldRoot+k+account)!==dst.getItem(ns+prefix+k+account));
  let serverVerified=false;if(navigator.onLine&&currentSession?.expires_at>Date.now()/1000+60){try{const u=await request('/auth/v1/user',{token:currentSession.access_token});serverVerified=u?.id===account;}catch{}}
  const legacyQueueHash=await TMTMigration.legacyQueueHash(oldQueueRaw);
  if(!recoveryCurrent(account)||scope!==recoveryScope||src.getItem(oldRoot+'session')!==oldRaw||src.getItem(oldRoot+'queue:'+account)!==oldQueueRaw||JSON.stringify(recoveryRaw()??{})!==JSON.stringify(q)||JSON.stringify(read(sessionKey,null))!==JSON.stringify(currentSession))throw Error('Snapshot changed');
  return TMTRollbackCheck.inspect({account,currentSession,oldSession,base:BASE,online:navigator.onLine,busy:busy||flushing||ctxFlushing||recoveryStarting||recoveryBlocked||ctxBlocked||demoUnavailable,drafts:roundDrafts.size,queue:q,journal,operations,receipt,legacyQueue,legacyQueueHash,changedPairings,changedContext,serverVerified});
 })));}catch{return {blockers:['SNAPSHOT_NOT_VERIFIED'],bridgeRequired:[],eligibleForLocalBridge:false,directRollbackAuthorized:false};}
};
// Start after deferred application scripts have loaded.
window.addEventListener('DOMContentLoaded',()=>{
 setReleasePhase('migration',window.TMTAppUpdate?.phaseLabel('migration')||'');
 void startMigratedApplication().finally(()=>{setReleasePhase('');window.TMTAppUpdate?.start(releaseOptions);});
},{once:true});let pollTick=0;
window.TMTLanguageResume=()=>({workspaceTab,adminTab});
window.TMTBeforeLanguageChange=()=>{if(window.TMT014?.busy?.()||busy||flushing||importing||loggingIn||managerBusy||demoBusy||linkBusy||scenarioBusy||supplementSaving||resolvingConflict){notify(TMTI18n.t('Une opération est en cours. Réessaie dans un instant.'));return false;}if(roundDrafts.size||document.querySelector('#txt')?.files?.length||document.querySelector('#tname')?.value||document.querySelector('#demoName')?.value||[...document.querySelectorAll('#loginForm input')].some(e=>e.value)||document.querySelector('dialog[open]'))return confirm(TMTI18n.t('Changer de langue recharge la page. Les formulaires non enregistrés seront perdus. Continuer ?'));return true;};
async function refreshPairingEstimates(){if(busy||flushing||!session||!data||!window.PairingUI?.isOpen())return;const m=match(),user=session.user.id;if(!m)return;busy=true;off01Checking=true;refreshOff01();try{const rows=await all('t9a_estimates',{matchup_id:eq(m.id),order:'player_id,opponent_player_id'});if(session?.user.id!==user||!data)return;data.estimates=[...data.estimates.filter(e=>e.matchup_id!==m.id),...rows];online=true;if(!Object.keys(queue).length&&!conflicts.size)off01Failed=false;write(cacheKey(),data);window.PairingUI.refresh();}catch(e){if(e.status===401||e.status===403){data=null;removeCachedData();notify(TMTI18n.t("Accès refusé ou session expirée."));show();}online=false;if(e.status||Object.keys(queue).length)off01Failed=true;}finally{busy=false;off01Checking=false;status();window.PairingUI?.syncStatus();}}
setInterval(()=>{pollTick=(pollTick+1)%3;if(demoUnavailable||localDemo||!session||teamToken||inviteToken||!navigator.onLine||document.visibilityState!=='visible')return;if(window.PairingUI?.isOpen()){if(pollTick===0)reload({quiet:true});else if(!dynamicDemo)refreshPairingEstimates();}else if(pollTick===0&&(matrixMode||!document.activeElement?.matches('input,select,textarea')))reload({quiet:true});},5000);

async function startDynamicDemo(){
 if(demoStarting)return;demoStarting=true;demoStartupRetryable=false;recoveryStarting=true;
 document.body.classList.add('tmt-header-pending');setReleasePhase('migration',window.TMTAppUpdate?.phaseLabel('migration')||'');
 try{
  $('login').hidden=true;$('demoUnavailableRetry').hidden=true;
  await prepareHostedStorage();const prior=read('demo-authorized',null);let j=null,usedCache=false;
  if(!session){recoveryStarting=false;showRetiredDemo();return;}
  try{
   if(!navigator.onLine)throw Object.assign(Error('offline'),{network:true});
   j=await rpc('tmt_demo_open_v14',{p_token:dynamicDemo});
   if(!demoIdentity(j)||prior&&(!sameDemo(prior,j)||prior.account!==session.user.id))throw Object.assign(Error(recoveryMessage()),{status:403});
   if(!navigator.locks)throw Object.assign(Error(recoveryMessage()),{status:409});
   await navigator.locks.request(prefix+'hosted-migrate:'+demoHash,async()=>persistHostedSession(j));write('demo-authorized',{account:session.user.id,...j});clearDemoDenial();
  }catch(e){
   if(explicitAccessDenial(e))rememberDemoDenial();
   if(demoDenied())throw Object.assign(Error(TMTI18n.t('Accès refusé.')),{status:403});
   if(!transientNetwork(e)||!demoPersistent||!validHostedSnapshot(session,prior,read(cacheKey(),null),false))throw e;
   j=prior;online=false;usedCache=true;
  }
  write('demo-opened',true);
  if(!demoStorage().getItem(demoNamespace()+'recovery-document'))demoStorage().setItem(demoNamespace()+'recovery-document',uid());
  enableHostedDemoCheckpoint();await initRecovery(j);loadLocal();
  context={...context,t:j.tournament_id,team:j.team_id,r:context.r||'1',away:context.away||j.away_id};
  demoUnavailable=false;$('demoUnavailable').hidden=true;
  recoveryStarting=false;show();
  // Authorisation alone is not a prepared offline snapshot: keep a retry screen if no data was downloaded.
  if(!usedCache)await reload({quiet:!!data});
  if(!data)throw Object.assign(Error(offlineText('unavailable')),{status:demoDenied()?403:503});
 }catch(e){
  if(explicitAccessDenial(e))rememberDemoDenial();
  demoUnavailable=true;demoStartupRetryable=transientNetwork(e)&&!demoDenied();
  notify('');for(const id of ['login','app','join','demoBanner','refresh','logout','demoPause'])$(id).hidden=true;
  const known=!!read('demo-opened',false);
  $('demoUnavailableText').textContent=e.demoLinkUnavailable?TMTI18n.t(known?'Ce lien de démonstration a été désactivé.':'Ce lien de démonstration n’est plus disponible.'):demoStartupRetryable?offlineText(session?'unavailable':'initial'):e.message;
  $('demoUnavailableRetry').textContent=offlineText('retry');$('demoUnavailableRetry').hidden=!demoStartupRetryable;$('demoUnavailableRetry').onclick=()=>void startDynamicDemo();
  $('demoUnavailableExit').textContent=TMTI18n.t('Quitter la démo');$('demoUnavailableExit').onclick=()=>location.replace(location.pathname+location.search);$('demoUnavailable').hidden=false;
 }finally{recoveryStarting=false;demoStarting=false;setReleasePhase('');}
}
