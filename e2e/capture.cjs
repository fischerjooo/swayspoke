const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {createServer} = require('node:http')
const path = require('node:path')
const root = path.resolve('_site')
const prefix = '/swayspoke/'
const mime = {html:'text/html',css:'text/css',js:'application/javascript',json:'application/json',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'}
const server = createServer((req,res)=>{
  const name = new URL(req.url,'http://localhost').pathname
  const file = path.resolve(root, name.slice(prefix.length)||'index.html')
  if (!name.startsWith(prefix)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type',mime[path.extname(file).slice(1)]||'application/octet-stream')
  fs.createReadStream(file).pipe(res)
})
async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url = 'http://127.0.0.1:'+server.address().port+prefix
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try{
    const shots = path.join(root,'screenshots')
    fs.mkdirSync(shots,{recursive:true})
    const errors=[]
    const page = await browser.newPage({viewport:{width:1440,height:1100},hasTouch:true})
    page.setDefaultTimeout(45000)
    page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text().slice(-800))})
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    await page.goto(url)
    assert.equal(await page.locator('#mode').textContent(),'Ready to pair')
    assert.equal(await page.locator('#plus').isDisabled(),true)
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
    const metrics=await page.evaluate(()=>{
      const nav=performance.getEntriesByType('navigation')[0]
      return {loadMs:nav.loadEventEnd,resources:performance.getEntriesByType('resource').length,
        bytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,nav.transferSize)}
    })
    fs.mkdirSync('artifacts',{recursive:true})
    fs.writeFileSync('artifacts/browser.json',JSON.stringify(metrics,null,2))
    assert(metrics.loadMs>0 && metrics.loadMs<6000,'Local load exceeded 6 seconds')
    for(const [width,height] of [[320,568],[844,390],[768,1024],[1024,768],[1440,1100]]){
      await page.setViewportSize({width,height})
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1),'Overflow at '+width)
    }
    assert.equal(await page.isChecked('#manual'),false)
    await page.click('#demo')
    assert.equal(await page.isChecked('#manual'),true)
    await page.click('#plus')
    assert.equal(await page.locator('#level').textContent(),'13')
    await page.click('#minus')
    for(const n of [16,20,24,28,32,12]){
      await page.click('[data-effort="'+n+'"]')
      assert.equal(await page.locator('#level').innerText(),String(n))
    }
    await page.click('#pause')
    assert.equal(await page.locator('#start').textContent(),'Resume')
    await page.click('#start')
    await page.click('#fullscreen')
    await page.waitForFunction(()=>document.fullscreenElement!==null)
    await page.click('#fullscreen')
    await page.waitForFunction(()=>document.fullscreenElement===null)
    const views=[]
    const capture=async (name,title)=>{
      const {width,height}=page.viewportSize()
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('html,header,.grid article,.racebar,.gravelbar,.gamebar,.training,footer')]
        .filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>el.id||el.className||el.tagName))
      assert.deepEqual(overflow,[],name+' has overflow '+overflow)
      const image=await page.screenshot({path:path.join(shots,name+'.png')})
      assert(image.length>12000,'Empty screenshot '+name)
      views.push({name,title,width,height})
      console.log('Captured',name,width,height)
    }
    const devices=[
      ['desktop',1440,1100],['phone portrait',412,915],['phone landscape',915,412],
      ['tablet portrait',800,1280],['tablet landscape',1280,800]
    ]
    for(const [device,width,height] of devices){
      const key=device.replace(' ','-')
      await page.setViewportSize({width,height})
      await capture(key==='desktop'?'console':key==='phone-portrait'?'mobile':'console-'+key,'Console · '+device)
      await page.click('#config')
      await page.locator('#settings').waitFor({state:'visible'})
      await page.locator('#settings').evaluate(el=>el.scrollTop=0)
      assert.equal(await page.inputValue('#hillLimit'),'3')
      assert.equal(await page.inputValue('#riderCount'),'10')
      await capture('settings-'+key,'Config · '+device)
      await page.locator('#settings').evaluate(el=>el.scrollTop=el.scrollHeight)
      assert(await page.locator('#done').evaluate(el=>{
        const {x,y,width,height}=el.getBoundingClientRect()
        return document.elementFromPoint(x+width/2,y+height/2)===el
      }),'Sticky OK button')
      if(key.startsWith('phone'))await capture('tuning-'+key,'Camera controls · '+device)
      await page.locator('#smoothing').press('ArrowRight')
      await page.click('#done')
    }
    await page.setViewportSize({width:1440,height:1100})
    await page.click('#demo')
    assert.equal(await page.isChecked('#manual'),false)
    await page.click('#gameTab')
    await page.waitForFunction(()=>document.querySelector('#scene').width>500)
    assert.equal(await page.locator('#play').isDisabled(),false)
    assert.equal(await page.locator('#course option').count(),15)
    assert.equal(await page.locator('#difficulty option').count(),16)
    assert.equal(await page.locator('#minutes option').count(),7)
    await page.check('#manual')
    await page.locator('#pace').press('ArrowRight')
    assert.equal(await page.locator('#paceOut').textContent(),'23 km/h')
    const toggle=page.locator('#viewToggle')
    assert.equal(await toggle.getAttribute('aria-label'),'Switch to first person')
    await capture('race','Race start · desktop')
    // Use Chromium touch input so pointer capture, cancellation and release run
    // through the browser. Neither demo needs a camera permission prompt.
    const touches=await page.context().newCDPSession(page)
    const bar=page.locator('#steerBar')
    const touch=async(type,amount=0)=>{
      const {x,y,width,height}=await bar.boundingBox()
      const point={x:x+width*.5+amount*(width*.5-16),y:y+height*.5,id:1}
      const touchPoints=['touchEnd','touchCancel'].includes(type)?[]:[point]
      await touches.send('Input.dispatchTouchEvent',{type,touchPoints})
    }
    await touch('touchStart',-.9)
    await page.waitForFunction(()=>+document.getElementById('steerBar').getAttribute('aria-valuenow')<-80)
    await touch('touchMove',1.8)
    await page.waitForFunction(()=>+document.getElementById('steerBar').getAttribute('aria-valuenow')===100)
    await touch('touchCancel')
    assert.equal(await bar.getAttribute('aria-valuenow'),'0')
    // Accelerated simulation lives only in this test page.
    await page.evaluate(()=>{
      const startRace=newRace
      newRace=(...args)=>startRace(...args,412)
      const simulate=raceStep
      raceStep=(r,...args)=>{
        if(window.advance){
          const stop=window.advance==='fork'?section(0).split-21:window.advance
          window.advance=0
          for(let i=0;i<6000&&r.d<stop;i++)simulate(r,1/30,23,0,85)
        }
        simulate(r,...args)
      }
    })
    const scenes=[
      ['ascent',915,412,9,10,115,'Alpine ascent · phone landscape'],
      ['descent',412,915,8,5,300,'Meadow descent · phone portrait'],
      ['fork',1280,800,10,25,'fork','Castle fork · tablet landscape'],
      ['tunnel',800,1280,3,10,45,'Tunnel · tablet portrait'],
      ['peloton',844,390,5,50,53,'50 riders · phone landscape'],
      ['terraces',1024,768,11,8,105,'Vineyard steps · tablet'],
      ['ridge',915,412,12,10,762,'Skyline ridge · phone landscape'],
      ['bluffs',1024,768,13,12,195,'Harbour bluffs · tablet'],
      ['summits',1024,768,14,9,465,'Twin summits · tablet'],
      ['coast',1366,768,6,16,80,'Coast · laptop']
    ]
    for(const [name,width,height,course,total,advance,title] of scenes){
      await page.setViewportSize({width,height})
      await page.evaluate(({course,total,advance})=>{
        document.querySelector('#restart').click()
        const change=(id,value)=>{
          const el=document.getElementById(id)
          el.value=value
          el.dispatchEvent(new Event('change'))
        }
        change('riderCount',total)
        change('course',course)
        window.advance=advance
        document.querySelector('#play').click()
      },{course,total,advance})
      await page.waitForFunction(()=>window.advance===0&&document.querySelector('#course').disabled)
      await page.waitForFunction(()=>document.querySelector('#scene').width===document.querySelector('#world').clientWidth)
      assert.equal(await page.locator('#pack i:visible').count(),total)
      assert.equal(await page.locator('#fieldSize').innerText(),String(total))
      if(name==='ascent'||name==='descent'){
        assert.match(await page.locator('#slopeLabel').innerText(),name==='ascent'?/Climb/:/Descent/)
        assert.match(await page.locator('#nextSlope').innerText(),name==='ascent'?/Steeper|Crest/:/Climb|Valley/)
      }
      await capture(name,title)
      if(['ascent','descent','fork'].includes(name)){
        const before=await page.locator('#remaining').innerText()
        await toggle.click()
        await page.waitForFunction(()=>document.querySelector('#world.first-person')&&document.querySelector('#remaining').textContent!=='15:00')
        assert.equal(await toggle.getAttribute('aria-label'),'Switch to third person')
        assert.equal(await page.inputValue('#course'),String(course))
        assert.equal(await page.locator('#play').innerText(),'Pause race')
        await capture('first-'+name,'First person · '+title)
        await toggle.click()
        assert.equal(await toggle.getAttribute('aria-label'),'Switch to first person')
        assert.equal(await page.locator('#world.first-person').count(),0)
        assert.ok(await page.locator('#remaining').innerText()<=before)
        assert.equal(await page.locator('#course').isDisabled(),true)
      }
    }
    // Advance the same fixed-step equations to specific views, then hold
    // the pose while software WebGL renders and captures the frame.
    await page.evaluate(()=>{
      const step=GravelPhysics.step
      const makeCockpit=createGravelCockpit
      createGravelCockpit=(...args)=>{
        const draw=makeCockpit(...args)
        return (r,w,h,active)=>{
          window.cockpitMoving=active
          draw(r,w,h,active)
        }
      }
      GravelPhysics.step=(r,h,input,w)=>{
        window.lastLean=input.lean
        if(window.trailSteps){
          const {duration,turn,lean}=window.trailSteps
          for(let i=0;i<duration*120;i++){
            step(r,h,{...input,lean:lean??(i>=(duration-turn)*120 ? .78 : 0)},w)
          }
          window.trailSteps=null
        }
        window.solo=r
        return r
      }
      document.querySelector('#gravelTab').click()
    })
    assert.equal(await page.locator('#pack').isVisible(),false)
    assert.equal(await page.locator('.rank').isVisible(),false)
    assert.equal(await page.locator('#riderCount').isDisabled(),true)
    assert.equal(await page.locator('#gravelAssist').isChecked(),true)
    const trails=[
      ['meadow',1280,800,0,9,0,false,'Alpine meadow · tablet landscape'],
      ['talus',915,412,1,7,.75,false,'Talus turn · phone landscape'],
      ['handlebars',1280,800,1,13,0,true,'Ridge cockpit · tablet landscape'],
      ['forest',412,915,2,7,0,true,'Amber forest · phone portrait'],
      ['singletrack',800,1280,0,17,0,false,'Trail junction · tablet portrait']
    ]
    for(const [name,width,height,region,duration,turn,first,title] of trails){
      await page.setViewportSize({width,height})
      await page.evaluate(({region,duration,turn,first})=>{
        const el=id=>document.getElementById(id)
        el('gravelRegion').value=region
        el('restart').click()
        if(el('world').classList.contains('first-person')!==first)el('viewToggle').click()
        window.trailSteps={duration,turn}
        el('play').click()
      },{region,duration,turn,first})
      await page.waitForFunction(()=>window.trailSteps===null&&document.querySelector('#gravelRegion').disabled)
      assert(await page.evaluate(()=>solo.d>12&&solo.speed>0&&document.querySelector('#scene').width===document.querySelector('#world').clientWidth))
      assert.equal(await page.locator('#play').innerText(),'Pause ride')
      assert.equal(await page.locator('#trailMap').isVisible(),true)
      await capture('gravel-'+name,title)
      if(first){
        assert.equal(await page.evaluate(()=>window.cockpitMoving),true)
        await page.evaluate(()=>document.querySelector('#play').click())
        await page.waitForFunction(()=>window.cockpitMoving===false&&document.querySelector('#kph').textContent==='0')
      }
    }
    await page.evaluate(()=>{
      window.trailSteps={duration:4,turn:0}
      document.querySelector('#gravelBrake').dispatchEvent(new KeyboardEvent('keydown',{key:' '}))
    })
    await page.waitForFunction(()=>window.trailSteps===null)
    assert.equal(await page.evaluate(()=>solo.speed),0)
    await page.evaluate(()=>{
      document.querySelector('#gravelBrake').dispatchEvent(new KeyboardEvent('keyup',{key:' '}))
      document.querySelector('#restart').click()
      document.querySelector('#viewToggle').click()
      window.trailSteps={duration:7,turn:0}
      document.querySelector('#play').click()
    })
    await page.waitForFunction(()=>!window.trailSteps&&window.cockpitMoving)
    await page.setViewportSize({width:1024,height:690})
    await page.waitForFunction(()=>document.querySelector('#scene').width===document.querySelector('#world').clientWidth)
    await touch('touchStart',.72)
    await page.waitForFunction(()=>window.lastLean>.69&&window.lastLean<.75)
    const advanceRide=async(duration,lean=0)=>{
      await page.evaluate(arg=>{window.trailSteps=arg},{duration,lean})
      await page.waitForFunction(()=>window.trailSteps===null)
    }
    await advanceRide(1,.72)
    await capture('gravel-touch','Touch steering · first person')
    await touch('touchEnd')
    await page.waitForFunction(()=>window.lastLean===0)
    await advanceRide(3.75,.72)
    assert.equal(await page.locator('#groundName').innerText(),'Rock impact')
    assert.match(await page.locator('#slopeNow').innerText(),/Remount/)
    const impactDistance=await page.evaluate(()=>solo.d)
    await capture('gravel-impact','Over the bars · rock impact')
    await advanceRide(.4)
    assert(await page.evaluate(()=>Math.abs(solo.crash.points.chest.s-solo.crash.points.rear.s)>.5||
      Math.abs(solo.crash.points.chest.x-solo.crash.points.rear.x)>.5))
    await capture('gravel-tumble','Rider and bike · mid-fall')
    await advanceRide(1.9)
    assert(await page.evaluate(()=>!solo.crash&&solo.crashes===1&&solo.speed>0&&window.cockpitMoving))
    assert.ok(await page.evaluate(()=>solo.d)>impactDistance)
    assert.equal(await page.evaluate(()=>steering.active),false)
    await page.evaluate(()=>{
      Object.defineProperties(steering,{active:{get:()=>true},tracked:{get:()=>true},value:{get:()=>-.4}})
    })
    await touch('touchStart',.92)
    await page.waitForFunction(()=>window.lastLean>.8)
    await touch('touchEnd')
    await page.waitForFunction(()=>window.lastLean===-.4)
    await page.uncheck('#manual')
    assert.equal(await bar.getAttribute('role'),null)
    await page.evaluate(()=>document.querySelector('#gameTab').click())
    await page.waitForFunction(()=>document.querySelector('#pack').offsetWidth>0)
    assert.equal(await page.locator('#course').inputValue(),'6')
    assert.equal(await page.locator('#gravelBrake').isVisible(),false)
    await page.evaluate(()=>document.querySelector('#consoleTab').click())
    require('./gallery.cjs')(shots,views)
    await page.context().setOffline(true)
    await page.reload({waitUntil:'domcontentloaded'})
    assert.equal(await page.locator('#mode').textContent(),'Ready to pair')
    assert.deepEqual(errors,[])
    console.log('Console, fullscreen, demo, camera controls, 3D, mobile and offline checks passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
