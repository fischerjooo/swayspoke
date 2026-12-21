'use strict'
// A moving window of planted 32 m cells. Collidable trunks and rocks share
// coordinates with the riding model. The small verge details are decorative.
function createGravelFlora(T,scene,world){
 const {PI,sin,cos,floor}=Math
 const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const canvas=(w,h,options)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',options)}
 function map(g){
   const texture=new T.CanvasTexture(g.canvas)
   texture.colorSpace=T.SRGBColorSpace
   texture.anisotropy=2
   return texture
 }
 // Paint layered sprays of needles from the shaded branch cores out to
 // sunlit tips. Three intersecting canopies share one textured geometry.
 function fir(gold){
   const rand=random(gold?721:47),g=canvas(384,1024)
   const colors=gold?['#6d411e','#996125','#bf812e','#eaaa3e','#ffda6d']:['#122e29','#1a4336','#27543d','#477347','#87a95b']
   function line(x,y,u,v,size,color){
     g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=size;g.stroke()
   }
   line(192,15,192,880,5,'#433829')
   for(let j=0;j<137;j++){
     const y=897-j*6.45,t=y/920
     const dir=rand()>.5?1:-1
     const level=.79+.2*cos(t*PI*23)
     const span=dir*(5+166*Math.pow(t,.96))*(.51+.49*rand())*level
     const fall=(8+52*t)*(.22+rand())-11
     const tone=rand()*.82+.48*(1-t)+.37*sin(t*PI*23)
     line(192,y,192+span,y+fall,2,'#303d2a')
     for(let k=0;k<26;k++){
       const f=k/26,x=192+span*f,v=y+fall*f+sin(PI*f)*13*t
       const len=(3+19*t+rand()*12)*(1.2-.55*f)
       const u=x+len*dir*(.65+rand()),w=v+len*(rand()*1.7-.64-f*.32)
       const idx=Math.max(0,Math.min(3,floor(tone+rand()*1.9+f*.85)))
       line(x,v,u,w,3+3*t,colors[idx])
       for(let n=0;n<6;n++){
         const q=rand(),a=x+(u-x)*q,b=v+(w-v)*q
         line(a,b,a+dir*(2+rand()*10),b-7+rand()*16,1.8,colors[rand()<.19?idx+1:idx])
       }
     }
   }
   const geom=new T.BufferGeometry(),pts=[],uv=[],rgb=[]
   for(let i=0;i<3;i++){
     const x=.5*cos(i*PI/3),z=.5*sin(i*PI/3)
     // Overlap the two halves of each spray to cover the trunk. Stagger
     // branch levels to break up silhouettes from oblique viewing angles.
     for(const side of [-1,1]){
       const y=(i*2+side)*.017
       for(const [a,b] of [[-.17,0],[1,0],[1,1],[-.17,0],[1,1],[-.17,1]]){
         const v=(.58+.39*a+.51*b)*(side<0?1.13:.94)
         pts.push(a*x*side,b+y*(1-b),a*z*side)
         uv.push(.5+.5*side*a,b)
         rgb.push(v,v,v)
       }
     }
   }
   geom.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   return [geom,new T.MeshBasicMaterial({map:map(g),alphaTest:.39,side:T.DoubleSide,vertexColors:true})]
 }
 function clump(){
   const rand=random(3287),geometry=new T.BufferGeometry(),pos=[],rgb=[]
   for(let i=0;i<11;i++){
     const angle=i*2.39,x=sin(angle),z=cos(angle),h=.38+rand()*.65
     const a=x*rand()*.42,b=z*rand()*.42
     pos.push(a-z*.053,-.08,b+x*.053,a+z*.053,-.08,b-x*.053,a+x*.31,h,b+z*.31)
     rgb.push(.34,.32,.28,.45,.52,.33,1,.97,.72)
   }
   geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   return geometry
 }
 function granite(){
   const rock=new T.IcosahedronGeometry(1,1),p=rock.attributes.position
   const colors=[]
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     const edge=1.02+.13*sin(14*x+12*y+5*z)
     p.setXYZ(i,x*edge+z*.18,Math.min(.8,y*edge*.95)-x*.18,z*edge)
     const v=.77+.13*sin(15*y+5*x)+.13*y
     colors.push(v,v,v*.97)
   }
   rock.computeVertexNormals()
   rock.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   return rock
 }
 function strata(){
   const r=random(547),ctx=canvas(256,256),grain=ctx.createImageData(256,256)
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
     const i=4*(y*256+x),a=2*PI*x/256
     const band=y*.53+1.6*sin(a*3)+.58*sin(a*7)+.33*sin(a*21)+1.2*r()
     const v=224+26*r()+10*sin(a*4-y*.14)+8*cos(2*band)-34*Math.pow(Math.max(0,cos(band)),8)
     grain.data[i]=v;grain.data[i+1]=v;grain.data[i+2]=v;grain.data[i+3]=255
   }
   ctx.putImageData(grain,0,0)
   return map(ctx)
 }
 // Jagged fins of fractured rock. Keep each split face flat, with dark
 // seams at the ledges and pale weathered stone at exposed upper edges.
 function crag(){
   const geom=new T.BufferGeometry(),pts=[],uv=[],rgb=[]
   const rand=random(847),rings=[],sides=8
   for(const [h,r,tint] of [[-.61,1.15,.42],[.15,1,.62],[.45,.82,.91],[.49,.71,.67],[.76,.64,.92],[.82,.47,.74],[.98,.31,1.12]]){
     const ring=[]
     for(let i=0;i<sides;i++){
       const a=2*PI*i/sides+.12*sin(3*i)
       const radius=r*(.87+.22*rand()+.17*sin(i*2.7))
       const x=cos(a)*radius,z=sin(a)*radius
       const y=h-.085*x+.028*z+(rand()-.5)*(h>.9?.18:.094)
       ring.push([x+y*.22,y,z-y*.13,tint*(.81+.35*rand())])
     }
     rings.push(ring)
   }
   function vert([x,y,z,t],u){
     pts.push(x,y,z);uv.push(u/sides,y*.88+.085)
     rgb.push(t*.96,t*.98,t*(y<.3?1.06:.97))
   }
   for(let i=0;i<sides;i++){
     const n=(i+1)%sides
     for(let j=1;j<rings.length;j++){
       const p=rings[j-1],q=rings[j]
       vert(p[i],i);vert(q[i],i);vert(p[n],i+1)
       vert(p[n],i+1);vert(q[i],i);vert(q[n],i+1)
     }
     const top=rings[rings.length-1]
     vert(top[i],i);vert([.24,1.02,-.16,1.13],i+.5);vert(top[n],i+1)
   }
   geom.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   geom.computeVertexNormals()
   return geom
 }
 function faceTexture(){
   const r=random(641),g=canvas(512,512,{willReadFrequently:true})
   // Sedimentary bands broken by branching, mostly vertical joints.
   const img=g.createImageData(512,512)
   for(let x=0;x<512;x++){
     const a=PI*x/256,tilt=9*sin(a*3)+5*cos(a*7)+2.5*sin(a*16)+1.2*r()
     const vertical=12*sin(12*a)+5*cos(31*a)+8*r()
     for(let y=0;y<512;y++){
       const i=(y*512+x)*4,t=tilt+y
       const seam=Math.max(0,cos(t*.14))**12
       const v=203+55*(r()-.5)+vertical+11*cos(t*.27)+14*sin(t*.06)+24*seam
       img.data[i]=v+7*seam;img.data[i+1]=v;img.data[i+2]=v-10*seam;img.data[i+3]=255
     }
   }
   g.putImageData(img,0,0)
   for(let n=0;n<340;n++){
     let x=512*r(),y=512*r()-64
     const slope=(r()-.47)*.76,steps=2+18*r()**3
     g.lineWidth=.35+1.85*r();g.beginPath();g.moveTo(x,y)
     for(let k=0;k<steps;k++){
       x+=slope*7+(r()-.5)*8;y+=r()*14
       g.lineTo(x,y)
     }
     g.strokeStyle='rgba(20,19,21,.29)';g.stroke()
     g.translate(-1.5,0);g.strokeStyle='rgba(255,244,227,.37)';g.stroke();g.translate(1.5,0)
   }
   return map(g)
 }
 function fragment(){
   const g=new T.OctahedronGeometry(1,0),p=g.attributes.position,rgb=[]
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     p.setXYZ(i,x-y*.33,y+z*.14,z+x*.25)
     const t=.65+y*.35
     rgb.push(t,t,t*.97)
   }
   g.computeVertexNormals()
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   return g
 }
 const g=canvas(96,96),shade=g.createRadialGradient(48,48,3,48,48,47)
 shade.addColorStop(0,'rgba(8,21,30,.50)');shade.addColorStop(.54,'rgba(10,22,32,.28)');shade.addColorStop(1,'rgba(14,32,28,0)')
 g.fillStyle=shade;g.fillRect(0,0,96,96)
 const lambert=()=>new T.MeshLambertMaterial({flatShading:true})
 const assets={
   pine:fir(false),larch:fir(true),
   trunk:[new T.CylinderGeometry(.12,1,1,6,1,true),lambert()],
   stone:[granite(),new T.MeshLambertMaterial({map:strata(),vertexColors:true,flatShading:true})],
   spire:[crag(),new T.MeshLambertMaterial({map:faceTexture(),vertexColors:true,flatShading:true})],
   scree:[fragment(),new T.MeshLambertMaterial({vertexColors:true,flatShading:true})],
   pebble:[new T.IcosahedronGeometry(1,0),lambert()],
   shadow:[new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:map(g),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})],
   grass:[clump(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})],
   blossom:[new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial()],
   timber:[new T.CylinderGeometry(.86,1,1,8),lambert()],
   plank:[new T.BoxGeometry(),lambert()]
 }
 const meshes={},cells=new Map(),tmp=new T.Object3D()
 const meadow=[0xa9ac56,0xb6be6e,0x899648,0x758245,0xc3ac59]
 const forest=[0x4c6434,0x628447,0x728849,0x8e9b55]
 const stoneColors=[0x89887f,0x95968d,0x858585,0xa6937e,0x6d716c]
 const ridgeColors=[0x98928b,0x8c8580,0xa39284,0x7f8186,0xb5aba2]
 const shale=[0x8e8782,0xa59c92,0xb9afa1,0x6c7076,0x797575,0xd1c4b1]
 const flowers=[0xffbc39,0xfffaf0,0x9392ee,0xf29169,0xffdc68]
 const needles=[0xffffff,0xdfebed,0xe8ecce,0xc9d8d1,0xe6f4ff]
 const H=(x,s)=>world.height(x,s)
 function populate(cell,fine){
   const {i,j}=cell,items=fine?cell.fine=[]:cell.coarse=[]
   const rand=random((Math.imul(i,3432918353)^Math.imul(j,461845907))+(fine?135713:284))
   const pick=list=>list[floor(rand()*list.length)]
   function add(asset,c,x,y,s,w,h,d,ry=0,rx=0,rz=0){
     tmp.position.set(x,y,-s);tmp.scale.set(w,h,d)
     tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix()
     items.push([asset,tmp.matrix.clone(),new T.Color(c)])
   }
   // Fit short patches of filtered shade to the slope instead of projecting
   // a single long, flat decal through the hillside.
   function shadePatch(x,s,w,d){
     const y=H(x,s),along=(H(x+.43,s-.26)-H(x-.43,s+.26))
     const across=H(x+.26,s+.43)-H(x-.26,s-.43)
     add('shadow',0xffffff,x,y+.055,s,w,1,d,-.545,Math.atan(across),Math.atan(along))
   }
   function spireCluster(o){
     const {x,s,radius:r,height:h}=o,y=H(x,s)
     const next=random(floor(o.seed*4294967296)),yaw=next()*PI*2
     const dip=next()*.22-.11,stone=()=>ridgeColors[floor(next()*ridgeColors.length)]
     if(!fine)add('spire',stone(),x,y,s,r*.86,h,r*.78,yaw,0,dip)
     // Keep the main profile to the fog limit. The smaller splinters at
     // the foot of the crag share the detail radius of the scree.
     for(let m=fine?2:0;m<(fine?5:2);m++){
       const angle=yaw+m*PI*.8,dx=cos(angle)*r*.59,ds=sin(angle)*r*.59
       const scale=.33+.22*next(),rise=m===0?.65+.21*next():m===1?.44+.16*next():.22+.12*next()
       const foot=Math.min(y+h*.19,H(x+dx,s+ds))
       add('spire',stone(),x+dx,foot,s+ds,r*scale,h*rise,r*(scale+.05),yaw+next()*.78,0,dip+.07-next()*.14)
     }
   }
   if(!fine){
     for(const o of world.objects(i,j)){
       const {x,s,radius:r,height:h}=o,y=H(x,s),yaw=rand()*PI*2
       if(o.kind==='pine'){
         const gold=world.biome(x,s)===3&&rand()<.86
         add('trunk',pick([0x4a3626,0x635042,0x3a302a]),x,y+h*.435-.28,s,r,h*.89+.6,r,yaw)
         const spread=h*(.31+.22*rand()),base=.17*rand()
         add(gold?'larch':'pine',pick(needles),x,y+base*h,s,spread,h*(1-base),spread,yaw)
       }else if(o.kind==='spire'){
         spireCluster(o)
       }else{
         add('stone',pick(stoneColors),x,y+h*.28,s,r,h*.74,r*(.75+.3*rand()),yaw,.06,.12)
       }
     }
     return
   }
   function chip(x,s,r){
     const road=world.trail(x,s)
     if(road.edge<r*.82-.13)return
     const h=r*(.28+rand()*.55)
     add('scree',pick(shale),x,world.height(x,s,road)+.18*h,s,r,h,r*(.5+.45*rand()),rand()*PI*2,rand()*.45,rand()*.45-.23)
   }
   for(const o of world.objects(i,j)){
     const {x,s,radius:r,height:h}=o
     if(o.kind==='pine'){
       shadePatch(x,s,2.1,1.7)
       for(let n=0;n<4;n++){
         const a=(.16+n*.206)*h
         shadePatch(x+a*.87,s-a*.52,h*.52,h*(.33-n*.058))
       }
     }else{
       shadePatch(x+r*.34,s-r*.2,r*3.47,r*2.6)
       const spire=o.kind==='spire'
       if(spire){
         spireCluster(o)
         shadePatch(x+h*.36,s-h*.21,h*.91,r*2.3)
         shadePatch(x+h*.71,s-h*.42,h*.69,r*1.59)
       }
       if(spire||world.biome(x,s)===2){
         const count=spire?26:5+floor(3*r)
         const fan=rand()*PI*2
         for(let n=0;n<count;n++){
           const a=fan+(rand()-.5)*4.7,d=r*(.88+.67*rand())+.72*rand()
           chip(x+cos(a)*d,s+sin(a)*d,.055+(spire?.39:.24)*rand()**1.5)
         }
       }
     }
   }
   const local=world.biome(i*32+16,j*32+16)
   if(local===2){
     // Fans of shale gather along the edges of the track. Use the actual
     // perpendicular distance to keep the narrowest singletrack clear.
     for(let n=0;n<14;n++){
       const s=j*32+rand()*32,t=world.trail(i*32+rand()*32,s)
       const side=rand()<.5?-1:1,dist=Math.sqrt(1+t.dx*t.dx)
       const center=t.x+side*(t.width+.15+rand()**2*2.1)*dist
       if(floor(center/32)!==i)continue
       for(let m=0;m<13;m++){
         const u=(rand()-.5)*4
         chip(center+t.dx*u+(rand()-.5)*1.12,s+u,.035+.20*rand()**2)
       }
     }
   }
   const density=[84,61,24,76][local]||60
   for(let k=0;k<density;k++){
     const s=j*32+rand()*32
     let x=i*32+rand()*32
     const road=world.trail(x,s)
     if(k%3===0){
       const target=road.x+(rand()>.5?1:-1)*(road.width+.15+rand()*1.55)
       if(floor(target/32)===i)x=target
     }
     const gap=k%3===0?world.trail(x,s).edge:road.edge
     const y=H(x,s)
     if(gap<.15||rand()<.17){
       const size=gap<.15?.027+rand()*.039:.08+rand()*.23
       add('pebble',pick(stoneColors),x,y,s,size,size*.6,size*.75,rand()*6)
       continue
     }
     const c=pick(local===1?forest:meadow),scale=.14+rand()*.32
     add('grass',c,x,y-.02,s,scale,scale,scale,6*rand())
     // Close to a trail, small masses of overlapping blades read as a
     // continuous verge while leaving space for the exposed road surface.
     if(gap<3&&local!==2){
       for(let n=0;n<4;n++){
         const u=x+rand()*.63-.315,v=s+rand()*.77-.385,z=scale*(.48+.65*rand())
         add('grass',pick(local===1?forest:meadow),u,H(u,v)-.025,v,z,z,z,6*rand())
       }
     }
     if(local!==2&&rand()<.19){
       const color=pick(flowers)
       for(let n=0;n<4;n++){
         const a=x+rand()*.42-.21,b=s+rand()*.42-.21,h=scale*(.46+.47*rand())
         add('plank',0x7d993f,a,y+h*.5,b,.008,h,.008)
         add('blossom',color,a,y+h,b,.034,.021,.034,rand()*3)
       }
     }
   }
   // Guide blazes on rough-cut cedar posts. Follow trail yaw, facing both ways.
   const s=j*32+12+rand()*8
   const road=world.trail(i*32+16,s),side=j%2===0?1:-1
   const x=road.x+side*(road.width+.55)
   if(floor(x/32)===i){
     const y=H(x,s),a=-Math.atan(road.dx)
     add('plank',0x7d5634,x,y+.48,s,.106,1.14,.11,a)
     add('plank',0xf3b22d,x,y+.9,s,.113,.139,.118,a)
     add('plank',0xf9eed5,x,y+.78,s,.115,.07,.118,a)
     if(local===2){
       const u=x+side*.68,base=H(u,s)
       for(let k=0;k<4;k++){
         const w=.34-.057*k
         add('stone',pick(ridgeColors),u+.038*sin(k*7),base+.048+k*.123,s,w,.11-.007*k,w*.74,rand()*3)
       }
     }else if(j%3===0){
       const u=x+side*2.6,len=2.1+rand()*1.5
       const y0=H(u,s),y1=H(u,s+len),mid=(y0+y1)/2+.13
       const pitch=Math.atan2(y1-y0,len)-PI/2
       add('timber',0x614227,u,mid,s+len/2,.17,Math.hypot(len,y1-y0),.17,0,pitch)
       add('timber',0xd9a66c,u,y0+.13,s,.143,.026,.143,0,pitch)
     }
   }
 }
 // Pool per-material draw calls across all active tiles, only uploading
 // transforms again after a tile enters or leaves the active radius.
 function rebuild(){
   const sizes={}
   for(const cell of cells.values())for(const batch of [cell.coarse,cell.fine])if(batch)for(const e of batch)sizes[e[0]]=(sizes[e[0]]||0)+1
   for(const [name,asset] of Object.entries(assets)){
     let m=meshes[name]
     const count=sizes[name]||0
     if(!m||m.instanceMatrix.count<count){
       if(m){scene.remove(m);m.dispose()}
       m=meshes[name]=new T.InstancedMesh(asset[0],asset[1],Math.max(32,2**Math.ceil(Math.log2(count+1))))
       m.frustumCulled=false;scene.add(m)
     }
     m.count=0;m.visible=count>0
   }
   for(const cell of cells.values())for(const batch of [cell.coarse,cell.fine])if(batch)for(const [id,matrix,c] of batch){
     const m=meshes[id]
     m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,c)
   }
   for(const m of Object.values(meshes))if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }
 let lastX=Infinity,lastS=Infinity
 return function update(r){
   if(Math.abs(r.x-lastX)<7&&Math.abs(r.s-lastS)<7)return
   lastX=r.x;lastS=r.s
   const a=floor(r.x/32),b=floor(r.s/32)
   let changed=false
   for(const [key,c] of cells){
     const d=Math.hypot(r.x-32*c.i-16,r.s-32*c.j-16)
     if(d>160){cells.delete(key);changed=true}
     else if(c.fine&&d>75){c.fine=null;changed=true}
   }
   for(let i=a-5;i<=a+5;i++)for(let j=b-5;j<=b+5;j++){
     const d=Math.hypot(r.x-32*i-16,r.s-32*j-16)
     if(d>148)continue
     const key=i+','+j
     let c=cells.get(key)
     if(!c){
       c={i,j};cells.set(key,c);populate(c,false);changed=true
     }
     if(d<=65&&!c.fine){populate(c,true);changed=true}
   }
   if(changed)rebuild()
 }
}
