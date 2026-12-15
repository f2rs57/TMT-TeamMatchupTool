const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const read=p=>fs.readFileSync(p,'utf8'),meta=JSON.parse(read('release.json')),html=read('index.html');
assert.equal(meta.version,'0.18.0');assert.match(meta.release,/^0\.18\.0-prod-\d{8}-r\d+$/);
assert(html.includes('content="'+meta.release+'"'));assert(html.includes('Version Beta 0.18.0</small>'));assert(!/Version Beta[^<]*PREPROD/i.test(html));
for(const file of fs.readdirSync('.').filter(p=>/\.(js|html|webmanifest)$/.test(p))){const s=read(file);assert(!/\bTMTPreprod\b|extzlmrdendohfsyutbl|preprod-config\.js|\d+\.\d+\.\d+-preprod-\d{8}/.test(s),'PREPROD runtime dependency '+file);if(file.endsWith('.js'))new vm.Script(s,{filename:file});}
for(const f of ['CNAME','secours.js','app-update.js','features014.js','off02-storage.js','off05-recovery.js','off07-context.js','mig-v146.js','rollback-check.js','manifest.webmanifest'])assert.equal(read(f),cp.execFileSync('git',['show','cabd4d203100c726fe060834f7c730eb053b10b5:'+f],{encoding:'utf8'}),'PROD baseline altered '+f);
const app=read('app.js'),old=cp.execFileSync('git',['show','cabd4d203100c726fe060834f7c730eb053b10b5:app.js'],{encoding:'utf8'}),re=/function renderTeamOverview\(w\)\{[\s\S]*?\n\}(?=\nfunction renderPlayerRoundReadout)/;assert.equal(app.replace(re,''),old.replace(re,''),'app changes outside roster');
assert.equal((read('i18n.js').match(/tmt-prod:yvgkebxvexsudifoaeqq:v1:/g)||[]).length,4);
const ctx={URL,self:{location:{href:'https://t9a.tmt-pairing.com/sw.js'},addEventListener(){}}};vm.runInNewContext(read('sw.js')+'\nself.meta={VERSION,CACHE}',ctx);assert.equal(ctx.self.meta.VERSION,meta.release);assert.equal(ctx.self.meta.CACHE,'tmt-prod-yvgkebxvexsudifoaeqq-shell-v'+meta.release);
console.log('PASS production isolation, exact baseline, release format and all root JS syntax');
