const test = require('node:test')
const fs = require('node:fs')
const vm = require('node:vm')
function exercise(...paths){
  const source = paths.map(p=>fs.readFileSync(p,'utf8')).join('\n;\n')
  return vm.runInNewContext(source,{require,console,performance,EventTarget,Event,setTimeout,clearTimeout})
}
test('FTMS and FitPlus acknowledge only the latest queued effort and stop cancels pending writes',
  ()=>exercise('tests/fixtures/bike.js','dist/app.js','tests/fixtures/commands.js'))
test('Camera aspect, partial head, flicker, steering and stale input',
  ()=>exercise('tests/fixtures/video.js','dist/camera.js','tests/fixtures/motion.js'))
test('Mock FTMS hills use a fixed baseline, respect caps and yield to manual controls',
  ()=>exercise('tests/fixtures/bike.js','dist/app.js','tests/fixtures/hills.js'))
