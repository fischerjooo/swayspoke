'use strict'
;(()=>{
  let promptEvent
  document.getElementById('buildLabel').textContent='SwaySpoke · '+document.getElementById('version').textContent
  const install = document.getElementById('install')
  install.hidden = true
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    promptEvent = event
    install.hidden = false
  })
  install.onclick = async () => {
    const event = promptEvent
    if (!event) return
    promptEvent = null
    install.hidden = true
    await event.prompt()
  }
  window.addEventListener('appinstalled', () => {
    document.getElementById('installPanel').hidden = true
  })
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'})
      .catch(error => console.warn('Offline mode unavailable', error))
  }
})()
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.ready.then(registration => {
    const offer = () => {
      if (!registration.waiting || document.getElementById('updateApp')) return
      const btn=document.createElement('button')
      btn.id='updateApp'
      btn.textContent='Update & reload'
      btn.onclick=()=>{
        if (!confirm('Reload SwaySpoke now? This disconnects the bike and resets your ride.')) return
        navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
        registration.waiting?.postMessage('activate')
      }
      document.querySelector('.tabs').append(btn)
    }
    offer()
    registration.addEventListener('updatefound',()=>{
      registration.installing?.addEventListener('statechange',offer)
    })
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden) registration.update().catch(()=>{})
    })
  })
}
