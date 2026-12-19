'use strict'
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const speedFor=w=>5.1*Math.cbrt(Math.max(0,w))
const districts=['Mill meadows','Fir valley','Granite pass','Lantern tunnel','Old town','Festival square','Sapphire coast','Castle heights']
const courses=[
 ['Windmill country',[0,1,4,5,6,2,3,7]],
 ['Wildwood trail',[1,3,2,6,0,7,5,4]],
 ['Summit run',[2,7,3,1,0,4,6,5]],
 ['Canyon lights',[3,2,6,4,1,7,0,5]],
 ['Village tour',[4,0,1,5,7,2,3,6]],
 ['Carnival road',[5,4,6,0,3,2,7,1]],
 ['Coastal escape',[6,5,0,1,4,3,7,2]],
 ['Royal highlands',[7,2,1,0,5,6,3,4]],
 ['Rolling hills',[0,4,1,2,7,5,3,6],410,.047],
 ['Alpine climbs',[2,1,7,3,4,6,5,0],640,.073],
 ['Castle hills',[7,4,2,0,3,5,6,1],305,.065]
]
function noise(i){
 const n=Math.sin(i*37.213+45.71)*43671.731
 return n-Math.floor(n)
}
function sector(i,level){
 const base=i*570,seed=i+level*997
 const split=base+143+Math.floor(noise(seed)*105),len=145+Math.floor(60*noise(seed+123))
 const end=split+len
 return {base,split,end,span:3.7+noise(seed+8)*2.1,
 gates:[base+72+noise(seed+23)*30,end+48],
 bottles:[[base+36,noise(seed+21)>.5?1.7:-1.7],[split+53,1.35],[end-43,2.1],[end+24,-1.3],[base+537,noise(seed+16)>.5?2:-2]].map(([d,x])=>({d,x}))}
}
let routeLevel=0
const sections=new Map()
function section(d){
 const i=Math.max(0,Math.floor(d/570))
 if(!sections.has(i))sections.set(i,sector(i,routeLevel))
 return sections.get(i)
}
function gapAt(d){
 const s=section(d)
 const f=clamp(Math.min(d-s.split,s.end-d)/50,0,1)
 return s.span*f*f*(3-2*f)
}
function nextDistrict(r){
 const idx=r.areas.length-1,order=courses[r.level][1]
 const previous=r.areas.at(-1),start=previous?.end||0
 let type=idx<8?order[idx]:order[Math.floor(noise(r.seed+idx*8)*8)]
 while(r.areas.slice(-3).some(s=>s.type===type))type=(type+1)%8
 const length=120+Math.floor(noise(r.seed+idx*19)*56)
 return {type,start,end:start+length,seed:r.seed+idx*127}
}
function areaOf(r){
 while(r.seconds>=r.areas.at(-1).end)r.areas.push(nextDistrict(r))
 return r.areas.at(-1)
}
function offset(d,x){return x+Math.sign(x)*gapAt(d)}
function gateColor(rate){return rate>=.9999?'#40ee8d':rate>=.85?'#ff9b37':'#ff5157'}
function newRace(watts,minutes=15,level=0,total=10){
 total=Number.isInteger(total)?clamp(total,5,50):10
 routeLevel=level;sections.clear()
 const target=speedFor(watts)
 const paces=[1.049,.975,1.021,.963,.944,.986,.928,.957,.939]
 const rivals=Array.from({length:total-1},(_,i)=>({
  pace:paces[i]??.84+.13*noise(i*23),
  id:i,vx:0,d:2.6+Math.floor(i/3)*2.65,x:(i%3-1)*1.75,v:0,turn:0,phase:i,finish:null
 }))
 return {duration:minutes*60,level,seed:level*151+Math.floor(Math.random()*50000),areas:[{end:0,type:-1}],watts,target,rivals,seconds:0,d:0,x:0,speed:0,turn:0,phase:0,place:total,gate:0,greens:0,boost:0,bottles:0,finish:false,banner:'',until:0,taken:new Set(),burst:0,burstId:0}
}
function moveAcross(x,next,before,d){
 if(gapAt(d)>0){
 const side=Math.sign(gapAt(before)>0?x:next)||-1
 return side*clamp(next*side,Math.min(.48,gapAt(d)*.8),2.6)
 }
 return clamp(next,-2.6,2.6)
}
function raceStep(r,dt,drive,lean,cadence){
 if(r.finish)return
 dt=Math.min(dt,r.duration-r.seconds)
 const prev=r.d
 r.seconds+=dt
 r.boost=Math.max(0,r.boost-dt)
 const multiplier=(r.boost>0?1.12:1)*(gapAt(prev)>0&&r.x<0?1.026:1)
 r.speed+=(drive*multiplier-r.speed)*(1-Math.exp(-dt*1.35))
 if(r.speed<.15&&!drive)r.speed=0
 const travel=r.speed*dt/3.6
 r.d=prev+travel
 const turn=lean*(.58+.42*Math.abs(lean))
 const lateral=moveAcross(r.x,r.x+turn*3.45*Math.tanh(r.speed/15)*dt,prev,r.d)
 r.turn=Math.abs(lateral-r.x)<.00001?0:turn
 r.x=lateral
 r.phase+=dt*(Number.isFinite(cadence)?cadence*Math.PI/30:r.speed*.32)
 const announce=(msg,color)=>{r.banner=msg;r.tint=color;r.until=r.seconds+1.6}
 const stretch=section(prev)
 for(const bottle of stretch.bottles){
 if(prev<bottle.d&&bottle.d<=r.d&&Math.abs(offset(bottle.d,bottle.x)-offset(bottle.d,r.x))<.78){
 r.taken.add(bottle.d);r.bottles++;r.boost=5
 announce('Bottle boost · +12%','#79eaff')
 }
 }
 const gate=stretch.gates.find(g=>g>prev)
 if(prev<gate&&r.d>=gate){
 const ratio=r.speed/r.target
 r.gate++
 if(ratio>=.9999){
 r.greens++;r.burstId++;r.burst=Math.round(32+clamp(ratio-1,0,.42)*480)
 }
 announce((ratio>=.9999?'On pace':'Below pace')+' · '+r.speed.toFixed(1)+' km/h',gateColor(ratio))
 }
 // Riders choose passing lines before drawing alongside. The player retains steering.
 const pack=[r,...r.rivals]
 for(const a of r.rivals){
 if(a.finish!=null)continue
 const id=a.id,old=a.d
 const rubber=clamp((r.d-a.d)*.0011,-.019,.019)
 const surge=.024*Math.sin(r.seconds*.26+id*3)+.014*Math.sin(r.seconds*.117+id)
 const cruise=r.target*(a.pace+rubber+surge)
 let aim=(id%3-1)*1.7+.47*Math.sin(old*.034+id*2)
 const fork=section(old)
 if(old>fork.split-35&&old<fork.end)aim=((id+fork.base/570)%2?1:-1)*(1+id%3*.55)
 let push=0,brake=0
 for(const b of pack){
 if(a===b||b.finish===true||typeof b.finish==='number')continue
 const dz=b.d-old
 if(dz< -2||dz>6)continue
 const dx=offset(old,a.x)-offset(b.d,b.x)
 if(Math.abs(dx)>1.3)continue
 let side=Math.sign(dx)||(id%2?1:-1)
 if(Math.abs(a.x) >2.05&&side*a.x>0)side=-side
 if(gapAt(old)>0&&Math.abs(a.x)<1.07)side=Math.sign(a.x)
 const clearance=1.3-Math.abs(dx)
 push+=side*clearance*clamp((6-dz)*.74,0,4)
 if(dz>0&&dz<3.6&&Math.abs(dx)<.73)brake=Math.max(brake,(3.6-dz)*(.73-Math.abs(dx))*2.3)
 }
 const desired=clamp((aim-a.x)*.64+push,-1.35,1.35)
 a.vx+=clamp((desired-a.vx)*(1-Math.exp(-dt*5)),-dt*2.7,dt*2.7)
 const vx=a.vx
 a.v+=(Math.max(0,cruise-brake)-a.v)*(1-Math.exp(-dt*1.15))
 a.d+=a.v*dt/3.6
 const oldX=a.x
 a.x=moveAcross(a.x,a.x+vx*dt,old,a.d)
 a.turn+=(clamp((a.x-oldX)/Math.max(.0001,dt)*.3,-.48,.48)-a.turn)*(1-Math.exp(-dt*6))
 a.phase+=a.v*dt*.32
 }
 r.finish=r.seconds>=r.duration-1e-7
 if(r.finish)r.seconds=r.duration
 r.place=1+r.rivals.filter(a=>a.d>r.d).length
}

// Height and gradient use the same distance profile, in metres and percent.
function elevation(d){
 const [, ,period,max]=courses[routeLevel]
 if(!period)return 0
 const k=2*Math.PI/period
 return max*(1-Math.cos(k*d))/k
}
function gradient(d){
 const [, ,period,max]=courses[routeLevel]
 return period?100*max*Math.sin(2*Math.PI*d/period):0
}
// Exaggerate vertical relief only in the renderer. Never scale the trainer input.
const relief=1.85
function roadHeight(d){return relief*elevation(d)}
function roadPitch(d){return Math.atan(relief*gradient(d)/100)}
function hillOffset(grade){
 return Math.sign(grade)*(Math.abs(grade)>=5.5?3:Math.abs(grade)>=2?2:0)
}
const jerseys=['#ff4a25','#3764f0','#ffc921','#b047d9','#00cfb7','#d62d65','#87ce35','#3bb5fa','#ffefcf','#293d53']
for(let i=10;i<50;i++)jerseys.push('hsl('+Math.round(i*137.508%360)+',78%,'+(i%2?66:43)+'%)')
function gapDots(r,height){
 const limit=Math.max(1,height/2-7)
 const points=[{x:0,y:0}]
 const cols=r.rivals.length<15?3:5
 const pitch=Math.min(cols===3?12:7,limit/Math.ceil(r.rivals.length/cols))
 // Reserve room for riders beyond the current group, even at the ends of the scale.
 for(const side of [-1,1]){
 const line=r.rivals.filter(a=>(a.d>=r.d?-1:1)===side)
 line.sort((a,b)=>Math.abs(a.d-r.d)-Math.abs(b.d-r.d)||a.id-b.id)
 const last=Array(cols).fill(0)
 line.forEach((a,i)=>{
 const column=i%cols
 const target=limit*Math.asinh(Math.abs(a.d-r.d)/3)/Math.asinh(1500/3)
 const room=Math.floor((line.length-i-1)/cols)*pitch
 last[column]=clamp(target,last[column]+pitch,limit-room)
 const slot=column===0?0:Math.ceil(column/2)*(column%2?1:-1)
 points[a.id+1]={x:slot*(cols===3?12:7),y:side*last[column]}
 })
 }
 return {points,size:clamp(pitch-.6,3,10)}
}

function hillProgress(r){
 const period=courses[r.level][2]
 if(!period)return null
 const fraction=(r.d%period)/period
 const climbing=fraction<.5
 return {fraction,climbing,remaining:Math.ceil(((climbing ? .5 : 1)-fraction)*period-1e-8)}
}
