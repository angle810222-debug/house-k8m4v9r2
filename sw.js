const version='yui-house-v65.1'
const mediaVersion='yui-house-media-v1'
const coreAssets=[
  "./",
  "./index.html",
  "./voice-tuner.html",
  "./manifest.webmanifest",
  "./public/icon192.png",
  "./public/icon512.png",
  "./public/room/office.webp",
  "./public/room/sakura.webp",
  "./public/room/street.webp",
  "./public/room/guild.jpg",
  "./public/room/town.jpg",
  "./public/room/ballroom.webp",
  "./public/room/festival.jpg",
  "./public/room/restaurant.webp",
  "./public/room/mall.webp",
  "./public/room/coast.webp",
  "./public/room/beach.webp",
  "./public/room/shrine.webp",
  "./public/character/coast-card51.webp?v=63.0",
  "./public/character/hanabi-card51.webp?v=63.0",
  "./public/character/shrine-card51.webp?v=63.0",
  "./public/character/linen-card51.webp?v=65.1",
  "./public/character/gala-card51.webp?v=65.1",
  "./public/character/yukata-card62.webp?v=65.1",
  "./public/character/indigo-card62.webp?v=62.7",
  "./public/character/ivory-card62.webp",
  "./public/character/stroll-card62.webp",
  "./public/character/resort-card62.webp?v=65.0",
  "./public/cubism/live2dcubismcore.min.js",
  "./src/style.css?v=64.1",
  "./public/character/thumbs.js?v=35",
  "./src/animation/gestures.js?v=62.7",
  "./src/animation/portrait.js?v=62.8",
  "./src/animation/scarlet.js?v=65.1",
  "./src/animation/miho.js?v=61.3",
  "./public/voice/letia.js?v=35",
  "./src/delivery.js?v=62.0",
  "./public/voice/letia-outfits.js?v=55.4",
  "./src/voice.js?v=62.0",
  "./public/character/miho34.js?v=35",
  "./src/animation/dresses.js?v=65.1",
  "./src/animation/office.js?v=65.1",
  "./public/voice/miho.js?v=35",
  "./public/voice/miho-outfits.js?v=50",
  "./src/mihoVoice.js?v=62.0",
  "./src/sfx.js?v=62.7",
  "./src/app.js?v=65.1"
]
const runtimeAssets=[
  "./public/character/office-full.webp",
  "./public/character/knit-full.webp",
  "./public/character/suit-full.webp",
  "./public/character/yukata-full.webp?v=65.0",
  "./public/character/resort-full.webp?v=65.0",
  "./public/character/guard-full.webp",
  "./public/character/coast-full.webp?v=65.0",
  "./public/character/linen-full.webp?v=65.0",
  "./public/character/gala-full.webp?v=65.0",
  "./public/character/coast.webp?v=63.0",
  "./public/character/hanabi.webp?v=63.0",
  "./public/character/shrine.webp?v=63.0",
  "./public/character/yukata48.webp?v=65.1",
  "./public/character/indigo48.webp?v=62.7",
  "./public/character/ivory48.webp",
  "./public/character/stroll48.webp",
  "./public/character/resort48.webp?v=65.0",
  "./public/character/miho.js?v=17",
  "./public/character/letia.js?v=24",
  "./public/character/knit.webp",
  "./public/character/suit.webp",
  "./public/character/yukata.webp",
  "./public/character/guard.js?v=33.1",
  "./public/character/linen.webp?v=65.1",
  "./public/character/gala.webp?v=65.1",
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
