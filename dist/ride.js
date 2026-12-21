'use strict'
function createRide(){
 const T=THREE, V=T.Vector3, sin=Math.sin,cos=Math.cos,pi=Math.PI
 const renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:true,alpha:false})
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.05,480)
 scene.fog=new T.FogExp2(0xffe6c6,.005)
 const sky=new T.Mesh(new T.SphereGeometry(390,40,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{horizon:{value:new T.Color()},zenith:{value:new T.Color()}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 horizon;uniform vec3 zenith;
 void main(){vec3 d=normalize(v);float h=clamp(d.y*1.95,0.,1.);
 vec3 sky=mix(horizon,zenith,pow(h,.65));
 float sun=distance(d,normalize(vec3(.32,.23,-1.)));
 sky+=vec3(.45,.32,.13)*exp(-sun*7.);
 gl_FragColor=vec4(mix(vec3(1.,1.,.89),sky,smoothstep(.058,.061,sun)),1.);}`
 }))
 scene.add(sky)
 scene.add(new T.HemisphereLight(0xfff8ec,0xb6b8bf,2.05))
 const key=new T.DirectionalLight(0xffe1ad,2.2);key.position.set(6,10,-4);scene.add(key)
 const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g}
 const mats=new Map()
 function mat(c){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.88}))
 return mats.get(c)
 }
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,9),cyl=new T.CylinderGeometry(1,1,1,10),cone=new T.ConeGeometry(1,1,7)
 function mesh(parent,g,c,x=0,y=0,z=0,w=1,h=1,d=1){
 const obj=new T.Mesh(g,typeof c==='object'?c:mat(c));obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
 }
 const water=mesh(scene,cube,0x409fa9,0,-1.2,-85,600,1,500)
 let roadSeed=0
 const path=t=>section(t).bias*gapAt(t)+9*sin(t*.019+roadSeed)+4*sin(t*.041+.9*sin(t*.006)+roadSeed*.42)+10*sin(t*.00831+roadSeed*2)+1.4*sin(t*.0571+1.6*cos(t*.003))
 const slope=t=>path(t+.5)-path(t-.5)
 const scenery=landscape(T,scene,path,sky,water,key)
 // A moving strip of road with continuous grassy banks along both edges.
 const lanes=[[-4,-3.3,0xe8c88d,0,0],[-3.3,-3.21,0xfff5cc,0,0],[-3.21,-.055,0x545e68,0,0],[-.055,0,0xffebbb,0,0],[0,0,0x96b95a,0,0],[0,.055,0xffebbb,0,0],[.055,3.21,0x545e68,0,0],[3.21,3.3,0xfff5cc,0,0],[3.3,4,0xe8c88d,0,0],[4,6,0x94bb56,0,-.15],[6,7,0xd1ae79,-.15,-1]]
 const count=110
 const strips=lanes.map(([a,b,c,ya,yb])=>{
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*6),3),indices=[]
 for(let i=0;i<count-1;i++){let k=i*2;indices.push(k,k+1,k+2,k+2,k+1,k+3)}
 geo.setAttribute('position',pos);geo.setIndex(indices)
 const piece=mesh(scene,geo,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}))
 piece.frustumCulled=false
 return {pos,geo,a,b,ya,yb}
 })
 function label(text,width,height,color='#f8fcff'){
 const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*height/width)
 const g=c.getContext('2d')
 g.fillStyle='#102236';g.fillRect(0,0,c.width,c.height)
 g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
 g.font='900 '+Math.round(c.height*.63)+'px Arial'
 g.fillText(text,384,c.height*.54,720)
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
 return mesh(scene,new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}))
 }
 const arches=Array.from({length:4},()=>{
 const gate=group()
 const light=new T.MeshBasicMaterial({color:0xffffff})
 for(const side of [-1,1]){
 mesh(gate,cube,0x132940,side*3.48,1.92,0,.42,3.84,.46)
 mesh(gate,cube,light,side*3.48,1.96,.25,.23,3.7,.06)
 mesh(gate,cube,0x132940,side*3.48,.38,0,.65,.76,.68)
 }
 mesh(gate,cube,0x132940,0,3.86,0,7.38,.99,.47)
 mesh(gate,cube,light,0,3.35,.245,7.16,.11,.08)
 mesh(gate,cube,light,0,4.36,.245,7.38,.09,.08)
 const sign=label('PACE GATE',4.6,.89)
 gate.add(sign);sign.position.set(0,3.86,.25)
 for(let j=0;j<20;j++)mesh(gate,cube,j%2?0xffffff:0x172636,(j-9.5)*.32,.014,0,.32,.022,.38)
 return {gate,light}
 })
 const forks=[]
 for(let i=0;i<2;i++){
 const fork=group()
 for(const side of [-1,1]){
 const marker=label('',3.24,.63)
 marker.userData.side=side
 fork.add(marker);marker.position.set(side*1.72,3.14,.12)
 mesh(fork,cube,0x203649,side*3.45,1.71,0,.13,3.42,.15)
 }
 forks.push(fork)
 }
 const bottles=Array.from({length:10},()=>{
 const bottle=group()
 const blue=new T.MeshBasicMaterial({color:0x00caff})
 mesh(bottle,cyl,blue,0,0,0,.18,.55,.18)
 mesh(bottle,cyl,0xffffff,0,.014,0,.19,.23,.19)
 mesh(bottle,cyl,blue,0,.31,0,.11,.1,.11)
 mesh(bottle,cyl,0xfffcdd,0,.39,0,.13,.09,.13)
 mesh(bottle,cube,0x007eae,0,.01,.19,.14,.045,.02)
 mesh(bottle,cube,0x007eae,0,.01,.19,.045,.14,.02)
 return bottle
 })
 // Articulated rider. Coordinate axes are lateral, height and rearward.
 const rider=group(),black=0x162638,skin=0xc47854,jersey=0xff4a25,white=0xfff8dc
 const vec=(x,y,z)=>new V(x,y,z)
 const axis=vec(0,1,0)
 function placeRod(o,a,b){
 o.position.copy(a).lerp(b,.5)
 o.scale.y=a.distanceTo(b)
 o.quaternion.setFromUnitVectors(axis,b.clone().sub(a).normalize())
 }
 function rod(a,b,r,c){const o=mesh(rider,cyl,c,0,0,0,r,1,r);placeRod(o,a,b);return o}
 const wheels=[]
 for(const z of [-.54,.54]){
 const w=group(rider);w.position.set(0,.35,z);w.rotation.y=pi/2
 mesh(w,new T.TorusGeometry(.326,.031,10,42),black)
 mesh(w,new T.TorusGeometry(.292,.012,6,40),0xb7d4da)
 for(let i=0;i<8;i++)mesh(w,cube,0x87929a,0,0,0,.006,.6,.006).rotation.z=i*pi/8
 wheels.push(w)
 }
 const crank=vec(0,.32,.05),rear=vec(0,.35,.54),seat=vec(0,.86,.19),fork=vec(0,.8,-.4)
 for(const [a,b] of [[rear,seat],[rear,crank],[crank,seat],[seat,fork],[crank,fork],[fork,vec(0,.35,-.54)]])rod(a,b,.032,0x27e3cc)
 rod(fork,vec(0,.97,-.46),.025,black)
 rod(vec(-.28,.97,-.46),vec(.28,.97,-.46),.023,black)
 mesh(rider,ball,black,0,.91,.2,.13,.048,.17)
 mesh(rider,ball,black,0,1,.17,.19,.16,.18)
 const torso=mesh(rider,ball,jersey,0,1.25,-.014,.226,.375,.145)
 torso.rotation.x=-.67
 const stripe=mesh(rider,cube,white,0,1.26,.158,.33,.06,.02);stripe.rotation.x=-.67
 rod(vec(0,1.44,-.16),vec(0,1.55,-.23),.079,skin)
 mesh(rider,ball,skin,0,1.59,-.267,.123,.14,.132)
 mesh(rider,ball,white,0,1.675,-.26,.15,.105,.185)
 for(let i=-1;i<=1;i++)mesh(rider,ball,black,.064*i,1.742,-.25,.016,.034,.113)
 const legs=[]
 for(const side of [-1,1]){
 const shoulder=vec(.19*side,1.43,-.16),elbow=vec(.306*side,1.18,-.25),hand=vec(.25*side,.97,-.46)
 rod(shoulder,elbow,.072,jersey);rod(elbow,hand,.049,skin)
 mesh(rider,ball,black,hand.x,hand.y,hand.z,.06,.065,.067)
 const hip=vec(.102*side,1,.15)
 legs.push({side,hip,thigh:rod(hip,crank,.085,black),shin:rod(hip,crank,.055,skin),shoe:mesh(rider,ball,white,0,0,0,.061,.045,.134),pedal:rod(hip,crank,.017,black)})
 }
 const shadow=mesh(scene,new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x101b2c,transparent:true,opacity:.38}),0,.024,0,.52,1.13,1)
 shadow.rotation.x=-pi/2
 // Pose one skeleton for the whole field and batch identical parts into shared draws.
 const batches=new Map(),parts=[shadow]
 rider.traverse(part=>{if(part.isMesh)parts.push(part)})
 scene.remove(rider,shadow)
 for(const part of parts){
 const id=part.geometry.uuid+part.material.uuid
 if(!batches.has(id)){
 const material=part.material===mat(jersey)?mat(0xffffff):part.material
 const copies=parts.filter(p=>p.geometry===part.geometry&&p.material===part.material).length
 const batch=new T.InstancedMesh(part.geometry,material,copies*50)
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 batch.frustumCulled=false
 batches.set(id,batch);scene.add(batch)
 }
 part.batch=batches.get(id)
 }
 const colors=jerseys.map(c=>new T.Color(c))
 // A separate near view keeps the cockpit in frame across phone and tablet aspect ratios.
 function makeCockpit(){
 const cockpit=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.01,6)
 const bars=group(cockpit)
 cockpit.add(new T.HemisphereLight(0xfff8ec,0x829bb2,2))
 const sun=new T.DirectionalLight(0xfff0cf,2.4)
 sun.position.set(-2,4,1);cockpit.add(sun)
 lens.position.set(0,1.58,1.3);lens.lookAt(0,0,0)
 const graphite=0x172432,alloy=0x536a7b,paint=0x11cdb9,grip=0x263645
 function tube(points,radius,color){
 const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
 return mesh(bars,new T.TubeGeometry(curve,24,radius,10,false),color)
 }
 // Front tyre, rim, fork blades, frame, cables and bar tape.
 const wheel=group(bars)
 wheel.position.set(0,-.58,-.26);wheel.rotation.y=pi/2
 mesh(wheel,new T.TorusGeometry(.33,.019,10,64),0x111921)
 mesh(wheel,new T.TorusGeometry(.306,.013,8,56),alloy)
 for(let i=0;i<10;i++)mesh(wheel,cube,0x95afb9,0,0,0,.002,.615,.002).rotation.z=i*pi/10
 tube([[0,-.11,.07],[0,-.13,.22],[0,-.19,.56]],.034,paint)
 tube([[0,-.11,.07],[0,-.06,.02],[0,-.015,-.005]],.034,graphite)
 for(const side of [-1,1]){
 const line=(points,r,c)=>tube(points.map(([x,y,z])=>[x*side,y,z]),r,c)
 line([[0,-.1,.07],[.038,-.18,.007],[.041,-.38,-.116],[.033,-.58,-.26]],.014,paint)
 line([[0,0,0],[.125,0,-.006],[.201,.004,-.044],[.223,.012,-.113]],.018,graphite)
 line([[.073,0,0],[.135,0,-.009],[.2,.005,-.044],[.223,.012,-.113]],.019,paint)
 line([[.223,.012,-.113],[.237,-.043,-.139],[.248,-.109,-.089],[.259,-.12,.036]],.018,grip)
 line([[.223,0,-.098],[.226,.027,-.13],[.225,.059,-.144]],.022,graphite)
 mesh(bars,ball,graphite,.225*side,.06,-.144,.023,.019,.023)
 line([[.229,.028,-.139],[.24,-.02,-.184],[.25,-.097,-.15]],.009,alloy)
 line([[.208,.005,-.117],[.145,-.028,-.19],[.04,-.1,-.114],[.012,-.18,.035]],.003,graphite)
 for(const [x,color] of [[.055,alloy],[.075,0xb7ff53],[.165,0x0d807e]]){
 const ring=mesh(bars,cyl,color,side*x,0,x>.14?-.018:0,.020,.006,.020)
 ring.rotation.z=pi/2
 }
 }
 mesh(bars,cube,graphite,0,.004,.046,.054,.044,.138)
 mesh(bars,cyl,alloy,0,.029,.098,.023,.009,.023)
 mesh(bars,cyl,graphite,0,.035,.098,.016,.005,.016)
 const display=document.createElement('canvas')
 display.width=192;display.height=220
 const ctx=display.getContext('2d'),texture=new T.CanvasTexture(display)
 texture.colorSpace=T.SRGBColorSpace
 mesh(bars,cube,alloy,0,.034,-.025,.092,.03,.111)
 const screen=mesh(bars,new T.PlaneGeometry(.084,.102),new T.MeshBasicMaterial({map:texture}),0,.05,-.025)
 screen.rotation.x=-pi/2
 let lastSpeed=-1,lastW=0,lastH=0
 return (r,w,h)=>{
 if(w!==lastW||h!==lastH){
 const span=Math.max(.71,.81*h/w),half=span*w/h/2
 const below=Math.max(.126,span*.145)
 lens.left=-half;lens.right=half;lens.bottom=-below;lens.top=span-below
 lens.updateProjectionMatrix();lastW=w;lastH=h
 }
 const speed=Math.round(r.speed)
 if(speed!==lastSpeed){
 lastSpeed=speed
 ctx.fillStyle='#0b1620';ctx.fillRect(0,0,192,220)
 ctx.textAlign='center';ctx.fillStyle='#c0fa55';ctx.font='bold 110px Arial';ctx.fillText(String(speed),96,134)
 ctx.fillStyle='#e3f2f7';ctx.font='bold 33px Arial';ctx.fillText('KM/H',96,185)
 texture.needsUpdate=true
 }
 wheel.rotation.z=-r.d/.35
 bars.rotation.y=-r.turn*.095
 bars.rotation.z=-r.turn*.05
 renderer.autoClear=false
 renderer.clearDepth()
 renderer.render(cockpit,lens)
 renderer.autoClear=true
 }
 }
 let cockpit
 let width=0,height=0,previousView=null
 function render(r,firstPerson){
 const distance=r.d,baseY=roadHeight(distance),hill=d=>roadHeight(d)-baseY
 water.position.y=-1.2-baseY
 roadSeed=r.level*17+(r.seed%67)
 const area=scenery(r)
 $('landmark').textContent=area.key==='ridge'&&area.alt>24?'Skyline ridge':area.key==='terraces'&&area.type===0?'Vineyards':districts[area.type]
 const w=$('world').clientWidth,h=$('world').clientHeight
 if(!w||!h)return
 if(w!==width||h!==height||previousView!==firstPerson){
 previousView=firstPerson
 width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=firstPerson?(w<h?83:65):(w<h?68:53);camera.updateProjectionMatrix()
 }
 for(const {pos,geo,a,b,ya,yb} of strips){
 for(let i=0;i<count;i++){
 const t=2*i-9,x=path(distance+t),y=hill(distance+t)
 const gap=gapAt(distance+t),side=Math.sign(a+b)
 pos.setXYZ(2*i,x+a+(side||-1)*gap,ya+y,-t);pos.setXYZ(2*i+1,x+b+(side||1)*gap,yb+y,-t)
 }
 pos.needsUpdate=true
 // Slopes and the grassy median change as the road advances.
 geo.computeVertexNormals()
 }
 const local=section(Math.max(0,distance-9)),following=section(local.next)
 const gates=local.gates.concat(following.gates)
 for(let i=0;i<arches.length;i++){
 const {gate,light}=arches[i],d=gates[i],z=d-distance
 gate.visible=z> -6&&z<160
 if(!gate.visible)continue
 gate.position.set(path(d),hill(d),-z)
 gate.rotation.y=-Math.atan(slope(d))
 light.color.set(gateColor(r.speed/r.target))
 }
 forks.forEach((fork,i)=>{
 const forkData=i?following:local
 const d=forkData.split
 if(fork.userData.route!==forkData){
 fork.userData.route=forkData
 for(const marker of fork.children){
 const side=marker.userData.side
 if(!side)continue
 const fast=side===forkData.fast
 const map=marker.material.map,c=map.image,g=c.getContext('2d')
 g.fillStyle='#102236';g.fillRect(0,0,c.width,c.height)
 g.fillStyle=fast?'#ddff79':'#8deaff'
 const reward=fast?' +'+forkData.bonus+'%':' ×'+forkData.count+' H₂O'
 g.fillText(forkData.names[fast?0:1]+reward,384,c.height*.54,720)
 map.needsUpdate=true
 }
 }
 fork.visible=d-distance<160&&d-distance> -9
 if(fork.visible)fork.position.set(path(d),hill(d),distance-d)
 })
 const available=local.bottles.concat(following.bottles)
 for(let i=0;i<bottles.length;i++){
 const bottle=bottles[i]
 if(!available[i]){bottle.visible=false;continue}
 const {d,x}=available[i],z=d-distance
 bottle.visible=z> -4&&z<135&&!r.taken.has(d)
 if(!bottle.visible)continue
 bottle.position.set(path(d)+offset(d,x),hill(d)+.86+.13*sin(r.seconds*3+d),-z)
 bottle.rotation.z=.16*sin(r.seconds*2+d)
 }
 for(const batch of batches.values())batch.count=0
 function pose(d,side,phase,turn,color){
 const lateral=offset(d,side)
 const x=path(d)+lateral
 const angle=Math.atan((path(d+.5)+offset(d+.5,side))-(path(d-.5)+offset(d-.5,side)))
 rider.position.set(x,hill(d)+.03,distance-d);rider.rotation.x=roadPitch(d);rider.rotation.y=-angle-turn*.18;rider.rotation.z=-turn*.19
 shadow.position.set(x-.11,hill(d)+.024,distance-d)
 shadow.rotation.x=-pi/2+roadPitch(d);shadow.rotation.z=-angle
 for(const wheel of wheels)wheel.rotation.z=-d/.35
 for(const l of legs){
 const p=phase+(l.side===1?0:pi),ankle=vec(.115*l.side,.39+.16*cos(p),.085-.16*sin(p))
 const mid=l.hip.clone().lerp(ankle,.5)
 const bend=Math.sqrt(Math.max(0,.412**2-l.hip.distanceToSquared(ankle)*.25))
 const knee=mid.add(vec(0,l.hip.z-ankle.z,ankle.y-l.hip.y).normalize().multiplyScalar(bend))
 placeRod(l.thigh,l.hip,knee);placeRod(l.shin,knee,ankle)
 l.shoe.position.copy(ankle).add(vec(0,-.055,-.052))
 placeRod(l.pedal,crank,ankle.clone().add(vec(0,-.09,-.052)))
 }
 rider.updateMatrixWorld(true);shadow.updateMatrixWorld(true)
 for(const part of parts){
 const batch=part.batch
 const i=batch.count++
 batch.setMatrixAt(i,part.matrixWorld)
 if(part.material===mat(jersey))batch.setColorAt(i,color)
 }
 }
 if(!firstPerson)pose(distance,r.x,r.phase,r.turn,colors[0])
 for(const a of r.rivals){
 const z=a.d-distance
 // Hide riders passing directly through the eye position, keeping adjacent riders visible.
 const close=firstPerson&&z<1.45&&Math.abs(offset(a.d,a.x)-offset(distance,r.x))<.5
 if(z>(firstPerson ? (close?1.45:.25) : -6.5)&&z<140)pose(a.d,a.x,a.phase,a.turn,colors[a.id+1])
 }
 for(const batch of batches.values()){
 batch.instanceMatrix.needsUpdate=true
 if(batch.instanceColor)batch.instanceColor.needsUpdate=true
 }
 const lateral=offset(distance,r.x)
 const lead=offset(distance+5,r.x)
 if(firstPerson){
 // Aim down the selected branch, smoothing the approach to a fork.
 const eye=path(distance)+lateral
 const ahead=distance+8
 const target=path(ahead)+offset(ahead,r.x)
 camera.position.set(eye,1.62,-.23)
 camera.lookAt(target+r.turn*.28,.56+.52*hill(ahead),-8)
 }else{
 camera.position.set(path(distance-5)+lateral*.57+Math.sign(lateral)*gapAt(distance)*.43,2.52+.22*hill(distance-5),w<h?5.8:5.1)
 camera.lookAt(path(distance+5)+lead*.56+Math.sign(lead)*gapAt(distance+5)*.44,1.04+.22*hill(distance+5),-5)
 }
 renderer.render(scene,camera)
 if(firstPerson){cockpit??=makeCockpit();cockpit(r,w,h)}
 }
 let wilderness,terrain,gravelCockpit
 function offroad(state,world,dt,first,active){
   const w=$('world').clientWidth,h=$('world').clientHeight
   if(!w||!h)return
   if(terrain!==world){
     wilderness?.dispose()
     wilderness=createGravelView(T,renderer,world)
     terrain=world
   }
   if(w!==width||h!==height||previousView!=='gravel'){
     previousView='gravel';width=w;height=h
     renderer.setSize(w,h,false)
   }
   wilderness.render(state,dt,first,w,h)
   if(first){
     gravelCockpit??=createGravelCockpit(T,renderer)
     gravelCockpit(state,w,h,active)
   }
 }
 return {render,offroad}
}

// Only Demo speed may override camera steering. Keep the preview independent.
function demoSteering(manual){
 const bar=$('steerBar')
 let pointer=null,key=null,override=null,shown=null
 const camera=()=>steering.active&&steering.tracked?steering.value:0
 function paint(value){
   const percent=Math.round(value*100)
   if(percent===shown)return
   shown=percent
   bar.style.setProperty('--axis',percent/100)
   bar.setAttribute('aria-valuenow',percent)
   bar.setAttribute('aria-valuetext',percent===0?'Straight':Math.abs(percent)+'% '+(percent<0?'left':'right'))
 }
 function hold(value){
   override=value
   bar.classList.add('held')
   paint(value)
 }
 function release(){
   if(override===null)return
   const id=pointer
   key=pointer=override=null
   if(id!==null&&bar.hasPointerCapture(id))bar.releasePointerCapture(id)
   bar.classList.remove('held')
   paint(camera())
 }
 function drag(e){
   if(e.pointerId!==pointer)return
   const rect=bar.getBoundingClientRect()
   const value=(e.clientX-rect.left-rect.width*.5)/Math.max(1,rect.width*.5-16)
   hold(Math.abs(value)<.035?0:clamp(value,-1,1))
 }
 bar.onpointerdown=e=>{
   if(!manual.checked||pointer!==null||e.button!==0)return
   e.preventDefault()
   key=null
   pointer=e.pointerId
   bar.setPointerCapture(pointer)
   drag(e)
 }
 bar.onpointermove=drag
 bar.onpointerup=bar.onpointercancel=bar.onlostpointercapture=e=>{if(e.pointerId===pointer)release()}
 bar.oncontextmenu=e=>{if(manual.checked)e.preventDefault()}
 const keys={ArrowLeft:-.65,ArrowRight:.65,Home:-1,End:1,' ':0}
 bar.onkeydown=e=>{
   if(!manual.checked||pointer!==null||!Object.hasOwn(keys,e.key))return
   e.preventDefault()
   key=e.key
   hold(keys[key])
 }
 bar.onkeyup=e=>{if(e.key===key)release()}
 bar.onblur=()=>{if(key!==null)release()}
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',release)
 function configure(){
   release()
   const active=manual.checked
   $('speedBox').hidden=!active
   bar.classList.toggle('touch',active)
   if(active){
     bar.removeAttribute('aria-hidden')
     bar.tabIndex=0
     bar.title='Drag to steer or hold the left and right arrow keys'
     bar.setAttribute('aria-label','Demo steering')
     bar.setAttribute('role','slider')
     bar.setAttribute('aria-valuemin','-100')
     bar.setAttribute('aria-valuemax','100')
     paint(camera())
   }else{
     shown=null
     bar.setAttribute('aria-hidden','true')
     for(const attr of ['tabindex','title','role','aria-label','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext'])bar.removeAttribute(attr)
   }
 }
 configure()
 return {configure,release,read(){
   const value=override??camera()
   if(manual.checked)paint(value)
   return value
 }}
}

;(()=>{
 let firstPerson=false
 $('viewToggle').onclick=()=>{
 firstPerson=!firstPerson
 const action=firstPerson?'Switch to third person':'Switch to first person'
 $('viewToggle').setAttribute('aria-label',action)
 $('viewToggle').title=action
 $('viewLabel').textContent=firstPerson?'3rd':'1st'
 $('world').classList.toggle('first-person',firstPerson)
 }
 const manual=$('manual'),difficulty=$('difficulty'),course=$('course'),duration=$('minutes')
 const demoSteer=demoSteering(manual)
 courses.forEach(([name],i)=>course.add(new Option((courses[i][2]?"▲ ":"")+name,i)))
 const dots=jerseys.map(color=>{
 const dot=document.createElement('i')
 dot.style.backgroundColor=color
 $('pack').append(dot)
 return dot
 })
 let nextMap=0
 function mapPack(now){
 if(now<nextMap)return
 nextMap=now+75
 const {points,size}=gapDots(r,$('pack').clientHeight)
 $('pack').style.setProperty('--diameter',size+'px')
 points.forEach(({x,y},i)=>{
 dots[i].style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px))'
 })
 }
 let chartStart=-Infinity,chartRace,chartLow,chartScale
 function showHill(grade){
 const progress=hillProgress(r)
 if(!progress)return
 // A moving 1.12 km profile, with 160 m behind the rider for context.
 if(chartRace!==r||r.d-chartStart>=170){
 chartRace=r;chartStart=r.d-160
 const samples=Array.from({length:113},(_,i)=>elevation(Math.max(0,chartStart+i*10)))
 chartLow=Math.min(...samples)
 chartScale=18/Math.max(8,Math.max(...samples)-chartLow)
 $('profileLine').setAttribute('d',samples.map((v,i)=>(i?'L':'M')+(4+i)+' '+(22-(v-chartLow)*chartScale).toFixed(2)).join(' '))
 }
 const {direction,upcoming,remaining}=progress
 $('grade').classList.toggle('descending',grade<0)
 $('slopeLabel').textContent=(direction==='Climb'?'▲ ':direction==='Descent'?'▼ ':'— ')+direction+' '+(grade>.05?'+':'')+(Math.abs(grade)<.05?0:grade).toFixed(1)+'%'
 $('nextSlope').textContent=upcoming+' in '+remaining+' m'
 $('profilePoint').setAttribute('cx',4+(r.d-chartStart)/10)
 $('profilePoint').setAttribute('cy',22-(elevation(r.d)-chartLow)*chartScale)
 $('hillStatus').textContent=manual.checked?'Drag to steer':hillStatus(false)
 }
 function clock(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
 let r=newRace(+difficulty.value),ride,onRide=false,running=false,last=0,frame=0,lastBurst=0,particles=[]
 const party=$('party'),ctx=party.getContext('2d')
 function confetti(dt){
 if(lastBurst!==r.burstId){
 lastBurst=r.burstId
 const palette=['#caff49','#ffffff','#ffd553','#42f596','#00dcff','#ff609c']
 for(let i=0;i<r.burst;i++){
 const side=i%2
 particles.push({x:side,y:.38+Math.random()*.42,vx:(side?-1:1)*(.18+Math.random()*.66),vy:-.48-Math.random()*.95,life:1.2+Math.random()*.65,color:palette[i%6],angle:Math.random()*6})
 }
 }
 if(!particles.length)return
 if(party.width!==party.clientWidth||party.height!==party.clientHeight){party.width=party.clientWidth;party.height=party.clientHeight}
 ctx.clearRect(0,0,party.width,party.height)
 particles=particles.filter(p=>p.life>0&&p.y<1.1)
 for(const p of particles){
 p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=1.88*dt;p.angle+=dt*9
 ctx.save();ctx.translate(p.x*party.width,p.y*party.height);ctx.rotate(p.angle);ctx.fillStyle=p.color
 ctx.fillRect(-3,-5,6*Math.cos(p.angle*1.6),10);ctx.restore()
 }
 }
 const expedition=createGravelMode()
 let gravel=false
 function screen(show,free=false){
 demoSteer.release()
 if(!show||gravel!==free){
   running=false;hillEffort(null);expedition.release()
   ctx.clearRect(0,0,party.width,party.height)
 }
 gravel=free
 document.body.classList.toggle('gravel',gravel)
 $('scene').setAttribute('aria-label',gravel?'Solo gravel ride':'Timed cycling race')
 $('restart').textContent=gravel?'New ride':'Reset race'
 $('play').hidden=!gravel&&r.finish
 $('result').hidden=gravel||!r.finish
 $('riderCount').disabled=gravel||r.seconds>0&&!r.finish
 $('fieldHint').hidden=!$('riderCount').disabled
 onRide=show
 document.body.classList.toggle('playing',show)
 $('game').hidden=!show
 for(const [id,active] of [['gameTab',show&&!free],['gravelTab',free],['consoleTab',!show]]){
 $(id).classList.toggle('active',active)
 $(id).setAttribute('aria-pressed',String(active))
 }
 cancelAnimationFrame(frame)
 if(!show){hillEffort(null);running=false;draw();return}
 try{
 ride??=createRide()
 last=performance.now();loop(last)
 }catch(e){
 console.error(e)
 $('gameNote').textContent='Riding needs WebGL. Enable hardware acceleration and reopen this page.'
 $('play').disabled=true
 }
 }
 $('consoleTab').onclick=()=>screen(false)
 $('gameTab').onclick=()=>screen(true)
 $('gravelTab').onclick=()=>screen(true,true)
 $('gravelRegion').onchange=()=>{running=false;expedition.reset()}
 $('pace').oninput=()=>$('paceOut').textContent=$('pace').value+' km/h'
 manual.onchange=()=>{hillEffort(null);demoSteer.configure()}
 $('play').onclick=async()=>{
 if(running){running=false;demoSteer.release();hillEffort(null);return}
 if(!manual.checked&&!steering.active){
 $('play').disabled=true
 const ok=await steering.start()
 $('play').disabled=false
 if(!ok){$('settings').showModal();return}
 }
 running=onRide
 }
 function reset(){
 demoSteer.release()
 hillEffort(null)
 if(bike){bike.hillOverride=false;bike.hillHold=null}
 running=false
 if(!duration.checkValidity()){
 duration.value=clamp(Math.round(Number(duration.value)||15),1,180)
 }
 r=newRace(+difficulty.value,+duration.value,+course.value,+$('riderCount').value)
 dots.forEach((dot,i)=>dot.hidden=i>r.rivals.length)
 $('fieldSize').textContent=r.rivals.length+1
 $('riderCount').disabled=false
 $('fieldHint').hidden=true
 nextMap=0
 particles=[];lastBurst=0
 ctx.clearRect(0,0,party.width,party.height)
 $('result').hidden=true;$('play').hidden=false
 $('targetText').textContent=courses[r.level][2]?'Hills':'Flat'
 $('grade').hidden=!courses[r.level][2]
 difficulty.disabled=duration.disabled=course.disabled=false
 }
 $("riderCount").addEventListener("change",reset)
 difficulty.onchange=course.onchange=duration.onchange=reset
 $('again').onclick=reset
 $('restart').onclick=()=>{
 demoSteer.release()
 if(gravel){running=false;expedition.reset();return}
 reset()
 }
 reset()
 function finish(){
 running=false
 $('play').hidden=true;$('result').hidden=false
 $('placing').textContent=['','1st place','2nd place','3rd place'][r.place]||r.place+'th place'
 const seconds=Math.round(r.seconds)
 $('summary').textContent=clock(seconds)+' · '+(r.d/1000).toFixed(2)+' km · '+r.greens+' of '+r.gate+' green gates · '+r.bottles+' bottles · '+r.discoveries.size+' landmarks. Bike training continues independently.'
 }
 function loop(now){
 if(!onRide)return
 const dt=Math.max(0,Math.min(1,(now-last)/1000))
 last=now
 if($('settings').open||document.hidden){demoSteer.release();hillEffort(null);frame=requestAnimationFrame(loop);return}
 const power=!demo&&bike&&fresh('power')?data.power:null
 const live=Number.isFinite(power)
 const drive=manual.checked?+$('pace').value:live?Math.min(65,speedFor(power)):0
 if(!manual.checked&&!steering.active&&running)running=false
 const ready=manual.checked||steering.active&&steering.tracked
 const lean=demoSteer.read()
 if(gravel){
   expedition.frame({dt,running,ready,lean,power,live,manual:manual.checked,pace:+$('pace').value,ride,firstPerson,clock})
   frame=requestAnimationFrame(loop);return
 }
 const active=running&&ready&&(manual.checked||live&&bike.session!=='Paused'&&bike.session!=='Stopped')&&(r.seconds>0||drive>0)
 if(active){
 difficulty.disabled=duration.disabled=course.disabled=true
 $('riderCount').disabled=true
 $('fieldHint').hidden=false
 const steps=Math.max(1,Math.ceil(dt*60))
 for(let i=0;i<steps;i++)raceStep(r,dt/steps,drive,lean,!manual.checked&&fresh('cadence')?data.cadence:null)
 if(r.finish)finish()
 }
 $('play').textContent=running?'Pause race':!manual.checked&&!steering.active?'Enable camera':r.seconds?'Resume race':'Start race'
 const grade=gradient(r.d)
 hillEffort(active&&!r.finish&&!manual.checked&&courses[r.level][2]?hillOffset(grade):null)
 showHill(grade)
 mapPack(now)
 ride.render(r,firstPerson);confetti(dt)
 $('drive').textContent=manual.checked?'Demo':live?Math.round(power)+' W':'— W'
 $('km').textContent=(r.d/1000).toFixed(2)+' km'
 $('remaining').textContent=clock(Math.max(0,Math.ceil(r.duration-r.seconds-1e-7)))
 $('kph').textContent=active||r.finish?r.speed.toFixed(1):'0'
 $('rank').textContent=r.place
 $('progress').style.width=r.seconds/r.duration*100+'%'
 $('goal').textContent='Gate · '+r.target.toFixed(1)+' km/h'
 $('goal').style.color=gateColor(r.speed/r.target)
 $('bonus').textContent=r.boost>0?'Boost '+r.boost.toFixed(1)+' s':r.greens+' / '+r.gate+' green'
 const junction=section(r.d),stage=r.d-junction.split
 const shortcut=junction.names[0]+' +'+junction.bonus+'%'
 const drinks=junction.names[1]+' ×'+junction.count+' H₂O'
 const choice=junction.fast<0?[shortcut,drinks]:[drinks,shortcut]
 const flash=r.seconds<r.until
 const note=r.finish?'':!manual.checked&&!steering.active?'Enable camera to steer':!ready?'Lean gently left and right':!running?r.seconds?'Race paused':'Ready to race':!manual.checked&&!live?'Waiting for bike watts · or choose Demo speed':!manual.checked&&['Paused','Stopped'].includes(bike.session)?'Start bike training to continue':flash?r.banner:drive===0?(manual.checked?'Increase demo speed':'Pedal to move'):stage> -52&&stage<0?'← '+choice[0]+'   /   '+choice[1]+' →':gapAt(r.d)>0&&stage<18?choice[r.x<0?0:1]:''
 $('gameNote').style.color=flash&&running?r.tint:'white'
 $('gameNote').textContent=note;$('gameNote').hidden=!note
 frame=requestAnimationFrame(loop)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hillEffort(null);last=performance.now()})
 if(location.hash==='#ride'||location.hash==='#gravel')screen(true,location.hash==='#gravel')
})()
