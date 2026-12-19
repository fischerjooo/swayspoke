const assert=require('node:assert/strict')
const els={}
const $=id=>els[id]??={style:{},classList:{add(){},remove(){}},insertAdjacentHTML(){},checked:false}
let frame,rgba
const ctx={drawImage(){},getImageData(){return {data:rgba}}}
const document={createElement(){return {getContext(){return ctx}}},documentElement:{style:{setProperty(){}}}}
const window={addEventListener(){}}
const requestAnimationFrame=f=>{frame=f;return 1},cancelAnimationFrame=()=>{}
let stopped=false
const navigator={mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped=true}}],getVideoTracks:()=>[{muted:false}]})}}
$('webcam').play=async()=>{}
$('webcam').readyState=0
