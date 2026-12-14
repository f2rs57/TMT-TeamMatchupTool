/* A25 — aggregate page openings, no personal JWT or persistent analytics state. */
(()=>{'use strict';
const host=document.getElementById('statsAdmin');if(!host)return;
const T=TMTI18n.t, make=(tag,text,cls)=>el(tag,text,cls), fmt=n=>n==null?'—':new Intl.NumberFormat(TMTI18n.locale).format(n);
// One attempt per document, no retries, no cookies, no user/session ID, no referrer.
let attempted=false;const initialCategory=dynamicDemo?'demo':(inviteToken||teamToken||matrixMode||params.has('t'))?'tournament':null;
const readyBy=Date.now()+10000;
function countOpening(){
 if(attempted||document.prerendering||document.visibilityState!=='visible')return;
 if(!prodHost()||retiredLocalDemo||localDemo){attempted=true;return;}
 if(!navigator.onLine){attempted=true;return;}
 if(!initialCategory&&session&&!data&&Date.now()<readyBy)return;
 const category=initialCategory||(session&&data&&!data.admin&&context.t?'tournament':'home');
 attempted=true;
 try{void fetch(BASE+'/rest/v1/rpc/tmt_open_count_v162',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({p_category:category}),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(5000)}).catch(()=>{});}catch{}
}
const heading=make('div',null,'row tmt-stats-heading'), title=make('h3',T('Statistiques TMT'),'grow'), refresh=make('button',T('Actualiser'));refresh.type='button';heading.append(title,refresh);
const note=make('p',T('Une ouverture ou un rechargement complet compte pour une visite. Les accès hors connexion ne sont pas mesurés. Il ne s’agit pas de visiteurs uniques.'),'muted tmt-stats-note');
const statusLine=make('p',null,'muted tmt-stats-status');statusLine.setAttribute('role','status');
const cards=make('div',null,'tmt-stats-kpis'),controls=make('div',null,'tmt-stats-controls');
function selectField(label,values){const l=make('label',T(label)),s=make('select');for(const [v,t] of values)s.append(new Option(T(t),v));l.append(s);controls.append(l);return s;}
const scale=selectField('Échelle',[['day','Jour'],['week','Semaine'],['month','Mois'],['year','Année']]);scale.value='month';
const filter=selectField('Fréquentation',[['all','Tous'],['home','Accueil et autres'],['tournament','Tournois'],['demo','Démos']]);
const dateLabel=make('label',T('Période contenant la date')),anchor=make('input');anchor.type='date';dateLabel.append(anchor);controls.append(dateLabel);
const chart=make('div',null,'tmt-stats-graph'),detail=make('div',null,'tmt-stats-content'),history=make('section',null,'tmt-stats-block');history.append(make('h4',T('Historique des ouvertures')),controls,chart);
host.append(heading,note,statusLine,cards,history,detail);
let owner=null,epoch=0,loading=false,nextStats=0,lastData=null,anchorExplicit=false,selectedDay=null;
const current=()=>session?.user?.id||null;
const admin=()=>!!(current()&&online&&navigator.onLine&&document.visibilityState==='visible'&&!localDemo&&!inviteToken&&!teamToken&&!demoUnavailable&&!recoveryStarting&&data?.admin===true&&!$('app').hidden&&!matrixMode&&!dynamicDemo&&adminTab==='stats');
async function authenticated(body,id){const tok=await token();if(current()!==id||!admin())throw Error('context changed');return request('/rest/v1/rpc/tmt_stats_v163',{method:'POST',body,token:tok});}
const int=n=>Number.isSafeInteger(n)&&n>=0, day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
function validate(d){if(!d||!d.totals||!['today','week','month','all','home','tournament','demo'].every(k=>int(d.totals[k]))||d.totals.all!==d.totals.home+d.totals.tournament+d.totals.demo||typeof d.totals.saturated!=='boolean'||!day(d.today)||!day(d.first_seen)||!Number.isFinite(Date.parse(d.generated_at))||!Array.isArray(d.chart)||d.chart.length!==({day:30,week:12,month:12,year:3}[scale.value])||!d.chart.every(x=>day(x.start_day)&&day(x.end_day)&&(x.openings===null||int(x.openings))&&typeof x.partial==='boolean')||!Array.isArray(d.tournaments)||!Array.isArray(d.demos)||!d.tournaments.every(x=>typeof x.name==='string'&&int(x.activated))||!d.demos.every(x=>typeof x.name==='string'&&int(x.sessions)))throw Error('invalid stats');}
const df=(d,opts)=>new Intl.DateTimeFormat(TMTI18n.locale,{...opts,timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
function label(d){return scale.value==='year'?df(d,{year:'numeric'}):scale.value==='month'?df(d,{month:'short'}).replace(/\.$/,''):df(d,{day:'2-digit',month:'2-digit'});}
function render(d,body,id){validate(d);lastData=d;anchor.max=d.today;anchor.min=d.first_seen;if(!anchorExplicit)anchor.value=d.today;
 cards.replaceChildren();for(const [l,k] of [['Aujourd’hui','today'],['Cette semaine','week'],['Ce mois-ci','month'],['Depuis le début','all']]){const card=make('div',null,'tmt-stats-kpi');card.append(make('span',T(l)),make('strong',fmt(d.totals[k])));cards.append(card);}
 chart.replaceChildren();chart.append(make('p',T('Début du comptage')+' : '+df(d.first_seen,{dateStyle:'medium'}),'muted'));
 const graph=make('div',null,'tmt-stats-chart');graph.style.setProperty('--cols',d.chart.length);graph.dataset.scale=scale.value;const max=Math.max(1,...d.chart.map(x=>x.openings??0));
 const selection=make('p',null,'tmt-stats-selection');selection.setAttribute('aria-live','polite');
 function describe(x){return df(x.start_day,{dateStyle:'medium'})+' · '+T('Ouvertures')+' : '+fmt(x.openings)+(x.partial?' · '+T('Période partielle'):'');}
 const categories=[['Accueil et autres','home'],['Tournois','tournament'],['Démos','demo']];
 const breakdown=make('section',null,'tmt-stats-block'),breakHeading=make('div',null,'tmt-stats-breakdown-heading'),breakTitle=make('h4'),back=make('button',T('Afficher depuis le début')),grid=make('div',null,'tmt-stats-breakdown'),breakStatus=make('p',null,'muted tmt-stats-note');
 back.type='button';breakHeading.append(breakTitle,back);breakdown.append(breakHeading,grid,breakStatus);breakStatus.setAttribute('role','status');
 const metrics={};for(const [l,k] of categories){const cell=make('div',null,'tmt-stats-metric'),value=make('strong');metrics[k]=value;cell.append(make('span',T(l)),value);grid.append(cell);}
 let detailVersion=0,categoryCharts=null,pendingCharts=null;
 const live=()=>lastData===d&&current()===id&&admin();
 function periodName(x){const start=df(x.start_day,{dateStyle:'medium'});if(body.p_scale==='day')return start;if(body.p_scale==='month')return df(x.start_day,{month:'long',year:'numeric'});if(body.p_scale==='year')return df(x.start_day,{year:'numeric'});const end=new Date(x.end_day+'T00:00:00Z');end.setUTCDate(end.getUTCDate()-1);return start+' – '+df(end.toISOString().slice(0,10),{dateStyle:'medium'});}
 function values(source){for(const [,k] of categories)metrics[k].textContent=fmt(source?.[k]);}
 function globalBreakdown(){++detailVersion;selectedDay=null;breakTitle.textContent=T('Répartition depuis le début');back.hidden=true;values(d.totals);breakStatus.hidden=true;selection.textContent=T('Sélectionne une barre pour afficher sa répartition.');for(const n of graph.children)n.setAttribute('aria-pressed','false');}
 function getCategoryCharts(){if(categoryCharts)return Promise.resolve(categoryCharts);if(pendingCharts)return pendingCharts;
  pendingCharts=Promise.all(categories.map(async ([,k])=>{
   if(body.p_filter===k)return [k,d.chart];
   const result=await authenticated({...body,p_anchor:body.p_anchor||d.today,p_filter:k},id);
   if(!live())throw Error('context changed');validate(result);
   if(result.today!==d.today||result.first_seen!==d.first_seen||result.chart.some((x,i)=>x.start_day!==d.chart[i].start_day||x.end_day!==d.chart[i].end_day))throw Error('period changed');
   return [k,result.chart];
  })).then(rows=>{categoryCharts=Object.fromEntries(rows);return categoryCharts;}).finally(()=>{pendingCharts=null;});return pendingCharts;
 }
 async function select(x,col){const seq=++detailVersion;selectedDay=x.start_day;selection.textContent=describe(x);for(const n of graph.children)n.setAttribute('aria-pressed',String(n===col));
  breakTitle.textContent=T('Répartition')+' — '+periodName(x);back.hidden=false;breakStatus.hidden=false;values(null);
  if(x.openings===null){breakStatus.textContent=T('Avant le début du comptage.');return;}
  breakStatus.textContent=T('Chargement de la répartition…');
  try{const rows=await getCategoryCharts();if(!live()||seq!==detailVersion)return;const i=d.chart.indexOf(x);values(Object.fromEntries(categories.map(([,k])=>[k,rows[k][i].openings])));breakStatus.textContent=x.partial?T('Période partielle'):'';breakStatus.hidden=!x.partial;}
  catch{if(live()&&seq===detailVersion)breakStatus.textContent=T('Répartition indisponible. Sélectionne à nouveau la barre.');}
 }
 back.onclick=globalBreakdown;
 for(const x of d.chart){const col=make('button',null,'tmt-stats-day'),track=make('div',null,'tmt-stats-track');col.type='button';if(x.openings===null)track.classList.add('unknown');else{const bar=make('div',null,'tmt-stats-bar');bar.style.height=(100*x.openings/max)+'%';track.append(bar);}col.append(make('strong',fmt(x.openings)),track,make('span',label(x.start_day)+(x.partial?'*':'')));col.title=describe(x);col.setAttribute('aria-label',col.title);col.setAttribute('aria-pressed','false');col.onclick=()=>void select(x,col);graph.append(col);}
 chart.append(graph,selection,make('p',T('— : avant le début du comptage. * : période partielle. Le filtre s’applique uniquement au graphique.'),'muted tmt-stats-note'));
 detail.replaceChildren(breakdown);const i=d.chart.findIndex(x=>x.start_day===selectedDay);if(i<0)globalBreakdown();else void select(d.chart[i],graph.children[i]);if(body.p_scale==='day'){graph.scrollLeft=graph.scrollWidth;if(i>=0){const c=graph.children[i];graph.scrollLeft=c.offsetLeft-graph.offsetLeft-graph.clientWidth/2+c.offsetWidth/2;}}
 function section(name,rows,key,l){const section=make('section',null,'tmt-stats-block');section.append(make('h4',T(name)));if(!rows.length)section.append(make('p',T('Aucune donnée.'),'muted'));for(const x of rows){const row=make('div',null,'tmt-stats-demo'),ident=make('div',null,'tmt-stats-identity'),cell=make('div',null,'tmt-stats-metric');ident.append(make('strong',x.name));cell.append(make('span',T(l)),make('strong',fmt(x[key])));row.append(ident,cell);section.append(row);}return section;}
 detail.append(section('Tournois',d.tournaments,'activated','Accès activés'),section('Démos',d.demos,'sessions','Sessions conservées'));
 const support=d.support, sw=({"fr":["Soutien communautaire","Soutiens cumulés","Historique des soutiens","Clics de soutien, et non dons ni personnes uniques."],"en":["Community support","Total supports","Support history","Support clicks, not donations or unique people."],"de":["Community-Unterstützung","Unterstützungen gesamt","Verlauf der Unterstützung","Klicks, keine Spenden oder eindeutigen Personen."],"it":["Sostegno della comunità","Sostegni totali","Cronologia dei sostegni","Clic di sostegno, non donazioni o persone uniche."],"es":["Apoyo de la comunidad","Apoyos totales","Historial de apoyos","Clics de apoyo, no donaciones ni personas únicas."],"pl":["Wsparcie społeczności","Łączna liczba wsparć","Historia wsparcia","Kliknięcia wsparcia, nie wpłaty ani unikalne osoby."]})[TMTI18n.lang]||({"fr":["Soutien communautaire","Soutiens cumulés","Historique des soutiens","Clics de soutien, et non dons ni personnes uniques."],"en":["Community support","Total supports","Support history","Support clicks, not donations or unique people."],"de":["Community-Unterstützung","Unterstützungen gesamt","Verlauf der Unterstützung","Klicks, keine Spenden oder eindeutigen Personen."],"it":["Sostegno della comunità","Sostegni totali","Cronologia dei sostegni","Clic di sostegno, non donazioni o persone uniche."],"es":["Apoyo de la comunidad","Apoyos totales","Historial de apoyos","Clics de apoyo, no donaciones ni personas únicas."],"pl":["Wsparcie społeczności","Łączna liczba wsparć","Historia wsparcia","Kliknięcia wsparcia, nie wpłaty ani unikalne osoby."]}).en;
 const supportBlock=make('section',null,'tmt-stats-block');supportBlock.append(make('h4',sw[0]));
 if(support&&int(support.total)){const metric=make('div',null,'tmt-stats-metric');metric.append(make('span',sw[1]),make('strong',fmt(support.total)));supportBlock.append(metric,make('p',sw[3],'muted tmt-stats-note'));
 if(Array.isArray(support.chart)&&support.chart.length===d.chart.length&&support.chart.every(x=>day(x.start_day)&&(x.supports===null||int(x.supports)))){supportBlock.append(make('h4',sw[2]));const g=make('div',null,'tmt-stats-chart');g.style.setProperty('--cols',support.chart.length);g.dataset.scale=scale.value;const max=Math.max(1,...support.chart.map(x=>x.supports??0));for(const x of support.chart){const col=make('div',null,'tmt-stats-day'),track=make('div',null,'tmt-stats-track');if(x.supports===null)track.classList.add('unknown');else{const bar=make('div',null,'tmt-stats-bar');bar.style.height=(100*x.supports/max)+'%';track.append(bar);}col.append(make('strong',fmt(x.supports)),track,make('span',label(x.start_day)+(x.partial?'*':'')));col.title=df(x.start_day,{dateStyle:'medium'})+' · '+fmt(x.supports);g.append(col);}supportBlock.append(g);}
 if(support.saturated)supportBlock.append(make('p',T('Plafond quotidien atteint pour une catégorie : les valeurs peuvent être sous-estimées.'),'muted tmt-stats-note'));
 }else supportBlock.append(make('p',T('Aucune donnée.'),'muted'));detail.append(supportBlock);
 statusLine.textContent=T('Actualisé le')+' '+new Intl.DateTimeFormat(TMTI18n.locale,{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Luxembourg'}).format(new Date(d.generated_at))+' · '+T('Heure du Luxembourg')+(d.totals.saturated?' · '+T('Plafond quotidien atteint pour une catégorie : les valeurs peuvent être sous-estimées.'):'');
}
function clear(){cards.replaceChildren();chart.replaceChildren();detail.replaceChildren();lastData=null;}
function reset(){selectedDay=null;++epoch;owner=null;loading=false;nextStats=0;clear();statusLine.textContent='';refresh.disabled=true;}
async function load(){if(!admin()||loading)return;const id=current(),seq=++epoch,body={p_scale:scale.value,p_anchor:anchorExplicit?anchor.value||null:null,p_filter:filter.value};owner=id;loading=true;nextStats=Date.now()+30000;refresh.disabled=true;if(!lastData)statusLine.textContent=T('Chargement des statistiques…');try{const d=await authenticated(body,id);if(seq===epoch&&admin()&&current()===id)render(d,body,id);}catch{if(seq===epoch&&admin()&&current()===id){clear();statusLine.textContent=T('Statistiques indisponibles. Réessaie après connexion.');}}finally{if(seq===epoch){loading=false;refresh.disabled=!admin();}}}
function sync(){countOpening();if(!admin()){if(owner!==null||loading)reset();return;}if(owner!==current()){reset();owner=current();}refresh.disabled=loading;if(Date.now()>=nextStats&&!loading)void load();}
function changed(){selectedDay=null;++epoch;loading=false;nextStats=0;clear();void load();}
scale.onchange=filter.onchange=changed;anchor.onchange=()=>{anchorExplicit=!!anchor.value;changed();};refresh.onclick=()=>void load();
window.addEventListener('offline',sync);window.addEventListener('online',sync);document.addEventListener('visibilitychange',sync);document.addEventListener('prerenderingchange',sync);setInterval(sync,5000);window.TMTStats=Object.freeze({sync});sync();
})();
