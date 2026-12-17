const assert=require('node:assert/strict');

async function upperCornerGeometry(page,label){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const result=await page.evaluate(async ()=>{
  const rect=element=>{
   const {left,top,right,bottom,width,height}=element.getBoundingClientRect();
   return {left,top,right,bottom,width,height};
  };
  const corners=[...document.querySelectorAll('#tmtViewportCorners > :is(.tl,.tr)')];
  const items=[...document.querySelectorAll('main > header :is(.tmt-brand-logo,#tmtLangToggle,#accountToggle,#tmtPublicAdminAccess,#refresh,#logout)')]
   .filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible').map(el=>({name:el.id||'logo',...rect(el)}));
  // The paths occupy only part of each transparent SVG, so measure its painted pixels.
  let clearance=Infinity;
  for(const corner of corners){
   const b=rect(corner),img=new Image();
   img.src=getComputedStyle(corner).backgroundImage.match(/^url\("?(.*?)"?\)$/)[1];
   await img.decode();
   const canvas=document.createElement('canvas'),scale=2;
   canvas.width=Math.ceil(b.width*scale);canvas.height=Math.ceil(b.height*scale);
   const context=canvas.getContext('2d',{willReadFrequently:true});
   context.drawImage(img,0,0,canvas.width,canvas.height);
   const {data}=context.getImageData(0,0,canvas.width,canvas.height);
   for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    if(data[(y*canvas.width+x)*4+3]<32)continue;
    const px=corner.classList.contains('tr')?b.right-(x+0.5)/scale:b.left+(x+0.5)/scale,py=b.top+(y+0.5)/scale;
    for(const i of items)clearance=Math.min(clearance,Math.max(i.left-px,px-i.right,i.top-py,py-i.bottom));
   }
  }
  const before=scrollX,probe=document.createElement('div');
  probe.style.cssText='position:absolute;left:100%;top:0;width:80px;height:1px;pointer-events:none';
  const inner=document.createElement('div');
  inner.style.cssText='width:200px;height:1px';
  probe.style.overflowX='auto';probe.append(inner);document.body.append(probe);
  window.scrollTo(50,scrollY);probe.scrollLeft=50;
  const scroll={page:scrollX,nested:probe.scrollLeft};
  probe.remove();window.scrollTo(before,scrollY);
  return {width:document.documentElement.clientWidth,corners:corners.map(rect),items,clearance,scroll};
 });
 assert.equal(result.corners.length,2);
 assert.equal(result.scroll.page,0,'document must not pan sideways');
 assert.equal(result.scroll.nested,50,'dedicated horizontal scrollers must still work');
 const logo=result.items.find(i=>i.name==='logo');
 const actions=result.items.filter(i=>i.name!=='logo');
 assert(logo&&actions.length>0);
 const left=logo.left,right=result.width-Math.max(...actions.map(i=>i.right)),top=Math.min(...result.items.map(i=>i.top));
 const center=i=>(i.top+i.bottom)/2;
 const axis=Math.max(...actions.map(i=>Math.abs(center(i)-center(logo))));
 console.log('UPPER CORNERS',label,JSON.stringify({...result,left,right,top,axis}));
 assert(result.clearance>=2,'header icon crosses an ornament: '+label+' '+JSON.stringify(result));
 assert(Math.abs(left-right)<=1&&Math.abs(left-top)<=1,'unequal header edge spacing: '+label+' '+JSON.stringify({left,right,top}));
 assert(axis<=2,'header icons are on different axes: '+label+' '+JSON.stringify(result));
 return result;
}
module.exports={upperCornerGeometry};
