'use strict'
function createGravelMode(){
 let world,r,braking=false,lag=0,grade=0,band=0,nextShift=0,lastDraw=-1,mapTime=-1
 const region=$('gravelRegion'),brake=$('gravelBrake')
 const release=()=>{braking=false;brake.classList.remove('braking')}
 function press(){braking=true;brake.classList.add('braking')}
 brake.onpointerdown=e=>{brake.setPointerCapture(e.pointerId);press()}
 brake.onpointerup=brake.onpointercancel=brake.onlostpointercapture=release
 brake.oncontextmenu=e=>e.preventDefault()
 brake.onkeydown=e=>{if(e.key===' '||e.key==='Enter')press()}
 brake.onkeyup=brake.onblur=release
 window.addEventListener('blur',release)
 const display=$('world')
 function clearImpact(){
   display.classList.remove('fallen')
   display.style.removeProperty('--impact')
   $('scene').style.removeProperty('opacity')
 }
 function reset(){
   clearImpact()
   release();hillEffort(null)
   if(bike){bike.hillOverride=false;bike.hillHold=null}
   world=createGravelWorld(+region.value)
   r=GravelPhysics.create(world)
   grade=r.grade;lag=band=nextShift=0;mapTime=lastDraw=-1
   region.disabled=false
 }
 const map=$('trailMap'),ctx=map.getContext('2d')
 function drawMap(){
   const {sin,cos}=Math,fx=sin(r.yaw),fs=cos(r.yaw)
   ctx.clearRect(0,0,168,168)
   ctx.fillStyle='#112523c9';ctx.fillRect(0,0,168,168)
   ctx.save();ctx.translate(84,84)
   ctx.strokeStyle='#b9e8ba33';ctx.lineWidth=1.5
   for(const radius of [37,73]){ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);ctx.stroke()}
   for(let j=-82;j<=82;j+=2)for(let i=-82;i<=82;i+=2){
     const x=r.x+(fs*i-fx*j)*.72,s=r.s-(fx*i+fs*j)*.72
     const t=world.trail(x,s)
     if(t.edge<.15){
       ctx.fillStyle=t.branch?'#efb96c':'#f6edd2'
       ctx.fillRect(i-1,j-1,2.4,2.4)
     }
   }
   ctx.fillStyle='#fff';ctx.font='bold 17px Arial';ctx.textAlign='center'
   ctx.fillText('N',-fx*65,-fs*65+6)
   ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(11,12);ctx.lineTo(0,6);ctx.lineTo(-11,12);ctx.closePath()
   ctx.lineWidth=4;ctx.strokeStyle='#121c20';ctx.stroke();ctx.fillStyle='#c0fa55';ctx.fill()
   ctx.restore()
 }
 function frame({dt,running,ready,lean,power,live,manual,pace,ride,firstPerson,clock}){
   if(!r)reset()
   const active=running&&ready&&(manual||live&&bike.session!=='Paused'&&bike.session!=='Stopped')
   if(active){
     region.disabled=true
     lag+=Math.min(.5,dt)
     const input={watts:power,manual:manual?pace:null,lean,cadence:!manual&&fresh('cadence')?data.cadence:null,brake:braking,assist:$('gravelAssist').checked}
     while(lag>=1/120){
       const down=!!r.crash
       GravelPhysics.step(r,1/120,input,world)
       if(down&&!r.crash){
         grade=r.grade
         nextShift=r.seconds+2
         mapTime=-1
       }
       lag-=1/120
       grade+=(r.grade-grade)*.006
     }
     if(!r.crash&&r.seconds>=nextShift){
       const target=hillOffset(grade)
       if(target!==band){band=target;nextShift=r.seconds+4}
     }
   }
   // No reaction from the actual trainer during a simulated fall.
   if(!r.crash||!active||manual)hillEffort(active&&!manual?band:null)
   $('play').textContent=running?'Pause ride':!manual&&!steering.active?'Enable camera':r.seconds?'Resume ride':'Start ride'
   $('drive').textContent=manual?'Demo':live?Math.round(power)+' W':'— W'
   $('km').textContent=(r.d/1000).toFixed(2)+' km'
   $('remaining').textContent=clock(Math.floor(r.seconds))
   $('kph').textContent=active?(r.speed*3.6).toFixed(1):'0'
   $('groundName').textContent=r.surface.name
   $('slopeNow').textContent=(grade>=0?'+':'')+grade.toFixed(1)+'%  ·  ↑ '+Math.round(r.ascent)+' m'
   $('climbNow').textContent=manual?(r.crash?'Demo · no trainer':'Drag to steer'):hillStatus(false)
   const location=['High meadow','Pine valley','Talus ridge','Amber forest'][world.biome(r.x,r.s)]
   $('roam').textContent=location===region.selectedOptions[0].textContent?'':location
   const c=r.crash
   if(c){
     const left=Math.max(0,c.duration-c.time)
     const reason={pine:'Tree impact',rock:'Rock impact',spire:'Rock impact',landing:'Hard landing',slope:'Steep slope',slide:'Lost grip'}
     $('groundName').textContent=reason[c.kind]
     $('slopeNow').textContent='Remount in '+left.toFixed(1)+' s'
     display.classList.add('fallen')
     display.style.setProperty('--impact',String(.18+.82*Math.exp(-4*c.time)))
     $('scene').style.opacity=active?Math.min(1,.15+left*4):1
   }else if(display.classList.contains('fallen')||r.grace){
     clearImpact()
     if(r.grace>.88&&active)$('scene').style.opacity=.27+(1.15-r.grace)*2.7
   }else if($('scene').style.opacity)clearImpact()
   const note=!manual&&!steering.active?'':!ready?'Lean gently left and right':!running?r.seconds?'Ride paused':'Ready to ride':!active?!live?'Waiting for bike watts':'Start bike training':c?'':braking?'Braking':r.speed<.24&&!(manual?pace:power)?'Pedal to move':''
   $('gameNote').style.color='white';$('gameNote').textContent=note;$('gameNote').hidden=!note
   if(mapTime<0||r.seconds-mapTime>.18){drawMap();mapTime=r.seconds}
   const viewKey=[$('world').clientWidth,$('world').clientHeight,firstPerson,active,r.seconds].join('/')
   if(viewKey!==lastDraw){
     ride.offroad(r,world,dt,firstPerson&&!c,active)
     lastDraw=viewKey
   }
 }
 return {reset,frame,release(){release();clearImpact();lastDraw=-1}}
}
