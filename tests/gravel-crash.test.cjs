const test=require('node:test')
const assert=require('node:assert/strict')
const load=(file,name)=>Function(require('node:fs').readFileSync('dist/gravel-'+file+'.js','utf8')+';return '+name)()
const crash=load('crash','GravelCrash'),bike=load('physics','GravelPhysics')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.s-b.s)
const speed=p=>Math.hypot(p.vx,p.vy,p.vs)
function impact(kind,velocity=9,slope=0){
  const tree=kind==='pine'
  const obstacles=tree||kind==='rock'?[{kind,x:0,s:1.12,radius:.35,height:tree?8:.55}]:[]
  const world={height:(x,s)=>x*slope,surface:()=>({grip:.66}),obstacles:()=>obstacles}
  const r=bike.create(world)
  r.speed=velocity
  const c=crash.create(r,world,{kind,nx:0,ns:-1,speed:velocity})
  return {c,world,p:c.points}
}
function advance({c,world,p},ticks){
  for(let i=0;i<ticks;i++){
    crash.step(c,1/120,world)
    for(const a of Object.values(p)){
      assert.ok(Number.isFinite(speed(a)))
      assert.ok(a.y>=world.height(a.x,a.s)-.001)
    }
    assert.ok(Math.abs(distance(p.front,p.rear)-1.16)<.04)
    for(const side of ['L','R']){
      assert.ok(Math.abs(distance(p['hip'+side],p['knee'+side])-.45)<.04)
      assert.ok(Math.abs(distance(p['elbow'+side],p['hand'+side])-.316)<.04)
    }
  }
}
test('An impact releases the rider over the bars while the frame rotates separately',()=>{
  const trial=impact('rock'),{p}=trial
  const start=p.pelvis.s
  advance(trial,1)
  assert.ok(speed(p.front)<5,'No launch from initial hull overlap')
  advance(trial,59)
  assert.ok(p.pelvis.s>start+2&&p.head.y<p.pelvis.y)
  assert.ok(p.rear.y>p.front.y+.45&&p.front.s<.48)
  assert.ok(distance(p.handL,p.gripL)>2)
  advance(trial,250)
  assert.ok(p.head.y<.35&&p.pelvis.y<.3)
  assert.ok(Object.values(p).every(q=>speed(q)<.15))
})
test('Tree contacts block the torso and preserve limb lengths under impact',()=>{
  const trial=impact('pine'),{p}=trial
  for(let i=0;i<300;i++){
    advance(trial,1)
    for(const a of [p.head,p.neck,p.chest,p.pelvis]){
      assert.ok(Math.hypot(a.x,a.s-1.12)>=.35+a.radius-.001)
    }
  }
  assert.ok(p.head.y<.35&&p.pelvis.s<1.12)
})
test('Faster entries carry farther and steep ground pulls a falling rider downhill',()=>{
  const slow=impact('slide',4),fast=impact('slide',9),bank=impact('slope',4,.88)
  for(const trial of [slow,fast,bank])advance(trial,240)
  assert.ok(fast.p.pelvis.s>slow.p.pelvis.s+2)
  assert.ok(bank.p.pelvis.x<slow.p.pelvis.x-1)
})
