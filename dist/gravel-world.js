'use strict'
// Free coordinates in metres. s increases north and is rendered as -Z.
function createGravelWorld(seed=0){
 const {sin,cos,abs,floor,min,max,PI}=Math
 const zone=Math.abs(seed|0)%3
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 function hash(i,j,k=0){
   let a=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k+seed,982451653)
   a=Math.imul(a^(a>>>13),1274126177)
   return ((a^(a>>>16))>>>0)/4294967296
 }
 // A network of undulating valley tracks joined by long traverses. Both
 // coordinates are unbounded, including behind the starting point.
 const spacing=86
 function weave(s){
   return 8.4*sin(.024*s)-3.4*sin(.058*s)+6*sin(.0103*s)-2.4*sin(.0237*s)
 }
 function weaveSlope(s){
   return .2016*cos(.024*s)-.1972*cos(.058*s)+.0618*cos(.0103*s)-.05688*cos(.0237*s)
 }
 function trail(x,s){
   const spine=weave(s),slope=weaveSlope(s)
   const line=(x-spine)/spacing,nearest=Math.round(line)
   const pair=floor(line)
   let center=spine+nearest*spacing,dx=slope,branch=false
   // Alternating crossings meet at both ends with tangent continuity.
   const band=floor((s-45)/246)
   const start=45+band*246+49*hash(band,pair,42)
   const length=131+63*hash(band,pair,29)
   const f=min(1,max(0,(s-start)/length))
   const t=smooth(f),dir=(band+pair)%2===0?1:-1
   const spur=spine+(pair+(dir===1?t:1-t))*spacing
   const spurSlope=slope+dir*6*f*(1-f)*spacing/length
   const variation=.21*sin(.087*s)+.13*cos(.13*s)
   const mainWidth=(zone===1?1.32:1.98)+variation
   const spurWidth=1.12+variation
   // The two graded beds overlap. Their union stays continuous even
   // where the nearest centreline switches between unequal slopes.
   const edge=Math.min(abs(center-x)/Math.sqrt(1+slope*slope)-mainWidth,
     abs(spur-x)/Math.sqrt(1+spurSlope*spurSlope)-spurWidth)
   if(abs(spur-x)<abs(center-x)-.00001){
     center=spur;dx=spurSlope;branch=true
   }
   const width=branch?spurWidth:mainWidth
   const offset=x-center
   return {x:center,dx,width,offset,branch,edge,distance:abs(offset)/Math.sqrt(1+dx*dx)}
 }
 function biome(x,s){
   const b=floor((s+110+46*sin(.015*x)+18*sin(.036*x+.007*s))/265)+[0,2,3][zone]
   return ((b%4)+4)%4
 }
 function height(x,s,t=trail(x,s)){
   const away=max(0,t.edge),a=zone===1?1.38:1
   const ridge=sin(x*.024+s*.009)*sin(x*.013-s*.022)
   const profile=a*(5.2*sin(s*.015+x*.004-.91)+2.3*sin(.025*x+.019*s+.6)
     +1.15*sin(s*.038-x*.01+2.6)+.45*sin(.057*s+.043*x)+9*sin(.004*x-.005*s))
   // Round the banks into the trail. Keep the physics surface continuous
   // where an intersecting track becomes the closest one.
   const bank=1-Math.exp(-.0029*away*away)
   const hills=bank*(10+ridge*13+3.4*sin(.068*x+.09*s)+2*sin(.19*x-.14*s))
   const rough=(zone===1?.051:.022)+.114*smooth(away/4)
   const rubble=rough*(.6*sin(s*1.41+x*1.58)+.47*cos(2.12*s-x*.8)+.31*sin(x*3.2+s*2.9))
   return profile+hills+rubble+.072*sin(x*.32+s*.54)+.084*cos(s*.37-x*.65)
 }
 function surface(x,s){
   const t=trail(x,s),off=t.edge>0
   const scree=biome(x,s)===2||zone===1&&sin(.093*s)>.42
   const loose=t.branch||scree||sin(.08*s+.09*x)<-.6
   if(off)return {name:scree?'Scree':'Backcountry',grip:scree?.46:.64,rough:.9,drag:scree?.062:.052}
   if(scree)return {name:'Rock garden',grip:.53,rough:.76,drag:.034}
   if(loose)return {name:t.branch?'Singletrack':'Loose gravel',grip:.65,rough:.52,drag:.026}
   return {name:'Hardpack',grip:.84,rough:.25,drag:.016}
 }
 const cache=new Map()
 function objects(ix,is){
   const key=ix+':'+is
   if(cache.has(key))return cache.get(key)
   const list=[]
   for(let i=0;i<32;i++){
     const n=i*7,x=(ix+hash(ix,is,n))*32,s=(is+hash(ix,is,n+1))*32
     const b=biome(x,s),pine=i<[6,20,3,14][b]
     if(!pine&&i>=[10,24,17,19][b])continue
     const size=hash(ix,is,n+2)
     const radius=pine?.17+.23*size:.32+size*size*(b===2?2.36:1.42)
     const t=trail(x,s)
     if(t.edge<radius+(pine?1.25:.32)||Math.hypot(x,s)<6)continue
     if(list.some(o=>(o.x-x)**2+(o.s-s)**2<(o.radius+radius+.9)**2))continue
     list.push({kind:pine?'pine':'rock',radius,x,s,height:pine?6+size*10:radius*(1+hash(ix,is,n+3)*.74),seed:hash(ix,is,n+4)})
   }
   // Group the largest granite fins into occasional walls. These use the
   // same collision and camera avoidance as individual boulders.
   if(hash(ix,is,122)<.76)for(let k=0;k<4;k++){
     const x=ix*32+4+24*hash(ix,is,123+k),s=is*32+4+24*hash(ix,is,129+k)
     if(biome(x,s)!==2||trail(x,s).edge<8)continue
     const radius=2+2*hash(ix,is,135+k)
     if(list.some(o=>o.kind!=='rock'&&(o.x-x)**2+(o.s-s)**2<(o.radius+radius)**2))continue
     list.push({kind:'spire',radius,x,s,height:5+7*hash(ix,is,144+k),seed:hash(ix,is,149+k)})
   }
   if(cache.size>=320)cache.delete(cache.keys().next().value)
   cache.set(key,list)
   return list
 }
 let near=[],lastX=NaN,lastS=NaN
 function obstacles(x,s){
   const i=floor(x/32),j=floor(s/32)
   if(i!==lastX||j!==lastS){
     lastX=i;lastS=j;near=[]
     for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)near.push(...objects(u,v))
   }
   return near
 }
 return {seed,zone,height,trail,biome,surface,objects,obstacles,hash}
}
