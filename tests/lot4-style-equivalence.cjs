/* Same-DOM computed style equivalence against the pinned R71 candidate. Synthetic test network only. */
const cp=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict');
const baseline='0c747f6bc2d8e38beb83fcc09ec0ff11911ce1c7';
const paths=['style.css','pairing.css','workspace-r35.css','public-tour.css'];
const props=['display','position','box-sizing','width','min-width','max-width','height','min-height','max-height','flex-basis','flex-grow','flex-shrink','font-size','line-height','font-weight','color','background-color','background-image','border-top-width','border-right-width','border-bottom-width','border-left-width','border-radius','padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','gap','justify-content','align-items','align-self','overflow-x','overflow-y','text-align'];
let original;
async function snapshot(page,selectors){
 return page.evaluate(({selectors,props})=>selectors.map(s=>({selector:s,items:[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>{const c=getComputedStyle(e);return Object.fromEntries(props.map(p=>[p,c.getPropertyValue(p)]));})})),{selectors,props});
}
module.exports=async function compareLot4Styles(page,label,selectors){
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
