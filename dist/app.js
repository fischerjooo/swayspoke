'use strict'
const $=id=>document.getElementById(id)
const icons={
bt:'M6 6l12 12-6 4V2l6 4L6 18',
bike:'M9 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0m14 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 16l5-8h6l-5 8H5m6 0L8 6H6m13 10L15 4h3',
speed:'M3 18a10 10 0 1 1 18 0H3m9-5 5-5M6 12h1m5-6v1',
time:'M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 2h4m-2 12 3-4m4-4 1-1',
distance:'M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m15 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10',
fire:'M12 22C3 22 2 13 7 8c0 3 2 4 2 4 4-5 2-10 2-10 12 8 11 20 1 20Zm0 0q-6-2 1-8 4 6-1 8',
levels:'M4 20v-4m5 4v-9m5 9V7m5 13V3',
power:'M14 2 4 14h7l-1 8 10-13h-7Z',
cadence:'M3 10a9 9 0 0 1 16-4l2 3m0-5v5h-5m5 5a9 9 0 0 1-16 4l-2-3m0 5v-5h5m4-3 3-3',
heart:'M12 21 3 12C-3 4 7 0 12 7c5-7 15-3 9 5Z',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.1'}
const metrics=[['power','Power','W','#c0fa55'],['cadence','Cadence','rpm','#65c5ff'],['heart','Heart rate','bpm','#ff747d']]
for(const [id,title,unit,color] of metrics)document.querySelector('.grid').insertAdjacentHTML('beforeend',`<article class="metric" style="--accent:${color}"><div class="label" style="color:white"><i data-icon="${id}"></i><h2>${title}</h2></div><b id="${id}">—</b><span class="unit">${unit}</span><canvas id="${id}Chart" aria-label="${title} over the past minute"></canvas></article>`)
document.querySelectorAll('i[data-icon]').forEach(i=>i.outerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i.dataset.icon]+'"/></svg>')
function parse(v){
 let pos=2,f=v.getUint16(0,true),d={}
 function word(signed=false){pos+=2;return signed?v.getInt16(pos-2,true):v.getUint16(pos-2,true)}
 if(!(f&1))d.speed=word()/100
 if(f&2)word()
 if(f&4)d.cadence=word()/2
 if(f&8)word()
 if(f&16)d.distance=(word()+65536*v.getUint8(pos++))/1000
 if(f&32)d.level=word(true)
 if(f&64)d.power=word(true)
 if(f&128)word(true)
 if(f&256){let n=word();d.calories=n===65535?null:n;pos+=3}
 if(f&512){let n=v.getUint8(pos++);d.heart=n&&n<255?n:null}
 if(f&1024)pos++
 if(f&2048)d.time=word()
 if(f&4096)word()
 if(pos>v.byteLength)throw Error('Short packet')
 return d
}
let simulation={session:'Running'}
let demo=false,connecting=false,bike=null,data={},samples=[],seconds=1193,dist=9.18,level=12
function message(t=''){$('notice').hidden=!t;$('notice').textContent=t}
function simulate(t){
 let wave=Math.sin(t*.21)+.5*Math.sin(t*.7),noise=()=>Math.random()-.5
 return {speed:27.8+wave+noise(),power:65+level*10+wave*13+noise()*24,cadence:86+wave*3+noise()*6,heart:132+(level-12)*1.5+5*Math.sin(t*.12)+noise()*3,level,time:t,distance:dist,calories:Math.round(t*.19)}
}
function draw(){
 for(const [id,,,color] of metrics){
 let c=$(id+'Chart'),w=c.width=c.clientWidth*2,h=c.height=c.clientHeight*2,g=c.getContext('2d')
 let a=samples.map(s=>s[id]),values=a.filter(Number.isFinite)
 if(!values.length)continue
 let min=Math.min(...values),max=Math.max(...values),spread=Math.max(6,max-min),gradient=g.createLinearGradient(0,0,0,h)
 gradient.addColorStop(0,color+'55');gradient.addColorStop(1,color+'00')
 let start=null,x=0
 function finish(){if(start===null)return;g.strokeStyle=color;g.lineWidth=3.5;g.lineJoin='round';g.stroke();g.lineTo(x,h);g.lineTo(start,h);g.fillStyle=gradient;g.fill();start=null}
 a.forEach((v,i)=>{if(!Number.isFinite(v)){finish();return}x=(60-a.length+i)*w/59;let y=h*(.48-(v-(max+min)/2)/spread*.72)
 if(start===null){start=x;g.beginPath();g.moveTo(x,y)}else g.lineTo(x,y)})
 finish()
 }
}
function fresh(key){return demo||Date.now()-(bike?.seen[key]||0)<6000}
const presets=document.querySelectorAll('[data-effort]')
for(const btn of presets)btn.onclick=()=>adjust(+btn.dataset.effort-(bike?.desired??currentLevel()))
function render(){
 trainingUI()
 for(let id of ['speed','time','distance','calories','power','cadence','heart','level']){
 let n=data[id]
 $(id).textContent=n==null||!fresh(id)?'—':id==='speed'?n.toFixed(1):id==='distance'?n.toFixed(2):id==='time'?[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':'):Math.round(n)
 }
 const b=demo?simulation:bike,n=b?.desired??currentLevel()
 const ready=!connecting&&inRange(n)&&(demo||!!b&&(!b.busy||b.effortBusy)&&(b.fit||b.cp&&!b.lock&&!b.error))
 $('minus').disabled=!ready||n<=1
 $('plus').disabled=!ready||n>=32
 for(const btn of presets){
 btn.disabled=!ready
 btn.setAttribute('aria-pressed',String(n===+btn.dataset.effort))
 }
 $('level').textContent=n??'—'
 const live=fresh('level')&&inRange(data.level)
 $('hint').textContent=demo?'Simulated · 1–32':!b?'Connect your bike':b.desired!=null?'Target '+b.desired+(live?' · Bike '+data.level:' · Sending…'):b.waiting?'Waiting for level '+b.waiting:b.warning||(!b.fit&&b.error)||(
 live?'Live · 1–32':b.accepted!=null?'Target only · check console':n?(inRange(data.level)?'Last reading · check console':'Start default · check console'):'Waiting for bike data')
 $('readout').textContent=b&&!demo?['Effort channel · '+(b.fit?'FitPlus FFF2':'FTMS 2AD9'),'Indoor bike data · '+(b.packet||'waiting'),'FitPlus · '+(b.vendorPacket||'no readings'),'Effort · '+(b.source||'no measurement')].join('\n'):''
 $('mode').textContent=demo?'Demo mode':b?(Date.now()-b.last<6000?'Live data':'Waiting for data'):'Ready to pair'
 $('mode').classList.toggle('live',!!b&&Date.now()-b.last<6000)
 $('action').textContent=connecting?'Connecting…':bike?'Disconnect':'Connect bike'
 $('state').textContent=b?'Connected':'Disconnected'
 $('connect').disabled=connecting
 $('demo').hidden=!!bike;$('demo').style.display=bike?'none':'flex';$('demo').disabled=connecting
 $('demo').textContent=demo?'Exit demo':'Try demo'
}
function tick(){
 if(bike?.waiting&&bike.queued==null&&!bike.effortBusy&&Date.now()>bike.until){
 bike.warning='Level '+bike.waiting+' unconfirmed · check console'
 bike.waiting=null;bike.desired=null
 }
 if(bike?.fit&&bike.session==='Running'&&!bike.busy&&!bike.polling&&!connecting&&(bike.waiting||!fresh('level')))pollFit(bike)
 if(demo&&simulation.session!=='Running'){render();return}
 if(demo){data=simulate(++seconds);dist+=data.speed/3600}
 samples.push(Object.fromEntries(metrics.map(([id])=>[id,fresh(id)?data[id]:null])))
 samples=samples.slice(-60);render();draw()
}
function reset(show){
 const changed=demo!==show
 demo=show;data={};samples=[];simulation={session:'Running'}
 if(changed){
   // Carry an explicit console demo choice into both riding modes.
   $('manual').checked=show
   $('manual').onchange?.()
 }
 if(show){for(let i=59;i>0;i--)samples.push(simulate(seconds-i));tick()}else{render();draw()}
}
$('demo').onclick=()=>{message();reset(!demo)}
$('help').onclick=()=>$('guide').showModal()
window.addEventListener('resize',draw)
reset(false);setInterval(tick,1000)
function disconnect(b,reason){
 if(bike!==b)return
 cancelEffort(b);bike=null
 b.pending?.fail(Error('Disconnected'))
 b.device.removeEventListener('gattserverdisconnected',b.lost)
 for(const [ch,handler] of b.listeners)ch.removeEventListener('characteristicvaluechanged',handler)
 b.device.gatt.disconnect()
 reset(false);message(reason)
}
async function listen(b,ch,handler){
 if(b!==bike)throw Error('Disconnected')
 if(!ch)throw Error("Missing Bluetooth characteristic")
 b.listeners.push([ch,handler])
 ch.addEventListener('characteristicvaluechanged',handler)
 await ch.startNotifications()
}
function logInfo(b,t){if(b===bike)$('diagnostics').textContent+='\n'+t}
async function controls(b,s){
 const read=async id=>(await s.getCharacteristic(id)).readValue()
 try{
 const cp=await s.getCharacteristic(0x2ad9)
 await listen(b,cp,e=>{
 let v=e.target.value,p=b.pending
 if(!p||v.byteLength<3||v.getUint8(0)!==128||v.getUint8(1)!==p.op)return
 let result=v.getUint8(2)
 logInfo(b,'Command '+p.op+' · result '+result)
 if(result===1)p.ok()
 else p.fail(Object.assign(Error(({2:'Unsupported command',3:'Target rejected',4:'Command failed',5:'Control denied'})[result]||'Bike rejected request'),{code:result,command:p.op}))
 })
 b.cp=cp
 logInfo(b,'FTMS control point connected')
 }catch(e){b.error='No control channel';logInfo(b,'Control point unavailable · '+e.message);return}
 try{
 const mask=(await read(0x2acc)).getUint32(4,true)
 logInfo(b,'Target features 0x'+mask.toString(16)+' · resistance '+!!(mask&4))
 }catch(e){logInfo(b,'Features unavailable · '+e.message)}
 try{
 const range=await read(0x2ad6)
 const min=range.getInt16(0,true),max=range.getInt16(2,true),step=range.getUint16(4,true)
 if(max===320||max===32)b.scale=max/32
 logInfo(b,'Resistance range (raw) '+min+'–'+max+' · step '+step)
 }catch(e){logInfo(b,'No resistance range · using SX600 levels 1–32')}
 try{
 await listen(b,await s.getCharacteristic(0x2ada),e=>{
 if(b!==bike)return
 let v=e.target.value,op=v.getUint8(0)
 if(op===4)b.session='Running'
 if(op===2||op===1||op===3){
 b.session=op===2&&v.byteLength>1&&v.getUint8(1)===2?'Paused':'Stopped'
 cancelEffort(b);if(b.session==='Stopped')clearEffort(b)
 }
 if(op===7&&v.byteLength>=3){
 const n=v.getInt16(1,true)/(b.scale||10)
 if(inRange(n))b.accepted=n
 }
 if(op===255||op===1){cancelEffort(b);b.granted=false;b.accepted=null}
 render()
 })
 }catch{logInfo(b,'Workout status unavailable · using command replies')}
}
$('connect').onclick=async()=>{
 if(bike)return disconnect(bike,'Disconnected. Check the resistance on your console.')
 if(!navigator.bluetooth||document.permissionsPolicy?.allowsFeature('bluetooth')===false)return message('Bluetooth is unavailable here. Open this site directly in Chrome on Android, Windows or Mac and allow Bluetooth access.')
 connecting=true;message();render()
 let b
 try{
 const device=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:[0x1826,0xfff0]})
 b=bike={device,seen:{},last:0,listeners:[],lost:()=>disconnect(b,'Connection lost. Wake the console and reconnect.')}
 reset(false)
 $('diagnostics').textContent=device.name||'Bluetooth device'
 device.addEventListener('gattserverdisconnected',b.lost)
 const server=await device.gatt.connect()
 const s=await server.getPrimaryService(0x1826)
 const ch=await s.getCharacteristic(0x2ad2)
 await listen(b,ch,e=>{
 if(b!==bike)return
 try{
 const update=parse(e.target.value)
 b.packet=hex(e.target.value)
 if(update.level!=null){
 const raw=update.level
 delete update.level
 if(raw>32&&inRange(raw/10))b.readScale=10
 if(!b.readScale&&inRange(raw))b.readScale=raw===10?1:raw%10===0&&b.scale===10?10:1
 const n=raw/(b.readScale||1)
 if(inRange(n))reportEffort(b,n,'FTMS raw '+raw)
 }
 b.last=Date.now()
 for(let key in update)b.seen[key]=b.last
 Object.assign(data,update)

 render()
 }catch{message('Incomplete reading from the bike. Waiting for the next update.')}
 })
 await controls(b,s)
 await setupFit(b,server)
 }catch(e){
 const reason=b&&e.name==='NotFoundError'?'No FTMS indoor bike service found. Check the selected device. Older SX600 consoles may use another protocol.':e.name==='NotFoundError'?'No bike selected. Wake the console and try again.':'Bluetooth connection failed. '+e.message+' Open Connection help for setup tips.'
 if(b)disconnect(b,reason);else message(reason)
 }finally{connecting=false;render()}
}
function send(b,bytes){
 return new Promise((resolve,reject)=>{
 const end=fn=>v=>{if(b.pending!==p)return;clearTimeout(timer);b.pending=null;fn(v)}
 const p=b.pending={op:bytes[0],ok:end(resolve),fail:end(reject)}
 const timer=setTimeout(()=>p.fail(Error('No response from bike')),5000)
 try{
 let write=b.cp.writeValueWithResponse||b.cp.writeValue
 write.call(b.cp,new Uint8Array(bytes)).catch(p.fail)
 }catch(e){p.fail(e)}
 })
}
function trainingUI(){
 const b=demo?simulation:bike,available=!connecting&&(demo||!!b?.cp&&!b.lock)
 for(const key of ['start','pause','stop'])$(key).disabled=!available||!!b?.busy||!!b?.unsupported?.[key]

 $('start').textContent=b?.session==='Paused'?'Resume':'Start'
 $('session').textContent=b?.session||'—'
 const problem=connecting?'Connecting…':!b?'Connect your bike first.':b.lock?'No reply. Reconnect and use the bike controls.':!demo&&!b.cp?'No FTMS control channel. See Connection help.':''
 $('sessionHint').textContent=problem||(demo?'Simulated workout':b.busy?'Waiting for the bike…':'Stops the workout. Use the bike brake to stop the wheel.')

}
async function runCommand(key,bytes,success,check=()=>true){
 const b=bike
 if(!b?.cp||b.busy||b.lock||connecting)return
 b.busy=true;message();render()
 try{
 if(b.polling)await b.polling
 if(b!==bike)return
 if(!b.granted){await send(b,[0]);b.granted=true}
 if(b!==bike||!check())throw Object.assign(Error('Reading changed. Try again'),{code:-1})
 await send(b,bytes)
 if(b===bike){success(b);message()}
 }catch(e){
 if(b!==bike)return
 b.granted=false
 if(e.code===2&&e.command===bytes[0]){
 if(key==='level')b.error='Resistance unsupported'
 else (b.unsupported??={})[key]=true
 }
 if(e.command==null&&e.code!==-1)b.lock=true
 message(key+' · '+e.message+'. '+(key==='stop'?'Use the bike console to stop now.':e.code===5?'Close other fitness apps and retry.':key==='level'?'Check the console and start training before retrying.':'Check your bike console.'))
 }finally{b.busy=false;render()}
}
for(const [key,bytes,state] of [['start',[7],'Running'],['pause',[8,2],'Paused'],['stop',[8,1],'Stopped']]){
 $(key).onclick=()=>{
 if($(key).disabled)return
 if(bike){cancelEffort(bike);bike.hill=null;bike.hillHold=null}
 const update=b=>{b.session=state;if(key==='stop')clearEffort(b)}
 if(demo){update(simulation);render();return}
 return runCommand(key,bytes,update)
 }
}
function inRange(n){return Number.isInteger(n)&&n>=1&&n<=32}

function hex(v){
 return Array.from(new Uint8Array(v.buffer,v.byteOffset,v.byteLength),x=>x.toString(16).padStart(2,'0')).join(' ')
}
function clearEffort(b){
 b.accepted=b.waiting=b.warning=null
 if(b===bike){delete data.level;delete b.seen.level}
}
function reportEffort(b,n,source){
 if(b!==bike||!inRange(n))return
 data.level=n;b.seen.level=Date.now();b.source=source
 if(n===b.desired&&b.queued==null&&!b.effortBusy)b.desired=null
 if(n===b.waiting||n===b.accepted){b.waiting=null;b.warning=null}
 if(!b.waiting)b.accepted=null
}
function currentLevel(){
 if(fresh('level')&&inRange(data.level))return data.level
 if(bike?.accepted!=null)return bike.accepted
 if(bike?.session==='Running'||bike?.session==='Paused')return data.level??10
}
async function setupFit(b,server){
 try{
 const svc=await server.getPrimaryService(0xfff0)
 const reader=await svc.getCharacteristic(0xfff1)
 await listen(b,reader,e=>{
 if(b!==bike)return
 const v=e.target.value
 b.vendorPacket=hex(v)
 if(v.byteLength===15&&v.getUint8(0)===2&&v.getUint8(1)===0x42&&v.getUint8(14)===3){
 reportEffort(b,v.getUint8(5),'FitPlus FFF1')
 render()
 }
 })
 const writer=await svc.getCharacteristic(0xfff2)
 if(!writer?.properties?.write&&!writer?.properties?.writeWithoutResponse)throw Error('Missing writable FFF2')
 b.fit=writer
 logInfo(b,'SX600 FitPlus effort channel ready')
 }catch(e){logInfo(b,'FitPlus unavailable · '+e.message)}
}
function fitWrite(b,bytes){
 const ch=b.fit
 const write=(ch.properties.writeWithoutResponse?ch.writeValueWithoutResponse:ch.writeValueWithResponse)||ch.writeValue
 return write.call(ch,Uint8Array.from(bytes))
}
function pollFit(b){
 b.polling=fitWrite(b,[2,66,66,3]).catch(e=>{
 if(!b.pollFailed)logInfo(b,'FitPlus status · '+e.message)
 b.pollFailed=true
 }).finally(()=>{b.polling=null})
}
// SX600 FitPlus effort command. The second parameter depends on the console level.
function effortFrame(n){
 if(!inRange(n))throw RangeError('Level must be 1–32')
 const code=n===1?0:n
 const trim=({3:-6,4:-5,6:-3,7:-2,12:3,13:3,15:5,16:6,18:8}[n]||0)&255
 return [2,68,5,code,trim,68^5^code^trim,3]
}
function waitForReading(b,n){
 b.warning=null
 if(fresh('level')&&data.level===n){b.waiting=b.accepted=null;return}
 b.accepted=b.waiting=n;b.until=Date.now()+4500
}
function cancelEffort(b){
 clearTimeout(b.timer)
 b.epoch=(b.epoch||0)+1
 b.queued=b.desired=b.waiting=null
}
function adjust(dir,automatic=false){
 if(!dir)return
 if($(dir>0?'plus':'minus').disabled)return
 const b=bike,n=(b?.desired??currentLevel())+dir
 if(!inRange(n))return
 if(demo){data.level=level=n;render();return}
 if(!automatic){
 // Keep the rider's choice through the current band. Only a confirmed level
 // becomes the new reference for the next climb or descent.
 if(b.hill)b.hillHold=b.hill.band
 b.hill=null
 b.hillOverride=false
 }
 b.queued=b.desired=n
 b.warning=null
 clearTimeout(b.timer)
 b.timer=setTimeout(()=>flushEffort(b),140)
 render()
}
async function flushEffort(b){
 if(b!==bike||b.queued==null||b.effortBusy||b.busy)return
 const n=b.queued,epoch=b.epoch
 b.queued=null
 if(b.waiting===n||(!b.waiting&&fresh('level')&&data.level===n)){
 if(!b.waiting)b.desired=null
 render();return
 }
 b.effortBusy=true
 let sent=false
 const valid=()=>bike===b&&epoch===b.epoch
 try{
 if(b.fit){
 b.busy=true;message();render()
 if(b.polling)await b.polling
 if(!valid())return
 const bytes=effortFrame(n)
 logInfo(b,'FitPlus effort '+n)
 await fitWrite(b,bytes)
 sent=true
 }else{
 const raw=n*(b.scale||b.readScale||10)
 logInfo(b,'FTMS effort '+n+' · raw '+raw)
 await runCommand('level',[4,raw&255,raw>>8],()=>{sent=true},valid)
 }
 if(valid()&&sent)waitForReading(b,n)
 }catch(e){if(valid())message('Effort change failed. '+e.message)}
 finally{
 b.busy=b.effortBusy=false
 if(valid()){
 if(!sent){if(b.hill){b.hill=null;b.hillOverride=true}cancelEffort(b)}
 else if(b.queued!=null){
 clearTimeout(b.timer)
 b.timer=setTimeout(()=>flushEffort(b),100)
 }else if(!b.waiting)b.desired=null
 render()
 }
 }
}
$('plus').onclick=()=>adjust(1)
$('minus').onclick=()=>adjust(-1)

function isFullscreen(){
 return Boolean(document.fullscreenElement||document.webkitFullscreenElement)
}
function updateFullscreen(){
 const active=isFullscreen(),button=$('fullscreen')
 const label=active?'Exit full screen':'Full screen'
 button.setAttribute('aria-pressed',String(active))
 button.setAttribute('aria-label',label)
 button.title=$('screenLabel').textContent=label
 $('corners').setAttribute('d',active?'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6':'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6')
 draw()
}
$('fullscreen').onclick=async()=>{
 const root=document.documentElement
 try{
 if(isFullscreen())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
 updateFullscreen()
 }catch{
 message('Full screen is unavailable here. Open this site directly in your browser and use its full-screen option.')
 }
}
document.addEventListener('fullscreenchange',updateFullscreen)
document.addEventListener('webkitfullscreenchange',updateFullscreen)
updateFullscreen()

// Use one measured baseline for the entire grade sequence. Do not compound offsets.
function hillEffort(offset){
 const b=bike
 if(!b||demo||b.hillOverride||b.session!=='Running')return
 const limit=Number($('hillLimit').value)
 const active=offset!==null&&Number.isInteger(limit)&&limit>0&&limit<=3
 if(!active)b.hillHold=null
 if(!active&&!b.hill)return
 if(b.warning||b.lock||b.error&&!b.fit){
 b.hill=null;b.hillOverride=true
 return
 }
 const measured=fresh('level')&&inRange(data.level)
 if(!b.hill){
 if(!measured||b.busy||b.desired!=null||b.waiting||b.queued)return
 b.hill={base:data.level,target:data.level,band:offset}
 }
 const h=b.hill
 if(measured&&!b.busy&&!b.waiting&&b.desired==null&&data.level!==h.target){
 // A confirmed change from the physical console also sets a new baseline.
 h.base=h.target=data.level
 b.hillHold=offset
 }
 h.band=offset
 if(active&&b.hillHold===offset)return
 b.hillHold=null
 const delta=active?Math.max(-limit,Math.min(limit,offset)):0
 const next=Math.max(1,Math.min(32,h.base+delta))
 if(next!==h.target&&measured){
 const dir=next-(b.desired??currentLevel())
 if(dir&&!$(dir>0?'plus':'minus').disabled){
 adjust(dir,true)
 h.target=next
 }
 }
 if(!active)b.hill=null
}

function hillStatus(manual){
 const b=bike
 if(manual||demo)return 'Demo · no control'
 if(!+$('hillLimit').value)return 'Auto off · Config'
 if(!b)return 'Connect bike'
 if(b.session!=='Running')return 'Start bike training'
 if(b.hillOverride||b.warning||b.lock)return 'Check bike · reset'
 if(!b.fit&&(!b.cp||b.error))return 'Read only'
 const measured=fresh('level')&&inRange(data.level)
 if(!measured)return 'No live effort'
 const target=b.desired??b.waiting??b.hill?.target
 if(target==null)return 'Bike '+data.level
 return 'Bike '+data.level+' · '+(b.hill?'Auto ':'Set ')+target
}
