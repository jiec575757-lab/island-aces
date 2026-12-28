import {contactLabels} from './contact-labels.js?v=4.0.0'
import {qualities,perkPrice} from './upgrades.js'
import {commandPost} from './command-post.js'
import {unlockLevel,amplified} from './specials.js'
import {command} from './menu.js'
import {career} from './career.js'
import {skills} from './specials.js'
import {planes,regions,pairs,scores,evolutions} from './campaign.js'
import {bridge} from './bridge.js'
import {hangar} from './hangar.js?v=4.0.0'
import {finale} from './finale.js?v=4.0.0'
import {drawStudy} from './upgrade-preview.js?v=4.0.0'
import {drawMap,gridName} from './navigation.js'
import { partNames, wingModes } from './sortie.js'
import { difficulties, fleet } from './siege.js?v=4.0.0'
import { preview, drawContact } from './upgrade-preview.js?v=4.0.0'
import { createScene, DEFAULT_PARAMS } from './scene.js?v=4.0.0'
import { createFlameLayer } from './flame-layer.js'
import { createCombat } from './combat.js?v=4.0.0'
import { upgradeById } from './upgrades.js?v=4.0.0'
import { createPixelHud } from './pixel-hud.js?v=4.0.0'
import { createMobileControls } from './mobile-controls.js?v=1.6.3'
import { createFlightAudio } from './flight-audio.js?v=4.0.0'
import { createWeather } from './weather.js?v=1.6.3'
import { createFlightStick } from './flight-stick.js?v=1.6.3'
import { createFlightLifecycle } from './flight-lifecycle.js'
import { createRewardedAds } from './rewarded-ads.js?v=1.9.0'
import { REWARDED_AD_UNIT_ID } from './taptap-ad-config.js?v=1.9.0'
const $ = id => document.getElementById(id)
const root = $('flight'), world = $('world'), flame = $('flame'), ctx = world.getContext('2d', { alpha: false })
const params = { ...DEFAULT_PARAMS, levelTop:true, altitude: 110, jetScale: 0.6, pixelSize: 3, intro: false, flameStyle: 'realistic', afterburner: 1 }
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
let lastGold=0,creditTotal=0,creditKind=''
function creditFlash({value,guard}){
  const host=$('open-store'),now=performance.now()
  const label=guard?'守军':'击破'
  creditTotal=now-lastGold<520&&label===creditKind?creditTotal+value:value
  creditKind=label;lastGold=now
  host.querySelector('.gold-pop')?.remove()
  const item=document.createElement('span')
  item.className='gold-pop'
  item.textContent=label+'  +'+creditTotal
  for(let i=0;i<5;i++){
    const coin=document.createElement('i')
    coin.style.setProperty('--x',(i-2)*18+'px')
    coin.style.setProperty('--y',52+Math.abs(2-i)*9+'px')
    coin.style.animationDelay=(i*.045)+'s'
    item.append(coin)
  }
  host.append(item)
  item.onanimationend=e=>{if(e.target===item)item.remove()}
  $('wallet-now').animate([{color:'#fff8b6',transform:'scale(1.2)'},{transform:'scale(1)'}],320)
  audio.play('coin',{level:guard?.72:1})
}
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
let combat,menu,post
const account=career()
const lifecycle=createFlightLifecycle({onSuspend(){clearInputs();mobile?.reset();if(!menu?.visible&&!post?.visible)setPaused(true);audio.suspend()},onReturn(){last=performance.now();resumeRewardedFlight()}})
// H5 receives tap from its host. Ordinary browsers use the DOM lifecycle only.
lifecycle.attachHost(window.tap)
window.addEventListener('focus',()=>{lifecycle.attachHost(window.tap);if(combat?.state.active)rewardedAds.prepare();if(combat?.state.over)updateReviveButton()})
let policyOpen=false,policyWasPaused=false
function openPrivacy(){if(adBusy)return;policyWasPaused=paused;policyOpen=true;clearInputs();$('privacy-screen').hidden=false;audio.suspend()}
$('privacy-open').addEventListener('click',openPrivacy)
$('privacy-close').addEventListener('click',()=>{policyOpen=false;$('privacy-screen').hidden=true;last=performance.now();if(!menu.visible&&!policyWasPaused&&!lifecycle.blocked)audio.unlock();root.focus({preventScroll:true})})
combat = createCombat(scene, (event, data) => {
  if(event==='sabotage'||event==='defeated'){
    const unlock=''
    if(event==='sabotage')showMessage(data.text+(unlock?' · 解锁 '+unlock:''),2100)
    else if(unlock)setTimeout(()=>showMessage('战机解锁 · '+unlock),830)
    return
  }
  if(event==='collision'){if(!data.lethal)showMessage('撞击'+data.name+' · 生命 −30%',1500);return}
  if(event==='evolved'){audio.play('upgrade');showMessage('进化成功 · '+data.name+' / '+data.style+'流',2100);return}
  if(event==='incoming'){audio.play('incoming');return}
  if(event==='spawn'){queueContact(data);return}
  if (event === 'shot') { audio.play('shot'); return }
  if (event === 'hit') { audio.play(data.shielded?'shield':'hit'); $('damage-flash').classList.add('active'); setTimeout(() => $('damage-flash').classList.remove('active'), 90); return }
  if(event==='credit'){creditFlash(data);return}
  if (event === 'kill') {
    const pop=$('open-store').querySelector('.gold-pop')
    if(pop)pop.append('  ·  +'+data.xp+' XP')
    playAt('kill',data.source,data.heavy?1.35:1);return }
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
    account.settle(combat.runId,data);ops.finish(data)
    $('earned').textContent='研发点 +'+account.paid+'　/　余额 '+account.points+'　/　金币 '+(data.earnedCoins||0)+(!account.saved?' · 仅本次有效':'')
    const panel=$('result-screen')
    panel.querySelector('h1').textContent=data.won?'总基地已摧毁 · 胜利':data.baseLost?'我方基地失守':data.crash?'撞击坠毁':'本次出击结束'
    panel.querySelector('small').textContent=data.won?'VICTORY':'SORTIE COMPLETE'
    if(data.won)audio.play('upgrade')
    $('final-score').textContent = String(data.score).padStart(6, '0')
    $('final-detail').textContent = `击破 ${data.kills} 个目标 · 等级 ${data.level} · 第 ${data.wave} 波 · ${data.difficulty} · 最高纪录 ${data.best}`
    if(data.crash)$('final-detail').textContent='撞击目标 · '+data.crash+'　/　'+$('final-detail').textContent
    debrief(data)
    const result=()=>{$('result-screen').hidden=false;updateReviveButton()}
    if(data.won){

      $('final-detail').textContent=regions[data.region].name+' · '+planes[data.plane].name+' · 摧毁设施 '+data.destroyed.length+'/9 · '+$('final-detail').textContent
      finale($('finale'),data.region,k=>audio.play(k),result,data.phase)
    }else result()
  }
},Math.random,{frontline:true})
post=commandPost(combat,scene,clearInputs,updateCombatHud,audio)
const bay=hangar(combat,()=>{setCombat(true);if(touchScreen)mobile.landscape()},clearInputs)
$('hangar-toggle').onclick=()=>{if(!paused)bay.open()}
$('objective').onclick=()=>combat.state.found&&!combat.state.route?bay.cycle():post.open('map')
function updateReviveButton(){
  const button=$('ad-revive'),s=combat.state
  button.hidden=s.won||s.baseLost||s.revived||!rewardedAds.available
  button.disabled=adBusy
  $('result-home').disabled=adBusy;$('restart').disabled=adBusy;$('free-flight').disabled=adBusy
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
    showMessage('已复活 / 50% 生命 · 短暂保护',1800)
  }else{
    updateReviveButton()
    $('ad-revive-note').hidden=false
    $('ad-revive-note').textContent=status==='cancelled'?'需完整观看才能复活，可重新尝试':status==='unavailable'?'请在 TapTap App 中使用广告复活':'广告暂不可用，可重试或直接重新出击'
  }
}
$('ad-revive').addEventListener('click',watchAdToRevive)
function clearInputs(){keys.clear();combat?.cancelAim();for(const k of ['boost','pointerBoost','pointerDown','stickActive'])controls[k]=false;controls.turn=controls.climb=controls.thrust=controls.tiltTurn=controls.stickTurn=controls.stickClimb=0;controls.touchId=undefined;combat?.setFiring(false);scene.setKeys(0,0,false,0);scene.pointerLeave();root.dispatchEvent(new Event('flight-input-reset'));document.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'))}
function clockTime(t){
 return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
}
function debrief(s){
 const r=s.report,list=Object.entries(r.damage).sort((a,b)=>b[1]-a[1])
 const total=list.reduce((n,[,v])=>n+v,0),pct=Math.ceil(s.home.hp*100/s.home.maxHp)
 const grade=s.won?(pct>=50&&s.elapsed<1080?'S':pct>=20?'A':'B'):s.coreProgress>=.5?'B':s.level>=6?'C':'D'
 const title=s.baseLost?'我方基地失守':s.won?'战役胜利':s.crash?'撞击 · '+s.crash:'战机损失 · '+(s.lastHit||'敌方攻击')
 $('result-screen').querySelector('h1').textContent=title
 const row=([key,val])=>'<section><span>'+key+'</span><b>'+val+'</b></section>'
 const bars=items=>items.map(([k,n])=>{
   const width=100*n/Math.max(total,.001)
   return '<div class="contribution"><span>'+k+'</span><i><b style="width:'+width+'%"></b></i>'+width.toFixed(1)+'%</div>'
 }).join('')
 const top=list.slice(0,3)
 if(list.length>3)top.push(['其他',list.slice(3).reduce((x,a)=>x+a[1],0)])
 $('debrief').innerHTML='<div class="sortie-title">'+regions[s.region].name+'　/　'+s.difficulty+'　/　'+clockTime(s.elapsed)+'　 评价 <b>'+grade+'</b></div><div class="totals">'+[['击落敌机',r.air],['摧毁战舰',r.ships],['摧毁建筑',r.buildings],['获得金币',s.earnedCoins],['总伤害',Math.round(total)],['基地剩余',pct+'%']].map(row).join('')+'</div><h3>伤害贡献</h3>'+(bars(top)||'未造成伤害')
 $('breakdown').open=false
 $('breakdown').querySelector('div').innerHTML='<p>守军收益 '+s.guardIncome+'　建设支出 '+r.spent+'　增益支出 '+r.perks+'　占领 '+Object.keys(s.held).length+'/8</p>'+bars(list)
}
function gauges(s,t){
 const set=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
 const gauge=(id,value,frac)=>{
   set(id,value);$(id).nextElementSibling.style.width=Math.max(0,Math.min(100,100*frac))+'%'
 }
 gauge('health-num','HP '+Math.ceil(s.hp)+' / '+s.maxHp+(s.shield>0?'　盾 '+Math.ceil(s.shield):''),s.hp/s.maxHp)
 gauge('heat-num',(s.hot?'过热 ':'炮温 ')+Math.round(s.heat)+'%',s.heat/100)
 gauge('exp-num','Lv.'+s.level+'　EXP '+Math.floor(s.xp)+' / '+s.xpNext,s.xp/s.xpNext)
 set('velocity',Math.round(t.speed)+' m/s')
 set('height',(t.levelFlight?'定高 ':'高度 ')+Math.round(t.z)+' m')
 set('mag','弹药 '+Math.floor(s.ammo)+' / '+s.stats.ammoMax+'　追踪 '+s.tracking)
 const phase=$('campaign-time')
 phase.querySelector('strong').textContent=s.stage+'　'+clockTime(s.elapsed)
 phase.querySelector('small').textContent=s.shieldTime?'基地护盾 '+Math.ceil(s.shieldTime)+'s':s.enemyPlan||'敌机接近'
 $('land').hidden=!s.repairSite
 set('land',s.docked?'F　起飞 · +'+s.repairRate?.toFixed(1)+'/s':'F　停机维修')
}
function renderUpgrade(){
  const s=combat.state;$('upgrade-screen').hidden=!s.selecting;if(!s.selecting)return
  settings.hidden=true;$('pause-screen').hidden=true
  $('upgrade-title').textContent=(s.newSkill&&s.level-s.pending+1===unlockLevel?'已解锁 '+skills[s.plane].name+' · ':'')+`等级 ${s.level-s.pending+1} · 购买增益　◆ ${s.coins}`
  const refresh=$('upgrade-refresh');refresh.disabled=s.refreshesRemaining===0;refresh.dataset.remaining=s.refreshesRemaining
  refresh.title=`重置增益 · 本级剩余 ${s.refreshesRemaining} 次`;refresh.setAttribute('aria-label',refresh.title)
  const box=$('upgrade-choices');box.replaceChildren()
  s.choices.forEach(u=>{const b=document.createElement('button');b.className='upgrade-card';b.dataset.upgrade=u.id;b.innerHTML=`<strong>${u.name}</strong><em>${u.rank===1?'Lv.1':`Lv.${u.rank-1} → Lv.${u.rank}`}</em><p>${u.description}</p>`;const pic=preview(u.id);b.prepend(pic)
    const price=u.price??perkPrice(u,u.rank)
    b.disabled=price>s.coins
    b.dataset.quality=u.rarity
    b.querySelector('em').textContent=qualities[u.rarity]+'　◆ '+price+(b.disabled?'　缺 '+(price-s.coins):u.single?'　唯一':'　Lv.'+u.rank)
    if(u.single){
      const line=document.createElement('small');line.className='recipe';line.textContent='战术改装 · 本局限 1 件'
      b.append(line);b.onclick=()=>selectUpgrade(u.id);box.append(b);return
    }
    if(u.id==='amp'){
      b.querySelector('p').textContent=skills[s.plane].name+'　'+amplified(s.plane,u.rank).boost
      const line=document.createElement('small');line.className='recipe';line.textContent='主动技能强化　'+u.rank+' / 3'
      b.append(line);b.onclick=()=>selectUpgrade(u.id);box.append(b);return
    }
    if(!pairs[u.id]){
      const line=document.createElement('small');line.className='recipe';line.textContent='独立强化 · 可叠加'
      b.append(line);b.onclick=()=>selectUpgrade(u.id);box.append(b);return
    }
    const evo=pairs[u.id],other=evo.a===u.id?evo.b:evo.a,ready=s.ranks[other]&&!s.ranks[u.id]
    const note=document.createElement('small');note.className='recipe'
    note.textContent=ready?'立即进化 · '+evo.name:s.evolved.includes(evo.key)?'已进化 · '+evo.name:'配 '+upgradeById[other].name+' → '+evo.name
    if(ready){b.classList.add('ready');drawStudy(pic,'evo'+s.plane+evo.key,s.plane,evo)}
    b.append(note);b.addEventListener('click',()=>selectUpgrade(u.id));box.append(b)});
  (box.querySelector('button:enabled')||$('upgrade-skip')).focus({preventScroll:true})
}
function selectUpgrade(id){if(id==='skip'?combat.skipUpgrade():combat.chooseUpgrade(id)){clearInputs();renderUpgrade();updateCombatHud();last=performance.now();if(!combat.state.selecting)root.focus({preventScroll:true})}}
function refreshUpgrades(){if(combat.refreshUpgrades()&&!$('upgrade-refresh').disabled)$('upgrade-refresh').focus({preventScroll:true})}
$('upgrade-skip').onclick=()=>selectUpgrade('skip')
$('land').onclick=()=>{if(canFly()){combat.dock();updateCombatHud()}}
$('upgrade-refresh').addEventListener('click',refreshUpgrades)
const warning=$('incoming'),statusLine=$('damage-state')
const contacts=[]
let activeContact=null
function queueContact(data){
  const last=contacts.at(-1)||activeContact
  if(last&&last.type===data.type){last.count++;return}
  if(/^(boss|storm)/.test(data.type)){contacts.unshift({...data,count:1});activeContact=null}
  else{
    const queued=contacts.find(c=>c.type===data.type)
    if(queued)queued.count++
    else contacts.push({...data,count:1})
  }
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
    $('contact-tag').textContent=type==='hq'?'首要目标':/^(boss|storm)/.test(type)?'首领入场':'敌方增援'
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
  const mark=s.route||(s.found&&(current||combat.targets.find(a=>a.type==='hq'&&!a.dead)))
  $('open-map').style.setProperty('--integrity',(s.home.hp/s.home.maxHp*100).toFixed(2)+'%')
  $('hp-base').textContent='我方 '+Math.ceil(s.home.hp)+' / '+s.home.maxHp
  $('wallet-now').textContent='◆ '+s.coins
  $('map-hint').textContent=s.raidCount?'来袭 '+s.raidCount+' · M':'战区地图 M'
  $('open-map').classList.toggle('danger',s.baseAlert>0||s.raidCount>0)
  const tagLine=[s.windowEnd>s.elapsed?'出击窗口 '+Math.ceil(s.windowEnd-s.elapsed)+'s · 敌侦测 −28%':'',s.war&&s.elapsed<7?'敌指挥官 · '+s.war.title+' / '+s.war.style:'',s.log?.length&&s.elapsed-s.log.at(-1).at<1.6?'受击 · '+s.lastHit:'',s.strikeCount?'反攻编队 ×'+s.strikeCount:'',s.docked?'停机维修':s.inHarbor?'维修区':'',s.navalThreat?'来袭舰艇 ×'+s.navalThreat:'',s.region===2&&s.elapsed%22>14?'沙暴干扰':'',s.bossActive?s.boss+' '+s.phase+'/3'+(s.linkShield>0?' · 盾 '+Math.ceil(s.linkShield):''):'',current?(current.type==='hq'?'主指挥中心':current.name)+' '+Math.ceil(current.hp):'',s.phaseShield>0?'相位无敌':''].filter(Boolean).join(' ｜ ')
  if($('battle-status').textContent!==tagLine)$('battle-status').textContent=tagLine
  const distance=mark?Math.round(Math.hypot(mark.x-p.x,mark.y-p.y)):0
  const edge=$('edge-message')
  edge.hidden=!s.edge
  if(s.edge){
    const info=(s.edge==='limit'?'已到达地图'+s.edgeName+'侧边界':'距'+s.edgeName+'侧边界 '+s.edgeMeters+' m')+' · 请转向'
    if(edge.textContent!==info)edge.textContent=info
  }
  const text=s.route?'航点 '+distance+'m  /  M 更改导航':!s.found?
    (s.counter?'反攻 · M 查看敌营情报':s.firstGrant?'M 占领据点 · B 建设':'守备 '+Math.min(5,s.repelled)+'/5 · '+(s.buildCount?'已建设':'B 建设'))+'　'+s.wave+' 波':'总基地 '+Math.ceil(s.baseHp)+'/'+Math.ceil(s.baseMax)+' · '+distance+'m　'+s.wave+' 波 · '+(s.destroyed.includes('strip1')&&s.destroyed.includes('strip2')?'跑道停飞':'增援 '+Math.ceil(s.countdown)+'s')
  if($('orders').textContent!==text)$('orders').textContent=text
  $('base-bar').style.width=(s.found&&!s.route?100*s.baseHp/s.baseMax:0)+'%'
  $('waypoint').hidden=!mark
  if(mark)$('waypoint').style.transform='rotate('+(Math.atan2(mark.x-p.x,p.y-mark.y)+p.headingCamera)+'rad)'
  warning.hidden=!s.threat
  if(s.threat){
    const {distance,urgent,count}=s.threat
    const bearing=s.threat.bearing+p.yaw+p.headingCamera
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
  if(s.hazard)issues.unshift('避撞 '+s.hazard.seconds.toFixed(1)+'s · '+s.hazard.name+(p.levelFlight?' · 转向避让':' · 建议高度 '+s.hazard.clearance+'m')+(s.hazard.heavy?' · 致命':' · −30%'))
  if(s.blackout)issues.push('信号丢失')
  else if(s.ew)issues.push('雷达干扰')
  if(s.relay)issues.push('敌方预警')
  const info=s.hazard?issues[0]:issues.join('  /  ')
  if(statusLine.textContent!==info)statusLine.textContent=info
}
function updateCombatHud(){
  const s=combat.state;if(!s.active)return
  const t=scene.telemetry,dash=$('dash')
  const rack=$('missile-key')
  const rackLabel=(touchScreen?'导弹 ':'左键　导弹 ')+s.rack+'/4'
  if(rack.textContent!==rackLabel)rack.textContent=rackLabel
  rack.style.setProperty('--reload',(s.rack===4?100:s.rackTime*25)+'%')
  rack.classList.toggle('aiming',s.aiming)
  const aim=$('aim-readout')
  aim.hidden=!s.aiming
  if(s.aiming)aim.textContent=s.lockCount?'锁定 '+s.lockName+' ×'+s.lockCount+' · 松开发射':'瞄准中 · 无锁定时直射'
  const label=t.dashLeft>0?'冲刺中':t.dashCD>0?'冷却 '+(Math.ceil(t.dashCD*10)/10).toFixed(1)+'s':touchScreen?'冲刺':'冲刺　'+ops.label('KeyE')
  if(dash.textContent!==label)dash.textContent=label
  dash.disabled=t.dashCD>0
  dash.style.setProperty('--ready',(100-(s.ranks.overclock?40:20)*t.dashCD)+'%')
  const skill=s.pilot?.alt&&s.pilot.level>=10?{...skills[s.plane],name:'折跃屏障',detail:'短时免伤与区域干扰'}:skills[s.plane],button=$('activate')
  if(button.dataset.plane!==String(s.plane)){
    drawStudy(button.querySelector('canvas'),skill.model,skill.model)
    button.dataset.plane=s.plane;button.title=skill.detail
  }
  const locked=s.level<unlockLevel,active=s.skillTime>0,ready=!locked&&s.cooldown<=0
  const note=locked?'Lv.3 解锁':active?'生效 '+s.skillTime.toFixed(1)+'s':s.ambush>0?'伏击 '+s.ambush.toFixed(1)+'s':ready?skill.name:Math.ceil(s.cooldown)+' s'
  const line=(touchScreen||locked?'':ops.label('KeyQ')+'　')+note
  if(button.querySelector('span').textContent!==line){
    button.querySelector('span').textContent=line
    button.setAttribute('aria-label',skill.name+' '+note)
    button.dataset.state=active?'active':ready?'ready':'cooling'
    button.disabled=!ready;button.classList.toggle('locked',locked)
  }
  button.querySelector('i').style.width=100*(locked?0:active?s.skillTime/s.skillDuration:1-s.cooldown/s.skillCD)+'%'
  drawPixelHud({...s,speed:t.speed,altitude:t.z})
  gauges(s,t);renderSortie(s)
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
  const mapLabel='北 ↑　'+gridName(scene.telemetry)+'　'+(s.blackout?'失联':(s.jammed||s.ew?'干扰 ':'')+Math.round(s.radarRange)+' m')
  if($('radar-label').textContent!==mapLabel)$('radar-label').textContent=mapLabel
}
const presetValues = {
  reference: { speed: 92, boost: 1.8, agility: 1.25, bank: 52, altitude: 110, ceiling: 300, clearance: 7, wingmen: 0, spread: 1, jetScale: .6, pixelSize: 3, cameraFollow: .6, chaseDistance: 2.6, chaseAngle: 12, transition: 1.4, timeOfDay: 'day', land: .33, clouds: .45, seed: 7, afterburner: 1, flameStyle: 'realistic', trails: true, shadow: true, intro: false, followPointer: true, invertY: true, view: 'top', bodyColor: '#545969', accentColor: '#f0580e', canopyColor: '#1e8ca0' },
  sunset: { timeOfDay: 'sunset', land: .27, clouds: .35, seed: 89, bodyColor: '#777064', accentColor: '#f48a45', canopyColor: '#2b9da6' },
  night: { timeOfDay: 'night', land: .4, clouds: .6, seed: 231, bodyColor: '#454d64', accentColor: '#ee5d35', canopyColor: '#29bac5', trails: true },
}
const prefKeys=Array.from(settings.querySelectorAll('[data-param]')).map(el=>el.dataset.param)
function saveFlightPrefs(){
  try{localStorage.setItem('aces-prefs-v1',JSON.stringify(Object.fromEntries(prefKeys.map(k=>[k,params[k]]))))}catch{}
}
try{
 const saved=JSON.parse(localStorage.getItem('aces-prefs-v1'))||{}
 for(const el of settings.querySelectorAll('[data-param]')){
   const k=el.dataset.param,x=saved[k]
   if(typeof x!==typeof params[k])continue
   if(el.type==='color'&&!/^#[a-f0-9]{6}$/i.test(x))continue
   if(el.options&&![...el.options].some(o=>o.value===String(x)))continue
   if(typeof x==='number'&&(!Number.isFinite(x)||el.min!==''&&x<+el.min||el.max!==''&&x>+el.max))continue
   params[k]=x
 }
 scene.setParams(params)
}catch{}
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
  const terrain=combat.state.active?{land:params.land,seed:params.seed}:{}
  Object.assign(params, presetValues[name],terrain); saveFlightPrefs(); scene.setParams(params); paintSettings(); layout(); setViewLabel()
  settings.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('selected', b.dataset.preset === name))
  if (name === 'reference') showMessage('已恢复原版飞行参数')
  else showMessage(name === 'sunset' ? '落日巡航涂装已载入' : '夜间编队涂装已载入')
}
settings.addEventListener('input', event => {
  const input = event.target.closest('[data-param]'); if (!input) return
  params[input.dataset.param] = input.type === 'checkbox' ? input.checked : input.type === 'range' || input.type === 'number' ? Number(input.value) : input.value
  scene.setParams(params); saveFlightPrefs(); updateOutputs()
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
const paintLabels=contactLabels(scene,combat,world)
function drawRadar(){
  const s=combat.state
  if(s.active)drawMap($('radar'),scene,combat,s)
}
function tick(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now
  if(post.visible||ops.visible)return
  if(menu?.visible){
    if(!bay.shown&&settings.hidden&&!policyOpen&&!lifecycle.blocked){
      if(!image)panorama()
      menu.animate(now)
    }
    return
  }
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
    if (frameCount % 4 === 0) drawRadar()
  }
  const bytes = scene.render()
  if(state.active&&!state.over)paintLabels(state,scale)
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
  ops.capture(state)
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
function flightHint(){
  const touch=root.classList.contains('touch')
  if(params.view==='top')return touch?'俯视定高 · 左右推摇杆转向 · 按住加速':'俯视定高 · A / D 或鼠标转向 · 空格切换视角'
  return touch?'左摇杆后拉爬升 / 前推下降 · 按住右侧加速':combat.state.active?'左键导弹 · 右键加速 · E 冲刺 · Q 技能':'移动鼠标转向 · 长按加速 · 空格切换视角'
}
function setViewLabel() {
  hint.textContent=flightHint()
  $('flight-stick').setAttribute('aria-label',params.view==='top'?'俯视定高，左右转向':'飞行摇杆，后拉爬升，前推下降，左右转向')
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
function setCombat(value,checkpoint=null) {
  if(adBusy)return
  if(post.visible)post.close()
  if(value&&menu?.visible)leaveHome()
  resumeAfterReward=false
  clearInputs();$('upgrade-screen').hidden=true
  if (value && !combat.state.active) {
    for(const el of settings.querySelectorAll('[data-param=land],[data-param=seed]')){el.disabled=true;el.title='请在出击前调整地形'}
    params.view=checkpoint?.settings.view||'top';scene.setParams(params);setViewLabel()
    clearTimeout(showMessage.timer);$('message').classList.remove('visible')
    contacts.length=0;activeContact=null;combat.start(difficulty.value,checkpoint?.S.plane??bay.plane,checkpoint?.S.region??bay.map,checkpoint?null:bay.kit,account.ranks,checkpoint?.S.pilot||bay.pilot(),checkpoint);last=performance.now()
    if(combat.state.region===7)weather.setMode('storm')
    ops.begin(checkpoint)
    if(combat.state.selecting)renderUpgrade()
    $('hangar-toggle').textContent='选目标'; combatHud.hidden = false; $('radar-wrap').hidden = false;root.classList.add('in-combat')
    rewardedAds.prepare()
    $('mode-label').textContent = '海岛飞行队 / 空战'; $('combat-toggle').innerHTML = '退出空战 <span>C</span>'
    $('passive-panel').hidden=false;updateCombatHud();drawRadar()
    hint.textContent=flightHint()
    revealHint(); $('result-screen').hidden = true
  } else if (!value && combat.state.active) {
    $('hangar-toggle').textContent='机库选图';ops.save();weather.setMode($('weather-mode').value)
    combat.stop()
    for(const el of settings.querySelectorAll('[data-param=land],[data-param=seed]')){el.disabled=false;el.title=''}
    combatHud.hidden = true; $('radar-wrap').hidden = true; $('result-screen').hidden = true;root.classList.remove('in-combat')
    $('passive-panel').hidden=true
    $('mode-label').textContent = '海岛飞行队 / 自由飞行'; $('combat-toggle').innerHTML = '开始空战 <span>C</span>'
    hint.textContent=flightHint(); revealHint(); showMessage('返回自由飞行')
  }
  root.focus({preventScroll:true})
}
$('combat-toggle').addEventListener('click', () => {setCombat(!combat.state.active);if(touchScreen)mobile.landscape()})
$('view-toggle').addEventListener('click', toggleView)
$('settings-toggle').addEventListener('click', () => { settings.hidden = false })
$('settings-close').addEventListener('click', () => { settings.hidden = true;if(menu.visible){menu.refresh();panorama()}else if(paused)$('pause-screen').hidden=false; root.focus({preventScroll:true}) })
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
  if(post.visible){if(!e.repeat)post.key(e.code==='KeyR'?e.code:ops.code(e.code));return}
  if(bay.shown){if(e.code==='Escape'||e.code==='KeyG')bay.close();return}
  if(adBusy){e.preventDefault();return}
  if(policyOpen){if(e.code==='Escape')$('privacy-close').click();return}
  if(!settings.hidden&&e.code==='Escape'){$('settings-close').click();return}
  if(menu.visible){if(settings.hidden)menu.key(e);return}
  if(e.code==='Enter'&&e.target.closest('button'))return
  if(combat.state.selecting){if(e.code==='Escape'&&!e.repeat){e.preventDefault();selectUpgrade('skip');return}if(e.repeat||(e.code!=='Tab'&&e.code!=='Enter'))e.preventDefault();if(e.code==='KeyR'&&!e.repeat)refreshUpgrades();if(['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(e.code)&&!e.repeat){const u=combat.state.choices[Number(e.code.slice(-1))-1];if(u)selectUpgrade(u.id)}return}
  if (e.target.closest('input,select,a')) return
  if (!settings.hidden) return
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)) e.preventDefault()
  if (e.repeat) return
  const code=ops.code(e.code)
  if(!paused&&(code==='KeyM'||code==='KeyB'))post.open(code==='KeyM'?'map':'store')
  else if(code==='KeyG'&&!paused)bay.open()
  else if(code==='KeyT')bay.cycle()
  else if (code === 'Space') toggleView()
  else if (code === 'KeyE') triggerDash()
  else if (code === 'KeyQ') triggerSpecial()
  else if (code === 'KeyV') combat.cycleWing()
  else if (code === 'KeyC') setCombat(!combat.state.active)
  else if (code === 'KeyP' || code === 'Escape') setPaused(!paused)
  else if(code==='KeyF'&&canFly()&&combat.state.repairSite){if(!e.repeat)$('land').click()}
  else if (code === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.()
  else if (code === 'KeyH') { hiddenUi = !hiddenUi; root.classList.toggle('ui-hidden', hiddenUi) }
  else if (code === 'Enter' && combat.state.over) $('restart').click()
  if (FLY[code]) keys.add(code)
  revealHint()
})
window.addEventListener('keyup', e => {
  keys.delete(ops.code(e.code))
})
function aimPosition(e){
  const p=mobile.coordinates(e.clientX,e.clientY)
  return scene.aimPoint((p.x-parseFloat(world.style.left||0))/scale,(p.y-parseFloat(world.style.top||0))/scale)
}
function pointerPosition(e){
  const p=aimPosition(e)
  if(combat.state.aiming&&e.pointerType!=='touch')combat.aimAt(p)
  else scene.pointerMove(p.x,p.y)
}
root.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') root.focus({preventScroll:true}) })
root.addEventListener('pointermove', e => {
  if (ops.visible || post.visible || bay.shown || e.target.closest('.ui') || paused || lifecycle.blocked || policyOpen || combat.state.selecting || combat.state.over) return
  pointerPosition(e)
})
root.addEventListener('pointerdown', e => {
  if (ops.visible || post.visible || bay.shown || e.target.closest('.ui') || paused || combat.state.selecting || combat.state.over) return
  root.focus({preventScroll:true})
  if (e.pointerType === 'touch') {
    pointerPosition(e)
    if(!root.classList.contains('touch')){root.classList.add('touch');scene.setViewportScale(.62);mobile.layout();pointerPosition(e)}
    $('touch-controls').hidden = false
    if (controls.touchId !== undefined) return
    controls.touchId=e.pointerId; controls.downX=e.clientX; controls.downY=e.clientY; controls.pointerDown=true; controls.dragged=false; controls.downAt=performance.now()
    try { root.setPointerCapture(e.pointerId) } catch {}
  } else {
    controls.pointerDown=true; controls.downX=e.clientX; controls.downY=e.clientY; controls.downAt=performance.now(); controls.dragged=false
    try { root.setPointerCapture(e.pointerId) } catch {}
  }
})
root.addEventListener('pointerup', e => {
  if(e.target.closest('.ui')&&!controls.pointerDown)return
  if (e.pointerType === 'touch' && controls.touchId !== e.pointerId) return
  controls.pointerDown=false; controls.touchId=undefined
  if (e.pointerType === 'touch') scene.pointerLeave()
})
root.addEventListener('pointercancel', () => {clearInputs();controls.touchId=undefined})
function canFly(){
  return !ops.visible&&!menu.visible&&!post.visible&&!bay.shown&&!paused&&!lifecycle.blocked&&!policyOpen&&settings.hidden&&!combat.state.selecting&&!combat.state.over
}
function triggerDash(){
  if(canFly()&&scene.dash()){audio.play('sonic');if(combat.state.active)updateCombatHud()}
}
$('dash').onclick=triggerDash
$('radar-wrap').onclick=()=>{if(canFly())post.open('map')}
// Mouse events report each button independently, even while holding boost.
root.addEventListener('mousedown',e=>{
  if(e.target.closest('.ui')||e.sourceCapabilities?.firesTouchEvents||!canFly())return
  if(e.button===2)controls.pointerBoost=true
  if(e.button===0&&combat.state.active){
    scene.pointerLeave()
    if(!combat.beginAim(aimPosition(e)))showMessage('导弹装填中',600)
  }
})
window.addEventListener('mouseup',e=>{
  if(e.button===2)controls.pointerBoost=false
  if(e.button===0&&combat.state.aiming&&!e.sourceCapabilities?.firesTouchEvents){
    if(canFly()){combat.aimAt(aimPosition(e));combat.releaseAim()}else combat.cancelAim()
  }
})
root.addEventListener('contextmenu', e => e.preventDefault())
function holdButton(id, onDown, onUp) {
  const button=$(id); let held=null
  const release=e=>{e.stopPropagation();if(held===null||(e.pointerId!==undefined&&e.pointerId!==held))return;held=null;onUp(e);button.classList.remove('pressed');try{button.releasePointerCapture(e.pointerId)}catch{};root.focus({preventScroll:true})}
  button.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(paused||combat.state.selecting||combat.state.over||held!==null)return;held=e.pointerId;scene.pointerLeave();button.classList.add('pressed');try{button.setPointerCapture(e.pointerId)}catch{};onDown()})
  button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release)
  root.addEventListener('flight-input-reset',()=>{held=null;button.classList.remove('pressed')})
}
holdButton('missile-key',()=>{if(canFly())combat.beginAim()},e=>{if(canFly()&&e.type==='pointerup')combat.releaseAim();else combat.cancelAim()})
holdButton('touch-boost',()=>{controls.boost=true;keys.add('TouchBoost')},()=>{controls.boost=false;keys.delete('TouchBoost')})
createFlightStick($('flight-stick'),root,controls,()=>!paused&&!combat.state.selecting&&!combat.state.over,()=>scene.pointerLeave())
const padKind = id => /054c|dualsense|dualshock|playstation/i.test(id) ? 'PlayStation' : '手柄'
let padName = ''
function gamepadStep() {
  if(post.visible||menu?.visible||bay.shown||paused||lifecycle.blocked||policyOpen||combat.state.selecting||combat.state.over)return
  let pad
  try { pad = [...navigator.getGamepads()].find(g => g?.connected && g.axes?.length>=2) } catch { return }
  if (!pad) { controls.turn=controls.climb=controls.thrust=0;padName=''; return }
  const dead = x => Math.abs(x)<.16 ? 0 : Math.sign(x)*(Math.abs(x)-.16)/.84
  controls.turn=dead(pad.axes[0]); controls.climb=-dead(pad.axes[1]); controls.thrust=pad.buttons[7]?.value||0
  const pressed = i => !!pad.buttons[i]?.pressed
  if (pressed(3) && !controls.padView) toggleView()
  controls.padView=pressed(3)
  if(pressed(0)&&!controls.padSkill)triggerSpecial()
  controls.padSkill=pressed(0)
  if(pressed(1)&&!controls.padDash)triggerDash()
  controls.padDash=pressed(1)
  if(pressed(2)&&!controls.padMissile)combat.beginAim()
  if(!pressed(2)&&controls.padMissile)combat.releaseAim()
  controls.padMissile=pressed(2)
  if (padName !== padKind(pad.id)) {padName=padKind(pad.id);showMessage(`${padName} 已连接`,1100)}
}
function triggerSpecial(){
  if(!paused&&!lifecycle.blocked&&!policyOpen&&settings.hidden&&!bay.shown&&combat.activate()){
    updateCombatHud();root.focus({preventScroll:true})
  }
}
$('activate').onclick=triggerSpecial
function panorama(){
  scene.setParams({...params,view:'chase',intro:false,shadow:false,clouds:.32,speed:84,wingmen:0,followPointer:false,
    chaseSize:.14,altitude:97,chaseAngle:19,transition:.25,jetScale:1,timeOfDay:'day'})
  scene.restart()
  scene.setKeys(.01,0,false);scene.setKeys(0,0,false)
  for(let j=0;j<82;j++)scene.step(.02)
  image=new ImageData(scene.render(true),world.width,world.height)
  ctx.putImageData(image,0,0)
}
function leaveHome(){
  menu.hide();scene.setParams(params);scene.restart();clearInputs()
  setPaused(false);image=null;setViewLabel()
}
function returnHome(lab=false){
  if(adBusy)return
  if(bay.shown)bay.close()
  if(combat.state.active)setCombat(false)
  settings.hidden=true;setPaused(false);clearInputs()
  hiddenUi=false;root.classList.remove('ui-hidden')
  audio.suspend();menu.show(lab);panorama()
}
menu=command({account,bay,fly:()=>{leaveHome();revealHint()},settings:()=>{settings.hidden=false},
 launch:()=>{setCombat(true);if(touchScreen)mobile.landscape()}})
const ops=bridge({bay,menu,combat,params,weather,world,clear:clearInputs,start:d=>setCombat(true,d),notify:showMessage,quality:i=>{
  Object.assign(params,{pixelSize:4-i,shadow:i>0,clouds:[0,.25,.45][i],flameStyle:i?'realistic':'pixel'})
  saveFlightPrefs();scene.setParams(params);paintSettings();layout()
}})
$('main-toggle').onclick=()=>returnHome()
$('result-home').onclick=()=>returnHome(true)
$('pause-home').onclick=()=>returnHome()
new MutationObserver(()=>{if(menu.visible&&!bay.shown)menu.refresh()}).observe($('briefing'),{attributes:true,attributeFilter:['hidden']})
const originalTick = tick
mobile=createMobileControls(root,controls,clearInputs)
// Sample gamepads continuously; animation remains driven by the same frame clock.
const tickWithPad = now => {
  // Keep the next frame scheduled even if a single effect fails to draw.
  requestAnimationFrame(tickWithPad)
  gamepadStep();originalTick(now)
}
if(!new URLSearchParams(location.search).has('flight')&&!new URLSearchParams(location.search).has('record')){
 menu.show();panorama()
}
requestAnimationFrame(tickWithPad)
const splash = $('boot'), canvasTimer = setInterval(() => {
  if (world.width > 0 && world.height > 0) { clearInterval(canvasTimer); splash.style.opacity='0'; setTimeout(()=>splash.remove(),480); root.focus({preventScroll:true}) }
}, 100)
flame.addEventListener('webglcontextlost', e => { e.preventDefault(); flameGpu = null; flameFailed = true; params.flameStyle = 'pixel'; scene.setParams(params); paintSettings() })
if (new URLSearchParams(location.search).has('inspect')) {
  window.flightLab = { post,bay,account,menu,scene, combat, params, setCombat, setPaused, applyPreset, controls, keys,audio,weather,
    get paused() { return paused }, snapshot() { return { ...scene.telemetry, combat: combat.state, width: world.width, height: world.height } } }
}
if (touchScreen) hint.textContent=flightHint()
if(new URLSearchParams(location.search).has('record'))import('./gameplay-recorder.js').then(({installGameplayRecorder})=>installGameplayRecorder({root,audio,start:()=>setCombat(true),combat,params}))
