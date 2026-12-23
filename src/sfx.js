// Procedural Web Audio game SFX synthesizer (zero external audio files, instant tactile feedback).
window.createGameSfx=(()=>{
  'use strict'
  return function createGameSfx(isEnabled){
    let noiseBuf=null,noiseRate=0
    function ensure(){
      if(!isEnabled()||document.hidden)return null
      const mgr=window.houseAudio
      if(mgr)return mgr.unlock()
      return null
    }
    function tone(c,freq,start,dur,vol,type='sine',endFreq=null){
      const osc=c.createOscillator(),g=c.createGain()
      osc.type=type
      osc.frequency.setValueAtTime(freq,start)
      if(endFreq)osc.frequency.exponentialRampToValueAtTime(endFreq,start+dur)
      g.gain.setValueAtTime(0.0001,start)
      g.gain.linearRampToValueAtTime(vol,start+Math.min(.014,dur*.25))
      g.gain.exponentialRampToValueAtTime(0.0001,start+dur)
      osc.connect(g);g.connect(c.destination)
      osc.start(start);osc.stop(start+dur+.01)
    }
    function whoosh(c,start,dur,vol,freqA,freqB){
      if(!noiseBuf||noiseRate!==c.sampleRate){
        const len=Math.floor(c.sampleRate*.35)
        noiseBuf=c.createBuffer(1,len,c.sampleRate)
        noiseRate=c.sampleRate
        const d=noiseBuf.getChannelData(0)
        for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*.6
      }
      const src=c.createBufferSource(),flt=c.createBiquadFilter(),g=c.createGain()
      src.buffer=noiseBuf
      flt.type='bandpass';flt.Q.value=1.8
      flt.frequency.setValueAtTime(freqA,start)
      flt.frequency.exponentialRampToValueAtTime(freqB,start+dur)
      g.gain.setValueAtTime(0.0001,start)
      g.gain.linearRampToValueAtTime(vol,start+dur*.35)
      g.gain.exponentialRampToValueAtTime(0.0001,start+dur)
      src.connect(flt);flt.connect(g);g.connect(c.destination)
      src.start(start);src.stop(start+dur+.01)
    }
    return {
      play(kind){
        const c=ensure()
        if(!c||c.state==='closed')return
        const t=c.currentTime
        if(kind==='ui'){
          tone(c,620,t,.055,.032,'triangle',780)
        }else if(kind==='close'){
          tone(c,520,t,.06,.028,'triangle',390)
        }else if(kind==='talk'||kind==='tap'){
          tone(c,540,t,.075,.035,'sine',640)
        }else if(kind==='pat'){
          tone(c,587,t,.14,.042,'sine',659)
          tone(c,880,t+.055,.18,.034,'sine',988)
        }else if(kind==='wink'){
          tone(c,784,t,.09,.036,'sine',1046)
          tone(c,1318,t+.045,.15,.028,'triangle')
        }else if(kind==='sway'){
          whoosh(c,t,.22,.038,520,1280)
          tone(c,660,t+.04,.14,.024,'sine',784)
        }else if(kind==='listen'){
          tone(c,392,t,.26,.032,'sine',440)
          tone(c,587,t+.06,.24,.022,'sine',659)
        }else if(kind==='fluster'){
          tone(c,740,t,.08,.038,'triangle',880)
          tone(c,988,t+.055,.09,.038,'triangle',1175)
          tone(c,1318,t+.11,.16,.034,'sine')
        }else if(kind==='outfit'){
          whoosh(c,t,.18,.045,900,2100)
          tone(c,659,t+.07,.16,.035,'sine',880)
        }
      }
    }
  }
})()

// Procedural room-specific ambient soundscape (layered ocean surf, sakura/shrine harmonic chimes,
// festival fireworks, warm guild hearth, and night lounge ambience) sharing window.houseAudio.
window.createRoomAmbience=(()=>{
  'use strict'
  const profiles={
    coast:      {type:'bandpass',freq:320,q:.72,lfoHz:.12,lfoDepth:175,vol:.034,accent:'surf'},
    beach:      {type:'bandpass',freq:360,q:.70,lfoHz:.11,lfoDepth:185,vol:.032,accent:'surf'},
    festival:   {type:'lowpass', freq:460,q:.65,lfoHz:.08,lfoDepth:110,vol:.026,accent:'festival'},
    shrine:     {type:'bandpass',freq:520,q:.95,lfoHz:.10,lfoDepth:160,vol:.024,accent:'chime'},
    office:     {type:'lowpass', freq:260,q:.65,lfoHz:.08,lfoDepth:35, vol:.016,accent:'none'},
    sakura:     {type:'bandpass',freq:480,q:.85,lfoHz:.09,lfoDepth:150,vol:.024,accent:'chime'},
    street:     {type:'bandpass',freq:410,q:.80,lfoHz:.11,lfoDepth:130,vol:.020,accent:'none'},
    town:       {type:'bandpass',freq:390,q:.80,lfoHz:.10,lfoDepth:120,vol:.020,accent:'none'},
    guild:      {type:'lowpass', freq:210,q:.70,lfoHz:.18,lfoDepth:55, vol:.028,accent:'hearth'},
    ballroom:   {type:'lowpass', freq:230,q:.72,lfoHz:.10,lfoDepth:45, vol:.022,accent:'lounge'},
    restaurant: {type:'lowpass', freq:240,q:.70,lfoHz:.12,lfoDepth:40, vol:.020,accent:'lounge'},
    mall:       {type:'bandpass',freq:320,q:.60,lfoHz:.07,lfoDepth:60, vol:.015,accent:'none'}
  }
  const chimeNotes=[1046.5,1174.7,1318.5,1568.0,1760.0]
  const loungeNotes=[523.25,659.25,783.99,987.77]
  return function createRoomAmbience(isEnabled){
    let ctx=null,bedGain=null,accentBus=null,master=null,filter=null,lfo=null,lfoGain=null,pinkBuf=null,started=false
    let roomKey='sakura',ducked=false,accentTimer=0
    function makePinkNoise(c){
      const len=c.sampleRate*4,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0)
      let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0
      for(let i=0;i<len;i++){
        const w=Math.random()*2-1
        b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.96900*b2+w*.1538520
        b3=.86650*b3+w*.3104856;b4=.55000*b4+w*.5329522;b5=-.7616*b5-w*.0168980
        d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.055
        b6=w*.115926
      }
      // Smooth crossfade ends so the 4s loop has zero click.
      const xf=Math.floor(c.sampleRate*.15)
      for(let i=0;i<xf;i++){const u=i/xf;d[i]=d[i]*u+d[len-xf+i]*(1-u)}
      return buf
    }
    function targetMaster(){
      if(!isEnabled()||document.hidden)return 0.0001
      return ducked?.42:1
    }
    function applyProfile(){
      if(!ctx||!started)return
      const p=profiles[roomKey]||profiles.sakura
      const now=ctx.currentTime
      filter.type=p.type
      filter.frequency.setTargetAtTime(p.freq,now,.6)
      filter.Q.setTargetAtTime(p.q,now,.6)
      lfo.frequency.setTargetAtTime(p.lfoHz,now,.6)
      lfoGain.gain.setTargetAtTime(p.lfoDepth,now,.6)
      bedGain.gain.setTargetAtTime(p.vol,now,.45)
      master.gain.setTargetAtTime(targetMaster(),now,.35)
    }
    function scheduleAccent(){
      clearTimeout(accentTimer)
      const p=profiles[roomKey]||profiles.sakura
      if(!started||!isEnabled()||document.hidden||p.accent==='none')return
      const delay=p.accent==='hearth'?2200+Math.random()*3400:
                  p.accent==='surf'?4600+Math.random()*4200:
                  p.accent==='lounge'?6500+Math.random()*7500:
                  5500+Math.random()*7500
      accentTimer=setTimeout(()=>{
        if(!started||!isEnabled()||document.hidden||!ctx)return
        // Never queue oscillators while AudioContext is suspended/interrupted (prevents burst on resume).
        if(ctx.state!=='running'){scheduleAccent();return}
        const now=ctx.currentTime
        if(p.accent==='chime'){
          const freq=chimeNotes[Math.floor(Math.random()*chimeNotes.length)]
          const osc=ctx.createOscillator(),g=ctx.createGain()
          osc.type='sine';osc.frequency.setValueAtTime(freq,now)
          g.gain.setValueAtTime(0.0001,now)
          g.gain.linearRampToValueAtTime(.013,now+.025)
          g.gain.exponentialRampToValueAtTime(0.0001,now+2.4)
          osc.connect(g);g.connect(accentBus)
          osc.start(now);osc.stop(now+2.45)
          // Gentle metallic wind-chime overtone shimmer
          const ov=ctx.createOscillator(),og=ctx.createGain()
          ov.type='sine';ov.frequency.setValueAtTime(freq*2.756,now)
          og.gain.setValueAtTime(0.0001,now)
          og.gain.linearRampToValueAtTime(.0035,now+.015)
          og.gain.exponentialRampToValueAtTime(0.0001,now+1.1)
          ov.connect(og);og.connect(accentBus)
          ov.start(now);ov.stop(now+1.15)
        }else if(p.accent==='surf'&&pinkBuf){
          // Rolling coastal surf wave swell + airy foam wash routed cleanly through master.
          const src=ctx.createBufferSource(),flt=ctx.createBiquadFilter(),g=ctx.createGain()
          src.buffer=pinkBuf;src.loop=true
          flt.type='bandpass';flt.Q.value=.85
          flt.frequency.setValueAtTime(210,now)
          flt.frequency.exponentialRampToValueAtTime(640,now+2.1)
          flt.frequency.exponentialRampToValueAtTime(190,now+5.4)
          g.gain.setValueAtTime(0.0001,now)
          g.gain.linearRampToValueAtTime(.042,now+2.0)
          g.gain.exponentialRampToValueAtTime(0.0001,now+5.5)
          src.connect(flt);flt.connect(g);g.connect(accentBus)
          src.start(now);src.stop(now+5.6)
        }else if(p.accent==='festival'){
          const osc=ctx.createOscillator(),g=ctx.createGain()
          osc.type='sine'
          osc.frequency.setValueAtTime(118+Math.random()*28,now)
          osc.frequency.exponentialRampToValueAtTime(42,now+.42)
          g.gain.setValueAtTime(0.0001,now)
          g.gain.linearRampToValueAtTime(.022,now+.025)
          g.gain.exponentialRampToValueAtTime(0.0001,now+.5)
          osc.connect(g);g.connect(accentBus)
          osc.start(now);osc.stop(now+.52)
          if(pinkBuf){
            // Soft distant firework sparkle tail
            const sp=ctx.createBufferSource(),flt=ctx.createBiquadFilter(),sg=ctx.createGain()
            sp.buffer=pinkBuf;flt.type='highpass';flt.frequency.value=2200
            sg.gain.setValueAtTime(0.0001,now+.14)
            sg.gain.linearRampToValueAtTime(.014,now+.22)
            sg.gain.exponentialRampToValueAtTime(0.0001,now+1.05)
            sp.connect(flt);flt.connect(sg);sg.connect(accentBus)
            sp.start(now+.14);sp.stop(now+1.1)
          }
        }else if(p.accent==='hearth'){
          const osc=ctx.createOscillator(),g=ctx.createGain()
          osc.type='triangle'
          osc.frequency.setValueAtTime(750+Math.random()*900,now)
          g.gain.setValueAtTime(0.0001,now)
          g.gain.linearRampToValueAtTime(.008,now+.004)
          g.gain.exponentialRampToValueAtTime(0.0001,now+.045)
          osc.connect(g);g.connect(accentBus)
          osc.start(now);osc.stop(now+.05)
        }else if(p.accent==='lounge'){
          // Subtle warm night-restaurant resonance (soft distant Rhodes-like harmonic note)
          const freq=loungeNotes[Math.floor(Math.random()*loungeNotes.length)]
          const osc=ctx.createOscillator(),g=ctx.createGain()
          osc.type='sine';osc.frequency.setValueAtTime(freq,now)
          g.gain.setValueAtTime(0.0001,now)
          g.gain.linearRampToValueAtTime(.0075,now+.12)
          g.gain.exponentialRampToValueAtTime(0.0001,now+2.2)
          osc.connect(g);g.connect(accentBus)
          osc.start(now);osc.stop(now+2.25)
        }
        scheduleAccent()
      },delay)
    }
    function start(){
      if(!isEnabled()||document.hidden)return
      const mgr=window.houseAudio
      ctx=mgr?mgr.unlock():null
      if(!ctx)return
      if(!started){
        started=true
        pinkBuf=makePinkNoise(ctx)
        const src=ctx.createBufferSource()
        src.buffer=pinkBuf;src.loop=true
        filter=ctx.createBiquadFilter()
        lfo=ctx.createOscillator()
        lfoGain=ctx.createGain()
        bedGain=ctx.createGain()
        accentBus=ctx.createGain()
        master=ctx.createGain()
        bedGain.gain.value=0.0001
        accentBus.gain.value=1
        master.gain.value=0.0001
        lfo.connect(lfoGain);lfoGain.connect(filter.frequency)
        src.connect(filter);filter.connect(bedGain);bedGain.connect(master)
        accentBus.connect(master)
        master.connect(ctx.destination)
        src.start();lfo.start()
      }
      mgr.setActive('ambience',true)
      applyProfile()
      scheduleAccent()
    }
    function sync(){
      const on=isEnabled()&&!document.hidden
      if(!started){if(on)start();return}
      const mgr=window.houseAudio
      if(on){
        mgr?.setActive('ambience',true)
        mgr?.unlock()
        applyProfile()
        scheduleAccent()
      }else{
        clearTimeout(accentTimer)
        applyProfile()
        mgr?.setActive('ambience',false)
        if(!isEnabled())mgr?.suspendNow()
      }
    }
    document.addEventListener('visibilitychange',sync)
    return {
      unlock(){if(isEnabled())start()},
      isRunning(){return started&&!!ctx&&ctx.state==='running'},
      setRoom(key){roomKey=key||'sakura';if(started)sync()},
      setDuck(on){ducked=!!on;if(started&&ctx)master.gain.setTargetAtTime(targetMaster(),ctx.currentTime,.25)},
      sync
    }
  }
})()
