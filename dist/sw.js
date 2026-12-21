const prefix = 'swayspoke-' + self.registration.scope + '-'
const version = prefix + 'BUILD_REVISION'
const files = [
  './', 'index.html', 'app.js', 'camera.js', 'race.js', 'ride.js', 'scenery.js',
  'gravel-world.js', 'gravel-crash.js', 'gravel-physics.js', 'gravel-sky.js', 'gravel-flora.js', 'gravel-rider.js', 'gravel-render.js', 'gravel-mode.js',
  'ride.css', 'pwa.js', 'three.min.js', 'road.png', 'manifest.webmanifest',
  'icons/mark.svg', 'icons/180.png', 'icons/192.png', 'icons/512.png'
]
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(version)
    const saved = await cache.match(request, {ignoreSearch:true})
    if (saved) return saved
    return fetch(request)
  })())
})
self.addEventListener('message',event=>{
  if (event.data==='activate') event.waitUntil(self.skipWaiting())
})
