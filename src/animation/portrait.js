// Shared Cubism portrait player (v28: preserves active gestures during voice playback).
// - Adds in-place outfit texture swapping (swapOutfit) with zero WebGL reload flicker.
// - Adds smooth cursor/touch gaze tracking (gaze) feeding shader uniform + gentle head parallax.
window.costumeArt=Object.create(null)
// The original PNGs have another 256 rows below the portrait viewport.
for(const key of ['knit','suit','yukata','linen','gala']){
  window.costumeArt[key]='public/character/'+key+'.webp'+(key==='linen'||key==='gala'?'?v=65.2':'')
}
function portraitDensity(height){
  // Cap effective DPR before computing viewport pixels so 3x iPhone Safari never oversamples canvas memory.
  const dpr=window.devicePixelRatio||1
  const mobile=navigator.maxTouchPoints>1&&Math.min(innerWidth,innerHeight)<520
  const cap=mobile?2:2.25
  const effDpr=Math.min(dpr,cap)
  const pixels=innerHeight*.86*effDpr
  return Math.min(cap,Math.max(1,Math.ceil(4*pixels/height)/4))
}
const wardrobeRequests=new Map()
function requestWardrobe(src){
  if(!wardrobeRequests.has(src)){
    const el=document.createElement('script')
    const ready=new Promise((resolve,reject)=>{
      el.src=src
      el.onload=resolve
      el.onerror=()=>{wardrobeRequests.delete(src);el.remove();reject(Error(src))}
    })
    wardrobeRequests.set(src,ready)
    document.head.append(el)
  }
  return wardrobeRequests.get(src)
}
window.createPortrait=rig=>{
  'use strict'
  const smooth=v=>{const x=Math.min(1,Math.max(0,v));return x*x*(3-2*x)}
  function blinkClock(){
    let next=Infinity,second=false
    return {
      start(now){next=now+2100;second=false},
      tap(now){if(now<next-350||now>next+295){next=now+45;second=false}},
      defer(now,ms){if(now<next||now>next+295){next=Math.max(next,now+ms);second=false}},
      sample(now){
        const elapsed=now-next
        if(elapsed>295){
          if(!second&&Math.random()<.24){
            second=true
            next=now+75+Math.random()*55
          }else{
            second=false
            next=now+2650+Math.random()*3150
          }
        }
        return window.lidCurve(elapsed*.001)
      }
    }
  }
  let resources
  async function decode(uri){
    const img=new Image();img.src=uri;await img.decode();return img
  }
  async function texture(key){
    if(!window.costumeArt[key])await requestWardrobe('public/character/'+key+'.js?v='+(key==='guard'?33.1:17))
    return window.costumeArt[key]
  }
  async function garmentImage(key,current=()=>true){
    let img=await decode(await texture(key))
    if(!current())return null
    if(img.naturalWidth===1024&&img.naturalHeight===1536){
      const tile=document.createElement('canvas')
      tile.width=1024;tile.height=1280
      tile.getContext('2d').drawImage(img,0,0)
      img=tile
    }
    return rig.prepareGarment ? rig.prepareGarment(key,img,decode) : img
  }
  async function load(){
    await Promise.all([
      window[rig.asset]||requestWardrobe(rig.url),
      window.Live2DCubismCore||requestWardrobe('public/cubism/live2dcubismcore.min.js')
    ])
    const {moc,atlas,face,rest,v6}=window[rig.asset]
    const images=await Promise.all((rig.v6?[atlas,v6,rest]:[atlas,face,rest]).map(decode))
    return {images,bytes:Uint8Array.from(atob(moc),c=>c.charCodeAt(0)).buffer}
  }
  const vertex=`
    attribute vec2 pos,uv,rest;
    varying highp vec2 tex,base;
    void main(){
      gl_Position=vec4((pos.x-${rig.center}.)/540.,1.-(pos.y+32.)/656.,0.,1.);
      tex=vec2(uv.x,1.-uv.y);
      base=rest;
    }`
  const fragment=`
    precision highp float;
    varying vec2 tex,base;
    uniform sampler2D atlas,expression,neutral,garment;
    uniform float closure,speech,part,opacity,warmth,pulseTime,chinShadow;
    uniform vec4 acting,delivery,rimLight;
    uniform vec3 look;
    // Recover line contrast lost to linear filtering, only on opaque fabric.
    vec4 textile(vec2 uv,vec2 size){
      vec4 c=texture2D(garment,uv);
      vec2 d=1./size;
      vec4 avg=.25*(texture2D(garment,uv+vec2(d.x,0.))+texture2D(garment,uv-vec2(d.x,0.))
                  +texture2D(garment,uv+vec2(0.,d.y))+texture2D(garment,uv-vec2(0.,d.y)));
      vec3 detail=clamp((c.rgb-avg.rgb)*.58,vec3(-.048),vec3(.048));
      c.rgb=clamp(c.rgb+detail*smoothstep(.97,1.,min(avg.a,c.a)),vec3(0.),vec3(c.a));
      return c;
    }
    ${rig.acting??''}
    ${rig.customEye?'':`vec4 eyelid(vec4 still,vec2 f){
      float x=f.x, y=f.y;
      float left=part==1.?1.:0.;
      ${rig.lid}
      float d=y-edge;
      float band=1.-smoothstep(15.,108.,abs(d));
      vec2 slid=vec2(x,y-(edge-top)*band)/vec2(1280.,896.);
      vec4 lash=texture2D(neutral,slid);
      vec2 lidUV=vec2(x,y+(shut-edge)*(1.-smoothstep(17.,185.,abs(d))))/vec2(1280.,896.);
      vec2 radius=vec2(.00072,.00115);
      vec4 lid=.5*texture2D(expression,lidUV)+.25*(texture2D(expression,lidUV+radius)+texture2D(expression,lidUV-radius));
      float lidMix=mix(smoothstep(.04,.24,closure),smoothstep(.10,.48,closure),smoothstep(-33.,-9.,d));
      vec4 upper=mix(lash,lid,lidMix);
      ${rig.lower}
      float bottom=mix(lower,shut,rise);
      float under=smoothstep(bottom-4.,bottom+8.,y)*rise;
      float cover=max(1.-smoothstep(6.,14.,d),max(smoothstep(.84,.90,closure),max(under,outer*smoothstep(.03,.28,closure))));
      return mix(still,upper,feather*cover);
    }`}
    ${rig.v6?'':`vec4 mouth(vec4 still,vec2 f){
      ${rig.lips}
      float gap=mix(.12,1.,speech);
      float z=f.y-line;
      float y=line+z/(gap+(1.-gap)*min(1.,abs(z)/110.));
      vec2 uv=vec2(f.x,y)/vec2(1280.,896.);
      vec2 tap=vec2(0.,.0015/gap);
      vec4 smile=.5*texture2D(expression,uv)+.25*(texture2D(expression,uv+tap)+texture2D(expression,uv-tap));
      return mix(still,smile,m*smoothstep(0.,.44,speech));
    }
    float coverage(vec2 a,vec2 b){
      vec2 d=min(base-a,b-base);
      return smoothstep(-.8,.8,min(d.x,d.y));
    }
    `}
    void main(){
      const float collar=${rig.collar}.;
      ${rig.pin?'if(part==5.){gl_FragColor=texture2D(garment,((base-vec2(634.,143.))*(4096./2661./.86)+vec2(2598.,1310.))/vec2(3072.,2048.));return;}':''}
      if(part<0.){
        vec4 cloth=${rig.garmentSample||'textile(base/vec2(1024.,1280.),vec2(1024.,1280.))'};
        // Subtle dynamic chin/neck soft shadow under the jawline as head nods.
        vec2 cs=(base-vec2(${rig.center}.,collar+26.))/vec2(96.,54.);
        float sh=(1.-smoothstep(0.,1.,dot(cs,cs)))*chinShadow;
        cloth.rgb*=1.-sh*vec3(.13,.19,.17);
        if(rimLight.a>0.){
          float rMask=smoothstep(collar+380.,collar-10.,base.y)*smoothstep(140.,360.,abs(base.x-${rig.center}.));
          cloth.rgb=min(vec3(cloth.a),cloth.rgb+rimLight.rgb*rimLight.a*rMask*cloth.a*.65);
        }
        gl_FragColor=cloth*smoothstep(collar-36.,collar-2.,base.y);
        return;
      }
      if(base.y>=collar)discard;
      vec4 c=texture2D(atlas,tex);
      vec2 f=4.*(base-vec2(${rig.origin[0]}.,${rig.origin[1]}.));
      if(part>0.){
        ${rig.v6?'c=faceV6(c,f*.25);':`${rig.cuts}
          c=texture2D(neutral,f/vec2(1280.,896.));
        }else{
          float weight=part==1.?a:part==2.?b:m;
          if(weight==0.)discard;
          c=texture2D(neutral,f/vec2(1280.,896.));
          ${rig.customEye?'if(part<3.)c=scarletEye(c,f*.25);':'if(part<3.&&closure>0.)c=eyelid(c,f);'}
          if(part==3.&&speech>0.&&delivery.x==0.)c=mouth(c,f);
          ${rig.acting?`if(part==3.&&delivery.x>0.)c=articulation(c,f*.25);
          if(part<3.&&f.y<324.)c=brows(c,f*.25);`:''}
          c*=weight;
        }
        ${rig.acting?'if(part==4.&&f.y<324.)c=brows(c,f*.25);':''}`}
      }
      ${rig.join??""}
      if(warmth>0.&&part>0.){
        vec2 l=(f-${rig.marker==='Bun'?'vec2(341.,527.)':'vec2(360.,513.)'})/vec2(158.,79.);
        vec2 r=(f-${rig.marker==='Bun'?'vec2(921.,429.)':'vec2(933.,490.)'})/vec2(158.,79.);
        float cheek=1.-smoothstep(0.,1.,min(dot(l,l),dot(r,r)));
        c.rgb=mix(c.rgb,vec3(.99,.345,.38)*c.a,.25*warmth*cheek);
      }
      if(rimLight.a>0.&&part>=0.){
        float crown=smoothstep(410.,95.,base.y)*(1.-smoothstep(150.,340.,abs(base.x-${rig.center}.)));
        float sideGlow=smoothstep(${rig.center}.-110.,${rig.center}.+290.,base.x)*smoothstep(540.,160.,base.y);
        c.rgb=min(vec3(c.a),c.rgb+rimLight.rgb*rimLight.a*(crown*.72+sideGlow*.35)*c.a);
      }
      gl_FragColor=c*opacity;
    }`
  const sternumPin={
    suit:.78,yukata:.72,hanabi:.50,shrine:.52,
    guard:.76,linen:.64,gala:.48,knit:.42,coast:.28
  }
  function computeChestWeights(rest,key){
    const [axis,slope,y0,width,l,lw,r,rw,top,tw,b,bw]=rig.fits[key]||rig.bodice
    const pinStrength=sternumPin[key]??.52
    // Six floats per vertex: [wl, wr, qxL, qyL, qxR, qyR].
    // Full anatomical boundary margins strictly isolate collar, shoulders, sleeves,
    // waist, abdomen, skirt hem, and center zipper/buttons/obi from chest motion.
    const chest=new Float32Array(rest.length*3)
    for(let k=0;k<rest.length;k+=2){
      const x=rest[k],y=rest[k+1]
      const env=smooth((x-l)/lw)*smooth((r-x)/rw)*smooth((y-top)/tw)*smooth((b-y)/bw)
      if(env<=0)continue
      const u=(x-axis-slope*(y-y0))/width
      const v=(y-top)/(b-top)
      const gravity=.34+.66*smooth((v-.12)/.40)
      const pin=1-pinStrength*Math.exp(-((u/.19)**2))
      const dxL=(u+.46)/.62,dyL=(v-.54)/.48
      const dxR=(u-.46)/.62,dyR=(v-.54)/.48
      const domeL=Math.exp(-1.05*(dxL*dxL+dyL*dyL))
      const domeR=Math.exp(-1.05*(dxR*dxR+dyR*dyR))
      const wl=env*gravity*pin*domeL*smooth((.18-u)/.36)
      const wr=env*gravity*pin*domeR*smooth((u+.18)/.36)
      const low=.34+.66*smooth((v-.32)/.34)
      const j=k*3
      chest[j]=wl
      chest[j+1]=wr
      chest[j+2]=wl*Math.tanh(dxL*1.30)*low
      chest[j+3]=-wl*Math.tanh(dyL*1.20)*.42
      chest[j+4]=wr*Math.tanh(dxR*1.30)*low
      chest[j+5]=-wr*Math.tanh(dyR*1.20)*.42
    }
    return chest
  }
  function tailor(d,cx,cy,scale){
    const torso=d.ids.indexOf('Torso'),v=d.vertexPositions[torso]
    let hi=1,lo=1
    for(let i=3;i<v.length;i+=2){
      if(v[i]>v[hi])hi=i
      if(v[i]<v[lo])lo=i
    }
    const top=cy-scale*v[hi],bottom=cy-scale*v[lo]
    const rows=Math.ceil((1328-rig.collar)/16),columns=64
    const rest=new Float32Array((rows+1)*(columns+1)*2)
    const vertices=new Float32Array(rest.length),triangles=[]
    for(let row=0;row<=rows;row++){
      for(let col=0;col<=columns;col++){
        const n=row*(columns+1)+col
        rest[n*2]=col*16
        rest[n*2+1]=rig.collar-48+row*16
        vertices[n*2]=(rest[n*2]-cx)/scale
        if(row<rows&&col<columns){
          const m=n+columns+1
          triangles.push(n,m,n+1,n+1,m,m+1)
        }
      }
    }
    function update(){
      const src=d.vertexPositions[torso],a=src[hi],b=src[lo]
      for(let k=1;k<rest.length;k+=2)vertices[k]=a+(b-a)*(rest[k]-top)/(bottom-top)
      return vertices
    }
    return {rest,indices:new Uint16Array(triangles),update}
  }
  function renderer(gl,model,images,initialKey,bodyOnly=false){
    const p=gl.createProgram(),d=model.drawables,params=model.parameters
    const breath=params.ids.indexOf('ParamBreath')
    if(breath<0||d.count!==14||!d.ids.includes(rig.marker))throw Error('模型與動作不符')
    const {CanvasOriginX:cx,CanvasOriginY:cy,PixelsPerUnit:scale}=model.canvasinfo
    for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(kind)
      gl.shaderSource(shader,src);gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(p,shader);gl.deleteShader(shader)
    }
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
    gl.useProgram(p)
    const uniform=name=>gl.getUniformLocation(p,name)
    const [closure,speech,part,opacity,warmth]=['closure','speech','part','opacity','warmth'].map(uniform)
    const acting=uniform('acting'),delivery=uniform('delivery'),look=uniform('look')
    const eyes=uniform('eyes'),wind=uniform('wind'),gazeLoc=uniform('gaze'),eyeMood=uniform('eyeMood')
    const pulseTime=uniform('pulseTime'),chinShadow=uniform('chinShadow'),rimLight=uniform('rimLight')
    const textures=[]
    const maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE)
    function upload(img){
      // Keep normalized atlas coordinates on phones limited to 2048px textures.
      if(Math.max(img.width,img.height)>maxTexture){
        const scale=maxTexture/Math.max(img.width,img.height)
        const tile=document.createElement('canvas')
        tile.width=Math.round(img.width*scale);tile.height=Math.round(img.height*scale)
        tile.getContext('2d').drawImage(img,0,0,tile.width,tile.height)
        img=tile
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
    images.forEach((img,i)=>{
      const tex=gl.createTexture()
      textures.push(tex)
      gl.activeTexture(gl.TEXTURE0+i)
      gl.bindTexture(gl.TEXTURE_2D,tex)
      upload(img)
      for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.uniform1i(uniform(['atlas',rig.v6?'facial':'expression','neutral','garment'][i]),i)
    })
    gl.clearColor(0,0,0,0);gl.enable(gl.BLEND)
    const attr=['pos','uv','rest'].map(name=>gl.getAttribLocation(p,name))
    for(const a of attr)gl.enableVertexAttribArray(a)
    function buffer(target,data,mode=gl.STATIC_DRAW){
      const b=gl.createBuffer()
      gl.bindBuffer(target,b);gl.bufferData(target,data,mode)
      return b
    }
    params.values[breath]=0;model.update()
    const orders=model.getRenderOrders()
    const cloth=tailor(d,cx,cy,scale)
    let activeKey=initialKey
    // Cache the fit at texture-load time, separately from animated displacement.
    let fit=rig.fitGarment?.(cloth.rest,activeKey)
    const parts=[...d.ids,'Garment'].map((name,i)=>{
      const custom=name==='Garment'
      const rest=custom?cloth.rest:d.vertexPositions[i].map((v,k)=>k%2?cy-v*scale:cx+v*scale)
      const points=new Float32Array(rest.length)
      const side=name.endsWith('_L')?-1:1
      const buffers=[buffer(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW),buffer(gl.ARRAY_BUFFER,custom?rest:d.vertexUvs[i]),buffer(gl.ARRAY_BUFFER,rest)]
      const indices=custom?cloth.indices:d.indices[i]
      const index=buffer(gl.ELEMENT_ARRAY_BUFFER,indices)
      const chest=custom?computeChestWeights(rest,activeKey):null
      return {i,rest,points,name,side,buffers,index,chest,count:indices.length,custom}
    }).filter(p=>p.custom||p.rest.some((v,k)=>k%2&&v<rig.collar))
      .sort((a,b)=>a.custom?1:b.custom?-1:orders[a.i]-orders[b.i])
    const garmentPart=parts.find(pt=>pt.custom)
    // A separate mesh keeps the flower attached to the head and lets the
    // pendant lag a little during turns, independent of the dress.
    if(rig.pin){
      const coords=[],triangles=[]
      for(let j=0;j<=16;j++)for(let i=0;i<=10;i++){
        coords.push(634+i*17.2,143+j*17.2)
        if(j<16&&i<10){
          const k=j*11+i
          triangles.push(k,k+11,k+1,k+1,k+11,k+12)
        }
      }
      const rest=new Float32Array(coords)
      const buffers=[buffer(gl.ARRAY_BUFFER,rest,gl.DYNAMIC_DRAW),buffer(gl.ARRAY_BUFFER,rest),buffer(gl.ARRAY_BUFFER,rest)]
      parts.push({name:'Pin',rest,points:new Float32Array(rest.length),buffers,
        index:buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles)),count:triangles.length})
    }

    const mainEl=document.querySelector('main')
    const baseDstBlend=rig.join?gl.ONE_MINUS_SRC_ALPHA:gl.ONE
    function drawFrame(t,inhale,close,joy,bounce,talk,motion,pose,blink,cursor){
      params.values[breath]=inhale;model.update()
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(speech,pose.voice?talk:Math.max(talk,pose.smile));gl.uniform1f(warmth,pose.flush)
      const v=pose.voice
      const gx=cursor.x*(v?.22:1),gy=cursor.y*(v?.22:1)
      if(rig.acting){
        if(rig.v6){
          const aperture=1-close
          gl.uniform2f(eyes,blink?close+aperture*pose.left:0,blink?close+aperture*pose.right:0)
          gl.uniform2f(eyeMood,
            Math.max((v?.wide||0)*(v?.weight||0),(pose.wide||0)),
            Math.max((v?.soft||0)*(v?.weight||0),pose.smile*.75,pose.soft||0))
          const wL=Math.min(4.6,Math.max(-4.6,1.05*Math.sin(1.62*t)+.42*Math.sin(t*2.44)+.14*pose.hair-.08*bounce+3.4*(pose.trail.frontL??pose.trail.mid)+1.3*pose.trail.tip-gx*1.2))
          const wR=Math.min(4.6,Math.max(-4.6,1.05*Math.sin(1.74*t+.55)+.42*Math.sin(t*2.58+.4)+.14*pose.hair-.08*bounce+3.4*(pose.trail.frontR??pose.trail.mid)+1.3*pose.trail.tip-gx*1.2))
          gl.uniform2f(wind,wL,wR)
        }
        if(v){
          gl.uniform4f(acting,v.frown,v.worry,v.lift,v.asymmetry)
          gl.uniform4f(delivery,v.weight,v.jaw,v.curve,v.round)
          gl.uniform3f(look,cursor.enabled?v.gazeX:0,cursor.enabled?v.gazeY:0,v.focus)
        }else{
          gl.uniform4f(acting,0,0,pose.idleBrow||0,pose.idleAsym||0)
          gl.uniform4f(delivery,0,0,0,0)
        }
      }
      if(gazeLoc)gl.uniform2f(gazeLoc,gx*2.35,gy*1.35)
      if(pulseTime)gl.uniform1f(pulseTime,t)
      if(chinShadow)gl.uniform1f(chinShadow,Math.max(0,Math.min(1,.35+(pose.nod||0)*.018)))
      if(rimLight){
        const room=document.body.dataset.room||'',ph=mainEl?.dataset.phase||''
        if(room==='festival')gl.uniform4f(rimLight,1,.72+.15*Math.sin(t*1.9),.68+.18*Math.cos(t*1.3),.13+.08*Math.sin(t*1.4)**2)
        else if(room==='coast')gl.uniform4f(rimLight,1,.74,.44,.17)
        else if(room==='ballroom')gl.uniform4f(rimLight,1,.84,.58,.15)
        else if(room==='shrine')gl.uniform4f(rimLight,1,.88,.72,.10)
        else if(ph==='2')gl.uniform4f(rimLight,1,.76,.46,.14)
        else if(room==='guild')gl.uniform4f(rimLight,1,.81,.52,.12)
        else if(ph==='3')gl.uniform4f(rimLight,.76,.84,1,.1)
        else gl.uniform4f(rimLight,1,.96,.91,.075)
      }
      let curDstBlend=-1
      const sway=4.0*Math.sin(t*1.03)+1.6*Math.sin(t*.61)
      const roll=.010*Math.sin(t*1.13)+joy*.042+pose.roll+gx*.024
      const sin=Math.sin(roll),cos=Math.cos(roll)-1
      for(let pIdx=0;pIdx<parts.length;pIdx++){
        const {i,rest,points,name,side,buffers,index,chest,count,custom}=parts[pIdx]
        if(name==='Pin'&&activeKey!==rig.pin)continue
        if(bodyOnly&&!custom)continue
        if(rig.v6&&(name.startsWith('Eye_')||name==='Mouth'))continue
        const pendant=name.startsWith('Earring')
        const wantDst=(name==='Pin'||custom||pendant||name.startsWith('Eye_')||name==='Mouth')?gl.ONE_MINUS_SRC_ALPHA:baseDstBlend
        if(wantDst!==curDstBlend){gl.blendFunc(gl.ONE,wantDst);curDstBlend=wantDst}
        const vertices=custom?cloth.update():d.vertexPositions[i]
        for(let k=0;k<points.length;k+=2){
          const sx=rest[k],sy=rest[k+1]
          const x=custom&&fit?sx+fit[k]:sx,y=custom&&fit?sy+fit[k+1]:sy
          const h=smooth((855-y)/395)
          // Keep every Cubism mesh on one continuous (x,y) displacement field so adjacent seams never split.
          let dx=(sway+joy*5+pose.shift+gx*8.5)*smooth((1230-y)/870)+h*((x-537)*cos-(y-491)*sin)
          let dy=h*((x-537)*sin+(y-491)*cos+bounce+pose.nod+gy*5.2)
          if(pose.near){
            const z=pose.near*smooth((1240-y)/755)
            dx+=(x-rig.center)*z
            dy+=(y-170)*z
          }
          if(pose.hair){
            const radius=rig.marker==='Bun'?156:266
            const edge=smooth((Math.abs(x-rig.center)-radius)/117)
            const fall=rig.marker==='Bun'?smooth((531-y)/105):smooth((1200-y)/252)
            dx+=pose.hair*edge*fall*smooth((y-80)/245)
            if(pendant)dx+=pose.hair*.19*smooth((y-(rig.marker==='Bun'?(side<0?355:320):(side<0?432:423)))/40)
          }
          if(bodyOnly)dx=dy=0
          if(chest&&motion){
            const j=k*3,ls=motion.ls||0,rs=motion.rs||0
            dx+=chest[j]*motion.lx+chest[j+1]*motion.rx+(chest[j+2]*ls+chest[j+4]*rs)*4.8
            dy+=chest[j]*motion.ly+chest[j+1]*motion.ry+(chest[j+3]*ls+chest[j+5]*rs)*3.2
          }
          if(name==='Pin'){
            const h0=smooth((y-255)/112),hang=h0*h0
            points[k]=x+dx+hang*(2.4*Math.sin(2.15*t)+.12*pose.hair-.14*bounce+6.2*pose.trail.pendant)
            points[k+1]=y+dy+hang*(3.6*(pose.trail.pendantY||0))
            continue
          }
          points[k]=cx+vertices[k]*scale+dx+(x-sx)
          points[k+1]=cy-vertices[k+1]*scale+dy+(y-sy)
          rig.movement(sx,sy,name,side,t,bounce,smooth,points,k,activeKey,pose.trail)
          if(bodyOnly){
            const weight=smooth((y-528)/128)
            points[k]=x+(points[k]-x)*weight
            points[k+1]=y+(points[k+1]-y)*weight
          }
        }
        gl.uniform1f(part,name==='Pin'?5:custom?(rig.garmentIds?.[activeKey]??-1):name==='Eye_L'?1:name==='Eye_R'?2:name==='Mouth'?3:name==='Head'?4:0)
        if(name==='Eye_L'||name==='Eye_R'){
          const lid=name==='Eye_L'?pose.left:pose.right
          gl.uniform1f(closure,blink?Math.max(close,lid):0)
        }
        gl.uniform1f(opacity,custom||name==='Pin'?1:d.opacities[i])
        for(let j=0;j<3;j++){
          gl.bindBuffer(gl.ARRAY_BUFFER,buffers[j])
          if(!j)gl.bufferSubData(gl.ARRAY_BUFFER,0,points)
          gl.vertexAttribPointer(attr[j],2,gl.FLOAT,false,0,0)
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
      }
      d.resetDynamicFlags()
    }
    drawFrame.setGarment=(img,nextKey)=>{
      activeKey=nextKey
      fit=rig.fitGarment?.(cloth.rest,nextKey)
      gl.useProgram(p)
      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D,textures[3])
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
      upload(img)
      if(garmentPart)garmentPart.chest=computeChestWeights(garmentPart.rest,nextKey)
    }
    return drawFrame
  }
  function mount(original,status,initialKey){
    const canvas=document.createElement('canvas'),panel=original.parentElement
    const mainEl=document.querySelector('main')
    const density=Math.min(2.25,portraitDensity(1312))
    canvas.width=1080*density;canvas.height=1312*density
    let gl,moc,model,draw,frame,dead=false,active=true,blink=true,gazeOn=true
    let currentKey=initialKey,swapToken=0,isFallback=false,tapSide=0,resizeTimer=0
    let cachedPack=null,contextLost=false,restoreTimer=0
    const trail=window.secondaryMotion(rig.marker==='Bun'),idle=window.idlePerformance(false)
    const clock=blinkClock(),gestures=window.createGestures(rig.marker==='Bun')
    const torso=window.createTorsoMotion(),mood=window.createMoodTracker()
    let last=-5000,pressed=-5000,start=0,lastFrame=0,strength=1,voice=null
    let recentPose=null,restoring=null,bodyVoiceMix=1
    let perfFrames=0,perfStart=0,perfCpuSum=0
    const targetGaze={x:0,y:0},curGaze={x:0,y:0,enabled:true}
    const poseBuf={roll:0,shift:0,nod:0,near:0,hair:0,smile:0,flush:0,left:0,right:0,cloth:0,soft:0,wide:0,idleBrow:0,idleAsym:0,voice:null,trail:null}
    const torsoBuf={shift:0,roll:0,nod:0,cloth:0,near:0,breath:0}
    const restoreBuf={roll:0,nod:0,near:0,flush:0,shift:0,lid:0,hair:0,weight:0,mouth:0,frown:0,worry:0,lift:0,asymmetry:0,jaw:0,curve:0,round:0,gazeX:0,gazeY:0,focus:0,wide:0,soft:0}
    function sampleVoice(now){
      const current=voice?.()
      if(current){
        recentPose=current
        restoring=null
        return current
      }
      if(recentPose){
        mood.onSpeechEnd(Math.max(recentPose.flush||0,.26),Math.max(recentPose.soft||0,.34),recentPose.worry||0)
        restoring={at:now,pose:recentPose}
        recentPose=null
      }
      if(!restoring)return null
      const elapsed=now-restoring.at
      const amount=1-smooth(elapsed/480)
      if(!amount){restoring=null;return null}
      const p=restoring.pose
      const mouthFade=1-smooth(elapsed/65)
      restoreBuf.roll=p.roll*amount;restoreBuf.nod=p.nod*amount;restoreBuf.near=p.near*amount
      restoreBuf.flush=p.flush*amount;restoreBuf.shift=p.shift*amount;restoreBuf.lid=p.lid*amount
      restoreBuf.hair=p.hair*amount;restoreBuf.weight=p.weight*amount;restoreBuf.mouth=p.mouth*mouthFade*mouthFade
      restoreBuf.frown=(p.frown||0)*amount;restoreBuf.worry=(p.worry||0)*amount;restoreBuf.lift=(p.lift||0)*amount
      restoreBuf.asymmetry=(p.asymmetry||0)*amount;restoreBuf.jaw=p.jaw||0;restoreBuf.curve=(p.curve||0)*amount
      restoreBuf.round=(p.round||0)*mouthFade;restoreBuf.gazeX=(p.gazeX||0)*amount;restoreBuf.gazeY=(p.gazeY||0)*amount
      restoreBuf.focus=(p.focus||0)*amount;restoreBuf.wide=(p.wide||0)*amount;restoreBuf.soft=(p.soft||0)*amount
      return restoreBuf
    }
    function render(now){
      if(!draw||dead||contextLost)return
      const sheetOpen=mainEl?.classList.contains('open')
      const busyAnim=!!(voice||restoring||gestures.active()||now-last<1450||targetGaze.x||targetGaze.y)
      if(active&&sheetOpen&&!busyAnim&&lastFrame&&now-lastFrame<29){
        frame=requestAnimationFrame(render)
        return
      }
      const t0=performance.now()
      const dt=lastFrame?Math.min(.05,Math.max(0,(now-lastFrame)/1000)):.016
      lastFrame=now
      const speaking=active&&sampleVoice(now)
      const moodState=mood.sample(dt,active)
      const moment=idle(now,!active||speaking||gestures.active()||now-last<1450||targetGaze.x||targetGaze.y||moodState.near>.002,active)
      curGaze.enabled=gazeOn&&active
      const tx=curGaze.enabled?targetGaze.x+moment.x:0,ty=curGaze.enabled?targetGaze.y+moment.y:0
      const k=1-Math.exp(-dt*(targetGaze.x||targetGaze.y?11:15))
      curGaze.x+=(tx-curGaze.x)*k
      curGaze.y+=(ty-curGaze.y)*k
      const t=active?(now-start)*.001:0,age=now-last
      const joy=active?smooth(age/255)*smooth((1430-age)/510):0
      const bounce=joy*(3+11*Math.sin(age*.009)*Math.exp(-age/510))
      const gs=gestures.sample(now)
      const pose=poseBuf
      pose.roll=gs.roll+moment.roll
      pose.shift=gs.shift+(moment.shift||0)
      pose.nod=gs.nod+moment.nod+moodState.nod
      pose.near=gs.near+moodState.near
      pose.hair=gs.hair+(moment.hair||0)
      pose.cloth=gs.cloth
      pose.flush=Math.min(1,Math.max(gs.flush+.24*moment.warm,moodState.flush))
      pose.smile=Math.min(1,Math.max(gs.smile,moodState.smile*.35))
      pose.soft=Math.max(moodState.soft,moment.soft||moment.warm*.75)
      pose.wide=Math.max(moodState.wide,moment.wide||0)
      pose.idleBrow=moment.brow||0
      pose.idleAsym=moment.asym||0
      pose.voice=null
      const idleLid=Math.max(.08*moment.warm,moment.lid||0,moodState.soft*.10)
      pose.left=Math.min(1,gs.left+idleLid)
      pose.right=Math.min(1,gs.right+idleLid)
      const targetBodyVoice=gestures.active()?0:1
      bodyVoiceMix+=(targetBodyVoice-bodyVoiceMix)*(1-Math.exp(-dt*8))
      if(speaking){
        const bm=bodyVoiceMix
        pose.roll+=speaking.roll*bm;pose.nod+=speaking.nod*bm
        pose.near+=speaking.near*bm;pose.shift+=speaking.shift*bm
        pose.flush=Math.max(pose.flush,speaking.flush)
        pose.voice=speaking
        if(speaking.weight>.05)pose.smile=0
        else pose.smile*=1-speaking.weight
        // Let a blink finish during a nod or sway. A deliberate wink owns both lids.
        if(!pose.left&&!pose.right){
          pose.left=pose.right=speaking.lid
        }else if(pose.left===pose.right){
          pose.left=pose.right=Math.max(pose.left,speaking.lid*bm)
        }
        pose.hair+=speaking.hair*bm
      }
      if(rig.v6&&speaking)clock.defer(now,1250)
      const close=active&&blink&&(rig.v6||!speaking)?Math.max(clock.sample(now),moment.blink||0):0
      pose.trail=trail(now,pose.shift+pose.roll*340+pose.hair*.45+curGaze.x*13+Math.sin(t*1.03)*4.2,active,pose.nod*1.45+bounce*1.2+(.5-.5*Math.cos(t*1.41))*8)
      const inhale=active?Math.min(1.25,.5-.5*Math.cos(t*1.41+.12*Math.sin(t*.7))+(moment.breath||0)*.34):0
      const talk=speaking?speaking.mouth:joy*(.76+.22*Math.cos((age-315)*.018))
      torsoBuf.shift=pose.shift+curGaze.x*12+Math.sin(t*1.03)*6.5
      torsoBuf.roll=pose.roll+curGaze.x*.024
      torsoBuf.nod=pose.nod+bounce+curGaze.y*5
      torsoBuf.cloth=pose.cloth;torsoBuf.near=pose.near;torsoBuf.breath=moment.breath||0
      const motion=torso(t,canvas.dataset.outfit,active?strength:0,torsoBuf,now-pressed,tapSide)
      draw(t,inhale,close,joy,bounce,talk,motion,pose,blink,curGaze)
      perfFrames++;perfCpuSum+=performance.now()-t0
      if(!perfStart)perfStart=now
      else if(now-perfStart>=500){
        const perf=window.__housePerf||(window.__housePerf={})
        perf.fps=Math.round(perfFrames*1000/(now-perfStart))
        perf.frameMs=Number((perfCpuSum/perfFrames).toFixed(2))
        perf.engine='WebGL · Cubism'
        perf.outfit=currentKey
        perfFrames=0;perfCpuSum=0;perfStart=now
      }
      if(active)frame=requestAnimationFrame(render)
    }
    function onResize(){
      clearTimeout(resizeTimer)
      resizeTimer=setTimeout(()=>{
        if(dead||!gl||gl.isContextLost())return
        const next=Math.min(2.25,portraitDensity(1312))
        const w=1080*next,h=1312*next
        if(canvas.width!==w||canvas.height!==h){
          canvas.width=w;canvas.height=h
          gl.viewport(0,0,w,h)
          if(!active)render(performance.now())
        }
      },180)
    }
    window.addEventListener('resize',onResize)
    function onContextLost(e){
      e.preventDefault()
      if(dead)return
      contextLost=true
      cancelAnimationFrame(frame)
      clearTimeout(restoreTimer)
      // Give the browser/GPU a recovery window before degrading to static 2D.
      restoreTimer=setTimeout(()=>{
        if(!dead&&contextLost)fallback(Error('WebGL context lost'))
      },3500)
    }
    async function onContextRestored(){
      clearTimeout(restoreTimer)
      if(dead||!gl||!cachedPack)return
      try{
        const outfit=await garmentImage(currentKey,()=>!dead)
        if(dead||!outfit)return
        model?.release();moc?._release()
        moc=Live2DCubismCore.Moc.fromArrayBuffer(cachedPack.bytes.slice(0))
        if(!moc)throw Error('模型復原失敗')
        model=Live2DCubismCore.Model.fromMoc(moc)
        draw=renderer(gl,model,[...cachedPack.images,outfit],currentKey)
        gl.viewport(0,0,canvas.width,canvas.height)
        contextLost=false
        lastFrame=performance.now()
        status('Live2D')
        render(lastFrame)
      }catch(err){
        fallback(err)
      }
    }
    function release(){
      clearTimeout(resizeTimer)
      clearTimeout(restoreTimer)
      window.removeEventListener('resize',onResize)
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost',onContextLost)
      canvas.removeEventListener('webglcontextrestored',onContextRestored)
      if(canvas.isConnected)canvas.replaceWith(original)
      panel.style.aspectRatio=''
      panel.style.marginLeft=''
      model?.release();moc?._release()
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
      draw=model=moc=gl=null
    }
    async function paint2D(nextKey){
      const uri=await texture(nextKey)
      const img=await decode(window.costumeStill?.[nextKey]||uri)
      if(dead||nextKey!==currentKey)return
      original.width=1080;original.height=1312
      original.style.transform='none'
      original.style.maskImage=original.style.webkitMaskImage='none'
      panel.style.aspectRatio='1080/1312';panel.style.marginLeft='0'
      const ctx=original.getContext('2d')
      ctx.clearRect(0,0,1080,1312)
      if(window.costumeStill?.[nextKey])ctx.drawImage(img,0,0)
      else if(img.naturalHeight===2*img.naturalWidth)ctx.drawImage(img,540-443*1.53,57,887*1.53,1774*1.53)
      else if(img.naturalWidth===1024&&img.naturalHeight===1536)ctx.drawImage(img,0,0,1024,1280,540-rig.center,32,1024,1280)
      else ctx.drawImage(img,540-rig.center,32,1024,1280)
    }
    async function fallback(error){
      if(dead)return {ok:false,stale:true}
      isFallback=true;contextLost=false
      console.warn(rig.name+'切換為靜態立繪',error)
      release()
      try{
        await paint2D(currentKey)
        if(!dead)status('靜態立繪（Live2D 無法啟動）')
        return {ok:true,fallback:true}
      }catch(e){
        if(!dead)status('角色載入失敗，請重新開啟小屋')
        return {ok:false,reason:e}
      }
    }
    async function init(){
      status('Live2D 載入中')
      let initial=currentKey
      let [pack,outfit]=await Promise.all([
        resources??=load().catch(e=>{resources=null;throw e}),
        garmentImage(initial)
      ])
      while(!dead&&initial!==currentKey){
        initial=currentKey
        outfit=await garmentImage(initial)
      }
      if(dead)return {ok:false,stale:true}
      cachedPack=pack
      const {bytes,images}=pack
      gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true})
      if(!gl)throw Error('無法啟動 WebGL')
      canvas.addEventListener('webglcontextlost',onContextLost)
      canvas.addEventListener('webglcontextrestored',onContextRestored)
      moc=Live2DCubismCore.Moc.fromArrayBuffer(bytes.slice(0))
      if(!moc)throw Error('模型無法載入')
      model=Live2DCubismCore.Model.fromMoc(moc)
      draw=renderer(gl,model,[...images,outfit],currentKey)
      panel.style.aspectRatio='1080/1312';panel.style.marginLeft='0'
      canvas.dataset.outfit=currentKey
      original.replaceWith(canvas)
      start=lastFrame=performance.now();clock.start(start);render(start)
      if(gl.getError()!==gl.NO_ERROR)throw Error('模型繪圖失敗')
      status('Live2D')
      return {ok:true}
    }
    const ready=init().catch(fallback)
    return {
      ready,
      react(kind='talk',side=1,held=false,combo=1){
        if(!active||dead)return
        const now=performance.now()
        mood.onReact(kind,combo)
        gestures.start(kind,side,held,now)
        if(now-pressed>220){pressed=now;tapSide=side<0?-1:1}
        if(kind==='talk'){
          if(now-last>1430){last=now;clock.tap(now)}
        }else clock.defer(now,kind==='wink'?1100:1850)
      },
      hover(zone){mood.setHover(zone)},
      voice(sample){
        voice=sample
        if(sample)last=-5000
      },
      async swapOutfit(nextKey){
        if(dead)return {ok:false,stale:true}
        if(nextKey===currentKey&&draw)return {ok:true}
        const prevKey=currentKey
        const tok=++swapToken
        if(!draw&&!isFallback){
          const r=await ready
          if(!r?.ok||dead||tok!==swapToken)return r||{ok:false,stale:true}
          if(nextKey===currentKey)return {ok:true}
        }
        if(isFallback){
          currentKey=nextKey
          try{
            await paint2D(nextKey)
            return {ok:true}
          }catch(e){
            currentKey=prevKey
            return {ok:false,reason:e}
          }
        }
        try{
          const img=await garmentImage(nextKey,()=>!dead&&tok===swapToken)
          if(dead||tok!==swapToken)return {ok:false,stale:true}
          currentKey=nextKey
          if(draw?.setGarment){
            draw.setGarment(img,nextKey)
            pressed=last=-5000
            recentPose=restoring=null;voice=null;bodyVoiceMix=1
            gestures.reset();mood.reset();idle.reset()
            canvas.dataset.outfit=nextKey
          }
          if(!active)render(performance.now())
          return {ok:true}
        }catch(e){
          console.warn('換裝貼圖載入失敗',e)
          return {ok:false,reason:e}
        }
      },
      gaze(nx,ny){
        targetGaze.x=Math.max(-1,Math.min(1,nx||0))
        targetGaze.y=Math.max(-1,Math.min(1,ny||0))
      },
      setGazeEnabled(on){
        gazeOn=!!on
        if(!gazeOn){targetGaze.x=targetGaze.y=0}
      },
      releaseHold(){gestures.release(performance.now())},
      physics(level){strength=[0,.95,1.42][level]??1.42},
      motion(value){
        active=value
        if(!active){curGaze.x=curGaze.y=targetGaze.x=targetGaze.y=0;last=pressed=-5000;recentPose=restoring=null;bodyVoiceMix=1;gestures.reset();mood.reset();idle.reset()}
        else lastFrame=performance.now()
        cancelAnimationFrame(frame)
        render(performance.now())
      },
      blink(value){blink=value},
      destroy(){dead=true;release()}
    }
  }
  // Render the three tailored garments with their existing Cubism torso.
  // The layered face owns head rotation, the neck and the final camera.
  async function clothingLayer(key,image){
    const {bytes,images}=await (resources??=load().catch(e=>{resources=null;throw e}))
    const surface=document.createElement('canvas')
    surface.width=1080;surface.height=1312
    const gl=surface.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true})
    if(!gl)return null
    let moc,model,draw
    function dispose(){
      model?.release();moc?._release()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
    try{
      moc=Live2DCubismCore.Moc.fromArrayBuffer(bytes.slice(0))
      model=Live2DCubismCore.Model.fromMoc(moc)
      draw=renderer(gl,model,[...images,image],key,true)
    }catch(error){dispose();throw error}
    const pose={left:0,right:0,roll:0,shift:0,near:0,nod:0,smile:0,flush:0,hair:0,cloth:0}
    return {
      dispose,
      change:draw.setGarment,
      render(t,gesture,motion){
        if(gl.isContextLost())return null
        const inhale=.5-.5*Math.cos(t*1.41+.12*Math.sin(t*.7))
        pose.trail=gesture.trail
        draw(t,inhale,0,0,0,0,motion,pose,false,{x:0,y:0})
        return surface
      }
    }
  }
  return {mount,garmentImage,clothingLayer}
}
