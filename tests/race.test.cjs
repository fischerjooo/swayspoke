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
