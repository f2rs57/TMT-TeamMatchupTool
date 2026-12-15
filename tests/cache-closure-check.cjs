const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const scope='https://t9a.tmt-pairing.com/';
const ctx={URL,importScripts(){},self:{location:{href:scope+'sw.js'},addEventListener(){}}};
vm.runInNewContext(read('sw.js')+'\nself.audit={FILES:[...FILES],VERSION};',ctx);
const files=ctx.self.audit.FILES,urls=new Set(files.map(x=>new URL(x,scope).href));
assert.equal(files.length,64);assert.equal(urls.size,64);
for(const p of ['app.js','i18n.js','guide-a16.js','public-tour.js','features014.js','pairing.js','app-update.js','sw.js'])new vm.Script(read(p),{filename:p});
for(const f of files){const u=new URL(f,scope);assert(fs.existsSync(path.join(root,u.pathname.slice(new URL(scope).pathname.length))),'missing cached file '+f);}
for(const p of ['index.html','privacy.html','secours.html','strategy-preview.html','pairing-preview.html']){
 for(const m of read(p).matchAll(/(?:src|href)="([^"]+)"/g)){
  const ref=m[1];if(!/\.(js|css|webmanifest|png|webp|svg|ico)(\?|$)/.test(ref)||/^(https?:|data:)/.test(ref))continue;
  assert(urls.has(new URL(ref,scope).href),'uncached HTML resource: '+p+' '+ref);
 }
}
console.log('PASS PROD cache closure: 64 unique resources; all five HTML entry points coherent');
