const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),{place,dock,highlightRect}=require('../spotlight-geometry.js');
let tested=0,placed=0,unplaced=0,dockZero=0,dockOverlap=0;
const eps=1e-6,intersects=(a,b,c,d)=>Math.max(a,c)<=Math.min(b,d);
const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
function bounds(p,W,H,tw,th){assert(p.x>=10-eps&&p.y>=10-eps&&p.x+tw<=W-10+eps&&p.y+th<=H-10+eps);}
function checkPlacement(p,r,W,H,tw,th){bounds(p,W,H,tw,th);const a=p.rect,px=p.x+p.arrow,py=p.y+p.arrow;assert(a.l===r.l&&a.top===r.top&&a.right===r.right&&a.bottom===r.bottom,'target must never be cut');assert(p.side==='top'?px>=a.l-eps&&px<=a.right+eps&&p.y>=a.bottom+13-eps:p.side==='bottom'?px>=a.l-eps&&px<=a.right+eps&&p.y+th<=a.top-13+eps:p.side==='left'?py>=a.top-eps&&py<=a.bottom+eps&&p.x>=a.right+13-eps:py>=a.top-eps&&py<=a.bottom+eps&&p.x+tw<=a.l-13+eps);}
for(const [W,H] of [[320,640],[390,844],[768,1024],[1440,900]])for(const th of [170,210,270,340])for(let x=0;x<W;x+=37)for(let y=0;y<H;y+=41)for(const w of [34,120,W])for(const h of [34,150,500,H]){
 const r={l:Math.max(2,x),top:Math.max(2,y),right:Math.min(W-2,x+w),bottom:Math.min(H-2,y+h)};if(r.right<=r.l||r.bottom<=r.top)continue;
 const tw=Math.min(350,W-24);
 // Independent feasibility oracle for one whole rectangle: perpendicular
 // clearance plus nonempty interval of legal arrow-aligned positions.
 const horizontal=intersects(10,W-tw-10,r.l-tw+14,r.right-14),vertical=intersects(10,H-th-10,r.top-th+14,r.bottom-14);
 const feasible=(horizontal&&(r.top>=10+th+13||H-r.bottom>=10+th+13))||(vertical&&(r.l>=10+tw+13||W-r.right>=10+tw+13));
 const p=place(r,W,H,tw,th);tested++;assert.equal(!!p,feasible,'direct placement feasibility');
 if(p){placed++;checkPlacement(p,r,W,H,tw,th);continue;}
 unplaced++;const d=dock(r,W,H,tw,th);assert(d);bounds(d,W,H,tw,th);assert.equal(d.side,'none');assert.equal(d.overlap,overlap(r,{l:d.x,top:d.y,right:d.x+tw,bottom:d.y+th}));if(d.overlap===0)dockZero++;else dockOverlap++;
}
assert.equal(tested,84384);assert.equal(placed,79170);assert.equal(unplaced,5214);
console.log({tested,placed,unplaced,dockZero,dockOverlap});
// The previous corner-only dock unnecessarily obscured one of these targets.
const corners=[{l:10,top:10,right:170,bottom:170},{l:430,top:10,right:590,bottom:170},{l:10,top:430,right:170,bottom:590},{l:430,top:430,right:590,bottom:590}];
const middle=dock(corners,600,600,180,180);bounds(middle,600,600,180,180);assert.equal(middle.overlap,0);
let checked=0;for(let i=0;i<100;i++){const W=64,H=56,tw=18+i%16,th=15+i%12,rs=Array.from({length:2+i%4},(_,j)=>{const l=(i*13+j*19)%45,top=(i*7+j*11)%38;return {l,top,right:Math.min(W,l+8+(i+j*7)%29),bottom:Math.min(H,top+8+(i*3+j*5)%25)};});const d=dock(rs,W,H,tw,th);bounds(d,W,H,tw,th);let best=Infinity;for(let x=10;x<=W-tw-10;x++)for(let y=10;y<=H-th-10;y++)best=Math.min(best,rs.reduce((sum,r)=>sum+overlap(r,{l:x,top:y,right:x+tw,bottom:y+th}),0));assert.equal(d.overlap,best,'minimum total overlap');checked++;}
assert.equal(dock(corners,100,100,81,20),null);
const view={left:0,top:0,width:390,height:844},center={left:50,top:60,right:150,bottom:160};
assert.deepEqual(highlightRect(center,view),{l:44,top:54,right:156,bottom:166,w:112,h:112});
assert.deepEqual(highlightRect({left:-5,top:50,right:70,bottom:100},view),{l:0,top:50,right:70,bottom:100,w:70,h:50});
assert.deepEqual(highlightRect(center,view,[{left:60,right:110,top:70,bottom:120}]),{l:54,top:64,right:116,bottom:126,w:62,h:62});
assert.equal(highlightRect(center,view,[{left:160}]),null);
console.log('101 multi-target dock cases + 4 clipping/margin cases passed');
// Verify the service worker cache list by evaluating only its constant declarations.
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8').split("self.addEventListener('install'")[0].replace(/^importScripts.*\n/,'').replace(/const URLS=.*\n/,'');const files=vm.runInNewContext(sw+'\nFILES');for(const f of files){assert(fs.existsSync(path.join(root,f.split('?')[0])),`Missing ${f}`)}console.log(`${files.length} PWA resource paths found`);
