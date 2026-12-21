'use strict'
// Position-based dynamics in world metres (+s toward -Z). The rider and
// bicycle are two separate assemblies, released at the instant of impact.
const GravelCrash=(()=>{
 const {sqrt,sin,cos,min,max,abs}=Math
 const clamp=(v,a,b)=>max(a,min(v,b))
 function create(r,world,hit){
   const points={},bones=[],hinges=[],body=[],bike=[]
   const yaw=r.yaw,fx=sin(yaw),fs=cos(yaw),pitch=r.pitch,roll=r.roll
   const speed=r.speed,impact=min(12,hit.speed??speed)
   const side=(hit.nx||0)*fs-(hit.ns||0)*fx
   const fall=Math.sign(side||roll||r.steer||sin(r.phase)||1)
   const frontal=hit.kind==='rock'||hit.kind==='pine'||hit.kind==='spire'
   const flip=frontal?min(5,impact*.59):hit.kind==='landing'?2.7:1.2
   const lift=frontal?min(2.5,impact*.32):.55
   const vy=clamp((r.front.v+r.rear.v)*.5,-2,2)
   function point(name,x,y,s,radius,kg,isBike=false){
     const u=y*cos(roll)-x*sin(roll),l=x*cos(roll)+y*sin(roll)
     const f=s*cos(pitch)-u*sin(pitch),v=u*cos(pitch)+s*sin(pitch)
     const p={x:r.x+fs*l+fx*f,y:r.y+v,s:r.s-fx*l+fs*f,radius,w:1/kg}
     // The fork takes the brunt of the impulse. The torso keeps moving
     // while the rider's legs pitch up and the bike tips the other way.
     const omega=isBike?flip*.86:flip
     const along=speed*cos(pitch)+omega*(y-(isBike ? .65 : 1.18))
     const across=fall*(isBike?-.78:.52)*(y+.2)+s*(r.yawRate||0)+y*(r.rollRate||0)
     const impulse=frontal?impact*(isBike ? .89 : .12):0
     p.vx=fx*along+fs*across+impulse*(hit.nx||0)
     p.vs=fs*along-fx*across+impulse*(hit.ns||0)
     p.vy=vy+lift*(isBike ? .5 : 1)-omega*s+fall*x*.85
     points[name]=p
     if(isBike)bike.push(p)
     else body.push(p)
     return p
   }
   function link(a,b,lo,hi=lo){
     if(lo==null)lo=hi=Math.hypot(a.x-b.x,a.y-b.y,a.s-b.s)
     bones.push({a,b,lo,hi})
   }
   const head=point('head',0,1.595,.296,.155,5)
   const neck=point('neck',0,1.44,.18,.104,3)
   const chest=point('chest',0,1.255,.02,.165,14)
   const pelvis=point('pelvis',0,1.017,-.187,.153,9)
   link(head,neck);link(head,chest,.355,.49);link(head,pelvis,.61,.8)
   link(chest,neck);link(chest,pelvis);link(pelvis,neck,.49,.56)
   // Build joint triangles from the crank and grip positions. The outer
   // link limits flexion and extension without prescribing the bend angle.
   function joint(name,a,b,l,m,pole,radius,mass,flex){
     const dx=b.x-a.x,dy=b.y-a.y,ds=b.s-a.s,d=Math.hypot(dx,dy,ds)
     const x=fs*pole[0]+fx*pole[2],y=pole[1],s=-fx*pole[0]+fs*pole[2]
     const q=(dx*x+dy*y+ds*s)/(d*d),u=x-q*dx,v=y-q*dy,w=s-q*ds
     const t=(l*l-m*m+d*d)/(2*d*d),z=sqrt(max(0,l*l-t*t*d*d))/Math.hypot(u,v,w)
     const c=point(name,0,.9,0,radius,mass)
     c.x=a.x+dx*t+u*z;c.y=a.y+dy*t+v*z;c.s=a.s+ds*t+w*z
     c.vx=(a.vx+b.vx)*.5;c.vy=(a.vy+b.vy)*.5;c.vs=(a.vs+b.vs)*.5
     link(a,c,l);link(c,b,m);link(a,b,flex,l+m-.003)
     return c
   }
   point('front',0,.365,.58,.365,3,true)
   point('rear',0,.365,-.58,.365,3,true)
   const seat=point('seat',0,.92,-.19,.084,2,true)
   for(const sign of [-1,1]){
     const k=sign<0?'L':'R',phi=r.phase+(sign<0?Math.PI:0)
     const hip=point('hip'+k,sign*.104,1.03,-.175,.095,3.8)
     const shoulder=point('shoulder'+k,sign*.185,1.39,.136,.105,3.1)
     const hand=point('hand'+k,sign*.301,1.024,.44,.066,.7)
     const foot=point('foot'+k,sign*.115,.415+.17*cos(phi),-.115+.17*sin(phi),.09,1.6)
     point('grip'+k,sign*.301,1.024,.44,.048,1.5,true)
     for(const a of [hip,shoulder]){
       link(a,chest);link(a,pelvis);link(a,neck)
     }
     link(head,shoulder,.234,.38)
     const elbow=joint('elbow'+k,shoulder,hand,.319,.316,[.86*sign,-.18,-.54],.069,1.5,.20)
     const knee=joint('knee'+k,hip,foot,.45,.44,[sign*.17,0,1],.083,5,.31)
     hinges.push({a:hip,b:foot,c:knee,sign:1},{a:shoulder,b:hand,c:elbow,sign:-1})
     link(knee,chest,.24,.8);link(elbow,chest,.222,.59)
     link(hand,head,.218,.94);link(foot,pelvis,.26,1)
     link(hip,shoulder,.435,.524)
   }
   for(const part of ['hip','shoulder','elbow','hand','knee','foot']){
     const a=points[part+'L'],b=points[part+'R']
     if(part==='hip'||part==='shoulder')link(a,b)
     else link(a,b,a.radius*2,Infinity)
   }
   link(points.shoulderL,points.hipR,.51,.625)
   link(points.shoulderR,points.hipL,.51,.625)
   // Tetrahedral bracing keeps the bicycle rigid through a tumble.
   bike.forEach((a,i)=>bike.slice(i+1).forEach(b=>link(a,b)))
   for(const a of [head,chest,pelvis])for(const b of bike){
     link(a,b,b===seat&&a===pelvis ? .112 : a.radius+b.radius*.65,Infinity)
   }
   const crash={points,bones,hinges,particles:[...body,...bike],kind:hit.kind,time:0}
   // The live bike uses a simpler hull. Separate any overlapping shapes
   // before timing the first step, so initial projection adds no momentum.
   solve(crash,0,world);solve(crash,0,world)
   return crash
 }
 // Keep knees on the forward side of the hip-foot line and elbows
 // behind the arms, allowing twist as the shoulder and hip girdles turn.
 function hinge({a,b,c,sign},p){
   const l=sign>0?p.hipL:p.shoulderL,r=sign>0?p.hipR:p.shoulderR
   const x=r.x-l.x,y=r.y-l.y,s=r.s-l.s
   const dx=b.x-a.x,dy=b.y-a.y,ds=b.s-a.s
   const u=dy*s-ds*y,v=ds*x-dx*s,w=dx*y-dy*x
   const n=sqrt(u*u+v*v+w*w)
   if(n<.006)return
   const bend=sign*((c.x-a.x)*u+(c.y-a.y)*v+(c.s-a.s)*w)/n
   const shift=(sign>0?-.018:-.072)-bend
   if(shift<=0)return
   const k=sign*min(.016,shift*.6)/(n*(c.w+(a.w+b.w)*.25))
   for(const q of [a,b,c]){
     const t=k*q.w*(q===c?1:-.5)
     q.x+=t*u;q.y+=t*v;q.s+=t*w
   }
 }
 function project({a,b,lo,hi}){
   const x=a.x-b.x,y=a.y-b.y,s=a.s-b.s,d=x*x+y*y+s*s
   if((d>=lo*lo&&d<=hi*hi)||d<1e-14)return
   const correction=((d<lo*lo?lo:hi)/sqrt(d)-1)/(a.w+b.w)
   const ka=a.w*correction,kb=b.w*correction
   a.x+=ka*x;a.y+=ka*y;a.s+=ka*s
   b.x-=kb*x;b.y-=kb*y;b.s-=kb*s
 }
 // Resolve a unilateral contact against a local tangent plane. Consume
 // tangential displacement up to the Coulomb friction limit.
 function contact(p,x,y,s,depth,mu){
   if(depth<=0)return
   const dx=p.x-p.ox,dy=p.y-p.oy,ds=p.s-p.os
   const vn=x*dx+y*dy+s*ds
   const f=min(1,mu*depth/sqrt(max(1e-12,dx*dx+dy*dy+ds*ds-vn*vn)))
   p.x+=x*depth-(dx-x*vn)*f
   p.y+=y*depth-(dy-y*vn)*f
   p.s+=s*depth-(ds-s*vn)*f
 }
 function solve(crash,h,world){
   const {particles,bones,points}=crash
   const {pelvis,gripL,gripR,front,rear}=points
   const mu=(world.surface?.(pelvis.x,pelvis.s)?.grip??.66)*1.13
   const nearby=[]
   for(const o of world.obstacles(pelvis.x,pelvis.s)){
     if(abs(pelvis.x-o.x)>o.radius+4&&abs(front.x-o.x)>o.radius+4)continue
     if(abs(pelvis.s-o.s)>o.radius+4&&abs(front.s-o.s)>o.radius+4)continue
     nearby.push({x:o.x,s:o.s,r:o.radius,top:world.height(o.x,o.s)+(o.height??Infinity)})
   }
   for(const p of particles){
     p.ox=p.x;p.oy=p.y;p.os=p.s
     p.x+=p.vx*h;p.y+=p.vy*h-9.81*h*h;p.s+=p.vs*h
     const y=world.height(p.x,p.s)
     p.near=y>p.y-p.radius-.2
     if(!p.near)continue
     const nx=(world.height(p.x-.05,p.s)-world.height(p.x+.05,p.s))*10
     const ns=(world.height(p.x,p.s-.05)-world.height(p.x,p.s+.05))*10
     const d=1/sqrt(1+nx*nx+ns*ns)
     p.nx=nx*d;p.ny=d;p.ns=ns*d
     // A wheel lies nearly flat when the axle points along the normal.
     let radius=p.radius
     if(p===front||p===rear){
       const dot=((gripR.x-gripL.x)*p.nx+(gripR.y-gripL.y)*d+(gripR.s-gripL.s)*p.ns)/.602
       radius=.047+.318*sqrt(max(0,1-dot*dot))
     }
     p.plane=p.nx*p.x+d*y+p.ns*p.s+radius
   }
   for(let j=0;j<(h?8:16);j++){
     for(const joint of crash.hinges)hinge(joint,points)
     for(const bone of bones)project(bone)
     for(const p of particles){
       for(const o of nearby){
         const x=p.x-o.x,s=p.s-o.s,r=p.radius+o.r,d2=x*x+s*s
         const top=o.top+p.radius-p.y
         if(top<=0||d2>=r*r)continue
         const d=sqrt(d2)
         if(top<r-d)contact(p,0,1,0,top,mu)
         else if(d>1e-6)contact(p,x/d,0,s/d,r-d,.37)
         else contact(p,1,0,0,r,.37)
       }
       if(p.near)contact(p,p.nx,p.ny,p.ns,p.plane-p.nx*p.x-p.ny*p.y-p.ns*p.s,mu)
     }
   }
   if(!h)return
   const drag=Math.exp(-.32*h)/h
   for(const p of particles){
     const x=p.x-p.ox,y=p.y-p.oy,s=p.s-p.os
     const scale=min(drag,24/sqrt(x*x+y*y+s*s+1e-12))
     p.vx=x*scale;p.vy=y*scale;p.vs=s*scale
   }
 }
 function step(crash,h,world){
   if(h>0)solve(crash,h,world)
 }
 return {create,step}
})()
