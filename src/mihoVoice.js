// Tracks follow the recording's clock, including real pauses between phrases.
// v61.5: Hardware-scheduled Web Audio pre-speech anticipation (100-200ms per-clip pad
// preserving natural long silences & iPhone Safari tap playback) with instant cancellation.
window.createMihoVoice=function(button,line,actor,enabled){
  const tracks=window.mihoLines
  const bufferCache=new Map()
  const decodeInFlight=new Map()
  const MAX_CACHE=12
  let active=null,lastId=null,playToken=0

  function ensureCtx(){
    return window.houseAudio?window.houseAudio.unlock():null
  }

  function decodeDataUri(src){
    const idx=src.indexOf(',')
    const b64=idx>=0?src.slice(idx+1):src
    const bin=atob(b64)
    const bytes=new Uint8Array(bin.length)
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
    return bytes.buffer
  }

  function touchCache(id,buf){
    if(bufferCache.has(id))bufferCache.delete(id)
    bufferCache.set(id,buf)
    if(bufferCache.size>MAX_CACHE){
      const oldest=bufferCache.keys().next().value
      if(!active||active.id!==oldest)bufferCache.delete(oldest)
    }
  }

  function loadBuffer(id,ctx){
    if(bufferCache.has(id)){
      const hit=bufferCache.get(id)
      touchCache(id,hit)
      return Promise.resolve(hit)
    }
    if(decodeInFlight.has(id))return decodeInFlight.get(id)
    const track=tracks[id]
    if(!track)return Promise.reject(Error('找不到美穗台詞'))
    const p=(window.houseAudio?window.houseAudio.decodeAudio(decodeDataUri(track.src),ctx):ctx.decodeAudioData(decodeDataUri(track.src))).then(buf=>{
      decodeInFlight.delete(id)
      touchCache(id,buf)
      return buf
    }).catch(err=>{
      decodeInFlight.delete(id)
      throw err
    })
    decodeInFlight.set(id,p)
    return p
  }

  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  // Immediate pre-speech anticipation cue (eyes/brows/poise before first syllable, mouth strictly closed).
  function preCue(track,elapsedSec){
    const w=Math.max(.24,ease(elapsedSec/.055))
    const id=track.id
    const curious=/^(talk_[014]|listen_0|wink_1|sway_1|outfit_16)$/.test(id)
    const tender=/^(greet_[234]|pat_0|listen_1|outfit_11|outfit_17)$/.test(id)
    return {
      mouthA:0,mouthB:0,f:0,level:0,mouth:0,
      smile:(tender?.34:.22)*w,question:curious?.26*w:0,hello:.28*w,
      stress:0,reset:0,tilt:(tender?.012:curious?-.011:.008)*w,
      wide:(curious?.34:.22)*w,soft:(tender?.44:.26)*w,weight:w,
      roll:(tender?.008:-.007)*w,nod:-.95*w,near:0,shift:0,flush:(tender?.28:.14)*w,
      lid:tender?.08*w:0,hair:.16*w,jaw:0,curve:(tender?.32:.20)*w,round:0,
      frown:0,worry:0,lift:(curious?1.08:tender?.72:.92)*w,
      asymmetry:(curious?.34:0)*w,gazeX:0,gazeY:-.24*w,focus:0
    }
  }
  function pose(track,t,hadPad=false){
    const {level,blink,stress,reset,weight,lead,prePhrase,endAt}=window.speechBeat(track,t)
    const id=track.id,dur=track.duration
    const pulse=(a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
    // Seamless handoff from preCue (when padded) or smooth rise inside natural leading silence,
    // plus 120-180ms prePhrase anticipation before each resumed clause.
    const startPre=hadPad?(1-ease((t-.06)/.28)):(ease(t/.05)*(1-ease((t-.16)/.26)))
    const pre=Math.max(startPre,prePhrase*.82)
    // Keep warm facial expression gracefully alive slightly past final syllable (endAt) before settling.
    const rel=ease((Math.min(dur,endAt+.22)-t)/.44)
    const turn=weight*Math.sin(Math.PI*t/dur)
    const microEye=Math.sin(t*2.6)*.24+Math.sin(t*1.25)*.14

    // Individualized mature onee-san acting per clip, aligned to real acoustic pauses.
    let smile=.24*turn,question=0,hello=0,laugh=0,shy=0,offer=0,sky=0,phone=0,surprised=0,aside=0,tilt=0,listen=false,nodExtra=0,gazeBiasX=0,gazeBiasY=0,asymExtra=0

    switch(id){
      case 'greet_0': // 早安。咖啡照平常的濃度，好嗎？ (pauses 0.58-0.76, 1.22-1.44)
        hello=pulse(0,.22,.46,.72)
        question=pulse(1.38,1.76,2.08,2.36)
        smile=Math.max(.52*hello,.46*turn)
        tilt=.019*turn-.014*question
        break
      case 'greet_1': // 欸，休息五分鐘好不好？點心我們一人一半。 (pause 1.72-2.24)
        hello=pulse(0,.24,.52,.88)
        question=pulse(.62,1.10,1.52,1.88)
        offer=pulse(2.08,2.48,3.10,3.46)
        smile=Math.max(.36*question,.64*offer,.32*turn)
        tilt=.014*offer-.012*question
        break
      case 'greet_2': // 你回來啦。今天下班路上的天空，好漂亮喔。 (pauses 0.56-1.54, 1.98-2.16, 3.10-3.38)
        hello=pulse(0,.22,.48,.82)
        sky=pulse(1.48,1.88,3.02,3.42)
        smile=Math.max(.56*hello,.62*pulse(3.26,3.68,4.28,4.60),.38*turn)
        tilt=.022*turn
        break
      case 'greet_3': // 辛苦了。我旁邊的位置，幫你留著喔。 (pause 0.80-1.08)
        hello=pulse(0,.22,.56,.86)
        aside=pulse(.94,1.22,1.58,1.82)
        smile=Math.max(.50*hello,.64*pulse(1.04,1.42,1.88,2.14))
        tilt=.024*turn
        nodExtra=2.4*hello
        break
      case 'greet_4': // 啊，你回來啦。攢了好多話想跟你說呢。 (pauses 0.24-0.44, 0.96-1.58)
        surprised=.42*pulse(0,.14,.32,.56)
        hello=pulse(.38,.62,.92,1.26)
        offer=pulse(1.50,1.92,2.78,3.16)
        smile=Math.max(.54*hello,.66*offer)
        tilt=.022*offer
        break
      case 'talk_0': // 嗯？只是想叫我一下？呵呵，這樣啊。 (pauses 0.18-0.78, 1.84-2.38, 2.74-3.04)
        question=pulse(0,.20,.65,1.02)+.72*pulse(.82,1.24,1.62,1.98)
        laugh=.82*pulse(2.28,2.52,2.82,3.12)
        smile=Math.max(.34*question,laugh,.62*pulse(2.92,3.26,3.62,3.86))
        tilt=-.018*question+.022*pulse(2.35,2.75,3.55,3.86)
        break
      case 'talk_1': // 我在手帳上寫了「發呆」。這也是很重要的行程吧？ (pauses 0.68-1.00, 1.82-2.02, 2.56-3.20)
        aside=pulse(.52,.92,2.18,2.62)
        question=pulse(3.12,3.58,4.24,4.60)
        smile=Math.max(.42*aside,.54*question,.34*turn)
        tilt=-.016*aside+.020*question
        break
      case 'talk_2': // 今天便當裡的玉子燒做得很成功。要看照片嗎？ (pauses 0.98-1.36, 3.14-3.58)
        offer=pulse(1.22,1.76,2.84,3.26)
        question=pulse(3.48,3.88,4.34,4.60)
        smile=Math.max(.58*offer,.52*question,.42*turn)
        tilt=.020*offer-.014*question
        break
      case 'talk_3': // 等我一下……好，手機翻過去了。你說。 (pauses 0.80-2.16, 2.34-2.62, 3.66-4.08)
        listen=true
        phone=pulse(.55,.88,2.18,2.54)
        smile=Math.max(.48*pulse(2.48,2.92,4.10,4.44),.26*turn)
        tilt=-.022*turn
        nodExtra=2.2*pulse(3.82,4.06,4.32,4.46)
        break
      case 'talk_4': // 咦，已經這麼晚啦？跟你在一起，時間過得好快。 (pauses 0.36-0.76, 1.82-2.66)
        surprised=.62*pulse(0,.18,.62,1.18)
        question=.68*pulse(.72,1.16,1.62,2.04)
        offer=pulse(2.54,3.02,4.40,4.88)
        smile=Math.max(.64*offer,.36*turn)
        tilt=-.016*question+.024*offer
        break
      case 'pat_0': // 今天，可以再多摸一下嗎？ (pauses 0.80-1.02, 2.10-2.54)
        shy=pulse(.42,.88,2.24,2.84)
        question=.44*pulse(2.40,2.68,2.92,3.10)
        smile=Math.max(.74*pulse(.18,.70,2.62,3.08),.66*shy)
        tilt=.026*turn
        nodExtra=2.6*shy
        break
      case 'pat_1': // 啊，我的髮髻……真是的，好不容易才綁漂亮耶。 (pauses 0.34-1.02, 2.00-2.68, 3.36-3.52)
        surprised=.56*pulse(.04,.20,.64,1.10)
        aside=.62*pulse(1.06,1.42,2.18,2.60)
        smile=Math.max(.56*pulse(2.58,3.12,4.90,5.40),.30*turn)
        shy=.40*pulse(2.65,3.20,4.55,5.15)
        tilt=-.018*surprised+.022*pulse(2.68,3.25,4.85,5.38)
        break
      case 'wink_0': // 剛才那個，是我們兩個的小暗號喔。 (pause 0.58-0.78)
        smile=Math.max(.68*turn,.58*pulse(.72,1.08,1.76,2.04))
        asymExtra=.55*pulse(.68,1.02,1.68,2.00)
        tilt=.022*turn
        break
      case 'wink_1': // 好，換你了……你兩隻眼睛都閉起來了耶？ (pauses 0.26-0.60, 1.64-2.78, 3.32-3.60)
        offer=.55*pulse(.52,.88,1.62,2.15)
        question=.66*pulse(2.68,3.08,3.96,4.28)
        laugh=.52*pulse(3.38,3.68,4.02,4.28)
        smile=Math.max(.44*offer,.64*question,laugh)
        tilt=.014*offer-.020*question
        break
      case 'sway_0': // 啊，就是這個節奏。從早上就在我腦海裡轉個不停。 (pauses 0.24-0.92, 1.98-2.76)
        hello=.48*pulse(0,.18,.42,.78)
        smile=Math.max(.54*turn,.62*pulse(2.68,3.18,4.78,5.32))
        tilt=.024*Math.sin(t*1.65)*weight
        gazeBiasX=.55*Math.sin(t*1.35)
        break
      case 'sway_1': // 右、左……咦？我們兩個方向相反耶。 (pauses 0.40-1.24, 1.76-3.16, 3.46-4.30)
        surprised=.60*pulse(3.04,3.24,3.62,4.05)
        laugh=.56*pulse(4.25,4.68,5.60,6.12)
        smile=Math.max(.38*pulse(0,.35,1.60,2.10),.62*pulse(4.20,4.68,5.80,6.20),laugh)
        tilt=.028*pulse(0,.20,.65,1.15)-.028*pulse(1.15,1.42,1.88,2.35)+.018*laugh
        break
      case 'listen_0': // 嗯，我在聽。後來呢？ (pause 0.92-1.48)
        hello=pulse(0,.24,.64,.96)
        question=.64*pulse(1.42,1.76,2.42,2.76)
        smile=Math.max(.48*hello,.52*question)
        tilt=-.020*question+.012*hello
        nodExtra=2.6*hello
        break
      case 'listen_1': // 還沒想好怎麼說，就先這樣待一會兒吧。 (pauses 1.28-1.80, 2.36-2.54)
        listen=true
        smile=Math.max(.56*turn,.64*pulse(1.70,2.04,2.48,2.68))
        tilt=-.024*turn
        nodExtra=1.8*turn
        break
      case 'outfit_11': // 這袖子有點長，對吧？我就喜歡這樣。 (pauses 0.70-1.02, 2.12-2.92)
        aside=pulse(.08,.38,1.15,1.52)
        question=.56*pulse(1.22,1.58,2.04,2.42)
        smile=Math.max(.42*aside,.68*pulse(2.78,3.16,3.58,3.82))
        gazeBiasY=.65*aside
        tilt=.020*turn
        break
      case 'outfit_12': // 今天的工作到此結束……呵呵，終於不用講敬語了。 (pauses 1.96-2.92, 3.10-3.58)
        laugh=.84*pulse(2.72,3.02,3.34,3.72)
        offer=pulse(3.48,3.88,4.62,5.00)
        smile=Math.max(.30*pulse(0,.35,1.70,2.10),laugh,.68*offer)
        tilt=.024*offer
        nodExtra=2.2*pulse(.95,1.35,1.82,2.12)
        break
      case 'outfit_13': // 欸，趁煙火還沒開始，一起拍張照好嗎？ (pauses 0.26-0.64, 1.86-2.08)
        sky=pulse(.54,.84,1.62,1.98)
        question=.58*pulse(2.02,2.44,3.06,3.40)
        smile=Math.max(.48*sky,.66*question)
        tilt=.020*question
        break
      case 'outfit_16': // 呵呵，怎麼啦？一直這樣盯著我看，連我都會害羞的喔？ (pauses 0.36-0.50, 0.64-0.84, 1.48-1.96, 3.34-3.52)
        laugh=.86*pulse(.06,.24,.40,.68)
        question=Math.max(.74*pulse(.80,1.14,1.46,1.82),.52*pulse(4.18,4.58,4.88,5.08))
        shy=pulse(2.42,3.02,3.96,4.68)
        smile=Math.max(laugh,.70*shy,.56*turn)
        tilt=.022*turn-.014*question
        break
      case 'outfit_17': // 欸，今天再陪我逛一下好嗎？作為謝禮，姊姊請你吃好吃的。 (pauses 0.44-0.62, 1.96-2.26, 4.22-4.88, 5.38-5.58)
        hello=pulse(0,.22,.46,.76)
        aside=.82*pulse(1.18,1.56,2.24,2.62)
        question=.68*pulse(3.38,3.88,4.28,4.62)
        offer=pulse(4.78,5.28,6.62,7.14)
        smile=Math.max(.50*hello,.68*offer,.44*turn)
        tilt=.022*offer-.014*question
        break
      default:
        smile=.42*turn
        tilt=.016*turn
    }

    // Clamp & refine for Miho's mature, composed onee-san aesthetic (never cartoonish or over-wide).
    smile=Math.min(.88,Math.max(smile,.30*stress+.18*reset))*rel
    tilt=Math.max(-.030,Math.min(.030,tilt))*rel
    const glance=pulse(.18,.43,.75,1.04)*(listen?-1:1)*.72
    const lift=(weight*(1.05*lead+.58*stress+.82*hello+1.52*question-.76*reset-.48*smile+1.38*surprised)+pre*(listen?.62:1.02))*rel
    const gazeX=weight*(.88*glance+microEye+gazeBiasX-.54*reset-2.05*shy+1.52*sky-1.28*phone+1.82*aside)*(1-.52*pre)*rel
    const gazeY=(weight*(.54*reset-.20*stress+.24*smile-.42*question+1.06*shy-1.16*sky+1.16*phone+.72*aside+gazeBiasY)-.24*pre)*rel
    const wide=Math.min(.64,Math.max(weight*Math.max(surprised,.58*question,.32*hello,.38*sky,.14*stress),.30*pre))*rel
    const soft=Math.min(.92,Math.max(weight*Math.max(smile,.82*offer,listen?.46*turn:0),.32*pre))*rel
    const keys=track.keys
    let n=1
    while(n<keys.length-1&&keys[n][0]<t)n++
    const a=keys[n-1],b=keys[n]
    const m=ease((t-a[0])/Math.max(1e-4,b[0]-a[0]))
    return {mouthA:a[1],mouthB:b[1],f:m,smile,question:question*rel,hello,level,stress,reset,tilt,wide,soft,
      weight,mouth:level*.84,roll:(.012*smile-.018*question)*rel,nod:(hello*2.6+smile*1.8-question*1.7+nodExtra-1.1*pre)*rel,
      near:0,shift:0,flush:Math.min(.78,smile*.85+.38*shy),
      lid:Math.max(blink,laugh*.88,weight*(1-wide)*(.22*smile+.11*reset+.13*shy+.12*phone)*rel),hair:hello*.44,
      jaw:level,curve:smile,round:0,frown:0,worry:(listen?.45*turn:.56*shy)*rel,
      lift,asymmetry:(.78*question+.28*glance+asymExtra+.34*stress*Math.sin(t*2.1)-.44*offer)*rel,gazeX,gazeY,focus:0}
  }
  function stop(){
    playToken++
    if(!active)return
    const s=active
    active=null
    if(s.timer)clearTimeout(s.timer)
    if(s.source){
      s.source.onended=null
      try{s.source.stop()}catch{}
    }
    if(s.audio){
      s.audio.onended=s.audio.onpause=s.audio.onerror=null
      s.audio.pause()
      try{s.audio.currentTime=0}catch{}
    }
    s.model?.voice(null)
    button.classList.remove('playing')
    button.setAttribute('aria-label',enabled()?'重播美穗台詞':'下一句')
    window.houseAudio?.setActive('miho',false)
    window.__setVoiceDuck?.(false)
  }
  function show(id){
    stop()
    lastId=id
    line.textContent=tracks[id].zh
    button.setAttribute('aria-label',enabled()?'播放美穗台詞':'下一句')
  }
  function play(id){
    show(id)
    if(!enabled()||document.hidden)return
    const track=tracks[id],model=actor()
    if(!track)return
    const ctx=ensureCtx()
    const needPad=window.speechLead?window.speechLead(track,.145,.110):.135
    const hadPad=needPad>.01
    const tapAt=performance.now()
    const tapCtx=ctx?ctx.currentTime:0
    const tok=++playToken
    const session=active={id,model,source:null,audio:null,timer:0,playAt:Infinity,tapAt,needPad,hadPad}
    const fail=()=>{if(active===session){stop();line.textContent='語音未播放，點一下再試。'}}
    button.classList.add('playing')
    button.setAttribute('aria-label','停止美穗語音')
    window.houseAudio?.setActive('miho',true)
    window.__setVoiceDuck?.(true)
    if(!ctx){
      // Fallback for environments without Web Audio.
      const audio=new Audio(track.src)
      audio.preload='auto'
      session.audio=audio
      audio.onended=()=>{if(active===session)stop()}
      audio.onpause=()=>{if(active===session&&audio.paused)stop()}
      audio.onerror=fail
      model?.voice(()=>{
        if(active!==session)return null
        if(!audio.paused&&audio.readyState>=2&&audio.currentTime>0.005)return pose(track,audio.currentTime,hadPad)
        return preCue(track,(performance.now()-tapAt)*.001)
      })
      const go=()=>{if(active===session&&enabled()&&!document.hidden)audio.play().catch(fail)}
      if(needPad>.01)session.timer=setTimeout(go,Math.round(needPad*1000))
      else go()
      return
    }
    model?.voice(()=>{
      if(active!==session)return null
      if(session.source&&Number.isFinite(session.playAt)){
        const t=ctx.currentTime-session.playAt
        if(t<0)return preCue(track,(performance.now()-tapAt)*.001)
        if(t>track.duration+.04)return null
        return pose(track,t,hadPad)
      }
      return preCue(track,(performance.now()-tapAt)*.001)
    })
    function launchBuffer(buf){
      if(active!==session||tok!==playToken||!enabled()||document.hidden){
        if(active===session)stop()
        return
      }
      const now=ctx.currentTime
      const playAt=Math.max(now,tapCtx+needPad)
      const src=ctx.createBufferSource()
      src.buffer=buf
      src.connect(ctx.destination)
      session.source=src
      session.playAt=playAt
      src.onended=()=>{if(active===session)stop()}
      src.start(playAt)
    }
    function startBuffer(buf){
      if(active!==session||tok!==playToken||!enabled()||document.hidden){
        if(active===session)stop()
        return
      }
      if(ctx.state==='running'){launchBuffer(buf);return}
      window.houseAudio?.ensureRunning(350).then(running=>{
        if(running)launchBuffer(buf)
        else if(active===session)stop()
      })
    }
    if(bufferCache.has(id)){
      const hit=bufferCache.get(id)
      touchCache(id,hit)
      startBuffer(hit)
    }else{
      loadBuffer(id,ctx).then(startBuffer).catch(fail)
    }
  }
  function prepare(id){
    if(!enabled()||document.hidden)return
    const ctx=ensureCtx()
    if(ctx&&id&&tracks[id]&&!bufferCache.has(id))loadBuffer(id,ctx).catch(()=>{})
  }
  function preload(id){
    const ctx=window.houseAudio?.peekContext?.()
    if(enabled()&&tracks[id]&&ctx&&!bufferCache.has(id))loadBuffer(id,ctx).catch(()=>{})
  }
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return {stop,show,play,prepare,preload,playing:()=>!!active,lastLine:()=>lastId?tracks[lastId]?.zh:null,replay:fallback=>play(lastId||fallback)}
}
