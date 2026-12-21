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
const gravel=fs.readFileSync('_site/gravel-world.js','utf8')+'\n'+fs.readFileSync('_site/gravel-physics.js','utf8')
const {GravelPhysics,createGravelWorld}=new Function(gravel+'\nreturn {GravelPhysics,createGravelWorld}')()
const trail=createGravelWorld(1),rider=GravelPhysics.create(trail)
const start=performance.now()
for(let i=0;i<7200;i++)GravelPhysics.step(rider,1/120,{manual:25,assist:true},trail)
report.oneMinuteGravelMs=Math.round(performance.now()-start)
assert(rider.s>200,'Assisted rider did not progress')
fs.mkdirSync('artifacts',{recursive:true})
fs.writeFileSync('artifacts/budget.json',JSON.stringify(report,null,2))
console.log(report)
assert(report.siteBytes<4*1024*1024,'Static payload exceeds 4 MiB')
assert(report.appGzipBytes<64*1024,'Compressed console and race code exceeds 64 KiB')
assert(report.tenMinuteSimulationMs<12000,'Simulation exceeded CPU budget')
assert(report.gravelGzipBytes<32*1024,'Additional compressed Gravel modules exceed 32 KiB')
assert(report.oneMinuteGravelMs<2000,'Gravel simulation exceeded CPU budget')
