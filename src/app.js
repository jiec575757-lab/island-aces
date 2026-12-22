import {planes,regions,pairs,scores,evolutions} from './campaign.js'
import {hangar} from './hangar.js'
import {finale} from './finale.js'
import {drawStudy} from './upgrade-preview.js?v=2.8.0'
import { partNames, radarVisible, wingModes } from './sortie.js'
import { difficulties, fleet } from './siege.js?v=2.8.0'
import { preview, drawContact } from './upgrade-preview.js?v=2.8.0'
import { createScene, DEFAULT_PARAMS } from './scene.js?v=2.8.0'
import { createFlameLayer } from './flame-layer.js'
import { createCombat } from './combat.js?v=2.8.0'
import { upgradeById } from './upgrades.js?v=2.8.0'
import { createPixelHud } from './pixel-hud.js?v=2.8.0'
import { createMobileControls } from './mobile-controls.js?v=1.6.3'
import { createFlightAudio } from './flight-audio.js?v=2.8.0'
import { createWeather } from './weather.js?v=1.6.3'
import { createFlightStick } from './flight-stick.js?v=1.6.3'
import { createFlightLifecycle } from './flight-lifecycle.js'
import { createRewardedAds } from './rewarded-ads.js?v=1.9.0'
import { REWARDED_AD_UNIT_ID } from './taptap-ad-config.js?v=1.9.0'
const $ = id => document.getElementById(id)
const root = $('flight'), world = $('world'), flame = $('flame'), ctx = world.getContext('2d', { alpha: false })
const params = { ...DEFAULT_PARAMS, altitude: 110, jetScale: 0.6, pixelSize: 3, intro: false, flameStyle: 'realistic', afterburner: 1 }
let image = null, scale = 4, hiddenUi = false, paused = false, last = performance.now(), frameCount = 0, fpsMark = last
let flameGpu = null, flameFailed = false
const audio=createFlightAudio()
const rewardedAds=createRewardedAds({adUnitId:REWARDED_AD_UNIT_ID})
let adBusy=false,resumeAfterReward=false
const scene = createScene(params), hint = $('hint'), settings = $('settings'), combatHud = $('combat-hud')
const weather=createWeather($('weather'),value=>{scene.setWeather(value);$('weather-label').textContent=value.name},()=>audio.play('thunder'))
try{const mode=localStorage.getItem('island-aces-weather')||'auto';weather.setMode(mode);$('weather-mode').value=mode}catch{}
const drawPixelHud=createPixelHud($('pixel-hud'))
const keys = new Set(), controls = { turn: 0, climb: 0, boost: false, thrust: 0, stickActive:false,stickTurn:0,stickClimb:0, tiltTurn:0 }
const touchScreen = matchMedia('(pointer: coarse)').matches
if (touchScreen) { root.classList.add('touch'); $('touch-controls').hidden = false; }
scene.setViewportScale(touchScreen ? .62 : 1)
let mobile
$('sound').checked=audio.state.sfx;$('music').checked=audio.state.music;$('volume').value=audio.state.volume*100;$('volume-label').textContent=`${Math.round(audio.state.volume*100)}%`
function playAt(kind,source,level=1){
  const p=scene.telemetry
  const distance=Math.hypot(source.x-p.x,source.y-p.y,source.z-p.z)
  audio.play(kind,{level:level/(1+(distance/350)**2)})
}
root.addEventListener('pointerdown',()=>audio.unlock(),{capture:true})
window.addEventListener('keydown',()=>audio.unlock(),{once:true})
function showMessage(text, duration = 1800) {
  const el = $('message'); el.textContent = text; el.classList.add('visible')
  clearTimeout(showMessage.timer); showMessage.timer = setTimeout(() => el.classList.remove('visible'), duration)
}
function revealHint() { hint.style.opacity = '1'; clearTimeout(revealHint.timer); revealHint.timer = setTimeout(() => { hint.style.opacity = '0' }, 6000) }
let combat
const lifecycle=createFlightLifecycle({onSuspend(){clearInputs();mobile?.reset();setPaused(true);audio.suspend()},onReturn(){last=performance.now();resumeRewardedFlight()}})
// H5 receives tap from its host. Ordinary browsers use the DOM lifecycle only.
lifecycle.attachHost(window.tap)
window.addEventListener('focus',()=>{lifecycle.attachHost(window.tap);if(combat?.state.active)rewardedAds.prepare();if(combat?.state.over)updateReviveButton()})
let policyOpen=false,policyWasPaused=false
function openPrivacy(){if(adBusy)return;policyWasPaused=paused;policyOpen=true;clearInputs();$('privacy-screen').hidden=false;audio.suspend()}
$('privacy-open').addEventListener('click',openPrivacy)
$('privacy-close').addEventListener('click',()=>{policyOpen=false;$('privacy-screen').hidden=true;last=performance.now();if(!policyWasPaused&&!lifecycle.blocked)audio.unlock();root.focus({preventScroll:true})})
combat = createCombat(scene, (event, data) => {
  if(event==='sabotage'||event==='defeated'){
    const unlock=bay.record(data.key||data.id)
    if(event==='sabotage')showMessage(data.text+(unlock?' · 解锁 '+unlock:''),2100)
    else if(unlock)setTimeout(()=>showMessage('战机解锁 · '+unlock),830)
    return
  }
  if(event==='evolved'){audio.play('upgrade');showMessage('进化成功 · '+data.name+' / '+data.style+'流',2100);return}
  if(event==='incoming'){audio.play('incoming');return}
  if(event==='spawn'){queueContact(data);return}
  if (event === 'shot') { audio.play('shot'); return }
  if (event === 'hit') { audio.play(data.shielded?'shield':'hit'); $('damage-flash').classList.add('active'); setTimeout(() => $('damage-flash').classList.remove('active'), 90); return }
  if (event === 'kill') { showMessage(`${data.name} 击破 / +${data.xp} XP`, 800);playAt('kill',data.source,data.heavy?1.35:1);return }
  if (event === 'upgrade') { audio.play('upgrade');clearInputs(); renderUpgrade(); return }
  if(event==='detonate'){playAt('explosion',data);return}
  if(event==='laser'||event==='laser-warning'){audio.play(event);return}
  if(event==='sound'){playAt(data.cue,data.source,data.level);return}
  if(event==='interference'){audio.play(data.active?'jam':'recover');showMessage(data.active?'进入电磁干扰区':'电磁干扰解除',1700);return}
  if (event === 'chosen') { showMessage(`${upgradeById[data.id].name} · Lv.${data.rank}`, 1400); return }
  if (event === 'ability' || event === 'support') { audio.play(data.cue||(event==='support'?'support':'flare'));showMessage(data.text, 1500); return }
  if(event==='wave')return
  if (event === 'over') {
    $('upgrade-screen').hidden=true
    const panel=$('result-screen')
    panel.querySelector('h1').textContent=data.won?'总基地已摧毁 · 胜利':'本次出击结束'
    panel.querySelector('small').textContent=data.won?'VICTORY':'SORTIE COMPLETE'
    if(data.won)audio.play('upgrade')
    $('final-score').textContent = String(data.score).padStart(6, '0')
    $('final-detail').textContent = `击破 ${data.kills} 个目标 · 等级 ${data.level} · 第 ${data.wave} 波 · ${data.difficulty} · 最高纪录 ${data.best}`
    const result=()=>{$('result-screen').hidden=false;updateReviveButton()}
    if(data.won){
      bay.record('win')
      $('final-detail').textContent=regions[data.region].name+' · '+planes[data.plane].name+' · 摧毁设施 '+data.destroyed.length+'/9 · '+$('final-detail').textContent
      finale($('finale'),data.region,k=>audio.play(k),result)
    }else result()
  }
})
const bay=hangar(combat,()=>{setCombat(true);if(touchScreen)mobile.landscape()},clearInputs)
$('hangar-toggle').onclick=()=>{if(!paused)bay.open()}
$('objective').onclick=()=>bay.cycle()
function updateReviveButton(){
  const button=$('ad-revive'),s=combat.state
  button.hidden=s.won||s.revived||!rewardedAds.available
  button.disabled=adBusy
  $('restart').disabled=adBusy;$('free-flight').disabled=adBusy
  button.textContent=adBusy?'广告加载或播放中…':'看广告复活 · '+Math.ceil(s.maxHp/2)+' 生命'
  $('ad-revive-note').hidden=button.hidden
  $('ad-revive-note').textContent='完整观看可复活，本局限一次'
}
function resumeRewardedFlight(){
  if(!resumeAfterReward||lifecycle.blocked||policyOpen||adBusy)return
  resumeAfterReward=false;setPaused(false)
}
async function watchAdToRevive(){
  if(adBusy||!combat.state.over||combat.state.won||combat.state.revived)return
  const run=combat.runId
  adBusy=true;clearInputs();mobile?.reset();updateReviveButton();audio.suspend()
  let status='failed'
  try{status=await rewardedAds.show()}catch{}
  adBusy=false;last=performance.now()
  if(run!==combat.runId||!combat.state.active)return
  if(status==='completed'&&combat.revive(run)){
    $('result-screen').hidden=true;updateCombatHud()
    resumeAfterReward=true;setPaused(true);resumeRewardedFlight()
    showMessage('已复活 / 50 生命 · 短暂保护',1800)
  }else{
    updateReviveButton()
    $('ad-revive-note').hidden=false
    $('ad-revive-note').textContent=status==='cancelled'?'需完整观看才能复活，可重新尝试':status==='unavailable'?'请在 TapTap App 中使用广告复活':'广告暂不可用，可重试或直接重新出击'
  }
}
$('ad-revive').addEventListener('click',watchAdToRevive)
function clearInputs(){keys.clear();for(const k of ['boost','pointerBoost','pointerDown','stickActive'])controls[k]=false;controls.turn=controls.climb=controls.thrust=controls.tiltTurn=controls.stickTurn=controls.stickClimb=0;controls.touchId=undefined;combat?.setFiring(false);scene.setKeys(0,0,false,0);scene.pointerLeave();root.dispatchEvent(new Event('flight-input-reset'));document.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'))}
function renderUpgrade(){
  const s=combat.state;$('upgrade-screen').hidden=!s.selecting;if(!s.selecting)return
  settings.hidden=true;$('pause-screen').hidden=true
  $('upgrade-title').textContent=`等级 ${s.level-s.pending+1} · 选择一项被动`
  const refresh=$('upgrade-refresh');refresh.disabled=s.refreshesRemaining===0;refresh.dataset.remaining=s.refreshesRemaining
  refresh.title=`重置增益 · 本级剩余 ${s.refreshesRemaining} 次`;refresh.setAttribute('aria-label',refresh.title)
  const box=$('upgrade-choices');box.replaceChildren()
  s.choices.forEach(u=>{const b=document.createElement('button');b.className='upgrade-card';b.dataset.upgrade=u.id;b.innerHTML=`<strong>${u.name}</strong><em>${u.rank===1?'Lv.1':`Lv.${u.rank-1} → Lv.${u.rank}`}</em><p>${u.description}</p>`;const pic=preview(u.id);b.prepend(pic)
    const evo=pairs[u.id],other=evo.a===u.id?evo.b:evo.a,ready=s.ranks[other]&&!s.ranks[u.id]
    const note=document.createElement('small');note.className='recipe'
    note.textContent=ready?'立即进化 · '+evo.name:s.evolved.includes(evo.key)?'已进化 · '+evo.name:'配 '+upgradeById[other].name+' → '+evo.name
    if(ready){b.classList.add('ready');drawStudy(pic,'evo'+s.plane+evo.key,s.plane,evo)}
    b.append(note);b.addEventListener('click',()=>selectUpgrade(u.id));box.append(b)})
  box.firstElementChild?.focus({preventScroll:true})
}
function selectUpgrade(id){if(combat.chooseUpgrade(id)){clearInputs();renderUpgrade();updateCombatHud();last=performance.now();if(!combat.state.selecting)root.focus({preventScroll:true})}}
function refreshUpgrades(){if(combat.refreshUpgrades()&&!$('upgrade-refresh').disabled)$('upgrade-refresh').focus({preventScroll:true})}
$('upgrade-refresh').addEventListener('click',refreshUpgrades)
const warning=$('incoming'),statusLine=$('damage-state')
const contacts=[]
let activeContact=null
function queueContact(data){
  const last=contacts.at(-1)||activeContact
  if(last&&last.type===data.type){last.count++;return}
  if(data.type.startsWith('boss')){contacts.unshift({...data,count:1});activeContact=null}
  else contacts.push({...data,count:1})
}
function renderContact(s){
  const box=$('contact')
  if(!activeContact||s.elapsed>=activeContact.until){
    activeContact=contacts.shift()
    box.hidden=!activeContact
    if(!activeContact)return
    activeContact.until=s.elapsed+3.2
    const {type,name,detail}=activeContact
    drawContact($('contact-model'),type,name)
    $('contact-tag').textContent=type==='hq'?'首要目标':type.startsWith('boss')?'首领入场':'敌方增援'
    $('contact-trait').textContent=detail
  }
  const {count,name}=activeContact
  const label=name+(count>1?' ×'+count:'')
  if($('contact-name').textContent!==label)$('contact-name').textContent=label
}
function renderSortie(s){
  const p=scene.telemetry
  $('sortie').hidden=s.over||s.selecting
  renderContact(s)
  const current=combat.installations.find(a=>a.targetId===s.target&&!a.dead)
  const mark=current||combat.targets.find(a=>a.type==='hq'&&!a.dead)
  const tagLine=[s.region===2&&s.elapsed%22>14?'沙暴干扰':'',s.bossActive?s.boss+' '+s.phase+'/3'+(s.linkShield>0?' · 盾 '+Math.ceil(s.linkShield):''):'',current?(current.type==='hq'?'主指挥中心':current.name)+' '+Math.ceil(current.hp):'',s.phaseShield>0?'相位无敌':''].filter(Boolean).join(' ｜ ')
  if($('battle-status').textContent!==tagLine)$('battle-status').textContent=tagLine
  const distance=mark?Math.round(Math.hypot(mark.x-p.x,mark.y-p.y)):0
  const text='总基地 '+Math.ceil(s.baseHp)+'/'+s.baseMax+' · '+distance+'m　'+s.wave+' 波 · '+(s.destroyed.includes('strip1')&&s.destroyed.includes('strip2')?'跑道停飞':'增援 '+Math.ceil(s.countdown)+'s')
  if($('orders').textContent!==text)$('orders').textContent=text
  $('base-bar').style.width=100*s.baseHp/s.baseMax+'%'
  $('waypoint').hidden=!mark
  if(mark)$('waypoint').style.transform='rotate('+(Math.atan2(mark.x-p.x,p.y-mark.y)-p.yaw)+'rad)'
  warning.hidden=!s.threat
  if(s.threat){
    const {distance,urgent,count,bearing}=s.threat
    warning.classList.toggle('urgent',urgent)
    $('approach').style.transform='rotate('+bearing+'rad)'
    $('warning-text').textContent='导弹来袭'+(count>1?' ×'+count:'')+'  '+distance+' m'
    $('edge-alert').style.left=(50+47*Math.sin(bearing))+'%'
    $('edge-alert').style.top=(50-43*Math.cos(bearing))+'%'
    $('edge-alert').style.transform='translate(-50%,-50%) rotate('+bearing+'rad)'
  }
  $('wing-mode').hidden=!s.stats.wingCount
  $('wing-mode').textContent='僚机 · '+wingModes[s.wingMode]+(touchScreen?'':' [V]')
  const issues=Object.entries(s.parts).map(([key,t])=>partNames[key]+' '+Math.ceil(t)+'s')
  if(s.blackout)issues.push('信号丢失')
  else if(s.ew)issues.push('雷达干扰')
  const service=combat.targets.find(a=>a.service&&!a.dead)
  if(service)issues.push((service.type==='tanker'?'加油机 +30 HP ':'救援机 ')+Math.ceil(Math.hypot(service.x-p.x,service.y-p.y))+'m')
  if(s.relay)issues.push('敌方预警')
  const info=issues.join('  /  ')
  if(statusLine.textContent!==info)statusLine.textContent=info
}
function updateCombatHud(){
  const s=combat.state;if(!s.active)return
  drawPixelHud({...s,speed:scene.telemetry.speed})
  renderSortie(s)
  const entries=Object.entries(s.ranks),signature=JSON.stringify([entries,s.suppressed])
  if(updateCombatHud.signature!==signature){
    updateCombatHud.signature=signature
    $('passive-count').textContent=entries.reduce((n,[,v])=>n+v,0)
    const list=$('passive-list');list.replaceChildren()
    for(const [id,n] of entries){
      const disabled=s.suppressed.includes(id),row=document.createElement('div')
      row.classList.toggle('disabled',disabled)
      row.title=upgradeById[id].description
      row.textContent=`${upgradeById[id].name} · ${n}${disabled?' / 失效':''}`
      list.append(row)
    }
    for(const e of evolutions.filter(e=>s.evolved.includes(e.key))){const row=document.createElement('div');row.style.color='#66ead8';row.textContent='◆ '+e.name;list.prepend(row)}
    if(!entries.length)list.textContent='尚未获得被动'
  }
  $('radar-label').textContent=s.blackout?'NO SIGNAL':s.jammed?`干扰 / ${s.suppressed.length} 种增益失效`:`RADAR / ${s.radarRange} M`
}
const presetValues = {
  reference: { speed: 92, boost: 1.8, agility: 1.25, bank: 52, altitude: 110, ceiling: 300, clearance: 7, wingmen: 0, spread: 1, jetScale: .6, pixelSize: 3, cameraFollow: .6, chaseDistance: 2.6, chaseAngle: 12, transition: 1.4, timeOfDay: 'day', land: .33, clouds: .45, seed: 7, afterburner: 1, flameStyle: 'realistic', trails: true, shadow: true, intro: false, followPointer: true, invertY: true, view: 'top', bodyColor: '#545969', accentColor: '#f0580e', canopyColor: '#1e8ca0' },
  sunset: { timeOfDay: 'sunset', land: .27, clouds: .35, seed: 89, bodyColor: '#777064', accentColor: '#f48a45', canopyColor: '#2b9da6' },
  night: { timeOfDay: 'night', land: .4, clouds: .6, seed: 231, bodyColor: '#454d64', accentColor: '#ee5d35', canopyColor: '#29bac5', trails: true },
}
function paintSettings() {
  for (const input of settings.querySelectorAll('[data-param]')) {
    const name = input.dataset.param, value = params[name]
    if (input.type === 'checkbox') input.checked = !!value
    else input.value = String(value)
  }
  updateOutputs()
}
function updateOutputs() {
  for (const output of settings.querySelectorAll('[data-value]')) {
    const v = Number(params[output.dataset.value]); output.value = v < 10 && !Number.isInteger(v) ? v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '') : String(v)
    output.textContent = output.value
  }
}
function applyPreset(name) {
  Object.assign(params, presetValues[name]); scene.setParams(params); paintSettings(); layout(); setViewLabel()
  settings.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('selected', b.dataset.preset === name))
  if (name === 'reference') showMessage('已恢复原版飞行参数')
  else showMessage(name === 'sunset' ? '落日巡航涂装已载入' : '夜间编队涂装已载入')
}
settings.addEventListener('input', event => {
  const input = event.target.closest('[data-param]'); if (!input) return
  params[input.dataset.param] = input.type === 'checkbox' ? input.checked : input.type === 'range' || input.type === 'number' ? Number(input.value) : input.value
  scene.setParams(params); updateOutputs()
  if (input.dataset.param === 'pixelSize') layout()
  if (input.dataset.param === 'view') { setViewLabel(); revealHint() }
  settings.querySelectorAll('[data-preset]').forEach(b => b.classList.remove('selected'))
})
settings.addEventListener('change', event => { if (event.target.matches('[data-param="seed"],[data-param="land"]')) showMessage('正在生成新的海岛地形…') })
settings.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => applyPreset(b.dataset.preset)))
paintSettings()
function layout() {
  const cw = root.clientWidth, ch = root.clientHeight
  if (!cw || !ch) return
  const px = touchScreen?Math.max(2,Math.round(params.pixelSize)-1):Math.round(params.pixelSize || Math.min(12, Math.max(2, Math.sqrt(cw * ch / 100000))))
  const lw = Math.ceil(cw / px), lh = Math.ceil(ch / px)
  if (world.width !== lw || world.height !== lh) { world.width = lw; world.height = lh; scene.resize(lw, lh); image = null }
  world.style.width = `${lw * px}px`; world.style.height = `${lh * px}px`
  world.style.left = `${Math.round((cw - lw * px) / 2)}px`; world.style.top = `${Math.round((ch - lh * px) / 2)}px`
  const weatherCanvas=$('weather');if(weatherCanvas.width!==lw||weatherCanvas.height!==lh){weatherCanvas.width=lw;weatherCanvas.height=lh}weatherCanvas.style.cssText=world.style.cssText
  const dpr = Math.min(2, devicePixelRatio || 1), fw = Math.round(lw * px * dpr), fh = Math.round(lh * px * dpr)
  if (flame.width !== fw || flame.height !== fh) { flame.width = fw; flame.height = fh }
  flame.style.width = world.style.width; flame.style.height = world.style.height; flame.style.left = world.style.left; flame.style.top = world.style.top
  scale = px
}
new ResizeObserver(layout).observe(root); layout()
function drawRadar() {
  const canvas = $('radar'), c = canvas.getContext('2d'), s = combat.state
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.strokeStyle = 'rgba(190,229,214,.28)'; c.lineWidth = 1
  c.beginPath(); c.arc(56,56,50,0,Math.PI*2); c.moveTo(6,56); c.lineTo(106,56); c.moveTo(56,6); c.lineTo(56,106); c.moveTo(21,21); c.lineTo(91,91); c.moveTo(91,21); c.lineTo(21,91); c.stroke()
  c.fillStyle = '#d8efd9'; c.beginPath(); c.moveTo(56,46); c.lineTo(62,62); c.lineTo(56,59); c.lineTo(50,62); c.fill()
  const p = scene.telemetry, co = Math.cos(p.yaw), si = Math.sin(p.yaw)
  const range=s.radarRange,scale=48/range
  c.save();c.beginPath();c.arc(56,56,50,0,Math.PI*2);c.clip()
  c.setLineDash([2,3]);c.strokeStyle='rgba(255,175,98,.48)';c.beginPath()
  for(const a of [...combat.targets,...combat.installations.filter(a=>a.type==='boss')]){
    if(!a.zone||!radarVisible(a,s))continue
    const dx=a.zone.x-p.x,dy=a.zone.y-p.y
    if(Math.hypot(dx,dy)>range+a.zone.radius)continue
    const x=56+(dx*co+dy*si)*scale,y=56+(-dx*si+dy*co)*scale,r=a.zone.radius*scale
    c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)
  }
  c.stroke()
  c.setLineDash([]);c.strokeStyle='#d28be9';c.beginPath()
  for(const a of [...combat.targets,...combat.installations.filter(a=>a.type==='boss')]){
    if(!a.jamRadius||!radarVisible(a,s))continue
    const dx=a.x-p.x,dy=a.y-p.y,x=56+(dx*co+dy*si)*scale,y=56+(-dx*si+dy*co)*scale,r=a.jamRadius*scale
    c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)
  }
  if(s.threat){
    const x=56+Math.sin(s.threat.bearing)*43,y=56-Math.cos(s.threat.bearing)*43
    c.setLineDash([]);c.stroke();c.beginPath();c.strokeStyle='#ff6144';c.moveTo(56,56);c.lineTo(x,y);c.stroke()
    c.fillStyle='#ffeb9a';c.fillRect(x-2,y-2,5,5)
  }
  c.stroke();c.restore()
  if(s.blackout){
    c.fillStyle='#9cb6c959'
    for(let i=0;i<10;i++)c.fillRect(25+14*Math.sin(s.elapsed*30+i),18+9*i,55,2)
  }
  for(const g of s.ghosts||[]){
    c.fillStyle='#ff795f'
    c.fillRect(54+Math.sin(g.angle)*g.r,54+Math.cos(g.angle)*g.r,4,4)
  }
  for (const a of [...combat.targets,...combat.installations.filter(a=>a.type==='boss')]) { if(!radarVisible(a,s))continue;const dx=a.x-p.x,dy=a.y-p.y,px=(dx*co+dy*si)*scale,py=(-dx*si+dy*co)*scale;if(Math.hypot(dx,dy)>range||a.dead)continue;c.fillStyle=!a.hostile?'#73e8e3':a.jamRadius?'#d28be9':a.elite?'#ffce62':'#ff6c52';const r=a.ground||a.marine?3:2;c.fillRect(Math.round(56+px)-r,Math.round(56+py)-r,r*2,r*2);if(a.priority){c.strokeStyle='#fff6b8';c.strokeRect(51+px,51+py,10,10)} }
}
function tick(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now
  const cs=combat.state
  audio.step({...scene.telemetry,combat:cs.active,score:cs.active&&cs.bossActive?scores[cs.region]:null,phase:cs.phase,stage:cs.region,paused:bay.shown||paused||adBusy||combat.state.selecting||combat.state.over||lifecycle.blocked||policyOpen})
  if (bay.shown || paused || adBusy || lifecycle.blocked || policyOpen || combat.state.selecting || combat.state.over) return
  let turn = 0, climb = 0, boost = false
  for (const key of keys) {
    if (key === 'ArrowLeft' || key === 'KeyA') turn--
    if (key === 'ArrowRight' || key === 'KeyD') turn++
    if (key === 'ArrowUp' || key === 'KeyW') climb++
    if (key === 'ArrowDown' || key === 'KeyS') climb--
    if (key === 'ShiftLeft' || key === 'ShiftRight' || controls.boost) boost = true
  }
  if (controls.boost || controls.pointerBoost) boost = true
  const touchTurn=controls.stickActive?controls.stickTurn:mobile?.turn||0
  const touchClimb=(controls.stickClimb||0)*(params.invertY?-1:1)
  scene.setKeys(turn + controls.turn + touchTurn, climb + controls.climb+touchClimb, boost, controls.thrust)
  scene.step(dt); combat.setWeather(weather.state.current,weather.state.flash>0);combat.step(dt)
  weather.step(dt);weather.render()
  const state = combat.state
  const t = scene.telemetry
  $('altitude').textContent = String(Math.round(t.z)).padStart(3, '0')
  $('speed').textContent = String(Math.round(t.speed)).padStart(3, '0')
  $('thrust-label').textContent = t.boost > .55 ? 'BOOST' : 'CRUISE'
  if (state.active) {
    updateCombatHud()
    if (frameCount % 8 === 0) drawRadar()
  }
  const bytes = scene.render()
  if (!image) image = new ImageData(bytes, world.width, world.height)
  ctx.putImageData(image, 0, 0)
  if(state.active&&(state.region===2&&state.elapsed%22>14||state.region===3)){
    const sand=state.region===2,w=world.width,h=world.height,t=state.elapsed
    ctx.save()
    if(sand){ctx.fillStyle='rgba(221,142,48,'+Math.min(.23,(t%22-14)*.16,(22-t%22)*.16)+')';ctx.fillRect(0,0,w,h)}
    for(let k=0;k<(sand?180:90);k++){
      const x=(k*83.7+t*(sand?230:18)*(1+k%5/5))%w,y=(k*57.4+t*(sand?12:24)+Math.sin(k+t)*4+h)%h
      ctx.fillStyle=sand?'#ffdaa252':k%7?'#29233291':'#ffbb51'
      ctx.fillRect(x|0,y|0,sand?2+k%9:1+k%2,1)
    }
    ctx.restore()
  }
  const flames = scene.flames
  if (flames.count && !flameGpu && !flameFailed) {
    flameGpu = createFlameLayer(flame)
    if (!flameGpu) { flameFailed = true; params.flameStyle = 'pixel'; scene.setParams(params) }
  }
  flameGpu?.draw(flames.count, flames.data, flame.width / world.width, now / 1000)
  frameCount++
  if (now - fpsMark > 1000) {
    const fps = Math.round(frameCount * 1000 / (now - fpsMark)); $('performance').textContent = `${fps} FPS · ${world.width}×${world.height} 像素渲染`
    frameCount = 0; fpsMark = now
  }
}
function setViewLabel() {
  const index = params.view === 'top' ? 0 : params.view === 'chase' ? 1 : 2
  $('view-label').textContent = ['俯视', '追尾', '驾驶舱'][index]
  $('view-index').textContent = `${index + 1}/3`
  $('view-toggle').title = `空格切换镜头 · ${$('view-label').textContent}`
  document.querySelector('[data-param="view"]').value = params.view
}
function toggleView() {
  const views = ['top', 'chase', 'cockpit']; params.view = views[(views.indexOf(params.view) + 1) % views.length]
  scene.setParams(params); setViewLabel(); revealHint()
}
setViewLabel()
const difficulty=$('difficulty')
try{const saved=localStorage.getItem('aces-strength');if(difficulties[saved])difficulty.value=saved}catch{}
function showDifficulty(){
  const d=difficulties[difficulty.value]
  $('difficulty-info').textContent='总基地 '+d.hp+' HP · 开局 '+d.initial+' 架 · 每 '+d.interval+' 秒增援 · 最多 '+d.cap+' 架敌机、'+fleet.types.length+' 艘舰船 · 受伤倍率 '+Math.round(d.damage*100)+'%'
}
showDifficulty()
difficulty.addEventListener('change',()=>{showDifficulty();try{localStorage.setItem('aces-strength',difficulty.value)}catch{}})
$('wing-mode').addEventListener('click',()=>{combat.cycleWing();root.focus({preventScroll:true})})
function setCombat(value) {
  if(adBusy)return
  resumeAfterReward=false
  clearInputs();$('upgrade-screen').hidden=true
  if (value && !combat.state.active) {
    params.view='chase';scene.setParams(params);setViewLabel()
    clearTimeout(showMessage.timer);$('message').classList.remove('visible')
    contacts.length=0;activeContact=null;combat.start(difficulty.value,bay.plane,bay.map,bay.kit)
    if(bay.map===7)weather.setMode('storm')
    $('hangar-toggle').textContent='选目标'; combatHud.hidden = false; $('radar-wrap').hidden = false;root.classList.add('in-combat')
    rewardedAds.prepare()
    $('mode-label').textContent = '海岛飞行队 / 空战'; $('combat-toggle').innerHTML = '退出空战 <span>C</span>'
    $('passive-panel').hidden=false;updateCombatHud()
    hint.textContent = root.classList.contains('touch') ? '自动开火 · 左摇杆后拉爬升 / 前推下降 · 按住右侧加速' : '自动开火 · 右键 / Shift 加速'
    revealHint(); $('result-screen').hidden = true
  } else if (!value && combat.state.active) {
    $('hangar-toggle').textContent='机库选图';weather.setMode($('weather-mode').value)
    combat.stop(); combatHud.hidden = true; $('radar-wrap').hidden = true; $('result-screen').hidden = true;root.classList.remove('in-combat')
    $('passive-panel').hidden=true
    $('mode-label').textContent = '海岛飞行队 / 自由飞行'; $('combat-toggle').innerHTML = '开始空战 <span>C</span>'
    hint.textContent = root.classList.contains('touch') ? '左摇杆：后拉爬升 / 前推下降 · 按住右侧加速' : '移动鼠标转向 · 长按加速 · 空格切换视角'; revealHint(); showMessage('返回自由飞行')
  }
  root.focus({preventScroll:true})
}
$('combat-toggle').addEventListener('click', () => {setCombat(!combat.state.active);if(touchScreen)mobile.landscape()})
$('view-toggle').addEventListener('click', toggleView)
$('settings-toggle').addEventListener('click', () => { settings.hidden = false })
$('settings-close').addEventListener('click', () => { settings.hidden = true; root.focus({preventScroll:true}) })
$('reset-settings').addEventListener('click', () => applyPreset('reference'))
$('fullscreen-toggle').addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.())
$('sound').addEventListener('change',e=>{audio.configure({sfx:e.target.checked});audio.unlock();if(e.target.checked)audio.play('hit')})
$('music').addEventListener('change',e=>{audio.configure({music:e.target.checked});audio.unlock()})
$('volume').addEventListener('input',e=>{audio.configure({volume:Number(e.target.value)/100});$('volume-label').textContent=`${e.target.value}%`})
$('weather-mode').addEventListener('change',e=>{weather.setMode(e.target.value);try{localStorage.setItem('island-aces-weather',e.target.value)}catch{}})
$('pause-toggle').addEventListener('click', () => setPaused(!paused))
$('resume').addEventListener('click', () => setPaused(false))
$('pause-settings').addEventListener('click', () => { $('pause-screen').hidden = true; settings.hidden = false })
$('restart').addEventListener('click', () => {if(adBusy)return; $('result-screen').hidden = true; combat.stop(); setCombat(true); setPaused(false) })
$('free-flight').addEventListener('click', () => {if(adBusy)return; setCombat(false); setPaused(false) })
function setPaused(value) { if(!combat||combat.state.selecting||combat.state.over)return;paused=value;$('pause-screen').hidden=!value;$('pause-toggle').textContent=value?'▶':'Ⅱ';if(value){clearInputs();audio.suspend()}else{last=performance.now();audio.unlock();root.focus({preventScroll:true})} }
const FLY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ShiftLeft: 'boost', ShiftRight: 'boost' }
window.addEventListener('keydown', e => {
  if(!$('finale').hidden){if(['Enter','Escape','Space'].includes(e.code))$('finale').click();e.preventDefault();return}
  if(bay.shown){if(e.code==='Escape'||e.code==='KeyG')bay.close();return}
  if(adBusy){e.preventDefault();return}
  if(policyOpen){if(e.code==='Escape')$('privacy-close').click();return}
  if(combat.state.selecting){if(e.repeat||(e.code!=='Tab'&&e.code!=='Enter'))e.preventDefault();if(e.code==='KeyR'&&!e.repeat)refreshUpgrades();if(['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(e.code)&&!e.repeat){const u=combat.state.choices[Number(e.code.slice(-1))-1];if(u)selectUpgrade(u.id)}return}
  if (e.target.closest('input,select,a')) return
  if (e.code === 'Escape' && !settings.hidden) { settings.hidden = true; root.focus({preventScroll:true}); return }
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)) e.preventDefault()
  if (e.repeat) return
  if(e.code==='KeyG'&&!paused)bay.open()
  else if(e.code==='KeyT')bay.cycle()
  else if (e.code === 'Space') toggleView()
  else if (e.code === 'KeyV') combat.cycleWing()
  else if (e.code === 'KeyC') setCombat(!combat.state.active)
  else if (e.code === 'KeyP' || e.code === 'Escape') setPaused(!paused)
  else if (e.code === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.()
  else if (e.code === 'KeyH') { hiddenUi = !hiddenUi; root.classList.toggle('ui-hidden', hiddenUi) }
  else if (e.code === 'Enter' && combat.state.over) $('restart').click()
  if (FLY[e.code]) keys.add(e.code)
  revealHint()
})
window.addEventListener('keyup', e => {
  keys.delete(e.code)
})
function pointerPosition(e) {const p=mobile.coordinates(e.clientX,e.clientY);scene.pointerMove((p.x-parseFloat(world.style.left||0))/scale,(p.y-parseFloat(world.style.top||0))/scale)}
root.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') root.focus({preventScroll:true}) })
root.addEventListener('pointermove', e => {
  if (bay.shown || e.target.closest('.ui') || paused || lifecycle.blocked || policyOpen || combat.state.selecting || combat.state.over) return
  pointerPosition(e)
})
root.addEventListener('pointerdown', e => {
  if (bay.shown || e.target.closest('.ui') || paused || combat.state.selecting || combat.state.over) return
  pointerPosition(e); root.focus({preventScroll:true})
  if (e.pointerType === 'touch') {
    if(!root.classList.contains('touch')){root.classList.add('touch');scene.setViewportScale(.62);mobile.layout();pointerPosition(e)}
    $('touch-controls').hidden = false
    if (controls.touchId !== undefined) return
    controls.touchId=e.pointerId; controls.downX=e.clientX; controls.downY=e.clientY; controls.pointerDown=true; controls.dragged=false; controls.downAt=performance.now()
    try { root.setPointerCapture(e.pointerId) } catch {}
  } else {
    controls.pointerDown=true; controls.downX=e.clientX; controls.downY=e.clientY; controls.downAt=performance.now(); controls.dragged=false
    if (e.button === 0 && !combat.state.active) scene.press()
    if (e.button === 2) controls.pointerBoost=true
    try { root.setPointerCapture(e.pointerId) } catch {}
  }
})
root.addEventListener('pointerup', e => {
  if(e.target.closest('.ui')&&!controls.pointerDown)return
  if (e.pointerType === 'touch' && controls.touchId !== e.pointerId) return
  if (e.pointerType !== 'touch') {if(e.button===0&&!combat.state.active)scene.release();if(e.button===2)controls.pointerBoost=false}
  controls.pointerDown=false; controls.touchId=undefined
  if (e.pointerType === 'touch') scene.pointerLeave()
})
root.addEventListener('pointercancel', () => {clearInputs();controls.touchId=undefined})
root.addEventListener('contextmenu', e => e.preventDefault())
function holdButton(id, onDown, onUp) {
  const button=$(id); let held=null
  const release=e=>{e.stopPropagation();if(held===null||(e.pointerId!==undefined&&e.pointerId!==held))return;held=null;onUp();button.classList.remove('pressed');try{button.releasePointerCapture(e.pointerId)}catch{};root.focus({preventScroll:true})}
  button.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(paused||combat.state.selecting||combat.state.over||held!==null)return;held=e.pointerId;scene.pointerLeave();button.classList.add('pressed');try{button.setPointerCapture(e.pointerId)}catch{};onDown()})
  button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release)
  root.addEventListener('flight-input-reset',()=>{held=null;button.classList.remove('pressed')})
}
holdButton('touch-boost',()=>{controls.boost=true;keys.add('TouchBoost')},()=>{controls.boost=false;keys.delete('TouchBoost')})
createFlightStick($('flight-stick'),root,controls,()=>!paused&&!combat.state.selecting&&!combat.state.over,()=>scene.pointerLeave())
const padKind = id => /054c|dualsense|dualshock|playstation/i.test(id) ? 'PlayStation' : '手柄'
let padName = ''
function gamepadStep() {
  if(paused||lifecycle.blocked||policyOpen||combat.state.selecting||combat.state.over)return
  let pad
  try { pad = [...navigator.getGamepads()].find(g => g?.connected && g.axes?.length>=2) } catch { return }
  if (!pad) { controls.turn=controls.climb=controls.thrust=0;padName=''; return }
  const dead = x => Math.abs(x)<.16 ? 0 : Math.sign(x)*(Math.abs(x)-.16)/.84
  controls.turn=dead(pad.axes[0]); controls.climb=-dead(pad.axes[1]); controls.thrust=pad.buttons[7]?.value||0
  const pressed = i => !!pad.buttons[i]?.pressed
  if (pressed(3) && !controls.padView) toggleView()
  controls.padView=pressed(3)
  if (padName !== padKind(pad.id)) {padName=padKind(pad.id);showMessage(`${padName} 已连接`,1100)}
}
const originalTick = tick
mobile=createMobileControls(root,controls,clearInputs)
// Sample gamepads continuously; animation remains driven by the same frame clock.
const tickWithPad = now => { gamepadStep(); originalTick(now); requestAnimationFrame(tickWithPad) }
requestAnimationFrame(tickWithPad)
const splash = $('boot'), canvasTimer = setInterval(() => {
  if (world.width > 0 && world.height > 0) { clearInterval(canvasTimer); splash.style.opacity='0'; setTimeout(()=>splash.remove(),480); root.focus({preventScroll:true}) }
}, 100)
flame.addEventListener('webglcontextlost', e => { e.preventDefault(); flameGpu = null; flameFailed = true; params.flameStyle = 'pixel'; scene.setParams(params); paintSettings() })
if (new URLSearchParams(location.search).has('inspect')) {
  window.flightLab = { bay,scene, combat, params, setCombat, setPaused, applyPreset, controls, keys,audio,weather,
    get paused() { return paused }, snapshot() { return { ...scene.telemetry, combat: combat.state, width: world.width, height: world.height } } }
}
if (touchScreen) hint.textContent = '左摇杆：后拉爬升 / 前推下降 · 按住右侧加速'
if(new URLSearchParams(location.search).has('record'))import('./gameplay-recorder.js').then(({installGameplayRecorder})=>installGameplayRecorder({root,audio,start:()=>setCombat(true),combat,params}))
