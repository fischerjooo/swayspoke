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
    const page = await browser.newPage({viewport:{width:1440,height:1100}})
    page.setDefaultTimeout(20000)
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
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+width)
    }
    await page.click('#demo')
    await page.click('#plus')
    assert.equal(await page.locator('#level').textContent(),'13')
    await page.click('#minus')
    await page.click('#pause')
    assert.equal(await page.locator('#start').textContent(),'Resume')
    await page.click('#start')
    await page.click('#fullscreen')
    await page.waitForFunction(()=>document.fullscreenElement!==null)
    await page.click('#fullscreen')
    await page.waitForFunction(()=>document.fullscreenElement===null)
    const capture=async name=>{
      const image=await page.screenshot({path:path.join(shots,name+'.png'),fullPage:true})
      assert(image.length>12000,'Empty screenshot '+name)
    }
    await capture('console')
    await page.click('#config')
    await page.locator('#settings').waitFor({state:'visible'})
    await page.locator('#smoothing').press('ArrowRight')
    await page.click('#done')
    await page.click('#gameTab')
    await page.selectOption('#course','0')
    await page.waitForFunction(()=>document.querySelector('#scene').width>500)
    assert.equal(await page.locator('#play').isDisabled(),false)
    assert.equal(await page.locator('#course option').count(),8)
    await page.check('#manual')
    await page.locator('#pace').press('ArrowRight')
    assert.equal(await page.locator('#paceOut').textContent(),'23 km/h')
    await capture('race')
    await page.click('#consoleTab')
    await page.setViewportSize({width:390,height:844})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile overflow')
    await capture('mobile')
    fs.writeFileSync(path.join(shots,'index.html'),`<!doctype html><meta name="viewport" content="width=device-width"><title>SwaySpoke screenshots</title>
    <style>body{background:#101820;color:white;font:18px system-ui;margin:4%}a{color:aquamarine}img{max-width:100%;border-radius:16px}</style>
    <a href="../">Open SwaySpoke</a><h1>Browser screenshots</h1>`+
    ['console','race','mobile'].map(n=>`<h2>${n}</h2><a href="${n}.png"><img alt="${n}" src="${n}.png"></a>`).join(''))
    await page.context().setOffline(true)
    await page.reload({waitUntil:'domcontentloaded'})
    assert.equal(await page.locator('#mode').textContent(),'Ready to pair')
    assert.deepEqual(errors,[])
    console.log('Console, fullscreen, demo, camera controls, 3D, mobile and offline checks passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
