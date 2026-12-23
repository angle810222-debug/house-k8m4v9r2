window.MihoDresses=(()=>{
  const sources={yukata:['yukata48',2048,'?v=65.1'],indigo:['indigo48',1774,'?v=62.7'],ivory:['ivory48',2048,''],stroll:['stroll48',2048,''],resort:['resort48',2048,'?v=65.0']}
  const cache=new Map(),thumbs=new Map(),necklines=new WeakMap()
  const W=887,H=1774
  // White blouse reference in the 887 × 1774 drawing. Each row specifies
  // original height, width multiplier about the spine, centre shift and lift.
  // Start below the jaw. Keep the different sleeve cuts and the obi overlap.
  const profiles={
    knit:   [[286,1,0,0],[326,1.033,3,0],[442,1.045,5,0],[573,1.012,5,1],[746,1,3,0]],
    suit:   [[286,1,0,0],[326,.982,2,0],[448,1.025,2,0],[568,1.006,1,0],[746,1,1,0]],
    yukata: [[286,1,0,0],[326,1.015,0,0],[430,1.018,1,-6],[550,1,2,-7],[746,1,0,0]],
    indigo: [[286,1,0,0],[326,.99,-3,0],[448,1.092,-1,-11],[535,1.072,0,-11],[605,1.015,0,-6],[746,.995,0,-2],[840,1,0,0]],
    ivory:  [[286,1,0,0],[326,.965,-2,0],[445,1.11,0,-14],[525,1.095,0,-14],[590,1.04,0,2],[680,1.02,0,0],[760,1,0,0]],
    stroll: [[286,1,0,0],[326,.965,-1,0],[440,1.105,0,-14],[520,1.08,0,-14],[590,1.025,1,4],[680,1.01,0,0],[760,1,0,0]],
    resort: [[286,1,0,0],[326,.985,-1,0],[445,1.06,0,-10],[525,1.05,0,-10],[590,1.02,0,0],[680,1.01,0,0],[760,1,0,0]]
  }
  function fit(rows,y){
    let i=1
    while(i<rows.length-1&&rows[i][0]<y)i++
    const a=rows[i-1],b=rows[i]
    const t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])))
    const u=t*t*(3-2*t)
    return [1,2,3].map(j=>a[j]+(b[j]-a[j])*u)
  }
  const registration={scale:.59,axis:540,top:10}
  function fitGarment(rest,key){
    const rows=profiles[key]
    if(!rows)return null
    const {scale,axis,top}=registration,delta=new Float32Array(rest.length)
    for(let i=0;i<rest.length;i+=2){
      const [width,shift,lift]=fit(rows,top+rest[i+1]*scale)
      delta[i]=(rest[i]-axis)*(width-1)+shift/scale
      delta[i+1]=-lift/scale
    }
    return delta
  }
  // Four-tap cubic reconstruction at continuous source coordinates. Keep
  // alpha premultiplied during filtering so pale sleeves don't pick up halos.
  function cubic(a,b,c,d,t){
    const m=.72*(c-a),n=.72*(d-b)
    const value=b+t*(m+t*(3*(c-b)-2*m-n+t*(2*(b-c)+m+n)))
    return Math.max(Math.min(b,c)-5,Math.min(Math.max(b,c)+5,value))
  }
  function fitStill(full,rows,width,height,offset,reg){
    const output=document.createElement('canvas'),start=rows[0][0]
    const density=reg?2:2.5
    output.width=width*density;output.height=(height-start)*density
    const ctx=output.getContext('2d',{willReadFrequently:!reg}),image=ctx.createImageData(output.width,output.height)
    const scale=reg?reg.scale:887/full.width,top=reg?reg.top:0
    const left=reg?reg.left:-offset,pivot=450-offset
    const first=Math.floor((start-top)/scale)-3
    const last=Math.min(full.height,Math.ceil((height-top)/scale)+3)
    const data=full.getContext('2d').getImageData(0,first,full.width,last-first).data
    for(let k=0;k<data.length;k+=4){
      const a=data[k+3]/255
      if(a===1)continue
      data[k]*=a;data[k+1]*=a;data[k+2]*=a
    }
    const stride=full.width*4,line=new Float32Array(stride),dst=image.data
    for(let y=0;y<output.height;y++){
      const target=start+(y+.5)/density
      let src=target
      for(let i=0;i<6;i++)src=target+fit(rows,src)[2]
      const [stretch,dx]=fit(rows,src)
      const sy=(src-top)/scale-first-.5,row=Math.floor(sy)
      if(row+2>=last-first)break
      for(let k=0;k<stride;k++){
        const j=row*stride+k
        line[k]=cubic(data[j-stride],data[j],data[j+stride],data[j+2*stride],sy-row)
      }
      const step=1/(density*stretch*scale)
      const x0=((.5/density-pivot-dx)/stretch+pivot-left)/scale-.5
      for(let x=0;x<output.width;x++){
        const sx=x0+x*step,ix=Math.floor(sx),t=sx-ix,j=ix*4
        if(ix<1||ix+2>=full.width)continue
        const i=(y*output.width+x)*4
        const alpha=dst[i+3]=Math.round(Math.max(0,Math.min(255,cubic(line[j-1],line[j+3],line[j+7],line[j+11],t))))
        if(!alpha)continue
        for(let c=0;c<3;c++){
          const q=j+c
          dst[i+c]=cubic(line[q-4],line[q],line[q+4],line[q+8],t)*255/alpha
        }
      }
    }
    ctx.putImageData(image,0,0)
    return {surface:output,left:0,top:start,scale:1/density}
  }
  const feather=(a,b,t)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
  function garmentWeight(key,u,y){
    const side=feather(58,102,Math.abs(u-444))
    const jaw=256-.56*Math.abs(u-450)
    const w=feather(Math.max(jaw+1,224+side*20),Math.max(jaw+8,251+side*22),y)
    return key==='indigo'?Math.max(w,feather(498,510,u)*(1-feather(208,234,y))):w
  }
  function blend(dst,cut,i,w){
    const a=dst[i+3]*(1-w),b=cut[i+3]*w
    if(a+b>0)for(let k=i;k<i+3;k++)dst[k]=(dst[k]*a+cut[k]*b)/(a+b)
    dst[i+3]=a+b
  }
  // Keep the original neckline for live animation. Only scale the neutral
  // portrait for the PNG export, leaving the fabric at its source resolution.
  function compositeHead(key,ctx,head,d){
    const offset=180,end=profiles[key][0][0]
    const src=document.createElement('canvas'),patch=document.createElement('canvas')
    src.width=head.width;src.height=end+2
    src.getContext('2d').putImageData(head,0,0)
    const left=Math.floor(offset*d)
    const width=patch.width=Math.ceil((offset+src.width)*d)-left
    const height=patch.height=Math.ceil(end*d)
    const paint=patch.getContext('2d')
    paint.imageSmoothingQuality='high'
    paint.drawImage(src,offset*d-left,0,src.width*d,src.height*d)
    const portrait=paint.getImageData(0,0,width,height)
    const cut=ctx.getImageData(left,0,width,height).data
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const w=garmentWeight(key,(left+x+.5)/d-.5,(y+.5)/d-.5)
      if(w>0)blend(portrait.data,cut,4*(y*width+x),w)
    }
    ctx.putImageData(portrait,left,0)
  }
  async function prepare(key,preview=false){
    const [file,expected,ver='']=sources[key]
    const im=new Image()
    im.src='public/character/'+file+'.webp'+ver
    await im.decode()
    if(im.naturalWidth!==expected||Math.abs(im.naturalHeight-expected*2)>1)throw Error('服裝尺寸不符')
    const full=document.createElement('canvas')
    full.width=preview?W:expected;full.height=full.width*2
    const d=full.width/W
    const ctx=full.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(im,0,0,full.width,im.naturalHeight*full.width/expected)
    if(!preview){
      const neck=document.createElement('canvas')
      neck.width=W;neck.height=profiles[key][0][0]+2
      neck.getContext('2d').drawImage(full,0,0,W,H)
      necklines.set(full,neck)
    }
    const head=await window.MihoOffice.restHead()
    compositeHead(key,ctx,head,d)
    const thumb=document.createElement('canvas')
    thumb.width=174;thumb.height=240
    thumb.getContext('2d').drawImage(full,127*d,0,632*d,872*d,0,0,174,240)
    return {full,thumb:thumb.toDataURL()}
  }
  function thumbnail(key){
    if(!thumbs.has(key)){
      const source=cache.get(key)??prepare(key,true)
      thumbs.set(key,source.then(c=>c.thumb).catch(error=>{thumbs.delete(key);throw error}))
    }
    return thumbs.get(key)
  }
  function get(key){
    if(!cache.has(key)){
      cache.clear()
      const task=prepare(key).catch(error=>{if(cache.get(key)===task)cache.delete(key);throw error})
      cache.set(key,task)
    }
    return cache.get(key)
  }
  // Draw the costume in the same coordinates as the existing layered face.
  // The transition stays in the hair and jaw rather than crossing the eyes.
  function bind(key,full,width,height,offset,reg){
    const body=document.createElement('canvas')
    // The final rotated collar band overlaps the first garment pixels.
    // Supply two extra rows so antialiasing never mixes with an empty row.
    const start=profiles[key][0][0],end=start+2
    body.width=width;body.height=end
    const ctx=body.getContext('2d',{willReadFrequently:true})
    if(reg)ctx.drawImage(full,reg.left,reg.top,1024*reg.scale,1280*reg.scale)
    else ctx.drawImage(necklines.get(full)??full,-offset,0)
    const cut=ctx.getImageData(0,0,width,end).data
    const seams=[]
    for(let y=0;y<end;y++)for(let x=0;x<width;x++){
      const w=garmentWeight(key,x+offset,y)
      if(w>0)seams.push([4*(y*width+x),w])
    }
    let still,details
    // Keep one immutable strip per detail. Anchor the chain at its top and
    // release the lower end without deforming the adjacent collar or fabric.
    function makeDetail([x,y,w,h]){
      const {surface,scale,top}=still
      const c=surface.getContext('2d')
      x=Math.round((x-offset)/scale);y=Math.round((y-top)/scale)
      w=Math.round(w/scale);h=Math.round(h/scale)
      const patch=c.getImageData(x,y,w,h),src=patch.data.slice()
      const weight=new Float32Array(w*h)
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const t=j/h,r=Math.abs(i/w-.5)
        weight[j*w+i]=Math.min(1,t*1.7,(1-t)*5)*feather(.48,.18,r)/scale
      }
      let last=0
      return amount=>{
        if(amount===last||(Math.abs(amount-last)<.043&&amount!==0))return
        last=amount
        for(let k=0;k<w*h;k++){
          const d=weight[k]*amount
          if(!weight[k])continue
          const delta=Math.floor(d),u=d-delta
          for(let a=k*4;a<k*4+3;a++){
            const pos=a-4*delta
            patch.data[a]=src[pos]+(src[pos-4]-src[pos])*u
          }
        }
        c.putImageData(patch,x,y)
      }
    }
    function dress(dst){
      for(const [i,w] of seams)blend(dst,cut,i,w)
    }
    // Only the active outfit retains a high-density still. Animated jackets
    // bypass this allocation and use the live Cubism surface directly.
    dress.seam=start
    dress.still=()=>still??=fitStill(full,profiles[key],width,height,offset,reg)
    const detailsByKey={
      ivory:[[415,300,65,64]],stroll:[[423,295,56,62]],
      resort:[[415,298,65,66]],
      indigo:[[327,593,83,106],[468,592,80,101]]
    }
    if(detailsByKey[key])dress.swing=amount=>{
      details??=detailsByKey[key].map(makeDetail)
      for(const move of details)move(amount)
    }
    return dress
  }
  return {has:key=>Object.prototype.hasOwnProperty.call(sources,key),get,thumbnail,bind,fitGarment,registration}
})()
