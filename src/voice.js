// Letia Voice Engine (v52)
// - The three single-take outfit lines use their own recording clocks.
// - Keeps 5 pre-encoded daily greeting clips from public/voice/letia.js
// - Lazily loads public/voice/letia-lines-extra.js (16 daily/gesture/outfit lines, 21 lines total)
//   via <script> so it works on http://, https://, file://, and offline SW cache.
// - Uses verified fixed [start, end] boundaries bundled per segment by default (no per-device tuning needed).
// - Enforces one shared MIN_SEG_SEC (0.15s) across validation, preview, playback, and lip-sync envelope sampling.
// - Preserves original decimal precision (e.g. 2, 3+ decimals) via shared formatSec/formatDiff without rounding.
// - Strictly validates custom overrides from localStorage['letia.voiceBounds.v28'] and falls back to built-in defaults if invalid.
(function(){
  'use strict'
  const BOUNDS_KEY='letia.voiceBounds.v28'
  const EXTRA_SRC='public/voice/letia-lines-extra.js?v=28'
  const MIN_SEG_SEC=0.15
  const BOUND_EPS=1e-6
  const FADE_IN_SEC=0.018
  const FADE_OUT_SEC=0.03
  let extraLoadPromise=null

  function loadExtraScript(){
    if(window.letiaExtraVoice)return Promise.resolve(window.letiaExtraVoice)
    if(extraLoadPromise)return extraLoadPromise
    extraLoadPromise=new Promise((resolve,reject)=>{
      const el=document.createElement('script')
      el.src=EXTRA_SRC
      el.onload=()=>window.letiaExtraVoice?resolve(window.letiaExtraVoice):reject(Error('語音資料格式錯誤'))
      el.onerror=()=>{extraLoadPromise=null;el.remove();reject(Error('找不到 public/voice/letia-lines-extra.js'))}
      document.head.append(el)
    })
    return extraLoadPromise
  }

  function decodeBase64(b64){
    const bin=atob(b64)
    const bytes=new Uint8Array(bin.length)
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
    return bytes.buffer
  }

  function percentile(arr,p){
    if(!arr.length)return 0
    const s=Array.from(arr).sort((a,b)=>a-b)
    const idx=Math.min(s.length-1,Math.max(0,Math.floor(p*(s.length-1))))
    return s[idx]
  }

  function loadSavedBounds(){
    try{
      const raw=JSON.parse(localStorage.getItem(BOUNDS_KEY)||'{}')
      return (raw&&typeof raw==='object'&&!Array.isArray(raw))?raw:{}
    }catch{return {}}
  }

  function computeEnvelope(audioBuf,hopSec=0.01){
    const sr=audioBuf.sampleRate,len=audioBuf.length,chCount=audioBuf.numberOfChannels
    const hop=Math.max(1,Math.round(sr*hopSec))
    const win=Math.min(len,Math.max(hop,Math.round(sr*0.024)))
    const frames=Math.floor(len/hop)
    const rms=new Float32Array(frames)
    const round=new Float32Array(frames)
    const jawMod=new Float32Array(frames)
    const chans=[]
    for(let c=0;c<chCount;c++)chans.push(audioBuf.getChannelData(c))
    const mono=new Float32Array(len)
    if(chCount===1)mono.set(chans[0])
    else{
      const inv=1/chCount
      for(let i=0;i<len;i++){
        let v=0
        for(let c=0;c<chCount;c++)v+=chans[c][i]
        mono[i]=v*inv
      }
    }
    // Precompute Goertzel coefficients for Japanese F1 (340/520/820 Hz) & F2 (1280/2350 Hz) vowel bands.
    const freqs=[340,520,820,1280,2350]
    const coeffs=freqs.map(hz=>2*Math.cos(2*Math.PI*hz/sr))
    const hann=new Float32Array(win)
    for(let i=0;i<win;i++)hann[i]=.5-.5*Math.cos(2*Math.PI*i/Math.max(1,win-1))
    const goertzel=(s0,n,coeff)=>{
      let q1=0,q2=0
      for(let i=0;i<n;i++){
        const q0=coeff*q1-q2+mono[s0+i]*hann[i]
        q2=q1;q1=q0
      }
      return Math.sqrt(Math.max(0,q1*q1+q2*q2-q1*q2*coeff))/Math.max(1,n)
    }
    let smoothR=0,smoothJ=1
    for(let f=0;f<frames;f++){
      const s0=f*hop,s1=Math.min(len,s0+hop)
      let sum=0
      for(let i=s0;i<s1;i++){const v=mono[i];sum+=v*v}
      const e=Math.sqrt(sum/Math.max(1,s1-s0))
      rms[f]=e
      if(e>0.008){
        const w0=Math.max(0,Math.min(len-win,s0-((win-hop)>>1)))
        const n=Math.min(win,len-w0)
        const e340=goertzel(w0,n,coeffs[0])
        const e520=goertzel(w0,n,coeffs[1])
        const e820=goertzel(w0,n,coeffs[2])
        const e1280=goertzel(w0,n,coeffs[3])
        const e2350=goertzel(w0,n,coeffs[4])
        const f1Sum=e340+e520+e820+1e-6
        const f1Open=(e820+e520*.48)/f1Sum
        const f2Front=(e2350-e1280*.72)/(e2350+e1280+1e-6)
        const rawR=Math.max(-.92,Math.min(.92,-f2Front*1.48-(f1Open-.46)*.62))
        const rawJ=Math.max(.68,Math.min(1.36,.68+f1Open*.78))
        smoothR=smoothR*.42+rawR*.58
        smoothJ=smoothJ*.42+rawJ*.58
      }else{
        smoothR*=.65
        smoothJ=smoothJ*.65+.85*.35
      }
      round[f]=smoothR
      jawMod[f]=smoothJ
    }
    return {rms,round,jawMod,hopSec,duration:audioBuf.duration}
  }

  function formatSec(n){
    if(typeof n!=='number'||!Number.isFinite(n))return String(n)
    if(Object.is(n,-0)||n===0)return '0.00'
    const raw=String(n)
    if(/[eE]/.test(raw))return raw
    const dot=raw.indexOf('.')
    if(dot<0)return raw+'.00'
    if(raw.length-dot-1===1)return raw+'0'
    return raw
  }

  function formatDiff(end,start){
    const d=end-start
    if(!Number.isFinite(d))return String(d)
    if(Object.is(d,-0)||d===0)return '0.00'
    return formatSec(Math.abs(d)>=BOUND_EPS?Number(d.toFixed(9)):d)
  }

  function segTitle(segments,idx){
    const seg=segments[idx]
    return seg&&seg.label?'第 '+(idx+1)+' 句「'+seg.label+'」':'第 '+(idx+1)+' 句'
  }

  function validateBounds(bounds,segments,duration){
    const N=Array.isArray(segments)?segments.length:0
    if(!Number.isFinite(duration)||duration<=0){
      return {ok:false,index:-1,field:0,message:'原始錄音長度無效，無法驗證切點。'}
    }
    if(!Array.isArray(bounds)||bounds.length!==N){
      return {ok:false,index:-1,field:0,message:'切點數量與 '+N+' 句台詞不符。'}
    }
    let prevEnd=0
    for(let i=0;i<N;i++){
      const pair=bounds[i]
      const name=segTitle(segments,i)
      if(!Array.isArray(pair)||pair.length!==2){
        return {ok:false,index:i,field:0,message:name+'的時間格式不正確（需為 [起點, 終點]）。'}
      }
      const s=pair[0],e=pair[1]
      if(typeof s!=='number'||!Number.isFinite(s)){
        return {ok:false,index:i,field:0,message:name+'的起點必須是有限數字。'}
      }
      if(typeof e!=='number'||!Number.isFinite(e)){
        return {ok:false,index:i,field:1,message:name+'的終點必須是有限數字。'}
      }
      if(s<0){
        return {ok:false,index:i,field:0,message:name+'的起點（'+formatSec(s)+' 秒）不可小於 0 秒。'}
      }
      if(e<=s){
        return {ok:false,index:i,field:1,message:name+'的終點（'+formatSec(e)+' 秒）必須晚於起點（'+formatSec(s)+' 秒）。'}
      }
      if(e>duration){
        return {ok:false,index:i,field:1,message:name+'的終點（'+formatSec(e)+' 秒）超過原始錄音長度（'+formatSec(duration)+' 秒）。'}
      }
      if(e-s<MIN_SEG_SEC-BOUND_EPS){
        return {ok:false,index:i,field:1,message:name+'的長度（'+formatDiff(e,s)+' 秒）低於最低限制 '+formatSec(MIN_SEG_SEC)+' 秒（不會自動延長至下一句）。'}
      }
      if(i>0&&s<prevEnd){
        const prevName=segTitle(segments,i-1)
        return {ok:false,index:i,field:0,message:name+'的起點（'+formatSec(s)+' 秒）早於上一句'+prevName+'的終點（'+formatSec(prevEnd)+' 秒），兩句時間重疊。'}
      }
      prevEnd=e
    }
    return {ok:true,index:-1,field:0,message:''}
  }

  function getDefaultBounds(segments,duration){
    return segments.map(seg=>[
      Math.max(0,Number(seg.start)||0),
      Math.min(duration,Number(seg.end)||duration)
    ])
  }

  function resolveBounds(grp,override,duration){
    const N=grp.segments.length
    if(override!==undefined&&override!==null){
      const check=validateBounds(override,grp.segments,duration)
      if(check.ok){
        return override.map(b=>[b[0],b[1]])
      }
      console.warn('自訂語音切點無效，已回復內建切點：'+check.message)
    }
    const defaults=getDefaultBounds(grp.segments,duration)
    if(validateBounds(defaults,grp.segments,duration).ok){
      return defaults
    }
    return getDefaultBounds(grp.segments.map((s,i)=>({start:(i/N)*duration,end:((i+1)/N)*duration})),duration)
  }

  function buildLevelsForSlice(env,startSec,endSec,fps=50){
    const dur=Math.max(0,endSec-startSec)
    if(dur<MIN_SEG_SEC-BOUND_EPS){
      return {levels:new Uint8Array(2),round:new Int8Array(2),jawMod:new Uint8Array(2),fps,seconds:dur,startAt:0}
    }
    const count=Math.max(2,Math.ceil(dur*fps))
    const raw=new Float32Array(count)
    const round=new Int8Array(count)
    const jawMod=new Uint8Array(count)
    const hasFormant=!!(env.round&&env.jawMod)
    for(let i=0;i<count;i++){
      const t=startSec+i/fps
      const fIdx=Math.min(env.rms.length-1,Math.max(0,Math.floor(t/env.hopSec)))
      const fNext=Math.min(env.rms.length-1,fIdx+1)
      raw[i]=(env.rms[fIdx]+env.rms[fNext])*0.5
      if(hasFormant){
        const r=(env.round[fIdx]+env.round[fNext])*0.5
        const j=(env.jawMod[fIdx]+env.jawMod[fNext])*0.5
        round[i]=Math.max(-100,Math.min(100,Math.round(r*100)))
        jawMod[i]=Math.max(0,Math.min(255,Math.round(((j-.55)/.90)*255)))
      }else{
        round[i]=0
        jawMod[i]=128
      }
    }
    const peak=Math.max(0.015,percentile(raw,0.95))
    const levels=new Uint8Array(count)
    let first=-1
    for(let i=0;i<count;i++){
      const v=Math.min(1,Math.max(0,(raw[i]-peak*0.09)/(peak*0.91)))
      const lv=Math.round(Math.pow(v,0.86)*255)
      levels[i]=lv
      if(first<0&&lv>=24)first=i
    }
    return {levels,round,jawMod,fps,seconds:dur,startAt:first>=0?first/fps:0}
  }

  // Expose helper so voice-tuner.html shares the exact default verified bounds, validation, fade timing & envelope logic.
  window.letiaVoiceUtils={
    decodeBase64,computeEnvelope,validateBounds,getDefaultBounds,resolveBounds,
    buildLevelsForSlice,loadSavedBounds,formatSec,formatDiff,BOUNDS_KEY,EXTRA_SRC,
    MIN_SEG_SEC,BOUND_EPS,FADE_IN_SEC,FADE_OUT_SEC
  }

  function letiaPreCue(clipId,elapsed){
    const ease=n=>{n=Math.min(1,Math.max(0,n));return n*n*(3-2*n)}
    const w=Math.max(.24,ease(elapsed/.055))
    const shy=/^(pat_0|wink_1|talk_4|outfit_22|greet_4)$/.test(clipId)
    const proud=/^(talk_1|talk_2|sway_0|outfit_21|outfit_23|greet_0|wink_0)$/.test(clipId)
    return {
      wide:(proud?.44:.32)*w,soft:(shy?.24:.18)*w,
      weight:w,mouth:0,round:0,
      lid:shy?.08*w:0,
      frown:clipId==='greet_4'||clipId==='pat_0'?.22*w:0,
      worry:shy?.18*w:0,
      lift:(-1.52-(proud?.68:0))*w,
      asymmetry:(proud?1.40:shy?.88:.68)*w,
      gazeX:(shy?1.18:0)*w,gazeY:(-.40+(shy?.45:0))*w,focus:.08*w,
      jaw:12,curve:(proud?2.4:1.4)*w,roll:(proud?-.016:.014)*w,nod:(-2.4-(proud?1.4:0))*w,
      near:.008*w,hair:.9*w,flush:(shy?.24:.12)*w,shift:.8*w
    }
  }

  function moodPose(clipId,mood,t,sec,beat,hadPad=false){
    const {level:mouth,blink,stress,reset,lead,prePhrase=0,vowelRound=0,jawScale=1,endAt=sec}=beat
    const ease=n=>{n=Math.min(1,Math.max(0,n));return n*n*(3-2*n)}
    const u=Math.min(1,Math.max(0,t)/Math.max(0.1,sec))
    // Pre-speech brow/gaze/chin anticipation (seamless handoff when padded, or inside natural leading silence).
    const startPre=hadPad?(1-ease((t-.06)/.28)):(ease(t/0.06)*(1-ease((t-0.16)/0.28)))
    const pre=Math.max(startPre,prePhrase*.85)
    // Keep expression gracefully present shortly after last audible syllable (endAt) while mouth is already shut.
    const rel=ease((Math.min(sec,endAt+.24)-t)/0.44)
    const weight=ease(t/0.08)*ease((sec-t)/0.24)
    const turn=Math.sin(Math.PI*u)
    const emphasis=Math.sin(Math.PI*2*u)*turn
    const accent=2.9*reset+2.4*stress-3.6*lead
    const pulse=(a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
    const microEye=Math.sin(t*2.95)*.30+Math.sin(t*1.45)*.18
    // Real acoustic F1/F2 vowel shaping: negative round = wide I/E, positive = puckered U/O, jawScale = vertical openness.
    const round=mouth>.015?vowelRound:0
    const jaw=13*jawScale
    const base={
      wide:Math.max(.34*pre+.24*lead+.12*stress,0),soft:(.18*turn+.12*stress)*rel,
      weight,mouth,round,
      lid:Math.max(blink,weight*(.045+.15*reset+.06*stress)),
      frown:0,worry:0,lift:(-1.25*pre-.45*turn-2.15*lead-.8*stress+.85*reset)*rel,asymmetry:(.85*emphasis+.70*pre+.50*stress*Math.sin(t*2.1))*rel,
      gazeX:(-1.7*emphasis+1.1*reset+microEye)*(1-.52*pre)*rel,gazeY:(.35*turn+.9*reset-.32*stress-.36*pre)*rel,focus:.05+.05*pre+.03*stress,
      jaw,curve:(2.3+.75*stress+.55*turn)*rel,roll:0.028*turn,nod:3.5*turn+accent-1.9*pre,
      near:0.02*turn,hair:2.2*emphasis,flush:0.20*turn,shift:2.0*turn
    }
    switch(clipId){
      case 'talk_0':{ // 嗯？我在聽。 (pause 0.16-0.68)
        const ask=pulse(0,.14,.55,.85),att=pulse(.62,.92,1.45,1.82)
        return {...base,wide:Math.max(.52*ask,.34*pre),soft:.42*att*rel,
          lift:(-2.1*ask-.6*att-1.2*pre)*rel,asymmetry:(1.6*ask+.5*att)*rel,
          roll:-.026*ask+.032*att,nod:-3.6*ask+4.5*att+accent,near:.024*att,curve:(2.4+1.0*att)*rel}
      }
      case 'talk_1':{ // 這個蝴蝶結？早上綁了好幾次呢。 (pauses 0.74-1.34, 1.68-1.98)
        const ask=pulse(.12,.38,.78,1.18),shy=pulse(1.22,1.58,2.28,2.72),smirk=pulse(2.22,2.62,3.12,3.46)
        return {...base,wide:Math.max(.58*ask,.34*pre),soft:.55*smirk*rel,
          worry:.36*shy*rel,lift:(-2.2*ask+.4*shy-1.3*smirk-1.2*pre)*rel,
          asymmetry:(1.7*ask+1.8*smirk)*rel,gazeX:(2.6*shy-1.1*ask)*rel,gazeY:(.95*shy-.3*ask)*rel,
          roll:-.035*ask+.042*shy-.032*smirk,nod:-3.8*ask+2.4*shy-2.6*smirk+accent,
          curve:(2.2+1.8*smirk)*rel,flush:.58*shy+.34*smirk}
      }
      case 'talk_2':{ // 想聽旅途的故事嗎？ (pause 0.92-1.14)
        const spark=pulse(.14,.42,1.25,1.65)
        return {...base,wide:Math.max(.56*spark,.38*pre),soft:.48*spark*rel,
          lift:(-2.1*spark-1.3*pre)*rel,asymmetry:(1.9*spark)*rel,
          roll:-.042*spark,nod:-3.4*spark+accent,near:.032*spark,curve:(3.5+.8*stress)*rel,flush:.30*spark}
      }
      case 'talk_3':{ // 今天就到這裡吧，剩下的明天再說。 (pauses 1.50-2.06, 2.50-2.70)
        const ease1=pulse(.16,.55,1.58,2.08),warm2=pulse(1.98,2.45,3.10,3.46)
        return {...base,soft:(.52*ease1+.74*warm2)*rel,
          lid:Math.max(base.lid,window.lidCurve(t-1.74),.18*ease1+.14*warm2),
          lift:(-.8*ease1-.5*warm2-1.0*pre)*rel,asymmetry:(.9*warm2)*rel,
          roll:.034*warm2,nod:4.2*ease1+3.2*warm2+accent,curve:(3.0+1.1*warm2)*rel,flush:.32*warm2}
      }
      case 'talk_4':{ // 有你在，這裡倒是挺像家的。 (pauses 1.02-1.28, 2.20-2.46)
        const avert=pulse(.20,.55,1.45,1.98),back=pulse(2.15,2.62,3.48,3.88)
        return {...base,soft:(.48*avert+.86*back)*rel,worry:.38*avert*rel,
          lid:Math.max(base.lid,.22*avert,.18*back),
          gazeX:(2.85*avert-.4*back)*rel,gazeY:(1.35*avert+.25*back)*rel,
          roll:.036*avert-.022*back,nod:4.5*avert+2.8*back+accent,near:.034*back,
          curve:(2.0+2.1*back)*rel,flush:.64*avert+.54*back}
      }
      case 'pat_0':{ // 喂，我可是隊長……好吧，再一下。 (pauses 0.58-0.82, 2.88-3.56, 3.80-4.14)
        const protest=pulse(.14,.42,2.48,2.98)
        const shyAvert=pulse(2.78,3.18,3.92,4.35)
        const melt=pulse(3.52,4.05,4.78,5.16)
        return {...base,wide:Math.max(.56*protest,.36*pre),soft:(.76*melt)*rel,
          frown:.62*protest*rel,worry:(.58*shyAvert+.42*melt)*rel,
          lid:Math.max(base.lid,window.lidCurve(t-3.12),.26*shyAvert,.38*melt),
          lift:(-2.4*protest+.9*shyAvert-.5*melt-1.3*pre)*rel,
          asymmetry:(2.3*protest-1.1*melt)*rel,
          gazeX:(3.35*shyAvert-.8*protest)*rel,gazeY:(1.65*shyAvert-.45*protest)*rel,
          roll:-.048*protest+.052*melt,nod:-4.8*protest+5.2*melt+accent,
          near:-.016*protest+.032*melt,curve:(1.2-2.6*protest+3.6*melt)*rel,
          flush:Math.min(.92,.48*protest+.84*shyAvert+.76*melt)}
      }
      case 'pat_1':{ // 頭髮亂了，等一下你要幫我綁。 (pauses 0.52-0.82, 2.04-2.62)
        const pout=pulse(.16,.46,1.88,2.38),tease=pulse(2.42,2.85,3.72,4.10)
        return {...base,wide:Math.max(.44*pout,.34*pre),soft:(.68*tease)*rel,
          frown:.38*pout*rel,worry:.24*pout*rel,
          lid:Math.max(base.lid,.22*tease),
          lift:(-1.7*pout-1.1*tease-1.1*pre)*rel,asymmetry:(1.6*pout+2.0*tease)*rel,
          gazeX:(1.8*pout-.6*tease)*rel,gazeY:(.8*pout)*rel,
          roll:-.032*pout+.046*tease,nod:-2.4*pout+4.2*tease+accent,
          near:.028*tease,curve:(1.6-1.0*pout+3.2*tease)*rel,flush:.54*pout+.64*tease}
      }
      case 'wink_0':{ // 看清楚了嗎？只有一瞬間喔。 (pause 0.84-1.32)
        const ask=pulse(.16,.42,.88,1.25),smirk=pulse(1.24,1.56,2.24,2.56)
        return {...base,wide:Math.max(.46*ask,.36*pre),soft:.52*smirk*rel,
          lift:(-2.0*ask-1.4*smirk-1.2*pre)*rel,asymmetry:(2.6*smirk+1.5*ask)*rel,
          roll:-.050*turn,nod:-3.0*ask+2.4*smirk+accent,near:.030*smirk,
          curve:(3.2+1.4*smirk)*rel,flush:.42*turn}
      }
      case 'wink_1':{ // 這招可不能讓隊員們看見。 (pause 0.54-0.88)
        const peek=pulse(.16,.44,1.38,1.88),shy=pulse(1.48,1.92,2.56,2.88)
        return {...base,wide:Math.max(.40*peek,.34*pre),soft:.62*shy*rel,
          worry:.46*peek*rel,frown:.22*peek*rel,
          lid:Math.max(base.lid,.20*shy),
          lift:(-1.5*peek+.4*shy-1.1*pre)*rel,asymmetry:(2.1*peek+1.3*shy)*rel,
          gazeX:(-3.15*peek+1.2*shy)*rel,gazeY:(.6*peek+1.1*shy)*rel,
          roll:.042*peek-.034*shy,nod:2.2*shy+accent,near:.028*shy,
          curve:(2.0+1.9*shy)*rel,flush:.72*turn}
      }
      case 'sway_0':{ // 想偷襲？我已經看穿你的步法了。 (pauses 1.12-1.64, 2.46-2.76)
        const sharp=pulse(.18,.44,1.18,1.58),proud=pulse(1.56,1.98,3.30,3.76)
        return {...base,wide:Math.max(.60*sharp,.42*pre),soft:.44*proud*rel,
          lift:(-2.5*sharp-1.8*proud-1.4*pre)*rel,asymmetry:(2.2*sharp+2.0*proud)*rel,
          roll:-.046*proud+.024*sharp,nod:-4.8*sharp-2.6*proud+accent,
          near:.032*proud,curve:(2.4+2.2*proud)*rel,flush:.30*proud}
      }
      case 'sway_1':{ // 原來是邀我跳舞啊，那就再來一步。 (pauses 0.52-0.78, 1.70-2.14, 2.44-2.66)
        const realize=pulse(.14,.42,1.58,2.04),invite=pulse(2.04,2.42,3.04,3.36)
        return {...base,wide:Math.max(.52*realize,.36*pre),soft:(.48*realize+.76*invite)*rel,
          lift:(-1.9*realize-1.1*invite-1.2*pre)*rel,asymmetry:(1.5*realize+1.7*invite)*rel,
          roll:.046*realize-.048*invite,nod:-2.0*realize+3.6*invite+accent,
          near:.036*invite,curve:(3.1+1.5*invite)*rel,flush:.46*invite}
      }
      case 'listen_0':{ // 這個距離，說悄悄話剛好。 (pause 0.98-1.28)
        const close=pulse(.16,.52,2.60,3.02)
        return {...base,soft:.84*close*rel,lid:Math.max(base.lid,.20*close),
          lift:(-.9*close-1.0*pre)*rel,asymmetry:(1.3*close)*rel,
          roll:.042*close,nod:4.8*close+accent,near:.056*close,
          curve:(3.4+.8*stress)*rel,flush:.52*close}
      }
      case 'listen_1':{ // 有什麼心事？這裡只有我們兩個。 (pauses 1.24-1.70, 2.18-2.42)
        const ask=pulse(.14,.46,1.32,1.72),care=pulse(1.66,2.14,3.52,3.94)
        return {...base,wide:Math.max(.46*ask,.32*pre),soft:.86*care*rel,
          worry:(.52*ask+.34*care)*rel,lid:Math.max(base.lid,.18*care),
          lift:(-1.6*ask+.5*care-1.0*pre)*rel,asymmetry:(1.2*ask-.6*care)*rel,
          roll:-.028*ask+.040*care,nod:5.2*care+accent,near:.044*care,
          curve:(2.0+2.0*care)*rel,flush:.44*care}
      }
      case 'outfit_21':{ // 隊長的披掛稍微重了點。走吧，我帶路。 (pauses 2.76-3.34, 3.74-4.18)
        const poise=pulse(.14,.55,2.65,3.22),leadGo=pulse(3.26,3.72,4.90,5.34)
        return {...base,wide:Math.max(.48*leadGo,.40*pre),soft:.46*leadGo*rel,
          lift:(-1.5*poise-2.1*leadGo-1.3*pre)*rel,asymmetry:(1.4*poise+2.0*leadGo)*rel,
          gazeX:(1.6*poise-1.4*leadGo)*rel,roll:.026*poise-.046*leadGo,
          nod:-3.6*poise+4.4*leadGo+accent,near:.034*leadGo,
          curve:(2.2+2.0*leadGo)*rel,flush:.26*leadGo}
      }
      case 'outfit_22':{ // 今天沒帶劍。只是想陪你走走。 (pauses 0.88-1.14, 1.92-2.42, 2.70-3.12)
        const ease1=pulse(.16,.52,1.88,2.35),avert=pulse(2.15,2.55,3.25,3.75),warm=pulse(3.05,3.55,4.30,4.62)
        return {...base,soft:(.48*ease1+.84*warm)*rel,worry:.36*avert*rel,
          lid:Math.max(base.lid,window.lidCurve(t-2.16),.20*avert,.18*warm),
          gazeX:(2.75*avert-.5*warm)*rel,gazeY:(1.25*avert+.2*warm)*rel,
          roll:.034*avert-.026*warm,nod:3.8*avert+3.0*warm+accent,
          near:.036*warm,curve:(2.2+2.0*warm)*rel,flush:.62*avert+.50*warm}
      }
      case 'outfit_23':{ // 第一支舞，你願意陪我嗎？ (pause 1.02-1.42)
        const poise=pulse(.18,.48,1.08,1.45),invite=pulse(1.36,1.72,2.24,2.56)
        return {...base,wide:Math.max(.56*invite,.38*pre),soft:(.55*poise+.86*invite)*rel,
          lift:(-1.4*poise-1.8*invite-1.2*pre)*rel,asymmetry:(1.6*poise+1.2*invite)*rel,
          roll:-.036*poise+.040*invite,nod:-3.2*poise+4.8*invite+accent,
          near:.042*invite,curve:(2.8+1.8*invite)*rel,flush:.48*invite}
      }
      case 'outfit_24':{ // 看，浪來了喔。……呀！剛、剛才那是海浪的聲音！ (onset 0.16, offset 5.18)
        const alert=pulse(1.45,1.75,2.22,2.42)+pulse(2.55,2.78,3.12,3.42)
        const avert=pulse(3.15,3.45,4.15,4.45)
        const splash=pulse(2.25,2.42,2.62,2.92)
        const shy=pulse(2.75,3.35,4.15,4.78)
        const protest=pulse(3.78,4.28,5.02,5.38)
        const lid=weight*(.05+.15*reset+.06*stress)
        return {...base,jaw:jaw+5.2*splash,curve:(2.1-3.8*splash-1.8*protest)*rel,
          wide:Math.max(alert,.34*pre),soft:.20*shy*rel,
          lid:Math.max(lid*(1-alert),window.lidCurve(t-2.34),.24*avert,.15*protest),
          lift:base.lift-2.5*splash-2.4*alert+1.18*protest,
          frown:.74*protest*rel,worry:.68*shy*rel,gazeX:(3.4*avert-1.7*alert)*rel,gazeY:(1.75*avert+.6*alert)*rel,
          roll:base.roll-.059*splash-.043*protest,nod:base.nod-9*splash+4*protest,
          near:base.near-.029*splash,flush:.74*shy+.39*protest,hair:base.hair+4*splash}
      }
      case 'outfit_25':{ // 剛才的煙火看到了嗎？……你在看我？早說嘛，我就笑給你看了。 (onset 0.12, offset 9.20)
        const away=pulse(4.85,5.15,6.45,6.85)
        const sky=pulse(0,.35,1.15,1.92),ask=pulse(2.75,3.32,3.92,4.35)
        const shy=pulse(4.65,5.35,6.75,7.45),tease=pulse(7.68,8.35,8.98,9.45)
        return {...base,jaw:jaw+1.4*tease,curve:(2.1+2.4*tease)*rel,
          wide:Math.max(.84*ask+.38*sky,.32*pre),soft:tease*rel,
          lid:Math.max(blink,base.lid*(1-ask),window.lidCurve(t-4.82),.31*tease,.19*away),
          lift:base.lift-2.25*ask+.85*shy,worry:.43*shy*rel,
          gazeX:(2.65*sky-3.25*away)*rel,gazeY:(-1.85*sky+1.6*away)*rel,asymmetry:(2.1*ask-1.2*tease)*rel,
          roll:-.031*sky+.047*ask-.042*shy+.034*tease,nod:accent-4*sky+4.6*shy,
          near:.026*ask+.037*tease,flush:.61*shy+.40*tease}
      }
      case 'outfit_26':{ // 問我許了什麼願？希望你平安回來。……每年都一樣。 (onset 0.12, offset 6.40)
        const ask=pulse(0,.38,1.12,1.65),wish=pulse(2.18,2.95,4.15,4.95)
        const lower=pulse(1.95,2.35,4.35,4.85)
        const soft=pulse(4.85,5.42,6.18,6.68)
        return {...base,jaw:jaw*.95,curve:(1.5-3.0*wish+3.0*soft)*rel,wide:Math.max(.54*ask,.32*pre),soft:soft*rel,
          lid:Math.max(base.lid,window.lidCurve(t-4.85),.26*wish,.16*soft),worry:.62*wish*rel,
          lift:base.lift-1.5*ask,gazeY:1.74*lower*rel,gazeX:-1.9*lower*rel,roll:-.036*ask+.027*soft,
          nod:.62*accent+6*wish+3*soft,near:.019*soft,flush:.40*soft}
      }
      default:
        return base
    }
  }

  window.createLetiaVoice=function(button,line,actor,enabled=()=>true){
    let session=null,pendingToken=0
    let extraReadyPromise=null
    const decodedGroups=new Map()
    const idIndex=new Map()

    function ensureCtx(){
      const mgr=window.houseAudio
      const c=mgr?mgr.unlock():null
      if(!c)throw Error('此瀏覽器不支援 Web Audio')
      return c
    }

    function decodeAudio(buf,ctx){
      return window.houseAudio?window.houseAudio.decodeAudio(buf,ctx):ctx.decodeAudioData(buf)
    }

    function state(playing){
      button.setAttribute('aria-label',playing?'停止播放':(enabled()?'點擊播放台詞':'下一句'))
      button.classList.toggle('playing',playing)
      window.houseAudio?.setActive('voice',playing)
      window.__setVoiceDuck?.(playing)
    }

    function stop(){
      pendingToken++
      if(!session)return
      const s=session
      session=null
      try{
        if(s.type==='audio')s.player.pause()
        else if(s.type==='buffer'&&s.source){s.source.onended=null;s.source.stop()}
      }catch{}
      actor()?.voice(null)
      state(false)
    }

    function fail(msg){
      stop()
      line.textContent=msg||'語音播放失敗，請稍後再試或到「設定」微調。'
    }

    // 1. Existing 5 daily greeting clips (public/voice/letia.js) - Web Audio scheduled for exact 100-200ms anticipation
    //    on short-onset clips (greet_0) while preserving natural leading silences (greet_1..4) and instant cancellation.
    const greetingTracks=window.letiaGreetingTracks||[]
    const greetingBuffers=new Map()
    const greetingDecoding=new Map()
    function loadGreetingBuffer(index,track,ctx){
      if(greetingBuffers.has(index))return Promise.resolve(greetingBuffers.get(index))
      if(greetingDecoding.has(index))return greetingDecoding.get(index)
      const p=decodeAudio(decodeBase64(track.mp3).slice(0),ctx).then(buf=>{
        greetingDecoding.delete(index)
        if(!track.round){
          const env=computeEnvelope(buf,0.01)
          const slice=buildLevelsForSlice(env,0,track.seconds,track.fps||40)
          track.round=slice.round
          track.jawMod=slice.jawMod
        }
        greetingBuffers.set(index,buf)
        return buf
      }).catch(err=>{
        greetingDecoding.delete(index)
        throw err
      })
      greetingDecoding.set(index,p)
      return p
    }

    function greetingPose(index,track,t,hadPad){
      const u=Math.min(1,Math.max(0,t)/track.seconds)
      const {level:mouth,blink,stress,reset,lead,prePhrase=0,vowelRound=0,jawScale=1,endAt=track.seconds}=window.speechBeat(track,t)
      const ease=n=>{n=Math.min(1,Math.max(0,n));return n*n*(3-2*n)}
      const startPre=hadPad?(1-ease((t-.06)/.28)):(ease(t/.06)*(1-ease((t-.16)/.28)))
      const pre=Math.max(startPre,prePhrase*.85)
      const rel=ease((Math.min(track.seconds,endAt+.24)-t)/.44)
      const weight=ease(t/.09)*ease((track.seconds-t)/.24)
      const beat=(a,b,r=.12)=>ease((t-a)/r)*ease((b-t)/r)
      const second=ease((t-track.pause)/.36),night=index===3,late=index===4
      const question=[beat(.97,2.15),beat(.24,1.18),0,beat(.26,1.22),beat(.26,1.48)][index]
      const sigh=late?beat(1.78,2.56,.22):0
      const invite=index===1?beat(1.72,3.68,.38):0
      const welcome=index===2?beat(.26,1.10,.24):0
      const turn=Math.sin(Math.PI*u),tilt=[.042,-.050,.030,.052,-.064][index]
      const emphasis=Math.sin(Math.PI*2*u)*turn
      const fallbackRound=[beat(.18,.57),beat(.23,.62)+beat(1.78,2.08),beat(.23,.51)+beat(1.52,1.83),beat(.86,1.25)+beat(1.59,1.82),beat(.44,.74)+beat(1.83,2.44)][index]
      const round=mouth>.015?(track.round?vowelRound:(.10+.52*fallbackRound)):0
      const jaw=(night?11.5:late?15.2:13.2)*jawScale
      return {
        wide:Math.max((late?.34:.64)*question+.46*welcome,.36*pre),soft:Math.max(invite,.86*welcome,night?.78*turn:.42*second)*rel,
        weight,mouth,round,
        lid:Math.max(blink,weight*((night?.16:.05)+.085*stress+.12*reset),.44*sigh,.14*welcome),
        frown:(late?.56*(1-.7*second)+.38*sigh+.26*pre:0)*rel,worry:(night?.32:index===2?.2:late?.30*second:0)*rel,
        lift:((late?-1.45+second*1.9:-.76*turn)-1.85*question-1.65*lead-1.2*pre+.75*reset)*rel,asymmetry:(late?2.7:tilt*(13+20*question))*rel,
        gazeX:(late?3.8*emphasis-2.8*sigh:-2.1*emphasis+1.35*reset)*(1-.52*pre)*rel,gazeY:(night?1.7*turn:1.65*sigh+.92*reset-.32*pre)*rel,focus:.04+.05*pre,
        jaw,curve:(late?-3.6+3.8*second:2.6+1.1*second+.6*stress)*rel,
        roll:tilt*turn,nod:turn*[7,4,6.5,5,-3.8][index]+3*reset+2*stress-3.5*lead+3.8*emphasis+5.5*welcome+4.8*sigh-1.7*pre,
        near:turn*[.024,.026,.034,.046,.016][index]+.020*invite,hair:2.8*emphasis,
        flush:turn*(late?.58:.26),shift:tilt*turn*96
      }
    }

    function greeting(index,subtitle){
      const track=greetingTracks[index]
      if(!track)return
      stop()
      line.textContent=subtitle
      if(!enabled()||document.hidden){state(false);return}
      const tok=pendingToken
      let ctx=null
      try{ctx=ensureCtx()}catch{}
      const needPad=window.speechLead?window.speechLead(track,.145,.110):(index===0?.14:0)
      const hadPad=needPad>.01
      const tapAt=performance.now()
      const tapCtx=ctx?ctx.currentTime:0
      state(true)
      if(!ctx){
        const player=new Audio('data:audio/mpeg;base64,'+track.mp3)
        player.preload='auto'
        const current=session={type:'audio',player,tapAt}
        const finish=()=>{if(session===current)stop()}
        player.addEventListener('ended',()=>{if(player.ended)finish()})
        player.addEventListener('pause',()=>{if(player.paused)finish()})
        player.addEventListener('error',()=>{if(session===current)fail('問候語音播放失敗。')})
        actor()?.voice(()=>{
          if(session!==current)return null
          if(player.paused||player.seeking||player.readyState<2||player.currentTime<0.005){
            return letiaPreCue('greet_'+index,(performance.now()-tapAt)*.001)
          }
          return greetingPose(index,track,player.currentTime,hadPad)
        })
        player.play().catch(()=>{if(session===current)fail()})
        return
      }
      const current=session={type:'buffer',source:null,startAt:Infinity,cueAt:tapCtx,needPad,hadPad,id:'greet_'+index}
      actor()?.voice(()=>{
        if(session!==current)return null
        if(current.source&&Number.isFinite(current.startAt)){
          const t=ctx.currentTime-current.startAt
          if(t<0)return letiaPreCue('greet_'+index,(performance.now()-tapAt)*.001)
          if(t>track.seconds+.04)return null
          return greetingPose(index,track,t,hadPad)
        }
        return letiaPreCue('greet_'+index,(performance.now()-tapAt)*.001)
      })
      function launchGreet(buf){
        if(session!==current||tok!==pendingToken||!enabled()||document.hidden){
          if(session===current)stop()
          return
        }
        const now=ctx.currentTime
        const playAt=Math.max(now,tapCtx+needPad)
        const src=ctx.createBufferSource()
        src.buffer=buf
        src.connect(ctx.destination)
        current.source=src
        current.startAt=playAt
        src.onended=()=>{if(session===current)stop()}
        src.start(playAt)
      }
      function startGreet(buf){
        if(session!==current||tok!==pendingToken||!enabled()||document.hidden){
          if(session===current)stop()
          return
        }
        if(ctx.state==='running'){launchGreet(buf);return}
        window.houseAudio?.ensureRunning(350).then(running=>{
          if(running)launchGreet(buf)
          else if(session===current)stop()
        })
      }
      if(greetingBuffers.has(index))startGreet(greetingBuffers.get(index))
      else loadGreetingBuffer(index,track,ctx).then(startGreet).catch(()=>{if(tok===pendingToken)fail('問候語音播放失敗。')})
    }

    // 2. 16 daily/gesture/outfit lines (batch2) with verified fixed boundaries (deduped concurrent loads).
    function ensureExtraReady(){
      if(decodedGroups.has('batch2'))return Promise.resolve()
      if(extraReadyPromise)return extraReadyPromise
      extraReadyPromise=(async()=>{
        const data=await loadExtraScript()
        const ctx=ensureCtx()
        const saved=loadSavedBounds()
        const grp=data.batch2
        if(!grp||decodedGroups.has('batch2'))return
        const buf=await decodeAudio(decodeBase64(grp.mp3).slice(0),ctx)
        const env=computeEnvelope(buf,0.01)
        const bounds=resolveBounds(grp,saved.batch2,buf.duration)
        const segMap=grp.segments.map((seg,idx)=>{
          const [s,e]=bounds[idx]
          idIndex.set(seg.id,{groupKey:'batch2',index:idx,seg})
          return {...seg,start:s,end:e,env:buildLevelsForSlice(env,s,e,50)}
        })
        decodedGroups.set('batch2',{buffer:buf,env,bounds,segMap})
      })().catch(err=>{extraReadyPromise=null;throw err})
      return extraReadyPromise
    }

    const knownSubtitles=new Map([
      ['嗯？我在聽。','talk_0'],
      ['這個蝴蝶結？早上綁了好幾次呢。','talk_1'],
      ['想聽旅途的故事嗎？','talk_2'],
      ['今天就到這裡吧，剩下的明天再說。','talk_3'],
      ['有你在，這裡倒是挺像家的。','talk_4'],
      ['喂，我可是隊長……好吧，再一下。','pat_0'],
      ['頭髮亂了，等一下你要幫我綁。','pat_1'],
      ['看清楚了嗎？只有一瞬間喔。','wink_0'],
      ['這招可不能讓隊員們看見。','wink_1'],
      ['想偷襲？我已經看穿你的步法了。','sway_0'],
      ['原來是邀我跳舞啊，那就再來一步。','sway_1'],
      ['這個距離，說悄悄話剛好。','listen_0'],
      ['有什麼心事？這裡只有我們兩個。','listen_1'],
      ['隊長的披掛稍微重了點。走吧，我帶路。','outfit_21'],
      ['今天沒帶劍。只是想陪你走走。','outfit_22'],
      ['第一支舞，你願意陪我嗎？','outfit_23']
    ])

    const takes=window.letiaOutfitTakes||{}
    for(const [id,take] of Object.entries(takes))knownSubtitles.set(take.zh,id)

    async function loadClip(id,ctx){
      const take=takes[id]
      if(!take){
        await ensureExtraReady()
        const meta=idIndex.get(id)
        if(!meta)throw Error('找不到台詞')
        const group=decodedGroups.get(meta.groupKey)
        return {buffer:group.buffer,item:group.segMap[meta.index],volume:1}
      }
      if(!decodedGroups.has(id)){
        const buffer=await decodeAudio(decodeBase64(take.mp3),ctx)
        const env=buildLevelsForSlice(computeEnvelope(buffer),0,buffer.duration,50)
        const item={start:0,end:buffer.duration,mood:id,zh:take.zh,env}
        decodedGroups.set(id,{buffer,item,volume:10**(take.db/20)})
      }
      return decodedGroups.get(id)
    }

    async function playExtra(id,subtitleOverride,outfitReady){
      stop()
      const tok=pendingToken
      if(subtitleOverride)line.textContent=subtitleOverride
      if(!enabled()||document.hidden){state(false);return}
      try{
        // Unlock audio on the tap, wait for the costume before the first syllable.
        const ctx=ensureCtx()
        const [{buffer,item,volume}]=await Promise.all([loadClip(id,ctx),outfitReady])
        if(tok!==pendingToken||!enabled()||document.hidden)return
        if(ctx.state!=='running'){
          const running=await window.houseAudio?.ensureRunning(350)
          if(!running||tok!==pendingToken||!enabled()||document.hidden){state(false);return}
        }
        const startAtBuf=Math.max(0,Math.min(buffer.duration,item.start))
        const endAtBuf=Math.max(startAtBuf,Math.min(buffer.duration,item.end))
        const dur=endAtBuf-startAtBuf
        if(dur<MIN_SEG_SEC-BOUND_EPS){
          fail('語音切點長度（'+formatDiff(endAtBuf,startAtBuf)+' 秒）低於最低限制 '+formatSec(MIN_SEG_SEC)+' 秒，已中止播放。')
          return
        }
        // Ensure a genuine 100-200ms pre-speech eye/brow anticipation window on short-onset clips (e.g. talk_0)
        // while preserving natural long leading silences on all other clips without double-delaying.
        const preLead=window.speechLead?window.speechLead(item.env,.145,.110):((item.env.startAt||0)<0.09?0.13:0)
        const hadPad=preLead>.01
        const src=ctx.createBufferSource()
        src.buffer=buffer
        const gain=ctx.createGain()
        const now=ctx.currentTime
        const playAt=now+preLead
        gain.gain.setValueAtTime(0.001,playAt)
        gain.gain.linearRampToValueAtTime(volume,playAt+(takes[id]?.004:FADE_IN_SEC))
        gain.gain.setValueAtTime(volume,playAt+Math.max(FADE_IN_SEC,dur-FADE_OUT_SEC))
        gain.gain.linearRampToValueAtTime(0.001,playAt+dur)
        src.connect(gain);gain.connect(ctx.destination)
        const current=session={type:'buffer',source:src,startAt:playAt,cueAt:now,preLead,hadPad,dur,id}
        line.textContent=subtitleOverride||item.zh
        state(true)
        const {seconds}=item.env
        actor()?.voice(()=>{
          if(session!==current)return null
          const t=ctx.currentTime-current.startAt
          if(t<0)return letiaPreCue(id,ctx.currentTime-current.cueAt)
          if(t>seconds)return null
          return moodPose(id,item.mood,t,seconds,window.speechBeat(item.env,t),hadPad)
        })
        src.onended=()=>{if(session===current)stop()}
        src.start(playAt,startAtBuf,dur)
      }catch(err){
        if(tok===pendingToken){
          console.warn('語音播放失敗',err)
          fail('語音載入失敗：'+(err?.message||'請確認 public/voice/letia-lines-extra.js'))
        }
      }
    }

    function reloadBounds(){
      extraReadyPromise=null
      decodedGroups.clear()
      idIndex.clear()
    }

    function preload(){
      loadExtraScript().catch(()=>{})
    }

    function findExtraBySubtitle(text){
      return knownSubtitles.get(text)||null
    }

    function unlock(){
      try{ensureCtx()}catch{}
    }

    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
    window.addEventListener('pagehide',stop)
    state(false)
    return {
      stop,
      greeting,
      playExtra,
      unlock,
      preload,
      reloadBounds,
      findExtraBySubtitle,
      hasExtra:true,
      hasGreetings:greetingTracks.length===5,
      playing:()=>!!session
    }
  }
})()
