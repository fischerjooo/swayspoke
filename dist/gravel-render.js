'use strict'
// Ground is streamed in 32 m cells. Normals and wheel contact share a height field.
function createGravelGround(T,scene,world){
 const tiles=new Map()
 const N=512,pixels=new Uint8Array(N*N*4)
 for(let i=0;i<N*N;i++){
   const v=world.hash(i,41),j=i*4
   pixels[j]=v*255;pixels[j+1]=world.hash(i,44)*255;pixels[j+2]=128;pixels[j+3]=255
 }
 // Irregular lit stones in a seamless packed surface texture.
 for(let k=0;k<2650;k++){
   const cx=Math.floor(N*world.hash(k,52)),cy=Math.floor(N*world.hash(k,53))
   const a=1+5*world.hash(k,54)**3,b=a*(.52+.65*world.hash(k,55))
   for(let x=-7;x<=7;x++)for(let y=-7;y<=7;y++){
     const rad=(x/a)**2+(y/b)**2
     if(rad>1)continue
     const j=4*(((cy+y+N)%N)*N+(cx+x+N)%N)
     pixels[j+2]=Math.min(255,Math.max(0,116+100*world.hash(k,56)-59*x/a+62*y/b-rad*36))
   }
 }
 const tex=new T.DataTexture(pixels,N,N)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const material=new T.ShaderMaterial({
   uniforms:{grain:{value:tex},bike:{value:new T.Vector4()},riderShade:{value:new T.Vector3()},bodyShade:{value:new T.Vector4()}},
   transparent:true,
   vertexShader:`
    attribute vec4 info;
    varying vec4 v;
    varying vec3 p,n;
    void main(){p=position;n=normal;v=info;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    varying vec4 v;
    varying vec3 p,n;
    uniform sampler2D grain;
    uniform vec4 bike;
    uniform vec3 riderShade;
    uniform vec4 bodyShade;
    // Ground shading follows both contact patches across banks and crests.
    float softOval(vec2 q,vec2 size){
      vec2 uv=q/size;
      return 1.-smoothstep(.0,1.,dot(uv,uv));
    }
    void main(){
      vec2 uv=p.xz;
      vec3 fine=texture2D(grain,uv*.156).rgb;
      vec3 grit=texture2D(grain,uv*.043).rgb;
      vec3 broad=texture2D(grain,uv*.00092).rgb;
      vec3 region=texture2D(grain,uv*.00021).rgb;
      float stone=(fine.b-.5)*.81+(grit.b-.49)*.63;
      float distanceFromEdge=v.x+(grit.g-.5)*.28+(broad.g-.5)*.54;
      float soil=1.-smoothstep(-.30,.3,distanceFromEdge);
      float rut=abs(v.y-.51+.085*broad.r+.022*grit.g);
      float fan=smoothstep(.22,.67,broad.g*.46+region.g*.44+grit.r*.1)*v.z;
      vec3 earth=mix(vec3(.48,.335,.215),vec3(.86,.696,.49),.25+region.g*.38+broad.r*.34);
      earth=mix(earth,vec3(.55,.494,.434),v.z*.74);
      earth-=.07*(1.-smoothstep(.014,.089,rut));
      earth+=.036*(1.-smoothstep(.0,.038,abs(rut-.1)));
      earth+=.07*(1.-smoothstep(.06,.24,rut))-.08*smoothstep(.64,1.,v.y);
      vec3 grass=mix(vec3(.27,.355,.164),vec3(.71,.675,.319),region.r*.73+broad.r*.26);
      grass=mix(grass,vec3(.21,.32,.201),v.w*.68);
      float cliff=smoothstep(.08,.38,1.-normalize(n).y);
      grass=mix(grass,vec3(.389,.392,.388),min(1.,cliff+v.z*.90));
      grass+=fan*(.11+.23*(grit.r-.5)+.37*stone);
      grass-=v.z*.08*(1.-smoothstep(.08,.27,abs(.52-region.r+.21*broad.g)));
      vec3 color=mix(grass,earth,soil);
      float shade=.66+.46*max(0.,dot(normalize(n),normalize(vec3(-.72,.8,-.52))));
      color*=shade*(.80+.19*grit.r+.16*fine.g+.12*broad.b+stone*(.62+soil*.6));
      float dist=length(cameraPosition-p);
      vec2 delta=p.xz-bike.xy;
      if(dot(delta,delta)<14.){
        vec2 local=vec2(dot(delta,vec2(-bike.w,bike.z)),dot(delta,bike.zw));
        float body=softOval(local,vec2(.55,1.42));
        float tyre=softOval(vec2(local.x,abs(local.y)-.58),vec2(.15,.43));
        float person=softOval(delta-riderShade.xy,vec2(.51,.58));
        float frame=softOval(local-vec2(dot(riderShade.xy,vec2(-bike.w,bike.z)),dot(riderShade.xy,bike.zw))*.39,vec2(.32,1.06));
        color*=1.-min(.68,.32*body+.39*tyre+.25*max(person,frame))*riderShade.z;
      }
      if(bodyShade.w>0.){
        vec2 q=p.xz-bodyShade.xy;
        color*=1.-.49*softOval(q,vec2(.79,.77))*bodyShade.w;
      }
      gl_FragColor=vec4(mix(color,vec3(.706,.745,.764),smoothstep(32.,146.,dist)),1.-smoothstep(107.,143.,dist));
    }`
 })
 function tile(ix,is,res){
   const geo=new T.BufferGeometry(),verts=[],attrs=[],tri=[]
   for(let j=0;j<=res;j++)for(let i=0;i<=res;i++){
     const x=ix*32+i*32/res,s=is*32+j*32/res,t=world.trail(x,s)
     const b=world.biome(x,s)
     verts.push(x,world.height(x,s,t),-s)
     attrs.push(t.edge,t.distance/t.width,b===2?1:0,b===1?1:0)
     const k=j*(res+1)+i
     if(i<res&&j<res)tri.push(k,k+1,k+res+1,k+1,k+res+2,k+res+1)
   }
   const topCount=tri.length
   // Overlap fine and coarse tile edges to cover T junctions.
   for(const [first,step] of [[0,1],[res,res+1],[res*(res+2),-1],[res*(res+1),-res-1]]){
     for(let i=0;i<=res;i++){
       const k=first+i*step,l=verts.length/3
       verts.push(verts[3*k],verts[3*k+1]-2,verts[3*k+2])
       attrs.push(...attrs.slice(4*k,4*k+4))
       if(i)tri.push(k-step,l-1,k,k,l-1,l)
     }
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
   geo.setAttribute('info',new T.Float32BufferAttribute(attrs,4))
   geo.setIndex(tri.slice(0,topCount));geo.computeVertexNormals();geo.setIndex(tri)
   const obj=new T.Mesh(geo,material)
   obj.renderOrder=-5
   scene.add(obj)
   return obj
 }
 // A small hysteresis prevents repeated rebuilds when following a cell edge.
 // Keep the old level of detail until its replacement is available.
 let lastX,lastS,queue=[]
 return function update(r){
   const fx=Math.sin(r.yaw),fs=Math.cos(r.yaw)
   material.uniforms.bike.value.set(r.x,-r.s,fx,-fs)
   const air=Math.max(0,r.y-world.height(r.x,r.s))
   material.uniforms.riderShade.value.set(.94+fs*r.roll,.54+fx*r.roll,1/(1+air*1.35))
   const shade=material.uniforms.bodyShade.value
   if(r.crash){
     const {front,rear,chest,pelvis}=r.crash.points
     const x=(chest.x+pelvis.x)*.5,s=(chest.s+pelvis.s)*.5
     const lift=Math.max(0,pelvis.y-world.height(x,s)-.2)
     shade.set(x,-s,0,1/(1+lift*1.7))
     const u=front.x-rear.x,v=front.s-rear.s,length=Math.hypot(u,v)||1
     material.uniforms.bike.value.set((front.x+rear.x)*.5,-(front.s+rear.s)*.5,u/length,-v/length)
     material.uniforms.riderShade.value.set(.08,.04,.48)
   }else shade.w=0
   const cell=(n,last)=>Math.abs(n-(last+.5)*32)<20?last:Math.floor(n/32)
   const x=cell(r.x,lastX),s=cell(r.s,lastS)
   const initial=lastX==null
   if(x!==lastX||s!==lastS){
     lastX=x;lastS=s
     const keep=new Set()
     queue=[]
     for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
       const distance=Math.max(Math.abs(i),Math.abs(j))
       if(i*i+j*j>33)continue
       const res=distance<=1?64:distance===2?32:distance===3?16:8
       const key=[x+i,s+j].join('/')
       keep.add(key)
       if(tiles.get(key)?.res!==res)queue.push({key,res,i:x+i,j:s+j})
     }
     queue.sort((a,b)=>b.res-a.res)
     for(const [key,{obj}] of tiles)if(!keep.has(key)){
       obj.geometry.dispose();scene.remove(obj);tiles.delete(key)
     }
   }
   const start=performance.now()
   while(queue.length){
     const {key,res,i,j}=queue.shift(),old=tiles.get(key)
     if(old){old.obj.geometry.dispose();scene.remove(old.obj)}
     tiles.set(key,{obj:tile(i,j,res),res})
     if(!initial&&performance.now()-start>2.5)break
   }
 }
}

// A short wake of grit. Emit only from a moving rear contact patch, with
// more dust when the tyre slides. The particles stay behind as the bike turns.
function createGravelDust(T,scene,world){
 const limit=40,particles=[],geometry=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(limit*3),3)
 const weight=new T.BufferAttribute(new Float32Array(limit),1)
 geometry.setAttribute('position',positions);geometry.setAttribute('weight',weight)
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`
    attribute float weight;
    varying float density;
    void main(){
      density=weight;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=clamp(34./gl_Position.w,1.,38.);
    }`,
   fragmentShader:`
    varying float density;
    void main(){
      float radial=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.9,.77,.59,density*(1.-smoothstep(.0,.5,radial)));
    }`
 })
 const wake=new T.Points(geometry,material)
 wake.frustumCulled=false;wake.renderOrder=3;scene.add(wake)
 let last=0,id=0,emit=0,impact=null
 return function(r,first){
   const dt=Math.max(0,Math.min(.1,r.seconds-last));last=r.seconds
   wake.visible=!first
   if(first){particles.length=0;return}
   if(r.crash&&r.crash!==impact){
     impact=r.crash
     for(let i=0;i<26&&particles.length<limit;i++){
       const angle=world.hash(++id,45)*Math.PI*2,speed=.6+world.hash(id,46)*1.6
       particles.push({x:r.x,z:-r.s,y:r.y+.14,vx:speed*Math.sin(angle),vz:speed*Math.cos(angle),
         vy:1.55*world.hash(id,12),t:0,alpha:.31})
     }
   }
   const strength=Math.min(1,r.speed*.13)*(.32+r.surface.rough*.6+r.slip+r.braking)
   if(r.rearContact&&r.speed>1)emit+=dt*strength*66
   const fx=Math.sin(r.yaw),fs=Math.cos(r.yaw)
   while(emit>=1&&particles.length<limit){
     emit--;id++
     const v=world.hash(id,5)*2-1
     particles.push({x:r.x-.6*fx,z:-r.s+.6*fs,y:r.rear.ground+.04,
       vx:v*fs-fx*.46,vy:.32+.84*world.hash(id,6),vz:v*fx+fs*.46,t:0,alpha:strength*.27})
   }
   emit%=1
   let count=0
   for(const p of particles){
     p.t+=dt
     if(p.t>.52)continue
     p.vy-=dt*2.7
     p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz
     positions.setXYZ(count,p.x,p.y,p.z)
     weight.setX(count,p.alpha*(1.-p.t/.52))
     particles[count++]=p
   }
   particles.length=count;geometry.setDrawRange(0,count)
   positions.needsUpdate=weight.needsUpdate=true
 }
}

function createGravelView(T,renderer,world){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.045,850)
 scene.fog=new T.Fog(0xabb9c5,38,151)
 const light=new T.DirectionalLight(0xffdfae,2.16)
 light.position.set(-65,60,-38)
 scene.add(light,new T.HemisphereLight(0xfff2e4,0xa39e91,1.66))
 const sky=createGravelSky(T,scene),ground=createGravelGround(T,scene,world)
 const dust=createGravelDust(T,scene,world)
 const rider=createGravelRider(T,scene),flora=createGravelFlora(T,scene,world)
 const {sin,cos,max,min,exp}=Math
 let yaw=0,y=0,pitch=0,previous=null,mode=null,fall=null,side=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const focus=new T.Vector3()
 // Pick a clear side of the impact, avoiding trunks or rocks along the sight line.
 function vantage(r){
   let best=Infinity,angle=0
   const obstacles=world.obstacles(r.x,r.s)
   for(const a of [-1.12,1.12,-.7,.7,-1.56,1.56,-.32,.32,0]){
     const fx=sin(r.yaw+a),fs=cos(r.yaw+a)
     let score=Math.abs(Math.abs(a)-1.12)*.5
     for(const o of obstacles){
       const x=r.x-o.x,s=r.s-o.s,d=x*fx+s*fs
       if(d<0||d>5+o.radius)continue
       const margin=Math.abs(x*fs-s*fx)-o.radius
       if(margin<.75&&o.height>.6+d*.36)score+=.75-margin
     }
     score+=.45*Math.max(0,world.height(r.x-4*fx,r.s-4*fs)-r.y-1)
     if(score<best){best=score;angle=a}
   }
   return angle
 }
 function trackFall(r,dt){
   const c=r.crash,{pelvis,chest,front,rear}=c.points
   const begin=c!==fall
   if(begin){fall=c;side=vantage(r)}
   const spread=Math.hypot(pelvis.x-front.x,pelvis.s-front.s)
   const x=.36*(chest.x+pelvis.x)+.14*(front.x+rear.x)
   const s=.36*(chest.s+pelvis.s)+.14*(front.s+rear.s)
   const target=.34*(chest.y+pelvis.y)+.16*(front.y+rear.y)+.14
   const t=begin?1:1-exp(-Math.min(.5,dt)*13)
   focus.x+=(x-focus.x)*t;focus.y+=(target-focus.y)*t;focus.z+=(-s-focus.z)*t
   const pull=reduced?1:1-exp(-3.6*c.time)
   const angle=r.yaw+side*(.35+.65*pull)
   const d=3.08+min(5.5,spread*(camera.aspect<1?.89:.39))+.38*pull
   const cx=focus.x-sin(angle)*d,cs=-focus.z-cos(angle)*d
   const elevation=max(world.height(cx,cs)+1.15,focus.y+1.04+pull*1.32+spread*.18)
   camera.position.set(cx,elevation,-cs)
   camera.lookAt(focus)
 }
 return {
   render(r,dt,first,w,h){
     ground(r);flora(r);rider.update(r,dt,first);dust(r,first)
     const reset=r!==previous||first!==mode||!!fall!==!!r.crash
     if(reset||camera.aspect!==w/h){
       camera.aspect=w/h;camera.fov=first?(w<h?83:68):(w<h?72:56)
       camera.updateProjectionMatrix()
     }
     previous=r;mode=first
     if(r.crash){
       trackFall(r,dt)
       sky(camera,r.seconds);renderer.render(scene,camera)
       return
     }
     fall=null
     const follow=reset?1:1-exp(-dt*(first?12:6.5))
     const diff=r.yaw-yaw
     yaw+=Math.atan2(sin(diff),cos(diff))*follow
     pitch+=(r.pitch-pitch)*(reset?1:1-exp(-dt*5.5))
     y+=(r.y-y)*(reset?1:1-exp(-dt*15))
     const fx=sin(yaw),fs=cos(yaw)
     let distance=first?-.19:(w<h?4.65:4.15)+min(.5,r.speed*.035)
     // Pull forward if the camera is about to pass through a tree or a cliff.
     if(!first){
       for(const o of world.obstacles(r.x,r.s)){
         const dx=r.x-o.x,ds=r.s-o.s,depth=dx*fx+ds*fs
         if(depth<1||depth>distance+o.radius)continue
         if(Math.abs(dx*fs-ds*fx)<o.radius+.56&&o.height>1.3)distance=max(1.35,min(distance,depth-o.radius-.45))
       }
     }
     const cx=r.x-fx*distance,cs=r.s-fs*distance
     const eye=max(world.height(cx,cs)+1.16,y+(first?1.57:2.08)-pitch*distance*.74)
     camera.position.set(cx,eye,-cs)
     // The fork compresses under braking, the rider leans into the turn.
     const dip=reduced?0:(r.braking*.028+r.impact*.013+r.compression*.17)
     const tilt=(first?.118:.142)+dip*(first?1:.36)
     const lead=(reduced?0:r.yawRate)*(first?.83:.55)
     camera.lookAt(cx+fx*8+fs*lead,eye+8*(pitch*.60-tilt),-cs-fs*8+fx*lead)
     camera.rotateZ(-r.roll*(first?.23:.06))
     sky(camera,r.seconds)
     renderer.render(scene,camera)
   },
   dispose(){
     const resources=new Set()
     scene.traverse(o=>{
       if(o.isInstancedMesh)resources.add(o)
       if(o.geometry)resources.add(o.geometry)
       if(o.material){
         resources.add(o.material)
         if(o.material.map)resources.add(o.material.map)
         for(const u of Object.values(o.material.uniforms||{}))if(u.value?.isTexture)resources.add(u.value)
       }
     })
     for(const obj of resources)obj.dispose()
   }
 }
}
