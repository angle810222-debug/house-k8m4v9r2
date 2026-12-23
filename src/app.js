'use strict'
const $=s=>document.querySelector(s)
const home=$('main'), content=$('#content'), panel=$('#panel')
const names=['時間與日期','台灣天氣','行事曆','待辦事項','即時新聞','即時新聞','股票行情','加密貨幣','設定','全部功能','衣櫃']
const paths=[
  'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
  'M8 19h11a4 4 0 0 0 0-8 6 6 0 0 0-11 2 3 3 0 0 0 0 6M4 13a5 5 0 1 1 8-6M2 4l1 1M8 1v2M1 9h2',
  'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M8 3v4m8-4v4M3 10h18M8 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
  'M8 5H5Q3 5 3 7v12q0 2 2 2h14q2 0 2-2V7q0-2-2-2h-3M8 3h8v4H8ZM8 14l3 3 5-6',
  'M5 20h14q2 0 2-2V7h-4M5 20q2 0 2-2V4h10v13q0 3 2 3M5 20q-2 0-2-2V9h4M10 8h4m-4 4h4m-4 4h2',
  'M3 6h18v13H3ZM3 10h18m-5 4h2',
  'M3 3v18h18M6 15l5-6 4 3 6-8m-5 0h5v5',
  'M12 2a10 10 0 1 0 .01 0M8 7h6a2.5 2.5 0 0 1 0 5H9h5a2.5 2.5 0 0 1 0 5H8M10 5v14m3-14v2m0 10v2',
  'M10 2h4l.7 2.7 2 .9 2.5-1.2 2.2 3.5-2 2v4l2 2-2.2 3.5-2.5-1.2-2 .9L14 22h-4l-.7-2.9-2-.9-2.5 1.2-2.2-3.5 2-2v-4l-2-2 2.2-3.5 2.5 1.2 2-.9ZM12 8a4 4 0 1 0 .01 0',
  'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
  'M5 5l14 14M5 19 19 5',
  'M12 7a5 5 0 1 0 .01 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z'
]
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[i]+'"/></svg>'
const shirt='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M8 4 2 7l2 5 3-1v10h10V11l3 1 2-5-6-3c-1 4-7 4-8 0Z"/></svg>'
const eyeOff='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m4 4 16 16"/></svg>'
const shortLabels=['時間','天氣','行事曆','待辦','新聞','財經','股市','幣價','設定','更多','衣櫃']
const links=(ids,short=false)=>ids.map(i=>'<button data-id="'+i+'"'+(i===10?' id="wardrobe"':i===8?' id="settings"':'')+'>'+(i===10?shirt:icon(i))+'<span>'+(short?shortLabels[i]:names[i])+'</span></button>').join('')
const dockIds=[10,4,1,9]
$('nav').innerHTML=links(dockIds,true)
if($('#panelDock'))$('#panelDock').innerHTML=dockIds.map(i=>'<button data-id="'+i+'">'+(i===10?shirt:icon(i))+'<span>'+shortLabels[i]+'</span></button>').join('')
if($('#zenToggle'))$('#zenToggle').innerHTML=eyeOff
$('#close').innerHTML=icon(10)

for(let i=0;i<14;i++){
  const p=document.createElement('i'),size=2+Math.random()*4
  p.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;animation-delay:-'+Math.random()*7+'s'
  $('#motes').append(p)
}

const config={dialogue:null}
const rooms={
  office:['都會辦公室','office.webp'],
  sakura:['櫻花小屋','sakura.webp'],
  street:['放學街道','street.webp'],
  guild:['冒險者公會','guild.jpg'],
  town:['城鎮街道','town.jpg'],
  ballroom:['星夜宴會廳','ballroom.webp'],
  festival:['夏祭煙火','festival.jpg'],
  restaurant:['夜景餐廳','restaurant.webp'],
  mall:['購物賣場','mall.webp'],
  coast:['海邊夕陽','coast.webp'],
  beach:['晴空碧海沙灘','beach.webp'],
  shrine:['日式神社','shrine.webp']
}
const mihoRooms=['office','sakura','street'],letiaRooms=['guild','town']
const people=['綾瀨美穗','雷緹雅']
const outfits=new Map([
  [14,{person:0,key:'office',layered:true,defaultRoom:0,label:'白襯衫',line:'辛苦了。我旁邊的位置，幫你留著喔。'}],
  [11,{person:0,key:'knit',defaultRoom:1,label:'暖杏針織衫',line:'這件毛衣好暖。要一起喝杯熱可可嗎？'}],
  [12,{person:0,key:'suit',defaultRoom:0,label:'深藍西裝',line:'會議提早結束了！多出來的時間就留給你。'}],
  [13,{person:0,key:'yukata',layered:true,festival:true,label:'櫻花浴衣',voice:'outfit_13',line:'腰帶上的小花是我挑的。一起去看煙火吧！'}],
  [15,{person:0,key:'indigo',label:'花火浴衣',layered:true,festival:true,voice:'outfit_13'}],
  [16,{person:0,key:'ivory',label:'月白禮服',layered:true,scene:'restaurant',voice:'outfit_16'}],
  [17,{person:0,key:'stroll',label:'漫步長裙',layered:true,scene:'mall',voice:'outfit_17'}],
  [18,{person:0,key:'resort',label:'酒紅泳裝',layered:true,scene:'beach',voice:'outfit_16'}],
  [21,{person:1,key:'guard',defaultRoom:0,label:'劍王戰鬥服',line:'隊長的披掛稍微重了點。走吧，我帶路。'}],
  [22,{person:1,key:'linen',defaultRoom:1,label:'白襯衫短褲',line:'今天沒帶劍。只是想陪你走走。'}],
  [23,{person:1,key:'gala',scene:'ballroom',label:'緋紅晚禮服',line:'第一支舞，你願意陪我嗎？'}],
  [24,{person:1,key:'coast',label:'黑曜海岸',scene:'coast',line:window.letiaOutfitTakes.outfit_24.zh}],
  [25,{person:1,key:'hanabi',label:'緋紅花火',scene:'festival',line:window.letiaOutfitTakes.outfit_25.zh}],
  [26,{person:1,key:'shrine',label:'神樂劍姬',scene:'shrine',line:window.letiaOutfitTakes.outfit_26.zh}]
])
const isMiho=()=>outfits.get(data.outfit).person===0
let actor,cancelPress,currentPerson=-1

const defaultStocks=['AAPL','MSFT','NVDA','TSM','SPY','QQQ']
const defaultCoins=['bitcoin','ethereum','solana']
const coinLabels=new Map([['bitcoin',['BTC','比特幣']],['ethereum',['ETH','以太幣']],['solana',['SOL','索拉納']],['binancecoin',['BNB','幣安幣']],['dogecoin',['DOGE','狗狗幣']],['ripple',['XRP','瑞波幣']],['cardano',['ADA','艾達幣']],['avalanche-2',['AVAX','雪崩幣']]])
const binancePair=new Map([['bitcoin','BTCUSDT'],['ethereum','ETHUSDT'],['solana','SOLUSDT'],['binancecoin','BNBUSDT'],['dogecoin','DOGEUSDT'],['ripple','XRPUSDT'],['cardano','ADAUSDT'],['avalanche-2','AVAXUSDT']])

let data={
  spoken:true,sfx:true,ambience:true,perfHud:false,tasks:[],rubyPhysics:2,city:0,phase:-1,moving:true,blink:true,gaze:true,
  outfit:14,room:0,letiaRoom:0,stocks:defaultStocks.slice(),coins:defaultCoins.slice()
}
try{
  const saved=JSON.parse(localStorage.getItem('yui1'))
  if(saved&&typeof saved==='object'){
    Object.assign(data,saved)
    if(!Array.isArray(data.tasks))data.tasks=[]
    else data.tasks=data.tasks.filter(t=>t&&typeof t.title==='string'&&typeof t.date==='string').map(t=>({title:t.title,date:t.date,done:!!t.done}))
    if(!Number.isInteger(data.phase)||data.phase<-1||data.phase>3)data.phase=-1
    if(!Number.isInteger(data.city)||data.city<0||data.city>=20)data.city=0
    if(!Number.isInteger(data.rubyPhysics)||data.rubyPhysics<0||data.rubyPhysics>2)data.rubyPhysics=2
    if(!Number.isInteger(data.room)||data.room<0||data.room>=mihoRooms.length)data.room=0
    if(!Number.isInteger(data.letiaRoom)||data.letiaRoom<0||data.letiaRoom>=letiaRooms.length)data.letiaRoom=0
    if(!Array.isArray(data.stocks)||!data.stocks.length)data.stocks=defaultStocks.slice()
    else data.stocks=data.stocks.filter(s=>typeof s==='string'&&s.trim()).map(s=>s.trim().toUpperCase())
    if(!data.stocks.length)data.stocks=defaultStocks.slice()
    if(!Array.isArray(data.coins)||!data.coins.length)data.coins=defaultCoins.slice()
    if(typeof data.spoken!=='boolean')data.spoken=true
    if(typeof data.moving!=='boolean')data.moving=true
    if(typeof data.blink!=='boolean')data.blink=true
    if(typeof data.gaze!=='boolean')data.gaze=true
    if(typeof data.sfx!=='boolean')data.sfx=true
    if(typeof data.ambience!=='boolean')data.ambience=true
    if(typeof data.perfHud!=='boolean')data.perfHud=false
  }
}catch{}
const voice=window.createLetiaVoice($('#speech'),$('#line'),()=>actor,()=>data.spoken)
const mihoVoice=window.createMihoVoice($('#speech'),$('#line'),()=>actor,()=>data.spoken)
const sfx=window.createGameSfx?.(()=>data.sfx)||{play(){}}
const ambience=window.createRoomAmbience?.(()=>data.ambience)||{unlock(){},isRunning(){return false},setRoom(){},setDuck(){},sync(){}}
window.__setVoiceDuck=on=>{
  ambience.setDuck(on)
  home.classList.toggle('isSpeaking',!!on)
  if(home.classList.contains('zen'))$('#speech').inert=!on
}
function stopVoices(){voice.stop();mihoVoice.stop()}
const ensureAudioOnGesture=()=>{
  if(data.ambience&&!ambience.isRunning())ambience.unlock()
}
for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,ensureAudioOnGesture,{passive:true})
let toastTimer=0
function showToast(msg,ms=3200){
  const el=$('#toast')
  if(!el)return
  clearTimeout(toastTimer)
  el.textContent=msg
  el.hidden=false
  toastTimer=setTimeout(()=>{el.hidden=true},ms)
}
const legacy=new Map([[6,21],[7,22],[8,23],[9,21],[10,11]])
if(!outfits.has(data.outfit))data.outfit=legacy.get(data.outfit)??14
let previewOutfit=null
const previewId=new Map([['#letia',21],['#miho',14],...[...outfits].map(([id,o])=>['#'+o.key,id])]).get(location.hash)
if(previewId!==undefined){previewOutfit=data.outfit;data.outfit=previewId}
let lastStableOutfit=data.outfit

function save(){
  try{localStorage.setItem('yui1',JSON.stringify({...data,outfit:previewOutfit??data.outfit}))}
  catch{alert('瀏覽器無法儲存，這次的變更僅在本頁有效。')}
}
function motion(){
  home.classList.toggle('still',!data.moving)
  actor?.motion(data.moving&&!document.hidden&&$('#tryView').hidden&&$('#fullView').hidden)
  ambience.sync()
}
document.addEventListener('visibilitychange',motion)

// Keep the previous Miho preference intact while the yukata is worn.
function roomChoices(){
  const scene=outfits.get(data.outfit).scene
  if(scene)return [scene]
  if(!isMiho())return letiaRooms
  return outfits.get(data.outfit).festival?['festival']:mihoRooms
}
function roomPreference(){return isMiho()?'room':'letiaRoom'}
let lastRoomUrl='',fullPreviewRoomKey=null
function applyRoomArt(key){
  const nextUrl='url("'+new URL('public/room/'+rooms[key][1],document.baseURI).href+'")'
  const prevEl=$('#roomPrev')
  if(prevEl&&lastRoomUrl&&lastRoomUrl!==nextUrl&&data.moving){
    document.body.style.setProperty('--room-prev',lastRoomUrl)
    prevEl.classList.add('fading')
    void prevEl.offsetWidth
    requestAnimationFrame(()=>prevEl.classList.remove('fading'))
  }
  lastRoomUrl=nextUrl
  document.body.dataset.room=key
  document.body.style.setProperty('--room-art',nextUrl)
  ambience.setRoom(key)
  if($('#fullRoomName'))$('#fullRoomName').textContent=rooms[key][0]
}
function updateRoom(){
  const keys=roomChoices()
  const index=keys[data[roomPreference()]]?data[roomPreference()]:0
  const key=fullPreviewRoomKey&&rooms[fullPreviewRoomKey]?fullPreviewRoomKey:keys[index]
  applyRoomArt(key)
  const select=$('#background')
  if(select){
    select.innerHTML=options(keys.map(k=>rooms[k][0]),index)
    select.disabled=keys.length===1
    $('#roomLabel').textContent=select.disabled?'服裝專屬背景':'背景'
  }
}

const letiaGreetings=[
  ['早啊，昨晚睡得好嗎？','talk'],
  ['忙完啦？過來陪我一下嘛。','wink'],
  ['回來啦？今天辛苦了。','listen'],
  ['還沒睡啊……要我陪你嗎？','listen'],
  ['你還知道要回來啊……我都快無聊死了。','sway']
]
const visitKey='house.lastVisible'
const returnAfter=5*60*1000,longAway=24*60*60*1000
let lastVisible=0,away=false,missed=false,greetingPeriod=-1,pendingGreeting=null

function localPeriod(now){
  // Use browser local time so greetings always match the on-screen clock and room lighting in any timezone.
  const hour=new Date(now).getHours()
  return hour<5||hour>=23?3:hour<12?0:hour<18?1:2
}
const taiwanPeriod=localPeriod
function rememberVisit(now){
  lastVisible=now
  try{localStorage.setItem(visitKey,String(now))}catch{}
}
function animateGreeting(){
  if(!pendingGreeting||$('#actor').dataset.renderer!=='Live2D')return
  const [text,gesture]=pendingGreeting
  pendingGreeting=null
  if(!isMiho()&&!voice.playing()&&$('#line').textContent===text&&!document.hidden&&data.moving)
    actor.react(gesture,1)
}
function greet(now){
  greetingPeriod=taiwanPeriod(now)
  if(isMiho()){
    mihoVoice.show('greet_'+(missed?4:greetingPeriod))
    missed=false
    return
  }
  pendingGreeting=letiaGreetings[missed?4:greetingPeriod]
  missed=false
  $('#line').textContent=pendingGreeting[0]
  $('#speech').setAttribute('aria-label',data.spoken?'點擊播放台詞':'下一句')
  animateGreeting()
}
function enterHome(){
  if(document.hidden)return
  const now=Date.now()
  let previous=lastVisible
  try{
    const stored=Number(localStorage.getItem(visitKey))
    if(stored>previous&&stored<=now)previous=stored
  }catch{}
  const fresh=!lastVisible
  if(!fresh&&!away)return
  away=false
  rememberVisit(now)
  missed=previous>0&&now-previous>=longAway
  if(!mihoVoice.playing()&&!voice.playing()&&(fresh||now-previous>=returnAfter||greetingPeriod!==taiwanPeriod(now)))greet(now)
}
function leaveHome(){
  if(away)return
  away=true
  if(lastVisible)rememberVisit(Date.now())
}
function rendererStatus(label){
  $('#actor').dataset.renderer=label
  if($('#renderer'))$('#renderer').textContent=label
  if(label==='Live2D')animateGreeting()
}
function updateHeaderBadge(outfit){
  home.dataset.character=outfit.person?'letia':'miho'
  const name=people[outfit.person]
  $('#actor').setAttribute('aria-label','和'+name+'互動')
  $('#speech b').dataset.name=name
  $('#speech b').textContent='✿　'+name+' · '+outfit.label
  $('#greetingChoices').hidden=!isMiho()&&!voice.hasGreetings
  $('#speech').setAttribute('aria-label',!data.spoken?'下一句':'點擊播放台詞')
}
function scene(){
  pendingGreeting=null
  stopVoices()
  cancelPress?.()
  actor?.destroy()
  const outfit=outfits.get(data.outfit)
  currentPerson=outfit.person
  rendererStatus('2D 立繪')
  const model=isMiho()?window.MihoOffice:window.LetiaScarlet
  actor=model.mount($('canvas'),rendererStatus,outfit.key,data)
  actor.blink(data.blink)
  actor.physics?.(data.rubyPhysics)
  actor.setGazeEnabled?.(data.gaze)
  updateHeaderBadge(outfit)
  updateRoom()
  motion()
  scheduleWarmup()
}
function scheduleWarmup(){
  const run=()=>{
    if(document.hidden)return
    if(isMiho())mihoVoice.preload?.('greet_'+taiwanPeriod(Date.now()))
    else voice.preload?.()
  }
  if(window.requestIdleCallback)requestIdleCallback(run,{timeout:1800})
  else setTimeout(run,900)
}
scene()

// Smooth mouse/touch cursor gaze tracking + proximity hover zone across the room stage
let gazeResetTimer=null,lastHoverZone=null
function detectHoverZone(e){
  const canvas=$('#actor canvas')
  if(!canvas)return null
  const cr=canvas.getBoundingClientRect()
  if(!cr.width||!cr.height)return null
  const x=(e.clientX-cr.left)/cr.width,y=(e.clientY-cr.top)/cr.height
  if(x<0||x>1||y<0||y>1)return null
  const mx=isMiho(),cx=mx?.49:.518,near=Math.abs(x-cx)
  if(near<.23&&y>.02&&y<(mx?.2:.26))return 'hair'
  if(near<.15&&y>=(mx?.2:.26)&&y<(mx?.36:.42))return 'face'
  if(near<.28&&y>=(mx?.36:.42)&&y<.86)return 'body'
  return null
}
function setHoverZone(zone){
  if(zone===lastHoverZone)return
  lastHoverZone=zone
  actor?.hover?.(zone)
}
function handlePointerGaze(e){
  if(!data.gaze||!actor?.gaze||page>=0||!$('#tryView').hidden)return
  const r=home.getBoundingClientRect()
  if(!r.width||!r.height)return
  const nx=((e.clientX-r.left)/r.width-0.5)*2
  const ny=((e.clientY-r.top)/r.height-0.36)*2
  actor.gaze(nx,ny)
  setHoverZone(e.pointerType==='touch'?null:detectHoverZone(e))
  clearTimeout(gazeResetTimer)
  if(e.pointerType==='touch')gazeResetTimer=setTimeout(()=>actor?.gaze(0,0),1800)
}
home.addEventListener('pointermove',handlePointerGaze)
home.addEventListener('pointerleave',()=>{actor?.gaze?.(0,0);setHoverZone(null)})

const pad=n=>String(n).padStart(2,'0')
const dayKey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
const phases=['早晨','下午','黃昏','夜晚']
let page=-1,today,selected,phase,seq=0,source

function tick(){
  const d=new Date(),hour=d.getHours(),time=pad(hour)+':'+pad(d.getMinutes())
  const date=(d.getMonth()+1)+'月'+d.getDate()+'日　星期'+'日一二三四五六'[d.getDay()]
  if($('#time').textContent!==time)$('#time').textContent=time
  if($('#date').textContent!==date)$('#date').textContent=date
  const old=today
  today=dayKey(d)
  if(old!==today){
    if(!selected||selected===old)selected=today
    if(page===2||page===3)show(page)
  }
  const light=data.phase<0?(hour<5||hour>=19?3:hour<12?0:hour<17?1:2):data.phase
  const phaseLabel=phases[light]+(data.phase<0?'':'·定')
  if(light!==phase||$('#phase').dataset.mode!==String(data.phase)){
    phase=light;home.dataset.phase=phase
    $('#phase').dataset.mode=String(data.phase)
    $('#phase').innerHTML=icon(phase===3?12:11)+phaseLabel
  }
  if(!document.hidden&&!away){
    const now=d.getTime()
    if(now-lastVisible>=60000)rememberVisit(now)
    if(greetingPeriod!==taiwanPeriod(now)&&!mihoVoice.playing()&&!voice.playing()&&page<0&&$('#actions').hidden&&$('#tryView').hidden)greet(now)
  }
  if(page===0){
    const liveEl=$('#live'),fullEl=$('#full')
    if(liveEl)liveEl.textContent=time+':'+pad(d.getSeconds())
    if(fullEl)fullEl.textContent=d.getFullYear()+'年 '+date
  }
}
enterHome()
document.addEventListener('visibilitychange',()=>document.hidden?leaveHome():enterHome())
window.addEventListener('pagehide',leaveHome)
window.addEventListener('pageshow',enterHome)
tick();setInterval(tick,1000)

let index=0
const actions=$('#actions'),actionButton=$('#actionsToggle')
const linesForAction={
  pat:[['唔……再一下就好，今天真的好忙。','這樣摸，我的髮髻會鬆掉啦。'],['喂，我可是隊長……好吧，再一下。','頭髮亂了，等一下你要幫我綁。']],
  wink:[['收到！這是我們的小暗號。','換你了，另一邊也會眨嗎？'],['看清楚了嗎？只有一瞬間喔。','這招可不能讓隊員們看見。']],
  sway:[['跟著你搖一搖，肩膀都放鬆了。','咦，你也聽見那首歌了嗎？'],['想偷襲？我已經看穿你的步法了。','原來是邀我跳舞啊，那就再來一步。']],
  listen:[['我靠近一點。今天過得怎麼樣？','嗯，慢慢說，我在聽。'],['這個距離，說悄悄話剛好。','有什麼心事？這裡只有我們兩個。']]
}
const talkReplies=[
  ['嗯？我把手機轉靜音了，你慢慢說。','這套衣服是你幫我挑的吧？我很喜歡。','我偷偷在行事曆上留了一格，寫著「發呆」。','要不要猜猜，我今天的便當裡有什麼？','明天的事，明天再一起想吧。'],
  ['嗯？我在聽。','這個蝴蝶結？早上綁了好幾次呢。','想聽旅途的故事嗎？','今天就到這裡吧，剩下的明天再說。','有你在，這裡倒是挺像家的。']
]
const turns=new Map()

function toggleActions(open){
  if(open){stopVoices();actor?.stop?.()}
  home.classList.toggle('acting',!!open)
  actions.hidden=!open
  $('#speech').hidden=open
  actionButton.setAttribute('aria-expanded',String(open))
  actionButton.querySelector('span').textContent=open?'收起':'互動'
}
actionButton.onclick=()=>toggleActions(actions.hidden)

function replayCurrentLine(){
  if(isMiho())return false
  const text=$('#line').textContent
  if(voice.hasGreetings){
    const gi=letiaGreetings.findIndex(([t])=>t===text)
    if(gi>=0){voice.greeting(gi,letiaGreetings[gi][0]);return true}
  }
  const extraId=voice.findExtraBySubtitle?.(text)
  if(extraId){voice.playExtra(extraId,text);return true}
  return false
}

actions.onclick=e=>{
  const welcome=e.target.closest('button[data-welcome]')
  if(welcome&&(isMiho()||voice.hasGreetings)){
    const wi=Number(welcome.dataset.welcome)
    toggleActions(false)
    if(isMiho())mihoVoice.play("greet_"+wi)
    else voice.greeting(wi,letiaGreetings[wi][0])
    if(!e.detail)$('#speech').focus({preventScroll:true})
    return
  }
  const button=e.target.closest('button[data-act]')
  if(!button)return
  const kind=button.dataset.act
  const side=(turns.get(kind+Number(!isMiho()))||0)%2===0?1:-1
  const keyboard=e.detail===0
  react(kind,side)
  if(keyboard)actionButton.focus({preventScroll:true})
}

const flusterLines=[
  ['哇、別一直戳我啦……會害羞的！','等一下，你今天怎麼特別黏人……？'],
  ['喂、喂！別一直戳我啦，會很癢的！','夠了喔……再鬧的話，我可要反擊了！']
]
let tapHistory=[]
function spawnTouchVfx(side,fluster,pt){
  const stageEl=$('#actor')
  if(!stageEl||!data.moving)return
  let lx=side<0?32:60,ty=24
  if(pt&&Number.isFinite(pt.x)&&Number.isFinite(pt.y)){
    const r=stageEl.getBoundingClientRect()
    if(r.width>0&&r.height>0){
      lx=Math.max(12,Math.min(88,((pt.x-r.left)/r.width)*100))
      ty=Math.max(8,Math.min(82,((pt.y-r.top)/r.height)*100))
      const ring=document.createElement('span')
      ring.className='tapRing'
      ring.setAttribute('aria-hidden','true')
      ring.style.left=lx+'%'
      ring.style.top=ty+'%'
      stageEl.append(ring)
      setTimeout(()=>ring.remove(),560)
    }
  }
  if(!fluster)return
  for(let i=0;i<4;i++){
    const el=document.createElement('span')
    el.className='fxPop burst'
    el.setAttribute('aria-hidden','true')
    el.textContent=i%2?'♥':'✦'
    el.style.left=(lx+(Math.random()-.5)*26)+'%'
    el.style.top=(ty+(Math.random()-.5)*14)+'%'
    el.style.animationDelay=(i*85)+'ms'
    stageEl.append(el)
    setTimeout(()=>el.remove(),1350)
  }
}
function react(kind='talk',side=1,held=false,pt=null){
  toggleActions(false)
  stopVoices()
  let combo=1
  if(kind==='talk'){
    const now=Date.now()
    tapHistory=tapHistory.filter(t=>now-t<2400)
    tapHistory.push(now)
    combo=tapHistory.length
    if(combo>=3){kind='fluster';tapHistory=[]}
  }else tapHistory=[]
  actor.react(kind,side,held,combo)
  sfx.play(kind)
  const heart=$('#heart')
  heart.textContent=kind==='wink'||kind==='sway'?'✦':'♥'
  if(pt&&Number.isFinite(pt.x)){
    const r=$('#actor').getBoundingClientRect()
    if(r.width>0&&r.height>0){
      heart.style.left=Math.max(14,Math.min(84,((pt.x-r.left)/r.width)*100))+'%'
      heart.style.top=Math.max(10,Math.min(72,((pt.y-r.top)/r.height)*100))+'%'
    }
  }else{
    heart.style.left=side<0?'30%':'62%'
    heart.style.top='26%'
  }
  heart.style.animation='none';void heart.offsetWidth
  heart.style.animation='heart 1.2s ease-out'
  spawnTouchVfx(side,kind==='fluster',pt)
  const person=outfits.get(data.outfit).person
  if(kind==='fluster'){
    const key='fluster'+person,n=turns.get(key)||0
    turns.set(key,n+1)
    $('#line').textContent=flusterLines[person][n%flusterLines[person].length]
    $('#speech').setAttribute('aria-label','下一句')
    return
  }
  if(person===0){
    const key=kind+person,n=turns.get(key)||0
    turns.set(key,n+1)
    mihoVoice.play(kind+'_'+n%(kind==='talk'?5:2))
    return
  }
  if(kind!=='talk'){
    const key=kind+person,n=turns.get(key)||0
    const idx=n%linesForAction[kind][person].length
    const text=linesForAction[kind][person][idx]
    $('#line').textContent=text
    $('#speech').setAttribute('aria-label',!person||!data.spoken?'下一句':'點擊播放台詞')
    turns.set(key,n+1)
    if(person===1&&data.spoken&&voice.hasExtra)voice.playExtra(kind+'_'+idx,text)
    return
  }
  const replies=talkReplies[person]
  const talkIdx=index++%replies.length
  const custom=config.dialogue?.()
  const text=custom??replies[talkIdx]
  $('#speech').setAttribute('aria-label',!person||!data.spoken?'下一句':'點擊播放台詞')
  $('#line').textContent=text
  if(person===1&&!custom&&data.spoken&&voice.hasExtra)voice.playExtra('talk_'+talkIdx,text)
}

$('#speech').onclick=()=>{
  if(isMiho()){
    if(mihoVoice.playing())mihoVoice.stop()
    else if(data.spoken&&$('#line').textContent===mihoVoice.lastLine?.())mihoVoice.replay('greet_'+taiwanPeriod(Date.now()))
    else react()
    return
  }
  if(voice.playing()){stopVoices();return}
  if(data.spoken&&replayCurrentLine())return
  react()
}

cancelPress=window.attachCharacterInput($('#actor'),{
  enabled:()=>page===-1&&$('#tryView').hidden,
  miho:isMiho,
  play:react,
  release:()=>actor?.releaseHold(),
  unlock:()=>{
    if(data.spoken)window.houseAudio?.unlock()
    if(data.ambience&&!ambience.isRunning())ambience.unlock()
  }
})

if($('#phase'))$('#phase').onclick=()=>{
  // Direct 1-tap lighting cycle: Auto -> next phases -> Auto.
  const order=[-1,0,1,2,3]
  const curIdx=order.indexOf(data.phase)
  data.phase=order[(curIdx+1)%order.length]
  save();sfx.play('ui');tick()
  if(page===0&&$('#quickPhase'))$('#quickPhase').value=String(data.phase+1)
  if(page===8&&$('#setPhase'))$('#setPhase').value=String(data.phase+1)
  showToast(data.phase<0?'房間光影：跟隨裝置時間（'+phases[phase]+'）':'房間光影：'+phases[phase],1800)
}
let zenIdleTimer=0
function wakeZenExit(){
  if(!home.classList.contains('zen'))return
  home.classList.remove('zenIdle')
  clearTimeout(zenIdleTimer)
  zenIdleTimer=setTimeout(()=>{if(home.classList.contains('zen'))home.classList.add('zenIdle')},2600)
}
function setZen(on){
  const next=!!on
  if(next&&page>=0)closePanel()
  if(next)toggleActions(false)
  home.classList.toggle('zen',next)
  const exitBtn=$('#zenExit')
  if(exitBtn)exitBtn.hidden=!next
  // Prevent hidden HUD buttons from absorbing keyboard focus in Zen Mode while allowing live subtitle tap-to-stop.
  $('header').inert=next
  $('nav').inert=next||page>=0
  $('#actionsToggle').inert=next
  $('#speech').inert=page>=0||(next&&!home.classList.contains('isSpeaking'))
  clearTimeout(zenIdleTimer)
  home.classList.remove('zenIdle')
  if(next){
    wakeZenExit()
    showToast('純享模式・輕觸角色互動・右上返回',2200)
  }
  sfx.play(next?'close':'ui')
}
for(const ev of ['pointermove','pointerdown'])home.addEventListener(ev,wakeZenExit,{passive:true})
if($('#zenToggle'))$('#zenToggle').onclick=()=>setZen(true)
if($('#zenExit'))$('#zenExit').onclick=()=>setZen(false)
// Gentle fade-in whenever dialogue line updates.
const lineEl=$('#line')
if(lineEl)new MutationObserver(()=>{
  if(!data.moving)return
  lineEl.classList.remove('fadeLine');void lineEl.offsetWidth;lineEl.classList.add('fadeLine')
}).observe(lineEl,{childList:true,characterData:true,subtree:true})

function closePanel(){
  if(page>=0)sfx.play('close')
  seq++;page=-1;panel.inert=true;home.classList.remove('open')
  const isZen=home.classList.contains('zen')
  $('nav').inert=isZen
  $('#speech').inert=isZen&&!home.classList.contains('isSpeaking')
  source?.focus()
}
$('#close').onclick=closePanel
// Mobile one-handed sheet dismissal: tap upper stage area outside the sheet, or swipe down on the sheet header.
// Guard with composedPath() + isConnected so inner panel buttons that re-render content.innerHTML never trigger closePanel().
home.addEventListener('click',e=>{
  if(page<0||!$('#tryView').hidden)return
  const path=e.composedPath?e.composedPath():[]
  if(path.includes(panel)||path.includes($('#tryView'))||path.includes($('header')))return
  if(!e.target.isConnected||e.target.closest('#panel,#tryView,header,[data-id]'))return
  closePanel()
})
const panelBar=$('#panel > .bar')
if(panelBar){
  let dragY=null
  panelBar.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||e.button!==0)return
    dragY=e.clientY
  })
  panelBar.addEventListener('pointerup',e=>{
    if(dragY===null)return
    const dy=e.clientY-dragY
    dragY=null
    if(dy>46&&page>=0)closePanel()
  })
  panelBar.addEventListener('pointercancel',()=>{dragY=null})
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!$('#fullView').hidden){
      if($('#fullView').classList.contains('fullPure'))setFullPure(false)
      else closeFullView()
    }
    else if(!$('#tryView').hidden)stopPreview()
    else if(page>=0)closePanel()
    else if(!actions.hidden){toggleActions(false);actionButton.focus({preventScroll:true})}
    else if(voice.playing()||mihoVoice.playing()){stopVoices();actor?.stop?.()}
    else if(home.classList.contains('zen'))setZen(false)
  }else if(!$('#fullView').hidden&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
    e.preventDefault();stepFullOutfit(e.key==='ArrowRight'?1:-1)
  }else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key==='f'||e.key==='F')&&page===-1&&$('#tryView').hidden&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')){
    e.preventDefault();if($('#fullView').hidden)openFullView();else closeFullView()
  }else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key==='h'||e.key==='H')&&page===-1&&$('#tryView').hidden&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')){
    e.preventDefault()
    if(!$('#fullView').hidden)setFullPure(!$('#fullView').classList.contains('fullPure'))
    else setZen(!home.classList.contains('zen'))
  }else if(e.key==='F3'){e.preventDefault();data.perfHud=!data.perfHud;save();syncPerfHud();if(page===8&&$('#perfToggle'))$('#perfToggle').checked=data.perfHud}
})
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-id]')
  if(!b)return
  if(page===-1)source=b
  sfx.play('ui')
  const id=Number(b.dataset.id)
  if(id===3)selected=today
  show(id)
})
let perfTimer=0
function syncPerfHud(){
  const hud=$('#perfHud')
  if(!hud)return
  clearInterval(perfTimer)
  hud.hidden=!data.perfHud
  if(!data.perfHud)return
  const renderHud=()=>{
    const p=window.__housePerf
    const phys=['關','自然','加強'][data.rubyPhysics]||'加強'
    hud.textContent=p
      ? p.fps+' FPS · '+p.frameMs+'ms · '+p.engine.split(' ')[0]+' · 物理:'+phys
      : '量測中… · 物理:'+phys
  }
  renderHud()
  perfTimer=setInterval(renderHud,500)
}
syncPerfHud()

function esc(s){
  return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
function safeUrl(u){
  try{const p=new URL(u);return (p.protocol==='https:'||p.protocol==='http:')?p.href:'#'}catch{return '#'}
}
function num(n,dec){
  if(!Number.isFinite(n))throw Error('數值異常')
  return n.toLocaleString('zh-TW',dec!==undefined?{minimumFractionDigits:dec,maximumFractionDigits:dec}:undefined)
}
function formatAgo(ts){
  const diff=Math.max(0,Date.now()-ts)
  const min=Math.floor(diff/60000)
  if(min<1)return '剛剛'
  if(min<60)return min+' 分鐘前'
  const hr=Math.floor(min/60)
  if(hr<24)return hr+' 小時前'
  return new Date(ts).toLocaleDateString('zh-TW',{month:'numeric',day:'numeric'})
}
function chgBadge(pct){
  if(!Number.isFinite(pct))return '<span class="chg flat">--</span>'
  const cls=pct>0.01?'up':pct<-0.01?'down':'flat'
  const arrow=pct>0.01?'▲ ':pct<-0.01?'▼ ':''
  return '<span class="chg '+cls+'">'+arrow+(pct>0?'+':'')+pct.toFixed(2)+'%</span>'
}
function describeFetchError(err,status){
  if(!navigator.onLine)return '裝置目前離線，無法連線至即時來源'
  if(err?.name==='AbortError')return '連線逾時（超過 8 秒），來源回應過慢'
  if(status===429)return '來源暫時限流（HTTP 429），請稍後再試'
  if(status)return '來源回應異常（HTTP '+status+'）'
  if(location.protocol==='file:')return '瀏覽器可能攔截跨網域請求，建議用啟動器開啟或稍後重試'
  return '無法連上資料來源（網路或 CORS 阻擋）'
}

// Memory + localStorage stale-while-revalidate cache for Life panels (Weather/News/Stocks/Crypto).
const apiCache=new Map() // key -> {at, value}
const API_STORE_KEY='yui_api_v1'
function readPersistedApi(){
  try{const raw=JSON.parse(localStorage.getItem(API_STORE_KEY));return raw&&typeof raw==='object'?raw:{}}catch{return {}}
}
function writePersistedApi(key,at,value){
  try{
    const store=readPersistedApi()
    store[key]={at,value}
    const keys=Object.keys(store)
    if(keys.length>16){
      keys.sort((a,b)=>(store[a]?.at||0)-(store[b]?.at||0))
      for(let i=0;i<keys.length-16;i++)delete store[keys[i]]
    }
    localStorage.setItem(API_STORE_KEY,JSON.stringify(store))
  }catch{}
}
async function cachedLoad(key,ttlMs,loader,force,persist=true){
  const now=Date.now()
  if(!force&&apiCache.has(key)){
    const hit=apiCache.get(key)
    if(now-hit.at<ttlMs)return {value:hit.value,at:hit.at,cached:true,stale:false}
  }
  try{
    const value=await loader()
    apiCache.set(key,{at:now,value})
    if(persist&&!(value instanceof Map))writePersistedApi(key,now,value)
    return {value,at:now,cached:false,stale:false}
  }catch(err){
    if(apiCache.has(key)){
      const hit=apiCache.get(key)
      return {value:hit.value,at:hit.at,cached:true,stale:true}
    }
    if(persist){
      const hit=readPersistedApi()[key]
      if(hit&&hit.value!==undefined)return {value:hit.value,at:hit.at||now,cached:true,stale:true}
    }
    throw err
  }
}
async function fetchWithTimeout(url,ms=8000,as='json'){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms)
  try{
    const res=await fetch(url,{signal:ctrl.signal})
    if(!res.ok){const e=Error('HTTP '+res.status);e.status=res.status;throw e}
    return as==='text'?await res.text():await res.json()
  }finally{clearTimeout(timer)}
}

function show(id){
  actor?.stop?.()
  stopVoices()
  cancelPress?.()
  toggleActions(false)
  stopPreview()
  actor?.gaze?.(0,0)
  setHoverZone(null)
  page=id;seq++
  home.classList.add('open');panel.inert=false
  $('nav').inert=$('#speech').inert=true
  $('#heading').innerHTML=(id===10?shirt:icon(id))+names[id]
  $('#panelDock')?.querySelectorAll('button').forEach(b=>{
    const bid=Number(b.dataset.id)
    const active=bid===id||(bid===9&&!dockIds.includes(id))
    b.setAttribute('aria-pressed',String(active))
  })
  content.scrollTop=0
  $('#close').focus({preventScroll:true})
  switch(id){
    case 0:
      content.innerHTML=
        '<div class="clockHero"><div class="big" id="live"></div><b id="full"></b>'+
        '<div class="note">時區 ・ '+esc(Intl.DateTimeFormat().resolvedOptions().timeZone)+'</div>'+
        '<div class="clockActions"><button class="primary" data-id="2">開啟行事曆</button><button class="ghost" data-id="3">今日待辦</button></div></div>'+
        '<div class="groupCard"><label class="row">房間光影<select id="quickPhase">'+options(['跟隨裝置時間',...phases],data.phase+1)+'</select></label></div>'
      $('#quickPhase').onchange=e=>{data.phase=Number(e.target.value)-1;save();tick()}
      tick();break
    case 1:weather();break
    case 2:calendar();break
    case 3:tasks();break
    case 4:newsPanel();break
    case 5:newsTabIndex=1;newsPanel();break
    case 6:stocksPanel();break
    case 7:cryptoPrices();break
    case 8:settings();break
    case 10:wardrobe();break
    case 9:{
      const pendingToday=data.tasks.filter(t=>t.date===today&&!t.done).length
      const cityName=cities[data.city]?.[0]||'臺北'
      content.innerHTML=
        '<div class="hubHero">'+
          '<button data-id="1">'+icon(1)+'<div><strong>台灣天氣</strong><small>'+esc(cityName)+'・即時與 8 小時</small></div></button>'+
          '<button data-id="3">'+icon(3)+'<div><strong>待辦事項</strong><small>'+(pendingToday?'今日待辦 '+pendingToday+' 項':'今天清爽無待辦')+'</small></div></button>'+
        '</div>'+
        '<div class="secLabel">生活日常</div>'+
        '<div class="hubGrid">'+
          '<button data-id="2">'+icon(2)+'<span>行事曆</span></button>'+
          '<button data-id="0">'+icon(0)+'<span>時間與日期</span></button>'+
        '</div>'+
        '<div class="secLabel">資訊與行情</div>'+
        '<div class="hubGrid threeCols">'+
          '<button data-id="4">'+icon(4)+'<span>即時新聞</span></button>'+
          '<button data-id="6">'+icon(6)+'<span>股票行情</span></button>'+
          '<button data-id="7">'+icon(7)+'<span>加密貨幣</span></button>'+
        '</div>'+
        '<div class="hubFoot">'+
          '<button data-id="10">'+shirt+'<span>衣櫃造型</span></button>'+
          '<button data-id="8" id="settings">'+icon(8)+'<span>系統設定</span></button>'+
        '</div>'
      break
    }
  }
}

function calendar(){
  const d=new Date(selected+'T12:00:00'),y=d.getFullYear(),m=d.getMonth()
  let html='<div class="calCard"><div class="bar"><button class="round" aria-label="上個月" id="prev">❮</button><b>'+y+' 年 '+(m+1)+' 月</b><button class="round" aria-label="下個月" id="next">❯</button></div><div class="month">'
  for(const c of '日一二三四五六')html+='<small>'+c+'</small>'
  html+='<span></span>'.repeat(new Date(y,m,1).getDay())
  for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
    const key=dayKey(new Date(y,m,i))
    const hasPending=data.tasks.some(t=>!t.done&&t.date===key)
    html+='<button data-day="'+key+'" class="'+(key===today?'today ':'')+(key===selected?'selected ':'')+(hasPending?'hasTask':'')+'">'+i+'</button>'
  }
  const dayTasks=data.tasks.filter(t=>t.date===selected)
  const pending=dayTasks.filter(t=>!t.done).length
  const previewItems=dayTasks.length
    ? '<div class="dayPreviewList">'+dayTasks.slice(0,3).map(t=>'<div class="dayPreviewItem'+(t.done?' done':'')+'">'+(t.done?'✓ ':'• ')+esc(t.title)+'</div>').join('')+(dayTasks.length>3?'<small>還有 '+(dayTasks.length-3)+' 項…</small>':'')+'</div>'
    : '<small>這天目前沒有待辦事項</small>'
  content.innerHTML=html+'</div></div>'+
    '<div class="dayPreview"><div class="dayPreviewHead"><button class="ghost" id="today">回今天</button><button class="primary" id="todo">'+(m+1)+'/'+d.getDate()+' 待辦（'+pending+'）＋</button></div>'+previewItems+'</div>'
  const pick=value=>{selected=value;calendar()}
  $('#prev').onclick=()=>pick(dayKey(new Date(y,m-1,1)))
  $('#next').onclick=()=>pick(dayKey(new Date(y,m+1,1)))
  $('#today').onclick=()=>pick(today)
  $('#todo').onclick=()=>show(3)
  content.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>pick(b.dataset.day))
}

const taskCheerLines=[
  [
    '完成一項了呢，辛苦了。要不要稍微伸個懶腰？',
    '做得很好喔！待辦又少了一筆，喝口熱茶喘口氣吧。',
    '一步一步把事情完成了呢，我很喜歡你認真的樣子。'
  ],
  [
    '哼哼，效率不錯嘛！我就知道你做得到。',
    '又搞定一件啦？不愧是我看好的人！',
    '俐落漂亮！這樣離休息時間又更近一步了。'
  ]
]
const taskAllDoneLines=[
  '今天的待辦全部完成了！真是太厲害了，剩下的時間好好放鬆吧。',
  '今日清單全數清空！走吧，接下來換我陪你放鬆一下！'
]
let taskCheerTurn=0
function celebrateTaskDone(allDone){
  const person=outfits.get(data.outfit).person
  const line=allDone?taskAllDoneLines[person]:taskCheerLines[person][taskCheerTurn++%taskCheerLines[person].length]
  sfx.play('pat')
  actor?.react?.(allDone?'pat':'wink',1)
  spawnTouchVfx(1,true)
  $('#line').textContent=line
  showToast('✿ '+people[person]+'：'+line,3200)
}
function tasks(preserveScroll=false){
  const prevScroll=preserveScroll?content.scrollTop:0
  const dayList=data.tasks.filter(t=>t.date===selected)
  const doneCount=dayList.filter(t=>t.done).length
  const pct=dayList.length?Math.round(doneCount*100/dayList.length):0
  content.innerHTML=
    '<div class="bar"><button class="ghost" data-id="2">‹ 行事曆</button><input type="date" aria-label="待辦日期" value="'+esc(selected)+'"></div>'+
    '<form class="taskForm"><input type="text" aria-label="待辦內容" required maxlength="90" placeholder="想記下什麼呢？"><button class="primary">新增</button></form>'+
    (dayList.length?'<div class="taskProgress"><span>進度 '+doneCount+' / '+dayList.length+'</span><div class="taskBar"><i style="width:'+pct+'%"></i></div><span>'+pct+'%</span>'+(doneCount?'<button class="ghost clearDone" id="clearDone" type="button">清除已完成</button>':'')+'</div>':'')
  content.querySelector('input[type=date]').onchange=e=>{if(e.target.value){selected=e.target.value;tasks()}}
  const clr=$('#clearDone')
  if(clr)clr.onclick=()=>{
    data.tasks=data.tasks.filter(t=>!(t.date===selected&&t.done))
    sfx.play('close');save();updateLifePill();tasks(true)
  }
  content.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const input=content.querySelector('input[type=text]')
    const title=input.value.trim()
    if(title){data.tasks.push({title,date:selected,done:false});sfx.play('ui');save();updateLifePill();tasks();content.querySelector('input[type=text]').focus()}
  }
  if(!dayList.length)content.insertAdjacentHTML('beforeend','<div class="emptyState">這天還沒有待辦事項，在上方新增第一筆吧 ✿</div>')
  data.tasks.forEach((t,i)=>{
    if(t.date!==selected)return
    const row=document.createElement('div')
    row.className='row taskRow'+(t.done?' isDone':'')
    row.innerHTML='<label><input class="taskChk" type="checkbox"><span></span></label><button class="round sm" aria-label="刪除待辦">×</button>'
    row.querySelector('span').textContent=t.title
    const check=row.querySelector('input')
    check.checked=t.done;check.onchange=()=>{
      t.done=check.checked
      save();updateLifePill()
      if(t.done){
        const nowDay=data.tasks.filter(x=>x.date===selected)
        celebrateTaskDone(nowDay.length>0&&nowDay.every(x=>x.done))
      }else sfx.play('ui')
      tasks(true)
    }
    row.querySelector('button').onclick=()=>{data.tasks.splice(i,1);sfx.play('close');save();updateLifePill();tasks(true)}
    content.append(row)
  })
  if(preserveScroll)content.scrollTop=prevScroll
}

function options(labels,value){return labels.map((label,i)=>'<option value="'+i+'" '+(i===value?'selected':'')+'>'+esc(label)+'</option>').join('')}

// Reveal only after the new image has decoded and the renderer owns it.
let reveal,observerTimeout=0,pendingOutfitKey=null,wearToken=0
const costumeObserver=new MutationObserver(()=>{
  const el=$('#actor canvas')
  const want=pendingOutfitKey||outfits.get(data.outfit)?.key
  if(!el?.dataset.outfit||el.dataset.outfit!==want)return
  clearTimeout(observerTimeout)
  costumeObserver.disconnect()
  pendingOutfitKey=null
  if(!data.moving||document.hidden||!el.animate)return
  reveal?.cancel()
  reveal=el.animate([{opacity:.76,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
    {duration:380,easing:'cubic-bezier(.2,.7,.25,1)'})
})
function outfitRuntimeDeps(key){
  const map={
    coast:['public/character/coast.webp?v=63.0','public/character/guard.js?v=33.1','public/character/letia.js?v=24'],
    hanabi:['public/character/hanabi.webp?v=63.0','public/character/guard.js?v=33.1','public/character/letia.js?v=24'],
    shrine:['public/character/shrine.webp?v=63.0','public/character/guard.js?v=33.1','public/character/letia.js?v=24'],
    guard:['public/character/guard.js?v=33.1','public/character/letia.js?v=24'],
    linen:['public/character/linen.webp?v=65.1','public/character/guard.js?v=33.1','public/character/letia.js?v=24'],
    gala:['public/character/gala.webp?v=65.1','public/character/guard.js?v=33.1','public/character/letia.js?v=24'],
    indigo:['public/character/indigo48.webp?v=62.7'],
    ivory:['public/character/ivory48.webp'],
    stroll:['public/character/stroll48.webp'],
    resort:['public/character/resort48.webp?v=65.0'],
    knit:['public/character/knit.webp','public/character/miho.js?v=17'],
    suit:['public/character/suit.webp','public/character/miho.js?v=17'],
    yukata:['public/character/yukata48.webp?v=65.1']
  }
  return map[key]||[]
}
function isDepLoadedInMemory(rel){
  if(rel.includes('letia.js'))return !!window.ScarletAssets
  if(rel.includes('miho.js'))return !!window.MihoAssets
  if(rel.includes('guard.js'))return !!window.guardHair
  return false
}
async function isOutfitCached(key){
  if(key==='office')return true
  const deps=outfitRuntimeDeps(key)
  if(!deps.length||!window.caches)return true
  try{
    for(const rel of deps){
      if(isDepLoadedInMemory(rel))continue
      const url=new URL(rel,document.baseURI).href
      const hit=await caches.match(url)
      if(!hit)return false
    }
    return true
  }catch{return true}
}
async function wear(i,keepRoom=false){
  if(!outfits.has(i))return false
  const tok=++wearToken
  const prevPerson=currentPerson
  const outfit=outfits.get(i)
  const roomKey=outfit.person===0?'room':'letiaRoom'
  const prevRoomPref=data[roomKey]
  if(data.spoken){
    if(outfit.person===0)mihoVoice.prepare?.(outfit.voice||(outfit.layered?'greet_'+taiwanPeriod(Date.now()):'outfit_'+i))
    else voice.unlock?.()
  }
  if(!navigator.onLine&&!(await isOutfitCached(outfit.key))){
    if(tok!==wearToken)return false
    if($('#outfit'))$('#outfit').value=String(data.outfit)
    showToast('「'+outfit.label+'」尚未下載至離線快取，請連線後再切換。')
    return false
  }
  clearTimeout(observerTimeout)
  costumeObserver.disconnect()
  pendingOutfitKey=outfit.key
  costumeObserver.observe($('#actor'),{childList:true,subtree:true,attributes:true,attributeFilter:['data-outfit']})
  observerTimeout=setTimeout(()=>{costumeObserver.disconnect();pendingOutfitKey=null},5000)

  let ok=false
  if(prevPerson===outfit.person&&actor?.swapOutfit){
    // Atomic in-place swap: keep badge, room and dialogue unchanged until texture succeeds!
    const res=await actor.swapOutfit(outfit.key)
    if(tok!==wearToken)return false
    ok=!!res?.ok
    if(!ok){
      clearTimeout(observerTimeout);costumeObserver.disconnect();pendingOutfitKey=null
      if($('#outfit'))$('#outfit').value=String(data.outfit)
      showToast('「'+outfit.label+'」尚未下載至離線快取，請連線後再切換。')
      return false
    }
    if(previewOutfit!==null){try{history.replaceState(null,'',location.href.split('#')[0])}catch{}}
    previewOutfit=null
    data.outfit=i
    if(!keepRoom&&outfit.defaultRoom!==undefined)data[roomKey]=outfit.defaultRoom
    lastStableOutfit=i
    save()
    sfx.play('outfit')
    stopVoices()
    updateHeaderBadge(outfit)
    updateRoom()
  }else{
    // Cross-character switch: mount target character and roll back cleanly to lastStableOutfit if load fails.
    data.outfit=i
    if(!keepRoom&&outfit.defaultRoom!==undefined)data[roomKey]=outfit.defaultRoom
    scene()
    const res=await actor?.ready
    if(tok!==wearToken)return false
    ok=res?.ok!==false
    if(!ok){
      clearTimeout(observerTimeout);costumeObserver.disconnect();pendingOutfitKey=null
      data.outfit=lastStableOutfit
      data[roomKey]=prevRoomPref
      scene()
      if($('#outfit'))$('#outfit').value=String(data.outfit)
      showToast('「'+outfit.label+'」尚未下載至離線快取，請連線後再切換。')
      return false
    }
    if(previewOutfit!==null){try{history.replaceState(null,'',location.href.split('#')[0])}catch{}}
    previewOutfit=null
    lastStableOutfit=i
    save()
    sfx.play('outfit')
  }
  if(outfit.person===0){
    greetingPeriod=taiwanPeriod(Date.now())
    mihoVoice.play(outfit.voice||(outfit.layered?'greet_'+greetingPeriod:'outfit_'+i))
  }else{
    $('#line').textContent=outfit.line
    const voiced=data.spoken&&voice.hasExtra
    $('#speech').setAttribute('aria-label',voiced?'點擊播放台詞':'下一句')
    if(voiced)voice.playExtra(outfit.voice||'outfit_'+i,outfit.line,Promise.resolve())
  }
  return true
}

const nameForLook=outfit=>people[outfit.person]+' · '+outfit.label
function wardrobe(person=outfits.get(data.outfit).person){
  content.innerHTML='<div class="people"><button class="tryPhoto">＋ 試放圖片</button></div><div class="looks"></div>'
  people.forEach((name,id)=>{
    const tab=document.createElement('button')
    tab.textContent=name
    tab.setAttribute('aria-pressed',String(person===id))
    tab.onclick=()=>{wardrobe(id);content.querySelector('.people [aria-pressed=true]').focus({preventScroll:true})}
    content.querySelector('.tryPhoto').before(tab)
  })
  outfits.forEach((outfit,i)=>{
    if(outfit.person!==person)return
    const {label,key}=outfit
    const b=document.createElement('button'),thumb=document.createElement('span')
    const isRare=!!(outfit.scene||key==='indigo')
    if(isRare){
      b.classList.add('rareLook')
      const tag=document.createElement('em')
      tag.className='rareTag'
      tag.textContent=outfit.scene?'限定':'特別'
      b.append(tag)
    }
    b.setAttribute('aria-pressed',String(data.outfit===i))
    b.append(thumb,label)
    thumb.className='guestThumb'
    const hasCard51=key==='coast'||key==='hanabi'||key==='shrine'||key==='linen'||key==='gala'
    const cardVer=(key==='yukata'||key==='linen'||key==='gala')?'?v=65.1':hasCard51?'?v=63.0':key==='resort'?'?v=65.0':key==='indigo'?'?v=62.7':''
    if(window.MihoDresses.has(key)){
      // Instant pre-baked 2x WebP card (~35-55 KB) replaces 16 MB runtime PNG decode & works offline.
      thumb.style.backgroundImage='url("public/character/'+key+'-card62.webp'+cardVer+'")'
    }else if(hasCard51){
      thumb.classList.add('fullThumb')
      thumb.style.backgroundImage='url("public/character/'+key+'-card51.webp'+cardVer+'")'
    }else thumb.style.backgroundImage='url('+window.lookThumbs[key]+')'
    if(!navigator.onLine){
      isOutfitCached(key).then(cached=>{
        if(!cached&&b.isConnected){
          const off=document.createElement('em')
          off.className='offlineTag'
          off.textContent='需連線'
          b.append(off)
        }
      })
    }
    b.setAttribute('aria-label',nameForLook(outfit))
    b.onclick=async()=>{
      if(data.outfit===i&&previewOutfit===null){closePanel();return}
      b.classList.add('loading')
      b.setAttribute('aria-busy','true')
      try{
        const swapped=await wear(i)
        if(swapped)closePanel()
      }finally{
        b.classList.remove('loading')
        b.removeAttribute('aria-busy')
      }
    }
    content.querySelector('.looks').append(b)
  })
  const looks=content.querySelector('.looks')
  if(person===0)looks.classList.add('fourLooks','mihoWardrobe')
  else looks.classList.add('letiaWardrobe')
  const selected=outfits.get(data.outfit)
  if(selected.person===person){
    const full=document.createElement('button')
    full.className='fullDress'
    full.setAttribute('aria-label','查看'+selected.label+'全身立繪')
    full.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5"/><circle cx="12" cy="8" r="2"/><path d="M8 17v-2a4 4 0 0 1 8 0v2"/></svg>'+(isTrueFull(selected.key)?'全身預覽':'檢視立繪')
    full.onclick=()=>openFullView(selected)
    const bannerScene=selected.scene||(selected.festival?'festival':null)
    if(bannerScene){
      const row=document.createElement('div')
      row.className='costumeScene'
      row.style.backgroundImage='linear-gradient(90deg,#30192cbb,#30192c44),url("public/room/'+rooms[bannerScene][1]+'")'
      const title=document.createElement('strong')
      title.textContent=rooms[bannerScene][0]
      row.append(title,full)
      content.append(row)
    }else{
      const row=document.createElement('div')
      row.className='costumeScene'
      const curRoom=roomChoices()[data[roomPreference()]]||roomChoices()[0]
      row.style.backgroundImage='linear-gradient(90deg,#30192cbb,#30192c44),url("public/room/'+rooms[curRoom][1]+'")'
      const title=document.createElement('strong')
      title.textContent=selected.label
      row.append(title,full)
      content.append(row)
    }
  }
  const lockedScene=selected.person===person&&(selected.scene||selected.festival)
  if(!lockedScene){
    const roomList=person===0?mihoRooms:letiaRooms
    const prefKey=person===0?'room':'letiaRoom'
    const fallbackOutfit=person===0?14:21
    const scenes=document.createElement('div')
    scenes.className='sceneChoices'+(roomList.length===3?' threeScenes':'')
    scenes.setAttribute('role','group')
    scenes.setAttribute('aria-label',people[person]+'的背景')
    roomList.forEach((key,i)=>{
      const choice=document.createElement('button')
      choice.textContent=rooms[key][0]
      choice.style.backgroundImage='linear-gradient(0deg, #22111cd9, #24111b11 95%),url("public/room/'+rooms[key][1]+'")'
      choice.setAttribute('aria-pressed',String(i===data[prefKey]))
      choice.onclick=async()=>{
        const prevRoom=data[prefKey]
        data[prefKey]=i
        if(outfits.get(data.outfit).person!==person){
          const ok=await wear(fallbackOutfit,true)
          if(!ok){data[prefKey]=prevRoom;return}
        }else{
          updateRoom();save()
        }
        closePanel()
      }
      scenes.append(choice)
    })
    content.append(scenes)
  }
  const downloads=document.createElement('div')
  downloads.className='movies'
  for(const [title,file,suffix] of [['互動','互動動作','-actions.mp4?v=18'],['換裝','新衣三款','.mp4?v=17']]){
    const movie=document.createElement('a')
    movie.className='saveLooks'
    movie.download=people[person]+'-'+file+'.mp4'
    movie.href='./'+(person?'letia':'miho')+suffix
    movie.setAttribute('aria-label','儲存'+people[person]+title+'影片'+(person?'':'，7 秒'))
    movie.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>儲存'+title+'影片'
    downloads.append(movie)
  }
  content.append(downloads)
  if(person===0){
    const preview=document.createElement('a')
    preview.className='toolLink'
    preview.href='./miho35.mp4'
    preview.textContent='觀看美穗語音預覽（16 秒）'
    content.append(preview)
  }
  content.querySelector('.tryPhoto').onclick=()=>$('#tryFile').click()
}

const preview=$('#tryView'),photo=$('#tryView img')
const fullView=$('#fullView'),fullStage=$('#fullStage'),fullImg=$('#fullImg'),fullSub=$('#fullSub'),fullSubText=$('#fullSubText')
const dedicatedFull={office:'office-full.webp',knit:'knit-full.webp',suit:'suit-full.webp',yukata:'yukata-full.webp?v=65.0',resort:'resort-full.webp?v=65.0',guard:'guard-full.webp',linen:'linen-full.webp?v=65.0',gala:'gala-full.webp?v=65.0',coast:'coast-full.webp?v=65.0'}
const isTrueFull=()=>true
const lastPersonOutfit=[14,21]
const allRoomKeys=Object.keys(rooms)
let pendingPhoto=0,pendingFull=0,fullBlobUrl='',fullScale=1,fullX=0,fullY=0,fullPointers=new Map(),fullPinchStart=null,fullDrag=null,lastFullTap=0,fullTapTimer=0,fullSubTimer=0,fullSpeechTurn=0,fullPureIdleTimer=0
function wakeFullShowUi(){
  if(!fullView||!fullView.classList.contains('fullPure'))return
  fullView.classList.remove('fullPureIdle')
  clearTimeout(fullPureIdleTimer)
  fullPureIdleTimer=setTimeout(()=>{if(fullView.classList.contains('fullPure'))fullView.classList.add('fullPureIdle')},2400)
}
function setFullPure(on){
  if(!fullView)return
  const next=!!on
  fullView.classList.toggle('fullPure',next)
  if($('#fullShowUi'))$('#fullShowUi').hidden=!next
  clearTimeout(fullPureIdleTimer)
  fullView.classList.remove('fullPureIdle')
  if(next){
    hideFullSub()
    wakeFullShowUi()
    sfx.play('close')
  }else sfx.play('ui')
}
function cycleFullRoom(){
  const cur=document.body.dataset.room||allRoomKeys[0]
  const idx=allRoomKeys.indexOf(cur)
  const nextKey=allRoomKeys[(idx+1)%allRoomKeys.length]
  fullPreviewRoomKey=nextKey
  applyRoomArt(nextKey)
  sfx.play('ui')
  showToast('展示場景：'+rooms[nextKey][0],1400)
}
function hideFullSub(){
  clearTimeout(fullSubTimer)
  if(fullSub)fullSub.hidden=true
}
function showFullSub(text,ms=4600){
  if(!fullSub||!fullSubText||!text||fullView.hidden)return
  fullSubText.textContent=text
  fullSub.hidden=false
  clearTimeout(fullSubTimer)
  fullSubTimer=setTimeout(()=>{if(fullSub)fullSub.hidden=true},ms)
}
function speakInFullView(fromWear=false){
  if(fullView.hidden)return
  const outfit=outfits.get(data.outfit)
  if(!outfit)return
  if(!fromWear){
    stopVoices()
    if(data.spoken)window.houseAudio?.unlock()
    if(outfit.person===0){
      const id=(fullSpeechTurn++===0&&outfit.voice)?outfit.voice:'talk_'+(fullSpeechTurn%5)
      mihoVoice.play(id)
      const txt=$('#line').textContent||mihoVoice.lastLine?.()||''
      showFullSub(txt,5200)
    }else{
      const replies=talkReplies[1]
      const idx=fullSpeechTurn++%replies.length
      const useOutfit=idx===0&&outfit.line
      const txt=useOutfit?outfit.line:replies[idx]
      $('#line').textContent=txt
      if(data.spoken&&voice.hasExtra)voice.playExtra(useOutfit?(outfit.voice||'outfit_'+data.outfit):'talk_'+idx,txt)
      showFullSub(txt,5200)
    }
    if(!data.spoken)sfx.play('talk')
  }else{
    const txt=$('#line').textContent
    if(txt)showFullSub(txt,4800)
  }
}
function applyFullTransform(){
  const stageW=fullStage.clientWidth||390,stageH=fullStage.clientHeight||640
  const maxX=Math.max(0,(stageW*(fullScale-1))*.52)
  const maxY=Math.max(0,(stageH*(fullScale-1))*.52)
  fullX=Math.max(-maxX,Math.min(maxX,fullX))
  fullY=Math.max(-maxY,Math.min(maxY,fullY))
  const zoomed=fullScale>1.04
  fullImg.style.transform=zoomed?'translate3d('+fullX.toFixed(1)+'px,'+fullY.toFixed(1)+'px,0) scale('+fullScale.toFixed(3)+')':''
  fullView.classList.toggle('zoomed',zoomed)
  if($('#fullZoomBtn'))$('#fullZoomBtn').textContent=zoomed?'還原 ('+fullScale.toFixed(1)+'×)':'放大'
}
function resetFullTransform(){fullScale=1;fullX=0;fullY=0;applyFullTransform()}
async function resolveFullBlob(outfit){
  if(dedicatedFull[outfit.key]){
    const res=await fetch('public/character/'+dedicatedFull[outfit.key])
    if(!res.ok)throw Error('無法取得立繪')
    return res.blob()
  }
  if(window.MihoDresses.has(outfit.key)){
    const {full}=await window.MihoDresses.get(outfit.key)
    return new Promise(done=>full.toBlob(done,'image/png'))
  }
  const url=window.costumeArt[outfit.key]
  if(!url)throw Error('無立繪')
  const res=await fetch(url)
  if(!res.ok)throw Error('無法取得立繪')
  return res.blob()
}
async function openFullView(outfit=outfits.get(data.outfit),keepVoice=false){
  const request=++pendingFull
  if(page>=0)closePanel()
  if(home.classList.contains('zen'))setZen(false)
  stopPreview()
  toggleActions(false);cancelPress?.()
  if(!keepVoice){stopVoices();hideFullSub()}
  const wasHidden=fullView.hidden
  fullView.hidden=false
  home.classList.add('fullMode')
  motion()
  fullImg.classList.add('loading')
  lastPersonOutfit[outfit.person]=data.outfit
  $('#fullTitle').textContent=nameForLook(outfit)
  const trueFull=isTrueFull(outfit.key)
  fullView.classList.toggle('threeQuarter',!trueFull)
  $('#fullTag').textContent=trueFull?'全身':'七分身'
  if($('#fullSwapChar'))$('#fullSwapChar').textContent=outfit.person===0?'換雷緹雅':'換美穗'
  if($('#fullRoomName')){const rk=document.body.dataset.room;if(rk&&rooms[rk])$('#fullRoomName').textContent=rooms[rk][0]}
  resetFullTransform()
  try{
    const blob=await resolveFullBlob(outfit)
    if(!blob||request!==pendingFull)return
    const nextUrl=URL.createObjectURL(blob)
    const probe=new Image()
    probe.src=nextUrl
    await probe.decode()
    if(request!==pendingFull){URL.revokeObjectURL(nextUrl);return}
    if(fullBlobUrl)URL.revokeObjectURL(fullBlobUrl)
    fullBlobUrl=nextUrl
    fullImg.src=nextUrl
    fullImg.alt=nameForLook(outfit)
    fullImg.classList.remove('loading')
    const saveLink=$('#fullSave')
    saveLink.href=nextUrl
    saveLink.download=people[outfit.person]+'-'+outfit.label+(blob.type==='image/webp'?'.webp':'.png')
    if(wasHidden)sfx.play('ui')
    if(keepVoice)speakInFullView(true)
  }catch{
    if(request!==pendingFull)return
    fullImg.classList.remove('loading')
    if(wasHidden)closeFullView()
    showToast('此服裝全身立繪暫時無法載入，請連線後再試。')
  }
}
function closeFullView(){
  pendingFull++
  clearTimeout(fullTapTimer)
  clearTimeout(fullPureIdleTimer)
  hideFullSub()
  if(fullView.hidden)return
  stopVoices()
  fullView.classList.remove('fullPure','fullPureIdle')
  if($('#fullShowUi'))$('#fullShowUi').hidden=true
  if(fullPreviewRoomKey){fullPreviewRoomKey=null;updateRoom()}
  fullView.hidden=true
  home.classList.remove('fullMode')
  resetFullTransform()
  if(fullBlobUrl){URL.revokeObjectURL(fullBlobUrl);fullBlobUrl=''}
  fullImg.removeAttribute('src')
  sfx.play('close')
  motion()
}
async function stepFullOutfit(dir){
  const cur=outfits.get(data.outfit)
  const list=[...outfits.entries()].filter(([,o])=>o.person===cur.person).map(([id])=>id)
  const idx=list.indexOf(data.outfit)
  if(idx<0)return
  fullPreviewRoomKey=null
  const nextId=list[(idx+dir+list.length)%list.length]
  const ok=await wear(nextId)
  if(ok&&!fullView.hidden){
    openFullView(outfits.get(nextId),true)
  }
}
async function swapFullCharacter(){
  const cur=outfits.get(data.outfit)
  if(!cur)return
  fullPreviewRoomKey=null
  lastPersonOutfit[cur.person]=data.outfit
  const targetPerson=cur.person===0?1:0
  const targetId=outfits.has(lastPersonOutfit[targetPerson])?lastPersonOutfit[targetPerson]:(targetPerson===0?14:21)
  const ok=await wear(targetId)
  if(ok&&!fullView.hidden){
    openFullView(outfits.get(targetId),true)
  }
}
if($('#fullToggle'))$('#fullToggle').onclick=()=>openFullView()
if($('#fullClose'))$('#fullClose').onclick=closeFullView
if($('#fullExit'))$('#fullExit').onclick=closeFullView
if($('#fullPrev'))$('#fullPrev').onclick=()=>stepFullOutfit(-1)
if($('#fullNext'))$('#fullNext').onclick=()=>stepFullOutfit(1)
if($('#fullSwapChar'))$('#fullSwapChar').onclick=swapFullCharacter
if($('#fullRoomBtn'))$('#fullRoomBtn').onclick=cycleFullRoom
if($('#fullHideUi'))$('#fullHideUi').onclick=()=>setFullPure(true)
if($('#fullShowUi'))$('#fullShowUi').onclick=()=>setFullPure(false)
for(const ev of ['pointermove','pointerdown'])fullView?.addEventListener(ev,wakeFullShowUi,{passive:true})
if($('#fullZoomBtn'))$('#fullZoomBtn').onclick=()=>{
  if(fullScale>1.04)resetFullTransform()
  else{fullScale=1.85;fullX=0;fullY=0;applyFullTransform()}
  sfx.play('ui')
}
if(fullStage){
  fullStage.addEventListener('wheel',e=>{
    if(fullView.hidden)return
    e.preventDefault()
    const next=Math.max(1,Math.min(2.6,fullScale*(e.deltaY<0?1.14:.88)))
    fullScale=next
    if(fullScale<=1.01){fullScale=1;fullX=0;fullY=0}
    applyFullTransform()
  },{passive:false})
  fullStage.addEventListener('pointerdown',e=>{
    try{fullStage.setPointerCapture(e.pointerId)}catch{}
    fullPointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fullPointers.size===2){
      clearTimeout(fullTapTimer)
      const pts=[...fullPointers.values()]
      fullPinchStart={dist:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),scale:fullScale}
      fullDrag=null
    }else if(fullPointers.size===1){
      const now=Date.now()
      if(now-lastFullTap<270){
        clearTimeout(fullTapTimer)
        if(fullScale>1.04)resetFullTransform()
        else{fullScale=1.85;fullX=0;fullY=0;applyFullTransform()}
        lastFullTap=0;fullDrag=null;return
      }
      lastFullTap=now
      fullDrag={x:e.clientX,y:e.clientY,ox:fullX,oy:fullY,startX:e.clientX,moved:false}
      if(fullScale>1.02)fullStage.classList.add('dragging')
    }
  })
  fullStage.addEventListener('pointermove',e=>{
    if(!fullPointers.has(e.pointerId))return
    fullPointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fullPointers.size===2&&fullPinchStart){
      const pts=[...fullPointers.values()]
      const dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)
      if(fullPinchStart.dist>10){
        fullScale=Math.max(1,Math.min(2.6,fullPinchStart.scale*(dist/fullPinchStart.dist)))
        if(fullScale<=1.01){fullScale=1;fullX=0;fullY=0}
        applyFullTransform()
      }
    }else if(fullPointers.size===1&&fullDrag){
      const dx=e.clientX-fullDrag.x,dy=e.clientY-fullDrag.y
      if(Math.hypot(dx,dy)>6)fullDrag.moved=true
      if(fullScale>1.02){
        fullX=fullDrag.ox+dx;fullY=fullDrag.oy+dy
        applyFullTransform()
      }
    }
  })
  const endFullPtr=e=>{
    const wasCleanTap=e.type==='pointerup'&&fullPointers.size===1&&fullDrag&&!fullDrag.moved
    if(fullPointers.size===1&&fullDrag&&fullScale<=1.02&&fullDrag.moved){
      const swipeX=e.clientX-fullDrag.startX
      if(Math.abs(swipeX)>54)stepFullOutfit(swipeX<0?1:-1)
    }
    fullPointers.delete(e.pointerId)
    if(fullPointers.size<2)fullPinchStart=null
    if(fullPointers.size===0){
      fullDrag=null;fullStage.classList.remove('dragging')
      if(wasCleanTap){
        clearTimeout(fullTapTimer)
        fullTapTimer=setTimeout(()=>{if(!fullView.hidden&&fullPointers.size===0)speakInFullView(false)},275)
      }
    }
  }
  fullStage.addEventListener('pointerup',endFullPtr)
  fullStage.addEventListener('pointercancel',endFullPtr)
}
async function showFullDress(outfit){return openFullView(outfit)}
function stopPreview(){
  pendingPhoto++
  if(preview.hidden)return
  preview.hidden=true
  $('#saveDress').hidden=true
  $('#saveDress').removeAttribute('href')
  $('#fitPhoto').hidden=false
  $('#endTry').textContent='結束試放'
  photo.alt='試放圖片'
  home.classList.remove('trying')
  if(photo.src&&photo.src.startsWith('blob:'))URL.revokeObjectURL(photo.src)
  photo.removeAttribute('src')
  motion()
}
async function tryPhoto(file){
  if(!file)return
  if(!/^image\/(png|jpeg|webp|avif)$/.test(file.type)){alert('請選擇 PNG、JPG、WebP 或 AVIF 圖片。');return}
  const request=++pendingPhoto,url=URL.createObjectURL(file),probe=new Image()
  probe.src=url
  try{await probe.decode()}catch{URL.revokeObjectURL(url);if(request===pendingPhoto)alert('圖片無法讀取，請換一張試試。');return}
  if(request!==pendingPhoto){URL.revokeObjectURL(url);return}
  stopPreview()
  if(home.classList.contains('zen'))setZen(false)
  if(page>=0)closePanel()
  photo.src=url;photo.classList.remove('cover');$('#fitPhoto').textContent='填滿'
  cancelPress?.();toggleActions(false);stopVoices()
  preview.hidden=false;home.classList.add('trying');motion()
}
$('#tryFile').onchange=e=>{tryPhoto(e.target.files[0]);e.target.value=''}
$('#endTry').onclick=stopPreview
$('#fitPhoto').onclick=e=>{e.target.textContent=photo.classList.toggle('cover')?'完整顯示':'填滿'}
for(const type of ['dragover','drop'])document.addEventListener(type,e=>{
  if(!Array.from(e.dataTransfer.types).includes('Files'))return
  e.preventDefault()
  if(type==='drop')tryPhoto(e.dataTransfer.files[0])
})

function settings(){
  content.innerHTML=
    '<div class="secLabel">畫面與演出</div><div class="groupCard">'+
      '<label class="row">房間光影<select id="setPhase">'+options(['跟隨裝置時間',...phases],data.phase+1)+'</select></label>'+
      '<label class="row">角色動態與特效<input class="switch" id="moving" type="checkbox" '+(data.moving?'checked':'')+'></label>'+
      '<label class="row">滑鼠／視線追蹤<input class="switch" id="gaze" type="checkbox" '+(data.gaze?'checked':'')+'></label>'+
      '<label class="row" id="rubyMotion">胸部物理<select id="physics">'+options(['關閉','自然','加強'],data.rubyPhysics)+'</select></label>'+
      '<label class="row">眨眼與笑眼<input class="switch" id="blink" type="checkbox" '+(data.blink?'checked':'')+'></label>'+
    '</div>'+
    '<div class="secLabel">語音與音效</div><div class="groupCard">'+
      '<label class="row">點擊播放角色語音<input class="switch" id="spoken" type="checkbox" '+(data.spoken?'checked':'')+'></label>'+
      '<label class="row">互動音效（SFX）<input class="switch" id="sfxToggle" type="checkbox" '+(data.sfx?'checked':'')+'></label>'+
      '<label class="row">場景專屬環境音<input class="switch" id="ambToggle" type="checkbox" '+(data.ambience?'checked':'')+'></label>'+
    '</div>'+
    '<div class="secLabel">角色與系統</div><div class="groupCard">'+
      '<label class="row">快速換裝<select id="outfit">'+Array.from(outfits,([id,o])=>'<option value="'+id+'" '+(id===data.outfit?'selected':'')+'>'+esc(nameForLook(o))+'</option>').join('')+'</select></label>'+
      '<label class="row"><span id="roomLabel">背景</span><select id="background"></select></label>'+
      '<label class="row">效能監控（FPS／F3）<input class="switch" id="perfToggle" type="checkbox" '+(data.perfHud?'checked':'')+'></label>'+
    '</div>'+
    '<a class="toolLink" href="voice-tuner.html" target="_blank" rel="noopener">調整雷緹雅語音切段時間</a>'+
    '<p class="note">生活小屋 v65.1 ・ 渲染引擎：<b id="renderer">'+esc($('#actor').dataset.renderer)+'</b>。按 F 查看 14 套完整全身（原畫級超細色線、單擊說話、雙擊放大、可換場景與純享賞圖），按 H 切換純享模式，按 F3 切換 FPS 監控。美穗 8 套服裝／23 句語音、雷緹雅 6 套服裝／24 句語音。</p>'
  $('#setPhase').onchange=e=>{data.phase=Number(e.target.value)-1;save();tick()}
  $('#spoken').onchange=e=>{data.spoken=e.target.checked;if(!data.spoken)stopVoices();$('#speech').setAttribute('aria-label',!data.spoken?'下一句':'點擊播放台詞');save()}
  $('#sfxToggle').onchange=e=>{data.sfx=e.target.checked;if(data.sfx)sfx.play('ui');save()}
  $('#ambToggle').onchange=e=>{data.ambience=e.target.checked;save();ambience.sync()}
  $('#perfToggle').onchange=e=>{data.perfHud=e.target.checked;save();syncPerfHud()}
  $('#blink').onchange=e=>{data.blink=e.target.checked;actor?.blink(data.blink);save()}
  $('#gaze').onchange=e=>{data.gaze=e.target.checked;actor?.setGazeEnabled?.(data.gaze);save()}
  $('#outfit').onchange=e=>wear(Number(e.target.value))
  updateRoom()
  $('#background').onchange=e=>{
    if(roomChoices().length===1)return
    data[roomPreference()]=Number(e.target.value)
    updateRoom();save()
  }
  $('#physics').disabled=!data.moving
  $('#physics').onchange=e=>{data.rubyPhysics=Number(e.target.value);actor?.physics?.(data.rubyPhysics);save()}
  $('#moving').onchange=e=>{data.moving=e.target.checked;$('#physics').disabled=!data.moving;save();motion()}
}

// =========================================================================
// 1. Weather (Open-Meteo: current + apparent temp + min/max + rain% + hourly)
// =========================================================================
const cities=[['臺北',25.04,121.56],['新北',25.01,121.46],['基隆',25.13,121.74],['桃園',24.99,121.3],['新竹',24.8,120.97],['苗栗',24.56,120.82],['臺中',24.15,120.67],['彰化',24.08,120.54],['南投',23.91,120.69],['雲林',23.71,120.54],['嘉義',23.48,120.45],['臺南',22.99,120.2],['高雄',22.63,120.3],['屏東',22.67,120.49],['宜蘭',24.75,121.75],['花蓮',23.98,121.61],['臺東',22.76,121.14],['澎湖',23.57,119.57],['金門',24.43,118.32],['連江',26.16,119.95]]
function wmoText(k){
  return k===0?'晴朗':k===1?'晴時多雲':k===2?'多雲':k===3?'陰天':k<50?'有霧':k<60?'毛毛雨':k<70?'小雨至中雨':k<80?'降雪':k<85?'陣雨':k<90?'陣雪':'雷雨'
}
function wmoIcon(k){
  return k===0?'☀':k<=2?'⛅':k===3?'☁':k<50?'🌫':k<70?'🌧':k<80?'❄':k<85?'🌦':'⛈'
}
function weatherCompanionTip(c,day){
  const person=outfits.get(data.outfit).person
  const rainPct=day.precipitation_probability_max[0]??0
  const raining=c.weather_code>=51||rainPct>=55
  const temp=c.temperature_2m
  let msg
  if(raining){
    msg=person===0?'今天降雨機率偏高，出門前記得帶把摺疊傘喔。':'可能會下雨喔，出門別忘了帶傘，淋濕了我可不管你！'
  }else if(temp>=30){
    msg=person===0?'外面好熱呢，出門記得防曬、多補充水分喔。':'太陽真烈，別逞強喔，記得多喝點冰水降降溫。'
  }else if(temp<=16){
    msg=person===0?'今天氣溫比較涼，出門多加件外套才不會著涼。':'有點冷呢，外套穿暖一點再出門吧。'
  }else{
    msg=person===0?'今天天氣很舒服呢，忙裡偷閒出去走走也不錯喔。':'天氣正好，待會要不要一起出去透透氣？'
  }
  return '<div class="weatherCompanion"><b>✿ '+esc(people[person])+'</b><span>'+esc(msg)+'</span></div>'
}
let latestWeatherSummary=null
function updateLifePill(weatherData){
  if(weatherData&&weatherData.current){
    latestWeatherSummary={
      city:cities[data.city]?.[0]||'臺北',
      icon:wmoIcon(weatherData.current.weather_code),
      temp:Math.round(weatherData.current.temperature_2m)
    }
  }
  const pill=$('#lifePill'),wBtn=$('#lifeWeather'),tBtn=$('#lifeTodo')
  if(!pill||!wBtn||!tBtn)return
  const pendingToday=data.tasks.filter(t=>t.date===today&&!t.done).length
  if(latestWeatherSummary){
    wBtn.textContent=latestWeatherSummary.icon+' '+latestWeatherSummary.city+' '+latestWeatherSummary.temp+'°'
    wBtn.hidden=false
  }else wBtn.hidden=true
  if(pendingToday>0){
    tBtn.textContent='待辦 '+pendingToday
    tBtn.hidden=false
  }else tBtn.hidden=true
  pill.hidden=wBtn.hidden&&tBtn.hidden
}
if($('#lifeWeather'))$('#lifeWeather').onclick=()=>{sfx.play('ui');show(1)}
if($('#lifeTodo'))$('#lifeTodo').onclick=()=>{sfx.play('ui');selected=today;show(3)}
async function prefetchLifeWeather(){
  updateLifePill()
  if(!cities[data.city])data.city=0
  const [,lat,lon]=cities[data.city]
  const localTz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Taipei'
  const key='weather:'+data.city+':'+localTz
  const cached=readPersistedApi()[key]
  if(cached?.value)updateLifePill(cached.value)
  if(!navigator.onLine)return
  const url='https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=2&timezone='+encodeURIComponent(localTz)
  try{
    const {value}=await cachedLoad(key,10*60*1000,()=>fetchWithTimeout(url,8000,'json'),false)
    updateLifePill(value)
  }catch{}
}
setTimeout(prefetchLifeWeather,1200)
async function weather(force=false){
  const n=seq
  content.innerHTML='<div class="feedTop"><label>城市　<select id="citySel">'+options(cities.map(c=>c[0]),data.city)+'</select></label><button class="ghost" id="refreshW">重新整理</button></div><div id="feed" class="note">正在更新天氣…</div>'
  $('#citySel').onchange=e=>{data.city=Number(e.target.value);save();seq++;weather()}
  $('#refreshW').onclick=()=>{seq++;weather(true)}
  if(!cities[data.city])data.city=0
  const [,lat,lon]=cities[data.city]
  // Match forecast hourly timestamps to the browser's local timezone so they align with the house clock.
  const localTz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Taipei'
  const url='https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=2&timezone='+encodeURIComponent(localTz)
  try{
    const {value:d,at,stale}=await cachedLoad('weather:'+data.city+':'+localTz,10*60*1000,()=>fetchWithTimeout(url,8000,'json'),force)
    updateLifePill(d)
    if(n!==seq)return
    const c=d.current,day=d.daily,hr=d.hourly
    const nowHourKey=c.time.slice(0,13)
    const startIdx=Math.max(0,hr.time.findIndex(t=>t.slice(0,13)>=nowHourKey))
    let hrHtml=''
    for(let i=startIdx;i<Math.min(hr.time.length,startIdx+8);i++){
      const hh=hr.time[i].slice(11,16)
      hrHtml+='<div class="hrCard'+(i===startIdx?' now':'')+'"><div>'+(i===startIdx?'現在':esc(hh))+'</div><b>'+num(hr.temperature_2m[i],0)+'°</b><small>☂ '+num(hr.precipitation_probability[i]??0,0)+'%</small></div>'
    }
    const tzNote=localTz==='Asia/Taipei'?'':'（'+esc(localTz)+'）'
    $('#feed').innerHTML=
      (stale?'<div class="marketNotice" role="status">目前無法連線，顯示上次快取資料。</div>':'')+
      '<div class="weatherHero"><div class="big">'+num(c.temperature_2m,1)+'°</div><div class="weatherCond"><b>'+wmoText(c.weather_code)+'</b><div class="note">體感 '+num(c.apparent_temperature,1)+' °C</div></div></div>'+
      weatherCompanionTip(c,day)+
      '<div class="weatherStats">'+
        '<div class="statBox"><small>今日高低溫</small><b>'+num(day.temperature_2m_min[0],0)+'° / '+num(day.temperature_2m_max[0],0)+'°</b></div>'+
        '<div class="statBox"><small>最高降雨率</small><b>'+num(day.precipitation_probability_max[0]??0,0)+'%</b></div>'+
        '<div class="statBox"><small>濕度 / 風速</small><b>'+num(c.relative_humidity_2m,0)+'% · '+num(c.wind_speed_10m,0)+' km/h</b></div>'+
      '</div>'+
      '<div class="secLabel">未來 8 小時預報'+tzNote+'</div><div class="hourly">'+hrHtml+'</div>'+
      '<small>來源 <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> ・ '+(stale?'快取自 ':'更新於 ')+new Date(at).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'})+'</small>'
  }catch(err){
    if(n!==seq)return
    $('#feed').innerHTML='<div class="errBox">'+esc(describeFetchError(err,err?.status))+'</div><button class="primary" id="retryW">重試</button>'
    $('#retryW').onclick=()=>{seq++;weather(true)}
  }
}

// =========================================================================
// 2. Unified Real-time News & Finance News (static JSON via GitHub Actions)
// =========================================================================
const newsTabs=[
  {label:'焦點',feedKind:'daily',feedIdx:0,url:'https://news.google.com/rss?hl=zh-TW&gl=TW&ceid=TW:zh-Hant'},
  {label:'財經',feedKind:'finance',feedIdx:0,url:'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=zh-TW&gl=TW&ceid=TW:zh-Hant'},
  {label:'台股',feedKind:'finance',feedIdx:1,url:'https://news.google.com/rss/search?q=%E5%8F%B0%E8%82%A1+ETF&hl=zh-TW&gl=TW&ceid=TW:zh-Hant'},
  {label:'美股',feedKind:'finance',feedIdx:2,url:'https://news.google.com/rss/search?q=%E7%BE%8E%E8%82%A1+%E8%81%AF%E6%BA%96%E6%9C%83&hl=zh-TW&gl=TW&ceid=TW:zh-Hant'},
  {label:'加密',feedKind:'finance',feedIdx:3,url:'https://news.google.com/rss/search?q=%E6%AF%94%E7%89%B9%E5%B9%A3+%E5%8A%A0%E5%AF%86%E8%B2%A8%E5%B9%A3&hl=zh-TW&gl=TW&ceid=TW:zh-Hant'},
  {label:'科技',feedKind:'daily',feedIdx:1,url:'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=zh-TW&gl=TW&ceid=TW:zh-Hant'},
  {label:'國際',feedKind:'daily',feedIdx:2,url:'https://news.google.com/rss/headlines/section/topic/WORLD?hl=zh-TW&gl=TW&ceid=TW:zh-Hant'},
  {label:'生活',feedKind:'daily',feedIdx:3,url:'https://news.google.com/rss/search?q=%E5%8F%B0%E7%81%A3+%E7%94%9F%E6%B4%BB&hl=zh-TW&gl=TW&ceid=TW:zh-Hant'}
]
let newsTabIndex=0

function splitHeadline(raw){
  const idx=raw.lastIndexOf(' - ')
  return idx>8?{title:raw.slice(0,idx).trim(),src:raw.slice(idx+3).trim()}:{title:raw.trim(),src:''}
}

function parseRssDate(raw){
  if(!raw)return Date.now()
  const s=String(raw).trim()
  // rss2json returns UTC timestamps as "YYYY-MM-DD HH:MM:SS" without timezone (NaN on Safari, +8h drift on Chrome TW).
  const norm=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)?s.replace(' ','T')+'Z':s
  const ts=Date.parse(norm)
  return Number.isFinite(ts)?ts:Date.now()
}
window.__parseRssDate=parseRssDate

const staticFeedOrigins=(location.hostname==='127.0.0.1'||location.hostname==='localhost')
  ?['https://angle810222-debug.github.io/house-k8m4v9r2/public/data/','public/data/']
  :['public/data/']
let staticNewsPromise=null,staticNewsAt=0
let staticQuotesPromise=null,staticQuotesAt=0
async function loadStaticJson(file,force=false){
  const isNews=file==='news.json'
  const age=Date.now()-(isNews?staticNewsAt:staticQuotesAt)
  if(!force&&age<3*60*1000&&(isNews?staticNewsPromise:staticQuotesPromise))return isNews?staticNewsPromise:staticQuotesPromise
  const bust='?t='+Math.floor(Date.now()/60000)
  const task=(async()=>{
    let lastErr=null
    for(const base of staticFeedOrigins){
      try{
        const data=await fetchWithTimeout(base+file+(base.startsWith('http')||force?bust:''),6500,'json')
        if(data&&typeof data==='object')return data
      }catch(e){lastErr=e}
    }
    throw lastErr||Error('無法載入靜態資料')
  })()
  if(isNews){staticNewsPromise=task;staticNewsAt=Date.now()}
  else{staticQuotesPromise=task;staticQuotesAt=Date.now()}
  task.catch(()=>{if(isNews&&staticNewsPromise===task)staticNewsPromise=null;if(!isNews&&staticQuotesPromise===task)staticQuotesPromise=null})
  return task
}

async function fetchRssItems(kind,tabIdx,rssUrl,force=false){
  // Primary: static JSON updated every 30 min by GitHub Actions (zero CORS proxy, zero auth errors).
  try{
    const pack=await loadStaticJson('news.json',force)
    const feed=pack?.feeds?.[kind]?.[tabIdx]
    if(feed&&Array.isArray(feed.items)&&feed.items.length){
      return {items:feed.items,updatedAt:pack.updatedAt||Date.now(),source:'Google 新聞 RSS（定時靜態更新）'}
    }
  }catch{}
  // Silent fallback: single free raw XML proxy (corsproxy.io removed — now requires paid auth).
  const xmlText=await fetchWithTimeout('https://api.allorigins.win/raw?url='+encodeURIComponent(rssUrl),8000,'text')
  const doc=new DOMParser().parseFromString(xmlText,'text/xml')
  const nodes=Array.from(doc.querySelectorAll('item')).slice(0,12)
  if(!nodes.length)throw Error('RSS 無內容')
  return {
    items:nodes.map(node=>{
      const rawTitle=node.querySelector('title')?.textContent||''
      const sp=splitHeadline(rawTitle)
      const src=node.querySelector('source')?.textContent||sp.src||'新聞來源'
      const link=safeUrl(node.querySelector('link')?.textContent||'')
      const ts=parseRssDate(node.querySelector('pubDate')?.textContent||'')
      return {title:sp.title,src,link,ts}
    }),
    updatedAt:Date.now(),
    source:'Google 新聞 RSS'
  }
}

async function newsPanel(force=false){
  const n=seq
  const tabIdx=newsTabIndex
  const cur=newsTabs[tabIdx]||newsTabs[0]
  content.innerHTML=
    '<div class="feedTop"><span class="feedMeta">即時新聞 ・ 含財經與市場快訊</span><button class="ghost" id="refreshN">重新整理</button></div>'+
    '<div class="tabs newsTabs" role="tablist">'+newsTabs.map((t,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===tabIdx)+'">'+esc(t.label)+'</button>').join('')+'</div>'+
    '<div id="feed" class="note">正在讀取即時'+esc(cur.label)+'新聞…</div>'
  content.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{newsTabIndex=Number(b.dataset.tab);sfx.play('ui');seq++;newsPanel()})
  $('#refreshN').onclick=()=>{seq++;newsPanel(true)}
  try{
    const {value:pack,at,stale}=await cachedLoad('news:'+cur.feedKind+':'+cur.feedIdx,5*60*1000,()=>fetchRssItems(cur.feedKind,cur.feedIdx,cur.url,force),force)
    if(n!==seq)return
    const items=Array.isArray(pack)?pack:(pack?.items||[])
    const srcLabel=pack?.source||'Google 新聞 RSS'
    const stamp=stale?at:(pack?.updatedAt||at)
    const list=document.createElement('div')
    list.className='feedList'
    items.forEach(it=>{
      const a=document.createElement('a')
      a.className='newsItem';a.href=safeUrl(it.link);a.target='_blank';a.rel='noopener noreferrer'
      const t=document.createElement('div');t.className='newsTitle';t.textContent=it.title
      const sub=document.createElement('div');sub.className='newsSub'
      sub.innerHTML='<span class="tag">'+esc(it.src)+'</span><span>'+esc(formatAgo(it.ts))+'</span>'
      a.append(t,sub)
      list.append(a)
    })
    const meta=document.createElement('small')
    meta.textContent='來源 '+srcLabel+' ・ '+(stale?'離線快取自 ':'更新於 ')+new Date(stamp).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'})
    const frag=document.createDocumentFragment()
    if(stale){const notice=document.createElement('div');notice.className='marketNotice';notice.setAttribute('role','status');notice.textContent='目前無法連線，顯示上次快取新聞。';frag.append(notice)}
    frag.append(list,meta)
    $('#feed').replaceChildren(frag)
  }catch(err){
    if(n!==seq)return
    const fallbackUrl=cur.url.replace('/rss','').split('?')[0]
    $('#feed').innerHTML='<div class="errBox">'+esc(describeFetchError(err,err?.status))+'</div><div class="bar"><button class="primary" id="retryN">重試</button><a class="ghost" href="'+esc(safeUrl(fallbackUrl))+'" target="_blank" rel="noopener noreferrer">直接開 Google 新聞</a></div>'
    $('#retryN').onclick=()=>{seq++;newsPanel(true)}
  }
}

// =========================================================================
// 3. Real-time US/TW Stocks (Yahoo Finance chart JSON + sparkline + TradingView)
// =========================================================================
let stockMode='indices'
const markets=[
  ['100.DJIA','美國','道瓊工業','^DJI'],
  ['100.SPX','美國','標普 500','^GSPC'],
  // The provider uses 100.NDX for the Nasdaq Composite.
  ['100.NDX','美國','那斯達克綜合','^IXIC'],
  ['100.TWII','台灣','加權指數','^TWII'],
  ['100.KS11','韓國','KOSPI','^KS11'],
  ['1.000001','中國','上證綜合','000001.SS'],
  ['100.SENSEX','印度','SENSEX','^BSESN']
]
const indexTime=new Intl.DateTimeFormat('zh-TW',{
  timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
})
const indexPrice=new Intl.NumberFormat('zh-TW',{minimumFractionDigits:2,maximumFractionDigits:2})
let lastIndexQuotes=new Map()
async function fetchMarketIndices(){
  const url='https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&fields=f2,f3,f4,f12,f13,f14,f18,f124&secids='+markets.map(x=>x[0]).join(',')
  const j=await fetchWithTimeout(url,8000)
  const result=new Map()
  for(const q of Object.values(j?.data?.diff||{})){
    const id=q.f13+'.'+q.f12
    if(!markets.some(row=>row[0]===id)||!Number.isFinite(q.f2)||q.f2<=0||!Number.isFinite(q.f124)||q.f124<=0)continue
    const delta=Number.isFinite(q.f4)?q.f4:Number.isFinite(q.f18)&&q.f18>0?q.f2-q.f18:null
    const pct=Number.isFinite(q.f3)?q.f3:Number.isFinite(delta)&&q.f18>0?delta/q.f18*100:null
    result.set(id,{price:q.f2,delta,pct,stamp:q.f124*1000})
  }
  if(!result.size)throw Error('找不到指數報價')
  return result
}
function drawMarketIndices(feed,quotes){
  const signed=v=>Number.isFinite(v)?(v>0?'+':'')+indexPrice.format(v):'—'
  const rows=markets.map(([id,region,name,yahoo])=>{
    const fresh=quotes.get(id),q=fresh||lastIndexQuotes.get(id)
    if(fresh)lastIndexQuotes.set(id,fresh)
    const cls=q?.pct>0?'up':q?.pct<0?'down':'flat'
    const time=q?(fresh?'':'上次 ')+indexTime.format(q.stamp):'暫無報價'
    return '<a class="marketRow" href="https://finance.yahoo.com/quote/'+encodeURIComponent(yahoo)+'/" target="_blank" rel="noopener noreferrer">'+
      '<span class="marketRegion">'+region+'</span>'+
      '<span class="marketName">'+name+'<small>'+time+'</small></span>'+
      '<span class="marketPrice">'+(q?indexPrice.format(q.price):'—')+'<small>'+signed(q?.delta)+'</small></span>'+
      '<span class="marketMove '+cls+'">'+(Number.isFinite(q?.pct)?signed(q.pct)+'%':'—')+'</span></a>'
  })
  const note=quotes.size===markets.length?'':quotes.size?'部分報價未更新，可點選指數查詢。':'目前無法更新，請重整或點選指數查詢。'
  feed.innerHTML=(note?'<div class="marketNotice" role="status">'+note+'</div>':'')+
    '<div class="marketHead"><span>市場 · 台灣時間</span><span>點數／漲跌</span><span>漲跌幅</span></div>'+
    rows.join('')+'<p class="note">來源為東方財富，報價可能延遲。時間為台灣時間，漲跌與前一交易日收盤比較。點選指數可在 Yahoo 股市查看詳情。</p>'
}
async function showMarketIndices(n,force){
  const feed=$('#feed'),refresh=$('#refreshS')
  refresh.disabled=true
  feed.setAttribute('aria-busy','true')
  feed.textContent='正在取得全球指數…'
  let quotes=new Map()
  try{
    const hit=await cachedLoad('marketIndices',60000,fetchMarketIndices,force)
    quotes=hit.value
  }catch{ /* Keep market links and any previously received prices available. */ }
  if(n!==seq||!feed.isConnected)return
  drawMarketIndices(feed,quotes)
  feed.setAttribute('aria-busy','false')
  refresh.disabled=false
}
function makeSparkSvg(points,isUp){
  if(!points||points.length<2)return ''
  const vals=points.filter(Number.isFinite)
  if(vals.length<2)return ''
  const min=Math.min(...vals),max=Math.max(...vals),span=Math.max(1e-6,max-min)
  const w=64,h=24,p=2
  const pts=vals.map((v,i)=>((i/(vals.length-1))*w).toFixed(1)+','+(h-p-((v-min)/span)*(h-p*2)).toFixed(1)).join(' ')
  const col=isUp?'#ff7e92':'#5ce0ae'
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" aria-hidden="true"><polyline fill="none" stroke="'+col+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="'+pts+'"/></svg>'
}
function toTvSymbol(sym){
  if(sym.endsWith('.TW'))return 'TWSE:'+sym.slice(0,-3)
  if(sym.endsWith('.TWO'))return 'TPEX:'+sym.slice(0,-4)
  return sym
}
async function fetchYahooQuote(sym){
  // Try static quotes snapshot first (zero CORS proxy) for default tickers, then live Yahoo via allorigins.
  const target='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(sym)+'?interval=1d&range=5d'
  let liveErr=null
  try{
    const j=await fetchWithTimeout('https://api.allorigins.win/raw?url='+encodeURIComponent(target),7000,'json')
    const res=j?.chart?.result?.[0]
    const m=res?.meta
    const closes=(res?.indicators?.quote?.[0]?.close||[]).filter(Number.isFinite)
    const price=m?.regularMarketPrice
    if(Number.isFinite(price)){
      const prev=m.chartPreviousClose??m.previousClose??closes[closes.length-2]??price
      const pct=prev?((price-prev)/prev)*100:0
      return {symbol:sym,name:m.shortName||m.longName||sym,price,prev,pct,currency:m.currency||'USD',closes}
    }
  }catch(e){liveErr=e}
  try{
    const pack=await loadStaticJson('quotes.json',false)
    if(pack?.quotes?.[sym])return pack.quotes[sym]
  }catch{}
  throw liveErr||Error('無法取得 '+sym+' 報價')
}

async function stocksPanel(force=false){
  const n=seq
  const tabs=[['indices','全球指數'],['list','自選報價'],['tv','走勢圖']]
  const add='<form class="addTicker" id="addStockForm"><input type="text" id="tickerIn" maxlength="16" placeholder="新增代號（如 MSFT / 006208.TW）"><button class="primary" type="submit">＋ 加入</button></form>'
  content.innerHTML='<div class="tabs stockTabs">'+tabs.map(([mode,title])=>'<button data-smode="'+mode+'" aria-pressed="'+(stockMode===mode)+'">'+title+'</button>').join('')+
    '<button class="ghost" id="refreshS" title="重新整理" aria-label="重新整理報價"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M20 10a8 8 0 1 0-1 6M20 4v6h-6"/></svg></button></div>'+
    (stockMode==='indices'?'':add)+'<div id="feed"></div>'
  content.querySelectorAll('[data-smode]').forEach(b=>b.onclick=()=>{stockMode=b.dataset.smode;content.scrollTop=0;seq++;stocksPanel()})
  $('#refreshS').onclick=()=>{seq++;stocksPanel(true)}
  if(stockMode==='indices')return showMarketIndices(n,force)
  $('#addStockForm').onsubmit=e=>{
    e.preventDefault()
    const sym=$('#tickerIn').value.trim().toUpperCase().replace(/[^A-Z0-9.\-^]/g,'')
    if(!sym)return
    if(!data.stocks.includes(sym)){data.stocks.push(sym);save()}
    $('#tickerIn').value=''
    seq++;stocksPanel(true)
  }

  if(stockMode==='tv'){
    const doc='<!doctype html><html><body style="margin:0;overflow:hidden;background:#170e16"><div class="tradingview-widget-container" style="height:295px"><div class="tradingview-widget-container__widget"></div><script src="https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js" async>'+JSON.stringify({width:'100%',height:'100%',symbolsGroups:[{name:'自選清單',symbols:data.stocks.map(s=>({name:toTvSymbol(s),displayName:s}))}],showSymbolLogo:true,colorTheme:'dark',isTransparent:true,locale:'zh_TW'})+'<\/script></div></body></html>'
    const frame=document.createElement('iframe')
    frame.className='tvFrame';frame.setAttribute('title','TradingView 報價');frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');frame.srcdoc=doc
    const note=document.createElement('small')
    note.textContent='TradingView 嵌入式報價需網際網路連線；如無法顯示請切回「自選報價」。'
    $('#feed').replaceChildren(frame,note)
    return
  }

  const removeStock=sym=>{
    data.stocks=data.stocks.filter(s=>s!==sym)
    if(!data.stocks.length)data.stocks=defaultStocks.slice()
    sfx.play('close');save();seq++;stocksPanel()
  }
  const makeStockChips=(failedSet=new Set())=>{
    const wrap=document.createElement('div')
    wrap.className='stockChips'
    wrap.setAttribute('role','group')
    wrap.setAttribute('aria-label','目前自選代號')
    data.stocks.forEach(sym=>{
      const chip=document.createElement('button')
      chip.type='button'
      chip.className='stockChip'+(failedSet.has(sym)?' isMissing':'')
      chip.setAttribute('aria-label','移除 '+sym)
      chip.innerHTML='<span>'+esc(sym)+'</span><em>×</em>'
      chip.onclick=()=>removeStock(sym)
      wrap.append(chip)
    })
    return wrap
  }

  $('#feed').textContent='正在更新 '+data.stocks.length+' 檔自選報價…'
  try{
    const cacheKey='stocks:'+data.stocks.join(',')
    const {value:quotes,at,stale}=await cachedLoad(cacheKey,2*60*1000,async()=>{
      const settled=await Promise.allSettled(data.stocks.map(fetchYahooQuote))
      const ok=settled.filter(r=>r.status==='fulfilled').map(r=>r.value)
      if(!ok.length){const firstErr=settled.find(r=>r.status==='rejected')?.reason;throw firstErr||Error('全部報價讀取失敗')}
      return ok
    },force)
    if(n!==seq)return
    const okSyms=new Set(quotes.map(q=>q.symbol))
    const failedSyms=new Set(data.stocks.filter(s=>!okSyms.has(s)))
    const list=document.createElement('div')
    list.className='quoteList'
    quotes.forEach(q=>{
      const row=document.createElement('div')
      row.className='quoteRow withDel'
      const curLabel=q.currency==='TWD'?'NT$':q.currency==='USD'?'$':q.currency+' '
      row.innerHTML=
        '<div class="quoteName"><b>'+esc(q.symbol)+'</b><small>'+esc(q.name)+'</small></div>'+
        makeSparkSvg(q.closes,q.pct>=0)+
        '<div class="quoteVal"><b>'+curLabel+num(q.price,2)+'</b>'+chgBadge(q.pct)+'</div>'+
        '<button class="round sm" aria-label="移除 '+esc(q.symbol)+'">×</button>'
      row.querySelector('button').onclick=()=>removeStock(q.symbol)
      list.append(row)
    })
    const meta=document.createElement('small')
    meta.textContent='來源 Yahoo Finance（含 5 日走勢）・ '+(stale?'離線快取自 ':'更新於 ')+new Date(at).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'})+'（台股可輸入如 2330.TW、006208.TW）'
    const frag=document.createDocumentFragment()
    if(stale){const notice=document.createElement('div');notice.className='marketNotice';notice.setAttribute('role','status');notice.textContent='目前無法連線，顯示上次快取報價。';frag.append(notice)}
    if(failedSyms.size){
      const miss=document.createElement('div');miss.className='marketNotice';miss.textContent='以下紅標代號暫無報價，點選可移除：';frag.append(miss,makeStockChips(failedSyms))
    }
    frag.append(list,meta)
    $('#feed').replaceChildren(frag)
  }catch(err){
    if(n!==seq)return
    const frag=document.createDocumentFragment()
    frag.append(makeStockChips(new Set(data.stocks)))
    const box=document.createElement('div')
    box.innerHTML='<div class="errBox">'+esc(describeFetchError(err,err?.status))+'</div><div class="bar"><button class="primary" id="retryS">重試</button><button class="ghost" id="tryTv">改用 TradingView</button></div>'
    frag.append(box)
    $('#feed').replaceChildren(frag)
    $('#retryS').onclick=()=>{seq++;stocksPanel(true)}
    $('#tryTv').onclick=()=>{stockMode='tv';seq++;stocksPanel()}
  }
}

// =========================================================================
// 4. Crypto (CoinGecko + 24h change + Binance public fallback + 60s cache)
// =========================================================================
async function fetchCryptoData(coinIds){
  try{
    const url='https://api.coingecko.com/api/v3/simple/price?ids='+encodeURIComponent(coinIds.join(','))+'&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true'
    const d=await fetchWithTimeout(url,8000,'json')
    const items=coinIds.filter(id=>d[id]).map(id=>({
      id,sym:(coinLabels.get(id)||[id.toUpperCase(),id])[0],
      name:(coinLabels.get(id)||[id.toUpperCase(),id])[1],
      price:d[id].usd,pct:d[id].usd_24h_change,
      ts:(d[id].last_updated_at||Date.now()/1000)*1000
    }))
    if(items.length)return {source:'CoinGecko',items}
  }catch(e){}
  // Automatic fallback: Binance CORS-friendly public ticker API
  const pairs=coinIds.map(id=>binancePair.get(id)).filter(Boolean)
  if(!pairs.length)throw Error('無可查詢幣種')
  const url='https://api.binance.com/api/v3/ticker/24hr?symbols='+encodeURIComponent(JSON.stringify(pairs))
  const arr=await fetchWithTimeout(url,8000,'json')
  const rev=new Map([...binancePair].map(([k,v])=>[v,k]))
  return {
    source:'Binance 備援',
    items:arr.map(t=>{
      const id=rev.get(t.symbol)||t.symbol
      const meta=coinLabels.get(id)||[t.symbol.replace('USDT',''),t.symbol]
      return {id,sym:meta[0],name:meta[1],price:Number(t.lastPrice),pct:Number(t.priceChangePercent),ts:Date.now()}
    })
  }
}

async function cryptoPrices(force=false){
  const n=seq
  const chips=Array.from(coinLabels,([id,[sym]])=>'<button data-coin="'+id+'" aria-pressed="'+data.coins.includes(id)+'">'+sym+'</button>').join('')
  content.innerHTML=
    '<div class="feedTop"><span class="feedMeta">加密貨幣即時報價（USD）</span><button class="ghost" id="refreshC">重新整理</button></div>'+
    '<div class="coinChips" role="group" aria-label="選擇幣種">'+chips+'</div>'+
    '<div id="feed" class="note">正在更新幣價…</div>'
  content.querySelectorAll('[data-coin]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.coin
    if(data.coins.includes(id)){
      if(data.coins.length<=1)return
      data.coins=data.coins.filter(c=>c!==id)
    }else data.coins.push(id)
    sfx.play('ui');save();seq++;cryptoPrices(false)
  })
  $('#refreshC').onclick=()=>{seq++;cryptoPrices(true)}
  try{
    const {value:res,at,stale}=await cachedLoad('crypto:'+data.coins.join(','),60*1000,()=>fetchCryptoData(data.coins),force)
    if(n!==seq)return
    const list=document.createElement('div')
    list.className='quoteList'
    res.items.forEach(c=>{
      const row=document.createElement('div')
      row.className='quoteRow'
      const dec=c.price>=100?0:c.price>=1?2:4
      row.innerHTML=
        '<span class="coinBadge" data-sym="'+esc(c.sym)+'">'+esc(c.sym)+'</span>'+
        '<div class="quoteName"><b>'+esc(c.name)+'</b><small>'+esc(c.sym)+' / USD</small></div>'+
        chgBadge(c.pct)+
        '<div class="quoteVal"><b>$'+num(c.price,dec)+'</b></div>'
      list.append(row)
    })
    const meta=document.createElement('small')
    meta.textContent='來源 '+res.source+' ・ '+(stale?'離線快取自 ':'更新於 ')+new Date(at).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'})+'（快取 60 秒）'
    const frag=document.createDocumentFragment()
    if(stale){const notice=document.createElement('div');notice.className='marketNotice';notice.setAttribute('role','status');notice.textContent='目前無法連線，顯示上次快取幣價。';frag.append(notice)}
    frag.append(list,meta)
    $('#feed').replaceChildren(frag)
  }catch(err){
    if(n!==seq)return
    $('#feed').innerHTML='<div class="errBox">'+esc(describeFetchError(err,err?.status))+'</div><button class="primary" id="retryC">重試</button>'
    $('#retryC').onclick=()=>{seq++;cryptoPrices(true)}
  }
}


if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>console.warn('無法啟用離線快取'))
