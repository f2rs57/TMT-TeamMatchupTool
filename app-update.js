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
 let running=false;
 function timeout(p,ms){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('timeout')),ms);})]).finally(()=>clearTimeout(t));}
 async function waiting(reg){if(reg.waiting)return reg.waiting;if(!reg.installing)return null;const worker=reg.installing;await timeout(new Promise(resolve=>{const done=()=>{if(['installed','activated','redundant'].includes(worker.state)){worker.removeEventListener('statechange',done);resolve();}};worker.addEventListener('statechange',done);done();}),20000);return reg.waiting;}
 async function activate(worker){const channel=new MessageChannel();let listener;const changed=new Promise(resolve=>{listener=()=>resolve();navigator.serviceWorker.addEventListener('controllerchange',listener,{once:true});});try{const result=await timeout(new Promise(resolve=>{channel.port1.onmessage=e=>resolve(e.data);worker.postMessage({type:'TMT_ACTIVATE_UPDATE'},[channel.port2]);}),5000);if(!result?.ok)return result?.reason||'error';await timeout(changed,15000);return 'activated';}finally{navigator.serviceWorker.removeEventListener('controllerchange',listener);channel.port1.close();}}
 async function refresh({refreshData,canReload,notify}){if(running)return;running=true;try{
  if(!navigator.onLine||!('serviceWorker'in navigator)){await refreshData();return;}
  const reg=await navigator.serviceWorker.getRegistration(location.href);
  if(!reg||reg.scope!==new URL('./',location.href).href){await refreshData();return;}
  let candidate=reg.waiting;
  if(!candidate){await timeout(reg.update(),20000);candidate=await waiting(reg);}
  if(!candidate||!navigator.serviceWorker.controller){await refreshData();return;}
  if(!canReload()){notify(msg(1));return;}
  if(!window.confirm(msg(0)))return;
  if(!canReload()){notify(msg(1));return;}
  const outcome=await activate(candidate);
  if(outcome==='activated'){location.reload();return;}
  notify(msg(outcome==='other-tabs'?2:3));
 }catch(e){try{await refreshData();}catch{}notify(msg(3));}finally{running=false;}}
 window.TMTAppUpdate=Object.freeze({refresh});
})();
