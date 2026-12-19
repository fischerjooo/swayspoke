;(async()=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms))
 await $('connect').onclick()
 await $('start').onclick()
 const read=n=>stream.emit([101,0,180,0,n*10&255,n*10>>8,174,0])
 $('hillLimit').value=3
 read(16)
 for(const [grade,expected] of [[3,19],[-3,13],[2,18],[null,16]]){
   for(let i=0;i<40;i++)hillEffort(grade)
   await sleep(220)
   assert.deepEqual(writes.at(-1),[4,expected*10,0])
   read(expected)
 }
 assert.equal(writes.length,6)
 // Choose 24 while the hill controller is engaged, then follow a full cycle.
 hillEffort(0)
 adjust(8)
 await sleep(220)
 assert.deepEqual(writes.at(-1),[4,240,0])
 read(24)
 hillEffort(0)
 assert.equal(bike.hill.base,24)
 for(const [band,n] of [[3,27],[0,24],[-3,21],[0,24]]){
   hillEffort(band)
   await sleep(220)
   assert.deepEqual(writes.at(-1),[4,n*10&255,n*10>>8])
   read(n)
   assert.equal(hillStatus(false),'Bike '+n+' · Auto '+n)
 }
 hillEffort(null)
 read(16)
 $('hillLimit').value=1
 hillEffort(3)
 assert.equal(bike.desired,17)
 adjust(-1)
 hillEffort(-3)
 assert.equal(bike.desired,16)
 await sleep(200)
 assert.equal(writes.length,11)
 bike.hillOverride=false
 $('hillLimit').value=0
 hillEffort(3)
 assert.equal(bike.queued,null)
 $('hillLimit').value=3
 read(31)
 hillEffort(3)
 assert.equal(bike.desired,32)
 cancelEffort(bike)
})()
