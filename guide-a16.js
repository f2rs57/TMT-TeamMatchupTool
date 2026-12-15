/* A16 — read-only, role- and round-aware preparation guide. */
(()=>{'use strict';
const bookText={
"Choisir les défenseurs":["Choose defenders","Verteidiger wählen","Scegli i difensori","Elegir defensores","Wybierz obrońców"],
"Choisir les attaquants":["Choose attackers","Angreifer wählen","Scegli gli attaccanti","Elegir atacantes","Wybierz atakujących"],
"Retenir les attaquants":["Accept attackers","Angreifer annehmen","Accetta gli attaccanti","Aceptar atacantes","Zaakceptuj atakujących"],
"Mon appariement":["My pairing","Meine Paarungen","I miei abbinamenti","Mis emparejamientos","Moje parowanie"],
"Ma préparation":["My preparation","Meine Vorbereitung","La mia preparazione","Mi preparación","Moje przygotowanie"],
"Progression de la préparation":["Preparation progress","Vorbereitungsfortschritt","Avanzamento della preparazione","Progreso de preparación","Postęp przygotowania"],
"Confirmation manuelle, pour cette ronde et cette page.":["Manual confirmation for this round and page.","Manuelle Bestätigung für diese Runde und Seite.","Conferma manuale per questo turno e questa pagina.","Confirmación manual para esta ronda y página.","Ręczne potwierdzenie dla tej rundy i strony."],
"En attente de la rencontre.":["Waiting for the matchup.","Warten auf die Begegnung.","In attesa dell'incontro.","En espera del encuentro.","Oczekiwanie na spotkanie."],
"estimations renseignées":["estimates entered","Einschätzungen erfasst","stime inserite","estimaciones introducidas","wpisanych ocen"],
"Choisis une stratégie ou commence avec celle par défaut.":["Choose a strategy or start with the default.","Wähle eine Strategie oder beginne mit der Standardstrategie.","Scegli una strategia o inizia con quella predefinita.","Elige una estrategia o empieza con la predeterminada.","Wybierz strategię lub zacznij od domyślnej."],
"Erreur ou conflit : vérifie la synchronisation.":["Error or conflict: check synchronisation.","Fehler oder Konflikt: Synchronisierung prüfen.","Errore o conflitto: verifica la sincronizzazione.","Error o conflicto: comprueba la sincronización.","Błąd lub konflikt: sprawdź synchronizację."],
"saisie(s) en attente sur cet appareil":["entries pending on this device","ausstehende Einträge auf diesem Gerät","voci in attesa su questo dispositivo","entradas pendientes en este dispositivo","wpisów oczekujących na tym urządzeniu"],
"Aucune saisie en attente sur cet appareil.":["No pending entries on this device.","Keine ausstehenden Einträge auf diesem Gerät.","Nessuna voce in attesa su questo dispositivo.","No hay entradas pendientes en este dispositivo.","Brak oczekujących wpisów na tym urządzeniu."],
"Hors connexion : confirmation serveur indisponible.":["Offline: server confirmation unavailable.","Offline: Serverbestätigung nicht verfügbar.","Offline: conferma del server non disponibile.","Sin conexión: confirmación del servidor no disponible.","Offline: potwierdzenie serwera niedostępne."],
"Vérification en cours.":["Checking…","Prüfung läuft…","Verifica in corso…","Comprobando…","Sprawdzanie…"],
"L’appariement est sauvegardé sur cet appareil uniquement.":["Pairing is saved on this device only.","Die Paarungen werden nur auf diesem Gerät gespeichert.","Gli abbinamenti sono salvati solo su questo dispositivo.","Los emparejamientos se guardan solo en este dispositivo.","Parowanie zapisano tylko na tym urządzeniu."],
"Assistant d’appariement non activé pour cette équipe.":["Pairing assistant is not enabled for this team.","Paarungsassistent für dieses Team nicht aktiviert.","Assistente di abbinamento non attivo per questa squadra.","Asistente de emparejamientos no activado para este equipo.","Asystent parowania nie jest włączony dla tej drużyny."],
"Démonstration locale : aucune synchronisation serveur.":["Local demo: no server synchronisation.","Lokale Demo: keine Serversynchronisierung.","Demo locale: nessuna sincronizzazione con il server.","Demo local: sin sincronización con el servidor.","Demo lokalne: brak synchronizacji z serwerem."],
"Le guide ne bloque aucune action.":["The guide does not block any action.","Der Leitfaden blockiert keine Aktion.","La guida non blocca alcuna azione.","La guía no bloquea ninguna acción.","Przewodnik nie blokuje żadnych działań."],
"Guide de préparation":["Preparation guide","Vorbereitungsleitfaden","Guida alla preparazione","Guía de preparación","Przewodnik przygotowania"],
"Ouvrir cette étape":["Open this step","Diesen Schritt öffnen","Apri questo passaggio","Abrir este paso","Otwórz ten krok"],
"J’ai consulté les listes.":["I have read the army lists.","Ich habe die Armeelisten gelesen.","Ho consultato le liste.","He consultado las listas.","Przeczytałem rozpiski armii."],
"Équipe adverse disponible":["Opponent team available","Gegnerisches Team verfügbar","Squadra avversaria disponibile","Equipo rival disponible","Drużyna przeciwnika dostępna"],
"Renseigner le scénario":["Enter the scenario","Szenario eintragen","Inserisci lo scenario","Introducir el escenario","Wprowadź scenariusz"],
"Scénario disponible":["Scenario available","Szenario verfügbar","Scenario disponibile","Escenario disponible","Scenariusz dostępny"],
"Consulter les listes adverses":["Read opposing army lists","Gegnerische Armeelisten lesen","Consulta le liste avversarie","Consultar las listas rivales","Przeczytaj rozpiski przeciwników"],
"Compléter mes estimations":["Complete my estimates","Meine Einschätzungen vervollständigen","Completa le mie stime","Completar mis estimaciones","Uzupełnij moje oceny"],
"Compléter la matrice collective":["Complete the team matrix","Teammatrix vervollständigen","Completa la matrice di squadra","Completar la matriz del equipo","Uzupełnij macierz drużyny"],
"Choisir une stratégie":["Choose a strategy","Strategie wählen","Scegli una strategia","Elegir una estrategia","Wybierz strategię"],
"Effectuer les appariements":["Complete the pairings","Paarungen abschließen","Completa gli abbinamenti","Completar los emparejamientos","Zakończ parowanie"],
"Synchroniser les saisies":["Synchronise entries","Einträge synchronisieren","Sincronizza le voci","Sincronizar las entradas","Synchronizuj wpisy"],
"Choisis et enregistre ton adversaire.":["Choose and save your opponent.","Wähle und speichere deinen Gegner.","Scegli e salva l'avversario.","Elige y guarda el rival.","Wybierz i zapisz przeciwnika."],
"Le capitaine doit enregistrer la rencontre.":["The captain must save the matchup.","Der Kapitän muss die Begegnung speichern.","Il capitano deve salvare l'incontro.","El capitán debe guardar el encuentro.","Kapitan musi zapisać spotkanie."],
"Enregistre le déploiement et l’objectif.":["Save the deployment and objective.","Aufstellung und Ziel speichern.","Salva lo schieramento e l'obiettivo.","Guarda el despliegue y el objetivo.","Zapisz rozstawienie i cel."],
"Le scénario est renseigné par le capitaine.":["The captain enters the scenario.","Der Kapitän trägt das Szenario ein.","Il capitano inserisce lo scenario.","El capitán introduce el escenario.","Kapitan wprowadza scenariusz."],
"Terminé":["Done","Abgeschlossen","Completato","Completado","Ukończono"],
"À faire maintenant":["Do now","Jetzt erledigen","Da fare ora","Hacer ahora","Do zrobienia teraz"],
"À faire":["To do","Offen","Da fare","Pendiente","Do zrobienia"]
};const t=key=>{const i=['en','de','it','es','pl'].indexOf(TMTI18n.lang);return i>=0&&Object.hasOwn(bookText,key)?bookText[key][i]:TMTI18n.t(key);};
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,cls,fn)=>{const b=node('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;};
const trigger=button(null,'a16-trigger',openGuide);trigger.id='a16GuideButton';trigger.hidden=true;trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','a16Guide');trigger.setAttribute('aria-expanded','false');
trigger.innerHTML='<svg viewBox="0 0 110 110" width="34" height="34" aria-hidden="true"><circle class="a16-ring-track" cx="55" cy="55" r="44"/><circle class="a16-ring-progress" cx="55" cy="55" r="44" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 55 55)"/><g class="a18-waves" fill="none" stroke="#c59a43" stroke-width="2.2"><circle class="a18-wave a18-wave-one" cx="55" cy="55" r="44"/><circle class="a18-wave a18-wave-two" cx="55" cy="55" r="44"/></g><g class="a18-open-book" transform="translate(27 33)" stroke="#96743c" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><path d="M4 5L0 8V43Q15 37 28 45Q41 37 56 43V8L52 5" fill="#d9c49c"/><path class="a16-book-pages" d="M4 1Q18 -2 28 8Q39 -2 52 1V36Q39 33 28 42Q17 33 4 36Z" fill="#fcf3dc"/><path d="M28 8V42" fill="none"/><path d="M34 0H46V25L40 20L34 25Z" fill="#a9823d" stroke-width="1"/><path d="M40 4Q35 10 40 14Q45 10 40 4M40 15Q34 7 36 15L40 18L44 15Q46 7 40 15M37 18H43M40 16V21" fill="#fff1cd" stroke="#fff1cd" stroke-width=".8"/><g class="a18-page" transform="translate(28 8)"><path d="M0 0Q12 -10 24 -7V28Q12 25 0 34Z" fill="#fff8e4" stroke="#96743c" stroke-width="1.7"/><path d="M5 5Q12 0 19 0M5 11Q12 6 19 6M5 17Q12 12 19 12" stroke="#bdab83" stroke-width="1.1" fill="none"/></g></g><g class="a18-closed-book"><circle cx="55" cy="55" r="36" fill="#a1be78" opacity=".15"/><circle cx="55" cy="55" r="30" fill="#a1be78" opacity=".13"/><g transform="translate(39.6 32)" stroke="#96743c" stroke-linejoin="round" stroke-linecap="round"><path d="M0 3H28.8V45H2Q0 45 0 42Z" fill="#d9c49c" stroke-width="2"/><path d="M3 5H30.8V40H3Z" fill="#fcf3dc" stroke-width="1.5"/><path d="M0 0H30.8V37H3Q0 37 0 40Z" fill="#a9823d" stroke-width="1.6"/><path d="M4 3H27V33H4Z" fill="none" stroke="#e9cf95" stroke-width="1.4"/><path d="M9 10L15.4 5 21.8 10 15.4 15Z" fill="#e9cf95" stroke-width="1"/><path d="M12 37H20V47L16 43 12 47Z" fill="#659343" stroke="#466b33" stroke-width="1.2"/></g></g></svg>';
$('workspaceRoundControls').append(trigger);
const dialog=node('dialog',null,'a16-dialog');dialog.id='a16Guide';dialog.setAttribute('aria-labelledby','a16Title');
const header=node('div',null,'a16-heading'),title=node('h2');title.id='a16Title';
title.tabIndex=-1;header.append(title);
const subtitle=node('p',null,'a16-subtitle'),progress=node('div',null,'a16-progress'),track=node('progress'),count=node('strong');track.max=1;track.setAttribute('aria-label',t('Progression de la préparation'));progress.append(track,count);
const stepsHost=node('ol',null,'a16-steps'),foot=node('p',null,'a16-foot');const scrollWrap=node('div',null,'a16-scroll-wrap'),scrollBody=node('div',null,'a16-scroll-body'),scrollRail=node('span',null,'a16-scroll-rail'),scrollThumb=node('span',null,'a16-scroll-thumb');scrollRail.setAttribute('aria-hidden','true');scrollRail.append(scrollThumb);scrollBody.append(stepsHost,foot);scrollWrap.append(scrollBody,scrollRail);dialog.append(header,subtitle,progress,scrollWrap);document.body.append(dialog);
const mobileGuide=matchMedia('(max-width:700px)');
function updateScrollIndicator(){const h=scrollBody.clientHeight,range=scrollBody.scrollHeight-h,overflow=mobileGuide.matches&&dialog.open&&h>0&&range>1;scrollRail.hidden=!overflow;if(!overflow)return;const rail=scrollRail.clientHeight,thumb=Math.min(rail,Math.max(18,rail*h/scrollBody.scrollHeight));scrollThumb.style.height=thumb+'px';scrollThumb.style.transform=`translateY(${(rail-thumb)*Math.max(0,Math.min(1,scrollBody.scrollTop/range))}px)`;}
scrollBody.addEventListener('scroll',updateScrollIndicator,{passive:true});
// Never observe the closed guide: Firefox may flush unrelated loading preview frames.
const guideResizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(updateScrollIndicator):null;
function observeGuide(){guideResizeObserver?.observe(scrollBody);guideResizeObserver?.observe(stepsHost);}
let frame=0,previousSignature='',ackScope='',listsRead=false,dialogScope='',navigateAfterClose=false;
// RC3: one recurring reminder, start-to-start 10 s; no animation in the open guide.
const a18ReduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const A18_INTERVAL=10000;
let a18ActiveScope='',a18Complete=true,a18Timer=null,a18EndTimer=null,a18EligibleBefore=false,a18View='';
function a18Stop(){if(a18EndTimer!==null){clearTimeout(a18EndTimer);a18EndTimer=null;}trigger.classList.remove('a18-attention');}
function a18Cancel(){if(a18Timer!==null){clearTimeout(a18Timer);a18Timer=null;}a18Stop();a18EligibleBefore=false;}
function a18Eligible(){return !!a18ActiveScope&&!a18Complete&&!trigger.hidden&&trigger.getClientRects().length>0&&!dialog.open&&!a18ReduceMotion.matches&&document.visibilityState==='visible';}
function a18Schedule(delay=A18_INTERVAL){if(a18Timer!==null)clearTimeout(a18Timer);a18Timer=setTimeout(()=>{a18Timer=null;if(!a18Eligible()){a18Cancel();return;}a18Pulse();},delay);}
function a18Pulse(){if(!a18Eligible()){a18Cancel();return;}a18Stop();trigger.classList.add('a18-attention');a18EndTimer=setTimeout(a18Stop,2320);a18EligibleBefore=true;a18Schedule();}
function a18Attention(scope,complete){
 const view=document.body.dataset.workspaceView||'';
 if(a18ActiveScope!==scope||(view==='pairing'&&a18View!==view))a18Cancel();
 a18ActiveScope=scope;a18Complete=complete;a18View=view;
 if(!a18Eligible()){a18Cancel();return;}
 if(!a18EligibleBefore){a18Pulse();}
}
trigger.addEventListener('animationend',e=>{if(e.animationName==='tmtA18PageTurn')a18Stop();});
a18ReduceMotion.addEventListener('change',()=>{if(a18ReduceMotion.matches)a18Cancel();else refresh();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')a18Cancel();else refresh();});
trigger.addEventListener('click',a18Cancel,true);
const phaseNames={def:'Choisir les défenseurs',offer:'Choisir les attaquants',accept:'Retenir les attaquants',done:'Appariement terminé'};
const strategyNames={defensive:'Défensive',global:'Défensive',balanced:'Équilibrée',high:'Offensive'};
function savedPairing(m,own,away){
 if(!m||!pairingEnabled()||own.length!==away.length||![3,4,5,6,8].includes(own.length))return null;
 const s=read(prefix+'pairing09:'+session.user.id+':'+m.id,null);
 if(s?.version!==1||JSON.stringify(s.rosters)!==JSON.stringify([own.map(p=>p.id),away.map(p=>p.id)])||!Object.hasOwn(strategyNames,s.strategy)||!Object.hasOwn(phaseNames,s.state?.phase)||!Array.isArray(s.history)||!Array.isArray(s.state.matches))return null;
 const pairs=s.state.matches,n=own.length;
 if(pairs.length>n||!pairs.every(p=>Array.isArray(p)&&p.length===2&&p.every(i=>Number.isInteger(i)&&i>=0&&i<n))||new Set(pairs.map(p=>p[0])).size!==pairs.length||new Set(pairs.map(p=>p[1])).size!==pairs.length||(s.state.phase==='done')!==(pairs.length===n))return null;
 return s;
}
function snapshot(){
 if(!inWorkspace()||$('app').hidden||demoUnavailable||demoDenied()||!tour())return null;
 const w=who(),own=roster(context.team),p=own.find(x=>x.id===w?.player_id);
 if(!p||!['captain','player'].includes(w?.role))return null;
 const captain=w.role==='captain',m=match(),away=m?roster(m.opponent_team_id):[],r=round(),n=away.length;
 const scope=JSON.stringify([session.user.id,w.id,context.t,context.team,context.r,m?.id||'',away.map(q=>q.id)]);
 if(ackScope!==scope){ackScope=scope;listsRead=false;}
 const hasMatch=!!m&&n>0,hasScenario=!!r?.deployment&&!!r?.primary_objective&&!(captain&&roundDrafts.has(roundKey()));
 // Match the existing value() precedence without repeatedly scanning the full tournament.
 const records=new Map();if(hasMatch)for(const e of data.estimates||[]){if(e.matchup_id===m.id){const k=key(m.id,e.player_id,e.opponent_player_id);if(!records.has(k))records.set(k,e.estimate);}}
 const filledFor=x=>away.filter(q=>{const k=key(m.id,x.id,q.id);return labels.includes(queue[k]?.value??records.get(k)??'');}).length;
 const personal=hasMatch?filledFor(p):0;
 const total=hasMatch?own.length*n:0,filled=hasMatch&&captain?own.reduce((a,x)=>a+filledFor(x),0):0;
 const enabled=captain&&pairingEnabled(),saved=enabled?savedPairing(m,own,away):null;
 const pending=Object.keys(queue).length+pendingContext(),problem=conflicts.size+ctxConflicts.size>0||off01Failed||off01QueueReadFailed||recoveryBlocked||ctxBlocked||ctxFailed;
 const sync=off01State({demo:!!localDemo,network:navigator.onLine,backend:online,flushing,pending:pending>0,conflict:conflicts.size+ctxConflicts.size>0,failed:problem,checking:off01Checking||recoveryStarting||ctxFlushing});
 const personalDone=hasMatch&&personal===n,steps=[];
 const step=(id,label,done,detail,action)=>steps.push({id,label:t(label),done:!!done,detail:detail||'',action:action||''});
 step('match',captain?'Enregistrer la rencontre':'Équipe adverse disponible',hasMatch,hasMatch?(teams().find(x=>x.id===m.opponent_team_id)?.name||''):t(captain?'Choisis et enregistre ton adversaire.':'Le capitaine doit enregistrer la rencontre.'),captain?'opponent':'summary');
 step('scenario',captain?'Renseigner le scénario':'Scénario disponible',hasScenario,hasScenario?[scenarioLabel(r.deployment),scenarioLabel(r.primary_objective)].join(' · '):t(captain?'Enregistre le déploiement et l’objectif.':'Le scénario est renseigné par le capitaine.'),captain?'scenario':'summary');
 if(!captain)step('lists','Consulter les listes adverses',hasMatch&&listsRead,hasMatch?t('Confirmation manuelle, pour cette ronde et cette page.'):t('En attente de la rencontre.'),hasMatch?'lists':'');
 step('estimates','Compléter mes estimations',personalDone,hasMatch?personal+'/'+n+' '+t('estimations renseignées'):t('En attente de la rencontre.'),hasMatch?'estimates':'');
 if(captain){
  step('matrix','Compléter la matrice collective',total>0&&filled===total,hasMatch?filled+'/'+total+' '+t('estimations renseignées'):t('En attente de la rencontre.'),hasMatch?'matrix':'');
  if(enabled){
   step('strategy','Choisir une stratégie',!!saved,saved?t(strategyNames[saved.strategy]):t('Choisis une stratégie ou commence avec celle par défaut.'),hasMatch?'strategy':'');
   step('pairing','Effectuer les appariements',saved?.state.phase==='done',hasMatch?(saved?.state.matches.length||0)+'/'+own.length+' · '+t(phaseNames[saved?.state.phase||'def']):t('En attente de la rencontre.'),hasMatch?'pairing':'');
  }
 }
 if(!localDemo){
  const detail=problem?t('Erreur ou conflit : vérifie la synchronisation.'):
    pending?pending+' '+t('saisie(s) en attente sur cet appareil'):
    sync==='ready'?t('Aucune saisie en attente sur cet appareil.'):
    sync==='offline'?t('Hors connexion : confirmation serveur indisponible.'):t('Vérification en cours.');
  step('sync','Synchroniser les saisies',sync==='ready'&&pending===0&&!problem,detail,'');
 }
 return {scope,captain,steps,foot:[captain&&enabled?t('L’appariement est sauvegardé sur cet appareil uniquement.'):null,captain&&!enabled?t('Assistant d’appariement non activé pour cette équipe.'):null,localDemo?t('Démonstration locale : aucune synchronisation serveur.'):null,t('Le guide ne bloque aucune action.')].filter(Boolean).join(' '),round:t('Ronde ')+context.r};
}
function go(action){
 const routes={opponent:['round','opponent'],scenario:['round','deploy'],summary:['round','captainControls'],lists:['estimates','entries'],estimates:['estimates','entries'],matrix:['summary','matrixSection'],strategy:['pairing','pairingDialog'],pairing:['pairing','pairingDialog']};
 const route=routes[action];if(!route)return;navigateAfterClose=true;dialog.close();selectWorkspaceTab(route[0]);
 requestAnimationFrame(()=>{const target=action==='strategy'?$('pairingDialog').querySelector('.p-strategies'):$(route[1]);if(!target||!target.getClientRects().length)return;const focus=target.matches('select,button')&&!target.disabled?target:target.querySelector('button:not([disabled]),select:not([disabled]),input:not([disabled])');if(focus)focus.focus({preventScroll:true});target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});window.TMPTour?.flash(()=>action==='pairing'?window.TMPTour.pairingTargets():action==='strategy'?$('pairingDialog').querySelector('.p-strategies'):action==='scenario'?window.TMPTour.roundTargets('scenario'):action==='opponent'?window.TMPTour.roundMatchTarget():action==='summary'?window.TMPTour.roundTargets():action==='estimates'?$('entries').querySelector('.foe.todo')||$('entries'):$(route[1]));});
}
function render(){
 const s=snapshot();trigger.hidden=!s;
 if(!s){a18Cancel();a18ActiveScope='';a18Complete=true;previousSignature='';ackScope='';listsRead=false;if(dialog.open)dialog.close();return;}
 const done=s.steps.filter(x=>x.done).length,total=s.steps.length,complete=done===total;
 const aria=t('Guide de préparation')+' · '+done+'/'+total;trigger.title=aria;trigger.setAttribute('aria-label',aria);trigger.classList.toggle('a16-complete',complete);trigger.querySelector('.a16-ring-progress').setAttribute('stroke-dasharray',`${100*done/total} 100`);
 a18Attention(s.scope,complete);
 if(!dialog.open)return;
 if(dialogScope!==s.scope||[...document.querySelectorAll('dialog[open]')].some(x=>x!==dialog)){dialog.close();return;}
 const signature=JSON.stringify([s,listsRead]);if(signature===previousSignature)return;previousSignature=signature;
 const focusId=document.activeElement?.dataset?.a16Focus;
 title.textContent=t(s.captain?'Mon appariement':'Ma préparation');subtitle.textContent=s.round;track.max=total;track.value=done;count.textContent=done+'/'+total;foot.textContent=s.foot;
 const first=s.steps.find(x=>!x.done)?.id;const fragment=document.createDocumentFragment();
 for(const row of s.steps){const li=node('li',null,'a16-step'+(row.done?' a16-done':row.id===first?' a16-next':''));const status=node('span',null,'a16-status');status.innerHTML=statusBanner(row.done?'done':row.id===first?'next':'pending');status.setAttribute('aria-hidden','true');const copy=node('div',null,'a16-copy');copy.append(node('strong',row.label),node('small',row.detail));const state=node('span',t(row.done?'Terminé':row.id===first?'À faire maintenant':'À faire'),'a16-state');copy.append(state);li.append(status,copy);
  if(row.action){const b=button('→','a16-go',()=>go(row.action));b.setAttribute('aria-label',t('Ouvrir cette étape')+' : '+row.label);b.dataset.a16Focus=row.id;li.append(b);}
  if(row.id==='lists'&&row.action){const label=node('label',null,'a16-check');const check=node('input');check.type='checkbox';check.checked=listsRead;check.dataset.a16Focus='confirm-lists';check.addEventListener('change',()=>{listsRead=check.checked;render();});label.append(check,document.createTextNode(t('J’ai consulté les listes.')));copy.append(label);}
  fragment.append(li);
 }
 stepsHost.replaceChildren(fragment);requestAnimationFrame(updateScrollIndicator);if(focusId){const next=[...stepsHost.querySelectorAll('[data-a16-focus]')].find(x=>x.dataset.a16Focus===focusId);next?.focus({preventScroll:true});}
}
function statusBanner(state){
 const palettes={done:['#778957','#526a40','#b5c29b','#fffdf4'],next:['#ad833b','#896326','#e6c57f','#fffdf4'],pending:['#f7f1e4','#c5b495','#e7dac0','#927343']};
 const [fill,edge,inner,ink]=palettes[state];
 const mark=state==='done'?`<path d="m9 15 4 4 8-9" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`:state==='next'?`<path d="M15 7l1.8 5.2 5.2-1.6-3.5 4.1 3.5 4.1-5.2-1.6L15 22l-1.8-4.8-5.2 1.6 3.5-4.1L8 10.6l5.2 1.6Z" fill="${ink}"/>`:`<path d="M10 8h10M10 22h10M11 8c0 3.5 1.7 5 4 7-2.3 2-4 3.5-4 7m8-14c0 3.5-1.7 5-4 7 2.3 2 4 3.5 4 7" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
 return `<svg viewBox="0 0 30 38" aria-hidden="true" focusable="false"><path d="M2 2H28V31L23 28 15 36 7 28 2 31Z" fill="${fill}" stroke="${edge}" stroke-width="1.25"/><path d="M4 4H26V27L23 25.5 15 33 7 25.5 4 27Z" fill="none" stroke="${inner}" stroke-width=".9"/>${mark}</svg>`;
}
function placeGuide(){
 if(!dialog.open)return;
 const r=trigger.getBoundingClientRect(),v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight,x=v?.offsetLeft||0,y=v?.offsetTop||0;
 if((r.bottom<y||r.top>y+h)&&dialog.dataset.tour!=='true'){dialog.close();return;}
 const ring=trigger.querySelector('.a16-ring-track'),svg=trigger.querySelector('svg'),rr=ring.getBoundingClientRect(),stroke=2*svg.getBoundingClientRect().width/110;
 const mobile=matchMedia('(max-width:700px)').matches;
 if(mobile){const width=Math.min(410,Math.floor(w*.92),w-24),left=x+(w-width)/2,band=Math.min(210,Math.floor(h*.38)),tourMode=dialog.dataset.tour==='true';const below=y+h-rr.bottom-18,above=rr.top-y-18,limit=tourMode?Math.max(80,h-band-22):Math.max(80,Math.min(h*.70,Math.max(below,above,Math.min(h*.60,h-24))));let top=tourMode?y+band+10:below>=Math.min(180,limit)?rr.bottom+6:above>=Math.min(180,limit)?Math.max(y+12,rr.top-6-limit):y+(h-limit)/2;dialog.style.width=width+'px';dialog.style.maxHeight=limit+'px';dialog.style.left=left+'px';dialog.style.top=top+'px';dialog.style.bottom='auto';let b=dialog.getBoundingClientRect();top=Math.max(y+10,Math.min(top,y+h-b.height-10));dialog.style.left=(left+left-b.left)+'px';dialog.style.top=(top+Number.parseFloat(dialog.style.top)-b.top)+'px';updateScrollIndicator();return;}
 const right=Math.min(rr.right+stroke,x+w-12),width=Math.min(410,right-x-12),left=right-width;
 const separator=$('workspaceRoundBar').getBoundingClientRect().bottom-.5;
 const ringBottom=rr.bottom+stroke;
 const top=(ringBottom+Math.max(ringBottom,separator))/2;
 const below=y+h-top-12,above=rr.top-stroke-y-12,up=below<160&&above>below;
 const limit=Math.max(60,Math.min(up?above:below,mobile?h*.55:Infinity));
 dialog.style.width=width+'px';dialog.style.left=left+'px';dialog.style.maxHeight=limit+'px';dialog.style.top=(up?'auto':top+'px');dialog.style.bottom=up?(innerHeight-rr.top+stroke+6)+'px':'auto';
 const rect=dialog.getBoundingClientRect(),dx=right-rect.right;
 if(Math.abs(dx)>.05)dialog.style.left=(left+dx)+'px';
 if(!up&&Math.abs(top-rect.top)>.05)dialog.style.top=(top+top-rect.top)+'px';
 updateScrollIndicator();
}
function openGuide(){if(dialog.open){dialog.close();return;}const s=snapshot();if(!s||document.querySelector('dialog[open]'))return;dialogScope=s.scope;previousSignature='';navigateAfterClose=false;dialog.show();observeGuide();scrollBody.scrollTop=0;dialog.scrollTop=0;trigger.setAttribute('aria-expanded','true');render();title.focus({preventScroll:true});placeGuide();requestAnimationFrame(placeGuide);}
// A16r7 — track input modality; do not restore a touch/mouse focus ring.
let guidePointerInput=false;
document.addEventListener('pointerdown',()=>{guidePointerInput=true;trigger.setAttribute('data-a16-pointer-focus','');},true);
document.addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&& !['Shift','Control','Alt','Meta'].includes(e.key)){guidePointerInput=false;trigger.removeAttribute('data-a16-pointer-focus');}},true);
dialog.addEventListener('close',()=>{guideResizeObserver?.disconnect();delete dialog.dataset.tour;trigger.setAttribute('aria-expanded','false');previousSignature='';if(!navigateAfterClose&&!trigger.hidden){if(guidePointerInput){if(document.activeElement===trigger)trigger.blur();}else trigger.focus({preventScroll:true});}navigateAfterClose=false;if(a18Eligible()){a18EligibleBefore=true;a18Schedule();}});
document.addEventListener('pointerdown',e=>{if(dialog.open&&!dialog.contains(e.target)&&!trigger.contains(e.target)&&!e.target.closest?.('.a28-tip')){navigateAfterClose=true;dialog.close();}},true);
document.addEventListener('keydown',e=>{if(dialog.open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dialog.close();}},true);
window.addEventListener('resize',placeGuide);window.addEventListener('scroll',placeGuide,{passive:true});window.visualViewport?.addEventListener('resize',placeGuide);window.visualViewport?.addEventListener('scroll',placeGuide);
function refresh(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;try{render();}catch(e){a18Cancel();trigger.hidden=true;if(dialog.open)dialog.close();console.warn('A16 guide unavailable',e?.name||'Error');}});}
// The last tutorial step enters Summary while its controls are being laid out.
// Open only after a fresh snapshot; unlike a click this cannot close an open book.
function openForTour(){if(dialog.open){dialog.dataset.tour='true';placeGuide();return true;}try{render();if(!trigger.hidden){trigger.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});dialog.dataset.tour='true';openGuide();}}catch(e){console.warn('A16 tour book unavailable',e?.name||'Error');}return dialog.open;}
window.TMTGuide=Object.freeze({refresh,openForTour});
// Pairing saves and rebuilds its board on user decisions; do not observe per-frame animation attributes.
new MutationObserver(refresh).observe($('pairingDialog'),{childList:true});
document.addEventListener('change',e=>{if(e.target.id==='deploy'||e.target.id==='primary')refresh();});
window.addEventListener('storage',e=>{if(e.key?.includes(prefix+'pairing09:'))refresh();});
window.addEventListener('online',refresh);window.addEventListener('offline',refresh);refresh();
})();
