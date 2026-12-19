const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const source = fs.readFileSync(path.join(__dirname, '../dist/race.js'), 'utf8')
const {newRace, raceStep, speedFor, areaOf, gateColor} = new Function(source + '\nreturn {newRace, raceStep, speedFor, areaOf, gateColor}')()

for (const watts of [60, 100, 150, 200]) {
  test('Timed race at ' + watts + ' W', () => {
    const race = newRace(watts, 5)
    for (let frame = 0; frame < 9100 && !race.finish; frame++) {
      raceStep(race, 1/30, speedFor(watts), 0, null)
    }
    assert.equal(race.seconds, 300)
    assert.equal(race.finish, true)
    assert.equal(race.place, 3)
    assert.equal(race.rivals.length, 9)
  })
}
test('All eight courses visit eight distinct settings before repeating', () => {
  for (let level = 0; level < 8; level++) {
    const race = newRace(100, 30, level)
    const seen = new Set()
    for (let n = 0; n < 8; n++) {
      const area = areaOf(race)
      seen.add(area.type)
      assert.ok(area.end-area.start >= 120 && area.end-area.start <= 180)
      race.seconds = area.end
    }
    assert.equal(seen.size, 8)
  }
})
test('Gate colors distinguish three pace bands', () => {
  assert.equal(new Set([.7,.9,1].map(gateColor)).size, 3)
})
test('Lean changes lane, neutral holds it, bottle grants a temporary boost',()=>{
  const race=newRace(100,5)
  for(let i=0;i<30;i++)raceStep(race,1/30,25,1,80)
  const lane=race.x
  assert.ok(lane>0)
  raceStep(race,1/30,25,0,80)
  assert.equal(race.x,lane)
  const bottle=new Function(source+'\nreturn section(0).bottles[0]')()
  race.d=bottle.d-.01
  race.x=bottle.x
  raceStep(race,1/30,25,0,80)
  assert.equal(race.bottles,1)
  assert.equal(race.boost,5)
  for(let i=0;i<160;i++)raceStep(race,1/30,25,0,80)
  assert.equal(race.boost,0)
})
const terrain=new Function(source+'\nreturn {courses,newRace,elevation,gradient,hillOffset,gapDots,raceStep,jerseys,hillProgress,roadHeight}')()
test('Gradient matches the road and stays within three effort levels',()=>{
  for(const [idx,course] of terrain.courses.entries()){
    terrain.newRace(100,15,idx)
    const period=course[2]||400
    const offsets=new Set()
    for(let d=0;d<period;d++){
      const grade=terrain.gradient(d)
      assert.ok(Math.abs((terrain.elevation(d+.01)-terrain.elevation(d-.01))*5000-grade)<.001)
      const delta=terrain.hillOffset(grade)
      assert.ok(Math.abs(delta)<=3)
      offsets.add(delta)
    }
    assert.equal(offsets.size,idx<8?1:idx===8?3:5)
  }
})
test('Fields of 5 through 50 riders stay on the gap scale at extreme distances',()=>{
  assert.equal(terrain.jerseys.length,50)
  for(let n=5;n<=50;n++){
    const r=terrain.newRace(100,15,8,n)
    for(const delta of [-10000,0,10000]){
      r.rivals.forEach(a=>a.d=delta)
      const {points}=terrain.gapDots(r,112)
      assert.equal(points.length,n)
      assert.equal(new Set(points.map(p=>[p.x,p.y].join(','))).size,n)
      for(const {x,y} of points)assert.ok(Math.abs(y)<=50&&Math.abs(x)<=14)
    }
  }
})
test('50-rider simulation stays finite and ranks the player',()=>{
  const r=terrain.newRace(120,15,9,50)
  for(let i=0;i<1800;i++)terrain.raceStep(r,1/30,24,Math.sin(i/90),85)
  assert.ok(r.rivals.every(a=>Number.isFinite(a.d)&&Number.isFinite(a.x)))
  assert.equal(r.place,1+r.rivals.filter(a=>a.d>r.d).length)
})

test('Start behind every rival in every supported field',()=>{
  for(let n=5;n<=50;n++){
    const r=terrain.newRace(100,15,9,n)
    assert.equal(r.place,n)
    assert.ok(r.rivals.every(a=>a.d>r.d))
    assert.ok(terrain.gapDots(r,160).points.slice(1).every(p=>p.y<0))
  }
})
test('Each hill starts climbing, reaches its crest and returns to a valley',()=>{
  for(const [level,crest] of [[8,205],[9,320],[10,152.5]]){
    const r=terrain.newRace(100,15,level)
    assert.equal(terrain.hillProgress(r).remaining,Math.ceil(crest))
    assert.ok(terrain.hillProgress(r).climbing)
    r.d=crest
    assert.ok(!terrain.hillProgress(r).climbing)
    assert.ok(terrain.roadHeight(r.d)>terrain.elevation(r.d))
    r.d=crest*2
    assert.ok(terrain.hillProgress(r).climbing)
    assert.equal(terrain.roadHeight(r.d),0)
  }
})
