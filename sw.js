const VERSION='0.19.25-prod-20261223-r111', ASSET_VERSION='0.10.38', CACHE='tmt-prod-yvgkebxvexsudifoaeqq-shell-v0.19.25-prod-20261223-r111';
const VERSIONED=['guide-a16.css','guide-a16.js','style.css','i18n.js','features014.js','demo.js','r02-motion.js','off02-storage.js','off05-recovery.js','off07-context.js','mig-v146.js','rollback-check.js','secours.js','app.js','pairing.css','pairing.js','pairing-engine.js','favicon.svg','apple-touch-icon.png','tmt-logo.webp','gatti-logo.png','gatti-approved.png','favicon.png'].map(f=>'./'+f+'?v='+(['guide-a16.css','guide-a16.js','style.css','i18n.js','features014.js','pairing.css','app.js','pairing.js','pairing-engine.js','demo.js','r02-motion.js','off02-storage.js','off05-recovery.js','off07-context.js','mig-v146.js','rollback-check.js','secours.js','tmt-logo.webp','gatti-logo.png','gatti-approved.png'].includes(f)?VERSION:(['favicon.svg','apple-touch-icon.png','tmt-logo.webp','favicon.png'].includes(f)?'0.14.0-r3':ASSET_VERSION)));
const FILES=['./workspace-r35.css?v='+VERSION,'./strategy-preview.html','./strategy-preview.js?v='+VERSION,'./pairing-preview.html','./pairing-preview-fixture.js?v='+VERSION,'./support.js?v='+VERSION,'./support.css?v='+VERSION,'./privacy.html','./app-update.js?v='+VERSION,'./public-tour.css?v='+VERSION,'./public-tour.js?v='+VERSION,'./spotlight-geometry.js?v='+VERSION,'./privacy.css?v='+VERSION,'./privacy.js?v='+VERSION,'./admin-stats.css?v='+VERSION,'./admin-stats.js?v='+VERSION,'./index.html','./secours.html','./manifest.webmanifest?v='+VERSION,'./pwa-icon-512.png','./a15-a3.js?v='+VERSION,...VERSIONED,'./favicon.ico','./favicon.ico?v=0.14.0-r3','./tmt-logo.webp?v=0.14.0-r3','./t9a-banner.png?v='+VERSION,...['BH','DL','DE','DH','EOS','HE','ID','KOE','OK','ONG','SA','SE','UD','VC','VS','WDG'].map(x=>'./emblems/'+x+'.webp?v='+ASSET_VERSION)];
const URLS=new Set(FILES.map(f=>new URL(f,self.location.href).href));
self.addEventListener('install',e=>e.waitUntil(((['https://f2rs57.github.io/TMT-TeamMatchupTool/','https://t9a.tmt-pairing.com/'].includes(self.registration.scope))?Promise.resolve():Promise.reject(new Error('PROD scope required'))).then(()=>caches.open(CACHE)).then(c=>c.addAll(FILES.map(f=>new Request(new URL(f,self.location.href),{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tmt-prod-yvgkebxvexsudifoaeqq-shell-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 // Release metadata is always fetched from the network and never stored in Cache Storage.
 if(url.pathname===new URL('./release.json',scope).pathname){
  e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})));return;
 }
 // Keep the shell and versioned assets from the same active release.
 // New release waits for clients to close or explicit, single-tab activation.
 // Only the two application entry paths use the cached shell, never other pages.
 if(e.request.mode==='navigate'||e.request.destination==='document'){
  const documents=['index.html','strategy-preview.html','pairing-preview.html','privacy.html','secours.html'];
  const doc=url.pathname===scope.pathname?'index.html':documents.find(f=>url.pathname===new URL('./'+f,scope).pathname);
  if(!doc)return;
  // Resolve the canonical cache key explicitly, independently of navigation query parameters.
  const key=new URL('./'+doc,scope).href;
  e.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const cached=await cache.match(key);
   if(cached?.ok)return cached;
   return fetch(e.request,{cache:'no-cache'});
  })());
  return;
 }
 if(URLS.has(e.request.url))e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));
});

// Activate a fully installed update only at the explicit request of its sole app tab.
self.addEventListener('message',e=>{
 if(!e.ports[0]||!e.source?.id)return;
 if(e.data?.type==='TMT_OFFLINE_READY'){e.waitUntil((async()=>{try{const c=await caches.open(CACHE),entries=await Promise.all([...URLS].map(u=>c.match(u)));e.ports[0].postMessage({release:VERSION,ready:entries.every(r=>r?.ok)});}catch{e.ports[0].postMessage({release:VERSION,ready:false});}})());return;}
 if(e.data?.type==='TMT_RELEASE_INFO'){e.ports[0].postMessage({release:VERSION});return;}
 if(e.data?.type!=='TMT_ACTIVATE_UPDATE')return;
 if(e.data.release!==undefined&&e.data.release!==VERSION){e.ports[0].postMessage({ok:false,reason:'version-mismatch'});return;}
 e.waitUntil((async()=>{
  const scope=new URL(self.registration.scope), port=e.ports[0];
  const inside=c=>{const u=new URL(c.url);return u.origin===scope.origin&&u.pathname.startsWith(scope.pathname);};
  // Read-only, isolated gallery frames cannot contain unsaved user state.
  // Never exclude a top-level tab or any other nested client.
  const previewPaths=new Set(['strategy-preview.html','pairing-preview.html'].map(p=>new URL(p,scope).pathname));
  const passivePreview=c=>c.frameType==='nested'&&previewPaths.has(new URL(c.url).pathname);
  const windows=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>inside(c)&&!passivePreview(c));
  if(!windows.some(c=>c.id===e.source.id)||windows.some(c=>c.id!==e.source.id)){port.postMessage({ok:false,reason:'other-tabs'});return;}
  port.postMessage({ok:true});await self.skipWaiting();
 })());
});

// Refresh cached pairing results and icons within the current release.

// Refresh the cached pairing fullscreen controls.
