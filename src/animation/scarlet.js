// Scarlet's original artboard measurements and costume motion (v27: idle cursor gaze).
// Preserve the sword outfit's 887 x 1774 logical coordinates at 2048 x 4096.
const letiaFull=['coast','hanabi','shrine','linen','gala']
for(const key of letiaFull)window.costumeArt[key]='public/character/'+key+'.webp?v='+(key==='linen'||key==='gala'?'65.1':'63.0')
const usesSwordRig=key=>key==='guard'||letiaFull.includes(key)
window.LetiaScarlet=window.createPortrait({
  name:'雷緹雅',asset:'ScarletAssets',url:'public/character/letia.js?v=24',
  collar:481,
  v6:true,
  garmentIds:{guard:-2,coast:-3,hanabi:-3,shrine:-3,linen:-3,gala:-3},
  pin:'hanabi',
  garmentSample:'costume(base)',
  async prepareGarment(key,img,decode){
    if(!usesSwordRig(key))return img
    if(!window.guardHair)await requestWardrobe('public/character/guard.js?v=33.1')
    // The left square holds the visible upper half at native resolution.
    // The right strip keeps the old hair coordinates, locks and moving pin.
    const hd=letiaFull.includes(key)
    if(hd&&(img.naturalWidth!==2048||img.naturalHeight!==4096))throw Error('雷緹雅服裝尺寸不符')
    const hair=await decode(window.guardHair)
    const sheet=document.createElement('canvas')
    sheet.width=hd?3072:1911;sheet.height=hd?2048:1280
    const ctx=sheet.getContext('2d')
    if(hd)ctx.drawImage(img,0,0,2048,2048,0,0,2048,2048)
    else ctx.drawImage(img,0,0)
    ctx.drawImage(hair,hd?2048:887,0)
    if(!hd)ctx.clearRect(0,870,887,410)
    ctx.save()
    ctx.translate(hd?2048-390:-390,hd?810:400)
    const locks=new Path2D([
      'M455 480 C455 524 424 550 425 580 C425 629 497 640 496 704',
      'C496 744 417 748 429 817 C434 846 459 866 482 854',
      'C453 864 430 813 478 765 C492 752 513 745 518 714',
      'Q519 746 495 757 C539 744 539 685 484 640',
      'C449 599 445 569 463 532 Q475 506 471 480 Z',
      'M651 480 C655 551 728 580 725 614',
      'C726 645 697 661 711 696 Q717 711 740 719',
      'C702 701 708 680 727 650 C706 694 726 709 762 719',
      'C741 709 724 693 730 671 C736 649 764 623 734 590',
      'C697 551 682 531 672 480 Z'
    ].join(' '))
    ctx.clip(locks)
    ctx.drawImage(hair,0,0)
    ctx.restore()
    if(key==='hanabi'){
      // Isolate the original gold and red flower with its hanging chains.
      // Store it beside the front locks, leaving the source PNG untouched.
      ctx.save()
      ctx.translate(2598,1310)
      ctx.scale(2048/2661,2048/2661)
      ctx.clip(new Path2D([
        'M53 164 L122 75 L205 94 L206 126 Q224 126 229 138 L240 123 L235 105 L248 84 L261 92 L270 74 L284 85',
        'L302 48 L332 50 L337 71 L304 98 L295 113 L240 152 L266 153 L255 174 L260 184',
        'Q278 171 298 186 L302 171 L354 160 L378 175 L360 198 L304 196 L315 219 Q301 262 277 266',
        'L279 282 L270 290 L249 313 Q245 325 232 324 Q306 369 350 451 L329 478 L344 523',
        'Q306 537 258 601 L241 526 L235 528 Q247 578 229 578 Q215 576 222 530 L207 521',
        'Q200 534 193 531 Q203 579 186 580 Q174 578 182 531 L164 527 L164 471 L160 420 L166 348',
        'L187 309 Q169 310 160 298 Q125 302 114 272 Q89 263 95 239 L99 203 Z'
      ].join(' ')))
      ctx.drawImage(img,-1470,-150,2661,5322)
      ctx.restore()
    }
    return sheet
  },
  acting:`
  uniform vec2 wind;
  // Anchor the original 887 x 1774 outfit to the jaw of the shared face rig.
  vec4 costume(vec2 p){
    if(part> -1.5)return textile(p/vec2(1024.,1280.),vec2(1024.,1280.));
    vec2 q=(p-vec2(565.,499.))/vec2(1.53,1.55)+vec2(443.,285.);
    bool hd=part< -2.5;
    vec2 size=hd?vec2(3072.,2048.):vec2(1911.,1280.);
    // Match the width of the neck without changing the zipper or bow.
    q.x-=(p.x-565.)*.077*(1.-smoothstep(65.,98.,abs(p.x-565.)))*(1.-smoothstep(492.,532.,p.y));
    q.x+=1.9*(1.-smoothstep(511.,530.,p.x))*(1.-smoothstep(488.,525.,p.y));
    vec4 body=textile(q*(hd?2048./887.:1.)/size,size);
    if(p.y>1160.)return body;
    vec4 hair=texture2D(garment,(p+vec2(hd?2048.:887.,0.))/size);
    float side=abs(p.x-563.);
    // Keep a single jawline: the transition follows the shadow below the chin.
    float underJaw=502.-20.*smoothstep(0.,74.,abs(p.x-572.));
    float blend=mix(underJaw,502.,smoothstep(74.,98.,side))+smoothstep(152.,250.,side)*26.;
    float neckline=smoothstep(blend,blend+11.+smoothstep(100.,151.,side)*18.,p.y);
    float flow=smoothstep(154.,273.,side)*(1.-smoothstep(536.,578.,p.y));
    // Retain the silhouette of the loose curls until they turn in behind the sleeves.
    float left=1.-smoothstep(145.,205.+50.*(1.-smoothstep(543.,630.,p.y)),p.x);
    float right=smoothstep(858.+46.*smoothstep(545.,645.,p.y),961.,p.x);
    float curls=max(left,right)*(1.-smoothstep(888.,1050.,p.y));
    float top=1.-neckline*(1.-flow);
    vec4 layers=hair+body*(1.-hair.a);
    vec4 outer=mix(body,layers,curls);
    vec4 result=mix(outer,hair,top);
    if(p.y>484.&&p.y<872.&&p.x>395.&&p.x<790.){
      // Root-pinned quadratic graduation with independent L/R front-curl inertia.
      float hGrad=smoothstep(486.,795.,p.y);
      float swing=(p.x<565.?wind.x*1.75:wind.y*1.25)*hGrad*(.35+.65*hGrad);
      vec2 strand=(p+vec2(-390.-swing,400.)+(hd?vec2(2048.,410.):vec2(0.)))/size;
      vec4 lock=texture2D(garment,strand);
      float shadow=texture2D(garment,strand-vec2(2.,3.)/size).a;
      result.rgb*=1.-shadow*smoothstep(540.,610.,p.y)*vec3(.12,.19,.18);
      result=lock+result*(1.-lock.a);
    }
    return result;
  }
  uniform sampler2D facial;
  uniform vec2 eyes;
  uniform vec2 gaze;
  uniform vec2 eyeMood;
  vec4 tile(float n,vec2 pt){
    vec2 offset=vec2(mod(n,4.),floor(n*.25))*256.;
    return texture2D(facial,(offset+clamp(pt-vec2(320.,65.),.5,255.5))/1024.);
  }
  vec4 atop(vec4 front,vec4 back){return front+back*(1.-front.a);}
  float inside(float x,float a,float b,float d){return smoothstep(a-d,a,x)*(1.-smoothstep(b,b+d,x));}
  vec4 eyelids(vec4 painted,vec4 skin,vec2 p,float x,bool left,float close,float voice){
    if(x<368.||x>429.||p.y<176.||p.y>209.)return painted;
    float parallax=left?0.:1.42;
    float y=p.y+parallax;
    float u=x-391.;
    float arch=187.53+.0117*u*u+.5*(1.-smoothstep(375.,384.,x));
    float low=202.-.0102*(x-401.)*(x-401.)-2.5*(1.-smoothstep(382.,391.,x));
    // Trace each lid in its own eye coordinates. Drop the outer lashes
    // as they close; lift the cheeks only during a smile.
    float cheek=eyeMood.y*inside(x,392.,405.,12.);
    float radius=(x-398.)/19.;
    float lid=197.75-2.18*radius*radius+.13*radius-1.78*cheek;
    float upper=mix(arch,lid,close);
    float lower=mix(low,lid,close*(.54+.46*close));
    float z=y-upper;
    // Keep closed lash fullness closer to the painted open lash so there is no washed-out thinning.
    float width=mix(2.45,1.46,close)*inside(x,385.,398.,18.5)*(1.-.34*smoothstep(391.,414.,x));
    float region=inside(x,376.,419.,6.)*inside(y,arch-5.6,max(low+2.4,lid+1.),4.8);
    float blink=smoothstep(0.,.14,close);
    vec2 center=left?vec2(403.,193.):vec2(479.,192.);
    vec2 delta=clamp(voice*(look.xy*.72-(p-center)*look.z*.42)+gaze,vec2(-3.15,-1.65),vec2(3.15,1.75));
    float irisZone=inside(x,393.,411.,4.)*inside(y,arch+3.,low-2.,2.2);
    vec4 iris=mix(painted,tile(15.,p-delta),irisZone);
    // Live eye catchlight shimmer: floats slightly with iris gaze and brightens on smile/focus.
    float eyeOpen=1.-smoothstep(.16,.58,close);
    if(eyeOpen>0.&&irisZone>0.){
      vec2 cPos=center+delta*.85;
      float pulse=.16+.11*sin(pulseTime*2.35+(left?0.:.7))+.16*eyeMood.y+.12*eyeMood.x+.08*warmth;
      vec2 d1=(p-(cPos+vec2(-3.1,-3.5)))/vec2(2.1,1.9);
      vec2 d2=(p-(cPos+vec2(3.2,3.0)))/vec2(1.35,1.25);
      float spec=(exp(-dot(d1,d1)*1.4)+.62*exp(-dot(d2,d2)*1.8))*pulse*eyeOpen*irisZone;
      iris.rgb=min(vec3(iris.a),iris.rgb+vec3(1.,.97,.94)*spec*iris.a);
    }
    if(close<.0001)return iris;
    vec4 base=skin;
    float boundary=left?381.3:380.5;
    vec4 side=tile(15.,vec2(p.x+(left?-1.:1.)*.95,181.+.28*(y-187.)-parallax));
    vec4 strand=tile(15.,vec2(p.x,arch-8.2-parallax));
    base=mix(base,side,1.-smoothstep(boundary-3.,boundary+1.,x));
    float strandX=left?393.6:391.1;
    float wisp=1.-smoothstep(arch-5.4,arch+.6,y);
    float keep=wisp*(1.-smoothstep(.32*wisp,2.85*wisp+.45,abs(x-strandX-.11*(y-182.))));
    base=mix(base,strand,keep*.92);
    float fold=mix(arch-5.3,lid-5.45-.88*(1.-radius*radius),close*.92);
    float crease=(1.-smoothstep(.04,1.18,abs(y-fold)))*inside(x,389.,407.,9.5);
    // Confine eyelid shading strictly above the lash line so the under-eye cheek stays clean and luminous.
    float shade=(1.-smoothstep(.05,5.8,abs(z+2.2)))*(1.-smoothstep(-.4,.9,z))*inside(x,384.,413.,8.5);
    // Gentle 3D curved upper-eyelid volume: subtle brow-ridge highlight + delicate crease.
    float domeU=clamp((z+3.8)/7.0,-1.,1.);
    float domeHighlight=exp(-2.3*(domeU+.40)*(domeU+.40))*inside(x,386.,410.,8.5)*smoothstep(.12,.68,close);
    float domeWrap=smoothstep(-5.0,-.8,z)*(1.-smoothstep(-.6,.6,z))*inside(x,384.,413.,7.)*smoothstep(.12,.78,close);
    base.rgb=min(vec3(base.a),base.rgb*(1.+vec3(.055,.038,.028)*domeHighlight));
    base.rgb*=1.-(.235*crease+.145*shade*(.72+.28*close)+.065*domeWrap)*vec3(.48,1.,.90);
    // Cover a sub-lash-width aperture smoothly before contact, including the coloured edge of the iris.
    float aperture=smoothstep(1.05,3.45,lower-upper);
    float slit=aperture*smoothstep(-.55,.55,z)*(1.-smoothstep(-.45,.55,y-lower));
    // Lash-cast shadow sweeping across the visible upper sclera & iris during half-blink.
    float castBand=smoothstep(-.2,1.0,z)*(1.-smoothstep(1.3,6.2,z))*inside(x,381.,417.,5.);
    float castSh=castBand*(.16+.26*smoothstep(.06,.72,close))*aperture;
    iris.rgb*=1.-castSh*vec3(.42,.85,.78);
    // Preserve outer eye corner while open; track and retain painted lower eyeliner/lower lashes until full close.
    vec4 surface=mix(base,iris,slit*inside(x,380.5,416.,3.2));
    float lowShift=(low-lower)*(1.-smoothstep(1.2,6.2,abs(y-lower)));
    vec4 lowerArt=tile(15.,vec2(p.x,y+lowShift-parallax));
    float keepLower=(1.-smoothstep(.58,.92,close))*smoothstep(upper+.55,upper+2.1,y)*smoothstep(lower-1.05,lower+.35,y)*inside(x,376.,417.,4.5);
    surface=mix(surface,lowerArt,keepLower);
    // Keep only a tight, delicate contact shadow right along the closed lash edge (zero wide cheek band).
    float lashContact=smoothstep(-.1,1.0,z)*(1.-smoothstep(1.1,3.0,z))*inside(x,382.,415.,6.)*smoothstep(.35,.95,close);
    surface.rgb*=1.-.055*lashContact*vec3(.46,1.,.88);
    float rim=(1.-smoothstep(0.,1.28,abs(y-lower)))*inside(x,388.,411.,6.);
    surface.rgb*=1.-.18*rim*aperture*smoothstep(.32,.88,close)*vec3(.5,1.,.85);
    // Crisp, velvety anti-aliased anime lash stroke (cleaner edge than wide blurry smoothstep).
    float stroke=smoothstep(-.62,.58,width-abs(z));
    // The tips rotate with the closing lashes, without crossing the lash line.
    float pitch=mix(-.38,.40,smoothstep(.12,.94,close));
    float wing=(1.-smoothstep(.02,.82,abs(z-pitch*(386.-x))))*inside(x,381.,386.,3.7);
    float lash=(1.-smoothstep(.01,.70,abs(z-pitch*1.44*(390.-x))))*inside(x,387.,390.,2.4);
    float tip=(1.-smoothstep(.01,.62,abs(z-pitch*1.78*(394.-x))))*inside(x,392.,394.,1.8);
    stroke=max(stroke,max(.96*wing,max(.82*lash,.60*tip)));
    vec3 pigment=tile(15.,vec2(p.x,arch-parallax+clamp(z,-1.,1.))).rgb;
    vec3 ink=mix(clamp(pigment,vec3(.075,.016,.026),vec3(.21,.060,.066)),vec3(.19,.052,.062),.68*close);
    float start=375.8-2.0*(1.-close);
    float taper=inside(x,start+5.8,409.5,7.8);
    surface.rgb*=1.-.15*exp(-.82*z*z)*taper*vec3(.42,1.,.88);
    surface.rgb=mix(surface.rgb,ink,stroke*taper);
    float track=y-(upper-arch)*(1.-smoothstep(2.6,7.,abs(z)));
    float detail=1.-smoothstep(.08,.56,close);
    vec4 traced=tile(15.,vec2(p.x,track-parallax));
    float top=(1.-smoothstep(1.3,3.05,z))*smoothstep(-6.,-3.,z);
    surface=mix(surface,traced,detail*top);
    float fringe=1.-smoothstep(arch-8.7,arch-4.8,y);
    surface=mix(surface,painted,fringe);
    return mix(iris,surface,region*blink);
  }
  vec4 faceV6(vec4 original,vec2 local){
    if((local.x>14.&&local.x<307.5&&local.y>15.&&local.y<137.)||
       (local.x>115.5&&local.x<228.25&&local.y>157.5&&local.y<213.25))
      original=texture2D(neutral,local/vec2(320.,224.));
    float h=local.y-92.+.031*(local.x-162.);
    vec2 p=vec2(441.+(local.x-162.-.093*h)/1.62,193.+h/1.52);
    bool left=p.x<441.;
    float x=left?p.x:882.-p.x;
    float mask=smoothstep(78.,113.,p.y)*(1.-smoothstep(257.,273.,p.y))*
      smoothstep(359.,373.,x-max(0.,p.y-206.)*.85+19.*(1.-smoothstep(122.,168.,p.y)));
    if(mask<=0.)return original;
    float voice=delivery.x;
    // Inner-face 2.5D parallax: shift facial features slightly inside the fixed jawline contour.
    float innerFace=inside(x,386.,440.,20.)*inside(p.y,154.,258.,22.);
    vec2 p25=p-clamp(gaze*vec2(.72,.44),vec2(-2.2,-1.1),vec2(2.2,1.1))*innerFace;
    vec4 skin=tile(0.,p25);
    float f=smoothstep(388.,407.,p.x)*(1.-smoothstep(474.,495.,p.x))*smoothstep(132.,193.,p.y);
    float fWind=p.x<441.?wind.x:wind.y;
    vec2 lock=p25-vec2(fWind*f,0.);
    vec2 samplePoint=mix(p25,lock,smoothstep(418.,433.,x)*(1.-smoothstep(210.,218.,p.y)));
    vec4 rest=tile(15.,samplePoint);
    // Gentle micro-sharpening on opaque facial linework for extra crispness.
    vec4 rAvg=.25*(tile(15.,samplePoint+vec2(.75,0.))+tile(15.,samplePoint-vec2(.75,0.))+tile(15.,samplePoint+vec2(0.,.75))+tile(15.,samplePoint-vec2(0.,.75)));
    rest.rgb=clamp(rest.rgb+clamp((rest.rgb-rAvg.rgb)*.42,vec3(-.032),vec3(.032))*smoothstep(.95,1.,min(rest.a,rAvg.a)),vec3(0.),vec3(rest.a));
    vec4 color=rest;
    if(p.y<222.&&p.y>147.){
      float close=clamp(left?eyes.x:eyes.y,0.,1.);
      float tilt=clamp((x-397.)/23.,-1.,1.);
      float moodLift=eyeMood.x*1.35-eyeMood.y*.55+acting.z+(left?.75:-.75)*acting.w;
      float offset=voice*(acting.z+tilt*(3.4*acting.x-4.3*acting.y)+(left?.77:-.77)*acting.w)+(1.-voice)*moodLift;
      float zone=inside(p.y,166.,174.,9.)*inside(x,390.,412.,14.);
      // Raise the upper rim without scaling the iris or changing the fringe.
      float lift=eyeMood.x*(1.-close)*inside(p.y,185.,188.,6.)*inside(x,388.,410.,10.);
      vec2 browPoint=samplePoint+vec2(0.,2.35*lift-clamp(offset,-4.2,3.5)*zone);
      color=eyelids(tile(15.,browPoint),skin,p25,x,left,close,voice);
    }else if(p.y>229.){
      float a=clamp(speech,0.,1.);
      float idleSmile=clamp(eyeMood.y*.92+warmth*.48,0.,1.);
      float vRound=clamp(delivery.w,-.95,1.);
      // Distinct A/I/U/E/O horizontal width & vertical aperture while keeping lip art & face proportions intact.
      float widen=clamp(1.-.33*voice*vRound+.07*voice*sin(a*3.14159)+.065*(1.-voice)*idleSmile,.64,1.34);
      float gap=max(.092,pow(a,.62)*mix(.58,delivery.y/24.5,voice));
      float dx=(p25.x-443.)/widen;
      float corner=min(1.,dx*dx/289.);
      float smileLift=voice*.55*delivery.z+(1.-voice)*idleSmile*1.75;
      float dy=p25.y-251.7+corner*(1.25+smileLift);
      vec2 mouth=vec2(443.+dx,255.+dy/gap);
      vec4 opened=tile(14.,mouth);
      vec4 shut=tile(13.,p25+vec2(0.,corner*smileLift));
      vec4 lips=mix(shut,opened,smoothstep(.018,.15,a));
      color=mix(rest,atop(lips,skin),inside(p25.x,421.,465.,5.)*inside(p25.y,242.,266.,6.)*smoothstep(0.,.10,max(max(a,voice),idleSmile*.68)));
    }
    return mix(original,color,mask*color.a);
  }
  `,
  // Calibrated against the sword outfit in neutral artboard coordinates.
  // Each row: source Y, torso axis, width ratio, X and Y offsets.
  // No profile means the native shape. Leave the head and collar seam fixed.
  shape:{
    linen:[
      [493,563,1,0,0],
      [598,562,0.905,5,-6],
      [696,573,0.88,-4,-14],
      [814,599,0.845,-16,-24],
      [936,580,0.85,-10,-32],
      [1038,554,0.875,4,-26],
      [1132,554,0.915,6,-14],
      [1276,554,0.94,4,2]
    ],
    gala:[
      [493,563,1,0,0],
      [583,547,0.885,11,2],
      [700,576,0.875,-2,-4],
      [811,599,0.84,-16,-22],
      [929,584,0.895,-12,-32],
      [1034,567,0.975,-2,-20],
      [1127,551,0.995,7,-12],
      [1276,539,0.99,9,2]
    ],
    coast:[
      [497,565,1,0,0],
      [598,565,0.985,0,2],
      [696,565,0.975,0,-10],
      [792,565,0.955,0,-22],
      [901,565,0.99,0,-32],
      [990,565,1.045,0,-22],
      [1103,565,1.035,0,-26],
      [1276,565,1.01,0,2]
    ],
    hanabi:[
      [497,565,1,0,0],
      [615,565,0.985,0,0],
      [700,565,0.995,0,2],
      [790,565,1.02,0,4],
      [881,565,1.005,0,14],
      [994,565,0.965,0,18],
      [1092,565,0.955,0,12],
      [1273,565,0.98,0,2]
    ],
    shrine:[
      [497,565,1,0,0],
      [613,565,0.985,0,-2],
      [713,565,0.995,0,-2],
      [807,565,1.005,0,-2],
      [916,565,0.99,0,-6],
      [999,565,0.96,0,-6],
      [1103,565,0.965,0,-4],
      [1276,565,0.985,0,2]
    ]
  },
  fitGarment(rest,key){
    const rows=this.shape[key]
    if(!rows)return null
    const delta=new Float32Array(rest.length)
    for(let k=0;k<rest.length;k+=2){
      const x=rest[k],y=rest[k+1]
      if(y<=rows[0][0])continue
      let r=1
      while(r<rows.length-1&&rows[r][0]<y)r++
      const a=rows[r-1],b=rows[r],span=b[0]-a[0]
      const u=Math.min(1,(y-a[0])/span),v=1-u
      // Monotone Hermite tangents avoid pinched seams at the control rows.
      function interpolate(j){
        function slope(i){
          if(!i||i===rows.length-1)return 0
          const l=rows[i-1],m=rows[i],h=rows[i+1]
          const s=(m[j]-l[j])/(m[0]-l[0]),t=(h[j]-m[j])/(h[0]-m[0])
          return s*t>0?2*s*t/(s+t):0
        }
        return a[j]*v*v*(1+2*u)+b[j]*u*u*(1+2*v)+span*u*v*(v*slope(r-1)-u*slope(r))
      }
      const d=x-interpolate(1)
      // Keep the side curls and outer sleeve edges out of the waist adjustment.
      const edge=Math.max(0,Math.min(1,(453-Math.abs(x-554))/184))
      const blend=edge*edge*(3-2*edge)
      delta[k]=(d*(interpolate(2)-1)+interpolate(3))*blend
      delta[k+1]=interpolate(4)*blend
    }
    return delta
  },
  fits:{
    coast:[565,0,784,166,371,78,763,78,645,90,932,86],
    hanabi:[565,0,763,173,355,100,783,100,632,110,870,98],
    shrine:[565,0,767,158,365,108,770,118,653,95,859,94],
    guard:[565,0,764,165,353,94,777,94,635,102,916,88],
    linen:[618,.02,834,199,342,124,858,91,665,101,1038,132],
    gala:[625,.04,819,198,367,100,860,104,630,104,992,119]
  },
  marker:'Ponytail',center:545,origin:[400,256],
  customEye:true,
  movement(x,y,name,side,t,bounce,smooth,points,k,key,trail){
    let dx=0,dy=0
    if(name.startsWith('Earring')){
      // True rigid-pendulum arc pinned strictly at each earlobe stud with metallic decay.
      const length=Math.max(0,y-(side<0?432:423))
      const angle=.024*Math.sin(2.75*t+side*.42)+.012*Math.sin(t*1.12+side*.2)+.006*bounce+.225*trail.pendant
      dx+=length*Math.sin(angle);dy+=length*(Math.cos(angle)-1)+length*.072*(trail.pendantY||0)
    }else if(name==='Hair_Fly'){
      // Root-pinned outer wispy lock: chained tip inertia trails behind mid hair.
      const g=smooth((207-x)/114)*smooth((454-y)/110),w=g*(.45+.55*g)
      dx+=w*(6.8*Math.sin(t*1.95-y*.014)+.35*Math.sin(t*3.1)-.58*bounce+13.8*trail.tip)
      dy+=w*(4.2*Math.cos(t*1.82-y*.009)+8.8*(trail.tipY||0))
    }else if(name==='Hair_Top'){
      // Crown ahoge: base anchored at scalp, tip graduates smoothly.
      const g=smooth((543-x)/204)*smooth((94-y)/45),w=g*(.35+.65*g)
      dx+=w*(7.2*Math.sin(t*1.86)-.42*bounce+4.5*(trail.root||0)+6.2*trail.mid)
      dy+=w*(3.6*Math.cos(t*1.60)+3.8*(trail.midY||0))
    }else if(name==='Ponytail'){
      // Weighty long ponytail: pinned near hair tie, cascading mid -> tip wave.
      const r=smooth((x-720)/114),v=smooth((450-y)/144)*smooth((y-76)/145)
      const w=r*(.35+.65*r)*v
      const wave=trail.mid*(1-.45*r)+trail.tip*(.45*r)
      const waveY=(trail.midY||0)*(1-.45*r)+(trail.tipY||0)*(.45*r)
      dx+=w*(6.2*Math.sin(t*1.62-y*.009)+.36*bounce+19.5*wave)
      dy+=w*(3.6*Math.cos(t*1.44)+11.2*waveY)
    }else if(name==='Ribbon'){
      // Light satin hair bow: distinct silk flutter independent of heavy hair & metal earrings.
      const w=smooth((y-210)/140)*smooth((452-y)/50)*smooth((x-225)/49)*smooth((350-x)/47)
      const rb=trail.ribbon??trail.tip
      const rbY=trail.ribbonY??trail.tipY??0
      dx+=w*(3.2*Math.sin(t*2.32-y*.009)+10.5*rb)
      dy+=w*(2.2*Math.sin(t*2.12+x*.01)+7.2*rbY)
    }
    if(name==='Garment'&&!usesSwordRig(key)){
      const jewelX=key==='gala'?669:600,jewelY=key==='gala'?806:669
      const w=smooth((y-jewelY+73)/65)*smooth((jewelY+62-y)/44)*smooth((74-Math.abs(x-jewelX))/53)
      dx+=w*(1.6*Math.sin(t*1.92)+.14*bounce+4.8*trail.pendant)
    }
    if(!usesSwordRig(key)&&y>498&&y<890&&x>365&&x<801){
      const left=x<590
      const axis=left?465+36*Math.sin((y-633)*.025):699+23*Math.sin((y-552)*.026)
      const h=smooth((y-500)/145),w=h*(.4+.6*h)*smooth(((left?887:742)-y)/85)*smooth((83-Math.abs(x-axis))/65)
      const fLag=left?(trail.frontL??trail.tip):(trail.frontR??trail.tip)
      dx+=w*(3.4*Math.sin(2.25*t-.010*y+(left?0:1.1))+.18*bounce+6.2*fLag)
    }
    // Outer long scarlet curls below collar: root-pinned quadratic wave propagating down to tips.
    const hEdge=smooth((y-512)/210)
    const edge=hEdge*(.38+.62*hEdge)*smooth((Math.abs(x-531)-346)/119)*smooth((1260-y)/236)
    const clothWt=(key==='hanabi'||key==='shrine')?.54:(key==='guard')?.66:(key==='coast')?.95:1
    const tipMix=smooth((y-530)/360)
    const lag=trail.mid*(1-tipMix)+trail.tip*tipMix+(trail.cloth||0)*.24*clothWt
    const lagY=(trail.midY||0)*(1-tipMix)+(trail.tipY||0)*tipMix+(trail.clothY||0)*.22*clothWt
    dx+=edge*(6.6*Math.sin(t*1.58-y*.007+(x<500?0:1.55))+2.0*Math.sin(t*2.62-y*.011)+bounce*.32+19.0*lag)
    dy+=edge*(2.2*Math.cos(t*1.48-y*.007)+8.2*lagY)
    points[k]+=dx;points[k+1]+=dy
  }
})
