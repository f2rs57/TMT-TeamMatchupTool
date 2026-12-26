/* TMT: explicit application update, separate from normal data refresh. */
(()=>{'use strict';
 const messages={
 fr:['Une nouvelle version de TMT est prête. Enregistre les modifications non validées avant de continuer. Recharger maintenant ?','Une opération est en cours. Termine-la puis actualise.','Ferme les autres onglets TMT puis actualise.','Mise à jour indisponible. Réessaie plus tard.'],
 en:['A new TMT version is ready. Save unconfirmed changes before continuing. Reload now?','An operation is in progress. Finish it, then refresh.','Close the other TMT tabs, then refresh.','Update unavailable. Try again later.'],
 de:['Eine neue TMT-Version ist bereit. Speichere unbestätigte Änderungen. Jetzt neu laden?','Ein Vorgang läuft. Beende ihn und aktualisiere erneut.','Schließe andere TMT-Tabs und aktualisiere erneut.','Update nicht verfügbar. Versuche es später erneut.'],
 it:['Una nuova versione di TMT è pronta. Salva le modifiche non confermate. Ricaricare ora?','Operazione in corso. Completala e aggiorna.','Chiudi le altre schede TMT e aggiorna.','Aggiornamento non disponibile. Riprova più tardi.'],
 es:['Hay una nueva versión de TMT. Guarda los cambios pendientes. ¿Recargar ahora?','Hay una operación en curso. Termínala y actualiza.','Cierra las otras pestañas TMT y actualiza.','Actualización no disponible. Inténtalo más tarde.'],
 pl:['Nowa wersja TMT jest gotowa. Zapisz niezatwierdzone zmiany. Odświeżyć teraz?','Trwa operacja. Zakończ ją i odśwież.','Zamknij pozostałe karty TMT i odśwież.','Aktualizacja niedostępna. Spróbuj ponownie później.']};
 const msg=i=>(messages[document.documentElement.lang.split('-')[0]]||messages.en)[i];
 const labels={
 fr:['Nouvelle version disponible : ','Mettre à jour','Version exécutée : ','Dernière version vérifiée : '],
 en:['New version available: ','Update','Running version: ','Latest verified version: '],
 de:['Neue Version verfügbar: ','Aktualisieren','Aktive Version: ','Letzte geprüfte Version: '],
 it:['Nuova versione disponibile: ','Aggiorna','Versione in uso: ','Ultima versione verificata: '],
 es:['Nueva versión disponible: ','Actualizar','Versión en uso: ','Última versión verificada: '],
 pl:['Dostępna nowa wersja: ','Aktualizuj','Uruchomiona wersja: ','Ostatnia sprawdzona wersja: ']};
 const words=()=>labels[document.documentElement.lang.split('-')[0]]||labels.en;
 const installed=document.querySelector('meta[name="tmt-release"]')?.content;
 const installedVersion=document.querySelector('meta[name="tmt-version"]')?.content;
 const phases={
 fr:{migration:'Vérification et migration de la session…',download:'Téléchargement de la nouvelle version…',activate:'Mise à jour de TMT en cours…'},
 en:{migration:'Checking and migrating the session…',download:'Downloading the new version…',activate:'Updating TMT…'},
 de:{migration:'Sitzung wird geprüft und migriert…',download:'Neue Version wird geladen…',activate:'TMT wird aktualisiert…'},
 it:{migration:'Verifica e migrazione della sessione…',download:'Download della nuova versione…',activate:'Aggiornamento di TMT…'},
 es:{migration:'Comprobación y migración de la sesión…',download:'Descarga de la nueva versión…',activate:'Actualizando TMT…'},
 pl:{migration:'Sprawdzanie i migracja sesji…',download:'Pobieranie nowej wersji…',activate:'Aktualizowanie TMT…'}};
 const phaseLabel=phase=>(phases[document.documentElement.lang.split('-')[0]]||phases.en)[phase]||'';
 let running=false,config=null,latest=null,lastCheck=0,interacted=false,phase='',manualBusy=false,checkDone=Promise.resolve();
 function setPhase(options,next){phase=next;options?.onPhase?.(next,phaseLabel(next));}
 // During the committed reload transition, prevent any new UI writes.
 for(const type of ['click','submit','beforeinput','keydown'])document.addEventListener(type,e=>{
  if(phase==='activate'&&!e.target?.closest?.('#r02Status,.r02-tooltip')){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 const status=document.getElementById('tmtReleaseStatus'),button=document.getElementById('tmtReleaseUpdate'),label=document.getElementById('tmtReleaseLabel'),feedback=document.getElementById('tmtReleaseFeedback');
 const extra={
 fr:['Vérification de la version et des données…','Connexion réseau nécessaire.','Mise à jour pas encore prête. Ferme les autres onglets TMT puis réessaie.','Version actuelle à jour.','Données actualisées.','Actualisation impossible pour le moment. Réessaie.','Mise à jour annulée.'],
 en:['Checking version and data…','Network connection required.','Update not ready yet. Close other TMT tabs and try again.','Current version is up to date.','Data refreshed.','Unable to refresh right now. Try again.','Update cancelled.'],
 de:['Version und Daten werden geprüft…','Netzwerkverbindung erforderlich.','Update noch nicht bereit. Schließe andere TMT-Tabs und versuche es erneut.','Aktuelle Version ist auf dem neuesten Stand.','Daten aktualisiert.','Aktualisierung derzeit nicht möglich. Versuche es erneut.','Update abgebrochen.'],
 it:['Verifica della versione e dei dati…','Connessione di rete necessaria.','Aggiornamento non ancora pronto. Chiudi le altre schede TMT e riprova.','La versione corrente è aggiornata.','Dati aggiornati.','Impossibile aggiornare ora. Riprova.','Aggiornamento annullato.'],
 es:['Comprobando versión y datos…','Se necesita conexión de red.','Actualización aún no disponible. Cierra las otras pestañas TMT e inténtalo de nuevo.','La versión actual está al día.','Datos actualizados.','No se puede actualizar ahora. Inténtalo de nuevo.','Actualización cancelada.'],
 pl:['Sprawdzanie wersji i danych…','Wymagane połączenie z siecią.','Aktualizacja nie jest jeszcze gotowa. Zamknij pozostałe karty TMT i spróbuj ponownie.','Aktualna wersja jest najnowsza.','Dane odświeżone.','Nie można teraz odświeżyć. Spróbuj ponownie.','Aktualizacja anulowana.']};
 const detail=i=>(extra[document.documentElement.lang.split('-')[0]]||extra.en)[i];
 function inform(options,text){
  if(feedback){feedback.textContent=text;feedback.hidden=!text;}
  options?.notify?.(text);
 }
 for(const event of ['pointerdown','keydown','input','touchstart'])document.addEventListener(event,()=>{interacted=true;},{capture:true,passive:true});
 function timeout(p,ms){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('timeout')),ms);})]).finally(()=>clearTimeout(t));}
 function valid(m){return m?.schema===1&&typeof m.version==='string'&&/^\d+\.\d+\.\d+$/.test(m.version)&&typeof m.release==='string'&&m.release.startsWith(m.version+'-prod-')&&/^\d+\.\d+\.\d+-prod-\d{8}-r\d+$/.test(m.release);}
 async function metadata(){
  const url=new URL('./release.json',location.href);url.searchParams.set('_',String(Date.now()));
  const r=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(7000)});
  if(!r.ok||r.redirected)throw Error('Release metadata unavailable');
  const m=await r.json();if(!valid(m))throw Error('Invalid release metadata');return m;
 }
 const reloadKey='tmt-prod:application-update';
 const reloaded={
 fr:'Page rechargée. Version active',en:'Page reloaded. Active version',
 de:'Seite neu geladen. Aktive Version',it:'Pagina ricaricata. Versione attiva',
 es:'Página recargada. Versión activa',pl:'Strona przeładowana. Aktywna wersja'};
 function render(){
  const w=words(),remote=latest&&latest.release!==installed;
  if(label)label.title=w[2]+installedVersion+(latest?' · '+w[3]+latest.version:'');
  if(status&&button){status.hidden=!remote&&(!feedback||feedback.hidden);button.hidden=!remote;button.textContent=remote?w[0]+latest.version+' — '+w[1]:w[1];}
 }
 async function waiting(reg){if(reg.waiting)return reg.waiting;if(!reg.installing)return null;const worker=reg.installing;await timeout(new Promise(resolve=>{const done=()=>{if(['installed','activated','redundant'].includes(worker.state)){worker.removeEventListener('statechange',done);resolve();}};worker.addEventListener('statechange',done);done();}),20000);return reg.waiting;}
 async function message(worker,data){
  const channel=new MessageChannel();
  try{return await timeout(new Promise(resolve=>{channel.port1.onmessage=e=>resolve(e.data);worker.postMessage(data,[channel.port2]);}),5000);}
  finally{channel.port1.close();}
 }
 async function activate(worker,release){
  let listener;const changed=new Promise(resolve=>{listener=()=>resolve();navigator.serviceWorker.addEventListener('controllerchange',listener,{once:true});});
  try{const result=await message(worker,{type:'TMT_ACTIVATE_UPDATE',release});if(!result?.ok)return result?.reason||'error';await timeout(changed,15000);return 'activated';}
  finally{navigator.serviceWorker.removeEventListener('controllerchange',listener);}
 }
 async function check({manual=false,force=false,options=config}={}){
  const report=(text,result='blocked')=>{if(manual)inform(options,text);return result;};
  if(running||!options||!installed||!options.hostOK())return report(detail(5));
  if(!navigator.onLine)return report(detail(1));
  if(!force&&Date.now()-lastCheck<60000)return 'skipped';
  running=true;let done;checkDone=new Promise(resolve=>{done=resolve;});lastCheck=Date.now();
  try{
   latest=await metadata();render();
   if(latest.release===installed)return 'current';
   if(!('serviceWorker'in navigator)||!navigator.serviceWorker.controller)return report(detail(2));
   const reg=await navigator.serviceWorker.getRegistration(location.href);
   if(!reg||reg.scope!==new URL('./',location.href).href)return report(detail(2));
   let candidate=reg.waiting;
   if(!candidate){setPhase(options,'download');await timeout(reg.update(),20000);candidate=await waiting(reg);setPhase(options,'');}
   // A previous tab may already have activated the matching release.
   const active=!candidate&&reg.active===navigator.serviceWorker.controller?reg.active:null;
   const target=candidate||active;
   if(!target)return report(detail(2));
   const info=await message(target,{type:'TMT_RELEASE_INFO'});
   if(info?.release!==latest.release)return report(detail(2));
   if(!options.canReload())return report(msg(1));
   if(manual){if(!window.confirm(msg(0)))return report(detail(6),'cancelled');}
   else if(interacted||manualBusy||!options.canAutoReload())return 'deferred';
   if(!navigator.onLine)return report(detail(1));
   if(!options.canReload()||(!manual&&(interacted||manualBusy||!options.canAutoReload())))return report(msg(1));
   setPhase(options,'activate');
   const outcome=active?'activated':await activate(candidate,latest.release);
   if(outcome==='activated'){
    try{sessionStorage.setItem(reloadKey,latest.release);}catch{}
    location.reload();
    return 'updated';
   }
   setPhase(options,'');return report(msg(outcome==='other-tabs'?2:3));
  }catch{setPhase(options,'');return report(msg(3));}
  finally{running=false;done();if(phase&&phase!=='activate')setPhase(options,'');}
 }
 async function runManual(options,refreshData){
  if(manualBusy){inform(options,detail(0));return false;}
  manualBusy=true;
  const refresh=document.getElementById('refresh');
  if(button)button.setAttribute('aria-busy','true');
  if(refresh)refresh.setAttribute('aria-busy','true');
  inform(options,detail(0));
  try{
   // A foreground click waits for the background probe instead of silently losing it.
   if(running)await checkDone;
   const result=await check({manual:true,force:true,options});
   if(result==='updated')return true;
   if(refreshData&&options?.refreshData){
    const ok=await options.refreshData();
    if(result==='current')inform(options,ok?detail(4):detail(5));
   }else if(result==='current')inform(options,detail(3));
   return false;
  }catch{inform(options,detail(5));return false;}
  finally{manualBusy=false;if(button)button.removeAttribute('aria-busy');if(refresh)refresh.removeAttribute('aria-busy');}
 }
 function start(options){
  if(config)return;config=options;
  let expected;
  try{expected=sessionStorage.getItem(reloadKey);if(expected)sessionStorage.removeItem(reloadKey);}catch{}
  if(expected&&expected===installed&&feedback){
   const text=reloaded[document.documentElement.lang.split('-')[0]]||reloaded.en;
   feedback.textContent=text+' '+installedVersion+'.';
   feedback.hidden=false;
  }
  render();
  if(button)button.onclick=()=>void runManual(config,false);
  const probe=()=>{if(!manualBusy&&document.visibilityState==='visible')void check();};
  window.addEventListener('online',()=>{if(!manualBusy)void check({force:true});});
  document.addEventListener('visibilitychange',probe);
  window.addEventListener('pageshow',probe);
  setInterval(probe,60000);
  probe();
 }
 async function refresh(options){return runManual(config||options,true);}
 window.TMTAppUpdate=Object.freeze({start,refresh,phaseLabel});
})();
