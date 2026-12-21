'use strict'
// Suspension and pose in metres, relative to the contact line between the tyres.
// The rig is separate from the render tree. Identical primitives share a draw.
function createGravelRider(T,scene){
 const V=(...xyz)=>new T.Vector3(...xyz),pi=Math.PI,{sin,cos}=Math
 const clamp=(n,l,h)=>Math.max(l,Math.min(n,h))
 const root=new T.Group(),rig=new T.Group(),parts=new Map()
 scene.add(root)
 function node(parent,x=0,y=0,z=0){
   const o=new T.Object3D()
   o.position.set(x,y,z);parent.add(o);return o
 }
 const sphere=new T.SphereGeometry(1,14,10),box=new T.BoxGeometry()
 const cylinder=new T.CylinderGeometry(1,1,1,12),taper=new T.CylinderGeometry(.77,1,1,14)
 function solid(parent,geo,color,x,y,z,w=1,h=1,d=1){
   const o=node(parent,x,y,z)
   o.scale.set(w,h,d)
   if(!parts.has(geo))parts.set(geo,[])
   parts.get(geo).push({o,color})
   return o
 }
 const orb=(p,...args)=>solid(p,sphere,...args),block=(p,...args)=>solid(p,box,...args)
 const up=V(0,1,0),tmp=V()
 function span(o,a,b){
   o.position.lerpVectors(a,b,.5)
   o.scale.y=a.distanceTo(b)
   o.quaternion.setFromUnitVectors(up,tmp.subVectors(b,a).normalize())
 }
 function tube(p,c,r,a,b,shape=cylinder){
   const o=solid(p,shape,c,0,0,0,r,1,r)
   if(a)span(o,V(...a),V(...b))
   return o
 }
 const carbon=0x102032,ink=0x101521,rubber=0x1e222b,silver=0x9cafbd,cream=0xfff8df
 const teal=0x10d5b6,deep=0x037384,gold=0xf5b650,red=0xfa3f18,redDark=0xb72412,skin=0xad6344
 const bike=node(rig)
 const front=node(bike,0,0,-.58),rear=node(bike,0,0,.58),wheels=[]
 const tyre=new T.TorusGeometry(.333,.032,10,52),rim=new T.TorusGeometry(.303,.013,6,48)
 for(const axle of [front,rear]){
   const w=node(axle,0,.365,0)
   wheels.push(w)
   solid(w,tyre,rubber,0,0,0).rotation.y=pi/2
   solid(w,rim,carbon,0,0,0).rotation.y=pi/2
   tube(w,silver,.033,[-.072,0,0],[.072,0,0])
   tube(w,0x697885,.089,[-.053,0,0],[-.046,0,0])
   for(let j=0;j<20;j++){
     const a=j*pi/10
     tube(w,0x566273,.0024,[j%2 ? .04 : -.04,0,0],[0,.298*cos(a),.298*sin(a)])
     if(j%5===0)block(w,teal,0,.304*cos(a),.304*sin(a),.031,.02,.055).rotation.x=a
   }
   for(let j=0;j<48;j++){
     const a=j*pi/24
     block(w,ink,0,.361*cos(a),.361*sin(a),.063,.013,.024).rotation.x=a
   }
 }
 const frame=node(bike)
 const bb=[0,.328,.072],seat=[0,.802,.192],stem=[0,.89,-.368]
 tube(frame,teal,.035,bb,stem)
 tube(frame,teal,.026,seat,stem)
 tube(frame,deep,.029,bb,seat)
 tube(frame,carbon,.018,seat,[0,.926,.225])
 tube(frame,carbon,.036,[0,.79,-.415],[0,.99,-.34])
 tube(frame,gold,.021,[0,.436,.116],[0,.67,-.05])
 tube(frame,carbon,.028,[0,.45,.11],[0,.53,.056])
 orb(frame,ink,0,.92,.19,.107,.033,.15)
 orb(frame,red,0,.902,.318,.053,.019,.013)
 tube(frame,carbon,.09,[.06,.328,.072],[.082,.328,.072])
 tube(rear,silver,.069,[.061,.365,0],[.073,.365,0])
 for(let i=0;i<4;i++)tube(rear,carbon,.064-.009*i,[.074+i*.003,.365,0],[.076+i*.003,.365,0])
 tube(rear,ink,.014,[.094,.365,0],[.094,.252,.07])
 tube(rear,carbon,.038,[.079,.252,.07],[.104,.252,.07])
 for(const y of [.26,.407])tube(frame,ink,.006,[.075,y,.072],[.075,y+.018,.58])
 const bars=node(frame,0,1,-.34)
 tube(bars,ink,.019,[0,-.016,0],[0,.017,-.103])
 tube(bars,carbon,.016,[-.36,.017,-.1],[.36,.017,-.1])
 block(bars,ink,0,.043,-.114,.08,.019,.094)
 const legs=[],arms=[],stays=[]
 for(const s of [-1,1]){
   const hub=[s*.077,.365,.58]
   stays.push({hub:V(...hub),upper:tube(frame,deep,.016),lower:tube(frame,teal,.017),seat:V(...seat),bb:V(s*.04,.33,.072)})
   tube(front,carbon,.024,[s*.068,.335,-.015],[s*.068,.69,.122])
   tube(front,gold,.017,[s*.068,.682,.12],[s*.068,.831,.177])
   tube(front,carbon,.026,[s*.068,.831,.177],[0,.83,.18])
   tube(bars,teal,.024,[s*.26,.017,-.1],[s*.36,.017,-.1])
   const hand=node(rig)
   orb(hand,ink,0,0,0,.057,.048,.063)
   block(hand,teal,0,.041,0,.065,.016,.045)
   const foot=node(rig)
   const pedal=block(frame,carbon,0,0,0,.11,.015,.082)
   orb(foot,cream,0,-.035,-.035,.059,.049,.14)
   orb(foot,carbon,0,-.063,-.035,.061,.022,.143)
   block(foot,red,0,-.031,.1,.049,.028,.012)
   legs.push({s,foot,pedal,crank:tube(frame,carbon,.016),thigh:tube(rig,carbon,.092,null,null,taper),
     knee:orb(rig,ink,0,0,0,.076,.084,.076),calf:tube(rig,skin,.061,null,null,taper),
     sock:tube(rig,cream,.054,null,null,taper),cuff:tube(rig,teal,.056)})
   arms.push({s,hand,sleeve:tube(rig,red,.073,null,null,taper),elbow:orb(rig,ink,0,0,0,.056,.06,.058),
     arm:tube(rig,skin,.051,null,null,taper),wrist:tube(rig,ink,.047)})
 }
 const body=node(rig),head=node(rig)
 orb(body,carbon,0,.025,0,.186,.134,.163)
 orb(body,redDark,0,.245,0,.182,.276,.14)
 orb(body,red,0,.369,.072,.162,.183,.091)
 orb(body,red,0,.405,0,.222,.233,.152)
 orb(body,red,0,.176,0,.19,.121,.155)
 orb(body,ink,0,.142,.006,.187,.041,.157)
 for(const s of [-1,1]){
   orb(body,red,s*.176,.503,0,.094,.094,.106)
   orb(body,redDark,s*.15,.356,.06,.048,.186,.048)
 }
 // Race-cut jersey with a reflective yoke, pocket and stitched 27 bib.
 block(body,cream,0,.507,.132,.276,.023,.011)
 block(body,redDark,0,.193,.147,.207,.069,.021)
 block(body,cream,0,.369,.16,.211,.152,.014)
 for(const [x,y,w,h] of [[-.042,.044,.061,.02],[-.021,.023,.019,.043],[-.042,.002,.061,.018],[-.063,-.02,.019,.046],[-.042,-.043,.061,.019],[.041,.044,.067,.02]]){
   block(body,ink,x,.369+y,.17,w,h,.006)
 }
 block(body,ink,.04,.364,.17,.02,.101,.006).rotation.z=-.42
 orb(head,skin,0,-.039,-.012,.104,.133,.119)
 orb(head,ink,0,-.049,.057,.112,.077,.079)
 orb(head,carbon,0,-.023,-.067,.132,.051,.098)
 orb(head,cream,0,.055,0,.146,.11,.171)
 orb(head,teal,0,.013,.009,.145,.041,.172)
 block(head,ink,0,-.005,.168,.077,.031,.013)
 orb(head,cream,0,.039,-.145,.136,.019,.111)
 for(let i=-2;i<=2;i++){
   orb(head,carbon,i*.042,.122-.009*i*i,.017,.013,.043,.115)
   orb(head,ink,i*.041,.061,.16-.006*i*i,.012,.024,.015)
 }
 const neck=tube(rig,skin,.069)
 // Solve a two-link chain in the plane selected by the pole vector.
 const link=V(),pole=V(),base=V(),tip=V(),joint=V(),point=V()
 function solve(a,b,length1,length2,px,py,pz){
   link.subVectors(b,a)
   const d=clamp(link.length(),.001,length1+length2-.0001)
   link.normalize()
   pole.set(px,py,pz)
   pole.addScaledVector(link,-pole.dot(link)).normalize()
   const along=(length1*length1-length2*length2+d*d)/(2*d)
   joint.copy(a).addScaledVector(link,along).addScaledVector(pole,Math.sqrt(Math.max(0,length1*length1-along*along)))
 }
 const batches=[]
 for(const [geo,list] of parts){
   const batch=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.72}),list.length)
   list.forEach(({color},i)=>batch.setColorAt(i,new T.Color(color)))
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
   batch.frustumCulled=false
   root.add(batch);batches.push({batch,list})
 }
 // The detached bike and torso each have their own orthonormal frame.
 // Build those from solved points, so spinning the bike never spins the rider.
 const basis=new T.Matrix4(),right=V(),vertical=V(),back=V()
 function orient(o,y,x){
   vertical.copy(y).normalize()
   back.crossVectors(x,vertical).normalize()
   right.crossVectors(vertical,back)
   o.quaternion.setFromRotationMatrix(basis.makeBasis(right,vertical,back))
 }
 const pose={}
 function fall(points){
   for(const name in points){
     const p=points[name]
     ;(pose[name]??=V()).set(p.x,p.y,-p.s)
   }
   root.position.set(0,0,0);root.quaternion.identity();rig.quaternion.identity()
   const p=pose
   // The axle line and saddle determine the bike's plane even upside down.
   back.subVectors(p.rear,p.front).normalize()
   right.crossVectors(tmp.subVectors(p.seat,p.rear),back).normalize()
   vertical.crossVectors(back,right)
   bike.quaternion.setFromRotationMatrix(basis.makeBasis(right,vertical,back))
   bike.position.lerpVectors(p.front,p.rear,.5).addScaledVector(vertical,-.365)
   body.position.copy(p.pelvis)
   head.position.copy(p.head)
   pole.subVectors(p.shoulderR,p.shoulderL)
   orient(body,link.subVectors(p.neck,p.pelvis),pole)
   orient(head,link.subVectors(p.head,p.neck),pole)
   head.rotateX(.48)
   span(neck,p.neck,p.head)
 }
 let crouch=0,stand=0,counter=0
 function ride(r,dt){
   bike.position.set(0,0,0);bike.quaternion.identity()
   const impact=clamp(r.impact,0,1),compression=clamp(r.compression,-.04,.094)
   const roll=clamp(r.roll,-.95,.95)
   root.position.set(r.x,r.y,-r.s);root.rotation.set(r.pitch,-r.yaw,0,'YXZ')
   rig.rotation.z=-roll
   const pumping=clamp(r.cadence/45,0,1)
   const climb=clamp(r.grade/10,0,1),down=clamp(-r.grade/10,0,1)
   const blend=1-Math.exp(-Math.min(dt,.1)*8)
   // Brace on hard braking, absorb landings and shift the hips opposite
   // the lean when the tyres start sliding.
   const brace=clamp((r.braking||0)*.62-(r.accel||0)*.08,0,1)
   stand+=(clamp(climb*pumping+down*.78+impact*.7+brace*.6+(r.airborne ? .8 : 0),0,1)-stand)*blend
   crouch+=(clamp(impact+compression*5+r.slip*.35+brace*.32,0,1)-crouch)*blend
   counter+=(clamp(roll*(.064+.16*r.slip)+(r.rollRate||0)*.027,-.13,.13)-counter)*blend
   const sway=sin(r.phase)*pumping
   const lift=stand*.068+sway*sway*.013
   body.position.set(.03*sway*(stand+.35)-counter,1.013+lift-.061*crouch,.187+down*.061-climb*.094+brace*.074)
   body.rotation.set(-.714-.15*crouch+.063*climb,.049*sway-r.steer*.13,.43*roll+.037*sway,'ZXY')
   local(base,0,.56,0)
   head.position.copy(base).add(point.set(0,.162-.029*crouch,-.111))
   head.rotation.set(-.075-r.pitch*.73,-r.steer*.7,.78*roll,'ZXY')
   span(neck,base,point.set(0,-.05,.014).add(head.position))
 }
 const local=(out,x,y,z)=>out.set(x,y,z).applyQuaternion(body.quaternion).add(body.position)
 function update(r,dt,firstPerson){
   root.visible=!firstPerson
   if(firstPerson)return
   const crash=r.crash
   if(crash){fall(crash.points);stand=crouch=counter=0}
   else ride(r,dt)
   front.rotation.y=bars.rotation.y=crash?0:-r.steer
   for(const wheel of wheels)wheel.rotation.x=-(r.wheelAngle??r.d/.365)
   front.position.y=crash?0:r.frontTravel||0
   rear.position.y=crash?0:r.rearTravel||0
   for(const stay of stays){
     stay.hub.y=rear.position.y+.365
     span(stay.upper,stay.hub,stay.seat);span(stay.lower,stay.hub,stay.bb)
   }
   for(const l of legs){
     const s=l.s,p=r.phase+(s<0?pi:0)
     tip.set(s*.115,.33+.17*cos(p),.072-.17*sin(p))
     l.pedal.position.copy(tip)
     span(l.crank,base.set(s*.09,.328,.072),tip)
     if(crash){
       const side=s<0?'L':'R'
       base.copy(pose['hip'+side]);joint.copy(pose['knee'+side]);tip.copy(pose['foot'+side])
       l.foot.position.copy(tip)
       orient(l.foot,link.subVectors(joint,tip),pole.subVectors(pose.hipR,pose.hipL))
     }else{
       l.foot.position.copy(tip).add(point.set(0,.085,.043))
       l.foot.rotation.set(.14*sin(p-.45),0,0)
       tip.copy(l.foot.position)
       local(base,s*.104,.018,0)
       solve(base,tip,.45,.44,.17*s,0,-1)
     }
     span(l.thigh,base,joint);l.knee.position.copy(joint)
     span(l.calf,joint,point.lerpVectors(joint,tip,.64))
     point.lerpVectors(joint,tip,.61);span(l.sock,point,tip)
     span(l.cuff,point,base.lerpVectors(joint,tip,.65))
   }
   for(const a of arms){
     if(crash){
       const side=a.s<0?'L':'R'
       base.copy(pose['shoulder'+side]);joint.copy(pose['elbow'+side]);tip.copy(pose['hand'+side])
       a.hand.quaternion.setFromUnitVectors(up,tmp.subVectors(joint,tip).normalize())
       a.hand.rotateX(-pi/2)
     }else{
       local(base,a.s*.185,.493,0)
       tip.set(a.s*.301,.024,-.1).applyQuaternion(bars.quaternion).add(bars.position)
       a.hand.quaternion.copy(bars.quaternion)
       solve(base,tip,.319,.316,a.s*.86,-.18,.54)
     }
     a.hand.position.copy(tip)
     span(a.sleeve,base,joint);a.elbow.position.copy(joint)
     span(a.arm,joint,tip);span(a.wrist,base.lerpVectors(joint,tip,.8),tip)
   }
   rig.updateMatrixWorld(true)
   for(const {batch,list} of batches){
     list.forEach(({o},i)=>batch.setMatrixAt(i,o.matrixWorld))
     batch.instanceMatrix.needsUpdate=true
   }
 }
 return {update}
}

// Render the close-up rig with independent framing. The trail camera is free
// to move with the rider's gaze while the cockpit follows the steering axis.
function createGravelCockpit(T,renderer){
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(42,1,.01,6)
 const sun=new T.DirectionalLight(0xffefd7,2.1)
 sun.position.set(-2,4,1)
 scene.add(sun,new T.HemisphereLight(0xe4f6ff,0xa38e79,1.9))
 lens.position.set(0,.82,.625);lens.lookAt(0,0,0)
 const focus=lens.position.length()
 const V=(...xyz)=>new T.Vector3(...xyz),pi=Math.PI,{sin,cos}=Math
 const clamp=(n,l,h)=>Math.max(l,Math.min(n,h))
 const root=new T.Group(),parts=new Map(),arms=[]
 function node(parent,x=0,y=0,z=0){
   const o=new T.Object3D()
   o.position.set(x,y,z);parent.add(o);return o
 }
 const bike=node(root),bar=node(bike)
 const ball=new T.SphereGeometry(1,14,9),cube=new T.BoxGeometry()
 const cyl=new T.CylinderGeometry(1,1,1,14),taper=new T.CylinderGeometry(1.42,1,1,16)
 const carbide=0x141d2a,ink=0x0b121a,steel=0x506075,alloy=0x97a8b7,cream=0xfff8de
 const mint=0x0cdfc6,teal=0x019391,leather=0x283949,orange=0xff521d
 const up=V(0,1,0),tmp=V()
 function solid(parent,geo,color,x=0,y=0,z=0,w=1,h=1,d=1){
   const o=node(parent,x,y,z)
   o.scale.set(w,h,d)
   if(!parts.has(geo))parts.set(geo,[])
   parts.get(geo).push({o,color})
   return o
 }
 const orb=(p,...args)=>solid(p,ball,...args),box=(p,...args)=>solid(p,cube,...args)
 function span(o,a,b){
   o.position.lerpVectors(a,b,.5)
   o.scale.y=a.distanceTo(b)
   o.quaternion.setFromUnitVectors(up,tmp.subVectors(b,a).normalize())
 }
 function rod(parent,c,r,a,b,geo=cyl){
   const o=solid(parent,geo,c,0,0,0,r,1,r)
   if(a)span(o,V(...a),V(...b))
   return o
 }
 // Knobby front wheel, fork crown, headset and top tube.
 const wheel=node(bar,0,-.606,-.202)
 solid(wheel,new T.TorusGeometry(.333,.032,10,56),0x14191c,0,0,0).rotation.y=pi/2
 solid(wheel,new T.TorusGeometry(.303,.013,8,56),steel).rotation.y=pi/2
 for(let i=0;i<44;i++){
   const a=i*pi/22
   box(wheel,0x26303a,0,.365*cos(a),.365*sin(a),.03,.01,.026).rotation.x=a
   for(const s of [-1,1]){
     const t=a+pi/44
     box(wheel,0x202730,s*.022,.355*cos(t),.355*sin(t),.016,.016,.03).rotation.x=t
   }
 }
 for(let i=0;i<10;i++){
   rod(wheel,steel,.002,[0,0,0],[0,.303*cos(i*pi/5),.303*sin(i*pi/5)])
 }
 rod(bike,mint,.038,[0,-.072,.083],[0,-.176,.58])
 rod(bike,teal,.039,[0,-.083,.135],[0,-.086,.148])
 rod(bar,ink,.027,[0,0,.075],[0,-.161,.043])
 box(bar,carbide,0,.002,.033,.052,.045,.147)
 solid(bar,cyl,steel,0,.026,.076,.022,.008,.022)
 solid(bar,cyl,ink,0,.031,.076,.016,.005,.016)
 solid(bar,cyl,alloy,0,.035,.076,.006,.003,.006)
 for(const s of [-1,1]){
   const line=(p,c,r,a,b)=>rod(p,c,r,[s*a[0],a[1],a[2]],[s*b[0],b[1],b[2]])
   line(bar,carbide,.025,[.067,-.605,-.202],[.067,-.23,-.025])
   line(bar,0xffbd62,.018,[.067,-.25,-.032],[.067,-.124,.038])
   line(bar,carbide,.025,[0,-.13,.038],[.067,-.13,.038])
   solid(bar,cyl,s<0?orange:0x3387d6,.067*s,-.104,.038,.015,.013,.015)
   // Swept bar, grip locks, brake reservoirs, and braided hydraulic hose.
   line(bar,carbide,.019,[0,0,0],[.103,0,0])
   line(bar,carbide,.016,[.096,0,0],[.175,.026,.006])
   line(bar,carbide,.014,[.168,.026,.006],[.382,.026,.031])
   line(bar,mint,.021,[.253,.026,.016],[.379,.026,.031])
   for(const [x,color,rad] of [[.055,steel,.02],[.065,mint,.02],[.248,ink,.022],[.38,ink,.022]]){
     const y=x<.1?0:.026,z=x<.1?0:(x-.15)*.134
     line(bar,color,rad,[x-.004,y,z],[x+.004,y,z])
   }
   for(let i=0;i<4;i++)line(bar,alloy,.0013,[.013*i+.076,0,.02],[.013*i+.076,.01,.017])
   const wire=new T.CatmullRomCurve3([[.205,.02,-.018],[.15,-.021,-.131],[.058,-.07,-.116],[.021,-.142,.022]].map(([x,y,z])=>V(s*x,y,z)))
   solid(bar,new T.TubeGeometry(wire,18,.0032,6,false),ink)
   box(bar,ink,.207*s,.021,-.018,.046,.048,.077)
   box(bar,steel,.207*s,.046,-.024,.04,.004,.046)
   for(const x of [.195,.219])solid(bar,cyl,alloy,x*s,.05,-.023,.004,.002,.004)
   const lever=node(bar,.209*s,.023,-.056)
   line(lever,alloy,.007,[0,0,0],[.061,-.012,-.003])
   line(lever,steel,.0075,[.061,-.012,-.003],[.094,-.01,-.012])
   orb(lever,steel,s*.094,-.01,-.012,.01,.01,.01)
   // The thumb wraps under the grip; three fingertips wrap round it.
   // The index finger rests on the lever and follows its pivot.
   const glove=node(bar,.315*s,.026,.024)
   orb(glove,carbide,0,.019,.016,.057,.032,.069)
   orb(glove,leather,0,.039,.006,.046,.017,.05)
   for(let i=0;i<3;i++){
     const x=-.012+i*.023
     line(glove,carbide,.013,[x,.036,.005],[x,.026,-.028])
     line(glove,ink,.012,[x,.026,-.028],[x,-.011,-.022])
     box(glove,leather,x*s,.039,-.021,.017,.007,.015).rotation.x=-.3
   }
   line(glove,ink,.018,[-.031,.011,.038],[-.054,-.017,.009])
   line(glove,ink,.016,[-.054,-.017,.009],[-.054,-.013,-.009])
   for(let i=-1;i<=1;i++)box(glove,i===0?cream:mint,i*.012*s,.056,.008,.007,.005,.024).rotation.y=-.32*s
   const wrist=node(glove,.003*s,.004,.071)
   orb(glove,ink,.003*s,.006,.066,.048,.034,.038)
   orb(glove,teal,.003*s,.005,.076,.049,.034,.019)
   arms.push({s,lever,wrist,glove,forearm:rod(root,0xad6344,.039,null,null,taper),
     brace:rod(root,ink,.044),trim:rod(root,orange,.047),sleeve:rod(root,orange,.058),
     index:rod(bar,carbide,.013),tip:rod(bar,ink,.012),knuckle:orb(bar,leather,0,0,0,.014,.014,.014)})
 }
 const panel=document.createElement('canvas')
 panel.width=192;panel.height=220
 const g=panel.getContext('2d'),texture=new T.CanvasTexture(panel)
 texture.colorSpace=T.SRGBColorSpace
 box(bar,ink,0,.034,-.025,.105,.044,.127)
 box(bar,steel,0,.054,-.025,.096,.008,.117)
 const lcd=new T.Mesh(new T.PlaneGeometry(.09,.109),new T.MeshBasicMaterial({map:texture}))
 scene.add(lcd)
 const batches=[]
 for(const [geo,list] of parts){
   const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.72}),list.length)
   list.forEach(({color},i)=>m.setColorAt(i,new T.Color(color)))
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
   scene.add(m);batches.push({m,list})
 }
 const a=V(),b=V(),c=V(),d=V(),wrist=V()
 let lastWidth=0,lastHeight=0,lastReadout=''
 return (r,w,h,active=true)=>{
   if(w!==lastWidth||h!==lastHeight){
     // Offset the frustum so the stem sits just above the bottom edge.
     const span=Math.max(.65,1.035*h/w),half=span*w/h/2
     const below=clamp(.15*span,.131,.262),k=lens.near/focus
     lens.projectionMatrix.makePerspective(-half*k,half*k,(span-below)*k,-below*k,lens.near,lens.far)
     lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
     lastWidth=w;lastHeight=h
   }
   const brake=clamp(r.braking||0,0,1)
   const speed=active?Math.round(r.speed*3.6):0,lock=active&&brake>.55,text=speed+':'+lock
   if(lastReadout!==text){
     lastReadout=text
     g.fillStyle='#061320';g.fillRect(0,0,192,220)
     g.textAlign='center';g.fillStyle=lock?'#ffb355':'#c0fa55'
     g.font='bold 124px Arial';g.fillText(String(speed),96,134)
     g.fillStyle=lock?'#ffb355':'#ebf3f5';g.font='bold 36px Arial';g.fillText(lock?'BRAKE':'KM/H',96,189)
     texture.needsUpdate=true
   }
   const travel=r.frontTravel||0,tilt=clamp(r.roll||0,-.85,.85)
   bike.rotation.set(clamp((r.pitch||0)*.21-brake*.035,-.09,.09),0,-tilt*.21)
   bike.position.y=-travel*.33+.003*sin(r.phase*2)
   bar.rotation.y=-clamp(r.steer||0,-.42,.42)*.65
   wheel.rotation.x=-(r.wheelAngle??r.d/.365)
   wheel.position.y=-.606+travel
   bike.updateMatrixWorld(true)
   lcd.position.set(0,.059,-.025).applyMatrix4(bar.matrixWorld)
   bar.getWorldQuaternion(lcd.quaternion);lcd.rotateX(-pi/2)
   for(const arm of arms){
     const {s,lever}=arm
     lever.rotation.y=-s*.39*brake
     // Two phalanges. The lever constrains the contact endpoint.
     a.set(s*.279,.057,.02)
     c.set(s*.074,.003,-.006).applyQuaternion(lever.quaternion).add(lever.position)
     b.lerpVectors(a,c,.54);b.y+=.008+.017*brake
     span(arm.index,a,b);span(arm.tip,b,c);arm.knuckle.position.copy(b)
     // Anchor each wrist to its turning grip; keep elbows out under load.
     arm.wrist.getWorldPosition(wrist)
     d.set(s*(.408+.05*brake)+.046*tilt,-.227+.045*brake,.319)
     d.sub(wrist).setLength(.35).add(wrist)
     span(arm.forearm,wrist,d)
     a.lerpVectors(wrist,d,.11);b.lerpVectors(wrist,d,.19)
     span(arm.brace,wrist,a);span(arm.trim,a,b)
     span(arm.sleeve,c.lerpVectors(wrist,d,.68),d)
   }
   root.updateMatrixWorld(true)
   for(const {m,list} of batches){
     list.forEach(({o},i)=>m.setMatrixAt(i,o.matrixWorld))
     m.instanceMatrix.needsUpdate=true
   }
   renderer.autoClear=false
   renderer.clearDepth()
   renderer.render(scene,lens)
   renderer.autoClear=true
 }
}
