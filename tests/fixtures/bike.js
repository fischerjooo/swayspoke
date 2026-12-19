const assert=require('node:assert/strict')
const elements={},noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop})
const document={getElementById:id=>elements[id]??={style:{},classList:{toggle:noop},getContext:()=>ctx},querySelector:()=>({insertAdjacentHTML:noop}),querySelectorAll:()=>[]}
const window={addEventListener:noop},setInterval=noop
const view=a=>new DataView(Uint8Array.from(a).buffer)
let writes=[]
class Characteristic extends EventTarget{
 async startNotifications(){}
 emit(a){this.value=view(a);this.dispatchEvent(new Event('characteristicvaluechanged'))}
 async writeValueWithResponse(v){writes.push([...v]);this.emit([128,v[0],1])}
}
const stream=new Characteristic(),control=new Characteristic()
let device=new EventTarget()
device.gatt={disconnect:noop,connect:async()=>({getPrimaryService:async()=>({getCharacteristic:async id=>({0x2ad2:stream,0x2ad9:control,0x2acc:{readValue:()=>view([0,0,0,0,4,0,0,0])},0x2ad6:{readValue:()=>view([10,0,64,1,10,0])}})[id]})})}
const navigator={bluetooth:{requestDevice:async()=>device}}
const handlers={}
document.addEventListener=(key,fn)=>handlers[key]=fn
document.documentElement={async requestFullscreen(){document.fullscreenElement=this}}
document.exitFullscreen=async()=>{document.fullscreenElement=null}
const get=document.getElementById
document.getElementById=id=>Object.assign(get(id),{setAttribute(k,v){this[k]=v}})
