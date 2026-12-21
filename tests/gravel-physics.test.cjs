const test=require('node:test')
const assert=require('node:assert/strict')
const read=file=>require('node:fs').readFileSync('dist/'+file+'.js','utf8')
const physics=Function(read('gravel-crash')+'\n'+read('gravel-physics')+';return GravelPhysics')()
const gravel=Function(read('gravel-world')+';return createGravelWorld')()
function course(grade=0,grip=.84){
  return {height:(x,s)=>grade*s,surface:()=>({name:'Test',grip,drag:.02,rough:.25}),obstacles:()=>[]}
}
function advance(r,world,seconds,input){
  for(let i=0;i<120*seconds;i++)physics.step(r,1/120,input,world)
  return r
}
test('Power, grade and braking affect travel, crank motion follows cadence',()=>{
  const move=(grade,watts)=>{
    const w=course(grade)
    return advance(physics.create(w),w,12,{watts,cadence:80})
  }
  const up=move(.14,60),level=move(0,60),down=move(-.06,60)
  assert.ok(up.d>3&&up.d<level.d&&level.d<down.d)
  assert.ok(move(0,180).d>level.d)
  assert.ok(Math.abs(up.ascent-up.s*.14)<.36)
  assert.ok(Math.abs(up.phase-level.phase)<.001)
  advance(down,course(-.06),4,{watts:100,brake:true})
  assert.equal(down.speed,0)
})
test('Steering leans into the corner, then neutral stabilizes and preserves heading',()=>{
  const w=course(),r=advance(physics.create(w),w,6,{manual:25})
  advance(r,w,1.2,{manual:25,lean:.7})
  assert.ok(r.roll>.1&&r.yaw>.2&&r.x>0)
  advance(r,w,2,{manual:25})
  const heading=r.yaw
  advance(r,w,4,{manual:25})
  assert.ok(Math.abs(r.yaw-heading)<.005&&Math.abs(r.roll)<.01)
})
test('Low grip limits cornering, rocks deflect the bicycle and suspension absorbs landings',()=>{
  const w=course(0,.42),r=physics.create(w)
  r.speed=12
  advance(r,w,.7,{manual:45,lean:1})
  assert.ok(r.slip>.3&&r.yawRate*r.speed<4.2)
  const flat=course(),bike=physics.create(flat)
  flat.obstacles=()=>[{x:.35,s:9,radius:.65}]
  bike.speed=7
  advance(bike,flat,6,{manual:25})
  assert.ok(bike.x<0&&bike.d>12)
  const jump=course(),rider=physics.create(jump)
  jump.height=(x,s)=>s>4?-1:0
  rider.speed=6
  advance(rider,jump,.9,{manual:22})
  assert.ok(rider.airborne)
  advance(rider,jump,2,{manual:22})
  assert.ok(!rider.airborne&&Math.abs(rider.y+1)<.01)
})
test('Neutral assist holds a winding singletrack in both directions and releases off trail',()=>{
  const w=course()
  w.trail=(x,s)=>({x:4*(1-Math.cos(s*.1)),dx:.4*Math.sin(s*.1),width:1.75})
  for(const sign of [-1,1]){
    const r=physics.create(w)
    r.yaw=sign===1?0:Math.PI
    advance(r,w,45,{manual:30})
    assert.ok(sign*r.s>300&&Math.abs(r.x-w.trail(r.x,r.s).x)<1)
  }
  const free=physics.create(w)
  free.x=20
  advance(free,w,8,{manual:18})
  assert.equal(free.x,20)
})
test('All gravel regions can launch even at 60 W and progress on neutral steering',()=>{
  for(const seed of [0,1,2]){
    const w=gravel(seed),r=physics.create(w)
    advance(r,w,15,{watts:60})
    assert.ok(r.d>2)
    advance(r,w,65,{manual:24})
    assert.ok(r.s>200&&Math.abs(r.roll)<.9&&Number.isFinite(r.pitch))
  }
})
test('Assist feathers virtual brakes and holds high-speed technical descents',()=>{
  const w=gravel(1),r=physics.create(w)
  let feathered=false
  for(let i=0;i<120*380;i++){
    physics.step(r,1/120,{manual:45,assist:true},w)
    const t=w.trail(r.x,r.s)
    if(r.braking>.1)feathered=true
    assert.ok(t.distance<=t.width)
  }
  assert.ok(feathered&&r.s>2000)
})
test('Graded terrain stays continuous across overlapping paths and band boundaries',()=>{
  for(const seed of [0,1,2]){
    const w=gravel(seed)
    let seams=0
    for(let s=-100;s<1000;s+=7.5){
      for(let x=-130;x<130;x+=2){
        if(w.trail(x,s).branch===w.trail(x+2,s).branch)continue
        let a=x,b=x+2
        for(let i=0;i<15;i++){
          const mid=(a+b)/2
          if(w.trail(mid,s).branch===w.trail(a,s).branch)a=mid
          else b=mid
        }
        assert.ok(Math.abs(w.height(a-.001,s)-w.height(b+.001,s))<.015)
        seams++
      }
    }
    assert.ok(seams>100)
    for(let s=-201;s<1000;s+=246)for(let x=-110;x<110;x++){
      assert.ok(Math.abs(w.height(x,s+.001)-w.height(x,s-.001))<.015)
    }
  }
})
test('A steep-bank pivot and obstacle response cooperate through technical slaloms',()=>{
  for(const seed of [0,1,2,421]){
    const w=gravel(seed),r=physics.create(w)
    let stall=0,worst=0,stopped=0,falls=0
    for(let i=0;i<120*145;i++){
      const t=i/120,brake=t%21>19
      const input={manual:28+17*Math.sin(t*.16),lean:.55*Math.sin(t*.8),brake,cadence:84}
      physics.step(r,1/120,input,w)
      // Score wheel stalls and the intentional tumble separately, and
      // enforce an upper bound on the entire stop through remount.
      stall=t>1&&!brake&&!r.crash&&r.speed<.18?stall+1:0
      stopped=t>1&&!brake&&r.speed<.18?stopped+1:0
      if(r.crash){
        assert.ok(r.crash.time<=2.61)
        if(!r.crash.time)falls++
      }
      assert.ok(stopped<120*5,'Stuck through remount on seed '+seed)
      worst=Math.max(worst,stall)
    }
    assert.ok(worst<120*3, 'Recovery stalled for '+worst/120+' seconds on seed '+seed)
    assert.ok(falls>0&&r.crashes===falls)
    assert.ok(r.d>250,'Insufficient progress on seed '+seed)
  }
})
test('A fast impact releases the rider, then remounts on the trail without free distance',()=>{
  for(const kind of ['pine','rock','spire']){
    const w=course()
    w.obstacles=()=>[{kind,x:0,s:4,radius:.4,height:kind==='rock'?.82:8}]
    w.trail=(x,s)=>({x:-2,dx:.1,width:1.2})
    for(const speed of [2.4,8]){
      const r=physics.create(w)
      r.speed=speed
      const input={manual:speed*3.6,assist:false}
      for(let i=0;i<240&&!r.crash;i++)physics.step(r,1/120,input,w)
      if(speed<3){
        assert.equal(r.crashes,0)
        continue
      }
      assert.equal(r.crash.kind,kind)
      const {d,seconds,ascent}=r
      advance(r,w,1,input)
      assert.ok(r.crash&&r.speed===0&&r.d===d&&r.ascent===ascent)
      for(let i=0;i<220&&r.crash;i++)physics.step(r,1/120,input,w)
      assert.ok(!r.crash&&Math.abs(r.seconds-seconds-2.6)<.01)
      assert.equal(r.d,d)
      assert.equal(r.x,-2)
      advance(r,w,4,{manual:22})
      assert.ok(r.d>d+10&&r.crashes===1)
    }
  }
})
test('Steep ground, a long drop and a sustained skid can overwhelm balance',()=>{
  const wall=course(),drop=course(),loose=course(0,.39)
  wall.height=x=>.91*x
  drop.height=(x,s)=>s>3?-4:0
  for(const [w,kind] of [[wall,'slope'],[drop,'landing'],[loose,'slide']]){
    const r=physics.create(w)
    r.speed=kind==='slide'?12:6
    advance(r,w,1.8,{manual:38,lean:kind==='slide'?1:0,assist:false})
    assert.equal(r.crash?.kind,kind)
    assert.ok(r.crash.points.chest.y>=w.height(r.crash.points.chest.x,r.crash.points.chest.s))
  }
})
