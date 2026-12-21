const fs = require('node:fs')
const {gzipSync}=require('node:zlib')
const assert=require('node:assert/strict')
const {performance}=require('node:perf_hooks')
const source=fs.readFileSync('_site/race.js','utf8')
const {newRace,raceStep}=new Function(source+'\nreturn {newRace,raceStep}')()
const report={siteBytes:0,appGzipBytes:0,gravelGzipBytes:0}
for(const f of fs.readdirSync('_site',{recursive:true})){
  const name='_site/'+f
  if(!fs.statSync(name).isFile())continue
  report.siteBytes+=fs.statSync(name).size
  if(/\.(js|css|html)$/.test(f)&&!f.endsWith('three.min.js'))report[f.startsWith('gravel-')?'gravelGzipBytes':'appGzipBytes']+=gzipSync(fs.readFileSync(name)).length
}
const r=newRace(100,30)
const begin=performance.now()
for(let i=0;i<36000;i++)raceStep(r,1/60,24,Math.sin(i/120),80)
report.tenMinuteSimulationMs=Math.round(performance.now()-begin)
const gravel=['world','crash','physics'].map(name=>fs.readFileSync('_site/gravel-'+name+'.js','utf8')).join('\n')
const {GravelPhysics,createGravelWorld}=new Function(gravel+'\nreturn {GravelPhysics,createGravelWorld}')()
const trail=createGravelWorld(1),rider=GravelPhysics.create(trail)
const start=performance.now()
for(let i=0;i<7200;i++)GravelPhysics.step(rider,1/120,{manual:25,assist:true},trail)
report.oneMinuteGravelMs=Math.round(performance.now()-start)
assert(rider.s>200,'Assisted rider did not progress')
const crashStart=performance.now()
const alpine=createGravelWorld(0)
let crashes=0
for(let n=0;n<3;n++){
  const t=GravelPhysics.create(alpine)
  for(let i=0;i<120*16;i++)GravelPhysics.step(t,1/120,{manual:23,lean:i<840?0:.72},alpine)
  assert.ok(!t.crash&&t.speed>0,'Expected to remount after impact')
  crashes+=t.crashes
}
assert.equal(crashes,3)
report.threeFallsMs=Math.round(performance.now()-crashStart)
fs.mkdirSync('artifacts',{recursive:true})
fs.writeFileSync('artifacts/budget.json',JSON.stringify(report,null,2))
console.log(report)
assert(report.siteBytes<4*1024*1024,'Static payload exceeds 4 MiB')
assert(report.appGzipBytes<64*1024,'Compressed console and race code exceeds 64 KiB')
assert(report.tenMinuteSimulationMs<12000,'Simulation exceeded CPU budget')
assert(report.gravelGzipBytes<40*1024,'Additional compressed Gravel modules exceed 40 KiB')
assert(report.threeFallsMs<2000,'Crash simulation exceeded CPU budget')
assert(report.oneMinuteGravelMs<2000,'Gravel simulation exceeded CPU budget')
