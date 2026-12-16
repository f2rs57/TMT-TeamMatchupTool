/* A30 r05 — isolated fictional data and presentation-only helpers from app.js.
   No app bootstrap, API keys, session, storage access, network or pairing engine. */
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const session=null,data=null,localDemo=true,offlineDemoSize=0,adminPreviewRequested=false,online=false,matrixMode=false,context={r:1};
const inWorkspace=()=>true,isCaptain=p=>p?.id==='A1',factionLabel=f=>f;
const write=()=>{throw Error('Read-only preview');};const read=()=>null;
const markCaptainEstimate=(td,_m,p,q)=>{if(p==='A1'&&q==='B4'){td.classList.add('a14-risk-cell');const flag=el('span','±5','a14-risk-label');flag.title=TMTI18n.t('Matchup explosif (±5 points)');const stack=el('span',null,'a14-risk-stack'),score=el('span',null,'a14-risk-score');for(const node of [...td.childNodes])if(node.nodeType===Node.TEXT_NODE)score.append(node);stack.append(score,flag);td.prepend(stack);}},wireMissingEstimate=()=>{};
const factions=['Beast Herds','Daemon Legions','Dread Elves','Dwarven Holds','Empire of Sonnstahl','Highborn Elves','Infernal Dwarves','Kingdom of Equitaine','Ogre Khans','Orcs and Goblins','Saurian Ancients','Sylvan Elves','Undying Dynasties','Vampire Covenant','Vermin Swarm','Warriors of the Dark Gods'];
const labels=['0-3','4-6','7-9','10','11-13','14-16','17-20'];
const estimateBounds=[[0,3],[4,6],[7,9],[10,10],[11,13],[14,16],[17,20]];
const estimateMidpoints=estimateBounds.map(([lo,hi])=>(lo+hi)/2);
const factionCodes=Object.fromEntries(factions.map((f,i)=>[f,['BH','DL','DE','DH','EOS','HE','ID','KOE','OK','ONG','SA','SE','UD','VC','VS','WDG'][i]]));
const factionTints={"BH":"#753800","DL":"#a66ac5","DE":"#5a3286","DH":"#c3a300","EOS":"#ff0000","HE":"#219acf","ID":"#ff8000","KOE":"#0a53a8","OK":"#dc8274","ONG":"#11734b","SA":"#38e2c9","SE":"#72a448","UD":"#a49a48","VC":"#ad2f1d","VS":"#27ff00","WDG":"#000000"};
function playerNameNode(p,tag='span',cls='',captain=isCaptain(p),fallback='—'){const n=el(tag,null,cls);n.classList.add('tmt-player-name');n.title=p?.nickname||p?.name||fallback;if(captain){const star=el('span','★','captain-star');star.title=TMTI18n.t("Capitaine");star.setAttribute('role','img');star.setAttribute('aria-label',TMTI18n.t("Capitaine"));n.append(star);}n.append(document.createTextNode(p?.nickname||p?.name||fallback));return n;}
function iconFor(p){const code=factionCodes[p.faction];if(!code)return el('span','?');const img=el('img',null,'faction-icon');img.src='./emblems/'+code+'.webp?v=0.10.38';img.alt='';return img}
function color(v){const i=labels.indexOf(v);return i<0?'':'c'+i}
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

const rosterFor=(side,codes)=>codes.map((code,i)=>{const id=side+(i+1);return {id,name:id,nickname:id,faction:Object.keys(factionCodes).find(k=>factionCodes[k]===code)};});
const own=rosterFor('A',['EOS','DE','DL','BH','HE','KOE']),away=rosterFor('B',['HE','ID','KOE','WDG','SA','VC']);
const scores=[['14-16','11-13','7-9','4-6','17-20','10'],['7-9','17-20','14-16','10','4-6','11-13'],['11-13','4-6','10','14-16','7-9','0-3'],['0-3','7-9','17-20','11-13','14-16','4-6'],['14-16','10','4-6','7-9','11-13','17-20'],['10','14-16','11-13','17-20','0-3','7-9']];
const value=(_m,p,q)=>scores[own.findIndex(x=>x.id===p)]?.[away.findIndex(x=>x.id===q)]||'';
let matrixLayoutFrame=0;
function updateMatrixLayout(){if(matrixLayoutFrame)return;matrixLayoutFrame=requestAnimationFrame(()=>{matrixLayoutFrame=0;document.querySelectorAll('.matrix-scroll').forEach(fitMatrix);});}
function syncWorkspaceFocus(){updateMatrixLayout();}
window.TMTPreviewFixture={own,away,n:6,ownName:'Team Alpha',awayName:'Team Beta',m:{id:'fixture'},key:'fixture',strategy:'balanced',state:{phase:'offer',d:1,e:1,ours:[2,3],theirs:[2,3],x:null,y:null,matches:[]},history:[],storageError:''};
