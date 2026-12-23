// Measurements refer to Miho.psd, with the two lash arcs following her head tilt.
window.Miho=window.createPortrait({
 name:'綾瀨美穗',asset:'MihoAssets',url:'public/character/miho.js?v=17',
 collar:390,
 fitGarment(rest,key){return window.MihoDresses.fitGarment(rest,key)},
 fits:{
  knit:[532,.01,726,210,285,93,775,100,527,117,878,116],
  suit:[538,.02,730,208,286,105,776,88,518,119,883,96],
  yukata:[538,.04,682,190,281,96,778,110,486,120,812,115]
 },
 marker:'Bun',center:519,origin:[352,176],
 lid:`
   float u=clamp(left>0.?(x-180.)/302.:(x-722.)/323.,0.,1.);
   float v=1.-u;
   float top=left>0.?420.*v*v+2.*245.*v*u+354.*u*u:
                    300.*v*v+2.*145.*v*u+239.*u*u;
   float shut=left>0.?438.*v*v+2.*425.*v*u+382.*u*u:
                     345.*v*v+2.*301.*v*u+292.*u*u;
   float edge=mix(top,shut,closure);
   float feather=left>0.?smoothstep(142.,178.,x)*(1.-smoothstep(482.,514.,x)):
                        smoothstep(678.,717.,x)*(1.-smoothstep(1064.,1090.,x));
   feather*=smoothstep(top-76.,top-29.,y)*(1.-smoothstep(shut+69.,shut+104.,y));`,
 lower:`
   float outer=left>0.?1.-smoothstep(179.,249.,x):smoothstep(976.,1057.,x);
   float rise=smoothstep(.30,.88,closure);
   float lower=left>0.?max(shut,469.-.0023*(x-338.)*(x-338.)):
                         max(shut,356.-.0026*(x-854.)*(x-854.));`,
 lips:`
   float u=clamp((f.x-604.)/204.,0.,1.);
   float line=717.+52.*u-94.*u*u;
   float m=smoothstep(553.,593.,f.x)*(1.-smoothstep(824.,864.,f.x));
   m*=1.-smoothstep(68.,100.,abs(f.y-line));`,
 cuts:`
    float a=coverage(vec2(382.,233.),vec2(482.,307.));
    float b=coverage(vec2(518.,207.),vec2(625.,282.));
    float m=coverage(vec2(489.,331.),vec2(571.,388.));
    if(part==4.){
     if((f.x>110.&&f.x<540.&&f.y>211.&&f.y<540.)||
        (f.x>648.&&f.x<1090.&&f.y>110.&&f.y<434.)||
        (f.x>530.&&f.x<900.&&f.y>598.&&f.y<865.))`,
 // Restore the opaque side of interior mesh borders before compositing.
 // Leave flyaways, the transparent silhouette and facial layers untouched.
 join:`
   float x=base.x,y=base.y;
   bool seam=(abs(y-466.)<10.&&x>378.&&x<655.)
     ||(x>449.&&x<647.&&y>828.&&y<1050.)
     ||(y>535.&&(abs(x-295.)<5.||abs(x-786.)<5.))
     ||(y<192.&&y>60.&&x>383.&&x<609.)
     ||(abs(x-375.)<6.&&y>109.&&y<432.)
     ||(abs(x-653.)<6.&&y>92.&&y<376.);
   if(seam&&(part==0.||part==4.)&&c.a>.05){
    c*=smoothstep(.05,.51,c.a)/c.a;
   }`,
 movement(x,y,name,side,t,bounce,smooth,points,k,key,trail){
  let dx=0,dy=0
  if(name.startsWith('Earring')){
   const length=Math.max(0,y-(side<0?355:320))
   const angle=.068*Math.sin(2.75*t+side*.42)+.028*Math.sin(t*1.17)+.016*bounce+.21*trail.pendant
   dx+=length*Math.sin(angle);dy+=length*(Math.cos(angle)-1)+length*.058*(trail.pendantY||0)
  }else if(name==='Bun'){
   const g=smooth((x-660)/85)*smooth((256-y)/74),w=g*(.45+.55*g)
   dx+=w*(3.2*Math.sin(t*1.92)+.32*bounce+6.2*trail.mid)
   dy+=w*(2.4*Math.cos(t*1.65)+3.4*(trail.midY||0))
  }else if(name==='Bangs'){
   const w=smooth((x-396)/75)*smooth((595-x)/75)*smooth((177-y)/70)*smooth(y/80)
   dx+=w*(1.8*Math.sin(t*1.86-.009*y)+3.4*(trail.frontL??trail.mid))
  }else if(name==='Garment'){
   if(key==='yukata'){
    // Heavy kimono sleeve hem lags behind shoulders; obi tassel swings with silk-cord weight.
    const sleeve=smooth((y-637)/490)*smooth((Math.abs(x-514)-192)/141)
    const tassel=smooth((y-939)/73)*smooth((1050-y)/28)*smooth((63-Math.abs(x-561))/34)
    dx+=sleeve*(4.6*Math.sin(t*1.55-y*.004)+bounce*.28+9.5*(trail.cloth||trail.tip))
    dx+=tassel*(2.2*Math.sin(t*2.45)+bounce*.15+5.8*trail.pendant+2.4*(trail.cloth||0))
   }else if(key==='knit'){
    // Delicate metallic necklace chain on soft knit sweater.
    const chain=smooth((y-495)/90)*smooth((660-y)/52)*smooth((76-Math.abs(x-532))/53)
    dx+=chain*(1.5*Math.sin(t*1.95)+bounce*.15+5.2*trail.pendant)
   }
  }
  // Release the wisps on each side. Ease to zero over the shoulder seam.
  if(y<510){
   const left=x<520
   const edge=smooth((left?398-x:x-654)/96)*smooth((y-121)/187)*smooth((479-y)/55)
   const wave=t*1.9-y*.009+(left?0:.93)
   dx+=edge*(10*Math.sin(wave)+3*Math.sin(t*2.8-y*.015)+.55*bounce)
   dy+=edge*3.4*Math.cos(wave)
   const tip=smooth((y-356)/89)*smooth((508-y)/54)*smooth((54-Math.abs(x-(left?410:639)))/48)
   dx+=tip*3.6*Math.sin(wave)
  }
  points[k]+=dx;points[k+1]+=dy
 }
})
