'use strict'
const steering=(()=>{
 const video=$('webcam'), W=128,H=72
 const sample=document.createElement('canvas')
 sample.width=W;sample.height=H
 const ctx=sample.getContext('2d',{willReadFrequently:true})
 const options=[['gain','Sensitivity',50,350,160],['dead','Dead zone',0,20,6],['response','Response',15,100,55],['smoothing','Smoothing',0,100,35],['threshold','Motion filter',4,100,17],['band','Area height',10,100,100],['vertical','Area center',0,100,50]]
 const params={}
 const history=[],pixels=new Uint8Array(W*H),cols=new Float32Array(W)
 let lastFrame=0,lastText=0,turning=false,confirmed=0
 function fitPreview(){
 if(video.videoWidth&&video.videoHeight)$('preview').style.setProperty('--ratio',String(video.videoWidth/video.videoHeight))
 }
 video.onresize=fitPreview
 let stream=null,prior=null,x=.5,origin=.5,lean=0,stamp=0,moved=0,started=false,request=0,frameId=0
 function region(){
 const height=Math.round(H*params.band/100)
 const top=Math.max(0,Math.min(H-height,Math.round(H*params.vertical/100-height/2)))
 return [top,top+height]
 }
 function configure(){
 for(const [key] of options){
 params[key]=+$(key).value
 $(key+'Value').textContent=params[key]+(key==='threshold'?'':'%')
 }
 params.riderCount=+$('riderCount').value
 params.hillLimit=+$('hillLimit').value
 params.reverse=$('reverse').checked
 $('neutralBand').style.width=params.dead*2+'%'
 const [a,b]=region()
 $('focusBand').style.top=a/H*100+'%'
 $('focusBand').style.height=(b-a)/H*100+'%'
 try{localStorage.setItem('swayspoke.camera',JSON.stringify(params))}catch{}
 }
 let saved={}
 try{saved=JSON.parse(localStorage.getItem('swayspoke.camera'))||{}}catch{}
 for(const [key,label,min,max,value] of options){
 $('tuning').insertAdjacentHTML('beforeend','<label>'+label+'<input id="'+key+'" type="range" min="'+min+'" max="'+max+'"><output id="'+key+'Value"></output></label>')
 $(key).value=saved[key]??value
 $(key).oninput=()=>{
 configure()
 if(key==='band'||key==='vertical'){prior=null;history.length=0;confirmed=0}
 }
 }
 $('riderCount').value=Number.isInteger(saved.riderCount)&&saved.riderCount>=5&&saved.riderCount<=50?saved.riderCount:10
 $('riderCount').onchange=configure
 $('hillLimit').value=[0,1,2,3].includes(saved.hillLimit)?saved.hillLimit:3
 $('hillLimit').onchange=configure
 $('reverse').checked=!!saved.reverse
 $('reverse').onchange=configure
 configure()
 function paint(){
 const d=x-origin,dead=params.dead/100
 // A wider threshold to start steering than to stop prevents chatter.
 turning=stream&&started&&Math.abs(d)>(turning?dead:dead+.014)
 lean=turning?Math.sign(d)*Math.min(1,(Math.abs(d)-dead)*params.gain/45)*(params.reverse?-1:1):0
 document.documentElement.style.setProperty('--steer',(50+lean*49)+'%')
 $('neutralBand').style.left=$('centerLine').style.left=origin*100+'%'
 $('tracker').style.left=x*100+'%'
 $('tracker').style.opacity=started?1:0
 $('center').disabled=!started
 }
 function processFrame(rgba,now){
 const dt=Math.max(.008,Math.min(.1,(now-lastFrame)/1000))
 lastFrame=now
 const [a,b]=region()
 const begin=a*W,end=b*W
 let shift=0,changes=0
 cols.fill(0)
 for(let i=begin;i<end;i++){
 const j=i*4
 pixels[i]=(rgba[j]+rgba[j+1]*2+rgba[j+2])>>2
 if(prior)shift+=pixels[i]-prior[i]
 }
 // Remove global brightness changes before finding the moving silhouette.
 shift/=end-begin
 if(prior)for(let i=begin;i<end;i++){
 const delta=Math.abs(pixels[i]-prior[i]-shift)
 if(delta>params.threshold){
 cols[W-1-i%W]+=Math.min(36,delta-params.threshold)
 changes++
 }
 }
 if(!prior||now-stamp>=70){
 if(!prior)prior=new Uint8Array(W*H)
 prior.set(pixels);stamp=now
 }
 let sampleX=null
 if(changes>=Math.max(6,(b-a)*.22)&&changes<(b-a)*W*.45){
 let best=-1,peak=0,total=0
 for(let k=0;k<W;k++){
 total+=cols[k]
 let weight=0
 for(let j=Math.max(0,k-24);j<=Math.min(W-1,k+24);j++)weight+=cols[j]*(1-Math.abs(j-k)/32)
 weight*=1-.65*Math.abs(k/W-x)
 if(weight>best){best=weight;peak=k}
 }
 // Trim isolated edges and cap the contribution of high-contrast columns.
 const lo=Math.max(0,peak-34),hi=Math.min(W-1,peak+34)
 let mass=0
 for(let j=lo;j<=hi;j++)mass+=cols[j]
 if(mass>total*.53&&mass>80){
 let sum=0,weight=0
 for(let j=lo;j<=hi;j++){
 const w=Math.min(cols[j],mass*.12)
 sum+=(j+.5)*w;weight+=w
 }
 sampleX=sum/weight/W
 }
 }
 if(sampleX!==null){
 if(now-moved>280){history.length=0;confirmed=0}
 history.push(sampleX)
 const span=1+2*Math.round(params.smoothing*0.02)
 while(history.length>span)history.shift()
 const windowed=[...history].sort((a,b)=>a-b)
 const median=windowed[Math.floor(windowed.length/2)]
 if(span===1||history.length>=2&&(history.length>=3||Math.abs(history[0]-sampleX)<.1)){
 const diff=median-x
 const tau=(.21-.00175*params.response)*(.72+.008*params.smoothing)*(Math.abs(diff)<.033 ? 1.55 : .70)
 if(Math.abs(diff)>.004)x+=Math.max(-dt*1.6,Math.min(dt*1.6,diff*(1-Math.exp(-dt/tau))))
 started=true
 confirmed=now
 }
 moved=now
 }
 // No reliable motion should not leave a steering command stuck on.
 if(now-confirmed>430)x+=(origin-x)*(1-Math.exp(-dt/.145))
 paint()
 if(now-lastText>145){
 lastText=now
 const text=!started?'Lean gently left and right to start tracking.':!turning?'Neutral · holding lane':(lean<0?'Left ':'Right ')+Math.round(Math.abs(lean)*100)+'%'
 if($('tracking').textContent!==text)$('tracking').textContent=text
 }
 }
 function frame(now){
 if(!stream)return
 frameId=requestAnimationFrame(frame)
 if(video.readyState<2||video.currentTime===frame.last)return
 frame.last=video.currentTime
 ctx.drawImage(video,0,0,W,H)
 processFrame(ctx.getImageData(0,0,W,H).data,now)
 }
 function stop(note='Camera off'){
 request++
 cancelAnimationFrame(frameId)
 $('config').classList.remove('recording');const old=stream;stream=null
 old?.getTracks().forEach(t=>t.stop())
 video.srcObject=null;prior=null;started=false;x=origin=.5;history.length=0;confirmed=moved=lastFrame=0;frame.last=-1
 $('camera').textContent='Enable camera';$('camera').disabled=false
 $('tracking').textContent=note;$('offLabel').hidden=false
 paint()
 }
 async function start(){
 if(stream)return true
 const id=++request
 $('camera').disabled=true;$('tracking').textContent='Waiting for camera permission…'
 try{
 const source=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',frameRate:{ideal:30},resizeMode:{ideal:'none'}},audio:false})
 if(id!==request){source.getTracks().forEach(t=>t.stop());return false}
 stream=source;$('config').classList.add('recording')
 video.srcObject=source
 source.getVideoTracks()[0].onended=()=>{if(stream===source)stop('Camera disconnected')}
 await video.play()
 fitPreview()
 if(id!==request)return false
 $('camera').textContent='Turn camera off';$('camera').disabled=false
 $('offLabel').hidden=true
 frame(performance.now())
 return true
 }catch(e){
 if(id===request)stop('Camera unavailable. Allow camera access in your browser and close other camera apps. '+e.name)
 return false
 }
 }
 $('camera').onclick=()=>stream?stop():start()
 $('center').onclick=()=>{origin=x;history.length=0;turning=false;paint()}
 $('config').onclick=()=>$('settings').showModal()
 $('done').onclick=()=>$('settings').close()
 window.addEventListener('pagehide',()=>stop())
 return {get value(){return performance.now()-lastFrame>300?0:lean},get active(){return !!stream&&video.readyState>=2&&!stream.getVideoTracks()[0].muted},get tracked(){return started},start,stop}
})()
