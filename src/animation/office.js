
/* 七套造型共用臉部。跟著音訊時間取樣，直接使用第七階段的原畫圖層。 */
window.MihoOffice = (()=>{
  const pack=window.Miho34Data, W=530,H=850, ox=180
  const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
  const ease=x=>clamp(x)**2*(3-2*clamp(x))
  const mix=(x,y,t)=>x+t*(y-x)
  const fabric={indigo:.56,ivory:.92,stroll:.62,resort:.96,office:.50,knit:.44,suit:.24,yukata:.32}
  let ready
  async function pixels(src){
    let im=new Image()
    await new Promise((ok,fail)=>{im.onload=ok;im.onerror=fail;im.src=src})
    const tile=document.createElement('canvas')
    tile.width=im.width;tile.height=im.height
    const ctx=tile.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(im,0,0)
    return ctx.getImageData(0,0,im.width,im.height).data
  }
  async function load(){
    const layers=await Promise.all(pack.layers.map(async p=>{
      let src=await pixels(p.img)
      if(p.group==='Base')return {src}
      let map=p.map?await pixels(p.map):null
      let w=p.w+16,h=p.h+16,tex=new Uint8ClampedArray(w*h*4)
      for(let y=0;y<p.h;y++)tex.set(src.subarray(4*y*p.w,4*(y+1)*p.w),4*((y+8)*w+8))
      const data=[]
      let maxRow=0
      for(let y=-6;y<p.h+6;y++)for(let x=-7;x<p.w+7;x++){
        const py=y+p.y
        if(py<0||py>=H)continue
        const v=4*(clamp(y,0,p.h-1)*p.w+clamp(x,0,p.w-1))
        const dx=map?(map[v]-128)/18:p.shift?.[py-p.start]||0,dy=map?(map[v+1]-128)/18:0
        // Lossless transparent-pixel pruning: skip pixels whose entire reachable sample neighborhood is alpha 0.
        const rx=Math.ceil(Math.abs(dx))+1,ry=Math.ceil(Math.abs(dy))+1
        const tx0=Math.max(0,x+8-rx),tx1=Math.min(w-1,x+8+rx)
        const ty0=Math.max(0,y+8-ry),ty1=Math.min(h-1,y+8+ry)
        let opaque=false
        for(let ty=ty0;ty<=ty1&&!opaque;ty++){
          const rowOff=ty*w*4
          for(let tx=tx0;tx<=tx1;tx++){
            if(tex[rowOff+tx*4+3]){opaque=true;break}
          }
        }
        if(!opaque)continue
        if(py+1>maxRow)maxRow=py+1
        data.push((py*W+x+p.x-ox)*4,((y+8)*w+x+8)*4,dx,dy)
      }
      const lag=p.group==='B4'?.14:p.group==='B2'?.18:p.group==='B3'?.04:p.name.includes('Center_01')?.042:.102
      const drift=p.name.includes('Fly')?.55:p.group==='B2'?.44:p.group==='B4'?.34:p.group==='B3'?.09:.24
      // Assign each hair strand its own inertia tier (root -> bangs -> mid -> bob tips -> wisps).
      const tier=p.name.includes('Fly')?'fly':p.group==='B2'?'tip':p.group==='B3'?'root':p.name.includes('Center_01')?'front':'mid'
      return {tex,w,points:new Float32Array(data),lag,drift,tier,maxRow}
    }))
    let maxLayerRow=362
    for(let i=1;i<layers.length;i++)if(layers[i].maxRow>maxLayerRow)maxLayerRow=layers[i].maxRow
    maxLayerRow=Math.min(H,maxLayerRow)
    // Precompute blush pixel weights once to avoid 6,500 Math.exp() calls per frame on Safari.
    const blushIdx=[],blushWt=[]
    for(let y=172;y<221;y++)for(let x=370;x<=502;x++){
      const r=Math.min(((x-399)/21)**2+((y-197)/9)**2,((x-477)/19)**2+((y-185)/9)**2)
      if(r<=4){blushIdx.push((y*W+x-ox)*4);blushWt.push(.17*Math.exp(-r))}
    }
    const blush={idx:new Int32Array(blushIdx),wt:new Float32Array(blushWt)}
    const expr=await Promise.all(pack.expr.map(async p=>{
      const [x,y,w,h]=p.box
      const imgs=await Promise.all(p.imgs.map(pixels)),points=[],edge=[]
      const clean=p===pack.expr[0]?imgs[20].slice():null
      for(let i=0;i<w*h;i++)if(imgs[0][i*4+3]){
        const px=x+i%w,py=y+Math.floor(i/w)
        let feather=1
        if(p===pack.expr[0]){
          // The open eye has a bright highlight above its fold. Feather 5px up
          // so no speckled white rim remains above the right lid when blinking.
          if(!imgs[0][4*(i-w)+3]){
            for(let n=1;n<=5&&i>=n*w;n++){
              if(imgs[0][4*(i-n*w)+3])break
              edge.push([4*((py-n)*W+px-ox),i*4,ease((6-n)/5)])
            }
          }
          const skin=ease((imgs[0][4*i+1]-85)/80)
          const high=ease((imgs[0][4*i+1]-198)/18)
          const depth=imgs[0][4*(i-w)+3]?(imgs[0][4*(i-2*w)+3]?3:2):1
          feather=1-skin*(1-high)*(1-ease(depth/3))
          // Interpolate the skin under the old raster lash once. Preserve
          // the original gradient from the lid to the blush on each cheek.
          const arc=px<435?178.1-.006*(px-377)**2:162.2-.006*(px-453)**2
          const z=py+.5-arc
          if(Math.abs(z)<4.9){
            const src=imgs[20],j=i*4
            const top=j+4*w*(Math.floor(arc-4)-py)
            const bottom=j+4*w*(Math.floor(arc+3.8)-py)
            const weight=ease((4.9-Math.abs(z))/1.8)
            const t=ease((z+4)/8)
            for(let c=0;c<3;c++){
              const a=src[top+1]>135?src[top+c]:[240,170,157][c]
              const b=src[bottom+1]>135?src[bottom+c]:[249,184,172][c]
              clean[j+c]=mix(src[j+c],mix(a,b,t),weight)
            }
          }
        }
        points.push([4*(py*W+px-ox),4*i,px,feather])
      }
      return {imgs,points,edge,clean}
    }))
    return {layers,expr,blush,maxLayerRow}
  }
  // In the source poses the iris is still visible at frame 18 of 20.
  // Close that last slit smoothly before the hold; use the same curve on reopening.
  const eyeFrame=lid=>20*clamp(lid+.11*ease((lid-.46)/.43))
  const contact=frame=>ease((frame-17.8)/2.2)
  // Pre-baked tiny glow & shadow stamps eliminate per-frame radial gradient allocations on Safari.
  function makeStamp(w,h,drawFn){
    const c=document.createElement('canvas');c.width=w;c.height=h
    drawFn(c.getContext('2d'),w,h)
    return c
  }
  const eyeGlowBig=makeStamp(24,24,(g,w,h)=>{
    const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2)
    r.addColorStop(0,'rgba(255,252,248,1)')
    r.addColorStop(.55,'rgba(255,244,240,.35)')
    r.addColorStop(1,'rgba(255,244,240,0)')
    g.fillStyle=r;g.fillRect(0,0,w,h)
  })
  const eyeGlowSmall=makeStamp(16,16,(g,w,h)=>{
    const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2)
    r.addColorStop(0,'rgba(255,250,244,1)')
    r.addColorStop(1,'rgba(255,250,244,0)')
    g.fillStyle=r;g.fillRect(0,0,w,h)
  })
  const chinStamp=makeStamp(96,48,(g,w,h)=>{
    g.save();g.scale(1,.5)
    const r=g.createRadialGradient(w/2,h,2,w/2,h,44)
    r.addColorStop(0,'rgba(72,26,34,1)')
    r.addColorStop(1,'rgba(72,26,34,0)')
    g.fillStyle=r;g.fillRect(0,0,w,h*2)
    g.restore()
  })
  const rimStamps=new Map()
  function getRimStamp(key,rgb){
    let s=rimStamps.get(key)
    if(!s){
      s=makeStamp(128,148,(g,w,h)=>{
        const r=g.createRadialGradient(w*.6,h*.16,w*.05,w*.5,h*.28,w*.55)
        r.addColorStop(0,'rgba('+rgb+',1)')
        r.addColorStop(.55,'rgba('+rgb+',0)')
        g.fillStyle=r;g.fillRect(0,0,w,h)
      })
      rimStamps.set(key,s)
    }
    return s
  }
  // Render crisp display-resolution eye catchlight shimmer that tracks gaze and brightens on smile/focus.
  function drawEyeLight(ctx,left,lid,gx,gy,t,boost){
    const open=1-ease(lid/.52)
    if(open<=.01)return
    const cx=(left?395:467)-ox-257+gx*.85
    const cy=(left?174:158)-278+gy*.85
    const pulse=(.26+.12*Math.sin(t*2.4+(left?0:.8))+.22*boost)*open
    ctx.save()
    ctx.globalCompositeOperation='screen'
    ctx.globalAlpha=Math.min(.75,pulse)
    ctx.drawImage(eyeGlowBig,cx-6.6,cy-6.8,6.8,6.8)
    ctx.globalAlpha=Math.min(.55,pulse*.72)
    ctx.drawImage(eyeGlowSmall,cx+1.3,cy+.8,4.2,4.2)
    ctx.restore()
  }
  function drawLash(ctx,left,ink,soft){
    if(ink<=.02)return
    // Aligned complementary crossfade (no double-lash split at 82.5-87.5%) and zero-shadowBlur
    // 3-pass concentric painterly feathering for smooth Safari 60fps.
    const alpha=ease((ink-.08)/.92)
    if(alpha<=.005)return
    ctx.save()
    ctx.translate(-ox-257,-278-1.25*soft)
    function trace(pad){
      ctx.beginPath()
      if(left){
        // Main velvety upper-to-closed lash ribbon (slightly fuller mid-arch matching open brush)
        ctx.moveTo(362.8,176.1)
        ctx.bezierCurveTo(374.4,175.6-pad*.35,388.2,178.0-pad*.35,409.6,170.9)
        ctx.bezierCurveTo(389.6,181.3+pad*.55,372.2,181.1+pad*.45,362.8,176.1)
        // Smooth tapered outer lash wisp hugging the outer corner (no spiky ticks)
        ctx.moveTo(371.4,177.9)
        ctx.quadraticCurveTo(368.1,179.0,365.4,179.7)
        ctx.quadraticCurveTo(368.2,178.3,370.4,177.1)
      }else{
        ctx.moveTo(444.8,161.3)
        ctx.bezierCurveTo(461.4,161.5-pad*.35,481.2,156.4-pad*.35,497.4,149.8)
        ctx.bezierCurveTo(487.0,159.0+pad*.55,460.2,166.1+pad*.45,444.8,161.3)
        // Smooth tapered outer lash wisp curving gracefully outward
        ctx.moveTo(487.6,154.5)
        ctx.quadraticCurveTo(491.4,154.0,494.6,152.6)
        ctx.quadraticCurveTo(491.0,155.1,486.6,155.7)
      }
      ctx.closePath()
    }
    // Pass 1: wide translucent warm shadow halo (replaces expensive Gaussian shadowBlur)
    ctx.globalAlpha=alpha*.15
    ctx.fillStyle='#5c2028'
    trace(0.95)
    ctx.fill()
    // Pass 2: soft painterly mid-feather
    ctx.globalAlpha=alpha*.34
    ctx.fillStyle='#4a1e26'
    trace(0.45)
    ctx.fill()
    // Pass 3: rich warm espresso-mahogany core matching open-eye painted lash ink
    ctx.globalAlpha=alpha*.97
    ctx.fillStyle='#37171e'
    trace(0.06)
    ctx.fill()
    ctx.restore()
  }
  // Register both vowel shapes around the tilted lip line before mixing.
  // Consonants and low-volume syllables close the jaw without fading the face.
  // Hoisted inline bilinear sampling eliminates per-pixel closure allocations during speech.
  const lipWidths=[15,15,14,17,8,16,11,14,17]
  const lipGaps=[1,3.4,8,3.5,4,5.7,7,1,7]
  function articulate(dst,mouth,{mouthA:a,mouthB:b,f,level}){
    if(level<=.015||(!a&&!b))return
    const width=mix(lipWidths[a],lipWidths[b],f)
    const gap=mix(lipGaps[a],lipGaps[b],f)*(.44+.62*level)
    const open=ease((level-.015)/.20)
    const [mx,,w,h]=pack.expr[1].box
    const texA=mouth.imgs[a],texB=mouth.imgs[b]
    const wA=lipWidths[a]/width,gA=clamp(lipGaps[a]/gap,.45,2.6)
    const wB=lipWidths[b]/width,gB=clamp(lipGaps[b]/gap,.45,2.6)
    const w4=w*4,w1=w-1,h1=h-1,pts=mouth.points,len=pts.length
    for(let n=0;n<len;n++){
      const pt=pts[n],i=pt[0],j=pt[1],x=pt[2]
      const y=(j/w4)|0,dx=x-mx-27,dy=y-15.5+dx*.16
      const zone=ease((23-Math.abs(dx))/5)*ease((14-Math.abs(dy))/6)
      if(!zone)continue
      const oz=open*zone
      // Sample vowel A
      const sxA=dx*wA,syA=15.5-sxA*.16+dy*gA
      const uA=Math.floor(sxA)+27,vA=Math.floor(syA)
      let rA=dst[i],gA_c=dst[i+1],bA=dst[i+2]
      if(uA>=0&&uA<w1&&vA>=0&&vA<h1){
        const kA=(vA*w+uA)*4
        if(texA[kA+3]&&texA[kA+7]&&texA[kA+w4+3]&&texA[kA+w4+7]){
          const fx=sxA-Math.floor(sxA),fy=syA-vA,kA2=kA+w4
          rA=mix(mix(texA[kA],texA[kA+4],fx),mix(texA[kA2],texA[kA2+4],fx),fy)
          gA_c=mix(mix(texA[kA+1],texA[kA+5],fx),mix(texA[kA2+1],texA[kA2+5],fx),fy)
          bA=mix(mix(texA[kA+2],texA[kA+6],fx),mix(texA[kA2+2],texA[kA2+6],fx),fy)
        }
      }
      // Sample vowel B
      const sxB=dx*wB,syB=15.5-sxB*.16+dy*gB
      const uB=Math.floor(sxB)+27,vB=Math.floor(syB)
      let rB=dst[i],gB_c=dst[i+1],bB=dst[i+2]
      if(uB>=0&&uB<w1&&vB>=0&&vB<h1){
        const kB=(vB*w+uB)*4
        if(texB[kB+3]&&texB[kB+7]&&texB[kB+w4+3]&&texB[kB+w4+7]){
          const fx=sxB-Math.floor(sxB),fy=syB-vB,kB2=kB+w4
          rB=mix(mix(texB[kB],texB[kB+4],fx),mix(texB[kB2],texB[kB2+4],fx),fy)
          gB_c=mix(mix(texB[kB+1],texB[kB+5],fx),mix(texB[kB2+1],texB[kB2+5],fx),fy)
          bB=mix(mix(texB[kB+2],texB[kB+6],fx),mix(texB[kB2+2],texB[kB2+6],fx),fy)
        }
      }
      dst[i]=mix(dst[i],mix(rA,rB,f),oz)
      dst[i+1]=mix(dst[i+1],mix(gA_c,gB_c,f),oz)
      dst[i+2]=mix(dst[i+2],mix(bA,bB,f),oz)
    }
  }
  // Gentle lip-corner lift for warm smiles on Miho's tilted mouth line (zero-GC).
  // Leaves the original mouth pixels completely untouched when amount <= 0.015.
  function mouthSmiler(){
    const x0=417,y0=206,mw=54,mh=32
    const buf=new Uint8ClampedArray(mw*mh*4)
    return function smileMouth(dst,amount){
      if(amount<=.015)return
      const s=clamp(amount,0,1)
      for(let r=0;r<mh;r++){
        const srcRow=((y0+r)*W+(x0-ox))*4
        buf.set(dst.subarray(srcRow,srcRow+mw*4),r*mw*4)
      }
      for(let y=y0+2;y<y0+mh-2;y++)for(let x=x0+2;x<x0+mw-2;x++){
        const dx=x-443,dy=y-(220.5-dx*.16)
        const adx=Math.abs(dx)
        const corner=ease((adx-3.5)/13)*ease((24-adx)/6)*ease((11-Math.abs(dy))/5.5)
        if(!corner)continue
        const sx=x-x0-Math.sign(dx)*corner*.52*s
        const sy=y-y0+corner*2.35*s
        const u=Math.floor(sx),v=Math.floor(sy)
        if(u<0||u>=mw-1||v<0||v>=mh-1)continue
        const fx=sx-u,fy=sy-v,k=(v*mw+u)*4,i=(y*W+x-ox)*4
        for(let c=0;c<3;c++){
          dst[i+c]=mix(mix(buf[k+c],buf[k+c+4],fx),mix(buf[k+mw*4+c],buf[k+mw*4+c+4],fx),fy)
        }
      }
    }
  }
  const INV255=1/255
  function blendLayer(dst,{points,tex,w},amount){
    const len=points.length,w4=w*4
    for(let m=0;m<len;m+=4){
      const x=-amount*points[m+2],y=-amount*points[m+3]
      const u=Math.floor(x),v=Math.floor(y)
      const a=points[m+1]+4*(u+v*w),b=a+4,c=a+w4,d=c+4
      const ta=tex[a+3],tb=tex[b+3],tc=tex[c+3],td=tex[d+3]
      if(!(ta|tb|tc|td))continue
      const f=x-u,g=y-v,f1=1-f,g1=1-g
      const p=ta*f1*g1*INV255,q=tb*f*g1*INV255,r=tc*f1*g*INV255,s=td*f*g*INV255
      const alpha=p+q+r+s
      if(!alpha)continue
      const i=points[m],da=dst[i+3]
      if(da===255){
        const bg=1-alpha
        dst[i]=p*tex[a]+q*tex[b]+r*tex[c]+s*tex[d]+bg*dst[i]
        dst[i+1]=p*tex[a+1]+q*tex[b+1]+r*tex[c+1]+s*tex[d+1]+bg*dst[i+1]
        dst[i+2]=p*tex[a+2]+q*tex[b+2]+r*tex[c+2]+s*tex[d+2]+bg*dst[i+2]
      }else{
        const bg=(1-alpha)*da*INV255,inv=1/(alpha+bg)
        dst[i]=(p*tex[a]+q*tex[b]+r*tex[c]+s*tex[d]+bg*dst[i])*inv
        dst[i+1]=(p*tex[a+1]+q*tex[b+1]+r*tex[c+1]+s*tex[d+1]+bg*dst[i+1])*inv
        dst[i+2]=(p*tex[a+2]+q*tex[b+2]+r*tex[c+2]+s*tex[d+2]+bg*dst[i+2])*inv
        dst[i+3]=255*(alpha+bg)
      }
    }
  }
  // Local sampling in the original 887 × 1774 coordinates. Work from an
  // immutable strip so neighbouring pixels never read already-shifted ink.
  function detailSampler(){
    const y0=114,rows=131
    const strip=new Uint8ClampedArray(rows*W*4)
    function shift(dst,x,y,dx,dy){
      const sx=x-ox-dx,sy=y-y0-dy
      const u=Math.floor(sx),v=Math.floor(sy)
      const k=(v*W+u)*4,i=(y*W+x-ox)*4
      for(let c=k;c<k+3;c++){
        dst[i+c-k]=mix(mix(strip[c],strip[c+4],sx-u),
          mix(strip[c+4*W],strip[c+4*W+4],sx-u),sy-v)
      }
    }
    return function express(dst,pose,dx,dy,left,right,pendant,pendantY=0){
      if(!pose&&!dx&&!dy&&!pendant&&!pendantY)return
      strip.set(dst.subarray(y0*W*4,(y0+rows)*W*4))
      for(const side of [-1,1]){
        const l=side<0,cx=l?395:467,cy=l?174:158
        const lid=l?left:right,open=1-ease(lid/.72)
        const wide=(pose?.wide||0)*open,soft=pose?.soft||0
        if(wide||soft||open&&(dx||dy))for(let y=cy-19;y<=cy+11;y++)for(let x=cx-24;x<=cx+24;x++){
          const u=x-cx,v=y-cy+.16*u
          const w=open*ease((15-Math.abs(u))/5)*ease((v+8)/5)*ease((9-v)/4)
          const upper=ease((v+18)/6)*ease((-v-1)/6)*ease((22-Math.abs(u))/9)
          const lower=ease((v+2)/6)*ease((11-v)/5)*ease((21-Math.abs(u))/10)
          // The lower lid rises with the cheek, the upper lid leads a question.
          const rise=1.88*wide*upper+soft*lower*(1.25+.58*lid)
          if(w||rise)shift(dst,x,y,dx*w,dy*w-rise)
        }
        // Each golden teardrop earring pivots rigidly around its earlobe stud along a circular arc.
        const pinX=l?381:506,pinY=l?222:202
        if(pendant||pendantY){
          const ang=clamp(pendant*.095,-.24,.24),sa=Math.sin(ang),ca=Math.cos(ang)-1
          for(let y=pinY;y<pinY+21;y++)for(let x=pinX-9;x<=pinX+9;x++){
            const rx=x-pinX,ry=y-pinY
            const w=ease((ry-1)/8)*ease((21-ry)/5)*ease((9-Math.abs(rx))/4)
            if(w)shift(dst,x,y,w*(rx*ca-ry*sa),w*(rx*sa+ry*ca+pendantY*.65))
          }
        }
        if(!pose)continue
        const bx=l?388:460,by=l?139:124
        const lift=clamp(pose.lift+side*pose.asymmetry,-1.65,2.85)
        for(let x=bx-23;x<=bx+23;x++){
          const u=x-bx,curve=by+.009*u*u-.14*u
          const amount=(lift-pose.worry*side*u*.035)*ease((23-Math.abs(u))/11)
          for(let y=Math.floor(curve)-8;y<=curve+8;y++){
            const weight=ease((8-Math.abs(y-curve))/5)
            if(weight)shift(dst,x,y,0,-amount*weight)
          }
        }
      }
    }
  }
  // The blouse and HD outfits have no Cubism mesh. Upload just the opaque
  // bodice once, sampling it with dual-lobe anatomy, sternum/strap anchoring
  // and volume-preserving squash & stretch calibrated per outfit.
  function fabricPanel(){
    const panel=document.createElement('canvas')
    const x=142,y=364,w=248,h=164
    const gl=panel.getContext('webgl',{antialias:false,depth:false})
    if(!gl)return null
    let program,delta,squash,lobesLoc,radiiLoc,cfgLoc,current,lost=false
    function setup(){
      program=gl.createProgram()
      function shader(type,src){
        const s=gl.createShader(type)
        gl.shaderSource(s,src);gl.compileShader(s)
        gl.attachShader(program,s);gl.deleteShader(s)
      }
      shader(gl.VERTEX_SHADER,`
      attribute vec2 a;
      varying highp vec2 uv;
      void main(){gl_Position=vec4(a,0.,1.);uv=vec2(a.x,-a.y)*.5+.5;}`)
      shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying vec2 uv;
      uniform sampler2D tex;
      uniform vec4 delta,lobes,radii,clothCfg;
      uniform vec2 squash;
      float fastTanh(float x){float e=exp(-2.*clamp(x,-4.,4.));return (1.-e)/(1.+e);}
      void main(){
        vec2 size=vec2(248.,164.);
        vec2 p=uv*size;
        float edge=min(p.x,size.x-p.x);
        // Strictly lock shoulders/collar (top), outer sleeves (sides), and waist belt/obi/abdomen (bottom).
        float env=smoothstep(12.,40.,edge)*smoothstep(14.,42.,p.y)
                 *(1.-smoothstep(radii.w-40.,radii.w-8.,p.y));
        float u=(p.x-radii.z)/112.;
        float v=clamp(p.y/radii.w,0.,1.);
        float gravity=.34+.66*smoothstep(.10,.54,v);
        float pin=1.-clothCfg.x*exp(-(u/.18)*(u/.18));
        float belt=abs(p.x-(69.+p.y*.49));
        pin*=mix(1.,smoothstep(10.,30.,belt),clothCfg.y);
        if(clothCfg.z>.5){
          float lanL=abs(p.x-(84.+p.y*.43));
          float lanR=abs(p.x-(182.-p.y*.46));
          float lanMask=1.-smoothstep(114.,136.,p.y);
          pin*=mix(1.,smoothstep(5.,17.,min(lanL,lanR)),.62*lanMask);
        }
        vec2 dL=(p-lobes.xy)/radii.xy;
        vec2 dR=(p-lobes.zw)/radii.xy;
        float domeL=exp(-1.08*dot(dL,dL));
        float domeR=exp(-1.08*dot(dR,dR));
        float wl=env*gravity*pin*domeL*smoothstep(-.20,.20,-u);
        float wr=env*gravity*pin*domeR*smoothstep(-.20,.20,u);
        float low=.34+.66*smoothstep(.32,.68,v);
        vec2 sq=vec2(
          wl*fastTanh(dL.x*1.30)*low*squash.x+wr*fastTanh(dR.x*1.30)*low*squash.y,
          -(wl*fastTanh(dL.y*1.20)*squash.x+wr*fastTanh(dR.y*1.20)*squash.y)*.44
        )*vec2(3.1,2.0);
        vec2 disp=wl*delta.xy+wr*delta.zw+sq;
        vec4 c=texture2D(tex,uv-disp/size);
        float underL=wl*smoothstep(.08,.85,dL.y)*squash.x;
        float underR=wr*smoothstep(.08,.85,dR.y)*squash.y;
        float shade=clamp((underL+underR)*clothCfg.w,-.030,.040);
        c.rgb=min(vec3(c.a),c.rgb*(1.-shade*vec3(.75,1.,.96)));
        float fade=smoothstep(0.,3.,min(edge,min(p.y,size.y-p.y)));
        gl_FragColor=c*fade;
      }`)
      gl.linkProgram(program)
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
      const a=gl.getAttribLocation(program,'a')
      gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(a)
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
      for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR)
      for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
      delta=gl.getUniformLocation(program,'delta')
      squash=gl.getUniformLocation(program,'squash')
      lobesLoc=gl.getUniformLocation(program,'lobes')
      radiiLoc=gl.getUniformLocation(program,'radii')
      cfgLoc=gl.getUniformLocation(program,'clothCfg')
      current=null
      return true
    }
    if(!setup())return null
    const onLost=e=>{e.preventDefault();lost=true}
    const onRestored=()=>{lost=!setup()}
    panel.addEventListener('webglcontextlost',onLost)
    panel.addEventListener('webglcontextrestored',onRestored)
    const panelCfg={
      office: [[70,86,194,82],[60,50,133,150],[.68,0,1,.034]],
      indigo: [[70,84,188,80],[60,49,128,144],[.58,0,0,.032]],
      ivory:  [[70,86,182,82],[60,50,124,146],[.54,0,0,.036]],
      stroll: [[70,86,184,82],[60,50,125,148],[.54,.85,0,.030]],
      resort: [[70,86,188,82],[61,51,128,148],[.46,0,0,.038]]
    }
    return {
      draw(ctx,source,key,m){
        if(lost||gl.isContextLost())return
        if(current!==key){
          current=key
          const {surface,top,scale}=source
          const patch=document.createElement('canvas')
          panel.width=patch.width=Math.round(w/scale)
          panel.height=patch.height=Math.round(h/scale)
          patch.getContext('2d').drawImage(surface,-x/scale,(top-y)/scale)
          gl.viewport(0,0,panel.width,panel.height)
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,patch)
          const [lobes,radii,cfg]=panelCfg[key]||panelCfg.office
          gl.uniform4f(lobesLoc,...lobes)
          gl.uniform4f(radiiLoc,...radii)
          gl.uniform4f(cfgLoc,...cfg)
        }
        gl.uniform4f(delta,m.lx*.59,m.ly*.59,m.rx*.59,m.ry*.59)
        gl.uniform2f(squash,m.ls||0,m.rs||0)
        gl.drawArrays(gl.TRIANGLES,0,3)
        ctx.drawImage(panel,x,y,w,h)
      },
      dispose(){
        panel.removeEventListener('webglcontextlost',onLost)
        panel.removeEventListener('webglcontextrestored',onRestored)
        gl.getExtension('WEBGL_lose_context')?.loseContext()
      }
    }
  }
  function mount(original,status,key,settings){
    const host=original.parentElement
    if(host){host.style.aspectRatio='';host.style.marginLeft=''}
    const canvas=original.cloneNode(false)
    let density=portraitDensity(920)
    canvas.width=800*density;canvas.height=920*density;original.replaceWith(canvas)
    const ctx=canvas.getContext('2d')
    ctx.imageSmoothingEnabled=true
    ctx.imageSmoothingQuality='high'
    const mainEl=document.querySelector('main')
    const buffer=document.createElement('canvas')
    buffer.width=W;buffer.height=H
    const stage=buffer.getContext('2d'),frame=stage.createImageData(W,H),dst=frame.data
    const gestures=window.createGestures(true)
    const torso=window.createTorsoMotion(),mood=window.createMoodTracker()
    let panel,resizeTimer=0,tapSide=0
    let art,raf=0,last=0,birth=performance.now(),live=true,blinking=true,gaze=true,target=0,look=0,dead=false
    const express=detailSampler(),smileMouth=mouthSmiler(),trail=window.secondaryMotion(true),idle=window.idlePerformance(true)
    let eyeRest=0,nextBlink=2.16,doubleBlink=false,sampleVoice=null,lookY=0,targetY=0
    let previous=null,finished=0
    let perfFrames=0,perfStart=0,perfCpuSum=0
    const gBuf={roll:0,shift:0,nod:0,near:0,hair:0,smile:0,flush:0,left:0,right:0,cloth:0,trail:null}
    const torsoBuf={shift:0,roll:0,nod:0,cloth:0,near:0,breath:0}
    const exprBuf={wide:0,soft:0,lift:0,asymmetry:0,worry:0}
    const tailBuf={mouthA:0,mouthB:0,f:0,level:0,lift:0,asymmetry:0,worry:0,smile:0,question:0,hello:0,tilt:0,stress:0,reset:0,lid:0,gazeX:0,gazeY:0,wide:0,soft:0}
    function performanceAt(now){
      if(!live)return null
      const pose=sampleVoice?.()
      if(pose){previous=pose;finished=0;return pose}
      if(!previous)return null
      if(!finished){
        finished=now
        mood.onSpeechEnd(Math.max(previous.smile||0,.24),Math.max(previous.soft||previous.smile||0,.34),previous.worry||0)
      }
      const fade=1-ease((now-finished)/480)
      if(!fade){previous=null;return null}
      tailBuf.mouthA=previous.mouthA||0;tailBuf.mouthB=previous.mouthB||0;tailBuf.f=previous.f||0;tailBuf.level=0
      tailBuf.lift=(previous.lift||0)*fade;tailBuf.asymmetry=(previous.asymmetry||0)*fade
      tailBuf.worry=(previous.worry||0)*fade;tailBuf.smile=(previous.smile||0)*fade
      tailBuf.question=(previous.question||0)*fade;tailBuf.hello=(previous.hello||0)*fade
      tailBuf.tilt=(previous.tilt||0)*fade;tailBuf.stress=(previous.stress||0)*fade
      tailBuf.reset=(previous.reset||0)*fade;tailBuf.lid=(previous.lid||0)*fade
      tailBuf.gazeX=(previous.gazeX||0)*fade;tailBuf.gazeY=(previous.gazeY||0)*fade
      tailBuf.wide=(previous.wide||0)*fade;tailBuf.soft=(previous.soft||0)*fade
      return tailBuf
    }
    function stop(){sampleVoice=null;wake()}
    function wake(){if(!dead&&!raf&&art&&!document.hidden)raf=requestAnimationFrame(draw)}
    function draw(now){
      raf=0
      if(dead||document.hidden||!art)return
      const t0=performance.now()
      // Smooth 60fps foreground rendering; ease to ~30fps only while a modal sheet covers half the stage.
      const animating=sampleVoice||previous||gestures.active()||target||targetY||Math.abs(look)>.01||Math.abs(lookY)>.01
      const sheetOpen=mainEl?.classList.contains('open')
      if(live&&sheetOpen&&!animating&&now-last<29){wake();return}
      const dt=last?Math.min(.055,Math.max(0,(now-last)*.001)):.016
      const damping=1-Math.exp(-Math.min(55,now-last)*.01)
      last=now
      const t=live?(now-birth)*.001:0,gs=gestures.sample(now)
      const g=gBuf
      g.roll=gs.roll;g.shift=gs.shift;g.nod=gs.nod;g.near=gs.near;g.hair=gs.hair
      g.smile=gs.smile;g.flush=gs.flush;g.left=gs.left;g.right=gs.right;g.cloth=gs.cloth
      const playing=performanceAt(now)
      let smile=playing?.smile||0,question=playing?.question||0,hello=playing?.hello||0
      let stress=playing?.stress||0,reset=playing?.reset||0,tilt=playing?.tilt||0
      const moodState=mood.sample(dt,live)
      const moment=idle(now,!live||animating||moodState.near>.002,live)
      tilt+=moment.roll
      g.shift+=moment.shift||0
      g.hair+=moment.hair||0
      g.nod+=moment.nod+moodState.nod
      g.near+=moodState.near
      g.flush=Math.min(1,Math.max(g.flush,moodState.flush))
      smile=Math.max(smile,.54*moment.warm,moodState.smile*.62)
      let shut=0
      if(live&&blinking){
        if(t>nextBlink+.31){
          if(!doubleBlink&&Math.random()<.24){
            doubleBlink=true
            nextBlink=t+.08+Math.random()*.045
          }else{
            doubleBlink=false
            nextBlink=t+2.6+Math.random()*2.8
          }
        }
        if(g.left||g.right){eyeRest=t+.52;doubleBlink=false}
        if((moment.blink||0)>.01&&t<nextBlink){nextBlink=Math.max(nextBlink,t+1.45);doubleBlink=false}
        if((playing||t<eyeRest)&&t<nextBlink){nextBlink=Math.max(nextBlink,t+1.3);doubleBlink=false}
        const voiceLid=t>=eyeRest?(playing?.lid||0):0
        shut=Math.max(voiceLid,moment.blink||0,window.lidCurve(t-nextBlink))
      }
      if(!live){smile=0;hello=0;question=0;stress=0;reset=0;tilt=0}
      const wind=u=>.32*Math.sin(u*2.6)+.14*Math.sin(u*4.01+.4)-.29*Math.sin(u*1.54)
      const lag=g.trail=trail(now,g.shift*.56+(g.roll+tilt)*148+look*6.5-5*question+2*smile,live,g.nod*.85+Math.sin(t*1.54)*3.5)
      const seam=art.dress?.seam??360
      // Static lower-body cache: for the default white blouse, rows below maxLayerRow are uploaded once on outfit swap.
      const copyRows=art.dress?seam+2:art.maxLayerRow
      dst.set(art.layers[0].src.subarray(0,copyRows*W*4))
      for(let i=1;i<art.layers.length;i++){
        const p=art.layers[i]
        const parallax=-look*0.20*p.drift
        // Per-strand independent inertia & breeze phase: root anchored, mid/tips/flyaways staggered.
        const tierLag=p.tier==='fly'?(lag.fly??lag.tip)*1.28:
                      p.tier==='tip'?lag.tip*1.16:
                      p.tier==='root'?(lag.root??lag.mid)*.45:
                      p.tier==='front'?(lag.frontL??lag.mid)*.75:lag.mid*.96
        const breeze=wind(t-p.lag*1.35)*.78
        blendLayer(dst,p,live?clamp(breeze+g.hair/24+.10*question+p.drift*tierLag+parallax,-.92,.92):0)
      }
      art.dress?.(dst)
      const [eye,mouth]=art.expr
      const leftLid=blinking?clamp(Math.max(shut,g.left)):0
      const rightLid=blinking?clamp(Math.max(shut,g.right)):0
      const leftFrame=eyeFrame(leftLid),rightFrame=eyeFrame(rightLid)
      const leftInk=contact(leftFrame),rightInk=contact(rightFrame)
      if(leftLid||rightLid){
        const closed=eye.imgs[20]
        for(const [i,j,falloff] of eye.edge){
          const lid=(i/4)%W+ox<435?leftLid:rightLid
          const amount=ease(lid/.24)*falloff*ease((dst[i+1]-176)/28)
          for(let c=0;c<3;c++)dst[i+c]=mix(dst[i+c],closed[j+c],amount)
        }
        for(const [i,j,x,feather] of eye.points){
          const left=x<435,e=left?leftFrame:rightFrame
          if(!e)continue
          const a=Math.floor(e),b=Math.min(a+1,20)
          // Smooth complementary crossfade so the raster lash yields cleanly as the vector lash appears.
          const native=Math.pow(left?leftInk:rightInk,1.15),weight=feather*ease(e/3.6)
          for(let c=0;c<3;c++){
            const frame=mix(eye.imgs[a][j+c],eye.imgs[b][j+c],e-a)
            dst[i+c]=mix(dst[i+c],mix(frame,eye.clean[j+c],native),weight)
          }
        }
      }
      look=mix(look,gaze&&live?target:0,damping)
      lookY=mix(lookY,gaze&&live?targetY:0,damping)
      const glance=gaze&&live?(playing?.gazeX??moment.x):0
      const down=gaze&&live?(playing?.gazeY??moment.y):0
      const idleSoft=Math.max(moodState.soft,moment.soft||moment.warm*.68)
      const idleWide=Math.max(moodState.wide,moment.wide||0)
      const idleBrow=moment.brow||0
      let exprPose=playing
      if(!exprPose&&live&&(idleSoft>.01||idleWide>.01||Math.abs(idleBrow)>.01||moodState.shy>.01)){
        exprBuf.wide=idleWide;exprBuf.soft=idleSoft;exprBuf.lift=idleWide*1.35-idleSoft*.35+idleBrow
        exprBuf.asymmetry=0;exprBuf.worry=moodState.shy*.45
        exprPose=exprBuf
      }
      const gxShift=clamp(look*2.15+glance,-2.7,2.7),gyShift=clamp(lookY*1.25+down,-1.55,1.55)
      express(dst,exprPose,gxShift,gyShift,
        leftLid,rightLid,live?.48*Math.sin(t*2.07)+1.65*lag.pendant:0,live?.82*(lag.pendantY||0):0)
      if(playing)articulate(dst,mouth,playing)
      const mouthSmile=live?Math.max(g.smile*.85,moment.warm*.88,moodState.smile*.65,(playing?.smile||0)*(1-.55*(playing?.level||0))):0
      if(mouthSmile>.015)smileMouth(dst,mouthSmile)
      const blushAmt=Math.max(g.flush,smile)
      if(blushAmt>.005&&art.blush){
        const idx=art.blush.idx,wt=art.blush.wt,len=idx.length
        for(let n=0;n<len;n++){
          const j=idx[n],u=wt[n]*blushAmt
          dst[j+1]=dst[j+1]+u*(86-dst[j+1])
          dst[j+2]=dst[j+2]+u*(104-dst[j+2])
        }
      }
      const outfit=canvas.dataset.outfit
      torsoBuf.shift=g.shift+look*12
      torsoBuf.roll=g.roll+tilt+look*.022-.035*question
      torsoBuf.nod=g.nod+4*hello+3*smile-3*question+3*reset-2*stress+lookY*4.5
      torsoBuf.cloth=g.cloth;torsoBuf.near=g.near;torsoBuf.breath=moment.breath||0
      const motion=torso(t,outfit,live?strength:0,torsoBuf,now-pressed,tapSide)
      stage.putImageData(frame,0,0,0,0,W,copyRows)
      let garment
      if(art.reg&&cloth&&live){
        const surface=cloth.render(t,g,motion)
        // The Cubism viewport includes the 21×32 margin of the artboard.
        const {scale,left,top}=art.reg
        if(surface)garment={surface,scale,left:left-21*scale,top:top-32*scale}
      }
      if(!garment&&art.dress)garment=art.dress.still()
      const drape=live?(fabric[outfit]||.45):0
      // Metallic pendant necklaces (ivory/stroll) use crisp pendant inertia; yukata tassels (indigo) use weighty silk cloth lag.
      const accSwing=outfit==='indigo'?(lag.cloth*.85+lag.pendant*1.25):(lag.pendant*2.35)
      art.dress?.swing?.(drape*(.42*Math.sin(t*1.96)+accSwing))
      const angle=.0045*Math.sin(t*1.66)+.62*g.roll+.022*look-.035*question+.012*hello+.022*smile-.013*reset+tilt
      // Asymmetric natural breathing: slightly livelier inhale with relaxed lingering exhale.
      const breathPhase=t*1.44+.18*Math.sin(t*1.44-.6)
      const bob=(1.85+.85*(moment.breath||0))*Math.sin(breathPhase),nod=hello*2.6+g.nod*.44+smile*2.1-question*1.9+1.7*reset-1.1*stress+lookY*2.4
      const headShift=look*4.5,yawScale=Math.abs(look)*.015
      ctx.setTransform(density,0,0,density,0,0)
      ctx.clearRect(0,0,800,920)
      // Keep the shirt, obi and neckline rigid while the shoulders follow the head.
      const scale=1.22*(1+g.near*.83)
      ctx.translate(400+g.shift*.48+look*2.2,355+bob*1.25)
      ctx.scale(scale,scale)
      ctx.rotate(drape*((lag.cloth||lag.mid)*.012+.0035*Math.sin(t*1.63-.25)))
      ctx.translate(-257,-278)
      // Rigid head to collar transition. Sample the exact same pivot at either end.
      ctx.save()
      ctx.translate(257+headShift,278+nod)
      ctx.rotate(angle)
      ctx.scale(1-yawScale,1)
      ctx.drawImage(buffer,0,0,W,275,-257,-278,W,275)
      const eyeBoost=Math.max(smile,idleSoft,idleWide,moodState.near*15)
      drawEyeLight(ctx,true,leftLid,gxShift,gyShift,t,eyeBoost)
      drawEyeLight(ctx,false,rightLid,gxShift,gyShift,t,eyeBoost)
      drawLash(ctx,true,leftInk,playing?.soft||idleSoft)
      drawLash(ctx,false,rightInk,playing?.soft||idleSoft)
      ctx.restore()
      // Subtle dynamic chin/neck soft shadow using pre-baked stamp (zero per-frame gradient allocation).
      const chinAlpha=clamp(.055+nod*.004,.02,.12)
      ctx.save()
      ctx.globalAlpha=chinAlpha
      ctx.drawImage(chinStamp,257+headShift*.7-36,278+nod*.65-8,72,36)
      ctx.restore()
      // Project the garment straight to the display, bypassing the face
      // buffer. The same neck pose applies on either side of the join.
      function drawBand(y,h){
        if(y<seam||!garment){ctx.drawImage(buffer,0,y,W,h,0,y-278,W,h);return}
        const {surface,left,top,scale:s}=garment
        const sy=Math.max(0,(y-top)/s)
        const sh=Math.min(h/s,surface.height-sy)
        if(sh<=0)return
        ctx.drawImage(surface,0,sy,surface.width,sh,left,y-278,surface.width*s,sh*s)
      }
      for(let y=274;y<360;y+=4){
        let w=1-ease((y-274)/84)
        ctx.save();ctx.translate(257+headShift*w,278+nod*w);ctx.rotate(angle*w)
        if(yawScale>.0005)ctx.scale(1-yawScale*w,1)
        ctx.translate(-257,0)
        drawBand(y,5.35)
        ctx.restore()
      }
      // drawBand uses neck-relative coordinates. The fabric panel below
      // uses absolute artwork coordinates, so keep the pivot local here.
      ctx.save()
      ctx.translate(0,278)
      drawBand(359,H-359)
      ctx.restore()
      if(motion&&!art.reg){
        if(panel===undefined)panel=fabricPanel()
        panel?.draw(ctx,garment||{surface:buffer,top:0,scale:1},outfit,motion)
      }
      // Scene-aware silhouette-masked atmospheric rim light using cached gradient stamps.
      const room=document.body.dataset.room||'',ph=mainEl?.dataset.phase||''
      let rimKey='day',rimRgb='255,244,230',rimAlpha=.055
      if(room==='festival'){rimKey='fest';rimRgb='255,196,174';rimAlpha=.095+.05*Math.sin(t*1.4)**2}
      else if(room==='restaurant'){rimKey='rest';rimRgb='255,214,166';rimAlpha=.105}
      else if(room==='beach'){rimKey='beach';rimRgb='255,248,224';rimAlpha=.09}
      else if(room==='office'){rimKey='office';rimRgb='255,212,158';rimAlpha=.085}
      else if(ph==='2'){rimKey='dusk';rimRgb='255,184,116';rimAlpha=.11}
      else if(ph==='3'){rimKey='night';rimRgb='182,208,255';rimAlpha=.08}
      ctx.save()
      ctx.setTransform(density,0,0,density,0,0)
      ctx.globalCompositeOperation='source-atop'
      ctx.globalAlpha=rimAlpha
      ctx.drawImage(getRimStamp(rimKey,rimRgb),0,0,800,920)
      ctx.restore()
      perfFrames++;perfCpuSum+=performance.now()-t0
      if(!perfStart)perfStart=now
      else if(now-perfStart>=500){
        const perf=window.__housePerf||(window.__housePerf={})
        perf.fps=Math.round(perfFrames*1000/(now-perfStart))
        perf.frameMs=Number((perfCpuSum/perfFrames).toFixed(2))
        perf.engine=art.reg&&cloth?'Hybrid 2D + Cubism':'Hybrid 2D + WebGL'
        perf.outfit=outfit||key
        perfFrames=0;perfCpuSum=0;perfStart=now
      }
      if(live||gestures.active())wake()
    }
    function onHidden(){if(document.hidden){stop();gestures.reset()}else wake()}
    function onResize(){
      clearTimeout(resizeTimer)
      resizeTimer=setTimeout(()=>{
        if(dead)return
        const next=portraitDensity(920)
        if(next!==density){
          density=next
          canvas.width=800*density;canvas.height=920*density
          ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
          wake()
        }
      },180)
    }
    document.addEventListener('visibilitychange',onHidden)
    window.addEventListener('resize',onResize)
    // Keep the current drawing and blink clock alive while the next texture loads.
    let generation=0,cloth=null,loadingCloth=null,pressed=-5000,strength=1
    async function swapOutfit(nextKey){
      const request=++generation
      const costumes=window.MihoDresses
      const tailored=['knit','suit','yukata'].includes(nextKey)
      const current=()=>!dead&&request===generation
      try{
        const [images,texture]=await Promise.all([
          ready??=load().catch(e=>{ready=null;throw e}),
          tailored?window.Miho.garmentImage(nextKey):
            costumes.has(nextKey)?costumes.get(nextKey).then(c=>c.full):null
        ])
        if(!current())return
        const {scale,axis,top}=costumes.registration
        const reg=tailored?{scale,left:450-axis*scale-ox,top}:null
        const dress=texture?costumes.bind(nextKey,texture,W,H,ox,reg):null
        if(tailored){
          if(!cloth){
            loadingCloth??=window.Miho.clothingLayer(nextKey,texture).then(layer=>{
              if(dead){layer?.dispose();return}
              cloth=layer
            }).catch(error=>{loadingCloth=null;console.warn('衣料動態無法啟動',error)})
            await loadingCloth
          }
          if(!current())return
          cloth?.change(texture,nextKey)
        }
        pressed=-5000;previous=null;finished=0;sampleVoice=null
        gestures.reset();mood.reset();idle.reset()
        art={...images,dress,reg}
        if(!dress){
          // Prime static lower body once so subsequent frames only upload rows 0..maxLayerRow.
          dst.set(images.layers[0].src)
          stage.putImageData(frame,0,0)
        }
        canvas.dataset.outfit=nextKey
        status(reg&&cloth?'美穗 · 分層動畫與 Cubism 服裝':'美穗 · 分層動畫')
        wake()
        return {ok:true}
      }catch(error){
        if(current()){
          if(!art)status('素材載入失敗')
          console.warn(error)
        }
        return {ok:false,reason:error,stale:!current()}
      }
    }
    const initReady=swapOutfit(key)
    return {
      office:true,
      ready:initReady,
      swapOutfit,
      physics(level){strength=[0,.95,1.42][level]??1.42},
      voice(fn){sampleVoice=fn;wake()},
      stop,
      motion(value){if(!live&&value)eyeRest=0;live=value;if(!live){pressed=-5000;previous=null;finished=0;look=lookY=target=targetY=0;gestures.reset();mood.reset();idle.reset()}wake()},
      setGazeEnabled(flag){gaze=flag},
      gaze(x,y=0){target=clamp(x,-1,1);targetY=clamp(y,-1,1)},
      hover(zone){mood.setHover(zone);wake()},
      blink(value){blinking=value;wake()},
      react(kind,side,held,combo=1){
        stop()
        canvas.dataset.reaction=kind
        if(live){
          const now=performance.now()
          mood.onReact(kind,combo)
          if(now-pressed>220){pressed=now;tapSide=side<0?-1:1}
          if(kind==='wink'||kind==='pat'||kind==='sway'||kind==='fluster'){
            const t=(now-birth)*.001
            if(t<nextBlink||t>nextBlink+.27)nextBlink=Math.max(nextBlink,t+2.1)
          }
          gestures.start(kind,side,held,now)
        }
        wake()
      },
      releaseHold(){gestures.release(performance.now())},
      destroy(){
        dead=true;stop();cloth?.dispose();panel?.dispose()
        clearTimeout(resizeTimer);cancelAnimationFrame(raf)
        document.removeEventListener('visibilitychange',onHidden)
        window.removeEventListener('resize',onResize)
        canvas.replaceWith(original)
      }
    }
  }
  async function restHead(){
    const {layers}=await (ready??=load().catch(e=>{ready=null;throw e}))
    const image=new ImageData(W,H)
    image.data.set(layers[0].src)
    for(let i=1;i<layers.length;i++)blendLayer(image.data,layers[i],0)
    return image
  }
  return {mount,restHead}
})()

