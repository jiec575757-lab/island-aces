import {drawBuilding} from './upgrade-preview.js'
import {chassis} from './foundry.js'
const $=id=>document.getElementById(id)
export function planner(combat,scene,refresh){
 const panel=document.createElement('section')
 panel.className='ui overlay40';panel.hidden=true;panel.id='planner'
 $('flight').append(panel)
 panel.innerHTML=`<article class="plan40 sheet40"><header><b>基地布局　/　北 ↑</b><span id="fund40"></span><button id="zoom40">全射程</button><button id="close40">返回 B</button></header>
 <div class="planBody"><div id="catalog40"></div><canvas width="760" height="760" id="grid40"></canvas><aside id="info40"></aside></div>
 <footer><button id="save40">保存阵型</button><button id="load40">套用阵型</button><button id="preset40">环形防线</button><span id="note40" role="status"></span></footer></article>`
 const map=$('grid40'),ctx=map.getContext('2d'),note=t=>$('note40').textContent=t
 let item,unit,drag,ghost,zoom=1,rotation=0,terrain
 const list=()=>combat.defenders.filter(a=>a.ground&&!a.dead&&a.tier)
 const id=a=>a.bay||a.type
 const assets=()=>combat.market.filter(a=>a.pool!=='dock'&&a.id!=='medic')
 const icons=new Map()
 function icon(key,tier){
   const code=key+tier
   if(!icons.has(code)){
     const c=document.createElement('canvas');c.width=c.height=200
     drawBuilding(c,key,tier,true);icons.set(code,c)
   }
   return icons.get(code)
 }
 function draw(){
   const h=combat.state.home,c=ctx
   if(!terrain){
     terrain=document.createElement('canvas');terrain.width=terrain.height=380
     const b=terrain.getContext('2d')
     for(let y=0;y<380;y++)for(let x=0;x<380;x++){
       const X=h.x+(x-190)*2/zoom,Y=h.y+(y-190)*2/zoom
       b.fillStyle=scene.isLand(X,Y)?scene.groundAt(X,Y)>6?'#375758':(x+y)%7?'#2a5356':'#305659':(y*53+x*79)%19?'#113859':'#19486b'
       b.fillRect(x,y,1,1)
     }
   }
   c.imageSmoothingEnabled=false;c.drawImage(terrain,0,0,760,760)
   c.save();c.translate(380,380);c.scale(zoom,zoom)
   c.strokeStyle='#75ccdc35';c.lineWidth=1/zoom
   for(let i=-2200;i<=2200;i+=40){c.beginPath();c.moveTo(i,-2200);c.lineTo(i,2200);c.moveTo(-2200,i);c.lineTo(2200,i);c.stroke()}
   function ring(x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=2/zoom;c.stroke();c.fillStyle=col+'12';c.fill()}
   c.setLineDash([6,6]);ring(0,0,282,'#85d5cd');c.setLineDash([])
   c.fillStyle='#132838';c.fillRect(-125,-125,250,250)
   function stamp(k,t,x,y,yaw,w){c.save();c.translate(x,y);c.rotate(yaw);c.drawImage(icon(k,t),-w/2,-w/2,w,w);c.restore()}
   stamp('harbor',1,0,0,h.yaw,280)
   const p=ghost||unit
   if(p&&item){
     const x=p.x-h.x,y=p.y-h.y,r=range()
     if(r)ring(x,y,r,'#59ffdb')
     if(['control','sensorBlue','flak','samBlue','prism','shore'].includes(item.id))ring(x,y,125,'#ffc465')
   }
   for(const a of list()){
     const x=a.x-h.x,y=a.y-h.y
     if(unit===a)ring(x,y,37,'#ffce6d')
     stamp(a.model,a.tier,x,y,a.yaw,78)
     c.fillStyle='#132433';c.fillRect(x-22,y+29,44,5)
     c.fillStyle=a.hp<a.maxHp*.5?'#ff7045':'#70f4da';c.fillRect(x-22,y+29,44*a.hp/a.maxHp,5)
     c.fillStyle='#fff';c.font='bold 16px monospace';c.fillText(a.tier,x+22,y-18)
   }
   if(ghost&&item){
     const x=ghost.x-h.x,y=ghost.y-h.y
     ring(x,y,36,combat.validPlot(unit,ghost)?'#6cffe4':'#ff7045')
     c.globalAlpha=.7;stamp(item.model,unit?.tier||1,x,y,rotation,78)
   }
   c.restore()
 }
 function range(){return ({flak:460,samBlue:880,shore:1250,prism:480,sensorBlue:620+500*(unit?.tier||1),depot:160+20*(unit?.tier||1),airshop:360})[item.id]||0}
 function render(){
   const s=combat.state,cat=$('catalog40'),info=$('info40')
   $('fund40').textContent='◆ '+s.coins+'　电力 '+s.powerUsed+' / '+s.powerMax
   cat.replaceChildren()
   for(const g of assets()){
     g.model=({patrol:'hangarPatrol',lancer:'hangarLancer',hammer:'hangarHammer'})[g.id]||g.id
     const b=document.createElement('button');b.dataset.buy=g.id
     b.innerHTML=g.name+'<small>'+(g.level&&!g.pool?'已建 · Lv.'+g.level:g.block||'◆ '+g.cost+'　⚡ '+g.power)+'</small>'
     if(g.id===item?.id){item=g;b.classList.add('on40')}
     b.onclick=()=>{item=g;unit=!g.pool&&list().find(a=>id(a)===g.id);rotation=unit?.yaw||0;ghost=null;note(unit?'已定位建筑，可直接拖动':g.block||'点击虚线内空地施工');render()}
     cat.append(b)
   }
   if(!item){info.innerHTML='<h3>部署守军</h3><p>从左侧选择建筑，点虚线内空地施工。拖动建筑调整位置，R 旋转。</p><p>防空炮、导弹、岸防炮与激光塔在雷达或火控塔 125 米内，火力或拦截效率提高 20%。</p><p>青圈为覆盖范围，金圈为协同距离。全射程模式可查看远程覆盖。</p>';draw();return}
   const n=unit?.tier||1,cost=item.pool?Math.ceil(item.cost*(.45+.25*n)):item.cost
   const label=chassis[item.model]?.[Math.min(n,3)-1]||item.name
   info.innerHTML='<canvas width="260" height="158"></canvas><h3>'+label+' · '+n+' 级</h3><p>'+item.info+'</p><b>'+(range()?range()+' m　':'')+(unit&&combat.linked(unit)?'协同 +20%':'')+'</b><p>'+(unit?'耐久 '+Math.ceil(unit.hp)+' / '+unit.maxHp:item.block||'建造 ◆ '+item.cost)+'</p>'
   drawBuilding(info.firstChild,item.model,n,false,s.pilot?.rank>=2?1:0)
   function action(label,fn,disabled=false){
     const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn;info.append(b)
   }
   action('旋转 90° · R',rotate)
   if(unit){
     const full=item.pool?n>=3:!!item.block
     action(full?item.pool?'已满级':item.block:'升级 ◆ '+cost,()=>act('upgrade'),full)
     action('维修 ◆ '+Math.ceil((unit.maxHp-unit.hp)*.45),()=>act('repair'),unit.hp>=unit.maxHp)
     action('拆除 · 返还约 50%',()=>act('sell'))
   }
   draw()
 }
 function act(k,p){
   const balance=combat.state.coins
   const ok=combat.manage(k,k==='place'?item.id:unit,p)
   note(ok?k==='sell'?'已拆除 · 返还 '+(combat.state.coins-balance)+' 金币':'已完成 · 布局实时生效':'检查金币、供电、可建区域和建筑间距')
   if(ok&&k==='place')unit=list().findLast(a=>id(a)===item.id)
   if(ok&&k==='sell')item=unit=null
   ghost=null;render()
 }
 function rotate(){rotation+=Math.PI/2;if(unit)act('move',{...unit,yaw:rotation});else draw()}
 function point(e){
   const b=map.getBoundingClientRect(),h=combat.state.home,portrait=$('flight').classList.contains('portrait-landscape')
   const x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5
   return {x:h.x+Math.round((portrait?y:x)*76/zoom)*10,y:h.y+Math.round((portrait?-x:y)*76/zoom)*10,yaw:rotation}
 }
 map.onpointerdown=e=>{
   const p=point(e),a=list().find(v=>Math.hypot(v.x-p.x,v.y-p.y)<35)
   if(a){unit=a;item={id:id(a)};rotation=a.yaw;ghost=null;render()}
   drag={a,x:e.clientX,y:e.clientY};map.setPointerCapture(e.pointerId)
 }
 map.onpointermove=e=>{if(item&&(drag||!unit)){ghost=point(e);draw()}}
 map.onpointercancel=()=>{drag=ghost=null;draw()}
 map.onpointerleave=()=>{if(!drag){ghost=null;draw()}}
 map.onpointerup=e=>{
   if(!drag)return
   const prev=drag;drag=ghost=null
   if(!item||prev.a&&Math.hypot(prev.x-e.clientX,prev.y-e.clientY)<4){draw();return}
   act(unit?'move':'place',point(e))
 }
 $('zoom40').onclick=e=>{zoom=zoom===1?.155:1;e.target.textContent=zoom===1?'全射程':'返回近景';terrain=null;draw()}
 const key='aces-layout-4'
 $('save40').onclick=()=>{
   const h=combat.state.home
   try{localStorage.setItem(key,JSON.stringify(list().map(a=>[id(a),a.x-h.x,a.y-h.y,a.yaw])));note('已保存阵型 · 不含购买费用')}catch{note('存储空间不足')}
 }
 function apply(ring){
   const h=combat.state.home,buildings=list()
   let saved=[]
   if(!ring)try{saved=JSON.parse(localStorage.getItem(key))||[]}catch{}
   const q=buildings.map((a,i)=>{
     const t=i*Math.PI*2/buildings.length,j=saved.findIndex(v=>v[0]===id(a))
     if(ring)return [a,{x:h.x+266*Math.sin(t),y:h.y-266*Math.cos(t),yaw:t}]
     if(j<0)return [a,null]
     const [,x,y,yaw]=saved.splice(j,1)[0];return [a,{x:h.x+x,y:h.y+y,yaw}]
   })
   note(q.length&&!saved.length&&q.every(v=>v[1])&&combat.manage('layout',null,q)?'阵型已应用':'请先建造与阵型数量、类型一致的建筑')
   render()
 }
 $('load40').onclick=()=>apply(false);$('preset40').onclick=()=>apply(true)
 function close(){panel.hidden=true;refresh()}
 $('close40').onclick=close
 $('layout-open').onclick=()=>{panel.hidden=false;terrain=item=unit=drag=ghost=null;note('拖动调整位置 · R 旋转');render()}
 return {close,get visible(){return !panel.hidden},key(k){if(k==='Escape'||k==='KeyB')close();else if(k==='KeyR')rotate()}}
}