// A pose is measured in artboard pixels, radians and seconds. Each gesture
// starts from the current pose, including when a second touch interrupts it.
// Character-aware, frame-rate-independent multi-chain spring-damper solver (zero-GC):
// root -> mid -> tip hair cascade, independent left/right front locks, airy flyaways,
// crisp metallic pendants, light satin ribbon, and weighty garment cloth drape.
window.secondaryMotion=function(miho=false){
  let last,previous=0,previousY=0
  // 8 independent X+Y channels:
  // 0:root, 1:mid, 2:tip (chained off mid), 3:frontL, 4:frontR, 5:fly (chained off mid), 6:pendant, 7:ribbon, 8:cloth
  const COUNT=9
  const nodes=[],nodesY=[]
  for(let i=0;i<COUNT;i++){nodes.push([0,0]);nodesY.push([0,0])}
  const out={root:0,mid:0,tip:0,frontL:0,frontR:0,fly:0,pendant:0,ribbon:0,cloth:0,
             rootY:0,midY:0,tipY:0,frontLY:0,frontRY:0,flyY:0,pendantY:0,ribbonY:0,clothY:0}
  // Distinct character weight: Letia's long scarlet hair is heavier & slower to cascade;
  // Miho's layered bob + bun is lighter and airier with quicker natural rebound.
  const cfg=miho?[
    [27.0,.86],[21.2,.70],[16.8,.58],[20.0,.64],[22.0,.68],[14.2,.48],[24.8,.36],[19.5,.52],[12.4,.64]
  ]:[
    [24.0,.85],[15.2,.72],[10.6,.60],[17.4,.64],[19.2,.68],[13.5,.54],[23.5,.38],[18.8,.52],[10.4,.68]
  ]
  function follow(node,target,rate,drag,h){
    let v=node[1]+((target-node[0])*rate*rate-2*drag*rate*node[1])*h
    // Velocity clamp prevents any instability after sudden browser hitches or tab switches.
    if(v>240)v=240;else if(v<-240)v=-240
    node[1]=v
    node[0]+=v*h
  }
  return (now,x,active,y=0)=>{
    const rawDt=(now-last)*.001
    last=now
    if(!active||!Number.isFinite(rawDt)||rawDt>.12||rawDt<0){
      for(let i=0;i<COUNT;i++){
        nodes[i][0]=x;nodes[i][1]=0
        nodesY[i][0]=y;nodesY[i][1]=0
      }
    }else if(rawDt>0){
      // Frame-rate independent fixed substepping (<= 1/180s) with strict dt cap (50ms).
      const dt=Math.min(.05,rawDt)
      const count=Math.max(1,Math.ceil(dt*180)),h=dt/count
      const dx=x-previous,dy=y-previousY
      for(let k=1;k<=count;k++){
        const u=k/count
        const drive=previous+dx*u,driveY=previousY+dy*u
        follow(nodes[0],drive,cfg[0][0],cfg[0][1],h)        // root (anchored)
        follow(nodes[1],nodes[0][0],cfg[1][0],cfg[1][1],h)  // mid hair chained off root
        follow(nodes[2],nodes[1][0],cfg[2][0],cfg[2][1],h)  // tips chained off mid (traveling wave)
        follow(nodes[3],drive,cfg[3][0],cfg[3][1],h)        // front lock L (independent inertia)
        follow(nodes[4],drive,cfg[4][0],cfg[4][1],h)        // front lock R (subtle phase offset)
        follow(nodes[5],nodes[1][0],cfg[5][0],cfg[5][1],h)  // light flyaway wisps
        follow(nodes[6],drive,cfg[6][0],cfg[6][1],h)        // metallic earrings / pendants
        follow(nodes[7],drive,cfg[7][0],cfg[7][1],h)        // satin hair bow / ribbon
        follow(nodes[8],drive,cfg[8][0],cfg[8][1],h)        // garment cloth drape
        follow(nodesY[0],driveY,cfg[0][0]*.92,cfg[0][1],h)
        follow(nodesY[1],nodesY[0][0],cfg[1][0]*.92,cfg[1][1],h)
        follow(nodesY[2],nodesY[1][0],cfg[2][0]*.92,cfg[2][1],h)
        follow(nodesY[3],driveY,cfg[3][0]*.92,cfg[3][1],h)
        follow(nodesY[4],driveY,cfg[4][0]*.92,cfg[4][1],h)
        follow(nodesY[5],nodesY[1][0],cfg[5][0]*.92,cfg[5][1],h)
        follow(nodesY[6],driveY,cfg[6][0]*.92,cfg[6][1],h)
        follow(nodesY[7],driveY,cfg[7][0]*.92,cfg[7][1],h)
        follow(nodesY[8],driveY,cfg[8][0]*.92,cfg[8][1],h)
      }
    }
    previous=x;previousY=y
    out.root=Math.tanh((nodes[0][0]-x)/28)
    out.mid=Math.tanh((nodes[1][0]-x)/22)
    out.tip=Math.tanh((nodes[2][0]-x)/19)
    out.frontL=Math.tanh((nodes[3][0]-x)/20)
    out.frontR=Math.tanh((nodes[4][0]-x)/20)
    out.fly=Math.tanh((nodes[5][0]-x)/17)
    out.pendant=Math.tanh((nodes[6][0]-x)/18)
    out.ribbon=Math.tanh((nodes[7][0]-x)/20)
    out.cloth=Math.tanh((nodes[8][0]-x)/24)
    out.rootY=Math.tanh((nodesY[0][0]-y)/24)
    out.midY=Math.tanh((nodesY[1][0]-y)/18)
    out.tipY=Math.tanh((nodesY[2][0]-y)/16)
    out.frontLY=Math.tanh((nodesY[3][0]-y)/17)
    out.frontRY=Math.tanh((nodesY[4][0]-y)/17)
    out.flyY=Math.tanh((nodesY[5][0]-y)/15)
    out.pendantY=Math.tanh((nodesY[6][0]-y)/16)
    out.ribbonY=Math.tanh((nodesY[7][0]-y)/18)
    out.clothY=Math.tanh((nodesY[8][0]-y)/21)
    return out
  }
}
// Torso soft-body dynamics in the 1024-wide costume frame. Profiles are:
// [mobility, angular frequency (rad/s), damping ratio, sternum coupling].
// Calibrated per fabric material: swimsuit > satin gown > soft knit > crisp blouse/dress
// > structured uniform/blazer > wrapped kimono/yukata & obi.
window.createTorsoMotion=(()=>{
  const profiles={
    coast:  [1.08,11.8,.34,.16], // swimsuit: most supple, buoyant natural bounce
    resort: [1.08,11.8,.34,.16], // Miho resort swimsuit: buoyant natural bounce
    ivory:  [0.96,12.6,.38,.24], // satin evening gown: graceful weight, waist belt strictly isolated
    gala:   [0.92,13.0,.39,.28], // crimson evening gown: smooth satin poise
    knit:   [0.94,12.8,.40,.28], // soft knitwear: warm cozy elasticity
    linen:  [0.88,13.8,.42,.34], // light cotton shirt: crisp fabric with natural rebound
    office: [0.84,14.0,.42,.36], // fitted blouse + ID lanyard protection
    stroll: [0.82,14.2,.43,.38], // casual dress + crossbody strap protection
    indigo: [0.80,14.2,.43,.38], // open-collar indigo yukata: relaxed supple drape
    hanabi: [0.78,14.4,.44,.40], // open-collar hanabi yukata: relaxed supple drape
    shrine: [0.78,14.4,.44,.40], // open-collar miko top: supple freedom above obi
    guard:  [0.64,16.0,.50,.50], // structured battle uniform + center zipper pinned
    suit:   [0.58,16.6,.54,.54], // tailored blazer: structured lapel & buttons protected
    yukata: [0.58,16.4,.52,.52]  // sakura yukata + obi wrap
  }
  const fallbackProfile=[.84,14.0,.42,.36]
  function axis(){return {pos:0,velocity:0,target:0}}
  // Advance through a linearly interpolated driver at most 1/180 s per step
  // with strict dt & velocity clamping so frame drops never cause spikes.
  function follow(s,target,w,damping,dt,reset){
    if(reset){s.pos=s.target=target;s.velocity=0;return 0}
    const safeDt=Math.min(.05,Math.max(0,dt))
    if(!safeDt)return s.pos-s.target
    const steps=Math.max(1,Math.ceil(safeDt*180)),h=safeDt/steps
    const dTarget=target-s.target,w2=w*w,damp2=2*damping*w
    for(let i=1;i<=steps;i++){
      const driver=s.target+dTarget*i/steps
      let v=s.velocity+h*((driver-s.pos)*w2-damp2*s.velocity)
      if(v>180)v=180;else if(v<-180)v=-180
      s.velocity=v
      s.pos+=h*v
    }
    s.target=target
    return s.pos-target
  }
  function blend(a,b,link,limit){
    return limit*Math.tanh((a+(b-a)*link*.38)/limit)
  }
  return function createTorsoMotion(){
    const l={sign:-1,x:axis(),y:axis(),dx:0,dy:0}
    const r={sign:1,x:axis(),y:axis(),dx:0,dy:0}
    const out={lx:0,rx:0,ly:0,ry:0,ls:0,rs:0}
    let last=-Infinity,key,level=0
    return function sample(t,outfit,strength,pose,age,tapSide=0){
      const rawDt=t-last
      const reset=outfit!==key||!Number.isFinite(rawDt)||rawDt>.12||rawDt<0||!strength||!level
      key=outfit;last=t
      const dt=reset?0:Math.min(.05,rawDt)
      level=reset?strength:level+(strength-level)*(1-Math.exp(-dt*13))
      if(!strength)return null
      const prof=profiles[key]||fallbackProfile
      const mobility=prof[0],w=prof[1],damping=prof[2],link=prof[3]
      const gain=level*mobility
      // Natural elastic recoil on taps & gestures with directional side bias.
      const impulse=age>0&&age<260?Math.sin(Math.PI*age/260)**2:0
      const breathPhase=t*1.41+.12*Math.sin(t*.7)
      const breath=Math.min(1.3,.5-.5*Math.cos(breathPhase)+(pose.breath||0)*.42)
      const breathWave=Math.sin(breathPhase)
      const x=.86*pose.shift-72*pose.roll+tapSide*6.0*impulse
      const y=.64*pose.nod+pose.cloth*.82-18*impulse+30*pose.near+4.6*breathWave
      const sideBias=72*pose.roll+.072*pose.shift
      // Distinct L/R natural frequencies & micro-damping asymmetry prevent robotic lockstep.
      const rateL=w*.945,rateR=w*1.055
      const dampL=damping*.97,dampR=damping*1.03
      const phaseL=Math.sin(t*1.41-.08)*.85,phaseR=Math.sin(t*1.41+.08)*.85
      l.dx=follow(l.x,x-62*pose.near,rateL*1.05,dampL,dt,reset)
      l.dy=follow(l.y,y-sideBias+phaseL-(tapSide<0?5.5*impulse:tapSide>0?1.8*impulse:0),rateL,dampL,dt,reset)
      r.dx=follow(r.x,x+62*pose.near,rateR*1.05,dampR,dt,reset)
      r.dy=follow(r.y,y+sideBias+phaseR-(tapSide>0?5.5*impulse:tapSide<0?1.8*impulse:0),rateR,dampR,dt,reset)
      // Gravity-weighted vertical response: downward weight settles slightly fuller than upward lift.
      const grav=v=>v>0?v*1.08:v*.90
      const lean=13.5*pose.roll,rise=4.8*breath,spread=1.8*breath
      const dynL=gain*blend(grav(l.dy),grav(r.dy),link,15.5)
      const dynR=gain*blend(grav(r.dy),grav(l.dy),link,15.5)
      out.lx=gain*(blend(l.dx,r.dx,link,11.5)+lean-spread)
      out.rx=gain*(blend(r.dx,l.dx,link,11.5)+lean+spread)
      out.ly=dynL-gain*rise
      out.ry=dynR-gain*rise
      // Subtle volume-preserving squash & stretch without rubber distortion.
      out.ls=Math.tanh(dynL/14.5)*.82+.16*gain*breath
      out.rs=Math.tanh(dynR/14.5)*.82+.16*gain*breath
      return out
    }
  }
})()
// Personality-driven non-repeating idle performance with tranquil quiet gaps,
// smooth interruption fade-out, and explicit reset on outfit swap or motion-off.
window.idlePerformance=function(miho){
  let next=0,last=0,direction=miho?-1:1,ending=false,endingAt=0,hasPose=false
  let currentBeat=-1,lastBeat=-1,deck=[]
  let cachedNight=false,lastHourCheck=-1e9
  let nextSaccade=0,sacX=0,sacY=0,curSacX=0,curSacY=0,returnPulseAt=-1e9,saccadeAway=false,saccadeBlinkAt=-1e9
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  const pulse=(t,a,att,b,rel)=>ease((t-a)/att)*ease((b-t)/rel)
  const out={x:0,y:0,roll:0,nod:0,shift:0,hair:0,warm:0,breath:0,wide:0,soft:0,lid:0,blink:0,brow:0,asym:0}
  const saved={x:0,y:0,roll:0,nod:0,shift:0,hair:0,warm:0,breath:0,wide:0,soft:0,lid:0,blink:0,brow:0,asym:0}
  function zeroOut(lid){
    out.x=out.y=out.roll=out.nod=out.shift=out.hair=0
    out.warm=out.breath=out.wide=out.soft=out.blink=out.brow=out.asym=0
    out.lid=lid
    return out
  }
  function pickBeat(){
    if(!deck.length){
      deck=[0,1,2,3]
      for(let i=deck.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        const tmp=deck[i];deck[i]=deck[j];deck[j]=tmp
      }
      if(deck[0]===lastBeat){
        const tmp=deck[0];deck[0]=deck[1];deck[1]=tmp
      }
    }
    const beat=deck.shift()
    lastBeat=beat
    if(Math.random()<.72)direction=-direction
    return beat
  }
  function setQuiet(now,lid,enabled,busy,dt){
    if(enabled&&!busy){
      if(now>=nextSaccade){
        if(saccadeAway){
          // Deliberate return to viewer with a brief warm eye-contact focus pulse.
          const span=Math.abs(sacX)
          saccadeAway=false
          sacX=0;sacY=0
          returnPulseAt=now
          // Natural gaze-coupled blink (~26%) on wider gaze return for lifelike eye movement.
          if(span>.30&&Math.random()<.26)saccadeBlinkAt=now
          nextSaccade=now+1750+Math.random()*2050
        }else{
          // Natural subtle micro-glance aside (stays well within anatomical iris limits).
          saccadeAway=true
          const side=Math.random()<.5?-1:1
          sacX=side*(.22+Math.random()*(miho?.22:.26))
          sacY=(Math.random()*2-1)*(miho?.15:.13)
          nextSaccade=now+720+Math.random()*780
        }
      }
      // Frame-rate independent snappy saccade tracking + subtle organic fixation shimmer.
      const k=1-Math.exp(-dt*(saccadeAway?17:20))
      curSacX+=(sacX-curSacX)*k
      curSacY+=(sacY-curSacY)*k
      const s=now*.001
      const driftX=.055*Math.sin(s*1.12+(miho?.4:1.7))+.028*Math.cos(s*2.35)
      const driftY=.032*Math.sin(s*.89+.5)
      const retT=(now-returnPulseAt)*.001
      const retAck=retT>=0&&retT<.85?pulse(retT,0,.18,.85,.42):0
      out.x=curSacX+(saccadeAway?driftX*.4:driftX)
      out.y=curSacY+(saccadeAway?driftY*.4:driftY)
      // Calm resting micro-poise without continuous rocking.
      out.roll=.0028*Math.sin(s*.44+(miho?0:1.1))+curSacX*(miho?.008:.006)
      out.nod=.42*Math.sin(s*.58)+curSacY*1.2
      out.shift=0;out.hair=0
      out.warm=Math.max(0,.09*Math.sin(s*.36-.7))+.12*retAck
      out.soft=out.warm*.55+.10*retAck
      out.breath=Math.max(0,.10*Math.sin(s*.33))
      out.wide=.07*retAck;out.blink=window.lidCurve((now-saccadeBlinkAt)*.001);out.brow=0;out.asym=0
      out.lid=lid
      return out
    }
    const kOff=1-Math.exp(-dt*14)
    curSacX*=(1-kOff);curSacY*=(1-kOff)
    saccadeAway=false
    return zeroOut(lid)
  }
  function reset(){
    next=0;last=0;ending=false;endingAt=0;hasPose=false;currentBeat=-1
    nextSaccade=0;sacX=sacY=curSacX=curSacY=0;returnPulseAt=-1e9;saccadeAway=false;saccadeBlinkAt=-1e9
    zeroOut(0)
  }
  function sample(now,busy,enabled=true){
    if(!enabled){
      reset()
      return zeroOut(0)
    }
    const dt=last?Math.min(.06,Math.max(.004,(now-last)*.001)):.016
    if(!last||now-last>500){
      ending=false;hasPose=false;currentBeat=-1
      next=now+(miho?2200:2400)
      nextSaccade=now+850;saccadeAway=false
    }
    if(busy){
      if(hasPose&&!ending){
        ending=true;endingAt=now
        saved.x=out.x;saved.y=out.y;saved.roll=out.roll;saved.nod=out.nod
        saved.shift=out.shift;saved.hair=out.hair;saved.warm=out.warm;saved.breath=out.breath
        saved.wide=out.wide;saved.soft=out.soft;saved.lid=out.lid;saved.blink=0
        saved.brow=out.brow;saved.asym=out.asym
      }
      next=now+(miho?3400:3600)+Math.random()*1200
    }
    last=now
    if(now-lastHourCheck>30000){
      lastHourCheck=now
      const hr=new Date().getHours()
      cachedNight=hr>=23||hr<5
    }
    // Keep Miho's eyes crisp at rest; only apply gentle sleepy lid on Letia late at night.
    const baseLid=enabled&&!miho&&cachedNight&&!busy?0.07:0
    if(ending){
      const fade=1-ease((now-endingAt)/280)
      if(!fade){ending=false;hasPose=false;currentBeat=-1;return setQuiet(now,baseLid,enabled,busy,dt)}
      out.x=saved.x*fade;out.y=saved.y*fade;out.roll=saved.roll*fade;out.nod=saved.nod*fade
      out.shift=saved.shift*fade;out.hair=saved.hair*fade
      out.warm=saved.warm*fade;out.breath=saved.breath*fade
      out.wide=saved.wide*fade;out.soft=saved.soft*fade
      out.brow=saved.brow*fade;out.asym=saved.asym*fade
      out.blink=0
      out.lid=Math.max(baseLid,saved.lid*fade)
      return out
    }
    const t=(now-next)*.001
    if(t<0)return setQuiet(now,baseLid,enabled,busy,dt)
    if(currentBeat<0)currentBeat=pickBeat()
    const durs=miho?[4.5,4.2,4.1,3.9]:[4.4,4.2,4.0,3.9]
    const dur=durs[currentBeat]
    if(t>=dur){
      hasPose=false;currentBeat=-1;saccadeAway=false
      // Calm quiet gap between distinct personality beats.
      next=now+(miho?3800:4000)+Math.random()*2800
      nextSaccade=now+1200+Math.random()*900
      return setQuiet(now,baseLid,enabled,busy,dt)
    }
    // Ease micro-saccade smoothly back to 0 during a structured beat.
    curSacX*=.86;curSacY*=.86
    let x=0,y=0,roll=0,nod=0,shift=0,hair=0,warm=0,breath=0,wide=0,soft=0,lid=baseLid,blink=0,brow=0,asym=0
    if(!miho){
      // Letia: occasional subtle chin lift, brief glance aside then look back, confident smile,
      // and head tilt with delayed long-hair & earring follow-through.
      if(currentBeat===0){
        // Chin lift -> brief glance aside -> look back with confident smile
        const lift=pulse(t,.08,.55,2.55,.95)
        const glance=pulse(t,.18,.22,1.62,.36)
        const smile=pulse(t,1.52,.52,dur,.95)
        x=direction*glance*1.48
        y=-.24*glance-.10*lift
        nod=-6.2*lift+1.4*smile
        roll=-direction*.036*lift+direction*.018*smile
        shift=-direction*4.5*lift+direction*2.5*smile
        hair=-direction*6.5*lift+direction*3.5*smile
        warm=.92*smile;soft=.48*smile;wide=.24*glance
        brow=-1.05*lift-.45*smile;asym=direction*(.85*lift+1.15*smile)
      }else if(currentBeat===1){
        // Side head tilt so long hair and earrings visibly follow a beat later + confident smile
        const tilt=pulse(t,.06,.44,2.75,.95)
        const smile=pulse(t,.45,.55,dur,.92)
        roll=direction*.056*tilt
        shift=direction*7.5*tilt
        hair=direction*12.5*tilt
        nod=-3.4*tilt+1.2*smile
        x=-direction*.32*tilt
        y=-.08*tilt
        warm=.88*smile;soft=.46*smile
        brow=-.75*tilt;asym=direction*.95*smile
      }else if(currentBeat===2){
        // Brief side look -> deliberate return to eye contact + composed smile
        const glance=pulse(t,.12,.18,1.55,.32)
        const turn=pulse(t,.22,.46,2.25,.82)
        const back=pulse(t,1.58,.48,dur,.88)
        x=direction*glance*1.58
        y=-.46*glance
        roll=direction*.038*turn
        shift=direction*5.2*turn
        hair=direction*8.5*turn
        nod=-4.4*turn+1.8*back
        wide=.34*glance;warm=.76*back;soft=.42*back
        brow=-.85*glance-.35*back;asym=direction*.8*back
      }else{
        // Composed breath + subtle chin poise + confident warm smile
        const br=pulse(t,.15,.85,2.75,1.05)
        const smile=pulse(t,.75,.65,dur,.95)
        breath=.85*br
        nod=-3.2*br+1.2*smile
        roll=direction*.024*br
        shift=direction*3.0*br
        hair=direction*4.5*br
        warm=.74*smile;soft=.40*smile
        brow=-.55*br;asym=direction*.65*smile
      }
    }else{
      // Miho: occasional gentle head dip then look up, soft head tilt, warm gentle smile,
      // reusing her existing lidCurve blink trajectory whenever eyes close.
      if(currentBeat===0){
        // Gentle head dip + downward gaze (with clean natural blink) -> look up with warm smile
        const dip=pulse(t,.08,.58,1.88,.68)
        const lookUp=pulse(t,1.68,.55,dur,.95)
        nod=7.2*dip-1.6*lookUp
        roll=direction*.024*dip-direction*.022*lookUp
        shift=direction*2.5*dip
        y=1.18*dip-.26*lookUp
        x=direction*.34*dip
        blink=window.lidCurve(t-.34)
        warm=.96*lookUp;soft=.82*lookUp
        brow=.52*lookUp-.25*dip
      }else if(currentBeat===1){
        // Soft affectionate head tilt + warm gentle smile
        const tilt=pulse(t,.08,.56,2.75,.95)
        const smile=pulse(t,.38,.58,dur,.92)
        roll=direction*.054*tilt
        shift=direction*4.6*tilt
        hair=direction*7.5*tilt
        nod=2.8*tilt
        x=-direction*.28*tilt
        y=-.08*tilt
        warm=.92*smile;soft=.76*smile
        brow=.46*smile
      }else if(currentBeat===2){
        // Soft glance aside -> gentle return to viewer + warm smile
        const glance=pulse(t,.14,.22,1.58,.38)
        const turn=pulse(t,.24,.52,2.25,.85)
        const back=pulse(t,1.52,.52,dur,.92)
        x=direction*glance*1.26
        y=.20*glance-.12*back
        roll=direction*.036*turn
        shift=direction*3.2*turn
        hair=direction*5.2*turn
        nod=2.4*turn+1.6*back
        warm=.84*back;soft=.68*back;wide=.18*glance
        brow=.38*back
      }else{
        // Calm gentle breath + clean natural blink + soft smile
        const br=pulse(t,.15,.85,2.75,1.05)
        const smile=pulse(t,.82,.62,dur,.92)
        breath=.82*br
        blink=window.lidCurve(t-.52)
        roll=direction*.024*br
        nod=2.8*br
        warm=.86*smile;soft=.72*smile
        brow=.36*smile
      }
    }
    hasPose=true
    out.x=x+curSacX;out.y=y+curSacY;out.roll=roll;out.nod=nod
    out.shift=shift;out.hair=hair;out.warm=warm;out.breath=breath
    out.wide=wide;out.soft=soft;out.lid=lid;out.blink=blink
    out.brow=brow;out.asym=asym
    return out
  }
  sample.reset=reset
  return sample
}
// Persistent emotional afterglow + cursor hover proximity response (zero-GC).
window.createMoodTracker=function(){
  let flush=0,smile=0,soft=0,wide=0,shy=0
  let hoverZone=null
  let hf=0,hsm=0,hso=0,hw=0,hnod=0,hnear=0
  const zero={flush:0,smile:0,soft:0,wide:0,nod:0,near:0,shy:0,active:false}
  const out={flush:0,smile:0,soft:0,wide:0,nod:0,near:0,shy:0,active:false}
  return {
    onReact(kind,combo=1){
      if(kind==='pat'){
        flush=Math.max(flush,.58);smile=Math.max(smile,.68);soft=Math.max(soft,.58);shy=Math.max(shy,.32)
      }else if(kind==='wink'){
        flush=Math.max(flush,.38);smile=Math.max(smile,.62);soft=Math.max(soft,.34)
      }else if(kind==='listen'){
        flush=Math.max(flush,.46);smile=Math.max(smile,.52);soft=Math.max(soft,.54)
      }else if(kind==='sway'){
        flush=Math.max(flush,.28);smile=Math.max(smile,.5);soft=Math.max(soft,.38)
      }else if(kind==='fluster'||combo>=3){
        flush=Math.max(flush,.88);smile=Math.max(smile,.42);soft=Math.max(soft,.26);wide=Math.max(wide,.45);shy=Math.max(shy,.78)
      }else if(kind==='talk'){
        flush=Math.max(flush,.18);smile=Math.max(smile,.34);soft=Math.max(soft,.2)
      }
    },
    onSpeechEnd(w=0.32,s=0.36,sh=0){
      flush=Math.max(flush,Math.min(.78,w))
      smile=Math.max(smile,Math.min(.72,s))
      soft=Math.max(soft,Math.min(.68,s*.9))
      if(sh>.05)shy=Math.max(shy,Math.min(.65,sh))
    },
    setHover(zone){hoverZone=zone||null},
    reset(){flush=smile=soft=wide=shy=0;hoverZone=null;hf=hsm=hso=hw=hnod=hnear=0},
    sample(dt,enabled){
      if(!enabled)return zero
      const d=Math.min(.08,Math.max(0,dt||.016))
      const decay=Math.exp(-d/8.5),fastDecay=Math.exp(-d/3.2)
      flush*=decay;smile*=decay;soft*=decay;shy*=decay;wide*=fastDecay
      if(flush<.004)flush=0;if(smile<.004)smile=0;if(soft<.004)soft=0;if(shy<.004)shy=0;if(wide<.004)wide=0
      let tf=0,tsm=0,tso=0,tw=0,tnod=0,tnear=0
      if(hoverZone==='hair'){tf=.22;tsm=.34;tso=.24;tw=.22;tnod=-5.2;tnear=.016}
      else if(hoverZone==='face'){tf=.42;tsm=.4;tso=.3;tw=.14;tnod=1.5;tnear=.022}
      else if(hoverZone==='body'){tf=.08;tsm=.16;tso=.1;tnear=.009}
      const k=1-Math.exp(-d*6.5)
      hf+=(tf-hf)*k;hsm+=(tsm-hsm)*k;hso+=(tso-hso)*k;hw+=(tw-hw)*k;hnod+=(tnod-hnod)*k;hnear+=(tnear-hnear)*k
      out.flush=Math.min(1,Math.max(flush,hf)+flush*hf*.25)
      out.smile=Math.min(1,Math.max(smile,hsm))
      out.soft=Math.min(1,Math.max(soft,hso))
      out.wide=Math.min(1,Math.max(wide,hw))
      out.nod=hnod;out.near=hnear;out.shy=shy
      out.active=out.flush>.01||out.smile>.01||out.soft>.01||out.wide>.01||Math.abs(hnod)>.08||hnear>.001
      return out
    }
  }
}
window.createGestures=function(miho){
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  const keys=['roll','shift','nod','near','hair','smile','flush','left','right','cloth']
  const rest={roll:0,shift:0,nod:0,near:0,hair:0,smile:0,flush:0,left:0,right:0,cloth:0}
  const out={roll:0,shift:0,nod:0,near:0,hair:0,smile:0,flush:0,left:0,right:0,cloth:0}
  let action=null
  function sample(now){
    if(!action)return rest
    const {kind,side,at,from,until}=action
    const t=Math.max(0,(now-at)/1000)
    const pulse=(start,attack,end,tail)=>ease((t-start)/attack)*ease((end-t)/tail)
    out.roll=out.shift=out.nod=out.near=out.hair=out.smile=out.flush=out.left=out.right=out.cloth=0
    if(kind==='pat'){
      const weight=pulse(0,.33,2.06,.68)
      const rock=Math.sin((t-.33)*(miho?5.1:4.4))
      out.roll=weight*side*((miho?.106:.074)+.034*rock)
      out.nod=weight*((miho?24:18)+9*Math.cos(t*7))
      out.shift=-weight*side*10
      out.left=out.right=pulse(.055,.17,miho?1.49:1.18,.32)
      out.smile=weight*(miho?.45:.27)
      out.flush=weight*(miho?.83:1)
      out.hair=weight*side*(8*Math.sin(t*5.5)-4)
      out.cloth=weight*3.5*Math.sin(t*6.4-.6)
    }else if(kind==='wink'){
      const tilt=pulse(0,.24,1.38,.64)
      if(side<0)out.left=pulse(.05,.11,miho?.69:.82,.195)
      else out.right=pulse(.05,.11,miho?.69:.82,.195)
      out.roll=-side*tilt*(miho?.093:.112)
      out.shift=side*tilt*11
      out.nod=tilt*(miho?6:-5)+7*pulse(0,.14,.42,.26)
      out.smile=pulse(.025,.21,1.28,.5)*(.88+.09*Math.cos(12*t))
      out.flush=tilt*.72
      out.hair=tilt*side*12*Math.sin(t*6)
      out.cloth=tilt*3*Math.sin(t*8)
    }else if(kind==='sway'){
      // Shoulders lead, the outer hair and pendants follow and settle last.
      const step=pulse(0,miho?.36:.28,1.03,.62)-.35*pulse(.73,.33,1.82,.66)
      const follow=pulse(.09,.37,1.18,.63)-.38*pulse(.85,.38,2,.63)
      out.shift=side*(miho?46:57)*step
      out.roll=side*(miho?.093:.079)*follow
      out.nod=step*9+5*pulse(.82,.18,1.42,.39)
      out.hair=side*(follow-step)*(miho?39:58)
      out.smile=pulse(.2,.19,1.54,.48)*(miho?.77:.42)
      out.left=out.right=pulse(.78,.092,1.05,.14)
      out.cloth=step*3.4
    }else if(kind==='listen'){
      const weight=ease(t/(miho?.51:.42))*ease((until-now)/610)
      out.near=weight*(miho?.128:.107)
      out.roll=side*weight*(miho?.095:.07)
      out.shift=-side*weight*16
      out.nod=weight*((miho?24:18)+4*Math.sin(t*3)+10*pulse(.7,.16,1.18,.29))
      out.hair=weight*side*6*Math.sin(t*3.9)
      out.flush=weight*.48
      out.smile=.64*pulse(.28,.23,1.22,.45)*weight
      out.cloth=weight*3.5*Math.sin(t*4)
    }else if(kind==='fluster'){
      const shock=pulse(0,.13,.45,.32)
      const sway=pulse(.18,.26,1.65,.62)
      out.roll=-side*(.055*shock+.098*sway*Math.cos(t*4.5))
      out.shift=side*(-18*shock+20*sway*Math.sin(t*5.4))
      out.nod=-12*shock+18*sway
      out.near=-.035*shock+.04*sway
      out.left=out.right=pulse(.52,.11,1.02,.28)*.72
      out.flush=Math.max(shock*.75,sway*1)
      out.smile=.55*pulse(.5,.24,1.65,.55)
      out.hair=side*(22*shock+28*sway*Math.sin(t*7.2))
      out.cloth=4.5*sway*Math.sin(t*7.5)
    }
    if(t<.22)for(let i=0;i<keys.length;i++){
      const k=keys[i]
      if(from[k]!==0){
        const remaining=1-ease(t/(k==='left'||k==='right'?.105:.22))
        out[k]=from[k]*remaining+out[k]*(1-remaining)
      }
    }
    if(t>2.1&&now>=until)action=null
    return out
  }
  return {
    start(kind,side,held,now){
      const snap=sample(now)
      const from={roll:snap.roll,shift:snap.shift,nod:snap.nod,near:snap.near,hair:snap.hair,smile:snap.smile,flush:snap.flush,left:snap.left,right:snap.right,cloth:snap.cloth}
      action={kind,side:side<0?-1:1,at:now,from,until:held?Infinity:now+2080}
    },
    release(now){
      if(action?.until===Infinity)action.until=Math.max(now+610,action.at+1480)
    },
    sample,
    active(){return !!action&&(action.kind==='pat'||action.kind==='wink'||action.kind==='sway'||action.kind==='listen'||action.kind==='fluster')},
    reset(){action=null}
  }
}

// Interpret a press once, even if the browser also sends a compatibility click.
// Passes pointer coordinates so touch particles spawn right where the user touched.
window.attachCharacterInput=function(target,callbacks){
  let press=null,holdTimer,ignoreClick=false
  function cancel(){
    clearTimeout(holdTimer)
    if(press?.held)callbacks.release()
    press=null
  }
  function finish(e){
    if(!press||press.id!==e.pointerId)return
    const p=press
    cancel()
    if(p.held||p.handled)return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    const pt={x:e.clientX,y:e.clientY}
    if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy))callbacks.play('sway',Math.sign(dx),false,pt)
    else if(p.hair)callbacks.play('pat',p.side,false,pt)
    else if(Math.hypot(dx,dy)<17)callbacks.play(p.face?'wink':'talk',p.side,false,pt)
  }
  target.addEventListener('pointerdown',e=>{
    if(press||e.button!==0||e.isPrimary===false||!callbacks.enabled())return
    const canvas=target.querySelector('canvas')
    if(!canvas)return
    const r=canvas.getBoundingClientRect()
    if(!r.width||!r.height)return
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
    const mx=callbacks.miho(),cx=mx?.49:.518
    const near=Math.abs(x-cx)
    const hair=near<.218&&y>.028&&y<(mx?.195:.255)
    const face=near<.122&&y>=(mx?.195:.255)&&y<(mx?.34:.404)
    ignoreClick=true
    callbacks.unlock?.()
    press={id:e.pointerId,x:e.clientX,y:e.clientY,hair,face,side:x<cx?-1:1}
    try{target.setPointerCapture(e.pointerId)}catch{}
    holdTimer=setTimeout(()=>{
      if(!press||press.handled||!callbacks.enabled())return
      press.held=true
      callbacks.play('listen',press.side,true,{x:press.x,y:press.y})
    },520)
  })
  target.addEventListener('pointermove',e=>{
    const p=press
    if(!p||p.held||p.handled||p.id!==e.pointerId)return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    if(Math.hypot(dx,dy)>12)clearTimeout(holdTimer)
    if(p.hair&&Math.hypot(dx,dy)>14){
      p.handled=true
      callbacks.play('pat',Math.abs(dx)>8?Math.sign(dx):p.side,false,{x:e.clientX,y:e.clientY})
    }else if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)){
      p.handled=true
      callbacks.play('sway',Math.sign(dx),false,{x:e.clientX,y:e.clientY})
    }
  })
  target.addEventListener('pointerup',finish)
  for(const name of ['pointercancel','lostpointercapture']){
    target.addEventListener(name,e=>{if(e.pointerId===press?.id)cancel()})
  }
  target.addEventListener('contextmenu',e=>e.preventDefault())
  target.addEventListener('click',e=>{
    if((!ignoreClick||e.detail===0)&&callbacks.enabled())callbacks.play('talk',1)
    ignoreClick=false
  })
  window.addEventListener('blur',cancel)
  document.addEventListener('visibilitychange',cancel)
  return cancel
}
