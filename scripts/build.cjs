const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim()
const revision = git('rev-parse', 'HEAD')
const count = Number(git('rev-list','--first-parent','--count','HEAD'))
const pr = process.env.PR_NUMBER
if (pr && !/^\d+$/.test(pr)) throw Error('Invalid PR number')
const {major} = require('../version.json')
if (!Number.isSafeInteger(major) || major < 1) throw Error('Invalid major version')
const version = 'v' + major + '.' + Math.max(0,count-1) + (pr ? '-beta.'+pr+'.'+revision.slice(0,7) : '')
const site = '_site/'
fs.rmSync(site, {recursive:true,force:true})
fs.cpSync('dist',site,{recursive:true})
function edit(name,fn) {
  const file=site+name
  fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8')))
}
edit('index.html', s => s.replace('Local build',version).replace(/\?v=\d+/g, '?v='+revision.slice(0,12)))
edit('sw.js',s=>s.replace('BUILD_REVISION',revision))
if (pr) {
  edit('camera.js',s=>s.replaceAll('swayspoke.camera','swayspoke.pr'+pr+'.camera'))
  edit('manifest.webmanifest',s=>s.replaceAll('SwaySpoke','SwaySpoke PR '+pr))
  edit('index.html',s=>s.replace('<title>SwaySpoke','<title>Beta '+pr+' · SwaySpoke'))
}
fs.writeFileSync(site+'version.json',JSON.stringify({version,revision})+'\n')
console.log('Built',version,revision)
