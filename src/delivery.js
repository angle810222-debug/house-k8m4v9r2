// Shared eyelid trajectory, in seconds.
// Crisp gravity-assisted descent, soft contact hold, and smooth velvety reopening (0.292s).
window.lidCurve=function(elapsed){
  if(elapsed<=0||elapsed>=.292)return 0
  const smooth=x=>x*x*(3-2*x)
  if(elapsed<.086){
    const u=elapsed/.086
    // Slight front-loaded acceleration with a cushioned arrival into lid contact.
    return smooth(u)*.55+(1-(1-u)*(1-u)*(1-u))*.45
  }
  if(elapsed<.124)return 1
  const u=(elapsed-.124)/.168
  // Velvety opening: gentle release off contact, accelerating cleanly, then easing into open eye.
  return 1-smooth(u*(1.18-.18*u))
}
// Audio clock in seconds. Determine phrase breaks, exact speech onset/offset,
// and pre-phrase anticipation once per recording.
// Use smoothed short windows for anti-chatter jaw sync and slower accents for head/brows.
window.speechBeat=(()=>{
  const cache=new WeakMap()
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  function analyse(track){
    const a=track.level||track.levels,fps=track.fps||50
    const duration=track.duration||track.seconds
    const accent=new Float32Array(a.length)
    let gap=0,at=-10,last=-1,first=-1
    const resumes=[]
    for(let i=0;i<a.length;i++){
      const radius=Math.ceil(fps*.21)
      let w=0
      for(let j=-radius;j<=radius;j++){
        const k=1-Math.abs(j)/radius
        w+=k
        accent[i]+=(a[i+j]||0)*k
      }
      accent[i]/=w
      if(a[i]<24)continue
      if(first<0)first=i
      const length=(i-last-1)/fps
      if(last>=0&&length>=.16&&last/fps>.22&&i/fps<duration-.22){
        if(length>gap){gap=length;at=(last+i)/2/fps-.09}
        if(length>=.22)resumes.push(i/fps)
      }
      last=i
    }
    const startAt=first>=0?first/fps:0
    const endAt=last>=0?(last+1)/fps:duration
    // Locate the exact audio timestamp where mouth opening first crosses 0.04,
    // so voice players can pad short-onset clips to 100-200ms without double-delaying long leads.
    const readRaw=(time)=>{
      const x=time*fps,i=Math.floor(x),u=x-i
      if(i<0||i>=a.length)return 0
      return ((a[i]||0)*(1-u)+(a[i+1]||0)*u)/255
    }
    let mouthAt=startAt
    const scanMax=Math.min(duration,0.6)
    for(let s=0;s<=scanMax;s+=.005){
      const e=.10*readRaw(s-.040)+.21*readRaw(s-.020)+.38*readRaw(s)+.21*readRaw(s+.020)+.10*readRaw(s+.040)
      const hg=ease((s-(startAt-.025))/.040)
      const tg=ease((endAt+.035-s)/.055)*ease((duration-s)/.045)
      const lv=ease((e-.060)/.145)*Math.pow(Math.max(0,e),.86)*hg*tg
      if(lv>=.04){mouthAt=s;break}
    }
    const info={a,fps,duration,at,accent,startAt,endAt,mouthAt,resumes}
    cache.set(track,info)
    return info
  }
  function sample(track,t){
    const {a,fps,duration,at,accent,startAt,endAt,mouthAt,resumes}=cache.get(track)||analyse(track)
    function read(series,time){
      if(!series||!series.length)return 0
      const x=time*fps,i=Math.floor(x),u=x-i
      if(i<0||i>=series.length)return 0
      return ((series[i]||0)*(1-u)+(series[i+1]||0)*u)/255
    }
    function readSigned(series,time){
      if(!series||!series.length)return 0
      const x=time*fps,i=Math.floor(x),u=x-i
      if(i<0||i>=series.length)return 0
      return ((series[i]||0)*(1-u)+(series[i+1]||0)*u)/100
    }
    // 5-tap symmetric temporal smoothing eliminates syllable chatter/twitching while keeping peaks crisp.
    const energy=.10*read(a,t-.040)+.21*read(a,t-.020)+.38*read(a,t)+.21*read(a,t+.020)+.10*read(a,t+.040)
    const weight=ease(t/.09)*ease((duration-t)/.16)
    // Strict onset/offset silence gating: mouth stays shut during leading & trailing silence and pauses.
    const headGate=ease((t-(startAt-.025))/.040)
    const tailGate=ease((endAt+.035-t)/.055)*ease((duration-t)/.045)
    const pauseGate=ease((energy-.060)/.145)
    const level=pauseGate*Math.pow(Math.max(0,energy),.86)*headGate*tailGate
    const stress=weight*ease((read(accent,t-.05)-.15)/.62)
    const blink=window.lidCurve(t-at)
    const reset=ease((t-at+.14)/.26)*ease((at+.47-t)/.35)
    // Prepare eyes/brows 100-180ms before phrase onset and after internal pauses.
    const lead=weight*ease((read(accent,t+.11)-.08)/.52)
    let prePhrase=0
    if(startAt>=.06){
      const d=startAt-t
      if(d>-.08&&d<.22)prePhrase=Math.max(prePhrase,ease((.22-d)/.10)*ease((d+.08)/.14))
    }
    for(let r=0;r<resumes.length;r++){
      const d=resumes[r]-t
      if(d>-.06&&d<.20)prePhrase=Math.max(prePhrase,ease((.20-d)/.09)*ease((d+.06)/.12))
    }
    // Optional acoustic F1/F2 vowel shaping channels (when attached by voice analyzer).
    let vowelRound=0,jawScale=1
    if(track.round){
      vowelRound=.25*readSigned(track.round,t-.02)+.50*readSigned(track.round,t)+.25*readSigned(track.round,t+.02)
    }
    if(track.jawMod){
      const j=.25*read(track.jawMod,t-.02)+.50*read(track.jawMod,t)+.25*read(track.jawMod,t+.02)
      jawScale=.55+j*.90
    }
    const jaw=level*(.92+.08*lead)
    return {level:jaw,stress,blink,reset,weight,lead,prePhrase,vowelRound,jawScale,startAt,endAt,mouthAt}
  }
  window.speechLead=function(track,targetSec=.145,naturalOkSec=.110){
    if(!track)return 0
    const info=cache.get(track)||analyse(track)
    if(info.mouthAt>=naturalOkSec)return 0
    return Math.max(0,targetSec-info.mouthAt)
  }
  return sample
})()

// Unified Web Audio manager shared across Letia voice, Miho voice, SFX, and room ambience.
// Prevents multi-AudioContext exhaustion on iOS Safari, handles 'suspended' & 'interrupted' states,
// provides callback-compatible decodeAudioData, and auto-suspends when hidden or idle.
window.houseAudio=(()=>{
  let ctx=null,idleTimer=0
  const active=new Set()
  function getContext(){
    if(ctx&&ctx.state==='closed')ctx=null
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return null
      try{ctx=new AC()}catch{return null}
    }
    return ctx
  }
  function isRunning(){
    return !!ctx&&ctx.state==='running'
  }
  function unlock(){
    clearTimeout(idleTimer)
    const c=getContext()
    if(!c)return null
    if(c.state==='suspended'||c.state==='interrupted'){
      try{
        const p=c.resume()
        if(p&&p.catch)p.catch(()=>{})
      }catch{}
      try{
        const b=c.createBuffer(1,1,c.sampleRate)
        const s=c.createBufferSource()
        s.buffer=b;s.connect(c.destination);s.start(0)
      }catch{}
    }
    return c
  }
  async function ensureRunning(timeoutMs=350){
    const c=unlock()
    if(!c)return null
    if(c.state==='running')return c
    try{
      await Promise.race([
        c.resume(),
        new Promise(r=>setTimeout(r,timeoutMs))
      ])
    }catch{}
    return c.state==='running'?c:null
  }
  function decodeAudio(arrayBuffer,c){
    const ac=c||getContext()
    if(!ac)return Promise.reject(Error('此瀏覽器不支援 Web Audio'))
    return new Promise((resolve,reject)=>{
      let settled=false
      const ok=buf=>{if(!settled){settled=true;resolve(buf)}}
      const fail=err=>{if(!settled){settled=true;reject(err||Error('音訊解碼失敗'))}}
      try{
        const p=ac.decodeAudioData(arrayBuffer,ok,fail)
        if(p&&typeof p.then==='function')p.then(ok,fail)
      }catch(err){fail(err)}
    })
  }
  function scheduleIdleSuspend(){
    clearTimeout(idleTimer)
    if(!ctx||ctx.state!=='running'||active.size>0)return
    idleTimer=setTimeout(()=>{
      if(ctx&&ctx.state==='running'&&active.size===0&&!document.hidden){
        ctx.suspend().catch(()=>{})
      }
    },4500)
  }
  function setActive(tag,on){
    if(on){
      active.add(tag)
      clearTimeout(idleTimer)
    }else{
      active.delete(tag)
      scheduleIdleSuspend()
    }
  }
  function suspendNow(){
    clearTimeout(idleTimer)
    if(ctx&&ctx.state==='running'&&active.size===0){
      ctx.suspend().catch(()=>{})
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      clearTimeout(idleTimer)
      if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})
    }else if(active.size>0){
      unlock()
    }
  })
  return {getContext,peekContext:()=>ctx,isRunning,unlock,ensureRunning,decodeAudio,setActive,suspendNow}
})()
