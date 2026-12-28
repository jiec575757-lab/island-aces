import {territory} from './capture.js'
import {wreck} from './war.js'
import {afloat,hull} from './ocean.js'
import {assets,stages,stageAt,sites,reveal,coordinate,sail} from './theater.js'
import {runway,taxi} from './siege.js'
export const size=8192, cells=size/64
// Power is reserved by a hangar license or a live emplacement, never by each sortie.
export const services=[
 {id:'barrage',name:'定点炮火',cost:220,cd:42,model:'shore',info:'M 标记落点。5 轮炮击覆盖半径 210 米，每轮 32 伤害，可打击低空、舰艇与设施。'},
 {id:'relief',name:'增援中队',cost:290,cd:65,model:'lancer',info:'增派 3 架游隼从基地起飞，接受空军指令。最多同时在役 6 架，战损不补编。'},
 {id:'rescue',name:'紧急维修',cost:185,cd:55,model:'medic',info:'立即恢复本机 35% 最大生命、基地 160 耐久、每座存活设施 50 耐久。'}
]
export const goods=[
 {id:'flak',tab:'unit',name:'岸防近防炮',cost:80,limit:4,power:6,pool:'pad',info:'460 米速射炮，优先拦截近距离敌机。'},
 {id:'frigate',tab:'navy',name:'苍潮护卫舰',cost:140,limit:2,power:10,pool:'dock',info:'780 米舰炮，优先攻击敌舰，兼顾防空。'},
 {id:'patrol',tab:'air',name:'战斗机机库',cost:120,step:65,limit:3,power:9,info:'每批多出动 1 架，在役上限增加 2 架。'},
 {id:'samBlue',tab:'unit',name:'长弓防空阵地',cost:125,limit:4,power:11,pool:'pad',info:'射程 880 米，每 3 秒发射导弹，优先打击轰炸机。'},
 {id:'cruiser',tab:'navy',name:'破浪驱逐舰',cost:215,limit:2,power:16,pool:'dock',info:'1,240 米反舰导弹，专攻舰艇。需要近防炮掩护。'},
 {id:'grid',tab:'tech',name:'潮汐发电站',cost:95,step:50,limit:4,power:0,info:'每级增供 45 电，最高 280。'},
 {id:'lancer',tab:'air',name:'重型机库 · 游隼',cost:135,limit:2,power:10,info:'前出 650 米拦截来袭战机，阵亡后 28 秒补编。'},
 {id:'medic',tab:'air',name:'白鹭抢修机',cost:115,limit:1,power:8,info:'每秒修复受损炮台或舰艇 5 点耐久，阵亡后 32 秒补编。'},
 {id:'hammer',tab:'air',name:'轰炸机库 · 重锤',cost:185,limit:2,power:14,info:'发现敌营后每架携 8 枚重弹突袭，抽调巡逻机护航。返航后 35 秒再出动。'},
 {id:'depot',tab:'unit',name:'前线维修站',cost:85,limit:3,step:45,power:8,info:'靠近按 F 停机修复，每秒 3 / 4 / 5 点。被毁需重建。'},
 {id:'bulwark',tab:'unit',name:'复合装甲墙',cost:110,limit:3,step:55,power:6,info:'每级基地 +120 耐久，建筑减伤 6%。'},
 {id:'control',tab:'tech',name:'联合火控塔',cost:100,limit:3,step:60,power:10,info:'守军火力每级 +12%，生产间隔 −2 秒。'}
]
goods.push(...assets)
for(const g of goods)Object.assign(g,{power:({flak:10,samBlue:20,patrol:25,hammer:22,cruiser:22,frigate:15,depot:15,lancer:18,control:16,bulwark:10})[g.id]??g.power})
const byId=Object.fromEntries(goods.map(g=>[g.id,g]))
const price=(item,level)=>item.cost+level*(item.step||0)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const at=(p,a,r)=>({x:p.x+Math.sin(a)*r,y:p.y-Math.cos(a)*r})
const bearing=(a,b)=>Math.atan2(b.x-a.x,a.y-b.y)
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
export function plan(random,scene){
 const yaw=Math.floor(random()*4)*Math.PI/2
 const edge=(depth,x)=>at(at({x:size/2,y:size/2},yaw,depth-size/2),yaw+Math.PI/2,x)
 let best=-1,home
 const start=(random()-.5)*5960
 for(let j=0;j<18;j++){
   const p=edge(405,clamp(start+(j%2?-1:1)*Math.ceil(j/2)*133,-3480,3480))
   let water=0
   for(let i=0;i<24;i++){
     const v=at(p,i*Math.PI/12,228)
     if(!scene.isLand?.(v.x,v.y))water++
   }
   if(water>best){home={...p,yaw};best=water}
   if(water>=10)break
 }
 const spawn={...at(home,yaw,-264),yaw}
 const enemy={...edge(4400+random()*2870,(random()-.5)*6450)}
 enemy.yaw=bearing(enemy,home)
 return {spawn,home,enemy}
}
export function defense({scene,state:s,home,enemy,emit,hit,blast,sound,actors,effects,lose,targets=actors,rules}){
 const live=a=>a.hostile&&!a.dead&&!a.ground&&!a.marine&&!a.takeoff
 const extra=[],rounds=[],seen=new Uint8Array(cells*cells),lots=[]
 let serial=0,warning=-10,alert=0
 const hp=s.difficultyId==='easy'?500:s.difficultyId==='normal'?430:400
 Object.assign(home,{type:'harbor',model:'harbor',ground:true,hp,maxHp:hp,height:46,hitRadius:116,hostile:false,shot:0})
 scene.moorings=[]
 scene.prepareField?.(home)
 home.z=scene.groundAt(home.x,home.y)+1
 for(let d=388;d<=690&&lots.length<2;d+=28)for(let i=0;i<64&&lots.length<2;i++){
   const a=home.yaw+2.399*i,p=at(home,a,d)
   if(Math.min(p.x,p.y,size-p.x,size-p.y)<65||lots.some(q=>dist(q,p)<116))continue
   for(const yaw of [a+Math.PI/2,a,a+.7]){
     if(afloat(scene,p.x,p.y,yaw,[48,13])){lots.push({...p,yaw});break}
   }
 }
 Object.assign(s,{guardIncome:0,guardCarry:0,powerUsed:0,powerMax:100,wings:{medic:[],lancer:[],hammer:[]},infrastructure:{...Object.fromEntries(assets.map(g=>[g.id,0])),grid:0,depot:0,bulwark:0,control:0},buildCount:0,repelled:0,counter:false,repairRadius:0,inHarbor:false,navalThreat:0,nextIncome:10,coins:150,earnedCoins:0,found:false,home,fieldSize:size,hangars:0,production:24,patrolCount:0,baseAlert:0,explored:seen,berths:lots.length,route:null,raidCount:0})
 Object.assign(s,{orders:{air:{id:'hold'},navy:{id:'hold'}},posts:sites(scene,home,enemy),sensors:[],phaseIndex:0,stage:stages[0],held:{},income:10,radarBonus:0,station:null,shieldTime:0})
 scene.moorings=s.posts.filter(q=>!q.ground).map(q=>({x:q.x,y:q.y,r:50}))
 for(let i=lots.length-1;i>=0;i--)if(!afloat(scene,lots[i].x,lots[i].y,lots[i].yaw,[48,13]))lots.splice(i,1)
 s.berths=lots.length
 // Keep historical costs after demolition. Sortie income belongs to the firing unit's producer.
 const accounts=s.accounts={},readyAt={},salvos=[]
 function record(id){
   return accounts[id]??={spent:0,refund:0,gold:0,kills:0,damage:0,built:0,repair:0,blocks:0}
 }
 function restore(id,obj,amount){
   const n=Math.max(0,Math.min(obj.maxHp-obj.hp,amount))
   if(n){record(id).repair+=n;obj.hp+=n}
 }
 function supportMenu(){
   return services.map(g=>{
     const wait=Math.ceil(Math.max(0,(readyAt[g.id]||0)-s.elapsed))
     const block=wait?wait+' 秒冷却':
       g.id==='barrage'&&!s.route?'请先用 M 标点':
       g.id==='relief'&&extra.filter(a=>a.factory==='relief'&&!a.dead).length>3?'援军在役上限':
       g.id==='rescue'&&s.hp>=s.maxHp&&home.hp>=home.maxHp&&!extra.some(a=>a.ground&&!a.dead&&a.hp<a.maxHp)?'无损伤':''
     return {...g,block,tab:'aid'}
   })
 }
 function requestAid(id){
   const g=supportMenu().find(a=>a.id===id)
   if(!g||g.block||!s.active||s.over||s.selecting||s.coins<g.cost)return false
   s.coins-=g.cost;record(id).spent+=g.cost
   if(s.report)s.report.spent+=g.cost
   readyAt[id]=s.elapsed+g.cd
   if(id==='barrage'){
     const q={...s.route,z:scene.groundAt(s.route.x,s.route.y)+2}
     for(let i=0;i<5;i++)salvos.push({point:q,time:s.elapsed+1.2+i*.55,i})
     sound('missile-launch',scene.telemetry)
   }else if(id==='relief'){
     for(let i=0;i<3;i++){
       const a={type:'lancer',factory:id,model:'lancer',id:serial++,age:0,yaw:home.yaw,cruise:145,hp:34,maxHp:34,shot:.2,hostile:false}
       queueFlight(a,i===1?-1:1,i*.55)
       record(id).built++
     }
   }else{
     restore(id,s,s.maxHp*.35);restore(id,home,160)
     for(const a of extra)if(a.ground&&!a.dead)restore(id,a,50)
     blast(scene.telemetry,45,'repair');blast(home,140,'repair')
   }
   emit('support',{text:g.name+' · 已执行'})
   return true
 }
 function barrage(){
   for(let j=salvos.length-1;j>=0;j--){
     const shell=salvos[j],q=shell.point,left=shell.time-s.elapsed
     const end=at(q,shell.i*2.4,shell.i?112:0)
     end.z=scene.groundAt(end.x,end.y)+2
     if(left>0){
       if(!shell.fired&&left<=1){
         shell.fired=true
         effects().push({kind:'artillery',x:end.x-120,y:end.y+160,z:395,yaw:.64,end,life:left,maxLife:left})
       }
       continue
     }
     salvos.splice(j,1)
     blast(end,56);sound('explosion',end)
     let coreHit=false
     for(const a of targets()){
       if(!a.hostile||a.dead||a.submerged||dist(a,q)>210||(!a.ground&&!a.marine&&a.z>150))continue
       if(a.type==='hq'||a.type==='boss'){if(coreHit)continue;coreHit=true}
       deliver('barrage',a,32)
       if(s.over)return
     }
   }
 }
 let sourceId=null
 function deliver(id,target,amount){
   sourceId=id
   const before=target.hp
   try{hit(target,amount,false,true,true,id==='barrage'?'定点炮火':'基地部队')}
   finally{
     if(id)record(id).damage+=Math.max(0,before-Math.max(0,target.hp))
     sourceId=null
   }
 }
 const command=coordinate(s,home,targets,emit)
 const clocks={},workshops=['yard','dock','subBay','swarmBay']
 const structures=Object.keys(s.infrastructure)
 const flightBuildings={patrol:'hangarPatrol',lancer:'hangarLancer',hammer:'hangarHammer'}
 function flightBuilding(id,n){
   const model=flightBuildings[id]
   if(!model)return
   let a=extra.find(v=>v.model===model&&!v.dead)
   if(!a){
     const pos=at(home,home.yaw+({patrol:0,lancer:1.57,hammer:-1.57}[id]),140)
     a={...pos,type:model,model,bay:id,ground:true,facility:true,hostile:false,yaw:home.yaw,z:scene.groundAt(pos.x,pos.y)+1,height:19,shot:0,hitRadius:22,hp:130,maxHp:130}
     extra.push(a)
   }
   if(!n){a.dead=true;return}
   const max=130+(n-1)*45
   a.hp=Math.min(max,a.hp+Math.max(0,max-a.maxHp));a.maxHp=max;a.unitScale=.94+.05*n
 }
 const count=id=>extra.filter(a=>a.type===id&&!a.factory&&!a.dead).length
 const level=g=>g.id==='patrol'?s.hangars:s.infrastructure[g.id]??s.wings[g.id]?.length??count(g.id)
 const occupied=pool=>extra.filter(a=>!a.dead&&byId[a.type]?.pool===pool)
 function stock(){
   return goods.map(g=>{
     const n=level(g),limit=g.pool==='dock'?lots.length:g.limit
     const available=limit-(g.pool?occupied(g.pool).length:n)
     const block=!s.infrastructure.research&&['aegis','hammer','subBay','dock'].includes(g.id)?'需研究所':n>=limit?(limit?'已满编':'无泊位'):!available?(g.pool==='pad'?'炮位已满':'泊位已满'):
       g.power&&s.powerUsed+g.power>s.powerMax?'缺电 '+(s.powerUsed+g.power-s.powerMax):''
     const refund=n?Math.floor(price(g,n-1)/2):0
     return {...g,level:n,cost:price(g,n),limit,available,block,refund}
   })
 }
 const buildings=()=>extra.filter(a=>a.ground&&!a.dead&&!a.decor)
 const linked=a=>['flak','samBlue','shore','prism'].includes(a.type)&&extra.some(v=>!v.dead&&['control','sensorBlue'].includes(v.type)&&dist(v,a)<=125)
 const bonus=a=> (1+.32*((a.tier||1)-1))*(linked(a)?1.2:1)
 function valid(a,q,skip=[]){
   if(!q||!Number.isFinite(q.x+q.y)||dist(q,home)>282)return false
   if(Math.abs(q.x-home.x)<126&&Math.abs(q.y-home.y)<146||Math.abs(q.x-home.x)<146&&Math.abs(q.y-home.y)<126)return false
   return !buildings().some(v=>v!==a&&!skip.includes(v)&&dist(v,q)<72)
 }
 function move(a,q){
   if(!buildings().includes(a)||!valid(a,q))return false
   Object.assign(a,{x:q.x,y:q.y,z:scene.groundAt(q.x,q.y)+1})
   if(Number.isFinite(q.yaw))a.yaw=q.yaw
   return true
 }
 function autoPlace(a){
   if(valid(a,a))return a
   for(const r of [254,177,280])for(let i=0;i<72;i++){
     const p=at(home,i*2.399,r)
     if(valid(a,p))return p
   }
 }
 function manage(action,a,q){
   if(!s.active||s.over||s.selecting)return false
   if(action==='place'){
     const item=stock().find(g=>g.id===a)
     if(!item||item.level&&!item.pool||!valid(null,q)||item.pool==='dock'||a==='medic'||!buy(a))return false
     return move(buildings().findLast(v=>(v.bay||v.type)===a),q)
   }
   if(action==='layout'){
     if(!Array.isArray(q)||q.length!==buildings().length||q.some(([v,p],i)=>!buildings().includes(v)||!valid(v,p,buildings())||q.slice(i+1).some(([,o])=>dist(p,o)<72)))return false
     for(const [v,p] of q)Object.assign(v,{x:p.x,y:p.y,z:scene.groundAt(p.x,p.y)+1,yaw:p.yaw||0})
     return true
   }
   if(!buildings().includes(a))return false
   const id=a.bay||a.type
   if(action==='move')return move(a,q)
   if(action==='sell'){
     for(let i=0;i<5&&!a.dead;i++)if(!retire(id,a))return false
     return a.dead
   }
   const upgrade=action==='upgrade'
   if(upgrade&&!byId[id].pool)return buy(id)
   if(upgrade&&a.tier>=3||!upgrade&&action!=='repair')return false
   const cost=upgrade?Math.ceil(byId[id].cost*(.45+.25*a.tier)):Math.ceil((a.maxHp-a.hp)*.45)
   if(cost<=0||s.coins<cost)return false
   s.coins-=cost;record(id).spent+=cost
   if(s.report)s.report.spent+=cost
   if(upgrade){a.investment=(a.investment||0)+cost;a.tier++;a.maxHp+=35;a.hp+=35;a.built=s.elapsed}
   else restore(id,a,a.maxHp)
   return true
 }
 function buy(id){
   const item=stock().find(g=>g.id===id)
   if(!s.active||s.over||s.selecting||!item||s.coins<item.cost||item.block)return false
   if((item.pool==='pad'||!item.pool&&!item.level&&id!=='medic')&&!autoPlace({}))return false
   record(id).spent+=item.cost;s.buildCount++
   if(id in s.infrastructure){
     const level=++s.infrastructure[id]
     const index=structures.indexOf(id)
     const pos=at(home,home.yaw+Math.PI+index*2*Math.PI/structures.length,222)
     if(id==='depot')Object.assign(pos,at(home,home.yaw+Math.PI,164))
     if(id==='bulwark'){home.maxHp+=120;home.hp+=120}
     if(id==='control')s.production=Math.min(s.production,24-level*2)
     if(id==='depot')s.repairRadius=160+level*20
     if(id==='grid')s.powerMax+=45
     const prev=extra.find(a=>a.type===id&&!a.dead)
     if(prev){prev.unitScale=1+.04*level;prev.hp+=55;prev.maxHp+=55}
     else{
       const hp=id==='depot'?155:175
       const a={...pos,yaw:home.yaw,z:scene.groundAt(pos.x,pos.y)+2,model:id,type:id,ground:true,facility:true,hostile:false,unitScale:1.04,hp,maxHp:hp,hitRadius:22,height:24,shot:0}
       extra.push(a)
       if(id==='depot')s.station=a
       if(workshops.includes(id))clocks[id]=id==='swarmBay'?4:12
     }
   }else if(id==='patrol')s.hangars++
   else if(id in s.wings)s.wings[id].push({wait:0,unit:null})
   else{
     const slot=[0,1,2,3].find(i=>!occupied(item.pool).some(a=>a.slot===i))
     const ship=item.pool==='dock',pos=ship?lots[slot]:at(home,home.yaw+.785+slot*1.571,144)
     const hp={flak:90,samBlue:75,frigate:165,cruiser:220}[id]
     extra.push({...pos,slot,type:id,model:id,yaw:pos.yaw??home.yaw,ground:!ship,marine:ship,water:ship?hull({type:id}):undefined,z:ship?2:home.z,
       hp,maxHp:hp,hitRadius:ship?30:14,height:ship?23:15,shot:.2,hostile:false})
   }
   flightBuilding(id,item.level+1)
   const built=buildings().findLast(a=>(a.bay||a.type)===id)
   if(built){
     if(!built.tier){const loc=autoPlace(built);if(loc)move(built,loc)}
     built.tier=item.pool?1:item.level+1;built.built=s.elapsed
   }
   if(s.report)s.report.spent+=item.cost
   s.powerUsed+=item.power;s.coins-=item.cost;sound('upgrade',home);return true
 }
 function retire(id,chosen){
   const item=stock().find(g=>g.id===id)
   if(!s.active||s.over||s.selecting||!item?.refund)return false
   if(id in s.infrastructure){
     const n=--s.infrastructure[id],a=extra.find(v=>v.type===id&&!v.dead)
     if(n){a.unitScale=1+.04*n;a.maxHp-=55;a.hp=Math.min(a.maxHp,a.hp)}
     else a.dead=true
     if(id==='grid')s.powerMax-=45
     if(id==='bulwark'){home.maxHp-=120;home.hp=Math.max(1,home.hp-120)}
     if(id==='depot'){s.repairRadius=n?160+n*20:0;if(!n){s.docked=false;s.station=null;s.inHarbor=false;s.repairSite=null}}
   }else if(id==='patrol'){
     s.hangars--
     for(const a of extra.filter(v=>v.type==='patrol'&&!v.dead).slice(3+s.hangars*2+s.infrastructure.commandBlue*3))a.dead=true
     s.patrolCount=count('patrol')
   }else if(id in s.wings){
     const {unit}=s.wings[id].pop()
     if(unit)unit.dead=true
   }else {
     const a=chosen||extra.findLast(a=>a.type===id&&!a.factory&&!a.dead)
     const salvage=Math.floor((a.investment||0)/2)
     s.coins+=salvage;record(id).refund+=salvage;a.dead=true
   }
   flightBuilding(id,item.level-1)
   for(const a of buildings())if(!item.pool&&(a.bay||a.type)===id)a.tier=item.level-1
   if(workshops.includes(id))trimLine(id,item.level-1)
   s.powerUsed-=item.power;s.coins+=item.refund;record(id).refund+=item.refund;return true
 }
 function queueFlight(a,lane,delay=0){
   for(const other of extra)if(!other.dead&&other.takeoff&&other.lane===lane)delay=Math.max(delay,3.85-other.takeoff.time)
   a.lane=lane;a.takeoff=runway(home,lane,delay)
   taxi(a,0,(x,y)=>scene.groundAt(x,y));extra.push(a)
 }
 function squad(){
   const n=Math.min(1+s.hangars,3+s.hangars*2+s.infrastructure.commandBlue*3-count('patrol'))
   for(let i=0;i<n;i++){
     const a={type:'patrol',id:serial++,model:'patrol',cruise:81,yaw:home.yaw,hp:18,maxHp:18,scale:.83,hostile:false,shot:.6,age:0}
     if(i>0){a.producer="patrol";record("patrol").built++}
     queueFlight(a,i%2?-1:1,i%2*.4)
   }
   s.patrolCount=count('patrol')
 }
 squad()
 function earn(a,guard=false){
   if(a.raid)s.repelled++
   let value=a.type==='facility'?32:a.ground||a.marine?45:a.elite?24:15
   if(guard){
     const gross=value+s.guardCarry
     value=Math.floor(gross/2);s.guardCarry=gross%2;s.guardIncome+=value
   }
   if(guard&&sourceId){const log=record(sourceId);log.gold+=value;log.kills++}
   emit('credit',{value,guard})
   s.coins+=value;s.earnedCoins+=value;return value
 }
 function discover(){
   if(s.found)return
   s.found=true;s.route=null
   emit('spawn',{type:'hq',name:'敌方总基地',detail:'坐标已标记，摧毁指挥中心获胜'})
   emit('support',{text:'锁定敌方总基地 · G 选择设施'})
 }
 function scan(p,radar=0){
   const radius=Math.min(2450,1020+s.radarBonus+radar*100+Math.max(0,p.z-100)*.6)
   s.scoutRadius=radius
   if(dist(p,enemy)<=radius||s.sensors.some(q=>dist(q,enemy)<q.radius))discover()
   const x=p.x/64,y=p.y/64,r=radius/64
   for(let i=Math.max(0,Math.floor(x-r));i<Math.min(cells,x+r);i++)for(let j=Math.max(0,Math.floor(y-r));j<Math.min(cells,y+r);j++)
     if((i+.5-x)**2+(j+.5-y)**2<r*r)seen[j*cells+i]=1
   if(s.route&&dist(s.route,p)<115)s.route=null
   if(!s.found&&s.counter){
     const width=s.elapsed>s.counterAt+90||s.infrastructure.sensorBlue?768:1536
     const sector=v=>Math.min(size-width,Math.floor(v/width)*width)
     s.intel={x:sector(enemy.x),y:sector(enemy.y),width}
   }
   const gaps=[p.y,size-p.x,size-p.y,p.x]
   const outward=[Math.cos(p.yaw),Math.sin(p.yaw),-Math.cos(p.yaw),-Math.sin(p.yaw)]
   const atEdge=Math.min(...gaps)<1
   const gap=atEdge?Math.min(...gaps):Math.min(...gaps.map((d,i)=>outward[i]>.01?d:Infinity))
   s.edgeMeters=Number.isFinite(gap)?Math.max(0,Math.ceil(gap)):0
   s.edgeName=['北','东','南','西'][gaps.indexOf(gap)]||''
   s.edge=atEdge?'limit':gap<Math.max(260,p.speed*2.2)?'near':''
 }
 function raid(a,dt){
   if(!a.raid)return
   const d=dist(a,home)
   if(d>(a.marine?1050:380))return
   if(a.shot>0)return
   const drone=a.type==='drone'
   if(drone&&d>100)return
   const building=extra.filter(v=>!v.dead&&!v.decor&&(v.ground||v.marine)&&dist(v,a)<190).sort((x,y)=>dist(x,a)-dist(y,a))[0]
   const fighter=extra.find(v=>['patrol','lancer','medic'].includes(v.type)&&!v.takeoff&&!v.dead&&dist(v,a)<180)
   const priority=extra.filter(v=>!v.dead&&v.facility&&dist(v,a)<(a.marine?1100:440)).sort((x,y)=>threat(y)-threat(x))[0]
   const economic=s.war?.commander===4&&a.type==='bomber'&&extra.find(v=>!v.dead&&['mint','grid','yard'].includes(v.type)&&dist(a,v)<600)
   const target=economic||(a.type==='bomber'||a.id%5===1?priority:null)||building||(s.elapsed>105&&a.id%3===0?null:fighter)||home
   const intensity=s.difficultyId==='easy'?.85:s.difficultyId==='normal'?1:1.08
   const damage=(a.marine?a.type==="warship"?24:16:drone?20:a.type==='bomber'?24:a.elite?13:9)*intensity*(1+Math.min(.85,Math.max(0,s.elapsed-120)/720))
   fire(a,target,damage*(s.enemyPower||1)*(a.marine?.82:1)*[.65,.82,.9,1,1.08][s.phaseIndex],true)
   a.shot=(a.marine?5.6:s.elapsed<80?3.3:2.8)/rules.pace
   if(drone){a.dead=true;blast(a,12)}
 }
 // Guided shots use moving endpoints and resolve only at impact.
 function fire(from,to,damage,enemy){
   const z=from.z+(from.marine?14:from.ground?15:0)
   const ttl=Math.max(.12,dist(from,to)/(enemy?210:380))
   const fx={kind:enemy||['strike','hammer','lancer','cruiser','samBlue','rocket','blueSub','dread'].includes(from.type)?'missile':'bullet',enemy,baseShot:true,x:from.x,y:from.y,z,life:ttl,maxLife:ttl,yaw:bearing(from,to),pitch:0,vx:0,vy:0,vz:0,trail:[]}
   const owner=from.factory||from.producer||(from.type==='patrol'||from.type==='strike'?'harbor':from.type)
   rounds.push({to,fx,damage,owner});effects().push(fx)
 }
 function shots(dt){
   for(let i=rounds.length-1;i>=0;i--){
     const {to,fx:e,damage,owner}=rounds[i]
     if(e.life<=0||to.dead||s.over){e.life=0;rounds.splice(i,1);continue}
     const z=to.z+(to.height||0)*.57
     e.vx=(to.x-e.x)/e.life;e.vy=(to.y-e.y)/e.life;e.vz=(z-e.z)/e.life
     e.yaw=bearing(e,to);e.pitch=Math.atan2(e.vz,Math.hypot(e.vx,e.vy))
     if(e.kind==='missile')e.trail.push([e.x,e.y,e.z,e.life])
     e.px=e.x;e.py=e.y;e.pz=e.z
     e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;e.life-=dt
     if(e.life>0)continue
     rounds.splice(i,1)
     if(!e.enemy){if(to.type==='hq')s.strikeHits++;deliver(owner,to,damage);continue}
     if(s.shieldTime>0&&(to===home||to.ground)){record('aegis').blocks++;blast(to,8,'phase');continue}
     to.hp=Math.max(0,to.hp-damage*(to===home||to.ground?1-s.infrastructure.bulwark*.06:1));blast({...to,z},to.hp?8:26)
     s.baseAlert=4
     if(s.elapsed-warning>7){emit('support',{text:'我方基地遭袭 · M 查看战况'});warning=s.elapsed}
     if(to.hp<=0){
       to.dead=true
       if(to===home){sound('explosion',home);lose();return}
       release(to)
     }
   }
 }
 function trimLine(id,n){
   const cap=id==='swarmBay'&&n?n*4+2*s.infrastructure.commandBlue:n
   for(const v of extra.filter(v=>v.factory===id&&!v.dead).slice(cap))v.dead=true
 }
 function release(a){
   if(!a.released)wreck(s,a)
   if(a.bay&&!a.released){
     const id=a.bay
     a.released=true;s.powerUsed-=byId[id].power*level(byId[id])
     if(id==='patrol')s.hangars=0
     else s.wings[id]=[]
     emit('support',{text:byId[id].name+'被毁 · 停止补编'})
     return
   }
   const item=byId[a.type]
   if(a.factory||a.released||!item)return
   if(a.facility){
     const n=s.infrastructure[a.type];s.infrastructure[a.type]=0;s.powerUsed-=n*item.power;a.released=true
     if(a.type==='depot'){s.docked=false;s.repairSite=null;s.inHarbor=false;s.station=null;s.repairRadius=0}
     if(a.type==='grid')s.powerMax=100
     if(a.type==='bulwark'){home.maxHp-=120*n;home.hp=Math.min(home.hp,home.maxHp)}
     if(a.type==='aegis')s.shieldTime=0
     emit('support',{text:item.name+'被摧毁 · B 重建'})
     return
   }
   if(!item.pool)return
   a.released=true;s.powerUsed-=item.power
   emit('support',{text:item.name+'被摧毁 · 释放 '+item.power+' 电力'})
 }
 // One support flight per campaign. Fly out, spend the actual payload and return.
 function scramble(){
   for(const side of [-1,1]){
     const a={type:'strike',id:serial++,side,model:'patrol',unitScale:.8,cruise:168,yaw:home.yaw,
       hp:32,maxHp:32,hostile:false,shot:0,bombs:6}
     queueFlight(a,side)
     if(side===-1)escort(a)
   }
   s.sortieSent=true;s.strikeHits=0
   emit('support',{text:'反攻编队起飞 · 两架攻击机前往敌营'})
 }
 function strike(a,dt,firepower){
   const core=actors().find(v=>v.type==='hq'&&!v.dead)
   if(!core)return
   const dest=a.bombs?core:home,d=dist(a,dest)
   if(!a.bombs&&d<150){a.dead=true;return}
   const course=bearing(a,dest)+(d<300&&a.bombs?a.side*1.38:0)
   const turn=clamp(Math.atan2(Math.sin(course-a.yaw),Math.cos(course-a.yaw))*3,-2.4,2.4)
   a.yaw+=turn*dt;a.roll=turn*.22
   Object.assign(a,at(a,a.yaw,dt*a.speed))
   a.z+=clamp(155-a.z,-55*dt,55*dt)
   a.shot-=dt
   if(a.bombs&&d<=420&&a.shot<=0){
     fire(a,core,(a.type==='hammer'?15:9)*firepower,false);a.bombs--;a.shot=1.25
     sound('missile-launch',a,.6)
   }
 }
 function escort(leader){
   const fighter=extra.find(v=>!v.dead&&v.type==='patrol'&&!v.escort)
   if(fighter)fighter.escort=leader
 }
 function steer(a,dest,dt,speed,height){
   const error=bearing(a,dest)-a.yaw,turn=clamp(Math.atan2(Math.sin(error),Math.cos(error))*2,-2.5,2.5)
   a.yaw+=turn*dt;a.roll=turn*.2
   Object.assign(a,at(a,a.yaw,speed*dt))
   a.z+=(Math.max(height,scene.groundAt(a.x,a.y)+30)-a.z)*Math.min(1,dt*1.8)
 }
 function cover(a,dt,firepower){
   const leader=a.escort
   if(leader.dead&&dist(a,home)<240){a.escort=null;return}
   const dest=leader.dead||!leader.bombs?home:at(leader,leader.yaw+Math.PI*.65,75)
   steer(a,dest,dt,Math.min(190,dist(a,dest)*1.8+40),145)
   a.shot-=dt
   const foe=actors().find(v=>live(v)&&dist(a,v)<400)
   if(foe&&a.shot<=0){fire(a,foe,2*firepower,false);a.shot=1.1}
 }
 function service(a,dt){
   const damaged=extra.filter(v=>!v.dead&&!v.decor&&(v.ground||v.marine)&&v.hp<v.maxHp)
   const target=damaged.sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0]
   const dest=target||at(home,s.elapsed*.3,128)
   const d=dist(a,dest)
   steer(a,dest,dt,Math.min(96,d*1.25),54)
   a.repairing=!!target&&d<72
   if(a.repairing)restore('medic',target,dt*5)
 }
 function operateWings(dt){
   for(const [type,slots] of Object.entries(s.wings))for(const [i,slot] of slots.entries()){
     if(slot.unit){
       if(!slot.unit.dead)continue
       slot.unit=null;slot.wait={medic:32,hammer:35,lancer:28}[type]
     }
     slot.wait=Math.max(0,slot.wait-dt*productionRate())
     if(slot.wait||type==='hammer'&&(!s.found||s.orders.air.explicit&&['back','hold'].includes(s.orders.air.id)))continue
     const hp={medic:26,lancer:28,hammer:50}[type],side=i?-1:1
     const a={type,id:serial++,model:type,hostile:false,side,age:0,hp,maxHp:hp,yaw:home.yaw,shot:0,cruise:type==='hammer'?139:138}
     record(type).built++;slot.unit=a
     if(type==='medic'){
       Object.assign(a,at(home,home.yaw-1.57,100),{z:home.z+20,speed:96})
       extra.push(a)
     }else{
       queueFlight(a,side)
       if(type==='hammer'){
         a.bombs=8;escort(a);sound('upgrade',home)
         emit('support',{text:'重锤起飞 · 携带 8 枚重弹前往敌营'})
       }
     }
   }
 }
 const threat=a=>({aegis:10,prism:9,depot:8,shore:7,sensorBlue:6,mint:5}[a.type]||2)
 const productionRate=()=>s.efficiency*(s.pilot?.rank>=7?1.12:1)*(s.held.factory?1.3:1)
 function spawnShip(type,origin,factory){
   for(let n=0;n<180;n++){
     const pos=at(origin,n*2.399,115+n*2.8)
     if(Math.min(pos.x,pos.y,size-pos.x,size-pos.y)<70||extra.some(a=>!a.dead&&dist(a,pos)<93)||lots.some(a=>dist(a,pos)<105))continue
     const water=hull({type})
     if(!afloat(scene,pos.x,pos.y,home.yaw,water))continue
     const hp={blueSub:105,dread:330,frigate:145,cruiser:185}[type]
     record(factory).built++
     extra.push({...pos,factory,water,marine:true,hostile:false,type,model:type,z:2,yaw:home.yaw,hp,maxHp:hp,shot:1,id:serial++,anchor:pos,height:20})
     return true
   }
   return false
 }
 const capture=territory(s,actors,extra,emit,(q,pilot)=>{
   if(q.type==='port'){
     clocks.port=q.held?s.elapsed:0
     if(q.owner<0)s.nextFleet=Math.min(s.elapsed+4,s.nextFleet)
   }
   if(q.type==='rocket'){clocks.enemyRocket=Math.max(125,s.elapsed+18);clocks.rocket=s.elapsed}
   if(q.held){
     emit('support',{text:'已占领 '+q.name+' · '+q.reward})
     sound('upgrade',q);blast(q,75,'repair')
     if(q.type==='airport'&&pilot){s.ammo=s.ammoCap||60;s.rack=4}
   }else emit('support',{text:q.owner===-1?'敌军占领 '+q.name:q.name+' 已转为中立'})
 })
 function strategy(dt,p){
   const b=s.infrastructure
   s.efficiency=Math.min(1,s.powerMax/Math.max(1,s.powerUsed))
   const phase=stageAt(s.elapsed)
   if(phase!==s.phaseIndex){s.phaseIndex=phase;s.stage=stages[phase];emit('support',{text:'战役阶段 · '+s.stage})}
   s.shieldTime=Math.max(0,s.shieldTime-dt)
   if(!b.aegis)s.shieldTime=0
   else if(s.elapsed>=(clocks.aegis||0)&&s.baseAlert>0){
     s.shieldTime=6;clocks.aegis=s.elapsed+35;blast(home,165,'phase')
   }
   capture(dt,p)
   if(clocks.port&&s.held.port&&s.elapsed>=clocks.port){
     clocks.port=extra.some(a=>!a.dead&&a.factory==='port')||spawnShip('cruiser',s.held.port,'port')?0:s.elapsed+4
   }
   const red=s.enemyHeld
   if(red.rocket&&s.elapsed>=clocks.enemyRocket){
     fire(red.rocket,home,18,true);clocks.enemyRocket=s.elapsed+32
   }
   if(red.airport)for(const a of actors())if(live(a)&&dist(a,red.airport)<260)a.hp=Math.min(a.maxHp,a.hp+dt*2)
   const income=10+b.mint*9+(s.held.oil?12:0)
   s.income=income
   if(s.elapsed>=s.nextIncome){s.nextIncome+=10;s.coins+=income;s.earnedCoins+=income;if(b.mint)record('mint').gold+=b.mint*9;if(s.held.oil)record('oil').gold+=12}
   s.radarBonus=b.sensorBlue*230
   const radar=extra.find(a=>a.type==='sensorBlue'&&!a.dead)
   s.sensors=[{...home,radius:620}]
   if(radar)s.sensors.push({...radar,radius:620+b.sensorBlue*500})
   if(s.held.island)s.sensors.push({...s.held.island,radius:1650})
   if(s.elapsed>=(clocks.scan||0)){
     for(const q of s.sensors)reveal(seen,q,q.radius)
     clocks.scan=s.elapsed+1
   }
   s.repairSite=b.depot&&s.station&&!s.station.dead&&dist(p,s.station)<s.repairRadius?s.station:s.held.airport&&dist(p,s.held.airport)<230?s.held.airport:null
   s.inHarbor=!!s.repairSite
   if(!s.inHarbor||p.dashLeft>0)s.docked=false
   const rate=(s.baseAlert>0?.25:1)*s.efficiency
   if(b.depot)restore('depot',home,b.depot*.55*rate*dt)
   if(s.docked){
     s.repairRate=s.repairSite===s.station?(2+b.depot)*rate:2
     restore(s.repairSite===s.station?'depot':'airport',s,dt*s.repairRate)
     s.ammo=Math.min(s.ammoCap||60,(s.ammo||0)+dt*6)
     if(s.elapsed>=(clocks.heal||0)){blast(p,24,'repair');clocks.heal=s.elapsed+.8}
   }
   if(s.held.rocket&&s.found&&s.elapsed>=(clocks.rocket||0)){
     const obj=targets().find(v=>!v.dead&&v.type==='facility')||actors().find(v=>v.type==='hq'&&!v.dead)
     if(obj){fire(s.held.rocket,obj,38,false);clocks.rocket=s.elapsed+22}
   }
 }
 function production(dt,p,power){
   const b=s.infrastructure
   for(const type of workshops){
     if(!b[type])continue
     clocks[type]-=dt*productionRate()
     if(clocks[type]>0)continue
     const num=extra.filter(a=>a.factory===type&&!a.dead).length
     if(type==='swarmBay'){
       const base=extra.find(a=>a.type===type&&!a.dead)
       for(let j=0;j<Math.min(3,4*b[type]+b.commandBlue*2-num);j++){
         record(type).built++;extra.push({...at(base,j*2,25),id:serial++,model:'blueDrone',type:'blueDrone',factory:type,hp:8,maxHp:8,age:0,z:47,speed:119,yaw:home.yaw,shot:.4,hostile:false})
       }
       clocks[type]=30
     }else{
       const heavy=type==='dock'&&b.dock>1&&!extra.some(a=>a.type==='dread'&&!a.dead)
       if(num<b[type]&&spawnShip(type==='yard'?'frigate':type==='subBay'?'blueSub':heavy?'dread':'cruiser',home,type))
         clocks[type]={yard:65,dock:95,subBay:80}[type]
       else clocks[type]=4
     }
   }
   for(const a of extra){
     if(a.dead||a.decor)continue
     if(b.airshop&&!a.marine&&!a.ground&&dist(a,extra.find(v=>!v.dead&&v.type==='airshop')||home)<360)restore('airshop',a,dt*3*b.airshop)
     if(!a.facility)continue
     a.shot-=dt*s.efficiency
     if(a.type==='shore'&&a.shot<=0){
       const foe=actors().find(v=>v.hostile&&v.marine&&!v.submerged&&!v.dead&&dist(v,a)<1250)
       if(foe){a.yaw=bearing(a,foe);fire(a,foe,14*power*bonus(a),false);a.shot=2.9}
     }
     if(a.type==='prism'&&a.shot<=0){
       const shot=effects().find(e=>e.enemy&&['bullet','missile'].includes(e.kind)&&e.life>0&&dist(a,e)<480)
       if(shot){
         record('prism').blocks++;shot.life=0;a.shot=1.4/bonus(a);effects().push({...a,z:a.z+20,kind:'laser',end:{x:shot.x,y:shot.y,z:shot.z},life:.15,maxLife:.15})
         if(s.salvage)s.ammo=Math.min(s.ammoCap,s.ammo+2)
       }
     }
   }
 }
 function direct(a,p,dt,power){
   const naval=a.marine
   if(!naval&&!['patrol','lancer','blueDrone','hammer','strike'].includes(a.type))return false
   const order=s.orders[naval?'navy':'air']
   const id=naval&&!s.infrastructure.admiral&&!(s.pilot?.rank>=8)&&!['back','hold'].includes(order.id)?'hold':order.id
   const attack=a.type==='hammer'||a.type==='strike'
   if(id==='hold'&&order.explicit)a.escort=null
   if(id==='hold'&&!a.factory&&!naval&&!(attack&&order.explicit))return false
   if(attack&&id==='push')return false
   const core=actors().find(v=>v.type==='hq'&&!v.dead)
   const focus=id==='focus'&&order.target&&!order.target.dead?order.target:null
   const origin=id==='follow'?p:id==='push'?core:id==='zone'||id==='focus'?focus||order.point:naval&&a.anchor?a.anchor:home
   if(!origin)return false
   if(id!=='hold'||order.explicit)a.escort=null
   const shoreOnly=['cruiser','blueSub'].includes(a.type)
   const range=naval?(a.type==='frigate'?780:1240):a.type==='blueDrone'?340:510
   const legal=v=>v&&v.hostile&&!v.dead&&!v.takeoff&&!v.submerged&&(!v.targetId||s.found)&&(!shoreOnly||v.marine||v.ground)&&dist(v,a)<range
   let target=null
   if(id!=='back'){
     if(legal(focus))target=focus
     else if(id==='push'&&legal(core))target=core
     else{
       let best=Infinity
       for(const v of targets())if(legal(v)){
         const score=dist(a,v)-(v.marine&&naval?800:0)-(v.raid?200:0)
         if(score<best){target=v;best=score}
       }
     }
   }
   if(naval){
     a.anchor??={x:a.x,y:a.y}
     if(!target||id==='back'||id==='follow')sail(scene,a,origin,dt)
     a.z=a.type==='blueSub'?0:2+Math.sin(s.elapsed)*.42;a.roll=.02*Math.sin(s.elapsed)
     if(id==='back'&&dist(a,home)<480)a.hp=Math.min(a.maxHp,a.hp+dt*3)
   }else{
     if(attack&&!a.bombs&&dist(a,home)<150){a.dead=true;return true}
     const dest=attack&&!a.bombs?home:origin
     const slot=at(dest,(a.id*2.4+s.elapsed*.32),id==='follow'?98:192)
     steer(a,dist(a,dest)>350?dest:slot,dt,a.speed,attack?145:a.type==='blueDrone'?65:96)
   }
   a.shot-=dt
   if(target&&a.shot<=0&&(!attack||a.bombs)){
     const amount=({cruiser:15,dread:23,frigate:5,blueSub:16,blueDrone:1,lancer:4,hammer:15,strike:9})[a.type]||1.8
     fire(a,target,amount*power*(naval&&s.infrastructure.admiral?1.15:1),false)
     a.shot=naval&&a.type!=='frigate'?2.6:1.25
     if(attack)a.bombs--
   }
   return true
 }
 function update(dt,p,radar){
   const {control}=s.infrastructure
   strategy(dt,p);barrage();if(s.over)return
   if(!s.firstGrant&&s.repelled>=5&&s.buildCount>0){
     s.firstGrant=true
     if(s.war){
       s.windowEnd=s.elapsed+30;s.countdown+=16;s.nextFleet=Math.max(s.nextFleet,s.windowEnd)
       for(const a of actors())if(a.industrial&&a.launch)a.launchClock+=16
     }
     s.coins+=60;s.earnedCoins+=60
     emit('support',{text:'首防 +60 · 敌军整补 30 秒，出击抢点'})
   }
   if(!s.counter&&(s.elapsed>=480||s.found)){
     s.counter=true;s.counterAt=s.elapsed
     emit('support',{text:'反攻窗口开启 · M 查看敌营情报 · 守军火力 +10%'})
   }
   scan(p,radar);s.baseAlert=Math.max(0,s.baseAlert-dt)
   if(s.counter&&s.found&&!s.sortieSent&&(!s.orders.air.explicit||s.orders.air.id==='push'))scramble()
   operateWings(dt)
   s.production-=dt*productionRate()
   if(s.production<=1e-7){s.production+=24-2*control;squad()}
   const jets=actors().filter(v=>live(v)&&dist(v,home)<900)
   const ships=actors().filter(v=>v.hostile&&v.marine&&v.raid&&!v.dead&&!v.submerged&&dist(v,home)<1250)
   s.navalThreat=ships.length
   s.raidCount=jets.filter(a=>a.raid).length+ships.length
   if(s.raidCount&&s.elapsed-alert>15){emit('support',{text:(ships.length?'敌舰炮击防区':'敌机接近我方基地')+' · B 部署防御'});alert=s.elapsed}
   const firepower=(1+.12*control)*(s.counter?1.1:1)*(s.commandBonus||1)*s.efficiency
   production(dt,p,firepower)
   home.shot-=dt
   if(home.shot<=0){
     const nearest=jets.concat(ships).filter(v=>dist(v,home)<(v.marine?900:415)).sort((a,b)=>dist(a,home)-dist(b,home))[0]
     if(nearest){fire(home,nearest,(nearest.marine?4.5:1.85)*firepower,false);home.shot=1.05}
   }
   for(const a of extra){
     if(a.dead||a.decor||a.facility)continue
     if(a.takeoff){taxi(a,dt,(x,y)=>scene.groundAt(x,y));continue}
     if(direct(a,p,dt,firepower))continue
     if(a.type==='strike'||a.type==='hammer'){strike(a,dt,firepower);continue}
     if(a.escort){cover(a,dt,firepower);continue}
     if(a.type==='medic'){service(a,dt);continue}
     if(a.type==='lancer'){
       const goal=jets.filter(v=>v.raid).sort((v,w)=>dist(v,home)-dist(w,home))[0]
       steer(a,goal&&dist(a,home)<650?goal:at(home,s.elapsed*.44+a.id*3,310),dt,a.speed,115)
       a.shot-=dt
       if(goal&&dist(a,goal)<510&&a.shot<=0){fire(a,goal,5*firepower,false);a.shot=1.85}
       continue
     }
     if(a.type==='samBlue'||a.type==='cruiser'){
       const sea=a.marine
       const candidates=(sea?ships:jets).filter(v=>dist(a,v)<(sea?1240:880))
       const rank=v=>dist(a,v)-(v.type==='bomber'?900:0)
       const goal=candidates.sort((x,y)=>rank(x)-rank(y))[0]
       if(goal&&!sea)a.yaw=bearing(a,goal)
       if(sea)a.roll=.022*Math.sin(s.elapsed)
       a.shot-=dt
       if(goal&&a.shot<=0){fire(a,goal,(sea?17:8*bonus(a))*firepower,false);a.shot=sea?2.4:3}
       continue
     }
     const air=a.type==='patrol'
     let target=null,best=a.marine?780:460
     for(const v of (a.marine?ships.concat(jets):jets.concat(ships))){
       if(a.marine&&target?.marine&&!v.marine)break
       const d=dist(v,a);if(d<best){target=v;best=d}
     }
     if(air){
       a.age+=dt
       const phase=a.age*.39+a.id*2.4
       const waypoint=target&&dist(a,home)<350?target:at(home,phase,178+22*(a.id%3))
       const error=bearing(a,waypoint)-a.yaw,turn=clamp(Math.atan2(Math.sin(error),Math.cos(error)),-2.2,2.2)
       a.yaw+=turn*dt;a.roll=turn*.32
       Object.assign(a,at(a,a.yaw,a.speed*dt));a.z+=(Math.max(76,scene.groundAt(a.x,a.y)+30)-a.z)*dt*1.8
     }else if(a.marine){a.roll=.025*Math.sin(s.elapsed);a.z=2+Math.sin(s.elapsed*1.3)*.4}
     else if(target)a.yaw=bearing(a,target)
     a.shot-=dt
     if(target&&a.shot<=0){
       fire(a,target,(air?1.8:a.marine?5.5:3*bonus(a))*firepower,false)
       a.shot=air?1.15:a.marine?1.05:.76
     }
   }
   for(let i=extra.length-1;i>=0;i--)if(extra[i].dead)extra.splice(i,1)
   s.escorts=extra.filter(a=>a.escort).length
   s.patrolCount=count('patrol');s.strikeCount=count('strike')+count('hammer')
   shots(dt)
 }
 function route(x,y){
   if(x===null&&y===null){s.route=null;return}
   if(!s.active||s.over||!Number.isFinite(x+y))return
   s.route={x:clamp(x,0,size),y:clamp(y,0,size)}
 }
 return {manage,valid,linked,save:()=>({home,extra,rounds,lots,serial,warning,alert,readyAt,salvos,clocks}),
 load(d){
   ;({serial,warning,alert}=d)
   for(const [a,b] of [[extra,d.extra],[lots,d.lots],[rounds,d.rounds],[salvos,d.salvos]])a.splice(0,a.length,...b)
   Object.assign(clocks,d.clocks);Object.assign(readyAt,d.readyAt);Object.assign(accounts,s.accounts);s.accounts=accounts
   seen.set(s.explored);s.explored=seen
 },requestAid,supportMenu,stock,buy,retire,command,aa:(a,t)=>fire(a,t,5,true),dock(){s.docked=!!s.repairSite&&!s.docked;return s.docked},release,update,raid,earn,discover,scan,route,home,extra}
}
