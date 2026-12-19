;(async()=>{
 let ratio=0
 $('preview').style.setProperty=(k,v)=>ratio=+v
 Object.assign($('webcam'),{videoWidth:640,videoHeight:480})
 await steering.start()
 assert.equal(ratio,4/3)
 Object.assign($('webcam'),{videoWidth:480,videoHeight:640})
 $('webcam').onresize();assert.equal(ratio,.75)
 $('webcam').readyState=3
 let time=performance.now()
 function paintFrame(x,i){
 rgba=new Uint8Array(128*72*4)
 for(let row=0;row<72;row++)for(let col=0;col<128;col++){
 let v=((row-69)**2+(col-x)**2<268?154:62)+(i%2)*30+((row*col+i)%7)
 rgba.fill(v,(row*128+col)*4,(row*128+col)*4+3)
 }
 time+=33;$('webcam').currentTime=time;frame(time)
 }
 for(let i=0;i<100;i++)paintFrame(64+Math.round(Math.sin(i*.5)*2),i)
 assert(steering.tracked)
 for(let i=100;i<225;i++){paintFrame(64+Math.round(Math.sin(i*.5)*2),i);assert.equal(steering.value,0)}
 for(let i=0;i<19;i++)paintFrame(64+i*1.5,i)
 assert(steering.value<-.25)
 for(let i=0;i<45;i++)paintFrame(91,i)
 assert.equal(steering.value,0)
 console.log('Aspect, noise and stale input passed')
})()
