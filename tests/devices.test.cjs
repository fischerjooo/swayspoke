const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=fs.readFileSync('dist/app.js','utf8')
function fn(name){
  const pos=src.indexOf('function '+name+'(')
  assert(pos>=0,name)
  return src.slice(pos,src.indexOf('\n}',pos)+2)
}
const {parse,effortFrame}=new Function([fn('parse'),fn('effortFrame'),src.match(/function inRange.*/)[0],'return {parse,effortFrame}'].join('\n'))()
function packet(...a){return new DataView(Uint8Array.from(a).buffer)}
test('FTMS speed, cadence, distance, effort, power, calories, pulse and time',()=>{
  const parsed=parse(packet(116,11,40,10,180,0,16,39,0,100,0,190,0,45,0,0,0,0,133,78,0))
  assert.deepEqual(parsed,{speed:26,cadence:90,distance:10,level:100,power:190,calories:45,heart:133,time:78})
})
test('FTMS partial data, signed values, unavailable fields and truncation',()=>{
  assert.deepEqual(parse(packet(65,0,255,255)),{power:-1})
  assert.deepEqual(parse(packet(1,2,255)),{heart:null})
  assert.throws(()=>parse(packet(64,0)))
})
test('SX600 command bounds, frame checksums and known level',()=>{
  for(let n=1;n<=32;n++){
    const frame=effortFrame(n)
    assert.equal(frame[5],frame[1]^frame[2]^frame[3]^frame[4])
  }
  assert.deepEqual(effortFrame(11),[2,68,5,11,0,74,3])
  for(const n of [0,33,1.5,NaN])assert.throws(()=>effortFrame(n))
})
