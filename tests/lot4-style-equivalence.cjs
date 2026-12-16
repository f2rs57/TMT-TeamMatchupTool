/* Same-DOM computed style equivalence against the pinned R71 candidate. Synthetic test network only. */
const cp=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict');
const baseline='0c747f6bc2d8e38beb83fcc09ec0ff11911ce1c7';
const paths=['style.css','pairing.css','workspace-r35.css','public-tour.css'];
const props=['display','position','box-sizing','width','min-width','max-width','height','min-height','max-height','flex-basis','flex-grow','flex-shrink','font-size','line-height','font-weight','color','background-color','background-image','border-top-width','border-right-width','border-bottom-width','border-left-width','border-radius','padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','gap','justify-content','align-items','align-self','overflow-x','overflow-y','text-align'];
let original;
async function snapshot(page,selectors){
 return page.evaluate(({selectors,props})=>selectors.map(s=>({selector:s,items:[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>{const c=getComputedStyle(e);return Object.fromEntries(props.map(p=>[p,c.getPropertyValue(p)]));})})),{selectors,props});
}
// Suppress the loaded link via media rather than disabled: toggling disabled can trigger asynchronous stylesheet loading on restore.
async function compareInline(page,label,selectors){
 if(process.env.TMT_LOT4_COMPARE!=='1')return;
 original ||= Object.fromEntries(paths.map(p=>[p,cp.execFileSync('git',['show',baseline+':'+p],{encoding:'utf8',maxBuffer:10*1024*1024})]));
 const engine=process.env.TMT_UI_BROWSER||'chromium';
 console.log('START LOT4 STYLE EQUIVALENCE',engine,label);
 const bounded=async (promise,phase)=>{let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Lot4 style comparison timeout '+label+' '+phase)),20000);})]);}finally{clearTimeout(timer);}};
 const links=await bounded(page.evaluate(paths=>[...document.querySelectorAll('link[rel=stylesheet]')].filter(e=>paths.includes(new URL(e.href).pathname.split('/').pop())).map(e=>({path:new URL(e.href).pathname.split('/').pop(),href:e.href,media:e.media,mediaAttribute:e.getAttribute('media'),disabled:e.disabled})),paths),'links');
 assert(links.length>0&&links.every(e=>!e.disabled),'missing or disabled stylesheet '+label);
 assert.equal(new Set(links.map(e=>e.path)).size,links.length,'duplicate stylesheet '+label);
 for(const {path} of links)assert(!/@import\b/i.test(original[path]),'inline baseline cannot preserve @import '+path);
 const freeze=await bounded(page.addStyleTag({content:'*, *::before, *::after { transition: none !important; }'}),'freeze');
 const settle=()=>page.evaluate(async()=>{document.documentElement.getBoundingClientRect();await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3000))]);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.documentElement.getBoundingClientRect();});
 let a,b,c;
 try{
  await bounded(settle(),'candidate settle');a=await bounded(snapshot(page,selectors),'candidate snapshot');
  await bounded(page.evaluate(({links,original})=>{for(const {path,href,media} of links){const link=[...document.querySelectorAll('link[rel=stylesheet]')].find(e=>e.href===href);if(!link||!link.sheet)throw Error('Missing loaded link '+href);const style=document.createElement('style');style.dataset.lot4Baseline=path;style.media=media;style.textContent=original[path];link.after(style);if(!style.sheet)throw Error('Baseline inline stylesheet blocked '+path);link.media='not all';}},{links,original}),'baseline swap');
  await bounded(settle(),'baseline settle');b=await bounded(snapshot(page,selectors),'baseline snapshot');
 }finally{
  try{await bounded(page.evaluate(links=>{for(const {href,mediaAttribute} of links){const link=[...document.querySelectorAll('link[rel=stylesheet]')].find(e=>e.href===href);if(!link||!link.sheet||link.disabled)throw Error('Candidate stylesheet not available '+href);if(mediaAttribute===null)link.removeAttribute('media');else link.setAttribute('media',mediaAttribute);}document.querySelectorAll('style[data-lot4-baseline]').forEach(e=>e.remove());},links),'restore');await bounded(settle(),'restore settle');c=await bounded(snapshot(page,selectors),'restored snapshot');}
  finally{await bounded(freeze.evaluate(e=>e.remove()),'unfreeze');}
 }
 const transparent=v=>/^rgba\(\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*,\s*0(?:\.0+)?\s*\)$/.test(v)||v==='transparent';
 const diffs=[],equivalentTransparent=[];for(let i=0;i<a.length;i++){if(a[i].items.length!==b[i].items.length||a[i].items.length!==c[i].items.length){diffs.push({selector:a[i].selector,count:[a[i].items.length,b[i].items.length,c[i].items.length]});continue;}for(let j=0;j<a[i].items.length;j++)for(const p of props){const x=a[i].items[j][p],y=b[i].items[j][p],z=c[i].items[j][p];const equal=(u,v)=>u===v||(p==='background-color'&&transparent(u)&&transparent(v))||(/^-?[\d.]+px$/.test(u)&&/^-?[\d.]+px$/.test(v)&&Math.abs(parseFloat(u)-parseFloat(v))<=1);if(p==='background-color'&&x!==y&&transparent(x)&&transparent(y))equivalentTransparent.push({selector:a[i].selector,index:j,candidate:x,baseline:y});if(!equal(x,y)||!equal(y,z))diffs.push({selector:a[i].selector,index:j,property:p,candidate:x,baseline:y,restored:z});}}
 const count=a.reduce((n,x)=>n+x.items.length,0);assert(count>0,'no visible targets '+label);
 fs.writeFileSync('lot4-style-'+engine+'-'+label+'.json',JSON.stringify({label,engine,count,properties:props.length,equivalentTransparent,differences:diffs},null,2));
 assert.deepEqual(diffs,[],'computed style regression '+label);console.log('PASS LOT4 STYLE EQUIVALENCE',engine,label,count,props.length);
};

// Use the comparison mechanism independently qualified for each browser.
async function compareNetwork(page,label,selectors){
 if(process.env.TMT_LOT4_COMPARE!=='1')return;
 original ||= Object.fromEntries(paths.map(p=>[p,cp.execFileSync('git',['show',baseline+':'+p],{encoding:'utf8',maxBuffer:10*1024*1024})]));
 const links=await page.evaluate(paths=>[...document.querySelectorAll('link[rel=stylesheet]')].filter(e=>paths.includes(new URL(e.href).pathname.split('/').pop())).map(e=>({path:new URL(e.href).pathname.split('/').pop(),href:e.href})),paths);
 assert(links.length>0,'no relevant stylesheet links for '+label);
 const pattern=/[?&]lot4-baseline=1(?:&|$)/;
 const handler=route=>{const p=new URL(route.request().url()).pathname.split('/').pop();assert(paths.includes(p));return route.fulfill({body:original[p],contentType:'text/css; charset=utf-8'});};
 const swap=async useBaseline=>page.evaluate(async({links,useBaseline})=>{await Promise.all(links.map(({href})=>{const url=new URL(href);if(useBaseline)url.searchParams.set('lot4-baseline','1');const target=[...document.querySelectorAll('link[rel=stylesheet]')].find(e=>new URL(e.href).pathname===url.pathname);if(!target)throw Error('Missing stylesheet '+href);return new Promise((resolve,reject)=>{target.addEventListener('load',resolve,{once:true});target.addEventListener('error',()=>reject(Error('Failed '+url)),{once:true});target.href=url.href;});}));await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},{links,useBaseline});
 const freeze=await page.addStyleTag({content:'*, *::before, *::after { transition: none !important; }'});
 await page.route(pattern,handler);
 let a,b,c;
 try{await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});a=await snapshot(page,selectors);await swap(true);b=await snapshot(page,selectors);}
 finally{try{await swap(false);c=await snapshot(page,selectors);}finally{await page.unroute(pattern,handler);await freeze.evaluate(e=>e.remove());}}
 const transparent=v=>/^rgba\(\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*,\s*0(?:\.0+)?\s*\)$/.test(v)||v==='transparent';
 const diffs=[],equivalentTransparent=[];for(let i=0;i<a.length;i++){if(a[i].items.length!==b[i].items.length||a[i].items.length!==c[i].items.length){diffs.push({selector:a[i].selector,count:[a[i].items.length,b[i].items.length,c[i].items.length]});continue;}for(let j=0;j<a[i].items.length;j++)for(const p of props){const x=a[i].items[j][p],y=b[i].items[j][p],z=c[i].items[j][p];const equal=(u,v)=>u===v||(p==='background-color'&&transparent(u)&&transparent(v))||(/^-?[\d.]+px$/.test(u)&&/^-?[\d.]+px$/.test(v)&&Math.abs(parseFloat(u)-parseFloat(v))<=1);if(p==='background-color'&&x!==y&&transparent(x)&&transparent(y))equivalentTransparent.push({selector:a[i].selector,index:j,candidate:x,baseline:y});if(!equal(x,y)||!equal(y,z))diffs.push({selector:a[i].selector,index:j,property:p,candidate:x,baseline:y,restored:z});}}
 const count=a.reduce((n,x)=>n+x.items.length,0);assert(count>0,'no visible targets '+label);
 const engine=process.env.TMT_UI_BROWSER||'chromium';fs.writeFileSync('lot4-style-'+engine+'-'+label+'.json',JSON.stringify({label,engine,count,properties:props.length,equivalentTransparent,differences:diffs},null,2));
 assert.deepEqual(diffs,[],'computed style regression '+label);console.log('PASS LOT4 STYLE EQUIVALENCE',engine,label,count,props.length);
};

module.exports=async function compareLot4Styles(page,label,selectors){return (process.env.TMT_UI_BROWSER||'chromium')==='chromium'?compareInline(page,label,selectors):compareNetwork(page,label,selectors);};
