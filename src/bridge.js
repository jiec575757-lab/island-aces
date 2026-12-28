import {planes,regions} from './campaign.js'
import {drawStudy} from './upgrade-preview.js'
import {encode,decode} from './snapshot.js'
const $=id=>document.getElementById(id)
const storage='aces-current-4',tutorial='aces-cards-4',controls='aces-keys-4'
const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
const put=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true}catch{return false}}
const names=['飞行学员','少尉','中尉','上尉','少校','中校','上校','少将','空军元帅']
const actions={KeyA:'左转',KeyD:'右转',KeyW:'爬升',KeyS:'下降',ShiftLeft:'加速',KeyE:'冲刺',KeyQ:'技能',KeyB:'建设',KeyM:'地图',KeyG:'机库',KeyT:'目标',KeyF:'停机 / 全屏',KeyV:'僚机',KeyP:'暂停',KeyH:'界面',KeyC:'出击 / 退出',Space:'切换视角'}
const cards=[
 [0,'稳住航向','俯视自动前飞，保持 110 米高度。鼠标左右移动或 A / D 转向。右键加速，E 冲刺，空格切换视角。'],
 ['hunter','识别威胁','机炮自动开火。点击左键发射导弹，长按锁定多个目标，松开发射。撞敌机损失 30% 最大生命，撞舰艇或建筑直接坠毁。'],
 ['harbor','保卫机场','敌机从外侧突袭。先守住蓝色基地，击退五个目标并完成一次建设可获得 60 金币。B 打开采购，进入基地布局拖动建筑。'],
 ['sensorBlue','扩展防线','雷达与火控塔附近 125 米可加强防空武器。维修站附近按 F 停机，再按一次起飞。增益和建筑共用金币，升级时也可以跳过。'],
 ['oil','切断补给','M 打开地图。飞入据点 260 米内停留 3 秒占领，敌我同在会暂停。拿下石油平台减缓敌舰出动。标记坐标后，B 可呼叫定点炮火。'],
 ['core','发起反攻','G 选择攻击设施，T 切换。摧毁机场减缓出机，击破重型机库封锁轰炸机。摧毁指挥中心或击败共享生命的首领即可获胜。']
]
export function bridge({bay,menu,combat,params,weather,world,clear,quality,start,notify}){
 const shell=document.createElement('section')
 shell.id='bridge40';shell.className='ui overlay40';shell.hidden=true;$('flight').append(shell)
 let timer,next=0,frames=[],frameAt=0,pending='',bind={},closeFn
 try{bind=JSON.parse(get(controls))||{}}catch{}
 const physical=k=>bind[k]||k
 const label=k=>physical(k).replace(/^Key/,'').replace('ShiftLeft','左 Shift').replace('Space','空格')
 function close(){
   clearInterval(timer);pending='';shell.hidden=true;clear()
   const fn=closeFn;closeFn=null;fn?.()
 }
 function show(title,body,cls=''){
   shell.hidden=false
   shell.innerHTML='<article class="sheet40 '+cls+'"><header><b>'+title+'</b><button id="back40">关闭 ×</button></header>'+body+'</article>'
   $('back40').onclick=close
 }
 function teach(i=0){
   const [model,title,hint]=cards[i]
   show('飞行手册　/　0'+(i+1)+'　—　06','<div class="lesson40"><canvas width="360" height="226"></canvas><div><small>ISLAND ACES　 /　 04</small><h2>'+title+'</h2><p>'+hint+'</p></div></div><footer><button id="skip40">跳过教学</button><button id="prev40">上一张</button><button class="on40" id="next40">'+(i===5?'准备完毕':'下一张　→')+'</button></footer>')
   drawStudy(shell.querySelector('canvas'),'lesson'+model,model)
   $('prev40').disabled=i===0;$('prev40').onclick=()=>teach(i-1)
   $('skip40').onclick=close;$('next40').onclick=()=>i===5?close():teach(i+1)
   closeFn=()=>put(tutorial,'1')
 }
 function career(){
   const o=bay.officer,p=bay.pilot(),r=bay.rank()
   const list=[0,1,2,4,3,5,6,7]
   const nodes=list.map((i,j)=>{
     const on=o.zones.includes(i)
     return '<button data-zone="'+i+'" class="'+(i===bay.map?'on40':'')+'" '+(on?'':'disabled')+'><span>0'+(j+1)+'　'+regions[i].name+'</span><small>'+(bay.cleared(i)?'已解放':on?'可以出击':'锁定')+'</small></button>'
   }).join('')
   show('世界战役　/　'+names[r]+'　'+o.xp+' 功勋','<div class="career40"><div><div class="tree40">'+nodes+'</div><button id="free40">自由选图 · 所有战区</button></div><aside><small>完成一局解锁一架战机，胜利再开放一个战区。</small><h3>'+planes[bay.plane].name+'　Lv.'+p.level+'</h3><progress max="100" value="'+(p.level===30?100:o.mastery[bay.plane]%100)+'"></progress><p>Lv.5 专属翼纹　/　Lv.10 折跃屏障<br>Lv.15 '+['穿云弹','截击弹','破甲双弹','集束追击弹','静默穿刺弹','重型破舰弹','干扰弹头','蜂巢护航弹'][bay.plane]+'　/　Lv.20 精英机体<br>Lv.30 传奇金翼</p><button id="alt40" '+(p.level<10?'disabled':'')+'>'+(p.alt?'切回机体原技能':'装备折跃屏障')+'</button><h3>军衔　'+(r===8?'最高军衔':'距'+names[r+1]+'还需 '+(120*(r+1)**2-o.xp))+'</h3><small>'+names.join(' › ')+'</small><p>中尉 · 金色建筑涂装<br>上尉 · 起始广域雷达<br>中校 · 起始资金 +30<br>少将 · 部队生产 +12%<br>空军元帅 · 无需指挥部即可调舰</p></aside></div>','careerSheet')
   for(const b of shell.querySelectorAll('[data-zone]'))b.onclick=()=>{bay.selectZone(+b.dataset.zone);menu.refresh();close()}
   $('free40').onclick=()=>{bay.selectZone(bay.map,true);menu.refresh();close();bay.openMap()}
   $('alt40').onclick=()=>{bay.setAlt();menu.refresh();career()}
 }
 function keys(){
   show('飞行设置　/　画质与快捷键','<div class="settings40"><div><b>渲染预设　</b>'+['流畅','均衡','精细'].map((s,i)=>'<button data-perf="'+i+'" class="'+(params.pixelSize===4-i?'on40':'')+'">'+s+'</button>').join('')+'</div><p>点击动作再按新键。已分配的按键会互换。Esc 取消。</p><div class="keys40">'+Object.entries(actions).map(([k,n])=>'<button data-remap="'+k+'">'+n+' <b>'+label(k)+'</b></button>').join('')+'</div><footer><button id="reset40">恢复默认按键</button><span id="wait40"></span></footer></div>')
   for(const b of shell.querySelectorAll('[data-perf]'))b.onclick=()=>{quality(+b.dataset.perf);keys()}
   for(const b of shell.querySelectorAll('[data-remap]'))b.onclick=()=>{pending=b.dataset.remap;$('wait40').textContent='等待按键 · '+actions[pending]}
   $('reset40').onclick=()=>{pending='';bind={};put(controls,null);keys()}
 }
 function intercept(e){
   if(shell.hidden)return
   e.stopImmediatePropagation()
   if(e.type==='keyup'||e.repeat)return
   if(e.code==='Escape'){if(pending){pending='';keys()}else close();return}
   if(!pending)return
   e.preventDefault()
   if(e.ctrlKey||e.altKey||e.metaKey||!/^(Key[A-Z]|ShiftLeft|Space|Comma|Period|Slash|BracketLeft|BracketRight)$/.test(e.code)){$('wait40').textContent='请用字母、空格、左 Shift 或标点';return}
   const other=Object.keys(actions).find(k=>physical(k)===e.code)
   if(other)bind[other]=physical(pending)
   bind[pending]=e.code;pending='';put(controls,JSON.stringify(bind));keys()
 }
 window.addEventListener('keydown',intercept,true);window.addEventListener('keyup',intercept,true)
 function code(k){return Object.keys(actions).find(a=>physical(a)===k)||(actions[k]?'None':k)}
 const resume=$('continue-run')
 resume.hidden=!get(storage)
 if(!resume.hidden)$('home-launch').title='开始新出击将覆盖上次战局'
 function save(){
   const obj=combat.checkpoint()
   if(!obj)return false
   obj.settings={view:params.view,seed:params.seed,land:params.land}
   obj.climate=weather.state
   const ok=put(storage,encode(obj))
   if(ok){resume.hidden=false;$('home-launch').title='开始新出击将覆盖上次战局'}
   else notify('本机存储空间不足，战局未保存',3000)
   next=obj.S.elapsed+10
   return ok
 }
 function begin(d){
   frames=[];frameAt=0;next=0
   if(d)weather.load(d.climate)
   if(!d&&!get(tutorial)&&!location.search.includes('flight'))teach()
   save()
 }
 function capture(s){
   if(!s.active||s.won)return
   if(!s.over&&s.elapsed>=next)save()
   if(!s.over&&s.elapsed<frameAt)return
   frameAt=s.elapsed+.12
   const reuse=frames.length>=42
   const c=reuse?frames.shift().c:document.createElement('canvas')
   if(!reuse||c.width!==Math.min(540,world.width)||c.height!==Math.round(c.width*world.height/world.width)){c.width=Math.min(540,world.width);c.height=Math.round(c.width*world.height/world.width)}
   c.getContext('2d').drawImage(world,0,0,c.width,c.height)
   frames.push({c,t:s.elapsed,hp:s.hp,last:s.lastHit})
 }
 function watch(s){
   const reason=s.baseLost?'我方基地失守':s.crash?'撞击 · '+s.crash:s.lastHit||'致命损伤'
   show('战斗记录　/　'+reason,'<div class="replay40"><canvas></canvas><p id="time40"></p><small></small></div>')
   shell.querySelector('small').textContent=(s.log||[]).slice(-5).map(a=>a.at.toFixed(1)+'s '+a.source+' · '+a.amount).join('　/　')
   const c=shell.querySelector('canvas')
   let i=0
   function paint(){
     const f=frames[i++%frames.length]
     c.width=f.c.width;c.height=f.c.height;c.getContext('2d').drawImage(f.c,0,0)
     $('time40').textContent='−'+(s.elapsed-f.t).toFixed(1)+' 秒　 HP '+Math.ceil(f.hp)+'　'+(f.last||'')+'　/　0.75×'
   }
   paint();timer=setInterval(paint,160)
 }
 function finish(s){
   put(storage,null);resume.hidden=true
   $('merit').textContent=bay.record(s)+(s.won?'':'　/　'+(s.baseLost?'基地失守':s.crash||s.lastHit||'战损'))
   $('watch').hidden=s.won||frames.length===0;$('watch').onclick=()=>watch(s)
 }
 resume.onclick=()=>{
   let data
   try{data=decode(get(storage));if(!data.S?.active||data.S.over)throw Error()}catch{resume.textContent='存档无法读取';return}
   $('difficulty').value=data.S.difficultyId
   Object.assign(params,data.settings)
   start(data)
 }
 $('manual-open').onclick=()=>teach();$('career-open').onclick=career;$('key-open').onclick=keys
 window.addEventListener('pagehide',save)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
 return {begin,capture,finish,code,label,save,get visible(){return !shell.hidden}}
}