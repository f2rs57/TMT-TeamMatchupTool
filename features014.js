/* TMT v0.14.0: public UI only, all authority remains server-side. */
(()=>{'use strict';
const T=TMTI18n.t, txt=(tag,s,cls)=>el(tag,T(s),cls), btn=(s,fn,cls)=>{const b=txt('button',s,cls);b.type='button';b.onclick=fn;return b;}, label=(s,node)=>{const l=txt('label',s);l.append(node);return l;}, select=(values,selected)=>{const s=el('select');for(const [v,n] of values)s.append(new Option(T(n),v));s.value=selected??values[0]?.[0]??'';return s;};
const category=[['display','Affichage'],['sync','Synchronisation'],['pairing','Appariement'],['translation','Traduction'],['other','Autre']];const states=[['new','Nouveau'],['progress','En cours'],['resolved','Résolu']];const stateColor={new:'#86bce8',progress:'#e39a42',resolved:'#9ca3af'};
const modal=el('dialog',null,'tmt-report-dialog');modal.id='reportDialog';modal.setAttribute('aria-labelledby','reportTitle');const form=el('form');modal.append(form);const header=el('div',null,'row'),title=txt('h2','Signaler un bug','grow');title.id='reportTitle';const close=btn('Fermer',()=>modal.close());header.append(title,close);form.append(header);
const kind=select(category),description=el('textarea');description.required=true;description.maxLength=4000;description.placeholder=T('Décris le problème rencontré…');form.append(label('Type de problème',kind),label('Description du problème',description));
const dropRow=el('div',null,'tmt-drop-row'),drop=btn('',()=>picker.click(),'tmt-drop');drop.setAttribute('aria-label',T('Ajouter une capture'));const picker=el('input');picker.type='file';picker.accept='image/png,image/jpeg,image/webp';picker.hidden=true;const ico='<svg viewBox="0 0 36 36" width="36" height="36" fill="none" stroke="#927744" stroke-width="1.7" aria-hidden="true"><rect x="4" y="4" width="28" height="23" rx="3"/><circle cx="11" cy="11" r="3"/><path d="M4 23l9-8 6 6 6-7 7 8M14 32h8m-4-4v8"/></svg>';const info=el('div',null,'grow'),caption=txt('strong','Capture d’écran (facultative)'),help=txt('small','Glisser-déposer, Ctrl + V ou sélectionner'),filename=el('small'),remove=btn('Supprimer',()=>clearImage(),'tmt-report-remove');remove.hidden=true;const fileRow=el('div',null,'tmt-report-file');fileRow.append(filename,remove);info.classList.add('tmt-report-fileinfo');info.append(caption,help,fileRow);dropRow.append(drop,info,picker);form.append(dropRow,txt('small','Les informations techniques sont jointes automatiquement. Vérifie que ta capture ne contient aucune donnée sensible.','muted'));const msg=el('p',null,'muted');msg.setAttribute('role','status');const actions=el('div',null,'row'),cancel=btn('Annuler',()=>modal.close()),send=txt('button','Envoyer le signalement','primary grow');send.type='submit';actions.append(cancel,send);form.append(msg,actions);const reportContact=el('p',null,'muted r63-report-contact'),contactLink=el('a','f2rs57@gmail.com');contactLink.href='mailto:f2rs57@gmail.com';reportContact.append(document.createTextNode(T('Contact administrateur')+' : '),contactLink);form.append(reportContact);document.body.append(modal);
let file=null,url=null,sending=false,reportId=null;function clearImage(){if(url)URL.revokeObjectURL(url);url=null;file=null;picker.value='';drop.innerHTML=ico;filename.textContent='';remove.hidden=true;}clearImage();
function setImage(f){if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>5*1024*1024||!f.size){msg.textContent=T('Image invalide : PNG, JPG ou WebP, 5 Mo maximum.');return;}clearImage();file=f;url=URL.createObjectURL(f);const img=el('img');img.src=url;img.alt=T('Capture d’écran');drop.replaceChildren(img);filename.textContent=f.name+' · '+Math.ceil(f.size/1024)+' Ko';remove.hidden=false;msg.textContent='';}
picker.onchange=()=>setImage(picker.files[0]);drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag');};drop.ondragleave=()=>drop.classList.remove('drag');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');setImage(e.dataTransfer.files[0]);};modal.addEventListener('paste',e=>{const f=[...e.clipboardData.items].find(x=>x.kind==='file'&&x.type.startsWith('image/'))?.getAsFile();if(f){e.preventDefault();setImage(f);}});
modal.addEventListener('cancel',e=>{if(sending)e.preventDefault();});modal.addEventListener('close',()=>{if(!sending)$('reportBug').focus({preventScroll:true});});$('reportBug').onclick=()=>{if($('tmtLangToggle')?.getAttribute('aria-expanded')==='true')$('tmtLangToggle').click();msg.textContent='';modal.showModal();};
function b64(f){return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(String(reader.result).split(',')[1]);reader.onerror=no;reader.readAsDataURL(f);});}
form.onsubmit=async e=>{e.preventDefault();if(sending||!description.value.trim())return;if(localDemo||!session){msg.textContent=T('Connecte-toi ou utilise une démo serveur pour envoyer un signalement.');return;}if(!navigator.onLine){msg.textContent=T('Connexion nécessaire.');return;}sending=true;send.disabled=cancel.disabled=close.disabled=drop.disabled=remove.disabled=kind.disabled=description.disabled=true;reportId??=uid();try{const metadata={version:'0.18.0-prod-20261215-r64',browser:navigator.userAgent.slice(0,500),viewport:innerWidth+'×'+innerHeight,role:data?.admin?'admin':who()?.role||'unknown',tab:data?.admin?adminTab:workspaceTab,language:TMTI18n.lang,fullscreen:!!document.fullscreenElement||document.body.classList.contains('pairing-fullscreen'),demo:!!dynamicDemo};const result=await rpc('tmt_report_create_v14',{p_request:reportId,p_category:kind.value,p_description:description.value.trim(),p_metadata:metadata,p_mime:file?.type||null,p_image:file?await b64(file):null});if(!result?.id)throw Error(T('Enregistrement non confirmé par le serveur.'));description.value='';kind.value='display';clearImage();reportId=null;modal.close();notify(T('Signalement envoyé. Merci !')+' #'+String(result.id).padStart(4,'0'));if(data?.admin)void loadReports();}catch(e){msg.textContent=T(e.message);}finally{sending=false;send.disabled=cancel.disabled=close.disabled=drop.disabled=remove.disabled=kind.disabled=description.disabled=false;}};
// Admin management: explicit refresh, optimistic version check, private image retrieved only on demand.
const host=$('reportAdmin');host.classList.add('tmt-report-admin');const reportHeading=el('div',null,'row'),heading=txt('h3','Signalements','grow'),refresh=btn('Actualiser',()=>loadReports());const exportBtn=btn('Exporter JSON',()=>exportReports());exportBtn.title=T('Exporter tous les signalements enregistrés');reportHeading.append(heading,exportBtn,refresh);const counts=el('div',null,'row tmt-report-filters'),filter={value:'all'},list=el('div',null,'tmt-report-admin'),reportMsg=el('p',null,'muted');counts.setAttribute('role','group');counts.setAttribute('aria-label',T('Statut'));host.append(reportHeading,counts,reportMsg,list);let reports=[],reportOwner='',reportLoading=false,reportLoaded=false;

// A19: independent read-only badge; never replaces report editor DOM during polling.
const badge=$('adminReportBadge');let badgeOwner=null,badgeTimer=null,badgePending=false,badgeSeq=0,badgeWasOnline=false;
const reportAccess=()=>!!(session?.user?.id&&data?.admin&&!matrixMode&&!inviteToken&&!teamToken&&!localDemo&&!dynamicDemo);
const reportOnline=()=>online&&navigator.onLine;
// A19r5: preserve RC9 colours and position, centre the actual glyph ink.
const reportCircleContext=document.createElement('canvas').getContext('2d');
function drawReportCircle(value){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),glyph=document.createElementNS(ns,'text');
 const family=getComputedStyle(badge).fontFamily;
 const size=value.length===1?11:value.length===2?9:7;
 const font='700 '+size+'px '+family;
 svg.setAttribute('viewBox','0 0 16 16');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 glyph.style.font=font;glyph.style.fontVariant='normal';glyph.style.letterSpacing='0';glyph.setAttribute('fill','currentColor');glyph.textContent=value;
 function centre(){
  if(reportCircleContext){reportCircleContext.font='700 '+(size*64)+'px '+family;reportCircleContext.textAlign='left';reportCircleContext.textBaseline='alphabetic';const m=reportCircleContext.measureText(value);glyph.setAttribute('x',String(8+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/128));glyph.setAttribute('y',String(8+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/128));}
  else{glyph.setAttribute('x','8');glyph.setAttribute('y','8');glyph.setAttribute('text-anchor','middle');glyph.setAttribute('dominant-baseline','central');}
 }
 centre();svg.append(glyph);badge.replaceChildren(svg);
 if(document.fonts?.status==='loading')document.fonts.ready.then(()=>{if(svg.isConnected)centre();});
}
function paintReportBadge(known,count=0){badge.hidden=known&&count===0;badge.dataset.unknown=String(!known);drawReportCircle(known?(count>99?'99+':String(count)):'?');const label=known?T('Nouveaux signalements')+' : '+count:T('Nombre de nouveaux signalements indisponible');badge.title=label;badge.setAttribute('aria-label',label);}
function clearReportBadge(){badge.hidden=true;badge.textContent='';badge.removeAttribute('aria-label');badge.removeAttribute('title');}
function countReports(rows){if(!Array.isArray(rows))throw Error(T('Nombre de nouveaux signalements indisponible'));return rows.filter(r=>r.status==='new').length;}
function badgeCurrent(uid,seq){return reportAccess()&&session.user.id===uid&&badgeOwner===uid&&badgeSeq===seq;}
async function pollReportBadge(){if(!reportAccess()||badgePending||reportLoading||document.hidden)return;if(!reportOnline()){paintReportBadge(false);return;}const uid=session.user.id,seq=++badgeSeq;badgePending=true;try{const rows=await rpc('tmt_report_list_v14');if(badgeCurrent(uid,seq))paintReportBadge(true,countReports(rows));}catch(e){if(badgeCurrent(uid,seq))paintReportBadge(false);}finally{badgePending=false;if(reportAccess()&&session.user.id!==uid)void pollReportBadge();}}
function syncReportBadge(){const uid=reportAccess()?session.user.id:null,connected=!!uid&&reportOnline(),changed=uid!==badgeOwner;if(changed){badgeOwner=uid;++badgeSeq;clearReportBadge();if(badgeTimer!==null){clearInterval(badgeTimer);badgeTimer=null;}if(uid)badgeTimer=setInterval(()=>void pollReportBadge(),30000);}if(uid&&!connected){if(badgeWasOnline)++badgeSeq;paintReportBadge(false);}if(connected&&(changed||!badgeWasOnline)&&adminTab!=='reports')void pollReportBadge();badgeWasOnline=connected;}
function wakeReportBadge(){syncReportBadge();if(reportAccess())void pollReportBadge();}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakeReportBadge();});window.addEventListener('online',wakeReportBadge);window.addEventListener('offline',()=>{if(reportAccess()){++badgeSeq;paintReportBadge(false);}});

// Export only persisted admin reports. No session credentials, links or image payloads.
async function exportReports(){
 if(!data?.admin||!session?.user?.id||exportBtn.disabled)return;
 const owner=session.user.id;exportBtn.disabled=true;
 try{
  const rows=await rpc('tmt_report_list_v14');
  if(!data?.admin||session?.user?.id!==owner)return;
  if(!Array.isArray(rows))throw Error(T('Export impossible.'));
  const fields=['version','browser','viewport','role','tab','language','fullscreen','demo'];
  const payload={schema:'tmt-reports-v1',exported_at:new Date().toISOString(),count:rows.length,reports:rows.map(r=>({id:r.id,category:r.category,status:r.status,description:r.description,note:r.note??'',created_at:r.created_at,updated_at:r.updated_at,has_image:!!r.has_image,metadata:Object.fromEntries(fields.filter(k=>r.metadata?.[k]!=null).map(k=>[k,r.metadata[k]]))}))};
  const blob=new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');
  a.href=url;a.download='TMT-signalements-'+payload.exported_at.replace(/[:.]/g,'-')+'.json';document.body.append(a);
  try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  reportMsg.textContent=T('Export préparé. Vérifie le fichier avant de le partager.');
 }catch(e){if(session?.user?.id===owner)reportMsg.textContent=T('Export impossible.')+' '+T(e.message);}finally{exportBtn.disabled=false;}
}
function renderReports(){counts.replaceChildren();for(const [v,name] of [['all','Tous'],...states]){const b=btn(T(name)+' · '+(v==='all'?reports.length:reports.filter(r=>r.status===v).length),()=>{filter.value=v;renderReports();},'tmt-report-filter');b.setAttribute('aria-pressed',String(filter.value===v));if(v!=='all'){const dot=el('span',null,'tmt-status-dot');dot.style.background=stateColor[v];b.prepend(dot);}counts.append(b);}list.replaceChildren();for(const r of reports.filter(r=>filter.value==='all'||r.status===filter.value)){const d=el('details',null,'tmt-report-card'),s=el('summary'),dot=el('span',null,'tmt-status-dot');dot.style.background=stateColor[r.status];s.append(el('strong','#'+String(r.id).padStart(4,'0')+' '),dot,document.createTextNode(T(states.find(x=>x[0]===r.status)?.[1]||r.status)+' · '+T(category.find(x=>x[0]===r.category)?.[1]||r.category)+' · '+r.description.slice(0,85)));const body=el('div',null,'tmt-report-body');d.append(s,body);body.append(el('p',r.description,'tmt-report-description'),el('p',new Date(r.created_at).toLocaleString(TMTI18n.locale),'report-meta'));const tech=el('details',null,'tmt-report-tech'),techFields=el('dl');tech.append(txt('summary','Détails techniques'),techFields);const fields={version:'Version',browser:'Navigateur',viewport:'Résolution',role:'Profil',tab:'Onglet',language:'Langue',fullscreen:'Plein écran',demo:'Démo'};for(const [k,l] of Object.entries(fields)){const v=r.metadata?.[k];if(v==null)continue;techFields.append(txt('dt',l),el('dd',typeof v==='boolean'?T(v?'Oui':'Non'):String(v)));}body.append(tech);if(r.has_image){const image=btn('Voir la capture',async()=>{image.disabled=true;try{const j=await rpc('tmt_report_image_v14',{p_id:r.id});if(!['image/png','image/jpeg','image/webp'].includes(j?.mime)||!j.image)throw Error(T('Image indisponible.'));const img=el('img');img.alt=T('Capture d’écran');img.src='data:'+j.mime+';base64,'+j.image;image.replaceWith(img);}catch(e){reportMsg.textContent=T(e.message);image.disabled=false;}});body.append(image);}const st=select(states,r.status),note=el('textarea');note.value=r.note||'';note.maxLength=4000;body.append(label('Statut',st),label('Note administrative',note));const save=btn('Enregistrer',async()=>{save.disabled=true;try{await rpc('tmt_report_update_v14',{p_id:r.id,p_status:st.value,p_note:note.value,p_expected:r.updated_at});await loadReports();}catch(e){reportMsg.textContent=T(e.message);save.disabled=false;}},'primary tmt-report-save');body.append(save);list.append(d);}if(!list.children.length)list.append(txt('p','Aucun signalement.','muted'));}
async function loadReports(){if(!reportAccess()||reportLoading)return;const uid=session.user.id,seq=++badgeSeq;reportLoading=true;refresh.disabled=true;try{const rows=await rpc('tmt_report_list_v14');if(!badgeCurrent(uid,seq))return;const count=countReports(rows);reports=rows;reportLoaded=true;reportMsg.textContent='';renderReports();paintReportBadge(true,count);}catch(e){if(badgeCurrent(uid,seq)){reportMsg.textContent=T(e.message);paintReportBadge(false);}}finally{reportLoading=false;refresh.disabled=false;if(reportAccess()&&session.user.id!==uid){if(adminTab==='reports')void loadReports();else void pollReportBadge();}}}
// D01-D06: admin snapshots, selected captain, inline rename. Server remains authoritative.
const dh=$('dynamicDemoControls');dh.classList.add('tmt-demo-config');
const tournament=el('select'),own=el('select'),away=el('select'),captain=el('select'),name=el('input');name.maxLength=120;
const consent=el('input');consent.type='checkbox';const consentLabel=el('label',null,'tmt-demo-consent');consentLabel.append(consent,txt('span','J’autorise le partage des noms, factions et listes de ce tournoi.'));
const generate=btn('Générer le lien',()=>createDemo(),'primary tmt-demo-generate'),demoRefresh=btn('Actualiser',()=>loadTemplates(),'tmt-demo-refresh'),templates=el('div',null,'tmt-report-admin tmt-demo-templates'),demoMsg=el('p',null,'muted');demoMsg.setAttribute('role','status');
const captainLabel=label('Capitaine',captain);captainLabel.classList.add('tmt-demo-captain');
dh.append(label('Tournoi source',tournament),label('Nom de la démonstration',name),label('Équipe représentée',own),label('Équipe adverse',away),captainLabel,consentLabel,demoRefresh,generate,demoMsg,templates);
// R36 — direct profile preview. Keep this separate from creation of hosted demo links.
const previewPanel=el('section',null,'r36-preview-panel');previewPanel.id='adminProfilePreview';
const previewTournament=el('select'),previewTeam=el('select'),previewPlayer=el('select'),previewRole=el('select');
previewRole.id='previewRole';previewRole.append(new Option(roleLabel('captain'),'captain'),new Option(roleLabel('player'),'player'));previewRole.value='player';previewRole.disabled=true;
previewTournament.id='previewTournament';previewTeam.id='previewTeam';previewPlayer.id='previewPlayer';
const previewFields=el('div',null,'grid r36-preview-fields'),previewMessage=el('p',null,'muted');
previewMessage.setAttribute('role','status');
const previewLaunch=btn('Tester le profil',launchProfilePreview,'primary');previewLaunch.id='previewLaunch';
previewFields.append(label('Tournoi',previewTournament),label('Équipe',previewTeam),label('Joueur',previewPlayer),label('Rôle simulé',previewRole),previewLaunch);
previewPanel.append(txt('h3','Tester un profil'),txt('p','Copie locale de test · aucune modification du tournoi source','muted'),previewFields,previewMessage);
dh.before(previewPanel);const demoHeading=txt('h3','Générer un lien de démonstration');demoHeading.id='demoGenerationTitle';dh.before(demoHeading);dh.setAttribute('aria-labelledby',demoHeading.id);
function previewRoleState(reset=false){
 const p=roster(previewTeam.value).find(x=>x.id===previewPlayer.value);
 previewRole.disabled=!p;if(reset||!['captain','player'].includes(previewRole.value))previewRole.value=isCaptain(p)?'captain':'player';
 previewLaunch.disabled=!reportAccess()||!previewTournament.value||!previewTeam.value||!p||previewRole.disabled;
}
function previewPlayers(reset=false){
 const team=previewTeam.value;fill(previewPlayer,roster(team).map(p=>({id:p.id,name:p.nickname||p.name})));
 previewPlayer.disabled=!team||previewPlayer.options.length<=1;previewRoleState(reset);
}
function previewTeams(reset=false){fill(previewTeam,(data?.teams||[]).filter(t=>t.tournament_id===previewTournament.value));previewTeam.disabled=!previewTournament.value;previewPlayers(reset);}
previewTournament.onchange=()=>{previewTeam.value=previewPlayer.value='';previewTeams(true);};
previewTeam.onchange=()=>{previewPlayer.value='';previewPlayers(true);};
previewPlayer.onchange=()=>previewRoleState(true);previewRole.onchange=()=>previewRoleState();
function previewTournamentOptions(){
 return (data?.tournaments||[]).filter(t=>t.demo_number==null).map(t=>({id:t.id,name:t.name})).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'}));
}
function launchProfilePreview(){
 if(!reportAccess()||!prodHost()||previewLaunch.disabled)return;
 const t=data.tournaments.find(t=>t.id===previewTournament.value&&t.demo_number==null),team=data.teams.find(x=>x.id===previewTeam.value&&x.tournament_id===t?.id),p=roster(team?.id).find(x=>x.id===previewPlayer.value);
 if(!t||!team||!p)return;
 const id=uid(),account=adminPreviewAccount(id),role=previewRole.value;if(!['captain','player'].includes(role))return;
 const ts=data.teams.filter(x=>x.tournament_id===t.id),teamIds=new Set(ts.map(x=>x.id)),ps=data.players.filter(x=>teamIds.has(x.team_id));
 const captainIds=new Set(ps.filter(isCaptain).map(x=>x.id));
 // Override only the copied team's captain identity when simulating that role.
 if(role==='captain'){for(const q of ps.filter(x=>x.team_id===team.id))captainIds.delete(q.id);captainIds.add(p.id);}
 else captainIds.delete(p.id);
 const pick=(obj,keys)=>Object.fromEntries(keys.map(k=>[k,obj[k]]));
 const ms=data.matches.filter(x=>x.tournament_id===t.id&&x.own_team_id===team.id&&teamIds.has(x.opponent_team_id)),matchIds=new Set(ms.map(x=>x.id));
 // Copy only tournament display/estimate fields, never session tokens or real account IDs.
 const members=[{id:'preview-member-'+p.id,team_id:team.id,player_id:p.id,user_id:account,role}];
 for(const x of data.members.filter(x=>x.team_id===team.id&&x.player_id&&x.player_id!==p.id)){if(ps.some(q=>q.id===x.player_id&&q.team_id===team.id)&&!members.some(q=>q.player_id===x.player_id))members.push({id:'preview-member-'+x.player_id,team_id:team.id,player_id:x.player_id,user_id:'preview-other-'+x.player_id,role:captainIds.has(x.player_id)?'captain':'player'});}
 // Seed two revocable fictional player accesses solely in a newly opened captain preview.
 if(role==='captain'){const candidates=roster(team.id).filter(q=>q.id!==p.id&&!members.some(m=>m.player_id===q.id)).slice(0,2);for(const q of candidates)members.push({id:'preview-member-'+q.id,team_id:team.id,player_id:q.id,user_id:'preview-other-'+q.id,role:'player'});}
 const snapshot={schema:1,context:{t:t.id,team:team.id,r:'1',away:ms.find(m=>m.round_number===1)?.opponent_team_id||''},data:{
  admin:false,tournaments:[pick(t,['id','name','round_count','demo_number'])],
  teams:ts.map(x=>({...pick(x,['id','tournament_id','name','pairing_enabled']),...(x.id===team.id&&role==='captain'?{pairing_enabled:true}:{})})),
  players:ps.map(x=>pick(x,['id','team_id','name','nickname','faction','army_list','army_points','display_order'])),
  members,captains:ps.filter(x=>captainIds.has(x.id)).map(x=>({team_id:x.team_id,player_id:x.id})),
  rounds:data.rounds.filter(x=>x.tournament_id===t.id).map(x=>pick(x,['tournament_id','round_number','deployment','primary_objective'])),
  matches:ms.map(x=>pick(x,['id','tournament_id','round_number','own_team_id','opponent_team_id'])),
  estimates:data.estimates.filter(x=>matchIds.has(x.matchup_id)).map(x=>pick(x,['matchup_id','own_team_id','opponent_team_id','player_id','opponent_player_id','estimate','source','explosive','updated_at'])),
  teamScenarios:[],teamScenariosAvailable:true
 }};
 // about:blank inherits this origin. Its sessionStorage is separate from the
 // administrator tab; sever the opener before navigation. Never use localStorage.
 const child=window.open('about:blank','_blank');if(!child){previewMessage.textContent=T('Autorise les fenêtres contextuelles pour ouvrir le test.');return;}
 try{child.sessionStorage.setItem(adminPreviewSeedKey(id),JSON.stringify(snapshot));const u=new URL(location.href);u.searchParams.delete('admin');u.hash=new URLSearchParams({'admin-preview':id}).toString();child.opener=null;child.location.replace(u.href);previewMessage.textContent='';}catch(e){child.close();previewMessage.textContent=T('Aperçu indisponible : relance le test depuis l’administration.');}
}
let templateLoaded=false,templateLoading=false,sourceSig='',ownerId='',mutation=false,editing=null,rosterTeam='';
function fill(s,rows,keep=true){const prev=keep?s.value:'';s.replaceChildren(new Option(T('— Choisir —'),''),...rows.map(r=>new Option(r.name,r.id)));if(rows.some(r=>r.id===prev))s.value=prev;else s.value='';}
function captainsFor(){const team=own.value,ps=roster(team),sameTeam=team===rosterTeam;rosterTeam=team;fill(captain,ps.map(p=>({id:p.id,name:p.nickname||p.name})),sameTeam);captain.disabled=mutation||!team||!ps.length;}
function teamsFor(){const ts=(data?.teams||[]).filter(t=>t.tournament_id===tournament.value);fill(own,ts);fill(away,ts.filter(t=>t.id!==own.value));captainsFor();}
tournament.onchange=()=>{own.value=away.value=captain.value='';rosterTeam='';teamsFor();};own.onchange=()=>{fill(away,(data?.teams||[]).filter(t=>t.tournament_id===tournament.value&&t.id!==own.value));captainsFor();};
function demoLink(token){const u=new URL(location.href);u.hash=new URLSearchParams({sandbox:token});return u.href;}
function setMutation(v){mutation=v;generate.disabled=demoRefresh.disabled=v||templateLoading||!!editing;for(const e of [tournament,own,away,name,consent])e.disabled=v;captain.disabled=v||!own.value||!captain.options.length;for(const b of templates.querySelectorAll('button,input'))b.disabled=v;}
async function createDemo(){if(mutation||templateLoading||editing)return;if(!online||!navigator.onLine){demoMsg.textContent=T('Connexion nécessaire.');return;}if(!data?.admin||!tournament.value||!own.value||!away.value||!captain.value||!roster(own.value).some(p=>p.id===captain.value)||!consent.checked){demoMsg.textContent=T('Renseigne tous les champs et confirme le partage.');return;}const uid=session.user.id;setMutation(true);try{const r=await rpc('tmt_demo_create_v146',{p_tournament:tournament.value,p_team:own.value,p_away:away.value,p_name:name.value.trim()||tournament.selectedOptions[0]?.textContent||'Demo',p_consent:true,p_captain:captain.value});if(!r?.token)throw Error(T('Création non confirmée.'));if(session?.user?.id!==uid)return;consent.checked=false;name.value='';captain.value='';demoMsg.textContent=T('Lien de démonstration prêt.');await loadTemplates(true);}catch(e){demoMsg.textContent=T(e.message);}finally{setMutation(false);}}
function demoIcon(kind,handler){let b;if(kind==='rename'){b=tournamentIcon('rename');b.title=T('Renommer la démonstration');}else{b=btn('',handler,'tmt-demo-icon');b.title=T(kind==='confirm'?'Confirmer':'Annuler');b.innerHTML=kind==='confirm'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';}b.setAttribute('aria-label',b.title);b.onclick=handler;return b;}
function renderName(r,host){host.replaceChildren();const strong=el('strong',r.name,'tmt-demo-name-text');strong.title=r.name;const rename=demoIcon('rename',()=>{if(mutation||templateLoading||editing)return;editing=r.token;generate.disabled=demoRefresh.disabled=true;host.replaceChildren();const input=el('input');input.type='text';input.maxLength=120;input.value=r.name;input.setAttribute('aria-label',T('Nom de la démonstration'));const cancel=()=>{if(mutation)return;editing=null;generate.disabled=demoRefresh.disabled=false;renderName(r,host);host.querySelector('button').focus();};const save=async()=>{if(mutation)return;const next=input.value.trim();if(!next){demoMsg.textContent=T('Nom de démonstration invalide');input.focus();return;}if(next===r.name){cancel();return;}const uid=session.user.id;setMutation(true);try{const result=await rpc('tmt_demo_rename_v146',{p_token:r.token,p_expected_name:r.name,p_name:next});if(result?.token!==r.token||result.name!==next)throw Error(T('Renommage non confirmé.'));if(session?.user?.id!==uid)return;r.name=result.name;editing=null;renderName(r,host);host.querySelector('button').focus();demoMsg.textContent=T('Nom de démonstration modifié.');}catch(e){demoMsg.textContent=T(e.message);if(e.code==='PT409'||e.status===409){editing=null;renderName(r,host);await loadTemplates(true);}}finally{setMutation(false);}};const ok=demoIcon('confirm',save),no=demoIcon('cancel',cancel);host.append(input,ok,no);input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();cancel();}if(e.key==='Enter'){e.preventDefault();void save();}};input.focus();input.select();});host.append(strong,rename);}
function dv2Snapshot(raw){
 const s=raw?.snapshot,n=raw?.team_size;if(!s||typeof raw.name!=='string'||![3,4,5,6,8].includes(n)||typeof s.own_name!=='string'||typeof s.away_name!=='string'||!Number.isInteger(s.round_count)||s.round_count<1||s.round_count>100||!Array.isArray(s.players)||s.players.length!==2*n||!Array.isArray(s.rounds))throw Error(T('Aperçu indisponible : relance le test depuis l’administration.'));
 const players=s.players.map((p,i)=>{if(!p||!['own','away'].includes(p.side)||typeof p.name!=='string'||typeof p.faction!=='string')throw Error('Invalid demo snapshot');return {index:String(i),side:p.side,source_id:typeof p.source_id==='string'?p.source_id:null,name:p.name,nickname:typeof p.nickname==='string'?p.nickname:'',faction:p.faction,army_list:typeof p.army_list==='string'?p.army_list:'',army_points:Number.isInteger(p.army_points)?p.army_points:null,display_order:Number.isInteger(p.display_order)?p.display_order:i};});
 if(players.filter(p=>p.side==='own').length!==n||players.filter(p=>p.side==='away').length!==n)throw Error('Invalid roster');
 const rounds=s.rounds.map(r=>({round_number:Number(r.round_number),deployment:typeof r.deployment==='string'?r.deployment:null,primary_objective:typeof r.primary_objective==='string'?r.primary_objective:null,secondary_objective:typeof r.secondary_objective==='string'?r.secondary_objective:null}));
 if(rounds.some(r=>!Number.isInteger(r.round_number)||r.round_number<1||r.round_number>s.round_count)||new Set(rounds.map(r=>r.round_number)).size!==rounds.length||!rounds.some(r=>r.round_number===1))throw Error('Invalid demo rounds');
 return {name:raw.name,team_size:n,own_name:s.own_name,away_name:s.away_name,round_count:s.round_count,players,rounds,captain_source_id:typeof s.captain_source_id==='string'?s.captain_source_id:null};
}
function dv2BuildPreview(model,side,index,role,id,makeId=uid){
 if(!['own','away'].includes(side)||!['player','captain'].includes(role))throw Error('Invalid preview role');
 const selected=model.players.find(p=>p.side===side&&p.index===index);if(!selected)throw Error('Invalid preview player');
 const tid=makeId(),own=makeId(),away=makeId(),team=side==='own'?own:away,opponent=side==='own'?away:own,account=adminPreviewAccount(id),mid=makeId();
 const ps=model.players.map(p=>({id:makeId(),team_id:p.side==='own'?own:away,name:p.name,nickname:p.nickname,faction:p.faction,army_list:p.army_list,army_points:p.army_points,display_order:p.display_order,index:p.index}));
 const chosen=ps.find(p=>p.index===index),teammates=ps.filter(p=>p.team_id===team),opponents=ps.filter(p=>p.team_id===opponent);
 const original=side==='own'&&model.captain_source_id?model.players.find(p=>p.side===side&&p.source_id===model.captain_source_id):null;
 const cap=role==='captain'?chosen:teammates.find(p=>p.id!==chosen.id&&p.index===original?.index)||teammates.find(p=>p.id!==chosen.id);
 const members=[{id:'preview-member-'+chosen.id,team_id:team,player_id:chosen.id,user_id:account,role}];
 if(role==='player'&&cap)members.push({id:'preview-member-'+cap.id,team_id:team,player_id:cap.id,user_id:'preview-other-'+cap.id,role:'captain'});
 if(role==='captain')for(const q of teammates.filter(p=>p.id!==chosen.id).slice(0,2))members.push({id:'preview-member-'+q.id,team_id:team,player_id:q.id,user_id:'preview-other-'+q.id,role:'player'});
 // Deterministic fictional scores, never retrieve estimates from visitor sessions.
 const values=['0-3','4-6','7-9','10','11-13','14-16','17-20'],estimates=[];
 teammates.forEach((p,i)=>opponents.forEach((q,j)=>{if(p.id===chosen.id||i===1&&j===0||i===2&&j===1)return;estimates.push({matchup_id:mid,own_team_id:team,opponent_team_id:opponent,player_id:p.id,opponent_player_id:q.id,estimate:values[(i*3+j)%values.length],source:'player',explosive:false,updated_at:'2026-01-01T00:00:00Z'});}));
 return {schema:1,context:{t:tid,team,r:'1',away:opponent},data:{admin:false,tournaments:[{id:tid,name:model.name,round_count:model.round_count,demo_number:null}],teams:[{id:own,tournament_id:tid,name:model.own_name,pairing_enabled:team===own&&role==='captain'},{id:away,tournament_id:tid,name:model.away_name,pairing_enabled:team===away&&role==='captain'}],players:ps.map(({index,...p})=>p),members,captains:cap?[{team_id:team,player_id:cap.id}]:[],rounds:model.rounds.map(r=>({...r,tournament_id:tid})),matches:[{id:mid,tournament_id:tid,round_number:1,own_team_id:team,opponent_team_id:opponent}],estimates,teamScenarios:[],teamScenariosAvailable:true}};
}
function dv2PreviewWindow(){
 if(matchMedia('(pointer:coarse)').matches)return null;
 try{return window.open('about:blank','_blank');}catch{return null;}
}
function dv2OpenSeed(child,model,side,index,role,account){
 if(!data?.admin||session?.user?.id!==account||!prodHost())throw Error(T('Aperçu indisponible : relance le test depuis l’administration.'));
 const id=uid(),seed=dv2BuildPreview(model,side,index,role,id),key=adminPreviewSeedKey(id);
 const u=new URL(location.href);u.search='';u.hash=new URLSearchParams({'admin-preview':id}).toString();
 if(child&&!child.closed){
  try{child.sessionStorage.setItem(key,JSON.stringify(seed));child.opener=null;child.location.replace(u.href);return;}
  catch{try{child.close();}catch{}}
 }
 sessionStorage.setItem(key,JSON.stringify({...seed,sameTab:true}));
 location.assign(u.href);
}
async function dv2OpenDefault(r){
 if(mutation||editing||!data?.admin||!prodHost())return;
 const account=session?.user?.id,child=dv2PreviewWindow();
 try{const model=dv2Snapshot(await rpc('tmt_demo_admin_snapshot_v2',{p_model:r.token}));const p=model.players.find(p=>p.side==='own'&&p.source_id&&p.source_id===model.captain_source_id)||model.players.find(p=>p.side==='own');dv2OpenSeed(child,model,'own',p.index,'captain',account);}catch(e){try{child?.close();}catch{}demoMsg.textContent=T(e.message);}
}
async function dv2ChooseProfile(r,trigger){
 if(mutation||editing||!data?.admin||!prodHost())return;
 const account=session?.user?.id;
 try{
  const model=dv2Snapshot(await rpc('tmt_demo_admin_snapshot_v2',{p_model:r.token}));if(session?.user?.id!==account||!data?.admin)return;
  const dialog=el('dialog',null,'tmt-report-dialog'),head=el('div',null,'row'),title=el('h2',T('Tester un profil'),'grow');title.id='demo-v2-preview-title-'+uid();dialog.setAttribute('aria-labelledby',title.id);
  const close=btn('Fermer',()=>dialog.close()),side=el('select'),player=el('select'),role=el('select');head.append(title,close);
  side.append(new Option(model.own_name,'own'),new Option(model.away_name,'away'));role.append(new Option(roleLabel('captain'),'captain'),new Option(roleLabel('player'),'player'));
  const fields=el('div',null,'grid r36-preview-fields'),message=el('p',null,'muted');message.setAttribute('role','status');
  const fillPlayers=()=>{const ps=model.players.filter(p=>p.side===side.value);player.replaceChildren(...ps.map(p=>new Option(p.nickname||p.name,p.index)));const cap=side.value==='own'?ps.find(p=>p.source_id&&p.source_id===model.captain_source_id):null;if(cap)player.value=cap.index;role.value='captain';};
  side.onchange=fillPlayers;fillPlayers();
  const launch=btn('Tester le profil',()=>{if(session?.user?.id!==account||!data?.admin){dialog.close();return;}const child=dv2PreviewWindow();try{dv2OpenSeed(child,model,side.value,player.value,role.value,account);dialog.close();}catch(e){try{child?.close();}catch{}message.textContent=T(e.message);}},'primary');
  fields.append(label('Équipe',side),label('Joueur',player),label('Rôle simulé',role),launch);dialog.append(head,el('p',T('Copie locale de test · aucune modification du tournoi source'),'muted'),fields,message);
  dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus({preventScroll:true});},{once:true});document.body.append(dialog);dialog.showModal();
 }catch(e){demoMsg.textContent=T(e.message);}
}
async function loadTemplates(force=false){if(!data?.admin||templateLoading||(!force&&(mutation||editing)))return;const uid=session.user.id,archiveOpen=!!templates.querySelector('details[open]');templateLoading=true;demoRefresh.disabled=generate.disabled=true;try{const rows=await rpc('tmt_demo_list_v14');if(session?.user?.id!==uid||!data?.admin)return;if(!Array.isArray(rows))throw Error(T('Réponse de démonstration invalide.'));templateLoaded=true;templates.replaceChildren();const active=rows.filter(r=>!r.revoked_at),inactive=rows.filter(r=>r.revoked_at);const activeSection=el('section',null,'tmt-demo-active-section'),activeHeading=el('div',null,'tmt-demo-list-heading'),activeList=el('div',null,'tmt-demo-active-list');activeHeading.append(txt('h4','Liens de démonstration actifs'),el('span',String(active.length),'tmt-demo-link-count'));activeSection.append(activeHeading,activeList);templates.append(activeSection);const archived=el('details',null,'tmt-demo-archive');archived.open=archiveOpen;if(inactive.length){const heading=el('summary',null,'tmt-demo-list-heading');heading.append(txt('h4','Liens désactivés'),el('span',String(inactive.length),'tmt-demo-link-count'),el('span',null,'tmt-demo-archive-chevron'));archived.append(heading);}for(const r of rows){const row=el('div',null,'tournament-item tmt-demo-item'),desc=el('div',null,'grow tmt-demo-description'),nameRow=el('div',null,'tmt-demo-name-row');renderName(r,nameRow);desc.append(nameRow,el('small',T('Équipe représentée')+' : '+(r.own_name||T('Non renseigné'))+' · '+T('Capitaine')+' : '+(r.captain_name||T('Non renseigné'))+' · '+T('Équipe adverse')+' : '+(r.away_name||T('Non renseigné')),'tmt-demo-identity'),el('small',r.team_size+' '+T('joueurs')+' · '+(r.revoked_at?T('Désactivé'):T('Actif'))));row.append(desc);if(!r.revoked_at){const u=demoLink(r.token),actions=el('div',null,'demo-actions tmt-demo-actions');actions.append(window.TMTPublicDemo.visibility(r,async(value)=>{if(mutation||editing)return;setMutation(true);try{const result=await rpc('tmt_demo_visibility_v171',{p_token:r.token,p_public:value});if(result?.is_public!==value)throw Error('Visibility not confirmed');await loadTemplates(true);}catch(e){demoMsg.textContent=T(e.message);}finally{setMutation(false);}}),btn('Ouvrir',()=>dv2OpenDefault(r)),btn('Tester un profil',()=>dv2ChooseProfile(r)),btn('Copier le lien',()=>action(()=>copyDemoLink(u))),btn('Désactiver',async()=>{if(mutation||editing||!confirm(T('Désactiver ce lien et supprimer ses sessions de démonstration ?')))return;setMutation(true);try{await rpc('tmt_demo_revoke_v14',{p_token:r.token});await loadTemplates(true);}catch(e){demoMsg.textContent=T(e.message);}finally{setMutation(false);}}));row.append(actions);activeList.append(row);}else archived.append(row);}if(inactive.length)templates.append(archived);if(!active.length)activeList.append(txt('p','Aucun lien actif.','muted'));}catch(e){demoMsg.textContent=T(e.message);}finally{templateLoading=false;demoRefresh.disabled=generate.disabled=mutation;}}
window.TMT014={syncReportBadge,busy:()=>mutation||!!editing,adminRender(){syncReportBadge();if(!reportAccess())return;const uid=session.user.id;if(ownerId!==uid){ownerId=uid;templateLoaded=reportLoaded=false;reports=[];list.replaceChildren();templates.replaceChildren();sourceSig='';editing=null;rosterTeam='';previewTournament.value=previewTeam.value=previewPlayer.value='';previewRole.value='player';previewRole.disabled=true;}if(adminTab==='reports'&&!reportLoaded&&!reportLoading)void loadReports();if(adminTab==='demos'){const ts=data.tournaments.filter(t=>t.demo_number==null);const sig=JSON.stringify([data.tournaments.map(t=>[t.id,t.name,t.demo_number]),data.teams.map(t=>[t.id,t.name,t.tournament_id]),data.players.map(p=>[p.id,p.team_id,p.name,p.nickname,p.display_order,isCaptain(p)])]);if(sig!==sourceSig&&!mutation&&!editing){sourceSig=sig;fill(tournament,ts);teamsFor();fill(previewTournament,previewTournamentOptions());previewTeams();}if(!templateLoaded&&!templateLoading&&!mutation&&!editing)void loadTemplates();}}};if(data?.admin)window.TMT014.adminRender();
})();
