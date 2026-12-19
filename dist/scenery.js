'use strict'
// Roadside scenery is generated once per stretch and released as it passes.
function landscape(T,scene,path,sky,water,sun){
 const {sin,cos,PI}=Math
 const shapes={
 box:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(1),leaf:new T.IcosahedronGeometry(1),
 cone:new T.ConeGeometry(1,1,8),pole:new T.CylinderGeometry(1,1,1,8),
 tower:new T.CylinderGeometry(.68,1,1,12),roof:new T.ConeGeometry(1,1,4),
 oval:new T.SphereGeometry(1,10,7),shadow:new T.CircleGeometry(1,12)
 }
 const matte=new T.MeshLambertMaterial({flatShading:true}),lit=new T.MeshBasicMaterial(),shade=new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false})
 const palettes=[
 [0x9dbc49,0x69aabe,0xffdb9c,0x5ca7dc],[0x5e924c,0x327678,0xc0e5c4,0x529bb4],
 [0x86926d,0x527ca4,0xffdfc1,0x799dd8],[0x987164,0x35556e,0xff9776,0x514784],
 [0xa7ac64,0x519fa6,0xffdfa9,0x689bcc],[0xa4b85c,0x497e98,0xffb899,0x9670be],
 [0xb2cb6a,0x13b7c5,0xffe6c1,0x2989e0],[0x77994c,0x39658a,0xfcb27f,0x62509d]]
 const accents=[0xff6345,0xffcc34,0x14bfcf,0xee4777,0x40cc80,0x785bea,0xfff8d7]
 const chunks=new Map(),tmp=new T.Object3D(),col=new T.Color()
 let active=null,hue=new T.Color(),light=new T.Color(),previous=-1
 const env=new T.Group()
 scene.add(env)
 // Distant ridges, moving clouds and balloons share a slower parallax layer.
 function distant(what,c,x,y,z,w,h,d){
 const m=new T.Mesh(shapes[what],new T.MeshLambertMaterial({color:c,flatShading:true}))
 m.position.set(x,y,z);m.scale.set(w,h,d);env.add(m);return m
 }
 const peaks=[],clouds=[],balloons=[],birds=[]
 for(let i=0;i<36;i++){
 const h=21+noise(i+9)*57,w=30+noise(i+19)*50,x=(i-17)*14,z=-170-noise(i)*71
 const base=distant('cone',[0x415879,0x4c7281,0x70849c][i%3],x,h/2-3,z,w,h,w)
 base.rotation.y=i
 const cap=distant('cone',0xfff9ec,x,h*.895-3,z,w*.217,h*.21,w*.217);cap.rotation.y=i
 peaks.push({base,cap,h,x})
 }
 for(let i=0;i<11;i++){
 const g=new T.Group();env.add(g)
 for(let j=0;j<5;j++)g.add(distant('oval',0xfffaf0,j*4,noise(i*7+j)*3,0,6,2+noise(j*i)*3,4))
 clouds.push(g)
 }
 for(let i=0;i<4;i++){
 const g=new T.Group();env.add(g)
 g.add(distant('oval',accents[i],0,0,0,3.8,4.7,3.8),distant('box',0x77381b,0,-6,0,1.5,1.15,1.5),
 distant('pole',0xffdda1,0,0,0,3.83,.91,3.83))
 for(const x of [-.6,.6])g.add(distant('pole',0x543b32,x,-4.7,0,.065,1.8,.065))
 balloons.push(g)
 }
 for(let i=0;i<7;i++){
 const wings=[-1,1].map(side=>distant('box',0x22384b,0,0,0,1.14,.11,.38))
 birds.push(wings)
 }
 function build(index,type,seed){
 const root=new T.Group(),start=index*30,draws={},spins=[]
 let seq=seed*47+index*337
 const rng=()=>noise(++seq),one=list=>list[Math.floor(rng()*list.length)]
 function item(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,glow=false){
 const key=shape+(glow?'!':'')
 tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix()
 ;(draws[key]??=[]).push([tmp.matrix.clone(),color])
 }
 const box=(...a)=>item('box',...a),pole=(...a)=>item('pole',...a)
 const loc=(d,x)=>path(d)+offset(d,x)
 function shadow(x,z,w,d){item('shadow',0x18202d,x-.3,.026,z,w,d,1,-PI/2)}
 function tree(x,z,s,pine){
 shadow(x,z,s*1.25,s)
 pole(0x6d4234,x,1.3*s,z,.17*s,2.7*s,.17*s)
 if(pine){
 for(let j=0;j<3;j++)item('cone',[0x194f43,0x257255,0x47945b][j],x,(2+j*1.05)*s,z,(1.55-j*.27)*s,2.9*s,(1.55-j*.27)*s)
 }else{
 const color=one(type===7?[0xbc4f2f,0xe29d3a,0xdb6933]:[0x76ad39,0x4e8c43,0xa6c637,0x368552])
 for(let i=0;i<3;i++)item('leaf',color,x+(i-1)*s,(3.4-(i-1)**2*.7)*s,z+(rng()-.5)*s,1.43*s,1.55*s,1.45*s,0,rng()*3)
 }
 }
 function building(x,z,floors){
 const h=2.8*floors,w=5,wall=one([0xffdb9f,0xffaa83,0xd4e3bf,0xfff2d2,0xf0b089]),roof=one([0x954438,0xb5442b,0x304f70])
 shadow(x,z,3.6,3.4)
 box(wall,x,h*.5,z,w,h,5)
 for(const j of [-1,1])box(roof,x+1.36*j,h+.8,z,3.37,.23,5.75,0,0,-j*.55)
 box(0xe4caaa,x-1.6,h+1.2,z+1,.63,2.3,.67)
 box(0x72442c,x,1,z+2.52,1,2.05,.08)
 for(let i=0;i<floors;i++){
 for(const j of [-1,1]){
 const y=1.44+i*2.8
 box(0x28485c,x+j*1.54,y,z+2.52,.88,1.18,.09)
 box(0xffefd3,x+j*1.54,y,z+2.58,.075,1.18,.06)
 for(const k of [-1,1])box(0x356071,x+k*2.51,y,z+j*1.3,.09,1.18,1)
 }
 box(roof,x,i*2.8+.16,z,5.14,.24,5.12)
 }
 }
 function crowd(x,z){
 const clothes=one(accents),skin=one([0x915339,0xcd8763,0xffc891]),h=.88+rng()*.22
 for(const s of [-1,1]){
 box(0x26374d,x+s*.108,h*.33,z,.14,h*.67,.15)
 box(skin,x+s*.28,h*1.26,z,.11,.63,.1,0,0,-s*.55)
 }
 box(clothes,x,h*.95,z,.43,h*.64,.31)
 item('oval',skin,x,h*1.45,z,.19,.23,.19)
 item('oval',0x462e25,x,h*1.57,z,.21,.13,.21)
 if(rng()<.36){
 pole(0xe7dcb2,x+.41,h*1.87,z,.026,1.02,.026)
 box(clothes,x+.68,h*2.2,z,.56,.32,.05)
 }
 }
 function mill(x,z){
 item('tower',0xffefcb,x,4.3,z,2.7,8.6,2.7)
 item('cone',0xac3d2c,x,9.7,z,2.55,3,2.55)
 box(0x633721,x,1.35,z+2.5,1.45,2.7,.45)
 const blades=new T.Group()
 blades.position.set(x,7.36,z+2.76)
 const plank=new T.MeshLambertMaterial({color:0x754531}),cloth=new T.MeshLambertMaterial({color:0xffe5a1})
 for(let i=0;i<4;i++){
 const g=new T.Group();g.rotation.z=i*PI/2
 const arm=new T.Mesh(shapes.box,plank);arm.scale.set(.18,5.8,.17);arm.position.y=2.85
 const sail=new T.Mesh(shapes.box,cloth);sail.scale.set(.97,4.23,.1);sail.position.set(.56,3.6,.02)
 g.add(arm,sail);blades.add(g)
 }
 root.add(blades);spins.push(blades)
 }
 function tower(x,z,beacon){
 const h=beacon?14:10
 item('tower',0xe8dbc4,x,h/2,z,2.3,h,2.3)
 for(let i=0;i<3;i++){
 if(beacon)pole(0xe34031,x,2+i*4,z,2.26-i*.19,1.55,2.26-i*.19)
 else box(0x323642,x,i*3+1.9,z+2-i*.19,.46,1.6,.3)
 }
 pole(0x374053,x,h,z,2.42,.54,2.42)
 item('pole',beacon?0xffef95:0xd9c298,x,h+1,z,1.72,1.86,1.72,0,0,0,beacon)
 item('cone',beacon?0xc84338:0x454577,x,h+3.45,z,2.4,beacon?3.5:6,2.4)
 if(!beacon){pole(0x473433,x,h+7,z,.058,2,.058);box(0xe54542,x+1,h+7.5,z,2,.94,.06)}
 }
 // Paired roadside destinations let each branch pass a different landmark.
 function landmark(kind,x,z){
 const cream=0xffe6ab,wood=0x79462a,red=0xc84934
 if(kind===0){
 for(let j=-1;j<=1;j++){
 tree(x,z+j*4,1,false)
 for(let k=0;k<8;k++)item('oval',red,x+sin(k*2)*1.3,3.8+cos(k),z+j*4+cos(k*2),.2,.22,.2)
 }
 }else if(kind===1||kind===3||kind===9){
 for(let j=-1;j<=1;j++){
 const u=z+j*4,c=j?red:0x189386
 for(const side of [-1,1])pole(wood,x+side*1.6,1.35,u,.07,2.7,.07)
 for(let k=-3;k<=3;k++)box(k%2?c:cream,x+k*.55,2.7,u,.56,.27,3.6)
 box(wood,x,.52,u,3.1,1,1.7)
 for(let k=-3;k<=3;k++)item('oval',one(accents),x+k*.41,1.16,u,.24,.25,.6)
 crowd(x, u+1.4)
 }
 }else if(kind===2){
 box(cream,x,6,z,4,12,4)
 for(const dir of [-1,1]){
 box(0x392d33,x,10,z+dir*2.01,2.1,2.8,.1)
 item('tower',0xe8a235,x,10,z+dir*2.16,.83,1.58,.65)
 }
 item('roof',red,x,14,z,3.75,4,3.75,0,PI/4)
 pole(0xf6be56,x,16.3,z,.09,1.9,.09)
 }else if(kind===4){
 for(let j=-2;j<=2;j++)tree(x,z+j*3,1.35+rng(),true)
 }else if(kind===5||kind===7){
 for(let j=-1;j<=1;j++){
 const u=z+j*4
 for(const side of [-1,1])box(j===0?0xea9630:0x149682,x+side*.92,1.1,u,3,.12,3,0,0,-side*.91)
 box(0x393e51,x,.6,u+1.43,1.15,1.26,.11)
 }
 for(let j=0;j<4;j++)crowd(x+1.8,z+j*.92)
 }else if(kind===6){
 pole(0xd5dae1,x,2.6,z,3.6,5.2,3.6)
 item('oval',0xf3f2dd,x,5.2,z,3.6,3.6,3.6)
 pole(0x315572,x,5.3,z,3.75,.52,3.75)
 item('pole',0x1b3951,x,8.1,z+2.6,.65,6,.65,PI/3)
 item('pole',0x7fdaff,x,9.6,z+5.23,.57,.15,.57,PI/3,0,0,true)
 }else if(kind===8){
 box(0xc69b78,x,3,z,4,6,13)
 for(const dir of [-1,1])tower(x,z+dir*6,false)
 }else if(kind===10)tower(x,z,true)
 else{
 for(let j=-2;j<=2;j++)pole(wood,x,1,z+j*2,.13,2.1,.13)
 box(0xe4b878,x,.63,z,4,.28,10)
 for(let j=-1;j<=1;j++){
 pole(cream,x,3.4,z+j*3,.05,6,.05)
 box(one(accents),x+.62,4,z+j*3,1.28,1.86,.06)
 }
 }
 }
 const midpoint=start+15,leg=legAt(midpoint),fork=section(midpoint)
 const destination=Math.floor((fork.split+fork.end)/60)===index
 const summit=leg&&leg.grade===0&&leg.alt>12
 const ridge=leg?.key==='ridge'&&leg.alt>24
 const special=destination||index%6===2
 const town=type===4||type===5
 const tunnel=type===3&&!destination&&Math.sin(index*.92+seed)+.5*Math.cos(index*.36+seed)>-.3
 const grass=palettes[type][0]
 for(let j=0;j<10;j++){
 const d=start+j*3+1.5,z=start-d,x=path(d),gap=gapAt(d)
 for(const side of [-1,1]){
 const coast=type===6&&side===1
 const center=x+side*(gap+4)
 if(ridge&&!destination){
 // Layer foothills and pine crowns down the slopes below the guardrails.
 if(j===5){
 const far=center+side*(58+12*rng())
 item('stone',one([0x415e71,0x597577,0x49676d]),far,-28,z,34,32+18*rng(),32,.1,rng())
 item('stone',0x467766,center+side*27,-20,z,19,17+7*rng(),25,0,rng())
 }
 if(j%2===0){
 const crown=center+side*(10+3*rng())
 item('stone',0x548052,crown,-11,z,6,7+rng()*2,7)
 item('cone',one([0x1f5043,0x326055,0x294938]),crown,-3,z,2.4,6+rng()*6,2.4)
 }
 // Leave the valley open beneath the ridgeline. Keep the verge solid under the rails.
 box(0x887f73,center+side*1.1,-6.1,z,3.8,12,3.7)
 item('stone',0x7d786b,center+side*3,-11,z,4,8+rng()*2,4)
 pole(0xece3c7,center,.36,z,.095,.9,.095)
 const yaw=-Math.atan((loc(d+1,side*4)-loc(d-1,side*4))*.5)
 box(0xc04129,center,.77,z,.13,.16,3.55,0,yaw)
 if(j%3===0)box(0xffe6a3,center,.77,z,.15,.18,.88,0,yaw)
 continue
 }
 if(coast){
 const drop=roadHeight(d)+2
 box(0x877363,center+1,-drop/2-.05,z,2.4,drop,3.6)
 if(destination||special)box(0x97795d,center+4,-drop/2-.05,z,10,drop,3.6)
 }
 if(!coast)box(town?0xd4c4ae:grass,center+side*25,-.61,z,50,1.2,3.07)
 if(tunnel){
 const k=4.78+gap
 box(0x3c465a,x+side*k,2.8,z,.85,6,3.35)
 box(0x637084,x+side*(k-.85),5.18,z,2.32,.66,3.38,0,0,-side*.78)
 box(0x282e43,x,6.03,z,2*k+1.1,.95,3.45)
 box(0x65e7f2,x+side*(k-.455),.69,z,.08,.105,3.2,0,0,0,true)
 if(!(j%2))box(0xffd07e,x+side*2.31,5.52,z,.36,.15,1.88,0,0,0,true)
 continue
 }
 if(special&&(!coast||destination))continue
 if(coast){
 box(0xab6846,center,.39,z,.14,.83,.14)
 box(0xe7ca93,center,.68,z,.14,.15,3.5,0,-Math.atan((loc(d+1,4)-loc(d-1,4))*.5))
 continue
 }
 for(let f=0;f<3&&!town;f++){
 const u=center+side*(.14+rng()*1.27),v=z+rng()*2-1
 item('leaf',one([0xc3cf57,0x7fa442,0x9ec240]),u,.1,v,.21,.25,.19)
 if(type===0||type===1)item('stone',one([0xfff2bf,0xf6c84c,0xff7655,0xc797ff]),u,.31,v,.11,.11,.11)
 }
 if(type===2||type===3){
 const s=1+rng()*3
 item('stone',one([0x82766c,0xab9b8a,0x5b6268]),center+side*(s+1),.2,z,s,s*rng()*2,s,rng(),rng())
 item('stone',0x91867b,center+side*(12+rng()*3),1,z,7,5+rng()*13,7,.2,rng(),.1)
 }
 if(type===1||type===7){
 const s=.68+rng()*1.27
 tree(center+side*(1.9+rng()*2.9),z,s,type===1)
 tree(center+side*(8+rng()*9),z,1+rng()*2,true)
 }
 if(town&&(type===5||index%3===0))for(let k=0;k<3;k++)crowd(center+side*(.46+rng()*.54),z+k*.88)
 if(town&&j%3===0)building(center+side*(5+rng()),z,1+Math.floor(rng()*3))
 if(type===0&&rng()<.22)tree(center+side*3,z,1.15,false)
 if(type===6&&j%3===0)tree(center+side*2,z,.92,false)
 }
 if(gap>1.3&&!tunnel)item('leaf',0x659449,x,.36,z,.85,.85,.96)
 if((type===5||type===4)&&j===5&&index%2===0){
 for(const s of [-1,1])pole(0x776451,x+s*(gap+4),2.68,z,.09,5.4,.09)
 box(0x433425,x,5.28,z,gap*2+8,.05,.05)
 for(let k=-3-gap;k<=3+gap;k+=.85)item('cone',one(accents),x+k,4.96+.04*Math.abs(k),z,.34,.65,.1,0,0,PI)
 }
 }
 const side=index%2?1:-1,d=start+15
 if(destination){
 for(const dir of [-1,1]){
 const kind=fork.theme*2+(dir===fork.fast?0:1)
 landmark(kind,loc(d,dir*8.6),-15)
 }
 }else if(ridge&&index%4===2){
 const center=path(d)
 // Gondolas over the pass, suspended between two stone piers.
 for(const dir of [-1,1]){
 pole(0x384556,center+dir*22,-4,-15,.55,32,.55)
 box(0x586776,center+dir*22,12,-15,2,.48,2)
 }
 box(0x252a35,center,12,-15,49,.09,.09)
 for(let n=-2;n<=2;n++){
 const x=center+n*9+1
 pole(0x25394b,x,11,-15,.084,2,.084)
 box(0xe73729,x,8.8,-15,3.2,2.62,2.42)
 box(0x15344a,x,9.12,-15,3.28,1.42,2.52)
 box(0xfff0d7,x,10.18,-15,3.34,.24,2.58)
 for(let k=-1;k<=1;k++)box(0xf34a30,x+k,9.15,-13.7,.1,1.55,.1)
 }
 }else if(special&&!tunnel&&!ridge){
 const types=[[0,1],[4,5],[6,7],[6,7],[2,3],[3,9],[10,11],[8,2]]
 const kind=summit?6:one(types[type])
 landmark(kind,loc(d,(type===6?-1:side)*9.2),-15)
 }
 if(summit&&index%2===0){
 for(const dir of [-1,1]){
 const u=loc(d,dir*4.52)
 pole(0xede6cb,u,2.55,-15,.065,5.1,.065)
 box(one(accents),u+dir*.61,4.55,-15,1.26,.83,.08)
 crowd(u+dir,-15)
 }
 }
 if(leg?.key==='terraces'&&type===0&&!special){
 for(const dir of [-1,1])for(let row=0;row<5;row++){
 for(let j=0;j<5;j++){
 const u=loc(start+3+j*6,dir*(7+row*2.7))
 box(0xb68956,u,.86,-3-j*6,.12,1.7,.12)
 item('leaf',row%2?0x719430:0x4c782f,u,1,-3-j*6,.88,.69,3.3)
 }
 }
 }
 if(!special&&!ridge){
 if(type===0&&index!==0&&noise(index+seed*3)>.81)mill(loc(d,side*(10+4*rng())),-15)
 if(type===0&&index===0)mill(loc(start+28,-11),-28)
 if(type===0&&index%2===0){
 for(let j=0;j<7;j++){
 const z=4+j*3
 const x=loc(start+z,side*5.45)
 box(0xe5cc8d,x,.53,-z,.13,1.06,.13)
 for(const h of [.4,.9])box(0xb68956,x,h,-z,.12,.105,3.3,0,-Math.atan((loc(start+z+1,side*5.45)-loc(start+z-1,side*5.45))/2))
 }
 }
 if(type===6&&rng()<.34){
 const u=loc(d,18+rng()*24),sea=-roadHeight(d)
 box(0x995439,u,sea-.46,-15,4.2,.53,1.53)
 pole(0x573f39,u,sea+2.1,-15,.055,5.25,.055)
 for(let row=0;row<20;row++){
 const w=2.24*(20-row)/20
 box(0xfff5dc,u+w*.5,sea+.1+row*.226,-15,w,.237,.08)
 box(row<4?0xf66b3b:0xffe6ab,u-.41*w,sea+.08+row*.19,-15,.8*w,.2,.08)
 }
 }
 if(type===6&&noise(index+seed)>.87){
 const x=loc(d,13),drop=roadHeight(d)+3
 item('stone',0x877363,x,-drop*.55,-15,5,drop*.65,5)
 tower(x,-15,true)
 }
 if(type===7&&(index===1||noise(index+seed)>.79)){
 const x=loc(d,side*18)
 box(0xb3988d,x,3,-15,14,6,6)
 for(const s of [-1,1])tower(x+s*6,-15,false)
 tower(x,-21,false)
 }
 if(type===4&&noise(index+seed)>.8)tower(loc(d,side*15),-15,false)
 if(type===0||town){
 for(const s of [-1,1])for(let i=0;i<7;i++){
 const q=start+i*4
 item('leaf',one([0x588443,0x9aaa53,0x688147]),loc(q,s*(23+rng()*10)),0,-i*4,8,rng()*7+2,7)
 }
 }
 }
 for(const [key,items] of Object.entries(draws)){
 const glow=key.endsWith('!'),shape=glow?key.slice(0,-1):key
 const batch=new T.InstancedMesh(shapes[shape],glow?lit:shape==='shadow'?shade:matte,items.length)
 items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,col.setHex(color))})
 root.add(batch)
 }
 scene.add(root)
 return {root,spins,index,tunnel,type}
 }
 function remove(chunk){
 scene.remove(chunk.root)
 chunk.root.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh)o.material.dispose()})
 chunks.delete(chunk.index)
 }
 function render(r){
 const area=areaOf(r),t=area.type,colors=palettes[t],now=r.seconds
 if(active!==r){
 for(const chunk of chunks.values())remove(chunk)
 active=r;previous=-1
 }
 const head=Math.floor(r.d/30)
 for(const chunk of chunks.values())if(chunk.index<head-1||chunk.index>head+7)remove(chunk)
 for(let i=head-1;i<=head+7;i++){
 if(!chunks.has(i)){
 const lookahead=(i*30-r.d)/Math.max(3,r.speed/3.6||r.target/3.6)
 const future=now+lookahead>=area.end
 const type=legAt(i*30+15)?.type??(future?nextDistrict(r).type:t)
 chunks.set(i,build(i,type,r.seed))
 }
 const c=chunks.get(i)
 c.root.position.z=r.d-i*30
 c.root.position.y=roadHeight(i*30)-roadHeight(r.d)
 c.root.rotation.x=Math.atan((roadHeight(i*30+30)-roadHeight(i*30))/30)
 for(const spin of c.spins)spin.rotation.z=.62*now+i
 }
 const factor=previous===-1?1:1-Math.exp(-Math.max(0,now-previous)*.5)
 previous=now
 water.material.color.lerp(hue.setHex(colors[1]),factor)
 scene.fog.color.lerp(hue.setHex(colors[2]),factor)
 sky.material.uniforms.horizon.value.lerp(light.setHex(colors[2]).convertLinearToSRGB(),factor)
 sky.material.uniforms.zenith.value.lerp(light.setHex(colors[3]).convertLinearToSRGB(),factor)
 sun.intensity+=( (chunks.get(head).tunnel?.46:2.15)-sun.intensity)*Math.min(1,factor*5)
 for(let i=0;i<peaks.length;i++){
 const {base,cap,h,x}=peaks[i]
 const size=(t===2||t===7?1.13:t===6?.37:.69)+.15*sin(i+now*.026)
 base.scale.y+=(h*size-base.scale.y)*factor
 base.position.y=base.scale.y/2-3
 base.position.x=cap.position.x=x+12*sin(r.d*.0015+i*.32)
 cap.position.y=base.position.y+.395*base.scale.y;cap.scale.y=base.scale.y*.21
 }
 clouds.forEach((g,i)=>g.position.set(((i*41+now*.85)%320)-170,24+noise(i)*32,-122-noise(i+1)*57))
 balloons.forEach((g,i)=>{
 g.position.set(72*sin(now*.012+i*2.3+r.level),19+8*sin(now*.05+i*3),-86-45*noise(i+55))
 })
 birds.forEach((wings,i)=>{
 const u=58*sin(now*.074+.42+r.level)+i*1.76
 const height=15+3*sin(now*.23+i*.18)+Math.abs(i-3)*.65
 wings.forEach((wing,j)=>{
 const side=j?1:-1,flap=.28+.38*sin(now*5.6+i)
 wing.position.set(u+side*.52*cos(flap),height,-63-i*2.9)
 wing.rotation.z=side*flap
 })
 })
 return area
 }
 return render
}
