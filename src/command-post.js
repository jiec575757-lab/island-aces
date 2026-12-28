import {planner} from './planner.js'
import {controlLabel} from './capture.js'
import {orders} from './theater.js'
import {size} from './front.js'
import {drawMap,gridName} from './navigation.js'
import {drawStudy,drawBuilding} from './upgrade-preview.js'
import {regions} from './campaign.js'
const $=id=>document.getElementById(id)
export function commandPost(combat,scene,clear,refresh,audio){
 const modal=$('command-post'),map=$('chart')
 const editor=planner(combat,scene,render)
 let mode='map',tab='unit',confirmId=null
 const tabs=['unit','air','navy','tech','aid']
 let page=0,group='air'
 function tactical(s){
   const army=$('army'),tactics=$('tactics')
   army.replaceChildren();tactics.replaceChildren()
   const add=(parent,name,fn,active,key)=>{
     const el=document.createElement('button');el.textContent=name;el.onclick=fn;el.id=key
     el.classList.toggle('chosen',active);parent.append(el)
   }
   for(const [g,name] of [['air','空军'],['navy','舰队'],['both','全军']])
     add(army,name,()=>{group=g;tactical(combat.state)},g===group,'army-'+g)
   for(const [id,name] of Object.entries(orders)){
     const selected=group==='both'?s.orders.air.id===id&&s.orders.navy.id===id:s.orders[group].id===id
     add(tactics,name,()=>{
       const ok=combat.order(group,id,s.route)
       tactical(combat.state)
       $('order-info').textContent=ok?'已下令 · '+name+(group==='both'&&!s.infrastructure.admiral&&!(s.pilot?.rank>=8)&&!['back','hold'].includes(id)?'（仅空军，舰队需指挥部）':''):group==='navy'&&!s.infrastructure.admiral&&!(s.pilot?.rank>=8)?'远征需海军指挥部':id==='push'?'需要先发现敌营':id==='focus'?'请在地图点击可见敌方单位附近':'请先在地图选择航点'
     },selected,'order-'+id)
   }
   $('order-info').textContent='空军 · '+orders[s.orders.air.id]+'　舰队 · '+orders[s.orders.navy.id]
 }
 function chart(s){
   const p=scene.telemetry,grid=gridName
   drawMap(map,scene,combat,s,false)
   $('sector').textContent=regions[s.region].name+'　/　'+grid(p)+'　·　北 ↑'
   $('chart-note').textContent=s.route?('炮击圈 210m · ')+grid(s.route)+' · '+Math.round(Math.hypot(s.route.x-p.x,s.route.y-p.y))+' 米':s.found?'敌方基地已锁定 · '+grid(combat.installations[0]):s.intel?'截获敌方电讯 · 搜索黄色虚线区':'守备 · 击退 5 个来袭目标并建设一次'
   $('chart-enemy').disabled=!s.found
   const q=s.route&&s.posts.find(a=>Math.hypot(a.x-s.route.x,a.y-s.route.y)<270)
   if(q)$('chart-note').textContent=q.name+' · '+controlLabel(q)+' '+Math.round(q.progress*100)+'%　我方占领后 · '+q.reward
   tactical(s)
 }
 function accounts(s,market){
   const labels={harbor:'基地直属',oil:'石油平台',airport:'中立机场',port:'海军港口',rocket:'导弹基地'}
   const el=$('accounts'),body=el.querySelector('div')
   let invested=0,income=0
   body.replaceChildren()
   for(const [key,a] of Object.entries(s.accounts)){
     if(!a.spent&&!a.gold&&!a.repair&&!a.built&&!a.damage&&!a.blocks)continue
     const label=market.find(g=>g.id===key)?.name||labels[key]||key
     const row=document.createElement('section'),net=a.gold+a.refund-a.spent
     const effects=[a.kills&&a.kills+' 击破',a.damage&&Math.round(a.damage)+' 伤害',a.repair&&Math.round(a.repair)+' 修复',a.built&&a.built+' 出动',a.blocks&&a.blocks+' 拦截'].filter(Boolean)
     row.innerHTML='<b>'+label+'</b><span>投入 '+a.spent+'</span><span>收入 '+a.gold+'</span><span>撤编 +'+a.refund+'</span><strong>净额 '+(net>0?'+':'')+net+'</strong><small>'+effects.join(' · ')+'</small>'
     body.append(row)
     if(a.spent){invested+=a.spent;income+=a.gold+a.refund}
   }
   body.append('按本局累计计算。收益归于完成击破的单位或生产设施，基地直属与中立据点单列。减伤、供电等间接收益不折算金币。')
   el.querySelector('summary').textContent='投资与战果　累计投入 '+invested+'　回款 '+income+'　净额 '+(income-invested)+(invested?'　回报率 '+Math.round((income-invested)/invested*100)+'%':'')
 }
 function returns(g,s){
   const a=s.accounts[g.id]
   if(g.id==='mint'){
     const net=(a?.spent||0)-(a?.gold||0)-(a?.refund||0)
     const next=Math.ceil(g.cost/9),first=Math.max(0,Math.ceil(s.nextIncome-s.elapsed))
     return (g.level?'累计 +'+(a?.gold||0)+(net<=0?' · 已回本':' · 约 '+(first+10*(Math.ceil(net/(9*g.level))-1))+' 秒回本'):'每分钟 +54')+(g.level<g.limit?'　新一级 '+next+' 期回本':'')
   }
   if(!a?.spent)return g.tab==='aid'?'单次购买 · 不占电力':''
   return '投入 '+a.spent+' · 回款 '+(a.gold+a.refund)+(a.kills?' · 击破 '+a.kills:a.repair?' · 修复 '+Math.floor(a.repair):a.built?' · 出动 '+a.built:'')
 }
 function render(){
   const s=combat.state,h=s.home
   if(!h)return
   $('nav-map').classList.toggle('chosen',mode==='map');$('nav-store').classList.toggle('chosen',mode==='store')
   $('store').hidden=mode!=='store'
   $('overview').hidden=mode!=='map'
   $('funds').textContent='◆ '+s.coins+' 金币'
   const troops=combat.defenders.filter(a=>!a.dead&&!a.ground)
   $('garrison').textContent=(s.strikeCount?'反攻机 '+s.strikeCount+'　':'')+'基地 '+Math.ceil(h.hp)+' / '+h.maxHp+'　空军 '+troops.filter(a=>!a.marine).length+'　舰艇 '+troops.filter(a=>a.marine).length+'　'+Math.ceil(s.production)+' 秒后补编'
   if(mode==='map'){
     const w=s.war
     $('war-info').textContent=w?'敌指挥官 · '+w.title+'　'+w.style+'　/　燃料 '+Math.floor(w.fuel)+'（+'+w.oil.toFixed(1)+'/秒）　装备 '+Math.floor(w.parts)+'（+'+w.fabrication.toFixed(1)+'/秒）　出机 '+Math.round(w.air*100)+'%　舰队 '+(w.loss.base2?'停产':Math.round(w.sea*100)+'%')+'　'+(w.coordination?'协同正常':'协同中断')+'　侦测 '+Math.round(w.vision*(s.destroyed.includes('sensor')?.65:1)*100)+'%':''
     drawStudy($('fort-preview'),'harbor','harbor');chart(s)
     $('defense-info').textContent=s.raidCount?'警报　'+s.raidCount+' 个目标进入防区':'防区安全　/　守住蓝色基地'
     return
   }
   for(const id of tabs)$('tab-'+id).classList.toggle('chosen',id===tab)
   const market=[...combat.market,...combat.supportMenu]
   accounts(s,market)
   const used=pool=>market.filter(g=>g.pool===pool).reduce((n,g)=>n+g.level,0)
   $('power-meter').textContent='供电 '+s.powerUsed+' / '+s.powerMax
   $('logistics').querySelector('b').style.width=Math.min(100,100*s.powerUsed/s.powerMax)+'%'
   $('slots').textContent='炮位 '+used('pad')+'/4　泊位 '+used('dock')+'/'+s.berths
   $('profits').textContent='守军已赚 ◆ '+s.guardIncome
   $('build-progress').textContent=s.stage+'　+'+(10+9*s.infrastructure.mint+(s.held.oil?12:0))+' / 10s'
   $('shelves').replaceChildren()
   const list=market.filter(g=>g.tab===tab)
   const pager=$('build-list')
   pager.replaceChildren()
   if(tab!=='aid')for(let i=0;i<list.length;i+=3){
     const button=document.createElement('button')
     button.classList.toggle('chosen',page===i);button.dataset.page=i
     button.textContent=list.slice(i,i+3).map(g=>g.name.split(' · ')[0].replace(/前线|复合|联合|潮汐|棱镜|双联|破浪|苍潮|长弓|白鹭/g,'')).join(' / ')
     button.onclick=()=>{page=i;confirmId=null;render()};pager.append(button)
   }
   for(const g of list.slice(page,page+3)){
     const card=document.createElement('article')
     const aid=tab==='aid'
     const wing=s.wings[g.id]
     const building=combat.defenders.find(a=>(a.bay===g.id||a.type===g.id&&a.ground)&&!a.dead&&!a.factory)
     const status=wing?.map(({wait,unit:a})=>wait?Math.ceil(wait)+' 秒':!a||a.dead?g.id==='hammer'&&!s.found?'待侦察':'待命':a.takeoff?'起飞':g.id==='hammer'?a.bombs?'载弹 '+a.bombs:'返航':g.id==='medic'?a.repairing?'抢修':'巡逻':'拦截').join(' · ')
     const power=g.power?'用电 '+g.power:'供电 +45'
     card.innerHTML='<canvas width="250" height="150"></canvas><strong>'+g.name+'</strong><small>'+(aid?'◆ '+g.cost+' · '+g.cd+' 秒冷却':g.level+'/'+g.limit+'　'+power)+'</small><p>'+g.info+'</p><div class="wing-status"></div><div class="investment"></div><div class="build-actions"><button></button></div>'
     card.querySelector('.wing-status').textContent=status||(building?.facility?'耐久 '+Math.ceil(building.hp)+'/'+building.maxHp:'')||(g.pool?(g.pool==='pad'?'共用炮位':'共用泊位')+' · 剩余 '+g.available:g.id==='depot'&&s.baseAlert?'受击中 · 维修效率 25%':g.id==='grid'?'当前余电 '+(s.powerMax-s.powerUsed):'')
     if(aid)card.querySelector('.wing-status').textContent=g.id==='barrage'?(s.route?'目标 '+gridName(s.route)+' · '+Math.round(s.route.x)+', '+Math.round(s.route.y):'尚未标点'):g.id==='rescue'?'基地缺损 '+Math.ceil(h.maxHp-h.hp)+' · 本机 '+Math.ceil(s.maxHp-s.hp):'在役 '+troops.filter(a=>a.factory==='relief').length+' / 6'
     card.querySelector('.investment').textContent=returns(g,s)
     if(building?.tier)drawBuilding(card.firstChild,building.model,building.tier,false,s.pilot?.rank>=2?1:0)
     else drawStudy(card.firstChild,g.model||g.id,g.model||g.id)
     const b=card.querySelector('button')
     b.id='buy-'+g.id;b.disabled=!!g.block||g.cost>s.coins
     b.textContent=g.block||('◆ '+g.cost+(s.coins<g.cost?'　缺 '+(g.cost-s.coins):aid?'　呼叫':'　部署'))
     b.onclick=()=>{
       if(aid?combat.requestAid(g.id):combat.buy(g.id)){
         confirmId=null
         $('store-note').textContent=g.name+(aid?'已受理　−':'部署成功　−')+g.cost+' 金币'+(g.id==='hammer'&&!s.found?'　侦察到敌营后自动出击':'')
         render();refresh()
       }
     }
     if(g.refund){
       const r=document.createElement('button')
       r.id='retire-'+g.id;r.className='retire'
       r.textContent=confirmId===g.id?'确认 +'+g.refund:'撤编'
       r.onclick=()=>{
         if(confirmId!==g.id){
           confirmId=g.id
           $('store-note').textContent='再次点击撤编 '+g.name+'，释放 '+g.power+' 电力，返还 '+g.refund+' 金币。'+(g.id==='bulwark'?'基地当前生命和上限将减少 120 点。':'')
         }else if(combat.retire(g.id)){
           confirmId=null
           $('store-note').textContent=g.name+'已撤编　+'+g.refund+' 金币'
           refresh()
         }
         render()
       }
       b.after(r)
     }
     $('shelves').append(card)
   }
 }
 function choose(id){
   tab=id;page=0;confirmId=null
   $('store-note').textContent={aid:'开局即可购买。点 M 战区地图标记炮击位置，再回到本页呼叫。继续飞行后炮弹落地。',unit:'击杀收益 100% · 守军 50% · 每 10 秒 +10。击退 5 个来袭目标并建设，首奖 60。',navy:'直接部署消耗泊位。船厂可持续补舰。建成海军指挥部后，按 M 指挥舰队。',air:'购买编制后自动补充战损。轰炸机在发现敌营后出击，有空闲巡逻机时调 1 架护航。',tech:'发电站增加供电，军事研究所解锁高级单位。电力不足会降低火力和生产效率。'}[id]
   render()
 }
 for(const id of tabs)$('tab-'+id).onclick=()=>choose(id)
 function close(){
   if(editor.visible)editor.close()
   modal.hidden=true;clear();audio.unlock();$('flight').focus({preventScroll:true});refresh()
 }
 function open(tab){
   const s=combat.state
   if(!s.active||s.over||s.selecting||!s.home)return
   clear();audio.suspend();mode=tab;modal.hidden=false
   $('accounts').open=false;choose('unit')
   modal.querySelector('.post-sheet').scrollTop=0
 }
 function go(a){const q=combat.state.posts.find(o=>Math.hypot(o.x-a.x,o.y-a.y)<200)||a;combat.waypoint(q.x,q.y);chart(combat.state)}
 map.onclick=e=>{
   const pt=map.getBoundingClientRect(),rot=$('flight').classList.contains('portrait-landscape')
   go({x:size*(rot?(e.clientY-pt.top)/pt.height:(e.clientX-pt.left)/pt.width),y:size*(rot?(pt.right-e.clientX)/pt.width:(e.clientY-pt.top)/pt.height)})
 }
 $('chart-base').onclick=()=>go(combat.state.home)
 $('chart-enemy').onclick=()=>{combat.waypoint(null,null);chart(combat.state)}
 $('post-close').onclick=close
 for(const id of ['map','store']){
   $('nav-'+id).onclick=()=>open(id)
   $('open-'+id).onclick=()=>open(id)
 }
 return {get visible(){return !modal.hidden},open,close,key(code){
   if(editor.visible)return editor.key(code)
   const tab=code==='KeyM'?'map':code==='KeyB'?'store':null
   if(tab&&tab!==mode)open(tab)
   else if(tab||code==='Escape')close()
 }}
}
