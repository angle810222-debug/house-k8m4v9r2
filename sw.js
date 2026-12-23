const version='yui-house-v62.4'
const mediaVersion='yui-house-media-v1'
const coreAssets=[
  "./",
  "./index.html",
  "./voice-tuner.html",
  "./manifest.webmanifest",
  "./public/icon192.png",
  "./public/icon512.png",
  "./public/room/sakura.png",
  "./public/room/street.png",
  "./public/room/guild.jpg",
  "./public/room/town.jpg",
  "./public/room/festival.jpg",
  "./public/room/restaurant.webp",
  "./public/room/mall.webp",
  "./public/room/coast.webp",
  "./public/room/shrine.webp",
  "./public/character/coast-card51.webp",
  "./public/character/hanabi-card51.webp",
  "./public/character/shrine-card51.webp",
  "./public/character/indigo-card62.webp",
  "./public/character/ivory-card62.webp",
  "./public/character/stroll-card62.webp",
  "./public/cubism/live2dcubismcore.min.js",
  "./src/style.css?v=62.4",
  "./public/character/thumbs.js?v=35",
  "./src/animation/gestures.js?v=62.0",
  "./src/animation/portrait.js?v=62.0",
  "./src/animation/scarlet.js?v=62.1",
  "./src/animation/miho.js?v=61.3",
  "./public/voice/letia.js?v=35",
  "./src/delivery.js?v=62.0",
  "./public/voice/letia-outfits.js?v=55.4",
  "./src/voice.js?v=62.0",
  "./public/character/miho34.js?v=35",
  "./src/animation/dresses.js?v=56.2",
  "./src/animation/office.js?v=62.0",
  "./public/voice/miho.js?v=35",
  "./public/voice/miho-outfits.js?v=50",
  "./src/mihoVoice.js?v=62.0",
  "./src/sfx.js?v=62.0",
  "./src/app.js?v=62.4"
]
const runtimeAssets=[
  "./public/character/coast.png?v=51",
  "./public/character/hanabi.png?v=51",
  "./public/character/shrine.png?v=51",
  "./public/character/indigo48.png",
  "./public/character/ivory48.png",
  "./public/character/stroll48.png",
  "./public/character/miho.js?v=17",
  "./public/character/letia.js?v=24",
  "./public/character/knit.png",
  "./public/character/suit.png",
  "./public/character/yukata.png",
  "./public/character/guard.js?v=33.1",
  "./public/character/linen.png",
  "./public/character/gala.png",
  "./public/voice/letia-lines-extra.js?v=28"
]
const toScopeHref=rel=>new URL(rel,self.registration.scope).href
const coreHrefSet=new Set(coreAssets.map(toScopeHref))
const runtimeHrefSet=new Set(runtimeAssets.map(toScopeHref))

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version)
  await cache.addAll(coreAssets)
  await self.skipWaiting()
})()))

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const k of await caches.keys()){
    if(k.startsWith('yui-house-')&&k!==version&&k!==mediaVersion)await caches.delete(k)
  }
  const media=await caches.open(mediaVersion)
  for(const req of await media.keys()){
    if(!runtimeHrefSet.has(req.url))await media.delete(req)
  }
  await self.clients.claim()
})()))

self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url)
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return
  const scopePath=new URL(self.registration.scope).pathname
  const subPath=u.pathname.startsWith(scopePath)?u.pathname.slice(scopePath.length):null
  if(r.mode==='navigate'&&(subPath===''||subPath==='index.html'||subPath==='voice-tuner.html')){
    const fallback=subPath==='voice-tuner.html'?'./voice-tuner.html':'./index.html'
    event.respondWith(fetch(r).catch(()=>caches.open(version).then(c=>c.match(toScopeHref(fallback)))))
  }else if(coreHrefSet.has(u.href)){
    event.respondWith(caches.open(version).then(c=>c.match(r)).then(hit=>hit||fetch(r)))
  }else if(runtimeHrefSet.has(u.href)){
    event.respondWith((async()=>{
      const cache=await caches.open(mediaVersion)
      const hit=await cache.match(r)
      if(hit)return hit
      const res=await fetch(r)
      if(res.ok)cache.put(r,res.clone()).catch(()=>{})
      return res
    })())
  }
})
