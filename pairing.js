/* Pairing board: local captain workflow, separate from synchronized estimates. */
(function(){'use strict';
const dlg=$('pairingDialog'),open=$('openPairing');
const help={"global": {"title": "Défensive", "body": "Évite en priorité les matchups explosifs, même si cela réduit le score d’équipe attendu. À nombre égal de matchups explosifs, recherche le meilleur total de points dans une hypothèse prudente.", "risk": "Pour chaque matchup explosif, TMT retire 5 points au milieu de la fourchette estimée, sans descendre sous 0.", "example": "14–16 explosif : TMT part de 15 et retient 10 points pour comparer les solutions, tout en cherchant à éviter ce matchup."}, "balanced": {"title": "Équilibrée", "body": "Recherche un bon total d’équipe tout en favorisant les grosses victoires. Pour comparer les solutions, TMT accorde un bonus de 4 points aux estimations 17–20 et de 2 points aux estimations 14–16.", "risk": "TMT retire 5 points au milieu de chaque fourchette explosive (minimum 0), puis applique le bonus éventuel. Un matchup risqué peut être retenu si la solution d’ensemble est meilleure.", "example": "14–16 explosif : 15 − 5 + 2 = 12 pour comparer les solutions. L’estimation affichée reste 14–16."}, "high": {"title": "Offensive", "body": "Recherche d’abord le maximum de matchs à potentiel de 17 points ou plus, puis de 14 points ou plus. En cas d’égalité, privilégie le meilleur total de points attendu.", "risk": "Pour repérer les grosses victoires possibles, TMT ajoute 5 points au milieu des fourchettes explosives, sans dépasser 20. Il ne pénalise pas le risque de faire moins bien.", "example": "11–13 explosif : TMT part de 12 et envisage 17 points. Il le classe parmi les grosses victoires possibles, mais l’estimation affichée reste 11–13."}};let anchor=null;const popup=document.getElementById('a14-strategy-popup');function placeInfo(){
 if(!anchor)return;
 if(!anchor.isConnected){closeInfo();return;}
 const card=anchor.closest('.a14-strategy-wrap')?.querySelector('label');
 if(!card){closeInfo();return;}
 const r=card.getBoundingClientRect(),v=window.visualViewport;
 const x=v?.offsetLeft||0,y=v?.offsetTop||0,w=v?.width||document.documentElement.clientWidth,h=v?.height||innerHeight;
 // Match the visible ring-to-panel gap of placeGuide() in guide-a16.js.
 // Transfer that distance to the entire strategy card, not to its help seal.
 const guide=document.getElementById('a16GuideButton'),bar=document.getElementById('workspaceRoundBar');
 const ring=guide?.querySelector('.a16-ring-track'),svg=guide?.querySelector('svg');
 let gap=6; // Guide's upward offset; also the fallback when the guide is not rendered.
 if(guide&&!guide.hidden&&bar&&ring&&svg&&guide.getClientRects().length&&bar.getClientRects().length){
  const rr=ring.getBoundingClientRect(),stroke=2*svg.getBoundingClientRect().width/110;
  const ringBottom=rr.bottom+stroke,separator=bar.getBoundingClientRect().bottom-.5;
  gap=(Math.max(ringBottom,separator)-ringBottom)/2;
 }
 const upGap=6,pad=12,left=x+pad,right=x+w-pad;
 const alignedRight=Math.max(left,Math.min(right,r.right));
 // Keep the right edge on the entire strategy card, not the help seal; reduce width only when necessary.
 const available=alignedRight-left;
 popup.style.maxWidth=Math.max(1,available>=180?available:right-left)+'px';
 popup.style.maxHeight='none';
 const targetX=Math.max(left,Math.min(right-popup.offsetWidth,alignedRight-popup.offsetWidth));
 popup.style.left=targetX+'px';
 popup.style.left=(targetX-(popup.getBoundingClientRect().left-targetX))+'px';
 const below=y+h-r.bottom-gap-pad,above=r.top-y-upGap-pad;
 const flip=below<popup.scrollHeight&&above>below;
 popup.style.maxHeight=Math.max(1,flip?above:below)+'px';
 const targetY=flip?Math.max(y+pad,r.top-upGap-popup.offsetHeight):r.bottom+gap;
 popup.style.top=targetY+'px';
 popup.style.top=(targetY-(popup.getBoundingClientRect().top-targetY))+'px';
}
// Mouse hover is transient; click pins the same existing information panel.
const infoHoverDelay=350,infoLeaveDelay=350;
let infoOpenTimer=null,infoCloseTimer=null,infoPinned=false,infoBlockedStrategy=null;
function cancelInfoOpen(){clearTimeout(infoOpenTimer);infoOpenTimer=null;}
function cancelInfoClose(){clearTimeout(infoCloseTimer);infoCloseTimer=null;}
function closeInfo(){cancelInfoOpen();cancelInfoClose();if(anchor)anchor.setAttribute('aria-expanded','false');anchor=null;infoPinned=false;popup.hidden=true;}
function showInfo(b,v,pin=true){
 cancelInfoOpen();cancelInfoClose();
 if(anchor===b){if(pin&&infoPinned){closeInfo();return;}if(pin)infoPinned=true;return;}
 closeInfo();anchor=b;infoPinned=pin;b.setAttribute('aria-expanded','true');popup.querySelector('h3').textContent=TMTI18n.t(help[v].title);popup.querySelector('.a14-body').textContent=TMTI18n.t(help[v].body);popup.querySelector('.a14-risk-body').textContent=TMTI18n.t(help[v].risk);popup.scrollTop=0;popup.querySelector('.a14-example').textContent=TMTI18n.t(help[v].example);popup.hidden=false;placeInfo();popup.scrollTop=0;
}
function deferInfoClose(b){cancelInfoClose();if(infoPinned||anchor!==b)return;infoCloseTimer=setTimeout(()=>{if(anchor===b&&!infoPinned)closeInfo();},infoLeaveDelay);}
function bindInfoHover(wrap,b,v){
 wrap.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse'||!matchMedia('(any-hover:hover) and (any-pointer:fine)').matches)return;cancelInfoOpen();if(infoBlockedStrategy===v||infoPinned)return;infoBlockedStrategy=null;if(anchor===b){cancelInfoClose();return;}if(anchor)closeInfo();infoOpenTimer=setTimeout(()=>{if(wrap.isConnected&&wrap.matches(':hover')&&!infoPinned)showInfo(b,v,false);},infoHoverDelay);});
 wrap.addEventListener('pointerleave',e=>{if(e.pointerType!=='mouse')return;cancelInfoOpen();if(popup.contains(e.relatedTarget))return;deferInfoClose(b);});
}
document.addEventListener('pointermove',e=>{if(infoBlockedStrategy&&e.pointerType==='mouse'&&e.target.closest?.('.a14-strategy-wrap')?.querySelector('input')?.value!==infoBlockedStrategy)infoBlockedStrategy=null;},{passive:true});
popup.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')cancelInfoClose();});
popup.addEventListener('pointerleave',e=>{if(e.pointerType!=='mouse'||!anchor)return;if(anchor.closest('.a14-strategy-wrap')?.contains(e.relatedTarget))return;deferInfoClose(anchor);});
document.addEventListener('click',e=>{cancelInfoOpen();if(anchor&&!anchor.contains(e.target)&&!popup.contains(e.target))closeInfo()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){cancelInfoOpen();if(anchor){const a=anchor,wasPinned=infoPinned;closeInfo();if(wasPinned)a.focus();}}});
window.addEventListener('resize',placeInfo);window.addEventListener('scroll',placeInfo,{passive:true});window.visualViewport?.addEventListener('resize',placeInfo);window.visualViewport?.addEventListener('scroll',placeInfo);document.addEventListener('scroll',e=>{if(anchor&&!popup.contains(e.target))placeInfo();},{capture:true,passive:true});
const a14Layout=new ResizeObserver(()=>a14Align());function a14Align(){for(const wrap of dlg.querySelectorAll('.a14-strategy-wrap')){const l=wrap.querySelector('label'),t=l.querySelector('.p-strategy-name').getBoundingClientRect(),r=l.querySelector('input').getBoundingClientRect(),b=l.getBoundingClientRect();l.style.setProperty('--a14-radio-top',(t.top+t.height/2-b.top-parseFloat(getComputedStyle(l).borderTopWidth)-r.height/2)+'px');}}
const a14Observer=new MutationObserver(()=>{if(anchor&&!anchor.isConnected)closeInfo();a14Layout.disconnect();for(const l of dlg.querySelectorAll('.a14-strategy-wrap>label'))a14Layout.observe(l);a14Align();});a14Observer.observe(dlg,{childList:true,subtree:true});window.addEventListener('resize',a14Align);document.fonts.ready.then(a14Align);


let revealFrame=0;
let active=null,serial=0,rec=null,recKey='',decisionKey='',recError='',loading=false,confirming=false,matrixHolding=false,renderPending=false,retryAfter=0,adviceWorker=null,adviceTimer=null,workerBusy=false;
const adviceCache=new Map();
const engineURL=(()=>{try{const u=new URL('pairing-engine.js',document.currentScript.src);u.search=new URL(document.currentScript.src).search;return u.href;}catch{return null;}})();
function clearAdviceTimer(){clearTimeout(adviceTimer);adviceTimer=null;}
function cancelAdvice(){if(adviceWorker){adviceWorker.terminate();adviceWorker=null;}workerBusy=false;clearAdviceTimer();}
const clone=x=>JSON.parse(JSON.stringify(x));
const name=p=>p?.nickname||p?.name||'—';
const fresh=()=>({phase:'def',d:null,e:null,ours:[],theirs:[],x:null,y:null,matches:[]});
function getContext(){const m=match(),w=who();if(!m||w?.role!=='captain'||!pairingEnabled())return null;const own=roster(context.team),away=roster(context.away);return {m,own,away,n:own.length,ownName:teams().find(t=>t.id===context.team)?.name||TMTI18n.t("Équipe"),awayName:teams().find(t=>t.id===context.away)?.name||TMTI18n.t("Équipe adverse"),key:prefix+'pairing09:'+session.user.id+':'+m.id};}
function stop(){setGuestMatrix(false);clearInterval(active?.liveTimer);cancelAnimationFrame(revealFrame);revealFrame=0;dlg.style.removeProperty('min-height');cancelAdvice();adviceCache.clear();clearSelectionToast();matrixHolding=false;renderPending=false;serial++;recKey='';decisionKey='';rec=null;loading=false;retryAfter=0;active=null;dlg.hidden=true;dlg.replaceChildren();}
function isOpen(){return !dlg.hidden&&!!active;}
function close(){stop();if(inWorkspace()&&workspaceTab==='pairing')selectWorkspaceTab('summary');}
function refresh(){const c=getContext(),workspace=inWorkspace();open.hidden=workspace||matrixMode||!pairingEnabled();open.disabled=!c;
 const wants=workspace&&workspaceTab==='pairing'&&pairingEnabled();
 if(!c){stop();if(wants){dlg.hidden=false;dlg.append(el('h2',TMTI18n.t("Appariement")),el('p',TMTI18n.t("Enregistre d’abord une rencontre dans le Résumé."),'muted'));}return;}
 if(active?.liveRoom&&active.key===c.key&&workspace){
  if(!wants){dlg.hidden=true;return;}
  const reopening=dlg.hidden;
  dlg.hidden=false;
  updateAdvice(reopening);
  return;
 }
 if(workspace&&!wants){if(!dlg.hidden||active)stop();return;}
 if(!workspace&&dlg.hidden)return;
 if(!active||c.key!==active.key||JSON.stringify([c.own.map(p=>p.id),c.away.map(p=>p.id)])!==JSON.stringify([active.own.map(p=>p.id),active.away.map(p=>p.id)])){stop();if(wants)launch();return;}
 active.own=c.own;active.away=c.away;updateAdvice();}
function persist(){if(active.liveDemo)return true;try{write(active.key,{version:1,rosters:[active.own.map(p=>p.id),active.away.map(p=>p.id)],strategy:active.strategy,state:active.state,history:active.history});return true;}catch{active.storageError=TMTI18n.t("Stockage local indisponible : les décisions ne sont pas sauvegardées.");return false;}}
function launch(){const c=getContext();if(!c)return;cancelAnimationFrame(revealFrame);revealFrame=0;cancelAdvice();adviceCache.clear();serial++;warnedPlayers.clear();active={...c,strategy:'global',state:fresh(),history:[],storageError:''};let saved=read(c.key,null);if(saved?.version===1&&JSON.stringify(saved.rosters)===JSON.stringify([c.own.map(p=>p.id),c.away.map(p=>p.id)])&&['defensive','global','balanced','high'].includes(saved.strategy)&&['def','offer','accept','done'].includes(saved.state?.phase)&&Array.isArray(saved.history)){active.strategy=saved.strategy==='defensive'?'global':saved.strategy;active.state=saved.state;active.history=saved.history;}rec=null;recKey='';decisionKey='';recError='';confirming=false;dlg.hidden=false;updateAdvice(true);scheduleBoardLayout();if(livePreviewEnabled()){
 if(realLiveEnabled()&&new URLSearchParams(location.hash.slice(1)).get('live-match')===active.m.id){
  const url=new URL(location.href);url.hash='';history.replaceState(null,'',url.href);
  beginLiveRoom('create');
 }else resumeLiveRoom();
}}
function snapshot(){active.history.push(clone(active.state));}
function previous(){if(!active.history.length)return;warnedPlayers.clear();clearSelectionToast();active.state=active.history.pop();persist();updateAdvice(true);}
function remaining(side){return active[side].map((p,i)=>i).filter(i=>!active.state.matches.some(m=>m[side==='own'?0:1]===i));}
function setGuestMatrix(guest){
 for(const id of ['tabSummary','tabEstimates']){const tab=document.getElementById(id);if(tab)tab.disabled=guest;}
}
function score(i,j){
 if(active.liveRoom?.guest)return '';
 if(active.liveRoom?.seat===2&&!active.liveRoom.real)return labels[TMTOfflineDemo.opponentEstimate(i,j)]??'';
 const own=active.own[i],away=active.away[j];
 const entered=value(active.m.id,own.id,away.id);
 if(!entered&&offlineDemoSize&&active.liveDemo&&!active.liveRoom?.real){
  return labels[TMTOfflineDemo.ownEstimate(own.display_order,away.display_order)]??'';
 }
 return entered;
}
function pairingRisk(own,away){
 return typeof explosive==='function'&&(active.liveRoom?.seat!==2||active.liveRoom.real)&&explosive(active.m.id,own.id,away.id);
}
function matrix(){return active.own.map((p,i)=>active.away.map((q,j)=>labels.indexOf(score(i,j)))).map(r=>r.map(v=>v<0?null:estimateMidpoints[v]));}
// The decision snapshot contains only information revealed in previous phases.
function adviceSnapshot(s){const out={phase:s.phase,matches:s.matches.map(m=>m.slice())};if(s.phase==='offer'||s.phase==='accept'){out.d=s.d;out.e=s.e;}if(s.phase==='accept'){out.ours=s.ours.slice();out.theirs=s.theirs.slice();}return out;}
function adviceDecisionKey(){return JSON.stringify([active.key,active.strategy,adviceSnapshot(active.state)]);}
function currentAdvice(){return !loading&&!recError&&rec?.phase===active.state.phase&&decisionKey===adviceDecisionKey()?rec:null;}
function updateAdvice(forceRender=false){if(!active||!isOpen())return;if(active.liveRoom?.guest){cancelAdvice();rec=null;recError='';loading=false;render();return;}const s=active.state,mat=matrix(),n=active.n;
 const dk=adviceDecisionKey(),risk=active.own.map(u=>active.away.map(v=>pairingRisk(u,v)));
 const k=JSON.stringify([dk,mat,risk]);
 if(k===recKey&&(!retryAfter||Date.now()<retryAfter)){if(forceRender)render();return;}
 if(workerBusy)cancelAdvice();recKey=k;decisionKey=dk;rec=null;recError='';loading=false;retryAfter=0;const id=++serial;
 if(s.phase==='done'||n!==active.away.length||![3,4,5,6,8].includes(n)){render();return;}
 const missing=remaining('own').flatMap(i=>remaining('away').map(j=>mat[i][j])).filter(v=>v===null).length;
 if(missing){
  recError=missing+TMTI18n.t(active.liveDemo?" estimation(s) manquante(s) · choix manuel":" estimation(s) manquante(s) ou hors fourchette dans les joueurs restants. Suivi manuel possible ; aucune recommandation calculée.");
  render();return;
 }
 const snapshot=adviceSnapshot(s),strategy=active.strategy;
 if(adviceCache.has(k)){const cached=adviceCache.get(k);adviceCache.delete(k);adviceCache.set(k,cached);rec=cached;render();return;}
 loading=true;render();
 function finish(result){if(id!==serial||!isOpen())return;clearAdviceTimer();workerBusy=false;loading=false;if(result){rec={...result,phase:snapshot.phase};adviceCache.set(k,rec);if(adviceCache.size>24)adviceCache.delete(adviceCache.keys().next().value);}else{cancelAdvice();recError=TMTI18n.t("Calcul local indisponible. Le suivi manuel reste possible.");retryAfter=Date.now()+15000;}if(!refreshAdviceInPlace())render();}
 function mainThread(){try{finish(window.TMTLocalPairing.calculate(mat,strategy,snapshot,risk));}catch{finish(null);}}
 // Keep 8-player computation off the UI thread when a Worker can start.
 if(engineURL&&typeof Worker==='function'){
   try{const worker=adviceWorker||new Worker(engineURL);adviceWorker=worker;workerBusy=true;
     worker.onmessage=e=>{if(id===serial&&adviceWorker===worker&&workerBusy)finish(e.data?.result||null);};
     worker.onerror=e=>{e.preventDefault();if(id===serial&&adviceWorker===worker&&workerBusy){cancelAdvice();mainThread();}};
     adviceTimer=setTimeout(()=>{if(id===serial&&adviceWorker===worker)finish(null);},30000);
     worker.postMessage({matrix:mat,strategy,state:snapshot,risk});return;
   }catch{cancelAdvice();}
 }
 // Same solver, no network fallback. Also supports browsers without Worker.
 mainThread();}

function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
function poolCard(side,index){
 return dlg.querySelector('.p-pool.'+side+' [data-pairing-index="'+index+'"]');
}
function poolCardPosition(side,index){return poolCard(side,index)?.getBoundingClientRect();}
function placedCard(side,index){
 return dlg.querySelector('.p-lane [data-pairing-side="'+side+'"][data-pairing-index="'+index+'"]');
}
function livePlacementSlot(slot){return dlg.querySelector('[data-live-slot="'+slot+'"].p-live-back');}
const cardLift=7;
const cardTravelDuration=380;
function animateCardPlacement(source,target,{returning=false}={}){

 if(!source?.width||!source.height||!target?.animate||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const end=target.getBoundingClientRect();
 if(!end.width||!end.height)return;
 // The fullscreen board can be scaled. Convert viewport distances into card coordinates.
 const x=(source.left+source.width/2-end.left-end.width/2)*target.offsetWidth/end.width;
 const y=(source.top+source.height/2-end.top-end.height/2)*target.offsetHeight/end.height;
 const startScaleX=source.width/end.width,startScaleY=source.height/end.height;
 const startTransform=`translate(${x}px,${y}px) scale(${startScaleX},${startScaleY})`;
 if(returning){
  target.animate([
   {transform:startTransform,zIndex:11},
   {transform:'translate(0,0) scale(1)',zIndex:11}
  ],{duration:cardTravelDuration,easing:'ease-in-out'});
  return;
 }
 const lift=cardLift;
 const baseShadow=getComputedStyle(target).boxShadow;
 const shadow=baseShadow==='none'?'0 8px 14px #20160f66':baseShadow+', 0 8px 14px #20160f66';
 target.animate([
  {offset:0,transform:startTransform,boxShadow:baseShadow,zIndex:12,easing:'ease-out'},
  {offset:.22,transform:`translate(${x}px,${y-lift}px) scale(${startScaleX*1.06},${startScaleY*1.06})`,boxShadow:shadow,zIndex:12,easing:'cubic-bezier(.25,.65,.3,1)'},
  {offset:.82,transform:`translateY(${-lift}px) scale(1.05)`,boxShadow:shadow,zIndex:12,easing:'ease-in'},
  {offset:1,transform:'translateY(0) scale(1)',boxShadow:baseShadow,zIndex:12}
 ],{duration:cardTravelDuration});
}
function livePlacementTargets(snapshot,previous){
 if(!previous||snapshot.step!==previous.step||snapshot.phase!==previous.phase||!['def','offer'].includes(snapshot.phase)||!isOpen()||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return [];
 const role=i=>snapshot.phase==='def'?'def':String(i);
 const moves=snapshot.selected.flatMap((id,i)=>previous.selected.includes(id)?[]:[
  {position:poolCardPosition('own',id),slot:'own:'+role(i)}
 ]);
 previous.selected.forEach((id,i)=>{
  if(!snapshot.selected.includes(id))moves.push({position:livePlacementSlot('own:'+role(i))?.getBoundingClientRect(),returnIndex:id});
 });
 const backs=[...dlg.querySelectorAll('.p-pool.away .p-live-back')];
 const from=previous.otherPlaced??(previous.otherLocked?(previous.phase==='def'?1:2):0);
 const to=snapshot.otherPlaced??(snapshot.otherLocked?(snapshot.phase==='def'?1:2):0);
 // The server exposes a count only. Animate anonymous backs without looking up identities.
 for(let i=from;i<to;i++)moves.push({
  position:backs[backs.length-1-(i-from)]?.getBoundingClientRect(),slot:'away:'+role(i)
 });
 for(let i=to;i<from;i++)moves.push({
  position:livePlacementSlot('away:'+role(i))?.getBoundingClientRect(),returnBack:i-to
 });
 return moves;
}
function playLivePlacements(moves){
 const backs=[...dlg.querySelectorAll('.p-pool.away .p-live-back')];
 for(const {position,slot,returnIndex,returnBack} of moves){
  const target=slot?livePlacementSlot(slot):returnIndex!=null?poolCard('own',returnIndex):backs[backs.length-1-returnBack];
  const returning=!slot;
  animateCardPlacement(position,target,{returning});
 }
}
function nextOfferedCards(cards,index){
 return cards.includes(index)?cards.filter(card=>card!==index):[...cards.slice(0,1),index];
}
function select(side,i){if(matrixHolding)return;const s=active.state,mine=side==='own';if(active.liveDemo&&(active.liveOwnLocked||active.liveRevealing||(s.phase==='accept'?mine:!mine)))return;if(!eligible(side,i))return;if(active.liveRoom){selectLiveCard(i);return;}const placements=()=>s.phase==='def'?[mine?s.d:s.e].filter(id=>id!=null):s.phase==='offer'?(mine?s.ours:s.theirs):[];
 const before=new Map(placements().map(id=>[id,placedCard(side,id)?.getBoundingClientRect()]));
 const position=s.phase==='def'||s.phase==='offer'?poolCardPosition(side,i):null;let selected=false;
 if(s.phase==='def'){const k=mine?'d':'e';s[k]=s[k]===i?null:i;selected=s[k]===i;}
 else if(s.phase==='offer'){const key=mine?'ours':'theirs';s[key]=nextOfferedCards(s[key],i);selected=s[key].includes(i);}
 else if(s.phase==='accept'){const k=mine?'x':'y';s[k]=s[k]===i?null:i;selected=s[k]===i;}
 clearSelectionToast();if(selected)notifySelection(side,i);persist();render(true);
 const removed=[...before].filter(([id])=>!placements().includes(id));
 for(const [id,origin] of removed)animateCardPlacement(origin,poolCard(side,id),{returning:true});
 if(selected&&position)animateCardPlacement(position,placedCard(side,i));
}
function liveChoicesAvailable(room){
 return !!(room.liveServerReady&&room.liveSnapshot?.joined&&!room.liveConnectionIssue);
}
function eligible(side,i){const s=active.state,mine=side==='own';if(!remaining(side).includes(i))return false;if(active.liveDemo&&(active.liveOwnLocked||active.liveRevealing||active.liveBusy||!liveChoicesAvailable(active)||(s.phase==='accept'?mine:!mine)))return false;if(s.phase==='def')return true;if(s.phase==='offer')return i!==(mine?s.d:s.e);if(s.phase==='accept')return (mine?s.ours:s.theirs).includes(i);return false;}
function isRecommended(side,i){const a=currentAdvice(),phase=active.state.phase;if(!a||phase==='done')return false;const source=phase==='accept'?'away':'own';return side===source&&(phase==='offer'?a[side]:(a.equivalentChoices||a[side]))?.includes(i);}
// A11r2 — apply the completed advice to the existing card nodes. Do not rebuild
// the board (or restart its layout fitter) merely to add a visual recommendation.
// A11r3: advance from the first browser frame with the new cards, not
// from result arrival or a CSS animation that can elapse during a redraw.
// A single clock serves all recommended cards and survives ordinary renders.
const cardHighlightDuration=1250;
function prepareReveal(){
 const advice=currentAdvice();
 if(active.revealAdvice===advice)return;
 cancelAnimationFrame(revealFrame);revealFrame=0;
 active.revealAdvice=advice;
 active.revealElapsed=advice&&!matchMedia('(prefers-reduced-motion: reduce)').matches?0:cardHighlightDuration;
 active.revealTick=null;
 if(active.revealElapsed<cardHighlightDuration)queueRevealFrame();
}
function revealIntensity(){const t=Math.min(1,active.revealElapsed/cardHighlightDuration);return t*t*(3-2*t);}
function queueRevealFrame(){
 if(revealFrame)return;
 const owner=active,advice=active.revealAdvice;
 revealFrame=requestAnimationFrame(now=>{
  revealFrame=0;
  if(!isOpen()||active!==owner||currentAdvice()!==advice)return;
  const cards=dlg.querySelectorAll('.p-card.a11-reveal');
  if(!cards.length||document.hidden||matrixHolding){owner.revealTick=null;queueRevealFrame();return;}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)owner.revealElapsed=cardHighlightDuration;
  else if(owner.revealTick!==null)owner.revealElapsed=Math.min(cardHighlightDuration,owner.revealElapsed+Math.max(0,Math.min(50,now-owner.revealTick)));
  owner.revealTick=now;
  const intensity=revealIntensity();
  for(const card of cards){
   if(owner.revealElapsed>=cardHighlightDuration){card.classList.remove('a11-reveal');card.style.removeProperty('--a11-glow');}
   else card.style.setProperty('--a11-glow',String(intensity));
  }
  if(owner.revealElapsed<cardHighlightDuration)queueRevealFrame();
 });
}
function setCardReveal(b,suggested){
 b.classList.toggle('recommended',suggested);
 if(!suggested||active.revealElapsed>=cardHighlightDuration){b.classList.remove('a11-reveal');b.style.removeProperty('--a11-glow');return;}
 b.style.setProperty('--a11-glow',String(revealIntensity()));b.classList.add('a11-reveal');
 queueRevealFrame();
}
// R69: fit recommendation text, not the board. No internal scrollbar.
function fitDecisionAdvice(board){
 const hints=board?.querySelector('.p-decision-hints');
 if(!hints||!hints.clientHeight)return;
 if(hints.dataset.adviceExpanded){
   for(const property of ['height','min-height','max-height','flex'])hints.style.removeProperty(property);
   delete hints.dataset.adviceExpanded;
 }
 const note=hints.querySelector('.p-pool-advice'),detail=note?.querySelector(':scope > span'),title=note?.querySelector(':scope > strong'),help=hints.querySelector('.p-help');
 // Fonts are determined exclusively by the responsive CSS, never by phase or text.
 if(detail?.dataset.r69Full)detail.textContent=detail.dataset.r69Full;
 if(title?.dataset.r69Full)title.textContent=title.dataset.r69Full;
 if(help)help.style.removeProperty('display');
 hints.removeAttribute('aria-label');
 if(phoneLayout()&&document.body.classList.contains('workspace-focused'))return;
 const fit=()=>hints.scrollHeight<=hints.clientHeight+1&&hints.scrollWidth<=hints.clientWidth+1;
 if(fit())return;
 if(detail?.dataset.r69Compact)detail.textContent=detail.dataset.r69Compact;
 if(title?.dataset.r69Compact)title.textContent=title.dataset.r69Compact;
 if(fit())return;
 if(note?.classList.contains('p-inline-recommendation')){
   // Keep the explanation and phase instructions readable when the fixed slot is too short.
   hints.style.setProperty('height','auto','important');
   hints.style.setProperty('min-height','0','important');
   hints.style.setProperty('max-height','none','important');
   hints.style.setProperty('flex','0 0 auto','important');
   hints.dataset.adviceExpanded='true';
   return;
 }
 // Phase help duplicates the button and lane captions. Keep its full wording accessible.
 if(help){hints.setAttribute('aria-label',help.textContent);help.style.setProperty('display','none','important');}
 if(fit())return;
 if(detail?.dataset.r69Essential)detail.textContent=detail.dataset.r69Essential;
 if(title?.dataset.r69Essential)title.textContent=title.dataset.r69Essential;
 if(!fit()&&detail?.dataset.r71Brief)detail.textContent=detail.dataset.r71Brief;
}
function refreshAdviceInPlace(){
 if(matrixHolding){renderPending=true;return true;}
 const board=dlg.querySelector('.p-active-board'),hints=board?.querySelector('.p-decision-hints');
 if(!hints||dlg.dataset.phase!==active.state.phase)return false;
 const before=hints.offsetHeight;
 active.hintHeight=Math.max(active.hintHeight||0,before);board.style.setProperty('--advice-reserve',active.hintHeight+'px');
 const old=hints.querySelector('.p-pool-advice'),tmp=document.createDocumentFragment();
 recommendationNote(tmp,active.state.phase==='accept'?'away':'own');
 if(old)old.replaceWith(tmp);else hints.prepend(tmp);
 fitDecisionAdvice(board);
 prepareReveal();
 for(const b of board.querySelectorAll('.p-card[data-pairing-side]')){
   const side=b.dataset.pairingSide,i=Number(b.dataset.pairingIndex),p=active[side][i],suggested=isRecommended(side,i);
   setCardReveal(b,suggested);
   b.setAttribute('aria-label',name(p)+' · '+factionLabel(p.faction)+(suggested?TMTI18n.t(" · Recommandé"):'')+(b.getAttribute('aria-pressed')==='true'?TMTI18n.t(" · Sélectionné"):''));
 }
 // Exception: an unusually long recommendation must remain completely visible.
 // Do not impose a fixed height or reintroduce an internal scrollbar.
 if(hints.offsetHeight>before+1){active.hintHeight=Math.max(active.hintHeight,hints.offsetHeight);board.style.setProperty('--advice-reserve',active.hintHeight+'px');scheduleBoardLayout();}
 return true;
}
function card(side,i,central=false){const s=active.state,p=active[side][i],mine=side==='own',sel=i===(mine?s.d:s.e)||(s.phase==='offer'&&(mine?s.ours:s.theirs).includes(i))||(s.phase==='accept'&&i===(mine?s.x:s.y));const suggested=isRecommended(side,i);const b=button('',()=>select(side,i),'p-card'+(sel||central?' selected':'')+(suggested?' recommended':''));b.dataset.pairingSide=side;b.dataset.pairingIndex=String(i);setCardReveal(b,suggested);const code=factionCodes[p.faction]||'?';b.dataset.faction=code;b.style.setProperty('--faction-tint',factionTints[code]||'#ede9df');const nick=playerNameNode(p,'span','p-name');nick.dataset.armyPlayer=p.id;nick.dataset.nickname=nick.title;nick.title='';nick.querySelector('.captain-star')?.removeAttribute('title');b.append(el('span',null,'p-aura'),nick,iconFor(p),el('span',factionLabel(p.faction),'p-code'));b.disabled=central&&!eligible(side,i);if(!central&&!eligible(side,i))b.setAttribute('aria-disabled','true');if(central&&!b.disabled){b.classList.add('p-central-action');}b.setAttribute('aria-pressed',String(sel));b.setAttribute('aria-label',name(p)+' · '+factionLabel(p.faction)+(suggested?TMTI18n.t(" · Recommandé"):'')+(sel?TMTI18n.t(" · Sélectionné"):''));b.title=name(p)+' · '+factionLabel(p.faction)+(central&&!b.disabled?' · '+(sel?TMTI18n.t("Cliquer pour retirer cette sélection"):TMTI18n.t("Cliquer pour retenir cet attaquant")):'');return b;}
function slot(label){const box=el('div',null,'p-slot');box.append(el('b','+'),el('span',label));return box;}
function liveBack(poolCard=false,ownIndex=null){
 const removable=ownIndex!=null&&eligible('own',ownIndex);
 const classes=(poolCard?'p-card':'p-slot')+' p-live-back';
 const back=removable?button('',()=>select('own',ownIndex),classes+' p-live-back-action'):el('div',null,classes);
 back.append(el('span',null,'p-live-seal'));
 if(poolCard){const name=el('span',null,'p-name');name.hidden=true;back.append(name);}
 if(removable)back.setAttribute('aria-label',TMTI18n.t("Retirer ")+name(active.own[ownIndex]));
 else{back.setAttribute('role','img');back.setAttribute('aria-label',TMTI18n.t("Carte face cachée"));}
 return back;
}
function liveAwayPlaced(phase){
 const limit=phase==='def'?1:phase==='offer'?2:0;
 return Math.min(limit,Math.max(0,active.liveSnapshot?.otherPlaced??(active.liveAwayLocked?limit:0)));
}
function pool(side){
 const box=el('div',null,'p-pool '+side),available=remaining(side),s=active.state;
 const cards=el('div',null,'p-cards p-centered-pool'),mine=side==='own';
 if(active.liveDemo&&!mine){
  const reserve=s.phase==='def'?0:s.phase==='offer'?1:3;
  const pending=liveAwayPlaced(s.phase);
  for(let i=0;i<available.length-reserve-pending;i++)cards.append(liveBack(true));
 }else{
  const defender=mine?s.d:s.e,offers=mine?s.ours:s.theirs;
  const staged=s.phase==='def'?[defender]:[defender,...offers];
  for(const i of available)if(!staged.includes(i))cards.append(card(side,i));
 }
 cards.dataset.count=active.n;
 cards.style.setProperty("--pool-count",String(active.n));
 box.append(cards);return box;
}
function lane(attackSide) {
 const s=active.state, mine=attackSide==='own';
 const defenceSide=mine?'away':'own', defender=mine?s.e:s.d;
 const attackers=mine?s.ours:s.theirs, retained=mine?s.x:s.y;
 const row=el('div',null,'p-lane '+attackSide);
 const role=(text,side,group)=>{
   const caption=el('div',null,'p-role '+side+' '+group);
   caption.append(el('b',text),el('span',active[side+'Name']));
   return caption;
 };
 const attackRole=role(TMTI18n.t("Attaquants"),attackSide,'attack');
 if(s.phase==='offer')attackRole.firstChild.append(' '+attackers.length+'/2');
 if(s.phase==='accept'&&retained!=null)attackRole.title=TMTI18n.t("Retenu · ")+name(active[attackSide][retained]);
 const hiddenDefender=active.liveDemo&&s.phase==='def'&&(defenceSide==='own'?defender!=null:liveAwayPlaced('def')>0);
 const defenderCard=hiddenDefender?liveBack(false,defenceSide==='own'?defender:null):defender==null?slot(TMTI18n.t("Défenseur")):card(defenceSide,defender,true);
 if(active.liveDemo&&s.phase==='def')defenderCard.dataset.liveSlot=defenceSide+':def';
 defenderCard.classList.add('p-defender');
 row.append(role(TMTI18n.t("Défenseur"),defenceSide,'defence'),attackRole,defenderCard,el('span',TMTI18n.t("contre"),'p-vs'));
 for(let k=0;k<2;k++){
   const i=attackers[k];
   const hiddenAttacker=active.liveDemo&&s.phase==='offer'&&(mine?i!=null:k<liveAwayPlaced('offer'));
   const item=hiddenAttacker?liveBack(false,mine?i:null):i==null?slot(TMTI18n.t("Attaquant ")+(k+1)):card(attackSide,i,true);
   if(active.liveDemo&&s.phase==='offer')item.dataset.liveSlot=attackSide+':'+k;
   item.classList.add(k===0?'p-first-attacker':'p-second-attacker');
   if(i!=null&&s.phase==='accept'&&retained!==i){
     item.classList.remove('selected');item.classList.add('offered');
     if(isRecommended(attackSide,i))item.classList.add('recommended');
   }
   row.append(item);
 }
 return row;
}
function valid(){const s=active.state;return s.phase==='def'?s.d!=null&&s.e!=null:s.phase==='offer'?s.ours.length===2&&s.theirs.length===2:s.phase==='accept'?s.x!=null&&s.y!=null:false;}
// Ignore provisional recommendations while the matrix is being recalculated.
function extremeHints(kind){const s=active.state;if(loading||recError||!rec||rec.phase!==s.phase)return [];const range=kind==='truck'?'0-3':'17-20';return (rec[kind]||[]).filter(({i,j,opponentDefender})=>score(i,j)===range);}
// Display the exact objective used by the engine, without confusing weighted
// utility with battle points or a worst-case branch with a prediction.
function formatUtility(v){
 const fmt=x=>x.toLocaleString(TMTI18n.locale,{maximumFractionDigits:1});
 if(active.strategy==='global'){const count=Math.max(0,Math.ceil(-v/200)),total=v+200*count;return count?count+' × ±5 · '+fmt(total)+TMTI18n.t(' points prudents'):fmt(total)+TMTI18n.t(" points collectifs estimés");}
 if(active.strategy==='balanced')return fmt(v)+TMTI18n.t(" points d’indice équilibré");
 const top=Math.floor(v/10000),rest=v-top*10000,good=Math.floor(rest/200);
 return top+' × 17-20, '+good+' × 14-16'+(active.own.some(u=>active.away.some(q=>pairingRisk(u,q)))?' ('+TMTI18n.t('potentiel')+')':'')+', '+fmt(rest-good*200)+TMTI18n.t(" points estimés");
}
function advicePhrase(key,values={}){
 return TMTI18n.t(key).replace(/\{(\w+)\}/g,(token,name)=>values[name]??token);
}
function comparisonText(comparison){
 const {recommended,alternative}=comparison??{};
 if(!Number.isFinite(recommended))return '';
 if(alternative===null)return TMTI18n.t("C’est la seule option à cette étape.");
 if(!Number.isFinite(alternative))return '';
 if(recommended===alternative)return TMTI18n.t("Pour l’équipe, les deux choix se valent.");
 const fmt=value=>value.toLocaleString(TMTI18n.locale,{maximumFractionDigits:1});
 let chosen=recommended,other=alternative;
 if(active.strategy==='balanced')return TMTI18n.t("Ce choix offre le meilleur compromis entre le total de l’équipe, les grosses victoires et le risque.");
 if(active.strategy==='global'){
  const risky=value=>Math.max(0,Math.ceil(-value/200));
  const chosenRisk=risky(chosen),otherRisk=risky(other);
  if(chosenRisk!==otherRisk)return advicePhrase("Pour l’équipe, moins de duels risqués : {chosen} au lieu de {other}.",{chosen:chosenRisk,other:otherRisk});
  chosen+=200*chosenRisk;
  other+=200*otherRisk;
 }else{
  const parts=value=>{const top=Math.floor(value/10000),rest=value-top*10000,good=Math.floor(rest/200);return [top,good,rest-good*200];};
  const recommendedParts=parts(chosen),alternativeParts=parts(other);
  if(recommendedParts[0]!==alternativeParts[0])return advicePhrase("Ce choix laisse plus de duels où l’équipe peut viser {points} points ou plus.",{points:17});
  if(recommendedParts[1]!==alternativeParts[1])return advicePhrase("Ce choix laisse plus de duels où l’équipe peut viser {points} points ou plus.",{points:14});
  chosen=recommendedParts[2];
  other=alternativeParts[2];
 }
 return advicePhrase("Même si l’adversaire répond au mieux, l’équipe peut viser {chosen} pts au lieu de {other}.",{chosen:fmt(chosen),other:fmt(other)});
}
function recommendationNote(pool,side){
 const s=active.state,source=s.phase==='accept'?'away':'own';
 if(side!==source)return;
 if(loading||decisionKey!==adviceDecisionKey()||recError){
   if(!loading){pool.append(el('p',decisionKey!==adviceDecisionKey()?TMTI18n.t("Calcul de la suggestion…"):recError,'p-pool-advice'));return;}
   // Reserve enough real text lines before the solver returns. The sizing text
   // is invisible and never exposed to assistive technology or the engine.
   const indices=s.phase==='accept'?s.theirs:remaining(source).filter(i=>s.phase!=='offer'||i!==s.d);
   const candidates=indices.map(i=>name(active[source][i])).sort((a,b)=>b.length-a.length);
   const longest=candidates[0]||'—',other=candidates[1]||longest;
   const title=s.phase==='def'?TMTI18n.t("Défenseur conseillé : ")+longest:s.phase==='offer'?TMTI18n.t("Attaquants conseillés : ")+longest+' + '+other:TMTI18n.t("Attaquant adverse à retenir : ")+longest;
   const against=s.phase==='def'?'':TMTI18n.t("Contre ")+name(s.phase==='offer'?active.away[s.e]:active.own[s.d])+(s.phase==='offer'?' : 17-20 / 17-20. ':' : 17-20. ');
   const detail=comparisonText({recommended:159.5,alternative:158.5});
   const alt=TMTI18n.t(" Alternative : ")+longest+(s.phase==='offer'?' + '+other:'')+'.';
   const tie=s.phase==='offer'?alt:' '+TMTI18n.t("Choix équivalents : ")+candidates.join(' / ')+'.';
   const note=el('div',null,'p-pool-advice a11-loading-note');
   const reserve=el('div',null,'a11-loading-reserve');reserve.setAttribute('aria-hidden','true');
   // Measure both plausible shapes separately. Never reserve a fictional long
   // comparison plus the full tie list (those cannot occur together).
   for(const text of [against+detail+alt,against+comparisonText({recommended:10,alternative:10})+tie]){const sample=el('div');sample.append(el('strong','✧ '+title),el('span',text));reserve.append(sample);}
   const status=el('p',TMTI18n.t("Calcul de la suggestion…"),'a11-loading-label');status.setAttribute('role','status');note.append(reserve,status);pool.append(note);return;
 }
 const advice=currentAdvice();if(!advice)return;
 const own=advice.own||[],away=advice.away||[],comparison=advice.comparison;
 const offer=s.phase==='offer',accept=s.phase==='accept',chosen=accept?away:own;
 if(chosen.length!==(offer?2:1)||chosen.some(i=>!remaining(source).includes(i)))return;
 const title=s.phase==='def'?TMTI18n.t("Défenseur conseillé : ")+name(active.own[own[0]]):offer?TMTI18n.t("Attaquants conseillés : ")+own.map(i=>name(active.own[i])).join(' + '):TMTI18n.t("Attaquant adverse à retenir : ")+name(active.away[away[0]]);
 const alternative=comparison?.alternativeChoice;
 const targets=offer?[s.e]:accept?[away[0]]:[];
 const players=accept?[s.d]:own;
 const opponents=remaining('away');
 const favourableCount=(player,options)=>options.filter(opponent=>['14-16','17-20'].includes(score(player,opponent))).length;
 const otherOpponents=opponents.filter(opponent=>!targets.includes(opponent));
 const abbreviate=player=>{
  const chars=Array.from(name(player));
  return chars.length>16?chars.slice(0,8).join('')+'…'+chars.slice(-7).join(''):chars.join('');
 };
 const roster=[...active.own,...active.away];
 const shortName=player=>{
  const short=abbreviate(player);
  return roster.some(other=>other!==player&&abbreviate(other)===short)?name(player):short;
 };
 const risk=(i,j)=>pairingRisk(active.own[i],active.away[j]);
 const range=(i,j)=>score(i,j).replace('-', '–')+(risk(i,j)?' (±5)':'');
 const teamReason=comparisonText(comparison);
 const selectedCounts=players.map(i=>favourableCount(i,otherOpponents));
 const alternatives=Array.isArray(alternative)?alternative:[alternative];
 const kept=accept?null:alternatives.filter(i=>Number.isInteger(i)&&!own.includes(i))
   .map(i=>({i,count:favourableCount(i,otherOpponents)})).sort((a,b)=>b.count-a.count)[0];
 const exposedRisk=targets.some(j=>players.some(i=>risk(i,j)));
 const targetName=label=>label(offer?active.away[s.e]:active.own[s.d]);
 const lines=label=>{
  const scores=offer?own.map(i=>label(active.own[i])+' '+range(i,s.e)).join(' · '):accept?range(s.d,away[0]):'';
  const matchup=scores?advicePhrase("Estimations contre {name} : {scores}.",{name:targetName(label),scores}):'';
  const options=players.map((i,index)=>label(active.own[i])+' ('+selectedCounts[index]+')').join(' · ');
  const matrixReason=advicePhrase(targets.length?"Autres duels favorables (14–20 pts) : {players}.":"Duels favorables restants (14–20 pts) : {players}.",{players:options});
  const reserve=kept&&kept.count>=2&&kept.count>Math.min(...selectedCounts)
    ?advicePhrase("Garde {name} disponible pour plus tard ({count} duels favorables).",{name:label(active.own[kept.i]),count:kept.count}):'';
  const veryGood=targets.length&&players.some(i=>score(i,targets[0])==='17-20')?advicePhrase("{range} pts : très bon duel.",{range:'17–20'}):'';
  const riskNote=exposedRisk?TMTI18n.t("±5 : le score peut varier de 5 points."):'';
  return [[matchup,veryGood,riskNote].filter(Boolean).join(' '),[matrixReason,reserve].filter(Boolean).join(' '),teamReason].filter(Boolean).join('\n');
 };
 const compactTitle=s.phase==='def'?TMTI18n.t("Défenseur conseillé : ")+shortName(active.own[own[0]]):offer?TMTI18n.t("Attaquants conseillés : ")+own.map(i=>shortName(active.own[i])).join(' + '):TMTI18n.t("Attaquant adverse à retenir : ")+shortName(active.away[away[0]]);
 const box=el('div',null,'p-pool-advice p-inline-recommendation');
 const titleEl=el('strong','✧ '+title),detailEl=el('span',lines(name));
 titleEl.dataset.r69Full=titleEl.textContent;
 titleEl.dataset.r69Compact='✧ '+compactTitle;
 detailEl.dataset.r69Full=detailEl.textContent;
 detailEl.dataset.r69Compact=lines(shortName);
 detailEl.style.setProperty('white-space','pre-line','important');
 detailEl.style.setProperty('line-height','1.35','important');
 detailEl.style.display='block';
 detailEl.style.marginBlockStart='4px';
 box.append(titleEl,detailEl);
 pool.append(box);
}
function selectionProgress(s){
 if(s.phase==='offer')return (s.ours.length+s.theirs.length)+'/4 · '+active.ownName+' '+s.ours.length+'/2 · '+active.awayName+' '+s.theirs.length+'/2';
 const defending=s.phase==='def', us=defending?s.d:s.y, them=defending?s.e:s.x;
 // In the acceptance phase we choose y, the opponent chooses x.
 const count=Number(us!=null)+Number(them!=null);
 if(count===2)return TMTI18n.t("2/2 · Prêt à valider");
 if(count===0)return '0/2 · '+(defending?TMTI18n.t("Choisis le tien, renseigne le défenseur adverse"):TMTI18n.t("Indique les attaquants retenus"));
 return '1/2 · '+(defending?(us==null?TMTI18n.t("Ton défenseur à choisir"):TMTI18n.t("Défenseur adverse à renseigner")):(us==null?TMTI18n.t("Ton choix à indiquer"):TMTI18n.t("Choix adverse à renseigner")));
}
function decisionBar(help){
 const s=active.state, bar=el('div',null,'p-decision');
 if(active.liveDemo)return liveDemoControls(bar);
 const progress=el('span',selectionProgress(s),'p-progress');
 progress.setAttribute('role','status');
 const controls=el('div',null,'p-controls');
 const back=button(TMTI18n.t("← Retour"),previous);back.disabled=!active.history.length;
 const label=s.phase==='def'?TMTI18n.t("Valider les défenseurs"):s.phase==='offer'?TMTI18n.t("Valider les attaquants"):TMTI18n.t("Valider l’appariement · cycle ")+(Math.floor(s.matches.length/2)+1);
 const next=button(label,validate,'primary');next.disabled=!valid();
 const hints=el('div',null,'p-decision-hints');recommendationNote(hints,s.phase==='accept'?'away':'own');hints.append(el('p',help,'p-help'));
 bar.classList.add('p-validation-integrated');next.textContent='';next.classList.add('pv-action');next.append(el('span',label,'pv-label'));progress.classList.remove('p-progress');progress.classList.add('pv-count');progress.removeAttribute('role');next.append(progress);next.setAttribute('aria-label',label+' · '+selectionProgress(s));controls.append(back,next);bar.append(hints,controls);
 return bar;
}
function extremeTitle(i,kind,confirmed=false){const player=name(active.own[i]);return kind==='truck'?(confirmed?player+TMTI18n.t(" a bien été jeté sous le bus pour le bien de l’équipe. Merci à lui 👍"):TMTI18n.t("Jeter ")+player+TMTI18n.t(" sous le bus 👍")):(confirmed?player+TMTI18n.t(" est officiellement chauffeur de bus. À lui de rouler sur son adversaire ! 👍"):TMTI18n.t("Mettre ")+player+TMTI18n.t(" au volant du bus 👍"));}
// Transient feedback belongs to the explicit user action, never to render() or a stored state.
let selectionToast=null,selectionTimer=null;
function clearSelectionToast(){clearTimeout(selectionTimer);selectionTimer=null;selectionToast?.remove();selectionToast=null;}
function showSelectionToast(items){
 clearSelectionToast();if(!items.length)return;
 const overlay=el('div',null,'p-selection-toast');overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
 for(const item of items){const box=el('div',null,'p-selection-message '+(item.kind==='basher'?'p-selection-basher':'p-selection-truck'));box.tabIndex=0;box.setAttribute('role','button');box.setAttribute('aria-label',extremeTitle(item.i,item.kind,!!item.confirmed)+TMTI18n.t(" — Fermer"));box.addEventListener('click',e=>{e.stopPropagation();clearSelectionToast();});box.addEventListener('keydown',e=>{if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();e.stopPropagation();clearSelectionToast();}});box.append(el('strong',extremeTitle(item.i,item.kind,!!item.confirmed)),el('small',item.detail));overlay.append(box);}
 document.body.append(overlay);selectionToast=overlay;selectionTimer=setTimeout(clearSelectionToast,5000);
}
// A warning describes a possible forced reply; only final validation confirms a pairing.
const bandKind=v=>v==='0-3'?'truck':v==='17-20'?'basher':null;
const warnedPlayers=new Set();
function notifySelection(side,i){
 // A provisional notice is feedback on the selected allied card only.
 if(side!=='own')return;
 const s=active.state,items=[];
 function add(player,kind,detail){if(player!==i||!kind)return;const key=JSON.stringify([active.key,s.matches.length,s.phase,s.d,s.e,s.ours,s.theirs,s.x,s.y,player,kind]);if(warnedPlayers.has(key))return;warnedPlayers.add(key);items.push({i:player,kind,detail});}
 function checkDefender(opponents,offered){if(s.d==null)return;for(const kind of ['truck','basher']){const replies=opponents.filter(j=>bandKind(score(s.d,j))===kind);if(replies.length<2)continue;const list=replies.slice(0,2).map(j=>name(active.away[j])+' ('+score(s.d,j)+')').join(TMTI18n.t(" et "));add(s.d,kind,(kind==='truck'?(offered?TMTI18n.t("Les deux attaquants proposés sont à 0–3. "):TMTI18n.t("L’adversaire peut proposer deux attaquants à 0–3. ")):(offered?TMTI18n.t("Les deux attaquants proposés sont à 17–20. "):TMTI18n.t("L’adversaire peut proposer deux attaquants à 17–20. ")))+replies.slice(0,2).map(j=>name(active.away[j])).join(TMTI18n.t(" et "))+'.');}}
 if(s.phase==='def')checkDefender(remaining('away'),false);
 if(s.phase==='accept'&&active.liveDemo)checkDefender(s.theirs,true);
 if(s.phase==='offer'){
   if(s.e!=null&&s.ours.length===2){const kinds=s.ours.map(a=>bandKind(score(a,s.e)));if(kinds[0]&&kinds[0]===kinds[1])for(const a of s.ours)add(a,kinds[0],TMTI18n.t("Les deux attaquants proposés sont dans cette catégorie contre ")+name(active.away[s.e])+TMTI18n.t(" ; seul celui retenu sera confirmé."));}
 }
 if(items.length)showSelectionToast(items);
}

function confirmPairingAction(title,description,lines,actionLabel,onConfirm){
 if(document.getElementById('tmtPairingConfirmation'))return;
 const dialog=el('dialog',null,'p-live-leave-dialog');
 dialog.id='tmtPairingConfirmation';
 const heading=el('h2',title);
 heading.id='tmtPairingConfirmationTitle';
 dialog.setAttribute('aria-labelledby',heading.id);
 const list=el('ul');
 for(const line of lines)list.append(el('li',line));
 const actions=el('div',null,'p-live-leave-actions');
 const cancel=button(TMTI18n.t('Annuler'),()=>dialog.close());
 const confirmChoice=button(actionLabel,()=>{
  dialog.close();
  onConfirm();
 },'primary');
 actions.append(cancel,confirmChoice);
 dialog.append(heading,list,el('p',description),actions);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);
 dialog.showModal();
 cancel.focus();
}
function confirmLiveLock(){
 const room=active,snapshot=room.liveSnapshot,credentials=room.liveRoom;
 if(!credentials||!liveChoicesAvailable(room)||room.liveBusy||room.liveOwnLocked||room.liveRevealing)return;
 const phase=room.state.phase;
 const roster=phase==='accept'?room.away:room.own;
 const picks=snapshot.selected.slice();
 if(picks.length!==(phase==='offer'?2:1)||phase==='done')return;
 confirmPairingAction(
  TMTI18n.t('Verrouiller ce choix ?'),
  TMTI18n.t('Le choix est définitif pour cette étape. Les cartes seront révélées après la validation des deux équipes.'),
  picks.map(i=>name(roster[i])),
  TMTI18n.t('Verrouiller mon choix'),
  ()=>{
   const next=room.liveSnapshot;
   if(active===room&&room.liveRoom===credentials&&liveChoicesAvailable(room)&&next?.step===snapshot.step&&
     !room.liveOwnLocked&&next.selected.length===picks.length&&picks.every((i,index)=>next.selected[index]===i)){
    sendLiveAction('lock',picks);
   }
  }
 );
}

function confirmRound(){const s=active.state,add=PairingRules.resolve(active.n,s);const lines=add.map(([i,j])=>name(active.own[i])+TMTI18n.t(" contre ")+name(active.away[j])+(active.liveRoom?.guest?'':' · '+(score(i,j)||TMTI18n.t('n.c.'))));const left=active.n-s.matches.length;const explanation=left===3?TMTI18n.t("Les deux attaquants refusés s’affrontent."):left===4?TMTI18n.t("Chaque attaquant refusé affronte le joueur adverse non proposé."):TMTI18n.t("Les attaquants refusés réintègrent le pool pour le cycle suivant.");clearSelectionToast();
 confirmPairingAction(TMTI18n.t("Valider l’appariement ?"),explanation,lines,TMTI18n.t("Valider l’appariement"),()=>{
 if(!isOpen()||active.state!==s||!valid())return;
 const notifications=add.flatMap(([i,j])=>{const range=score(i,j),kind=bandKind(range);return kind?[{i,kind,confirmed:true,detail:name(active.away[j])+' · '+range+TMTI18n.t(" · Appariement validé")}]:[];});
 snapshot();const matches=[...s.matches,...add];active.state={...fresh(),matches,phase:matches.length===active.n?'done':'def'};persist();updateAdvice(true);showSelectionToast(notifications);
 });
}
function validate(){if(matrixHolding||!valid())return;clearSelectionToast();const s=active.state;if(s.phase==='accept'){confirmRound();return;}snapshot();delete s.truckNotice;delete s.basherNotice;s.phase=s.phase==='def'?'offer':'accept';persist();updateAdvice(true);}
function results(){const s=active.state,box=el('details',null,'p-results');box.open=s.phase==='done';box.append(el('summary',s.matches.length+' / '+active.n+TMTI18n.t(" matchs validés")));let lo=0,hi=0,known=0;for(const [matchIndex,[i,j]] of s.matches.entries()){const v=score(i,j),index=labels.indexOf(v),row=el('div',null,'p-result');if(index>=0){lo+=estimateBounds[index][0];hi+=estimateBounds[index][1];known++;}const resultScore=el('span',v||'…',(color(v)||'')+' p-result-score');if(!v){resultScore.title=TMTI18n.t(active.liveRoom?.guest?'Matrice indisponible':'Estimation non renseignée');resultScore.setAttribute('aria-label',resultScore.title);}const own=active.own[i],away=active.away[j],ownSide=el('div',null,'p-result-own'),awaySide=el('div',null,'p-result-away');
 ownSide.append(iconFor(own),el('span',name(own)));
 awaySide.append(el('span',name(away)),iconFor(away));
 row.append(el('h4','– '+TMTI18n.t('Match')+' '+(matchIndex+1)+' –','p-result-number'),ownSide,el('span','VS','p-result-versus'),awaySide,...(active.liveRoom?.guest?[]:[resultScore]));box.append(row);}if(s.matches.length&&!active.liveRoom?.guest)box.append(el('p',known===s.matches.length?TMTI18n.t("Somme des fourchettes : ")+lo+'–'+hi+' / '+(20*active.n):TMTI18n.t("Total non calculable : estimation(s) manquante(s)."),'p-footnote'));return box;}
function pairingHistory(open) {
 const {own,away,ownName,awayName,state,history,liveSnapshot,liveRoom}=active;
 const panel=el('details',null,'p-results p-pairing-history');
 panel.open=!!open;
 panel.append(el('summary',TMTI18n.t("Historique de l’appariement")));
 const list=el('ol');
 const duel=([i,j])=>name(own[i])+TMTI18n.t(" contre ")+name(away[j]);
 const teamLine=(team,roster,choices)=>team+' · '+choices.map(i=>name(roster[i])).join(', ');
 const stage=(title,lines)=>{
  const item=el('li'),details=el('ul');
  item.append(el('strong',TMTI18n.t(title)),details);
  for(const line of lines)details.append(el('li',line));
  list.append(item);
 };
 let offers=null;
 function describe(reveal,matches) {
  if(reveal.phase==='def'){
   offers=null;
   stage("Défenseurs révélés",[teamLine(ownName,own,reveal.a),teamLine(awayName,away,reveal.b)]);
  }else if(reveal.phase==='offer'){
   offers=reveal;
   stage("Attaquants proposés",[teamLine(ownName,own,reveal.a),teamLine(awayName,away,reveal.b)]);
  }else if(reveal.phase==='accept'&&matches.length){
   stage("Duels retenus",matches.map(duel));
   if(offers){
    const returnedOwn=offers.a.filter(i=>!matches.some(([paired])=>paired===i));
    const returnedAway=offers.b.filter(j=>!matches.some(([,paired])=>paired===j));
    const returned=[];
    if(returnedOwn.length)returned.push(teamLine(ownName,own,returnedOwn));
    if(returnedAway.length)returned.push(teamLine(awayName,away,returnedAway));
    if(returned.length)stage("Retour au pool",returned);
   }
   offers=null;
  }
 }
 if(liveRoom){
  const events=liveSnapshot?.revealHistory??[];
  const flip=liveRoom.seat===2;
  for(const {reveal,matches} of events){
   describe(flip?{phase:reveal.phase,a:reveal.b,b:reveal.a}:reveal,
    (matches??[]).map(([a,b])=>flip?[b,a]:[a,b]));
  }
  if(events.length!==(liveSnapshot?.step??0)||!events.length){
   panel.append(el('p',TMTI18n.t("Les étapes antérieures à l’enregistrement de l’historique sont indisponibles."),'p-footnote'));
  }
 }else{
  history.forEach((entry,index)=>{
   const next=history[index+1]??state;
   describe({
    phase:entry.phase,
    a:entry.phase==='def'?[entry.d]:entry.ours,
    b:entry.phase==='def'?[entry.e]:entry.theirs
   },next.matches.slice(entry.matches.length));
  });
 }
 panel.append(list);
 return panel;
}
function matrixPlayerName(player,side,guest){
 if(!guest){
  const label=livePreviewName(player,side);
  let tap=null;
  label.addEventListener('pointerdown',event=>{
   if(!matrixHolding||event.pointerType!=='touch'||event.isPrimary)return;
   event.preventDefault();
   tap={id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  label.addEventListener('pointercancel',event=>{if(tap?.id===event.pointerId)tap=null;});
  label.addEventListener('pointerup',event=>{
   if(tap?.id!==event.pointerId)return;
   const distance=Math.hypot(event.clientX-tap.x,event.clientY-tap.y);
   tap=null;
   if(matrixHolding&&distance<=10){
    event.preventDefault();
    label.click();
   }
  });
  return label;
 }
 const label=person(player);
 label.disabled=true;
 label.onclick=null;
 return label;
}
function matrixPanel(){const guest=!!active.liveRoom?.guest;const panel=el('aside',null,guest?'p-matrix-panel p-guest-matrix':'p-matrix-panel'),h=el('div',null,'p-matrix-heading');h.append(el('h3',TMTI18n.t("Matrice de l’équipe")),el('span',guest?TMTI18n.t("Matrice indisponible"):localDemo?TMTI18n.t("Démonstration · données locales"):online?TMTI18n.t("Synchronisation automatique"):TMTI18n.t("Hors ligne · données locales"),'p-sync'));panel.dataset.size=String(active.n);panel.style.setProperty('--matrix-rows',String(active.own.length+1));panel.append(h,el('p',active.ownName+' / '+active.awayName,'p-footnote'));const wrap=el('div',null,'p-matrix-wrap matrix-scroll'),tbl=el('table',null,'p-matrix');wrap.setAttribute('role','region');wrap.setAttribute('aria-label',TMTI18n.t("Matrice des estimations, adversaires en colonnes"));tbl.setAttribute('aria-label',TMTI18n.t("Matrice de l’équipe — estimations"));tbl.style.setProperty('--cols',active.away.length+1);const header=el('tr');header.append(el('th',''));const a=remaining('own'),b=remaining('away');for(let j=0;j<active.away.length;j++){const th=el('th');th.scope='col';th.append(matrixPlayerName(active.away[j],'away',guest));if(!b.includes(j))th.classList.add('p-paired');header.append(th)}const thead=el('thead');thead.append(header);tbl.append(thead);const body=el('tbody');for(let i=0;i<active.own.length;i++){const tr=el('tr'),th=el('th');th.scope='row';th.append(matrixPlayerName(active.own[i],'own',guest));if(!a.includes(i))th.classList.add('p-paired');tr.append(th);for(let j=0;j<active.away.length;j++){const v=score(i,j),needed=a.includes(i)&&b.includes(j),paired=active.state.matches.some(m=>m[0]===i&&m[1]===j);const td=el('td',guest?'':v||'…',color(v)|| (v?'legacy':'empty'));if(!needed)td.classList.add('p-paired');if(!guest&&needed&&!labels.includes(v))td.classList.add('p-missing');if(!guest)markCaptainEstimate(td,active.m.id,active.own[i].id,active.away[j].id);if(paired){td.classList.add('p-confirmed');td.append(el('span','✓','p-matrix-check'))}td.title=name(active.own[i])+' / '+name(active.away[j])+': '+(v||TMTI18n.t('Estimation non renseignée'))+(v&&!labels.includes(v)?TMTI18n.t(" (ancienne fourchette)"):'');if(guest)td.removeAttribute('title');else if(!v)td.setAttribute('aria-label',td.title);if(!guest&&needed&&!paired)wireMissingEstimate(td,active.m,active.own[i],active.away[j]);tr.append(td)}body.append(tr)}tbl.append(body);wrap.append(tbl);panel.append(wrap);if(!guest)panel.append(el('p',TMTI18n.t("Contour rouge : estimation à actualiser. ✓ : match validé. Survole un pseudo pour lire sa liste d’armée, ou clique pour ouvrir la fiche."),'p-footnote'));return panel;}
let layoutRequest=0;
// R01 card captions: one responsive font for the entire board, including
// factions not present in the current roster. No per-faction shrinking.
function factionLines(full,room,ctx){
 const width=t=>{const m=ctx.measureText(t);return Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight);};
 if(width(full)<=room)return [full];
 const words=full.split(/\s+/);let lines=[full],best=Infinity;
 for(let i=1;i<words.length;i++){
   const a=words.slice(0,i).join(' '),b=words.slice(i).join(' '),w=Math.max(width(a),width(b));
   if(w<best){best=w;lines=[a,b];}
 }
 return lines;
}
function fitFactionCaptions(cards,base,ctx,mobile){
 const entries=cards.map(card=>({card,caption:card.querySelector('.p-code')})).filter(x=>x.caption);
 if(!entries.length)return;
 for(const {caption} of entries){
   if(!caption.dataset.fullFaction)caption.dataset.fullFaction=caption.textContent.trim();
   caption.style.setProperty('--caption-band',2.08*base+'px');
   caption.style.setProperty('--caption-shift','0px');
 }
 const style=getComputedStyle(entries[0].caption),family=style.fontFamily,weight=style.fontWeight;
 // Reserve space inside the decorative frame, not merely inside the card box.
 const room=Math.max(1,Math.min(...entries.map(({card,caption})=>Math.min(caption.clientWidth,card.getBoundingClientRect().width-2*Math.max(5,Math.min(8,card.clientWidth*.065)))-1)));
 const bounds=({card,caption})=>{const c=card.getBoundingClientRect(),b=caption.getBoundingClientRect();return {top:b.top+1,bottom:c.bottom-(mobile?3:4)};};
 const height=Math.max(1,Math.min(...entries.map(e=>{const b=bounds(e);return b.bottom-b.top-3;})));
 const all=[...new Set([...factions,...entries.map(({caption})=>caption.dataset.fullFaction)])];
 const font=s=>{ctx.font=`${weight} ${s}px ${family}`;};
 const fits=s=>{font(s);return all.every(full=>{
   const lines=factionLines(full,room,ctx),ms=lines.map(t=>ctx.measureText(t));
   const inkHeight=ms[0].actualBoundingBoxAscent+ms[ms.length-1].actualBoundingBoxDescent+(ms.length-1)*s;
   return ms.every(m=>Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)<=room)&&inkHeight<=height;
 });};
 let size=Math.floor((base+2)*10)/10;
 while(size>.5&&!fits(size))size=Math.round((size-.1)*10)/10;
 font(size);
 for(const {card,caption} of entries){
   const lines=factionLines(caption.dataset.fullFaction,room,ctx);
   caption.style.setProperty('font-size',size+'px','important');
   if(caption.dataset.lines!==lines.join('\n')||!caption.querySelector('.p-faction-baseline')){
     caption.replaceChildren(...lines.map(line=>{const span=el('span',line,'p-faction-line'),marker=el('i',null,'p-faction-baseline');marker.setAttribute('aria-hidden','true');span.append(marker);return span;}));
     caption.dataset.lines=lines.join('\n');
   }
   // Use actual glyph ascent/descent, rather than centering CSS line boxes.
   const nodes=[...caption.children],ink=nodes.map((node,i)=>{
     const baseline=node.lastElementChild.getBoundingClientRect().top,m=ctx.measureText(lines[i]);
     return {top:baseline-m.actualBoundingBoxAscent,bottom:baseline+m.actualBoundingBoxDescent};
   });
   const b=bounds({card,caption}),top=Math.min(...ink.map(x=>x.top)),bottom=Math.max(...ink.map(x=>x.bottom));
   caption.style.setProperty('--caption-shift',((b.top+b.bottom-top-bottom)/2)+'px');
 }
}
function spacePoolNames(board){
 const cards=[...board.querySelectorAll('.p-card')].filter(c=>c.clientWidth>0),mobile=phoneLayout();
 if(!cards.length)return;
 const minWidth=Math.min(...cards.map(c=>c.clientWidth));
 const base=mobile?Math.min(10,Math.max(7,minWidth*.17)):Math.min((innerWidth>=1024?Math.max(12,innerHeight*.012):12),Math.max(9,minWidth*.14));
 const size=Math.floor((base+(mobile?.5:1))*10)/10,ctx=document.createElement('canvas').getContext('2d');
 const sample=getComputedStyle(cards[0].querySelector('.p-name'));
 for(const card of cards){const nick=card.querySelector('.p-name');if(!nick)continue;const reserve=nick.querySelector('.captain-star')?2*(size*.85+3):0;const room=Math.max(1,card.clientWidth-2*Math.max(5,Math.min(8,card.clientWidth*.075)));const label=nick.dataset.nickname||nick.textContent.replace('★','');ctx.font=`${sample.fontWeight} ${size}px ${sample.fontFamily}`;const scale=Math.min(1,room/Math.max(1,ctx.measureText(label).width+reserve));nick.style.setProperty('font-size',size+'px','important');nick.style.transform='scaleX('+scale+')';}
 fitFactionCaptions(cards,Math.min(mobile?9:(innerWidth>=1024?Math.max(11,innerHeight*.011):10),Math.max(7,base*.95)),ctx,mobile);
}
function scheduleBoardLayout(){
 if(layoutRequest)return;
 layoutRequest=requestAnimationFrame(()=>{
   layoutRequest=0;
   const board=dlg.querySelector('.p-active-board');
   if(!board||dlg.hidden)return;
   if(phoneLayout()){const v=window.visualViewport,w=Math.min(board.clientWidth||innerWidth,v?.width||innerWidth),h=v?.height||innerHeight;const target=Math.floor(h*.125/1.5);board.style.setProperty("--phone-card",Math.max(28,Math.min(target,Math.floor((w-18-(active.n-1)*3)/active.n)))+"px");}
   fitDecisionAdvice(board);
   fitPhoneFocus(board);
   const topPool=board.querySelector('.p-pool.away'),bottomPool=board.querySelector('.p-pool.own');
   if(!topPool||!bottomPool)return;
   if(window.matchMedia('(min-width:1024px)').matches&&!phoneLayout()){
     const compactLive=active.liveDemo&&document.body.classList.contains('workspace-focused')&&innerHeight<=780;
     const extra=compactLive?4:0;
     const setWidth=width=>board.style.setProperty('--card-width',width+'px',compactLive?'important':'');
     if(innerHeight>=601){
       // D16: target 14% of the usable viewport in height, then fit the actual
       // common board geometry. No per-mode or per-phase hard-coded reservation.
       const available=Math.min(innerWidth*14/15,innerWidth-96);
       const horizontal=Math.floor((available-16-(active.n-1)*10)/active.n);
       const lane=board.querySelector('.p-lane'),lc=lane&&getComputedStyle(lane);
       const tracks=lc?.gridTemplateColumns.split(/\s+/).map(parseFloat)||[];
       const laneRoom=tracks.length===4?Math.floor(Math.min(tracks[0],tracks[2],tracks[3])):Math.floor((available*.44-96)/3);
       const target=Math.max(32,Math.min(Math.ceil(innerHeight*.14/1.5)+extra,horizontal,laneRoom));
       const parts=['.p-pool.away','.p-team-edge.away','.p-layout','.p-team-edge.own','.p-pool.own','.p-bottom-dock'].map(sel=>board.querySelector(sel));
       const bc=getComputedStyle(board),gap=parseFloat(bc.rowGap)||0;
       const chrome=(parseFloat(bc.paddingTop)||0)+(parseFloat(bc.paddingBottom)||0);
       const outer=e=>{const c=getComputedStyle(e);return e.getBoundingClientRect().height+(parseFloat(c.marginTop)||0)+(parseFloat(c.marginBottom)||0);};
       const needed=()=>chrome+gap*(parts.length-1)+parts.reduce((sum,e)=>sum+(e?outer(e):0),0);
       const sizeKey=[innerWidth,innerHeight,document.body.classList.contains('workspace-focused'),active.n,extra].join(':');
       const locked=active.r69CardKey===sizeKey&&Number.isFinite(active.r69CardWidth);
       let width=locked?active.r69CardWidth:target;
       setWidth(width);
       // Shrink only where the actual board cannot fit, keeping matrix minimums
       // and every control intact. Very short viewports may scroll rather than clip.
       while(!locked&&width>32&&needed()>innerHeight-2){
         width=Math.max(32,width-Math.max(1,Math.ceil((needed()-innerHeight+2)/6)));
         setWidth(width);
       }
       active.r69CardKey=sizeKey;active.r69CardWidth=width;board.dataset.d16Fit=needed()<=innerHeight-2?'fit':'scroll';
     }else{
     const focused=document.body.classList.contains('workspace-focused');
     // Preserve one row of cards, including the 10px gaps and 6px side margins.
     const horizontal=Math.floor((board.clientWidth-24-12-(active.n-1)*10)/active.n);
     // Stable sizing per viewport, never per phase or recommendation text.
     const center=board.querySelector('.p-center');
     const laneRoom=Math.floor(((center?.clientWidth||board.clientWidth/2)-66)/3);
     const vertical=focused?Math.floor((window.innerHeight-390)/6):Math.round(window.innerHeight*.13);
     const compactTarget=compactLive?Math.floor(Math.min(60,innerHeight*.105)):vertical;
     const target=Math.max(32,Math.min(focused?126:138,compactTarget+extra,horizontal,laneRoom));
     const sizeKey=['short',innerWidth,innerHeight,focused,active.n,extra].join(':');
     const locked=active.r69CardKey===sizeKey&&Number.isFinite(active.r69CardWidth);
     setWidth(locked?active.r69CardWidth:target);
     if(focused&&!locked){
       const layout=board.querySelector('.p-layout');
       // Fit the whole centre, not just its visible scroll viewport. Keep a safe scroll fallback if the viewport is unusually short.
       let width=target;
       for(let i=0;i<30&&layout&&center;i++){
         const decision=center.querySelector('.p-decision'),edge=board.querySelector('.p-team-edge.own');
         const overlap=compactLive&&decision&&edge?decision.getBoundingClientRect().bottom-edge.getBoundingClientRect().top+3:0;
         const overflow=Math.max(overlap,layout.scrollHeight-layout.clientHeight,center.scrollHeight-center.clientHeight,board.scrollHeight-board.clientHeight);
         if(overflow<=1||width<=32)break;
         width=Math.max(32,width-Math.max(1,Math.ceil(overflow/6)));
         setWidth(width);
       }
       active.r69CardKey=sizeKey;active.r69CardWidth=width;
     }
     }
   }
   if(document.body.classList.contains('workspace-focused')&&window.matchMedia('(orientation:landscape) and (any-pointer:coarse) and (max-width:950px) and (max-height:600px)').matches){
     const ref=topPool.querySelector('.p-card')||bottomPool.querySelector('.p-card');
     if(ref){board.style.setProperty('--landscape-slot-width',ref.offsetWidth+'px');board.style.setProperty('--landscape-slot-height',ref.offsetHeight+'px');}
   }
   spacePoolNames(board);
   updateMatrixLayout();
 });
}
window.addEventListener('resize',()=>{
 if(!isOpen())return;
 dlg.style.removeProperty('min-height');active.hintSizeKey=null;active.hintHeight=0;
 const board=dlg.querySelector('.p-active-board');if(board){board.style.removeProperty('--advice-reserve');spacePoolNames(board);}
 scheduleBoardLayout();
});

function cycleProgress(n,s){
 const count=n===8?3:n<=4?1:2,done=s.phase==='done',cycle=done?count:Math.min(count,Math.floor(s.matches.length/2)+1),phase=done?3:['def','offer','accept'].indexOf(s.phase),labels=[TMTI18n.t("Défenseurs"),TMTI18n.t("Attaquants"),TMTI18n.t("Appariement")],completed=done?count*3:(cycle-1)*3+phase;
 const box=el('div',null,'p-cycle-progress p-timeline');box.setAttribute('role','progressbar');box.setAttribute('aria-label',TMTI18n.t("Progression de l’appariement"));box.setAttribute('aria-valuemin','0');box.setAttribute('aria-valuemax',String(count*3));box.setAttribute('aria-valuenow',String(completed));
 // Compact cycle indicator; accessible progress label is preserved.
 const track=el('div',null,'p-cycle-track'),icons=["<g transform=\"translate(1.5 1.5) scale(0.041015625)\" fill=\"currentColor\"><path d=\"M256 0c4.6 0 9.2 1 13.4 2.9L457.7 82.8c22 9.3 38.4 31 38.3 57.2c-.5 99.2-41.3 280.7-213.6 363.2c-16.7 8-36.1 8-52.8 0C57.3 420.7 16.5 239.2 16 140c-.1-26.2 16.3-47.9 38.3-57.2L242.7 2.9C246.8 1 251.4 0 256 0zm0 66.8l0 378.1C394 378 431.1 230.1 432 141.4L256 66.8s0 0 0 0z\"/></g>", "<g transform=\"translate(12 12) rotate(-42) scale(.94) translate(-12 -12)\"><path d=\"M12 1 15 5 14 14 18 14 18 16 13.5 16 13.5 20.5 15 21.5 12 23 9 21.5 10.5 20.5 10.5 16 6 16 6 14 10 14 9 5Z\" fill=\"var(--step-paper,#eee6d4)\" stroke=\"var(--step-paper,#eee6d4)\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><path d=\"M12 1 15 5 14 14 18 14 18 16 13.5 16 13.5 20.5 15 21.5 12 23 9 21.5 10.5 20.5 10.5 16 6 16 6 14 10 14 9 5Z\" fill=\"currentColor\" stroke-linejoin=\"round\"/><path d=\"M12 5V12.5\" fill=\"none\" stroke=\"var(--step-paper,#eee6d4)\" stroke-width=\".75\" stroke-linecap=\"round\"/></g><g transform=\"translate(12 12) rotate(42) scale(.94) translate(-12 -12)\"><path d=\"M12 1 15 5 14 14 18 14 18 16 13.5 16 13.5 20.5 15 21.5 12 23 9 21.5 10.5 20.5 10.5 16 6 16 6 14 10 14 9 5Z\" fill=\"var(--step-paper,#eee6d4)\" stroke=\"var(--step-paper,#eee6d4)\" stroke-width=\"2.6\" stroke-linejoin=\"round\"/><path d=\"M12 1 15 5 14 14 18 14 18 16 13.5 16 13.5 20.5 15 21.5 12 23 9 21.5 10.5 20.5 10.5 16 6 16 6 14 10 14 9 5Z\" fill=\"currentColor\" stroke-linejoin=\"round\"/><path d=\"M12 5V12.5\" fill=\"none\" stroke=\"var(--step-paper,#eee6d4)\" stroke-width=\".75\" stroke-linecap=\"round\"/></g>", "<g transform=\"translate(1.5 3.5999999999999996) scale(0.0328125)\" fill=\"currentColor\"><path d=\"M323.4 85.2l-96.8 78.4c-16.1 13-19.2 36.4-7 53.1c12.9 17.8 38 21.3 55.3 7.8l99.3-77.2c7-5.4 17-4.2 22.5 2.8s4.2 17-2.8 22.5l-20.9 16.2L512 316.8 512 128l-.7 0-3.9-2.5L434.8 79c-15.3-9.8-33.2-15-51.4-15c-21.8 0-43 7.5-60 21.2zm22.8 124.4l-51.7 40.2C263 274.4 217.3 268 193.7 235.6c-22.2-30.5-16.6-73.1 12.7-96.8l83.2-67.3c-11.6-4.9-24.1-7.4-36.8-7.4C234 64 215.7 69.6 200 80l-72 48 0 224 28.2 0 91.4 83.4c19.6 17.9 49.9 16.5 67.8-3.1c5.5-6.1 9.2-13.2 11.1-20.6l17 15.6c19.5 17.9 49.9 16.6 67.8-2.9c4.5-4.9 7.8-10.6 9.9-16.5c19.4 13 45.8 10.3 62.1-7.5c17.9-19.5 16.6-49.9-2.9-67.8l-134.2-123zM16 128c-8.8 0-16 7.2-16 16L0 352c0 17.7 14.3 32 32 32l32 0c17.7 0 32-14.3 32-32l0-224-80 0zM48 320a16 16 0 1 1 0 32 16 16 0 1 1 0-32zM544 128l0 224c0 17.7 14.3 32 32 32l32 0c17.7 0 32-14.3 32-32l0-208c0-8.8-7.2-16-16-16l-80 0zm32 208a16 16 0 1 1 32 0 16 16 0 1 1 -32 0z\"/></g>"];
 for(let c=0;c<count;c++){const group=el('div',null,'p-cycle-group'+(c+1===cycle&&!done?' current':''));group.append(el('small',TMTI18n.t("Cycle ")+(c+1)));const row=el('div',null,'p-cycle-icons');labels.forEach((label,i)=>{const index=c*3+i,state=index<completed?'past':index===completed&&!done?'current':'future';const cell=el('span',null,'p-cycle-icon '+state);cell.title=label;cell.setAttribute('aria-label',label+' '+(state==='past'?TMTI18n.t("validé"):state==='current'?TMTI18n.t("en cours"):TMTI18n.t("à venir")));if(state==='current')cell.setAttribute('aria-current','step');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add("p-icon-mobile");svg.innerHTML=icons[i];const desktop=svg.cloneNode(false);desktop.classList.remove("p-icon-mobile");desktop.classList.add("p-icon-desktop");const old=document.createElementNS(svg.namespaceURI,"path");old.setAttribute("d",["M12 2 3 6v6c0 5 5 9 9 10 4-1 9-5 9-10V6z","M3 3l7 7m4 4 7 7M21 3l-7 7m-4 4-7 7M3 7l4-4m10 18 4-4M17 3l4 4M3 17l4 4","M2 12l5-5 5 3 5-3 5 5-5 7-5-3-5 3z M9 13l3 3 3-3"][i]);old.setAttribute("fill","none");old.setAttribute("stroke","currentColor");old.setAttribute("stroke-width","1.8");old.setAttribute("stroke-linejoin","round");old.setAttribute("stroke-linecap","round");desktop.append(old);cell.append(desktop,svg,el('small',[TMTI18n.t("Déf."),TMTI18n.t("Att."),TMTI18n.t("App.")][i]));row.append(cell);if(i<2)row.append(el('i',null,'p-cycle-connector'+(index<completed?' past':'')));});group.append(row);track.append(group);}
 box.append(track,el('div',done?TMTI18n.t("Appariement terminé"):labels[phase],'p-cycle-status'));return box;
}
function syncPairingFocus(){const focused=document.body.classList.contains('workspace-focused');for(const b of dlg.querySelectorAll('.p-focus')){b.setAttribute('aria-pressed',String(focused));b.querySelector('span').textContent=focused?TMTI18n.t("Quitter le plein écran"):TMTI18n.t("Plein écran");const label=TMTI18n.t(focused?"Quitter le plein écran":"Plein écran");if(focused&&b.classList.contains('p-focus-exit'))b.removeAttribute('title');else b.title=label;b.setAttribute('aria-label',label);b.querySelector('path').setAttribute('d',focused?'M5 5l10 10M15 5L5 15':'M2 8V2h6m4 0h6v6m0 4v6h-6m-4 0H2v-6');}}
function setPairingFocus(focused){releaseMatrix();document.body.classList.toggle('workspace-focused',focused);dlg.style.removeProperty('min-height');if(active){active.hintSizeKey=null;active.hintHeight=0;}dlg.querySelector('.p-active-board')?.style.removeProperty('--advice-reserve');if(isOpen())render();syncPairingFocus();syncWorkspaceFocus();scheduleBoardLayout();if(phoneLayout()){window.scrollTo(0,0);return;}requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!focused){window.scrollTo({top:0,behavior:'instant'});return;}const board=dlg.querySelector('.p-active-board');if(!board)return;const a=board.querySelector('.p-pool.away'),z=board.querySelector('.p-pool.own');if(!a||!z)return;const top=a.getBoundingClientRect().top+window.scrollY,bottom=z.getBoundingClientRect().bottom+window.scrollY;const start=board.querySelector('.p-live-focus-toggle')?board.getBoundingClientRect().top+window.scrollY:top;const span=bottom-start;window.scrollTo({top:Math.max(0,span<=window.innerHeight?start-(window.innerHeight-span)/2:start-8),behavior:'instant'});scheduleBoardLayout();}));}
function pairingFocusButton(){const b=button('',()=>setPairingFocus(!document.body.classList.contains('workspace-focused')),'p-focus');b.type='button';const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 20 20');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M2 8V2h6m4 0h6v6m0 4v6h-6m-4 0H2v-6');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.6');svg.append(path);b.append(svg,el('span',TMTI18n.t("Plein écran")));return b;}
function exitPairingFocus(){
 if(!isOpen()||!document.body.classList.contains('workspace-focused'))return false;
 setPairingFocus(false);
 dlg.querySelector('.p-pairing-toolbar .p-focus')?.focus({preventScroll:true});
 return true;
}
const phoneLayout=()=>matchMedia('(max-width:700px), (any-pointer:coarse) and (max-width:950px) and (max-height:600px)').matches;
let guideReserve=0;
function setGuideReserve(px){const n=Math.max(0,Math.round(px||0));if(n===guideReserve)return;guideReserve=n;if(isOpen())scheduleBoardLayout();}
function fitPhoneFocus(board){
 const focused=phoneLayout()&&document.body.classList.contains('workspace-focused');
 const keys=['--focus-x','--focus-y','--focus-w','--focus-h','--focus-scale','--focus-dock',...['top','right','bottom','left'].map(k=>'--focus-safe-'+k)];
 if(!focused){for(const k of keys)board.style.removeProperty(k);return;}
 const v=window.visualViewport,w=v?.width||innerWidth,fullH=v?.height||innerHeight;
 const landscape=w>fullH, reserve=!landscape?Math.min(guideReserve,Math.max(0,fullH-180)):0,h=fullH-reserve,computed=getComputedStyle(board);
 const safe=Object.fromEntries(['top','right','bottom','left'].map(k=>[k,Math.max(0,parseFloat(computed.getPropertyValue('--tmt-safe-'+k))||0)]));
 // Reserve the actual safe-area pixels even when the board is scaled down.
 // Do not assume the browser chrome will hide or use screen.height.
 const minH=landscape?360:600,usableH=Math.max(1,h-safe.top-safe.bottom);
 let scale=Math.min(1,usableH/minH);
 function applyScale(){
   for(const [k,val] of Object.entries({'--focus-x':(v?.offsetLeft||0)+'px','--focus-y':((v?.offsetTop||0)+reserve)+'px','--focus-w':w/scale+'px','--focus-h':h/scale+'px','--focus-scale':scale}))board.style.setProperty(k,val);
   for(const [k,val] of Object.entries(safe))board.style.setProperty('--focus-safe-'+k,val/scale+'px');
 }
 applyScale();
 // The CSS lanes use viewport-relative sizes. With safe areas or long advice,
 // measure the actual overlap and give the flex layout enough logical height.
 // Fit the already validated layout rather than hiding or reordering controls.
 if(!board.classList.contains('p-show-matrix'))for(let i=0;i<10;i++){
   const bottom=selector=>board.querySelector(selector)?.getBoundingClientRect().bottom;
   const top=selector=>board.querySelector(selector)?.getBoundingClientRect().top;
   // The allied team label sits BEFORE the pool. Reserve it explicitly, even
   // when asynchronously updated recommendations wrap onto additional lines.
   const overlaps=[['.p-pool.away','.p-lane.away'],['.p-lane.away','.p-lane.own'],['.p-lane.own','.p-decision'],['.p-decision .p-controls','.p-pool.own'],['.p-decision','.p-pool.own'],['.p-decision-hints','.p-pool.own'],['.p-pool.own','.p-bottom-dock'],[':scope.p-focus-completed > .p-controls','.p-bottom-dock']];
   if(!landscape)overlaps.push(['.p-decision','.p-team-edge.own'],['.p-decision-hints','.p-team-edge.own'],['.p-decision .p-controls','.p-team-edge.own'],['.p-team-edge.own','.p-pool.own']);
   const excess=Math.max(0,...overlaps.map(([a,b,gap=0])=>(bottom(a)??-Infinity)-(top(b)??Infinity)+gap));
   if(excess<=1)break;
   scale=Math.max(.2,scale*usableH/(usableH+excess+8));applyScale();
 }
 else {
   // The overlay must not change the scale already fitted to the board.
   const saved=Number(board.dataset.fitScale);
   if(saved>0&&saved<scale){scale=saved;applyScale();}
 }
 board.dataset.fitScale=String(scale);
 const dock=board.querySelector('.p-bottom-dock');if(dock)board.style.setProperty('--focus-dock',Math.max(1,board.offsetHeight-dock.offsetTop)+'px');
}
window.visualViewport?.addEventListener('resize',()=>{if(isOpen())scheduleBoardLayout();});
window.visualViewport?.addEventListener('scroll',()=>{if(isOpen())scheduleBoardLayout();});
function positionMatrix(board){const panel=board.querySelector('.p-matrix-panel'),dock=board.querySelector('.p-bottom-dock');if(!panel||!dock)return;
 const focused=document.body.classList.contains('workspace-focused');
 if(focused&&phoneLayout()){fitPhoneFocus(board);return;}
 const top=focused?0:6,bottom=Math.min(innerHeight,dock.getBoundingClientRect().top-(focused?0:6));
 panel.style.setProperty('--hold-top',Math.round(top)+'px');panel.style.setProperty('--hold-bottom',Math.max(0,Math.round(innerHeight-bottom))+'px');
}
function releaseMatrix(){if(!matrixHolding)return;matrixHolding=false;const board=dlg.querySelector('.p-active-board');board?.classList.remove('p-show-matrix');const b=board?.querySelector('.p-matrix-hold');b?.setAttribute('aria-pressed','false');if(renderPending){renderPending=false;render();}}
function matrixHoldButton(board){const b=button('',null,'p-matrix-hold');b.setAttribute('aria-label',TMTI18n.t("Afficher la matrice tant que le bouton est maintenu"));b.setAttribute('aria-pressed','false');
 b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M2 2h5v5H2zM9.5 2h5v5h-5zM17 2h5v5h-5zM2 9.5h5v5H2zM9.5 9.5h5v5h-5zM17 9.5h5v5h-5zM2 17h5v5H2zM9.5 17h5v5h-5zM17 17h5v5h-5z"/></svg><span><b></b><small></small></span>';b.querySelector('b').textContent=TMTI18n.t('MATRICE');b.querySelector('small').textContent=TMTI18n.t('Maintenir');
 if(active.liveRoom?.guest||!board.querySelector('.p-matrix-wrap')||livePreviewSpectator()){
  b.disabled=true;
  b.setAttribute('aria-label',TMTI18n.t('Matrice indisponible'));
  b.querySelector('small').textContent=TMTI18n.t('Indisponible');
  return b;
 }
 if(active.liveRoom){
  const room=active;
  const show=()=>{
   const open=!!room.liveMatrixOpen;
   board.classList.toggle('p-show-matrix',open);
   b.setAttribute('aria-pressed',String(open));
   b.setAttribute('aria-label',TMTI18n.t(open?'Masquer la matrice':'Afficher la matrice'));
   b.querySelector('small').textContent=TMTI18n.t(open?'Fermer':'Afficher');
   if(open)requestAnimationFrame(()=>{
    if(!board.isConnected||!room.liveMatrixOpen)return;
    positionMatrix(board);
    const wrap=board.querySelector('.p-matrix-wrap');
    if(wrap)fitMatrix(wrap);
   });
  };
  b.addEventListener('click',()=>{room.liveMatrixOpen=!room.liveMatrixOpen;show();});
  show();
  return b;
 }
 function show(){if(!phoneLayout()||!isOpen()||matrixHolding)return;matrixHolding=true;board.classList.add('p-show-matrix');b.setAttribute('aria-pressed','true');positionMatrix(board);requestAnimationFrame(()=>{const w=board.querySelector('.p-matrix-wrap');if(matrixHolding&&w)fitMatrix(w);});}
 b.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}show();});
 let holdingPointer=null;
 b.addEventListener('pointerdown',event=>{if(event.button===0&&event.isPrimary)holdingPointer=event.pointerId;});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,event=>{
  if(holdingPointer!==event.pointerId)return;
  holdingPointer=null;
  releaseMatrix();
 });
 b.addEventListener('blur',()=>{if(holdingPointer===null)releaseMatrix();});
 for(const type of ['contextmenu','selectstart','dragstart'])b.addEventListener(type,e=>e.preventDefault());
 b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();show();}});b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();releaseMatrix();}});
 return b;
}
window.addEventListener('blur',releaseMatrix);window.addEventListener('resize',releaseMatrix);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseMatrix();});document.addEventListener('keydown',e=>{if(e.key==='Escape')releaseMatrix();});

function realLiveEnabled(){
 return !localDemo&&!dynamicDemo&&prodHost()&&!!active?.m&&[6,8].includes(active.n)&&active.n===active.away.length;
}
function livePreviewEnabled(){
 return inWorkspace()&&([3,6,8].includes(offlineDemoSize)||realLiveEnabled());
}
function livePreviewSpectator(){
 return !!offlineDemoSize&&livePreviewEnabled()&&new URLSearchParams(location.search).get('live-pairing-role')==='spectator';
}
function livePreviewGlyph(state,label,size='small'){
 const connected=state==='ready';
 const icon=el('span',null,'r39-legend-symbol p-live-presence p-live-presence-'+size);
 icon.dataset.connected=String(connected);
 icon.setAttribute('role','img');
 icon.setAttribute('aria-label',label);
 icon.title=label;
 icon.dataset.connectionState=state;
 const indicator=new R02Motion.Indicator(state==='waiting'?'offline':state,0);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const paint=now=>{
  if(!icon.isConnected)return;
  R02Motion.draw(icon,indicator.sample(now,reduced.matches),R02SVGs);
  if(!reduced.matches)requestAnimationFrame(paint);
 };
 R02Motion.draw(icon,indicator.sample(0,true),R02SVGs);
 if(size==='team'&&state==='offline'&&!reduced.matches)requestAnimationFrame(paint);
 return icon;
}
function livePreviewName(player,side){
 const node=person(player);
 if(!livePreviewEnabled()||!active.liveWaiting)return node;
 const captainId=(side==='own')===(active.liveRoom?.seat!==2)?who()?.player_id:
  data?.members?.find(member=>member.team_id===context.away&&member.role==='captain')?.player_id??active[side][0]?.id;
 const connected=player.id===captainId&&(side==='own'||!!active.liveSnapshot?.present);
 const handle=node.querySelector('.index-handle');
 if(handle){
  handle.classList.add('p-live-player-presence');
  const label=TMTI18n.t(connected?"Présent dans la salle":"Absent de la salle");
  handle.append(livePreviewGlyph(connected?'ready':'offline',label));
 }
 return node;
}
function ensureLivePresenceStyle(){
 if(document.getElementById('tmtLivePresenceStyle'))return;
 const style=el('style');style.id='tmtLivePresenceStyle';
 style.textContent=`

 #pairingDialog .p-live-heading-controls{--p-live-header-h:var(--tmt-action-max,34px);}
 #pairingDialog .p-live-heading-row .p-summary:empty{display:none;}
 #pairingDialog .p-live-heading-row .p-head h2{display:flex;align-items:center;margin-block:0;}
 #pairingDialog .p-live-heading-controls{position:relative;display:flex;align-items:center;justify-content:flex-end;gap:8px;max-width:100%;margin-inline-start:auto;}
 #pairingDialog .p-live-heading-controls > :is(.p-focus,.p-live-toggle){margin:0!important;
  height:var(--p-live-header-h)!important;min-height:var(--p-live-header-h)!important;}
 @media(max-width:850px){
  #pairingDialog .p-live-heading-controls{width:100%;padding-block:2px;}
 }
 @media(max-width:480px){
  #pairingDialog .p-live-heading-controls > .p-focus{min-width:32px!important;padding-inline:6px!important;}
  #pairingDialog .p-live-heading-controls > .p-focus > span{display:none;}
 }
 #pairingDialog .p-live-heading-icon{width:var(--p-live-header-h,34px);height:var(--p-live-header-h,34px);object-fit:contain;vertical-align:middle;margin-inline-end:.4rem;}
 #pairingDialog :is(.p-live-toggle,.p-live-invitation-menu > summary){
  display:inline-flex!important;align-items:center;justify-content:center;gap:.45rem;white-space:nowrap;
  min-width:0;padding:3px 7px!important;
 }
 #pairingDialog .p-live-heading-controls :is(.p-live-toggle,.p-live-invitation-menu > summary){
  font:400 13px/1.2 "TMT Lato",Arial,sans-serif;background:#e8ddc7;color:var(--ink);
  border:1px solid #cdbb9e;border-bottom-color:#bca98b;border-radius:8px;
  box-shadow:0 2px 0 #d5c7b0,0 4px 7px #66503120;
 }
 #pairingDialog .p-live-heading-controls :is(.p-live-toggle,.p-live-invitation-menu > summary):focus-visible{
  outline:2px solid #826e46;outline-offset:3px;
 }
 #pairingDialog .p-live-track{display:block;position:relative;flex:0 0 34px;width:34px;height:17px;border-radius:20px;
  background:#674333;border:1px solid #a47755;box-shadow:inset 0 1px 3px #3c2616a0;}
 #pairingDialog .p-live-diamond{display:block;position:absolute;top:3px;left:4px;width:9px;height:9px;
  transform:rotate(45deg);border-radius:1px;border:1px solid #8e542d;background:#c78d61;transition:translate .18s ease, box-shadow .2s ease;}
 #pairingDialog .p-live-toggle[aria-checked=true] .p-live-diamond{translate:15px 0;}
 #pairingDialog .p-live-toggle[data-connected=true] .p-live-diamond{background:#98ec61;border-color:#509e36;box-shadow:0 0 4px 1px #b4ff76,0 0 9px 2px #67cf39;}
 #pairingDialog .p-live-focus-toggle{display:none!important;}

 html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board:has(>.p-live-focus-toggle){
  --live-toolbar-top:max(8px,var(--focus-safe-top,0px),env(safe-area-inset-top,0px));
  --live-toolbar-right:max(8px,var(--focus-safe-right,0px),env(safe-area-inset-right,0px));
  --live-toolbar-height:32px;
  --live-toolbar-gap:8px;
  padding-top:calc(var(--live-toolbar-top) + var(--live-toolbar-height) + 8px)!important;
 }
 html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board:has(>.p-live-focus-toggle) > :is(.p-live-focus-toggle,.p-focus-exit){
  position:absolute!important;z-index:55;top:var(--live-toolbar-top)!important;
  bottom:auto!important;margin:0!important;
  box-sizing:border-box!important;height:var(--live-toolbar-height)!important;
  min-height:var(--live-toolbar-height)!important;max-height:var(--live-toolbar-height)!important;
  align-items:center!important;justify-content:center!important;line-height:1!important;transform:none!important;translate:none!important;
  border-radius:7px!important;box-shadow:0 2px 3px #49351b30!important;
 }
 html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board:has(>.p-live-focus-toggle) > .p-focus-exit{
  right:var(--live-toolbar-right)!important;width:var(--live-toolbar-height)!important;
  min-width:var(--live-toolbar-height)!important;max-width:var(--live-toolbar-height)!important;
 }
 html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board > .p-live-focus-toggle{
  display:inline-flex!important;right:calc(var(--live-toolbar-right) + var(--live-toolbar-height) + var(--live-toolbar-gap))!important;
  max-width:calc(100% - var(--live-toolbar-right) - var(--live-toolbar-height) - var(--live-toolbar-gap) - 8px);
 }
 html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board:has(>.p-live-focus-toggle)>.p-mobile-focus-head{
  top:var(--live-toolbar-top)!important;height:var(--live-toolbar-height)!important;
 }
 html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board:has(>.p-live-focus-toggle) > .p-pool:is(.away,.own){
  width:min(100%,calc(var(--board-roster-count,8) * (var(--card-width,52px) + 10px) + 8px))!important;
 }
 @media(max-width:850px){
  html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board:has(>.p-live-focus-toggle) > .p-pool:is(.away,.own){width:100%!important;}
 }
 html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board:has(>.p-live-focus-toggle) > .p-pool:is(.away,.own) > .p-cards.p-centered-pool{
  width:100%!important;flex-wrap:nowrap!important;justify-content:safe center!important;overflow-x:auto!important;
 }
 #pairingDialog .p-live-invitation{flex:none;min-width:0;}
 #pairingDialog .p-live-invitation[hidden]{display:none!important;}
 #pairingDialog .p-live-invitation-menu{border:0;background:transparent;padding:0;margin:0;}
 #pairingDialog .p-live-invitation-menu > summary{
  cursor:pointer;height:var(--p-live-header-h);box-sizing:border-box;list-style:none;
 }
 #pairingDialog .p-live-invitation-menu summary::-webkit-details-marker{display:none;}
 #pairingDialog .p-live-invitation-menu summary::after{content:'';width:5px;height:5px;border-right:1px solid currentColor;border-bottom:1px solid currentColor;transform:translateY(-1px) rotate(45deg);}
 #pairingDialog .p-live-invitation-menu[open] summary::after{transform:translateY(1px) rotate(225deg);}
 #pairingDialog .p-live-invitation-panel{position:absolute;z-index:65;inset-inline-end:0;inset-block-start:calc(100% + 10px);
  width:480px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:10px;border:1px solid #c9b68f;border-radius:6px;
  background:#faf5e8;color:#403527;box-shadow:0 6px 16px #43331f30;}
 #pairingDialog .p-live-invitation-actions{display:flex;align-items:center;gap:8px;margin-top:6px;min-width:0;}
 #pairingDialog .p-live-invite-link{display:block;flex:1;min-width:0;padding:5px 7px;border:1px solid #d5c7aa;border-radius:4px;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#664923;background:#fffaf0;}
 #pairingDialog .p-live-invitation-actions button{flex:none;padding:5px 7px;}
 #pairingDialog .p-live-invitation-actions button{white-space:nowrap;}
 #pairingDialog .p-live-invitation-panel.p-live-join-panel{width:max-content;}
 #pairingDialog .p-live-join{animation:p-live-join-glow 1.8s ease-in-out infinite;}
 @keyframes p-live-join-glow{50%{box-shadow:0 0 0 2px #c39b45,0 0 12px #d6ae5a9c;}}
 #pairingDialog .p-live-toggle[data-waiting=true] .p-live-diamond{animation:p-live-wait-spin 1.6s ease-in-out infinite;}
 @keyframes p-live-wait-spin{from{transform:perspective(45px) rotateY(0deg) rotateZ(45deg);}to{transform:perspective(45px) rotateY(360deg) rotateZ(45deg);}}
 @media(prefers-reduced-motion:reduce){#pairingDialog :is(.p-live-join,.p-live-toggle[data-waiting=true] .p-live-diamond){animation:none;}}
 @media(min-width:1200px){#pairingDialog .p-live-invitation-menu{position:relative;}}
 #pairingDialog .p-live-cycle-preview{margin:0;line-height:1.25;overflow-wrap:anywhere;}
 #pairingDialog .p-live-decision .p-help:empty{display:none!important;}
 @media(min-width:1024px) and (max-height:780px){
  html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board .p-center .p-decision.p-validation-integrated.p-live-decision{
   gap:4px!important;padding:4px 6px!important;
  }
  html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board .p-center .p-decision.p-validation-integrated.p-live-decision > .p-decision-hints{
   height:auto!important;min-height:0!important;max-height:none!important;gap:2px!important;justify-content:center!important;
  }
  html body.workspace-focused[data-workspace-view=pairing] #pairingDialog .p-active-board .p-center .p-decision.p-validation-integrated.p-live-decision .p-controls button{
   height:auto!important;min-height:32px!important;max-height:none!important;
  }
 }

 .p-live-leave-dialog{max-width:min(27rem,calc(100% - 24px));}
 .p-live-leave-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:14px;}
 #pairingDialog .p-live-presence{display:inline-flex;align-items:center;justify-content:center;flex:none;vertical-align:middle;background:transparent!important;border:0!important;box-shadow:none!important;}
 #pairingDialog .p-live-presence svg{display:block;width:100%;height:100%;background:transparent!important;box-shadow:none!important;}
 #pairingDialog .p-live-presence-small{width:.68rem;height:.68rem;}
 #pairingDialog .p-live-presence-team{width:1.55rem;height:1.55rem;}
 #pairingDialog .p-live-presence-team[data-connected=true]{filter:drop-shadow(0 0 3px #68de49) drop-shadow(0 0 6px #8cf545);}
 #pairingDialog .p-live-presence[data-connection-state=waiting],#pairingDialog .p-live-presence-small[data-connected=false]{filter:grayscale(1);opacity:.68;}
 #pairingDialog .p-team-edge.away:has(.p-live-team-status){column-gap:4px!important;}
 #pairingDialog .p-live-player-presence{position:relative;}
 #pairingDialog .p-live-player-presence .p-live-presence{position:absolute;inset-inline-start:calc(100% + 1px);top:50%;transform:translateY(-50%);pointer-events:none;opacity:.76;}
 #pairingDialog .p-live-player-presence .p-live-presence[data-connected=false]{opacity:.44;}
 #pairingDialog .p-team-edge .p-live-team-status{position:relative;display:inline-flex;vertical-align:middle;margin-inline-start:0;}
 #pairingDialog .p-live-status-trigger{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;min-height:0!important;line-height:1!important;}
 #pairingDialog .p-live-status-panel{display:none;position:absolute;z-index:70;top:100%;left:50%;transform:translateX(-50%);
  min-width:190px;padding:8px;background:#faf5e8;color:#403527;border:1px solid #c9b68f;border-radius:6px;box-shadow:0 3px 9px #43331f30;text-align:left;}
 #pairingDialog .p-live-team-status:hover .p-live-status-panel,
 #pairingDialog .p-live-status-trigger[aria-expanded=true]+.p-live-status-panel{display:grid;gap:4px;}
 #pairingDialog .p-live-status-row{display:flex;align-items:center;gap:6px;}
 @media(max-width:700px){
  #pairingDialog .p-live-heading-controls{gap:4px;}
  #pairingDialog .p-live-heading-controls{font-size:11px;}
  #pairingDialog .p-live-focus-toggle{font-size:11px;}
  body.workspace-focused #pairingDialog .p-active-board:has(>.p-live-focus-toggle)>.p-mobile-focus-head{justify-content:flex-start!important;left:8px!important;right:auto!important;}
  body.workspace-focused #pairingDialog .p-active-board:has(>.p-live-focus-toggle)>.p-mobile-focus-head::before,
  body.workspace-focused #pairingDialog .p-active-board:has(>.p-live-focus-toggle)>.p-mobile-focus-head::after,
  body.workspace-focused #pairingDialog .p-active-board:has(>.p-live-focus-toggle)>.p-mobile-focus-head span{display:none!important;}
 }
 @media(prefers-reduced-motion:reduce){#pairingDialog .p-live-diamond{transition:none;}}
 `;
 document.head.append(style);
}
function ensureCenteredPoolStyle(){
 if(document.getElementById('tmtCenteredPoolStyle'))return;
 const style=el('style');style.id='tmtCenteredPoolStyle';
 style.textContent=`
 #pairingDialog .p-pool .p-cards.p-centered-pool{
  display:flex!important;justify-content:center;align-content:center;
  flex-wrap:wrap;width:100%;margin-inline:auto;
 }
 #pairingDialog .p-pool .p-centered-pool .p-card{
  flex:0 0 var(--card-width,52px);width:var(--card-width,52px);
 }
`;
 document.head.append(style);
}
function ensureLivePreviewStyle(){
 if(document.getElementById('tmtLiveCardStyle'))return;
 const style=el('style');style.id='tmtLiveCardStyle';
 style.textContent=`
 #pairingDialog .p-live-back{
  opacity:1!important;pointer-events:none;border:1px solid #ad8068;
  background:radial-gradient(ellipse at 50% 46%,#bc84694d,transparent 58%),
   repeating-linear-gradient(124deg,#2f17191c 0 2px,transparent 2px 6px),
   linear-gradient(146deg,#522626ee,#9a5d43df 54%,#421f25ef)!important;
  box-shadow:inset 0 0 0 2px #e6b69438,inset 0 0 9px #28131385,0 1px 3px #30201a66;
 }
 #pairingDialog .p-live-back.p-live-back-action{pointer-events:auto;cursor:pointer;}
 #pairingDialog .p-live-back.p-live-back-action:focus-visible{outline:2px solid #a68a51;outline-offset:2px;}
 #pairingDialog .p-live-seal{
  position:absolute;inset:8% 13%;display:block;min-width:0;
  background:center / contain no-repeat url("data:image/webp;base64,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");
  opacity:.72;filter:sepia(.26) saturate(.72);pointer-events:none;
 }`;
 document.head.append(style);
}
const liveStorageKey=(typeof prefix==='string'?prefix:'tmt-preview:')+'live-demo-room-v1';
const liveRecoveryKey=id=>liveStorageKey+':resume:'+id;
const liveRecentKey=size=>liveStorageKey+':recent:'+size;
function rememberLiveRoom(room,expiresAt){
 room.expiresAt=expiresAt??room.expiresAt;
 const json=JSON.stringify(room);
 try{sessionStorage.setItem(liveStorageKey,json);}catch{}
 if(!room.expiresAt)return;
 try{
  localStorage.setItem(liveRecoveryKey(room.id),json);
  localStorage.setItem(liveRecentKey(room.size??8),room.id);
 }catch{}
}
function savedLiveRoom(id,size){
 for(const [getStorage,key] of [[()=>localStorage,liveRecoveryKey(id)],[()=>sessionStorage,liveStorageKey]]){
  try{
   const storage=getStorage(),saved=JSON.parse(storage.getItem(key));
   if(saved?.id!==id||(saved.size??8)!==size||!saved.token)continue;
   if(saved.expiresAt&&Date.parse(saved.expiresAt)<=Date.now()){
    storage.removeItem(key);
    continue;
   }
   return saved;
  }catch{}
 }
 return null;
}
function forgetLiveRoom(room){
 if(!room)return;
 for(const [getStorage,key] of [[()=>localStorage,liveRecoveryKey(room.id)],[()=>sessionStorage,liveStorageKey]]){
  try{
   const storage=getStorage(),saved=JSON.parse(storage.getItem(key));
   if(saved?.id===room.id&&saved.token===room.token)storage.removeItem(key);
  }catch{}
 }
}
function recentLiveRoom(size){
 try{
  const id=localStorage.getItem(liveRecentKey(size));
  return id?savedLiveRoom(id,size):null;
 }catch{return null;}
}
function liveEntryAttempt(op,room){
 if(!['create','join'].includes(op))return null;
 const key=liveStorageKey+':attempt:'+(op==='create'?('create:'+room.n):('join:'+room.id));
 const getStorage=()=>op==='join'?localStorage:sessionStorage;
 let saved;
 try{saved=JSON.parse(getStorage().getItem(key));}catch{}
 if(saved?.invite===room.token&&saved?.until>Date.now())return {key,id:saved.id,getStorage};
 const id=crypto.randomUUID();
 try{getStorage().setItem(key,JSON.stringify({id,invite:room.token,until:Date.now()+120000}));}catch{}
 return {key,id,getStorage};
}
function realGuestRoute(){
 return !!offlineDemoSize&&new URLSearchParams(location.hash.slice(1)).get('real-guest')==='1';
}
function liveEntry(){
 const params=new URLSearchParams(location.hash.slice(1));
 return {id:params.get('live-room'),invite:params.get('live-invite')};
}
function liveAddress(id,invite=null,guest=realGuestRoute()){
 const url=new URL(location.href), params=new URLSearchParams({ 'offline-demo':String(guest?(active?.n??offlineDemoSize):offlineDemoSize),'live-room':id });
 if(guest)params.set('real-guest','1');
 if(invite)params.set('live-invite',invite);
 url.hash=params.toString();return url.href;
}
async function liveRequest(op,room=null,step=null,selection=null,attempt=null){
 const matchId=room?.matchId??(realLiveEnabled()?active.m.id:null);
 if(matchId){
  try{
   return await api('rpc/tmt_live_match','POST',{op,matchup_id:matchId,room_id:room?.id??null,expected_step:step,selection});
  }catch(error){
   if(error?.code==='P0002')error.closed=true;
   throw error;
  }
 }
 const guest=room?.realGuest||realGuestRoute();
 const response=await fetch(BASE+'/rest/v1/rpc/'+(guest?'tmt_live_match_guest':'tmt_live_room_test_v2'),{
  method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},
  signal:AbortSignal.timeout(9000),
  body:JSON.stringify({op:!guest&&[3,6].includes(offlineDemoSize)&&['create','join'].includes(op)?op+offlineDemoSize:op,room_id:room?.id??null,credential:room?.token??null,expected_step:step,selection,attempt})
 });
 if(!response.ok){
  const payload=await response.json().catch(()=>null);
  const closed=payload?.code==='P0002'||payload?.message==='Invalid or expired room access';
  throw Object.assign(Error('Live room request failed'),{server:true,closed});
 }
 return response.json();
}
function liveDemoControls(bar){
 const state=active.state,actions=el('div',null,'p-controls'),status=el('p',null,'p-help');
 status.setAttribute('role','status');
 const message=active.liveError||(!active.liveSnapshot?.joined?"En attente du capitaine adverse":
  active.liveOwnLocked?"Choix verrouillé. En attente de la révélation.":
  !active.liveSnapshot.present?"Adversaire déconnecté. Tu peux sélectionner et verrouiller ton choix.":
  active.liveAwayLocked?"Choix adverse verrouillé":state.phase==='accept'?"":"Sélectionne puis verrouille ton choix.");
 status.textContent=TMTI18n.t(message);
 const own=button(TMTI18n.t(active.liveOwnLocked?"Choix verrouillé":"Verrouiller mon choix"),confirmLiveLock,'primary');
 own.disabled=active.liveBusy||active.liveOwnLocked||active.liveRevealing||!liveChoicesAvailable(active)||
  !(state.phase==='def'?state.d!=null:state.phase==='offer'?state.ours.length===2:state.y!=null);
 const hints=el('div',null,'p-decision-hints');
 if(!active.liveRoom?.guest)recommendationNote(hints,state.phase==='accept'?'away':'own');
 hints.append(status);
 if(state.phase==='accept'){
  const preview=el('p',null,'p-live-cycle-preview');
  preview.append(el('strong',TMTI18n.t("Duel à confirmer")),document.createTextNode(' · '));
  preview.append(document.createTextNode(state.y==null?TMTI18n.t("Sélectionne un attaquant adverse."):
   name(active.own[state.d])+TMTI18n.t(" contre ")+name(active.away[state.y])+(active.liveRoom?.guest?'':' · '+(score(state.d,state.y)||TMTI18n.t('n.c.')))));
  hints.append(preview);
 }
 bar.classList.add('p-validation-integrated','p-live-decision');
 actions.append(own);bar.append(hints,actions);return bar;
}
function selectLiveCard(i){
 const s=active.state;
 const selection=s.phase==='offer'?nextOfferedCards(s.ours,i):
  (i===(s.phase==='def'?s.d:s.y)?[]:[i]);
 sendLiveAction('select',selection,selection.includes(i)&&s.phase!=='accept'?i:null);
}
async function sendLiveAction(op,selection=null,feedbackCard=null){
 const room=active;
 if(!room?.liveRoom||room.liveUnavailable||room.liveBusy||room.liveRevealing||(op==='read'&&room.livePolling))return;
 const polling=op==='read';
 let placements=[];
 const generation=room.liveGeneration??0,credentials=room.liveRoom;
 if(polling)room.livePolling=true;
 else{room.liveBusy=true;room.liveGeneration=generation+1;}
 try{
  const request=liveRequest(op,credentials,room.liveSnapshot?.step,selection);
  if(polling)room.liveReadPromise=request;else room.liveWritePromise=request;
  const snapshot=await request;
  if(active!==room||room.liveRoom!==credentials||polling&&(room.liveBusy||(room.liveGeneration??0)!==generation))return;
  const inviteChanged=credentials.real&&!credentials.realGuest?
   (snapshot.invite??null)!==(credentials.invite??null):
   credentials.seat===1&&snapshot.invite&&snapshot.invite!==credentials.invite;
  if(inviteChanged){
   credentials.invite=snapshot.invite??null;
   if(!credentials.real||credentials.realGuest)rememberLiveRoom(credentials,snapshot.expiresAt);
  }
  delete snapshot.invite;
  const changed=inviteChanged||room.liveError||JSON.stringify(snapshot)!==JSON.stringify(room.liveSnapshot);
  room.liveError='';room.liveConnectionIssue=null;
  if(changed){
   placements=livePlacementTargets(snapshot,room.liveSnapshot);
   await applyLiveSnapshot(room,snapshot);
  }
  if(active===room&&room.liveRoom===credentials&&feedbackCard!=null&&snapshot.selected.includes(feedbackCard))notifySelection('own',feedbackCard);
 }catch(error){
  if(active===room&&room.liveRoom===credentials&&(!polling||(!room.liveBusy&&(room.liveGeneration??0)===generation))){
   room.liveConnectionIssue=error?.server?'error':'offline';
   room.liveUnavailable=!!error?.closed;
   if(room.liveUnavailable){
    clearInterval(room.liveTimer);
    forgetLiveRoom(credentials);
   }
   room.liveError=room.liveUnavailable?"Cette salle a expiré ou cet accès a été remplacé. Reviens en mode local ou demande un nouveau lien.":"Connexion indisponible. Les choix sont en pause.";
   if(room.liveSnapshot)room.liveSnapshot={...room.liveSnapshot,present:false};
   render();
  }
 }finally{
  if(polling)room.livePolling=false;
  else{room.liveBusy=false;if(active===room&&!room.liveRevealing)render();}
  if(active===room&&room.liveRoom===credentials&&!room.liveRevealing)playLivePlacements(placements);
 }
}
async function animateLiveReveal(room,reveal){
 if(document.hidden||!reveal||!['def','offer'].includes(reveal.phase)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const credentials=room.liveRoom,first=credentials.seat===1;
 const own=first?reveal.a:reveal.b,away=first?reveal.b:reveal.a;
 // Both choices are committed. Animate every revealed slot, including placeholders
 // on the browser that received the reveal before it received the first lock.
 room.liveRevealing=true;
 const targets=[...dlg.querySelectorAll('[data-live-slot]')].flatMap(node=>{
  const [side,role]=node.dataset.liveSlot.split(':');
  const index=(side==='own'?own:away)[role==='def'?0:Number(role)];
  if(!Number.isInteger(index)||!room[side]?.[index])return [];
  const slotClass=role==='def'?'p-defender':role==='0'?'p-first-attacker':'p-second-attacker';
  const back=liveBack();back.classList.add(slotClass);
  node.replaceWith(back);
  return [{back,side,index,slotClass}];
 });
 if(!targets.length||typeof targets[0].back.animate!=='function')return;
 await Promise.allSettled(targets.map(({back})=>back.animate([
  {transform:'perspective(500px) translateY(0) rotateY(0deg)'},
  {transform:'perspective(500px) translateY(-'+cardLift+'px) rotateY(90deg)',boxShadow:'0 9px 10px #20160f66'}
 ],{duration:190,easing:'ease-in',fill:'forwards'}).finished));
 if(active!==room||room.liveRoom!==credentials)return;
 const faces=targets.map(({back,side,index,slotClass})=>{
  const face=card(side,index,true);face.classList.add(slotClass);
  back.replaceWith(face);return face;
 });
 const board=dlg.querySelector('.p-active-board');
 if(board)spacePoolNames(board);
 await Promise.allSettled(faces.map(face=>face.animate([
   {transform:'perspective(500px) translateY(-'+cardLift+'px) rotateY(-90deg)',boxShadow:'0 9px 10px #20160f66'},
   {transform:'perspective(500px) translateY(0) rotateY(0deg)'}
  ],{duration:210,easing:'ease-out'}).finished));
}
function liveHistoryKey(id){return liveStorageKey+':public:'+id;}
function cacheLiveSnapshot(snapshot){
 // Only already revealed information can survive a reload offline.
 const {id,seat,size,step,phase,joined,defenders,offersA,offersB,matches,reveal,revealHistory,selected,locked,otherLocked,otherPlaced}=snapshot;
 try{
  const key=liveHistoryKey(id),previous=JSON.parse(sessionStorage.getItem(key))??{};
  const history=previous.history??[];
  if(reveal&&history.at(-1)?.step!==step)history.push({step,reveal});
  sessionStorage.setItem(key,JSON.stringify({id,seat,size,step,phase,joined,defenders,offersA,offersB,matches,history,revealHistory,selected,locked,otherLocked,otherPlaced}));
 }catch{}
}
function attachLiveRoom(room,saved){
 if(room.liveRoom)return;
 room.liveRoom=saved;setGuestMatrix(!!saved.guest);room.liveDemo=true;room.liveOriginal=room.state;
 if(saved.real){
  room.liveOriginalRosters=[room.own,room.away,room.ownName,room.awayName];
  room.own=saved.ownRoster;room.away=saved.awayRoster;
  if(saved.realGuest){room.ownName=saved.ownName;room.awayName=saved.awayName;}
 }else if(saved.seat===2){
  [room.own,room.away]=[room.away,room.own];[room.ownName,room.awayName]=[room.awayName,room.ownName];
 }
}
function showLiveCycleRecap(matches,notices){
 const previous=document.getElementById('tmtLiveCycleRecap');if(previous)previous.remove();
 const dialog=el('dialog',null,'p-live-leave-dialog');
 dialog.id='tmtLiveCycleRecap';dialog.setAttribute('aria-labelledby','tmtLiveCycleRecapTitle');
 const title=el('h2',TMTI18n.t("Récapitulatif du cycle"));title.id='tmtLiveCycleRecapTitle';
 const list=el('ul');
 for(const [i,j] of matches)list.append(el('li',name(active.own[i])+TMTI18n.t(" contre ")+name(active.away[j])+(active.liveRoom?.guest?'':' · '+(score(i,j)||TMTI18n.t('n.c.')))));
 dialog.append(title,list);
 for(const notice of notices)dialog.append(el('p',extremeTitle(notice.i,notice.kind,true),'p-selection-message '+(notice.kind==='basher'?'p-selection-basher':'p-selection-truck')));
 const actions=el('div',null,'p-live-leave-actions');
 if(active.liveRoom?.guest&&active.state.phase==='done'){
  dialog.append(el('p',TMTI18n.t("Découvre TMT pour préparer ta matrice et recevoir des conseils lors d’un prochain appariement.")));
  actions.append(button(TMTI18n.t("Voir le résultat"),()=>dialog.close()),button(TMTI18n.t("Découvrir TMT"),()=>location.assign(location.pathname),'primary'));
 }else actions.append(button(TMTI18n.t("Continuer"),()=>dialog.close(),'primary'));
 dialog.append(actions);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);dialog.showModal();
}
async function applyLiveSnapshot(room,next,cached=false){
 const prior=room.liveSnapshot,credentials=room.liveRoom,previousState=room.state;
 if(prior&&next.step===prior.step+1){
  try{await animateLiveReveal(room,next.reveal);}catch(error){console.warn('TMT: animation de révélation indisponible',error);}
 }
 if(active!==room||room.liveRoom!==credentials)return;
 const first=room.liveRoom.seat===1,def=next.defenders??[];
 if(!cached&&(!credentials.real||credentials.realGuest)){
  cacheLiveSnapshot(next);
  if(next.expiresAt&&(!credentials.expiresAt||Date.parse(next.expiresAt)-Date.parse(credentials.expiresAt)>=60000)){
   rememberLiveRoom(credentials,next.expiresAt);
  }
 }
 room.liveSnapshot=next;room.liveServerReady=!cached;room.liveRevealing=false;
 room.liveOwnLocked=next.locked;room.liveAwayLocked=next.otherLocked;
 room.state={...fresh(),phase:next.phase,matches:first?next.matches:next.matches.map(([a,b])=>[b,a]),
  d:next.phase==='def'?next.selected[0]??null:def[first?0:1]??null,
  e:def[first?1:0]??null,
  ours:next.phase==='offer'?next.selected:(first?next.offersA:next.offersB)??[],
  theirs:(first?next.offersB:next.offersA)??[],
  y:next.phase==='accept'?next.selected[0]??null:null};
 const added=room.state.matches.slice(previousState.matches.length);
 if(added.length)room.liveShowRecap=true;
 updateAdvice(true);
 if(isOpen()&&['def','offer'].includes(previousState.phase)&&next.phase==='accept')notifySelection('own',room.state.d);
 if(added.length){
  const forcedLow=(i,j)=>
   (i===previousState.d&&previousState.theirs.length===2&&previousState.theirs.every(k=>score(i,k)==='0-3'))||
   (j===previousState.e&&previousState.ours.length===2&&previousState.ours.every(k=>score(k,j)==='0-3'));
  const notices=added.flatMap(([i,j])=>{
   const range=score(i,j),kind=bandKind(range);
   return kind&&(kind!=='truck'||forcedLow(i,j))?[{i,kind,confirmed:true,detail:name(room.away[j])+' · '+range+TMTI18n.t(" · Appariement validé")}]:[];
  });
  if(prior&&!cached&&isOpen())showLiveCycleRecap(added,notices);
 }
}
async function openCaptainLiveMatch(roomId){
 let stored;
 try{stored=JSON.parse(localStorage.getItem(sessionKey));}catch{}
 if(!stored?.access_token||stored.expires_at<=Date.now()/1000)return false;
 const response=await fetch(BASE+'/rest/v1/rpc/tmt_live_match_location',{
  method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+stored.access_token,'Content-Type':'application/json'},
  signal:AbortSignal.timeout(9000),body:JSON.stringify({room_id:roomId})
 });
 if(response.status===401)return false;
 if(!response.ok)throw Error('Live match lookup failed');
 const matchId=await response.json();
 if(typeof matchId!=='string')return false;
 const url=new URL(location.href);
 url.searchParams.set('live-match-open','1');
 url.hash=new URLSearchParams({'live-match':matchId}).toString();
 location.replace(url.href);
 return true;
}
async function beginLiveRoom(op=null,credentials=null){
 const room=active;if(!room||room.liveBusy)return;
 room.liveWaiting=true;room.liveBusy=true;room.liveError='';render();
 const generation=room.liveGeneration??0;
 try{
  const real=realLiveEnabled();
  if(op==='join'&&realGuestRoute()&&await openCaptainLiveMatch(credentials.id))return;
  const attempt=real?null:liveEntryAttempt(op,{...credentials,n:room.n});
  const snapshot=await liveRequest(op??'read',credentials,null,null,attempt?.id??null);
  if(active!==room||!room.liveWaiting||(room.liveGeneration??0)!==generation){
   if(snapshot.token||snapshot.real)liveRequest('leave',{id:snapshot.id,token:snapshot.token,matchId:real?room.m.id:null}).catch(()=>{});
   return;
  }
  if((snapshot.size??8)!==room.n)throw Error('Live demo format mismatch');
  const saved={id:snapshot.id,size:room.n,seat:snapshot.seat,token:snapshot.token??credentials?.token,invite:snapshot.invite??credentials?.invite,guest:snapshot.seat===2&&snapshot.guest!==false};
  if(snapshot.real&&snapshot.guest&&realGuestRoute()){
   if(!Array.isArray(snapshot.ownPlayers)||!Array.isArray(snapshot.awayPlayers)||
    snapshot.ownPlayers.length!==room.n||snapshot.awayPlayers.length!==room.n)throw Error('Live guest roster unavailable');
   Object.assign(saved,{guest:true,real:true,realGuest:true,ownRoster:snapshot.ownPlayers,
    awayRoster:snapshot.awayPlayers,ownName:snapshot.ownName,awayName:snapshot.awayName});
  }else if(real){
   const order=(ids,roster)=>Array.isArray(ids)?ids.map(id=>roster.find(player=>player.id===id)):[];
   const ownRoster=order(snapshot.ownRoster,room.own),awayRoster=order(snapshot.awayRoster,room.away);
   if(!snapshot.real||ownRoster.length!==room.n||awayRoster.length!==room.n||
    ownRoster.includes(undefined)||awayRoster.includes(undefined))throw Error('Live rosters differ');
   Object.assign(saved,{real:true,matchId:room.m.id,ownRoster,awayRoster});
  }
  attachLiveRoom(room,saved);
  if(!real)rememberLiveRoom(saved,snapshot.expiresAt);
  delete snapshot.invite;
  delete snapshot.token;
  if(attempt)try{attempt.getStorage().removeItem(attempt.key);}catch{}
  if(!real)history.replaceState(null,'',liveAddress(saved.id));
  await applyLiveSnapshot(room,snapshot);
  if(active===room)room.liveTimer=setInterval(()=>liveTick(room),2200);
 }catch{
  if(active===room&&(room.liveGeneration??0)===generation)room.liveError="Impossible d’ouvrir cette salle. Vérifie le lien ou réessaie.";
 }finally{
  if(active===room&&(room.liveGeneration??0)===generation){room.liveBusy=false;render();}
 }
}
function resumeLiveRoom(){
 const entry=liveEntry();
 if(!entry.id)return;
 active.liveWaiting=true;
 const room=active,saved=savedLiveRoom(entry.id,room.n);
 if(saved){
  attachLiveRoom(room,saved);
  room.state=fresh();
  history.replaceState(null,'',liveAddress(saved.id));
  try{
   const cached=JSON.parse(sessionStorage.getItem(liveHistoryKey(saved.id)));
   if(cached&&(cached.size??8)===room.n){
    applyLiveSnapshot(room,{selected:[],locked:false,otherLocked:false,...cached,present:false},true);
   }
  }catch{}
  sendLiveAction('read');
  render();
  room.liveTimer=setInterval(()=>liveTick(room),2200);
  return;
 }
 if(entry.invite){render();return;}
 active.liveError="Ouvre le lien d’invitation dans cette fenêtre.";
 render();
}

function confirmDisconnectLiveRoom(trigger){
 if(document.getElementById('tmtConfirmLeaveLive'))return;
 const room=active, dialog=el('dialog',null,'p-live-leave-dialog');
 dialog.id='tmtConfirmLeaveLive';dialog.setAttribute('aria-labelledby','tmtLeaveLiveTitle');
 const title=el('h2',TMTI18n.t("Quitter l’appariement en direct ?"));title.id='tmtLeaveLiveTitle';
 const actions=el('div',null,'p-live-leave-actions');
 const cancel=button(TMTI18n.t("Rester en direct"),()=>dialog.close());
 const leave=button(TMTI18n.t("Revenir au mode local"),()=>{
  dialog.close();
  if(active===room)disconnectLiveRoom();
  requestAnimationFrame(()=>dlg.querySelector(document.body.classList.contains('workspace-focused')?'#livePairingFocusToggle':'#livePairingPreviewToggle')?.focus());
 },'primary');
 actions.append(cancel,leave);
 dialog.append(title,el('p',TMTI18n.t("La connexion à la salle sera coupée. Tes cartes reviendront recto visible en mode local.")),actions);
 dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus();},{once:true});
 document.body.append(dialog);dialog.showModal();cancel.focus();
}
function disconnectLiveRoom(){
 const room=active;
 const credentials=room.liveRoom,bot=room.liveBot;setGuestMatrix(false);
 clearInterval(room.liveTimer);
 room.liveTimer=null;room.liveGeneration=(room.liveGeneration??0)+1;
 if(credentials?.real){
  [room.own,room.away,room.ownName,room.awayName]=room.liveOriginalRosters;
  room.liveOriginalRosters=null;
 }else if(credentials?.seat===2){
  [room.own,room.away]=[room.away,room.own];[room.ownName,room.awayName]=[room.awayName,room.ownName];
 }
 if(room.liveDemo)room.state=room.liveOriginal;
 Object.assign(room,{liveWaiting:false,liveRoom:null,liveBot:null,liveSnapshot:null,liveDemo:false,
  liveBusy:false,livePolling:false,liveUnavailable:false,liveServerReady:false,liveMatrixOpen:false,liveOwnLocked:false,liveAwayLocked:false,liveRevealing:false,liveShowRecap:null,liveConnectionIssue:null,liveError:''});
 if(!credentials?.real&&offlineDemoSize){const address=new URL(location.href);address.hash='offline-demo='+offlineDemoSize;history.replaceState(null,'',address);}
 if(credentials)Promise.allSettled([room.liveReadPromise,room.liveWritePromise]).then(()=>liveRequest('leave',credentials)).catch(()=>{});
 if(bot)liveRequest('leave',bot).catch(()=>{});
 updateAdvice(true);
}
function offerLiveRoomResume(room,saved){
 if(document.getElementById('tmtLiveResume'))return;
 const dialog=el('dialog',null,'p-live-leave-dialog');
 dialog.id='tmtLiveResume';
 const title=el('h2',TMTI18n.t('Reprendre l’appariement en direct ?'));
 title.id='tmtLiveResumeTitle';
 dialog.setAttribute('aria-labelledby',title.id);
 const actions=el('div',null,'p-live-leave-actions');
 actions.append(
  button(TMTI18n.t('Annuler'),()=>dialog.close()),
  button(TMTI18n.t('Créer une nouvelle salle'),()=>{
   dialog.close();
   if(active===room)beginLiveRoom('create');
  }),
  button(TMTI18n.t('Reprendre la salle'),()=>{
   dialog.close();
   if(active!==room)return;
   history.replaceState(null,'',liveAddress(saved.id));
   resumeLiveRoom();
  },'primary')
 );
 dialog.append(title,actions);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);
 dialog.showModal();
}
function livePreviewToggle(focus=false){
 const toggle=button('',()=>{
  if(active.liveWaiting){
   if(active.liveError&&!active.liveRoom&&!liveEntry().id)beginLiveRoom('create');
   else confirmDisconnectLiveRoom(toggle);
   return;
  }
  if(active.liveBusy)return;
  if(realLiveEnabled()){beginLiveRoom('create');return;}
  const entry=liveEntry();
  if(entry.invite){beginLiveRoom('join',{id:entry.id,token:entry.invite});return;}
  const recent=recentLiveRoom(active.n);
  if(recent)offerLiveRoomResume(active,recent);
  else beginLiveRoom('create');
 });
 toggle.id=focus?'livePairingFocusToggle':'livePairingPreviewToggle';
 toggle.classList.add('p-live-toggle');
 if(focus){
  toggle.classList.add('p-live-focus-toggle');
  for(const property of ['height','min-height','max-height']){
   toggle.style.setProperty(property,'var(--live-toolbar-height)','important');
  }
 }
 const track=el('span',null,'p-live-track');track.setAttribute('aria-hidden','true');
 track.append(el('span',null,'p-live-diamond'));
 toggle.append(el('span',TMTI18n.t("Appariement en direct")),track);
 toggle.setAttribute('role','switch');
 toggle.setAttribute('aria-checked',String(!!active.liveWaiting));
 toggle.dataset.connected=String(!!active.liveSnapshot?.present);
 toggle.dataset.waiting=String(!!active.liveWaiting&&!active.liveSnapshot?.present&&!active.liveError);
 toggle.setAttribute('aria-controls','livePairingPreviewLobby');
 return toggle;
}
async function simulateLiveOpponent(){
 const room=active,invite=room?.liveRoom?.invite;
 if(!invite||room.liveSnapshot?.joined||room.liveBotStarting)return;
 room.liveBotStarting=true;
 try{
  const snapshot=await liveRequest('join',{id:room.liveRoom.id,token:invite});
  const bot={id:snapshot.id,token:snapshot.token};
  if(active!==room||!room.liveRoom){liveRequest('leave',bot).catch(()=>{});return;}
  room.liveBot=bot;
  await sendLiveAction('read');
 }catch{if(active===room&&room.liveWaiting){room.liveError="L’adversaire simulé n’a pas pu rejoindre.";render();}}
 finally{room.liveBotStarting=false;}
}
async function tickLiveOpponent(room){
 const bot=room.liveBot;
 if(!bot||room.liveBotBusy)return;
 room.liveBotBusy=true;
 try{
  const s=await liveRequest('read',bot);
  if(active!==room||room.liveBot!==bot||!s.present||!s.otherLocked||s.locked||s.phase==='done')return;
  const used=new Set(s.matches.map(match=>match[1]));
  const pool=Array.from({length:room.n},(_,i)=>i).filter(i=>!used.has(i));
  const picks=s.phase==='def'?pool.slice(0,1):s.phase==='offer'?pool.filter(i=>i!==s.defenders[1]).slice(0,2):s.offersA.slice(0,1);
  await liveRequest('select',bot,s.step,picks);
  if(active===room&&room.liveBot===bot)await liveRequest('lock',bot,s.step);
 }catch{}finally{room.liveBotBusy=false;}
}
function liveTick(room){
 if(active!==room||!room.liveRoom)return;
 tickLiveOpponent(room);
 sendLiveAction('read');
}
window.addEventListener('online',()=>{if(active?.liveRoom)liveTick(active);});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&active?.liveRoom)liveTick(active);
});
function livePairingOverview(){
 ensureLivePreviewStyle();
 const details=el('details',null,'p-footnote');
 details.id='livePairingOverview';
 details.open=true;
 details.append(el('summary',TMTI18n.t("Voir le fonctionnement du direct")));
 const sample=liveBack();
 sample.style.cssText='position:relative;display:grid;width:44px;height:66px;min-height:0;margin-block:6px';
 details.append(el('p',TMTI18n.t("Chaque équipe choisit ses cartes. Les cartes adverses restent face cachée jusqu’au verrouillage des deux équipes. Une fois ton choix verrouillé, tu ne peux plus revenir en arrière.")),sample);
 const languages=['fr','en','de','it','es','pl'];
 const index=languages.indexOf(TMTI18n.lang);
 const statuses=[
  ['ready',['Connecté','Connected','Verbunden','Connesso','Conectado','Połączono']],
  ['offline',['Connexion interrompue','Connection interrupted','Verbindung unterbrochen','Connessione interrotta','Conexión interrumpida','Połączenie przerwane']],
  ['error',['Erreur de synchronisation','Synchronization error','Synchronisierungsfehler','Errore di sincronizzazione','Error de sincronización','Błąd synchronizacji']]
 ];
 for(const [state,labels] of statuses){
   const label=labels[index]??labels[1],row=el('div',null,'p-live-status-row');
   row.append(livePreviewGlyph(state,label),el('span',label));
   details.append(row);
 }
 return details;
}
function liveTeamConnection(){
 const present=!!active.liveSnapshot?.present,wrap=el('span',null,'p-live-team-status');
 const state=active.liveConnectionIssue||(present?'ready':active.liveSnapshot?.joined?'offline':'waiting');
 const label=TMTI18n.t(state==='error'?"Erreur de synchronisation":state==='ready'?"Adversaire connecté au serveur":"Adversaire déconnecté du serveur");
 const trigger=button('',()=>{
  active.liveStatusOpen=!active.liveStatusOpen;
  trigger.setAttribute('aria-expanded',String(active.liveStatusOpen));
 });
 trigger.classList.add('p-live-status-trigger');
 trigger.setAttribute('aria-label',label);
 trigger.setAttribute('aria-expanded',String(!!active.liveStatusOpen));
 trigger.setAttribute('aria-controls','tmtLiveTeamDetails');
 trigger.append(livePreviewGlyph(state,label,'team'));
 trigger.addEventListener('keydown',event=>{
  if(event.key==='Escape'){active.liveStatusOpen=false;trigger.setAttribute('aria-expanded','false');}
 });
 const panel=el('div',null,'p-live-status-panel');panel.id='tmtLiveTeamDetails';
 panel.append(el('strong',label));
 for(const [state,text] of [['ready',"Connecté"],['offline',"Connexion interrompue"],['error',"Erreur de synchronisation"]]){
  const row=el('div',null,'p-live-status-row');
  row.append(livePreviewGlyph(state,TMTI18n.t(text)),el('span',TMTI18n.t(text)));panel.append(row);
 }
 if(active.liveBot)panel.append(el('small',TMTI18n.t("Adversaire de démonstration")));
 else if(active.liveRoom?.invite&&!active.liveSnapshot?.joined){
  const sim=button(TMTI18n.t("Simuler l’adversaire"),simulateLiveOpponent);sim.disabled=!!active.liveBotStarting;
  panel.append(sim);
 }
 wrap.append(trigger,panel);return wrap;
}
function showLiveInvitationWelcome(room,entry){
 if(!entry.invite||room.liveRoom||room.liveBusy||room.liveWelcomeInvite===entry.invite)return;
 room.liveWelcomeInvite=entry.invite;
 const dialog=el('dialog',null,'p-live-leave-dialog p-live-welcome');
 const title=el('h2',TMTI18n.t("Bienvenue sur TMT"));
 title.id='tmtLiveWelcomeTitle';
 dialog.setAttribute('aria-labelledby',title.id);
 const intro=el('p',TMTI18n.t("TMT est l’assistant d’appariement par équipes du Neuvième Âge. En direct, chaque capitaine place puis verrouille ses cartes. Les choix sont révélés lorsque les deux équipes ont validé."));
 const join=button(TMTI18n.t("Rejoindre la salle"),()=>{
  dialog.close();
  if(active===room)beginLiveRoom('join',{id:entry.id,token:entry.invite});
 },'primary p-live-join');
 join.autofocus=true;
 const later=button(TMTI18n.t("Plus tard"),()=>dialog.close());
 dialog.append(title,intro,join,later);
 if(matchMedia('(pointer:coarse)').matches){
  const help=el('details',null,'p-live-external-browser');
  const status=el('p',null,'p-footnote');
  status.setAttribute('role','status');
  const copy=button(TMTI18n.t('Copier le lien'),async()=>{
   try{
    await navigator.clipboard.writeText(location.href);
    status.textContent=TMTI18n.t('Lien copié');
   }catch{
    link.hidden=false;
    link.focus();
    link.select();
   }
  });
  const link=el('input');
  link.type='url';link.readOnly=true;link.value=location.href;link.hidden=true;
  link.setAttribute('aria-label',TMTI18n.t('Lien d’invitation'));
  help.append(el('summary',TMTI18n.t('Ouvrir dans un navigateur')),
   el('p',TMTI18n.t('Depuis Discord ou une autre application, utilise « Ouvrir dans le navigateur » dans son menu. Tu peux aussi copier ce lien et le coller dans Safari, Chrome ou ton navigateur habituel.')),
   copy,link,status);
  dialog.append(help);
 }
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);
 dialog.showModal();
}
function livePreviewLobby(){
 const lobby=el('div',null,'p-live-invitation');
 lobby.id='livePairingPreviewLobby';
 lobby.hidden=!active.liveWaiting;
 if(lobby.hidden)return lobby;
 const details=el('details',null,'p-live-invitation-menu');
 details.open=!!active.liveError||active.liveInviteOpen!==false;
 details.addEventListener('toggle',()=>{if(details.isConnected)active.liveInviteOpen=details.open;});
 const summary=el('summary',TMTI18n.t("Invitation"));
 const panel=el('div',null,'p-live-invitation-panel'),entry=liveEntry();
 if(active.liveRoom?.invite){
  const link=el('a',null,'p-live-invite-link');
  link.href=liveAddress(active.liveRoom.id,active.liveRoom.invite,!!active.liveRoom.real||realGuestRoute());link.target='_blank';link.rel='noopener noreferrer';
  link.textContent=link.href;
  link.setAttribute('aria-label',TMTI18n.t("Lien d’invitation"));
  const copy=button(TMTI18n.t("Copier le lien"),async()=>{
   try{await navigator.clipboard.writeText(link.href);copy.textContent=TMTI18n.t("Lien copié");}
   catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents(link);selection.removeAllRanges();selection.addRange(range);}
  });
  const label=el('strong',TMTI18n.t("Lien d’invitation"));
  const actions=el('div',null,'p-live-invitation-actions');actions.append(link,copy);
  const renew=button(TMTI18n.t("Renouveler le lien"),()=>sendLiveAction('renew'));
  renew.disabled=!!active.liveBusy||!!active.liveBotStarting;
  renew.title=TMTI18n.t("Le lien précédent sera désactivé.");
  actions.append(renew);panel.append(label,actions);
 }else if(active.liveRoom?.real&&active.liveSnapshot?.canInvite){
  panel.append(button(TMTI18n.t("Renouveler le lien"),()=>sendLiveAction('renew')));
 }else if(active.liveRoom?.real&&!active.liveRoom.realGuest&&!active.liveSnapshot?.present){
  panel.append(el('p',TMTI18n.t("L’autre capitaine peut rejoindre depuis l’onglet Appariement de cette rencontre.")));
 }else if(active.liveBusy){
  panel.append(el('span',TMTI18n.t("Connexion à la salle…"),'muted'));
 }else if(!active.liveRoom&&entry.invite){
  panel.classList.add('p-live-join-panel');
  const room=active;
  queueMicrotask(()=>{if(active===room&&panel.isConnected)showLiveInvitationWelcome(room,entry);});
  panel.append(button(TMTI18n.t("Rejoindre la salle"),()=>beginLiveRoom('join',{id:entry.id,token:entry.invite}),'primary p-live-join'));
 }
 if(active.liveError)panel.append(el('p',TMTI18n.t(active.liveError),'warning'));
 lobby.hidden=!panel.childElementCount;
 details.addEventListener('keydown',event=>{if(event.key==='Escape'){details.open=false;summary.focus();}});
 details.append(summary,panel);lobby.append(details);
 return lobby;
}

const cardToneSelector='.p-card[data-pairing-side][data-pairing-index]';
const cardToneKey=card=>card.dataset.pairingSide+':'+card.dataset.pairingIndex;
const cardToneEnds=new WeakMap();
function cardTone(card){
 const style=getComputedStyle(card),image=card.querySelector('img');
 return {
  face:{opacity:style.opacity,backgroundColor:style.backgroundColor,borderColor:style.borderColor,
   color:style.color,filter:style.filter,'--p-tint-strength':style.getPropertyValue('--p-tint-strength').trim()},
  imageOpacity:image?getComputedStyle(image).opacity:null
 };
}

function render(reuseMatrix=false){if(!active||!isOpen()||active.liveRevealing)return;if(matrixHolding){renderPending=true;return;}
 prepareReveal();
const s=active.state,n=active.n,scroll=dlg.scrollTop,oldWrap=dlg.querySelector('.p-matrix-wrap'),matrixScroll=oldWrap?.scrollLeft||0,resultsOpen=dlg.querySelector('.p-results')?.open,guideOpen=dlg.querySelector('.p-demo-guide')?.open,historyOpen=dlg.querySelector('.p-pairing-history')?.open;
 const previousBoard=dlg.querySelector('.p-active-board');
 const phaseChanged=previousBoard&&dlg.dataset.phase!==s.phase;
 const lockChanged=previousBoard&&previousBoard.dataset.ownLocked!==String(!!active.liveOwnLocked);
 const priorCardTones=new Map();
 if(previousBoard&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const now=performance.now();
  for(const card of previousBoard.querySelectorAll(cardToneSelector)){
   const end=phaseChanged||lockChanged?now+cardHighlightDuration:cardToneEnds.get(card);
   if(end>now)priorCardTones.set(cardToneKey(card),{tone:cardTone(card),end});
  }
 }
 const retainedMatrix=reuseMatrix?previousBoard?.querySelector('.p-matrix-panel'):null;
 const previousCardWidth=previousBoard?.style.getPropertyValue('--card-width'),previousPhoneCard=previousBoard?.style.getPropertyValue('--phone-card');
 // Preserve the current document position on both desktop and mobile while replacing the board.
 const pageScroll=previousBoard?window.scrollY:null;
 const boardScroll=previousBoard?.scrollTop||0;
 const activePhase=previousBoard&&!previousBoard.classList.contains('p-focus-completed')&&s.phase!=='done';
 // Keep the document tall enough during DOM replacement (which can otherwise
 // clamp scrollY before the replacement has been laid out). Preserve the
 // maximum advice height for this viewport to avoid loading/result oscillation.
 const focused=document.body.classList.contains('workspace-focused');
 const sizeKey=[innerWidth,innerHeight,focused].join(':');
 if(active.hintSizeKey!==sizeKey){active.hintSizeKey=sizeKey;active.hintHeight=0;}
 if(activePhase){const h=previousBoard.querySelector('.p-decision-hints');if(h)active.hintHeight=Math.max(active.hintHeight,h.offsetHeight);}
 if(activePhase&&!focused)dlg.style.minHeight=dlg.offsetHeight+'px';else dlg.style.removeProperty('min-height');
 const poolOffsets=Array.from(dlg.querySelectorAll('.p-pool .p-cards'),e=>e.scrollLeft);
 const layoutScroll=previousBoard?.querySelector('.p-layout')?.scrollTop||0;
 const centerScroll=previousBoard?.querySelector('.p-center')?.scrollTop||0;
 dlg.dataset.phase=s.phase;dlg.replaceChildren();const head=el('div',null,'p-head');head.append(el('h2',inWorkspace()?'TMT Pairing Assistant':TMTI18n.t("Assistant d’appariement")));if(!inWorkspace())head.append(button(TMTI18n.t("Fermer"),close));const headingRow=el('div',null,'p-heading-row');headingRow.append(head,el('p',inWorkspace()?'':TMTI18n.t("Ronde ")+context.r,'p-summary'));const showLive=livePreviewEnabled()&&!livePreviewSpectator();
 const workspace=inWorkspace();
 let toolbar=null;
 if(workspace)headingRow.classList.add('p-workspace-heading','p-centered-pairing-heading');
 if(showLive){
  headingRow.classList.add('p-live-heading-row');
  ensureLivePresenceStyle();
  const logo=el('img',null,'p-live-heading-icon');logo.src='./tmt-logo.webp?v=0.14.0-r3';logo.alt='';
  head.querySelector('h2').prepend(logo);
  if(!focused){
   toolbar=el('div',null,'p-pairing-toolbar p-live-heading-controls');
   toolbar.append(livePreviewLobby(),livePreviewToggle());
   if(s.phase!=='done')toolbar.append(pairingFocusButton());
  }
 }else if(workspace&&!focused&&s.phase!=='done'){
  toolbar=el('div',null,'p-pairing-toolbar');
  toolbar.append(pairingFocusButton());
 }
 if(livePreviewSpectator())headingRow.append(el('span',TMTI18n.t('Spectateur · lecture seule'),'muted'));
 dlg.append(headingRow);
 // A real invitation uses the demo shell for layout only, never its fictional board.
 if(realGuestRoute()&&!active.liveRoom){
  if(toolbar)dlg.append(toolbar);
  return;
 }
 if(n!==active.away.length||![3,4,5,6,8].includes(n)){dlg.append(el('p',TMTI18n.t("Format non pris en charge : les équipes doivent avoir chacune 3, 4, 5, 6 ou 8 joueurs."),'warning'));return;}
 const strategies=el('div',null,'p-strategies');strategies.setAttribute('role','radiogroup');strategies.setAttribute('aria-label',TMTI18n.t("Stratégie d’appariement"));const options=[['global',TMTI18n.t("Défensive"),TMTI18n.t("Sécurise le score collectif et limite les risques.")],['balanced',TMTI18n.t("Équilibrée"),TMTI18n.t("Favorise le score collectif et les gros scores, avec un risque maîtrisé.")],['high',TMTI18n.t("Offensive"),TMTI18n.t("Recherche les gros scores et accepte davantage de risques.")]];for(const [v,t,desc] of options){const l=el('label'),r=el('input');r.type='radio';r.name='pairing-strategy';r.value=v;r.checked=active.strategy===v;r.onchange=()=>{closeInfo();infoBlockedStrategy=v;active.strategy=v;persist();updateAdvice(true)};const art=el('span',null,'p-strategy-art');window.TMTStrategyArt?.mount(art,v);const copy=el('span',null,'p-strategy-copy');copy.append(el('span',t,'p-strategy-name'),el('small',desc,'p-strategy-detail'));if(v==='balanced')copy.append(el('em','(Gregus approved)','p-strategy-credit'));l.append(r,art,copy);const wrap=el('div',null,'a14-strategy-wrap');const info=el('button',null,'a14-strategy-info');info.innerHTML='<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path class="a14-seal-face" d="M32 3 Q39 2 44 8 Q53 8 55 17 Q63 23 59 32 Q63 42 55 48 Q53 57 43 57 Q35 64 27 59 Q17 62 12 53 Q3 49 6 39 Q0 31 6 23 Q5 13 15 10 Q22 2 32 3Z" fill="#983C2D" fill-opacity=".75" stroke="#753024" stroke-opacity=".75" stroke-width="1.5"/><circle cx="32" cy="32" r="21.5" stroke="#753024" stroke-width="1.4" fill="none"/><circle cx="32" cy="32" r="19" stroke="#F5DEB3" stroke-width=".7" fill="none"/><path transform="translate(32 32) scale(.80) translate(-32 -32)" d="M30 26L37 25L33 41H37V44H25V41H28L31 29H27V27Z M35 14L39 18L35 22L31 18Z" fill="#F5DEB3"/></svg>';info.type='button';for(const [k,val] of Object.entries({'height':'24px','min-height':'24px','max-height':'24px','width':'24px','min-width':'24px','max-width':'24px','padding':'0','border-radius':'50%'}))info.style.setProperty(k,val,'important');info.setAttribute('aria-label',TMTI18n.t('Explications : ')+t);info.setAttribute('aria-expanded','false');info.setAttribute('aria-controls','a14-strategy-popup');info.addEventListener('click',()=>showInfo(info,v));wrap.append(l,info);bindInfoHover(wrap,info,v);strategies.append(wrap)}dlg.append(strategies);
 if(localDemo&&!offlineDemoSize&&!adminPreviewRequested&&!livePreviewSpectator()){const guide=el('details',null,'demo-guide p-demo-guide');guide.open=!!guideOpen;guide.append(el('summary',TMTI18n.t("Exemple guidé · Choisir les attaquants")));guide.append(el('p',TMTI18n.t("Charge l’exemple guidé dans Estimations, ou renseigne A1 avec les six valeurs suivantes (dans l’ordre de la liste adverse) : 7-9, 7-9, 14-16, 10, 14-16, 14-16.")));const ol=el('ol');for(const line of [TMTI18n.t("Choisis l’une des trois stratégies. A4 doit être recommandé comme défenseur."),TMTI18n.t("Défenseurs : A4 (Team Alpha) et B2 (Team Beta). Valide."),TMTI18n.t("Attaquants Team Alpha : A5 et A6. Attaquants Team Beta : B1 et B5. Valide."),TMTI18n.t("Retenir B1 contre A4 (0-3) et indiquer que Team Beta retient A6. Compare les deux estimations avant de valider.")])ol.append(el('li',line));guide.append(ol,el('small',TMTI18n.t("Scénario fictif calculé par le moteur, pas une recommandation forcée. Si les estimations ou choix changent, le résultat peut changer.")));dlg.append(guide);}


 if(toolbar){
   dlg.append(toolbar);
   if(showLive&&!realGuestRoute()&&!liveEntry().invite&&active.liveRoom?.seat!==2){
     dlg.append(el('p',TMTI18n.t("Active l’appariement en direct, puis partage le lien d’invitation avec le capitaine adverse. Le losange du bouton devient vert quand l’adversaire se connecte."),'p-footnote'));
     dlg.append(livePairingOverview());
   }
 }
 ensureCenteredPoolStyle();
 if(active.liveDemo)ensureLivePreviewStyle();
 const board=el('div',null,'p-board');board.dataset.ownLocked=String(!!active.liveOwnLocked);board.classList.toggle('p-live-editable-matrix',!!active.liveRoom&&!active.liveRoom.guest);board.dataset.size=String(n);board.style.setProperty('--board-roster-count',String(n));dlg.append(board);
 if(showLive&&focused&&s.phase!=='done')board.append(livePreviewToggle(true));
 if(s.phase!=='done'){
   board.classList.add('p-active-board');if(active.hintHeight)board.style.setProperty('--advice-reserve',active.hintHeight+'px');if(previousCardWidth)board.style.setProperty('--card-width',previousCardWidth);if(previousPhoneCard)board.style.setProperty('--phone-card',previousPhoneCard);
   const layout=el('div',null,'p-layout'),center=el('div',null,'p-center');
   const help=s.phase==='def'?TMTI18n.t("Choisis ton défenseur, puis renseigne le défenseur choisi par l’adversaire après sa révélation."):s.phase==='offer'?TMTI18n.t("Propose tes deux attaquants, puis renseigne les deux attaquants choisis et révélés par l’adversaire."):(n===3?TMTI18n.t("Les attaquants sont imposés. Chaque capitaine retient un attaquant adverse ; les refusés s’affrontent."):TMTI18n.t("Retiens un attaquant adverse, puis renseigne lequel de tes attaquants l’adversaire a retenu."));
   const bar=decisionBar(help);
   center.append(lane('away'),lane('own'),bar);layout.append(retainedMatrix||matrixPanel(),center);
   const edge=el('div',null,'p-team-edge away');edge.append(el('span',active.awayName));if(livePreviewEnabled()&&active.liveWaiting)edge.append(liveTeamConnection());if(inWorkspace()){const exit=pairingFocusButton();exit.classList.add('p-focus-exit');const mobileHead=el('div',null,'p-mobile-focus-head');const mobileLogo=el('img',null,'p-mobile-focus-logo');mobileLogo.src='./tmt-logo.webp?v=0.14.0-r3';mobileLogo.alt='TMT';mobileLogo.width=28;mobileLogo.height=28;mobileHead.append(mobileLogo,el('span','Team Matchup Tool'));board.append(mobileHead,exit);}
   board.append(pool('away'),edge,layout,el('div',active.ownName,'p-team-edge own'),pool('own'));syncPairingFocus();
   spacePoolNames(board);
   board.querySelectorAll('.p-pool .p-cards').forEach((e,i)=>{e.scrollLeft=poolOffsets[i]||0;});
 }else if(document.body.classList.contains('workspace-focused')&&inWorkspace()&&phoneLayout()){
   board.classList.add('p-active-board','p-focus-completed');
   const exit=pairingFocusButton();exit.classList.add('p-focus-exit');
   const mobileHead=el('div',null,'p-mobile-focus-head');const mobileLogo=el('img',null,'p-mobile-focus-logo');mobileLogo.src='./tmt-logo.webp?v=0.14.0-r3';mobileLogo.alt='TMT';mobileLogo.width=28;mobileLogo.height=28;mobileHead.append(mobileLogo,el('span','Team Matchup Tool'));board.append(mobileHead,exit);
   const layout=el('div',null,'p-layout');layout.append(matrixPanel());board.append(layout,el('p',TMTI18n.t("Appariement terminé. Tous les matchs sont validés."),'p-completed-message'));syncPairingFocus();
 }else {document.body.classList.remove('workspace-focused');syncWorkspaceFocus();board.append(matrixPanel(),el('p',TMTI18n.t("Appariement terminé. Tous les matchs sont validés.")));}
 const completedFocus=board.classList.contains('p-focus-completed');
 const dock=el('div',null,'p-bottom-dock');dock.append(cycleProgress(n,s));if(s.phase!=='done'||completedFocus)dock.append(matrixHoldButton(board));board.append(dock);
 if(active.liveRoom?.guest){
   strategies.classList.add('p-guest-strategies');
   strategies.querySelectorAll('input,button').forEach(control=>{control.disabled=true;});
 }
 if(livePreviewSpectator()){
   strategies.hidden=true;
   board.querySelector('.p-matrix-panel')?.remove();
   board.querySelector('.p-decision')?.remove();
   board.querySelectorAll('.p-card,.p-matrix-hold').forEach(control=>{control.disabled=true;});
 }
 const result=results();if((active.liveShowRecap??resultsOpen)&&s.phase!=='done')result.open=true;active.liveShowRecap=null;if(completedFocus){const rows=el('div',null,'p-completed-rows');for(const row of result.querySelectorAll('.p-result'))rows.append(row);result.querySelector('summary').after(rows);}board.append(result);
 if(s.phase==='done'){
   result.after(pairingHistory(historyOpen));
   if(active.liveRoom?.realGuest){
    const discovery=el('div',null,'p-controls');
    discovery.append(button(TMTI18n.t("Découvrir TMT"),()=>location.assign(location.pathname)));
    board.append(discovery);
   }
   const controls=el('div',null,'p-controls');
   const back=button(TMTI18n.t("← Retour"),previous);back.disabled=!!active.liveDemo||!active.history.length||livePreviewSpectator();
   controls.append(back);if(!completedFocus)controls.append(button(inWorkspace()?TMTI18n.t("Retour au résumé"):TMTI18n.t("Fermer"),close,'primary'));board.append(controls);
 }
 board.append(el('div',TMTI18n.t(active.liveRoom?.guest?'Sélectionnée':"✓ Sélectionnée · ✧ Recommandée (doré)"),'p-legend'),el('p',TMTI18n.t("Suivi sauvegardé sur cet appareil uniquement."),'p-footnote'));if(active.storageError)board.append(el('p',active.storageError,'warning'));dlg.scrollTop=scroll;const newWrap=dlg.querySelector('.p-matrix-wrap');if(newWrap)newWrap.scrollLeft=matrixScroll;const newLayout=board.querySelector('.p-layout'),newCenter=board.querySelector('.p-center');if(newLayout)newLayout.scrollTop=layoutScroll;if(newCenter)newCenter.scrollTop=centerScroll;board.scrollTop=boardScroll;
 for(const card of board.querySelectorAll(cardToneSelector)){
   const prior=priorCardTones.get(cardToneKey(card));
   if(!prior||typeof card.animate!=='function')continue;
   const duration=prior.end-performance.now();
   if(duration<=0)continue;
   const from=prior.tone,to=cardTone(card),options={duration,easing:'cubic-bezier(.333,0,.667,1)'};
   let animated=false;
   if(Object.keys(to.face).some(property=>from.face[property]!==to.face[property])){
    card.animate([from.face,to.face],options);animated=true;
   }
   if(from.imageOpacity!==null&&to.imageOpacity!==null&&from.imageOpacity!==to.imageOpacity){
    card.querySelector('img').animate([{opacity:from.imageOpacity},{opacity:to.imageOpacity}],options);animated=true;
   }
   if(animated)cardToneEnds.set(card,prior.end);
 }
 updateMatrixLayout();scheduleBoardLayout();
 if(pageScroll!==null&&window.scrollY!==pageScroll)window.scrollTo({top:pageScroll,behavior:'instant'});
 // The layout fitter runs in the next frame and may resize cards. Restore
 // only if the user hasn't scrolled in the meantime, and only on this board.
 const expectedScroll=window.scrollY;
 requestAnimationFrame(()=>{if(!board.isConnected||!isOpen())return;
   if(pageScroll!==null&&window.scrollY===expectedScroll&&window.scrollY!==pageScroll)window.scrollTo({top:pageScroll,behavior:'instant'});
   const h=board.querySelector('.p-decision-hints');if(h&&active.hintSizeKey===sizeKey)active.hintHeight=Math.max(active.hintHeight,h.offsetHeight);
 });
}
/* Read-only A30 preview: real render and layout, never launch or persist.
   Only the dedicated document loads the isolated fixture, not the application. */
if(location.pathname.endsWith('/pairing-preview.html')&&window.TMTPreviewFixture&&!session&&!data){
 active=window.TMTPreviewFixture;active.history=[fresh()];
 decisionKey=adviceDecisionKey();rec={phase:'offer',own:[2,3],away:[],comparison:{recommended:10,alternative:10,alternativeChoice:[2,4]}};
 active.revealAdvice=rec;active.revealElapsed=cardHighlightDuration;dlg.hidden=false;render();dlg.inert=true;
 document.fonts.ready.then(()=>{
  scheduleBoardLayout();
  updateMatrixLayout();
  requestAnimationFrame(()=>{
   const origin=dlg.querySelector('.p-pool.own .p-card')?.getBoundingClientRect();
   const target=dlg.querySelector('.p-lane.own .p-second-attacker.p-card');
   animateCardPlacement(origin,target);
  });
 });return;
}
open.onclick=launch;window.PairingUI={refresh,isOpen,exitFocus:exitPairingFocus,setGuideReserve,syncStatus:()=>{const t=dlg.querySelector('.p-sync');if(t)t.textContent=localDemo?TMTI18n.t("Démonstration · données locales"):online?TMTI18n.t("Synchronisation automatique"):TMTI18n.t("Hors ligne · données locales");if(isOpen())updateAdvice();}};if(session&&data)refresh();
})();
