const fs = require('node:fs')
const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const files = fs.readdirSync('dist')
for(const dir of ['dist','scripts','e2e','tests']){
  for(const name of fs.readdirSync(dir).filter(n=>/\.c?js$/.test(n))){
    execFileSync(process.execPath,['--check',dir+'/'+name])
  }
}
const html = fs.readFileSync('dist/index.html','utf8')
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
assert.equal(ids.length,new Set(ids).size,'Duplicate DOM id')
for(const [,ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  if(!ref.startsWith('http')) assert(fs.existsSync('dist/'+ref.split('?')[0]),ref)
}
const manifest=JSON.parse(fs.readFileSync('dist/manifest.webmanifest'))
assert.equal(manifest.scope,'./')
assert.equal(manifest.start_url,'./')
for(const icon of manifest.icons)assert(fs.existsSync('dist/'+icon.src))
const sw=fs.readFileSync('dist/sw.js','utf8')
for(const file of files.filter(f=>/\.(js|html|css|png)$/.test(f)&&f!=='sw.js'))assert(sw.includes("'"+file+"'"),'Missing offline file '+file)
console.log('Syntax, markup references, PWA and offline asset checks passed')
execFileSync('python3',['tests/publishing.py'],{stdio:'inherit'})
