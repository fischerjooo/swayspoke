'use strict'
// Distances in metres, forces in newtons, angles in radians. +s is forward, +x right.
// Integrate at 120 Hz, independent of rendering and Bluetooth notification rates.
const GravelPhysics = (()=>{
 const {sin,cos,atan,atan2,tan,sqrt,hypot,abs,min,max,exp,PI}=Math
 const clamp=(n,a,b)=>min(b,max(a,n))
 const smooth=(x,y,k,h)=>x+(y-x)*(1-exp(-h*k))
 const g=9.81, mass=86, wheelbase=1.16, half=wheelbase/2, radius=.365
 const air=.5*1.225*.46, efficiency=.954
 const axle=y=>({y,ground:y,v:0,contact:true,travel:0})
 function create(world,x=0,s=0,yaw=0){
   const dx=half*sin(yaw),ds=half*cos(yaw)
   const f=world.height(x+dx,s+ds),b=world.height(x-dx,s-ds)
   return {x,s,y:(f+b)/2,yaw,pitch:atan((f-b)/wheelbase),roll:0,steer:0,
     speed:0,phase:0,d:0,seconds:0,ascent:0,grade:100*(f-b)/wheelbase,
     slip:0,compression:0,impact:0,airborne:false,cadence:0,frontContact:true,
     rearContact:true,frontTravel:0,rearTravel:0,accel:0,braking:0,yawRate:0,
     rollRate:0,wheelAngle:0,surface:world.surface(x,s),front:axle(f),rear:axle(b),
     crash:null,crashes:0,grace:0,airTime:0,instability:0,skid:0,
     stall:0,lastRub:-1,pivot:0,bank:0,axis:0,drift:0,climbAnchor:(f+b)/2}
 }
 // Two sprung masses with independent damper velocities. A tyre cannot pull the
 // bike down over a crest. Rebound ends when the suspension reaches full extension.
 function suspend(w,ground,load,h){
   const sag=.029,travel=ground-w.y,relative=(ground-w.ground)/h-w.v
   const impact=travel>=-sag&&relative>0?relative:0
   const spring=g*(1+travel/sag)
   const support=travel< -sag?0:clamp(spring+relative*18,0,9*g)
   w.v+=(support-load)*h
   w.y+=w.v*h
   if(ground-w.y>.086){
     w.y=ground-.086
     w.v=max(w.v,0)
   }
   w.contact=support>0||w.travel>-.018
   w.ground=ground
   w.travel=clamp(ground-w.y,-sag,.086)
   return impact
 }
 function contact(r,world,h){
   const fx=sin(r.yaw),fs=cos(r.yaw)
   const l=half*cos(r.pitch)
   const f=world.height(r.x+l*fx,r.s+l*fs)
   const b=world.height(r.x-l*fx,r.s-l*fs)
   const left=world.height(r.x-.31*fs,r.s+.31*fx)
   const right=world.height(r.x+.31*fs,r.s-.31*fx)
   r.bank=smooth(r.bank,clamp(atan((right-left)/.62),-.7,.7),7,h)
   r.grade=smooth(r.grade,100*(f-b)/(2*l),5,h)
   const shift=clamp(-r.accel*1.15,-g*.67,g*.82)
   const jolt=max(suspend(r.front,f,g+shift,h),suspend(r.rear,b,g-shift,h))
   r.frontContact=r.front.contact;r.rearContact=r.rear.contact
   r.frontTravel=r.front.travel;r.rearTravel=r.rear.travel
   r.compression=max(0,r.frontTravel,r.rearTravel)
   r.impact=max(r.impact,clamp((jolt-.3)/4,0,1))
   r.airborne=!r.frontContact&&!r.rearContact
   r.y=(r.front.y+r.rear.y)*.5
   r.pitch=atan((r.front.y-r.rear.y)/max(.7,2*l))
   // Count elevation changes above the scale of gravel and suspension chatter.
   const elevation=(f+b)*.5
   if(abs(elevation-r.climbAnchor)>.35){
     r.ascent+=max(0,elevation-r.climbAnchor)
     r.climbAnchor=elevation
   }
 }
 // The fall inherits the actual velocity and crank/steering pose. Only the
 // game is interrupted. There is no trainer braking or crash impulse command.
 function fall(r,world,kind,speed,nx,ns){
   const hit={kind,speed,nx,ns}
   const crash=GravelCrash.create(r,world,hit)
   Object.assign(crash,{...hit,time:0,duration:2.6,spin:r.speed/radius})
   r.crash=crash;r.crashes++
   r.speed=r.cadence=r.braking=r.accel=0
 }
 function remount(r,world){
   // Find the closest rideable line, retaining travel direction and totals.
   // No credit for the fall, the lateral reset or the resulting height change.
   const trail=world.trail?.(r.x,r.s)
   let x=trail?.x??r.x,s=r.s
   let yaw=trail?atan(trail.dx)+(cos(r.yaw)<0?PI:0):r.yaw
   if(!trail){
     const dir=signOfTurn(r)
     x+=r.crash.nx*1.1;s+=r.crash.ns*1.1
     yaw+=dir*1.24
   }
   const {d,seconds,ascent,crashes}=r
   Object.assign(r,create(world,x,s,yaw),{d,seconds,ascent,crashes,grace:1.15})
 }
 function signOfTurn(r){
   return Math.sign(r.crash.nx*cos(r.yaw)-r.crash.ns*sin(r.yaw))||Math.sign(r.axis)||1
 }
 function tumble(r,h,world){
   const c=r.crash
   c.time+=h
   // Brief slow motion at impact, then let the bodies settle at full speed.
   const step=h*(.62+.38*clamp((c.time-.18)/.55,0,1))
   GravelCrash.step(c,step,world)
   r.wheelAngle+=c.spin*step
   c.spin*=exp(-step*1.85)
   if(c.time>=c.duration)remount(r,world)
 }
 function avoid(r,world,h){
   for(const o of world.obstacles(r.x,r.s)){
     const clearance=o.radius+.31
     const dx=r.x-o.x,ds=r.s-o.s
     if(abs(dx)>clearance+.5||abs(ds)>clearance+.5)continue
     const dirX=sin(r.yaw),dirS=cos(r.yaw)
     const axleOffset=clamp(-dx*dirX-ds*dirS,-.46,.46)
     const nx=dx+axleOffset*dirX,ns=ds+axleOffset*dirS
     const distance=hypot(nx,ns)
     if(distance>=clearance)continue
     // A hop clears a low obstacle only when the tyres are above its top.
     if(r.airborne&&r.y>world.height(o.x,o.s)+(o.height??Infinity)+.08)continue
     const ax=distance>1e-6?nx/distance:-dirX,as=distance>1e-6?ns/distance:-dirS
     r.x+=ax*(clearance-distance)
     r.s+=as*(clearance-distance)
     const hit=clamp(-dirX*ax-dirS*as,0,1)
     if(hit>0){
       // A grazing deflection sheds only the speed directed into the object.
       // Low stones are easier to roll over than a trunk or a granite wall.
       const strike=r.speed*hit*cos(r.pitch)
       const threshold=o.kind==='pine'?3.85:4.15+1.5*max(0,.8-(o.height??0))
       if(!r.grace&&strike>threshold){
         fall(r,world,o.kind||'rock',strike,ax,as)
         return
       }
       // Remove the normal component of momentum; guide a head-on stop
       // toward the nearer tangent so the rider can pedal around the object.
       // A recovery pivot already chose a way around the obstruction.
       // Opposing that turn can trap a rider between a rock and a bank.
       if(hit>.02)r.lastRub=r.seconds
       const sign=r.pivot||Math.sign(ax*dirS-as*dirX)||Math.sign(r.axis)||1
       r.impact=max(r.impact,min(1,r.speed*hit/4))
       r.speed*=max(.05,sqrt(1-hit*hit))
       r.yaw+=sign*min(Math.asin(hit),h*3.1)
     }
   }
 }
 function step(r,h,input,world){
   if(!(h>0))return r
   r.seconds+=h
   if(r.crash){tumble(r,h,world);return r}
   r.grace=max(0,r.grace-h)
   r.impact*=exp(-7*h)
   const v=r.speed,road=r.surface=world.surface(r.x,r.s)
   const grade=atan(r.grade/100)
   const load=g*cos(grade),weight=load*mass
   const drag=air*v*v
   const rolling=road.drag*weight
   const gravity=mass*g*sin(grade)
   const friction=road.grip*load
   // An assisted rider feathers the virtual brakes before losing lateral grip
   // on loose, fast descents. Steering input takes priority over the assist.
   const assisted=input.assist!==false&&abs(input.lean||0)<.04&&world.trail
   const roughLimit=8.5+5*(road.grip-.46)
   const aid=assisted?clamp((v-roughLimit)*.55,0,.7):0
   r.braking=smooth(r.braking,input.brake?1:aid,15,h)
   // Speed mode is a virtual rider tracking the requested pace. It supplies
   // finite torque on climbs and can coast beyond target on steep descents.
   const manual=input.manual!=null,target=manual?input.manual/3.6:0
   const pedal=manual?target>0?clamp((target-v)*mass*.84+rolling+drag+gravity,0,min(340,620/max(v,.9))):0
     :efficiency*max(0,input.watts||0)/max(.16,v)
   const motive=pedal*(1-r.braking),traction=r.rearContact?friction*mass*clamp(.61+sin(grade)*.85,.46,.94):0
   const drive=min(motive,traction)
   const brakeLimit=(r.frontContact ? .65 : 0)+(r.rearContact ? .35 : 0)
   const brake=r.braking*min(5.8,friction*.92)*brakeLimit
   const net=(drive-drag-(r.airborne?0:rolling+gravity))/mass-brake
   r.speed=clamp(v+h*net,0,26)
   r.accel=smooth(r.accel,(r.speed-v)/h,10,h)
   const travel=(v+r.speed)*.5*h
   let lean=clamp(input.lean||0,-1,1)
   if(assisted){
     const t=world.trail(r.x,r.s)
     const direction=cos(r.yaw)<0?-1:1
     const angle=atan(t.dx)+(direction<0?PI:0)
     const error=atan2(sin(angle-r.yaw),cos(angle-r.yaw))
     const offset=(r.x-t.x)*direction/hypot(1,t.dx)
     if(abs(offset)<=t.width&&abs(error)<.68){
       // Anticipate curvature by the time the steering servo reaches lock.
       // Only correct lateral position near an edge; never teleport or auto-return.
       const preview=direction*(.47*v+.35)/hypot(1,t.dx)
       const future=world.trail(t.x+preview*t.dx,r.s+preview)
       const curve=clamp(atan(future.dx)-atan(t.dx),-.25,.25)
       const edge=Math.sign(offset)*max(0,abs(offset)-.12*t.width)
       const aim=error+curve-atan(edge/(1.3+.39*v))
       lean+=clamp(aim*3.4,-.78,.78)*(1-abs(lean)/.04)
     }
   }
   r.axis=smooth(r.axis,lean,9,h)
   const tyreDemand=drive/mass-brake
   // A locked tyre has less cornering authority. Braking on a side slope
   // produces downslope drift, even with the handlebar held steady.
   const lock=clamp((brake/friction-.54)*2.65,0,1)*clamp((v-1)/3,0,1)
   r.skid=smooth(r.skid,lock,11,h)
   const sideLimit=r.airborne?0:sqrt(max(0,friction*friction-tyreDemand*tyreDemand))*(r.frontContact?1:.6)*(1-.29*r.skid)
   // Bicycle kinematics. At riding speed, balance feedback briefly countersteers
   // into a lean, then steers into the fall to bring the bike back upright.
   const steerCmd=atan(wheelbase*r.axis*.88/hypot(v,1.9))
   const requested=v*v*tan(steerCmd)/wheelbase
   const desiredRoll=atan(clamp(requested,-sideLimit,sideLimit)/g)
   const correction=clamp((r.roll-desiredRoll)*2.1+r.rollRate*.32,-.7,.7)
   r.steer=smooth(r.steer,steerCmd+correction*wheelbase/(v*v+4),15,h)
   const corner=v*v*tan(r.steer)/wheelbase
   const lateral=clamp(corner,-sideLimit,sideLimit)
   const slipAngle=r.airborne?r.drift:clamp((corner-lateral)*.052+r.skid*sin(r.bank)*.27,-.38,.38)
   r.drift=smooth(r.drift,slipAngle,5,h)
   r.slip=smooth(r.slip,clamp(abs(slipAngle)*2+r.skid*.51+max(0,motive-traction)/300,0,1),8,h)
   // At walking speed the rider can dab and pivot out of a steep bank.
   const dab=max(0,1-v/1.05)*r.axis*(r.airborne||!pedal?0:1)
   // If the tyre spins against an unrideably steep face, turn across
   // the slope as a rider would when putting a foot down. Release at speed.
   if(v>.55||!pedal||input.brake||input.assist===false){
     r.stall=0;r.pivot=0
   }else if(!r.airborne&&(v<.09&&net<.04||v<.22&&r.seconds-r.lastRub<.18)){
     r.stall+=h
     if(r.stall>.55&&!r.pivot)r.pivot=Math.sign(-r.bank)||Math.sign(r.axis)||1
   }
   r.yawRate=lateral/max(v,.1)+(r.pivot?r.pivot*1.35:dab)
   r.yaw+=r.yawRate*h
   // Roll about the ground contact line under gravity, lateral acceleration,
   // and the stabilizing torque of the rider shifting weight over the tyres.
   const equilibrium=atan(lateral/g)-r.bank*.14
   const gravityRoll=(g*sin(r.roll)-lateral*cos(r.roll))/.85
   const balance=(equilibrium-r.roll)*110-r.rollRate*16
   r.rollRate+=(gravityRoll+balance)*h
   r.roll=clamp(r.roll+h*r.rollRate,-.9,.9)
   const dx=sin(r.yaw-r.drift),ds=cos(r.yaw-r.drift)
   const x=r.x,s=r.s
   r.x+=dx*travel*cos(grade);r.s+=ds*travel*cos(grade)
   avoid(r,world,h)
   if(r.crash)return r
   const moved=min(travel,hypot(r.x-x,r.s-s)/cos(grade))
   r.d+=moved
   r.wheelAngle+=moved/radius
   const rpm=input.cadence!=null&&!manual?input.cadence:pedal>0?clamp(38+7*v,0,105):0
   r.cadence=smooth(r.cadence,clamp(rpm,0,210),8,h)
   r.phase+=r.cadence*h*PI/30
   const sink=-(r.front.v+r.rear.v)*.5
   contact(r,world,h)
   const landed=!r.airborne&&r.airTime>.18
   r.airTime=r.airborne?r.airTime+h:0
   if(r.grace||r.airborne)return r
   // Compare vertical speed to the slope at touchdown. A matching downhill
   // landing absorbs far less energy than pitching into the opposite bank.
   const closing=sink+r.speed*sin(atan(r.grade/100))
   if(landed&&closing>6.1){
     fall(r,world,'landing',closing,-dx,-ds)
     return r
   }
   // Sustained wheel overload or a steep traverse can defeat balance.
   // Integral dwell time rejects individual bumps, brief skids and wheelies.
   const cross=abs(r.bank)
   const steep=cross>.56||abs(r.grade)>78
   const overdrive=abs(corner)-sideLimit
   const washout=v>6.5&&overdrive>3.1&&abs(r.axis)>.5
   const danger=steep&&(v>.65||pedal>0)?3.9:washout?1.12+.55*r.skid:-3
   r.instability=clamp(r.instability+danger*h,0,1)
   if(r.instability>=1){
     const side=Math.sign(steep?-r.bank:r.roll)||1
     fall(r,world,steep?'slope':'slide',max(.75,v*.57),ds*side,-dx*side)
   }
   return r
 }
 return {create,step}
})()
