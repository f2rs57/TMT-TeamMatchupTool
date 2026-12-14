/* A28 — place next to actual target bounds; never resize a target to fit a tooltip. */
(function(root){'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),m=10,g=13;
const area=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
function place(input,W,H,tw,th,preferred=null){
 const rs=(Array.isArray(input)?input:[input]).filter(r=>r&&r.right>r.l&&r.bottom>r.top);if(!rs.length||tw>W-2*m||th>H-2*m)return null;
 const all={l:Math.min(...rs.map(r=>r.l)),top:Math.min(...rs.map(r=>r.top)),right:Math.max(...rs.map(r=>r.right)),bottom:Math.max(...rs.map(r=>r.bottom))};
 const candidates=[];
 for(const a of [all,...rs]){
  const cx=(a.l+a.right)/2,cy=(a.top+a.bottom)/2;
  for(const [side,x0,y0] of [['top',cx-tw/2,a.bottom+g],['bottom',cx-tw/2,a.top-th-g],['left',a.right+g,cy-th/2],['right',a.l-tw-g,cy-th/2]]){
   const x=clamp(x0,m,W-tw-m),y=clamp(y0,m,H-th-m),box={l:x,top:y,right:x+tw,bottom:y+th};if(rs.some(r=>area(r,box)>0))continue;
   const vert=side==='top'||side==='bottom';
   const targets=rs.map(r=>{const lo=vert?Math.max(14,r.l-x):Math.max(14,r.top-y),hi=vert?Math.min(tw-14,r.right-x):Math.min(th-14,r.bottom-y);
    const gap=side==='top'?y-r.bottom:side==='bottom'?r.top-(y+th):side==='left'?x-r.right:r.l-(x+tw);if(lo>hi||gap<g-.1)return null;return {r,arrow:clamp(vert?(r.l+r.right)/2-x:(r.top+r.bottom)/2-y,lo,hi),gap};}).filter(Boolean).sort((a,b)=>a.gap-b.gap);
   if(targets.length)candidates.push({rect:{...targets[0].r,w:targets[0].r.right-targets[0].r.l,h:targets[0].r.bottom-targets[0].r.top},side,x,y,arrow:targets[0].arrow,gap:targets[0].gap});
  }
 }
 return candidates.sort((a,b)=>(preferred?Number(b.side===preferred)-Number(a.side===preferred):0)||a.gap-b.gap)[0]||null;
}
// Prefer the existing corners. When all overlap, test the breakpoints of
// the overlap function on both axes. Preserve the actual highlighted targets.
function dock(input,W,H,tw,th){
 if(tw>W-2*m||th>H-2*m||tw<=0||th<=0)return null;
 const rs=(Array.isArray(input)?input:[input]).filter(r=>r&&r.right>r.l&&r.bottom>r.top);
 const xMax=W-tw-m,yMax=H-th-m;
 const score=(x,y)=>rs.reduce((sum,r)=>sum+area(r,{l:x,top:y,right:x+tw,bottom:y+th}),0);
 let best=null;const consider=(x,y)=>{const overlap=score(x,y);if(!best||overlap<best.overlap)best={x,y,side:'none',arrow:0,overlap};};
 for(const [x,y] of [[m,m],[xMax,m],[m,yMax],[xMax,yMax]])consider(x,y);
 if(best.overlap===0||rs.length<=1)return best;
 const xs=new Set([m,xMax]),ys=new Set([m,yMax]);
 for(const r of rs){for(const x of [r.l,r.right,r.l-tw,r.right-tw])xs.add(clamp(x,m,xMax));for(const y of [r.top,r.bottom,r.top-th,r.bottom-th])ys.add(clamp(y,m,yMax));}
 for(const x of xs)for(const y of ys){consider(x,y);if(best.overlap===0)return best;}
 return best;
}
// All inputs are client rectangles in CSS pixels. Clip the *target* first;
// apply a uniform margin afterwards, in the overlay's own coordinate system.
function highlightRect(target,view,clips=[],pad=6){
 const vx=view.left,vy=view.top,W=view.width,H=view.height;
 let l=Math.max(target.left,vx),t=Math.max(target.top,vy),r=Math.min(target.right,vx+W),b=Math.min(target.bottom,vy+H);
 for(const c of clips){
  if(Number.isFinite(c.left))l=Math.max(l,c.left);
  if(Number.isFinite(c.top))t=Math.max(t,c.top);
  if(Number.isFinite(c.right))r=Math.min(r,c.right);
  if(Number.isFinite(c.bottom))b=Math.min(b,c.bottom);
 }
 if(r<=l||b<=t)return null;
 // Preserve symmetry even beside a viewport edge. Never squeeze only one side.
 const m=Math.max(0,Math.min(pad,l-vx,t-vy,vx+W-r,vy+H-b));
 l=l-vx-m;t=t-vy-m;r=r-vx+m;b=b-vy+m;
 return {l,top:t,right:r,bottom:b,w:r-l,h:b-t};
}
const api={place,dock,highlightRect};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TMTSpotlight=api;
})(globalThis);
