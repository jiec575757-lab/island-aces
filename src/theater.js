import {navigate,afloat} from './ocean.js'
export const stages=['紧急防御','建立防线','争夺制空权','战略反攻','总攻']
export const stageAt=t=>t<120?0:t<300?1:t<480?2:t<720?3:4
export const orders={hold:'固守基地',follow:'跟随玩家',zone:'区域巡逻',focus:'集中攻击',push:'全面进攻',back:'紧急撤退'}
export const assets=[
 ['prism','棱镜激光塔','unit',175,25,2,'每 1.4 秒拦截 480 米内的一枚敌弹。'],
 ['shore','双联岸防炮','unit',170,18,2,'1,250 米反舰重炮，优先拦截突袭舰。'],
 ['aegis','护盾发生器','unit',235,40,1,'每 35 秒保护基地与设施 6 秒。'],
 ['swarmBay','蜂群中心','air',155,18,2,'每 30 秒放飞 3 架无人机，最多 4 架 / 级。'],
 ['airshop','航空维修中心','air',115,12,2,'基地 360 米内的返航飞机每秒修复 3 点 / 级。'],
 ['yard','造船厂','navy',155,20,3,'每 65 秒下水一艘护卫舰，每级保有 1 艘。'],
 ['dock','重型船坞','navy',250,30,2,'每 95 秒建造驱逐舰，二级追加重型战舰。'],
 ['subBay','潜艇基地','navy',195,18,2,'每 80 秒生产潜艇，每级保有 1 艘，远距发射鱼雷。'],
 ['admiral','海军指挥部','navy',135,12,1,'解锁舰队远征指令，舰艇火力提高 15%。'],
 ['mint','资源中心','tech',105,12,3,'每 10 秒额外获得 9 金币 / 级。'],
 ['sensorBlue','雷达站','tech',125,15,3,'实时视野每级 +230 米，扩展基地探测，定位敌营。'],
 ['research','军事研究所','tech',145,15,1,'解锁护盾发生器、重型船坞、潜艇基地和轰炸机。'],
 ['commandBlue','指挥中心','tech',155,18,2,'每级增加 3 架巡逻机和 2 架无人机在役上限。']
].map(([id,name,tab,cost,power,limit,info])=>({id,name,tab,cost,power,limit,info,step:Math.ceil(cost*.5)}))
export const points=[
 ['oil','石油平台','每 10 秒 +12 金币',.21,-1],
 ['airport','中立机场','停机维修、快速补给',.23,1],
 ['port','海军港口','增援一艘友军驱逐舰',.36,-1],
 ['cache','废弃军库','回收超距弹头，导弹伤害 +30%',.39,1],
 ['relay','通信中心','持续显示突袭编队方位',.51,0],
 ['factory','军事工厂','空军和海军生产加快 30%',.61,1],
 ['island','雷达岛','揭开周围 1,650 米迷雾',.63,-1],
 ['rocket','导弹基地','发现敌营后每 22 秒打击一座设施',.76,0]
]
const range=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y)
export function sites(scene,h,e){
 const d=range(h,e),u=(e.x-h.x)/d,v=(e.y-h.y)/d
 const list=[]
 paths.delete(scene)
 for(const [type,name,reward,t,side] of points){
   const water=type==='port'||type==='oil'
   let best,loss=Infinity
   for(let j=0;j<140;j++){
     const a=j*2.399,r=85*Math.sqrt(j),l=side*(720+180*Math.sin(19*t))
     const x=h.x+u*d*t-v*l+r*Math.cos(a),y=h.y+v*d*t+u*l+r*Math.sin(a)
     if(Math.min(x,y,8192-x,8192-y)<160)continue
     const p={x,y},near=Math.min(range(h,p)-870,range(e,p)-970,...list.map(o=>range(o,p)-710))
     const penalty=r+Math.max(0,-near)*12+(!!scene.isLand?.(x,y)===water?500:0)
     if(penalty<loss){best=p;loss=penalty}
   }
   if(water){
     const center=best||{x:h.x+u*d*t,y:h.y+v*d*t}
     for(let i=0;i<2600;i++){
       const x=center.x+Math.sin(2.399*i)*43*Math.sqrt(i),y=center.y+Math.cos(2.399*i)*43*Math.sqrt(i)
       if(!afloat(scene,x,y,h.yaw,[44,36])||range(h,{x,y})<740||range(e,{x,y})<950||list.some(a=>range(a,{x,y})<590))continue
       best={x,y};break
     }
   }
   const p={...(best||{x:h.x+u*d*t,y:h.y+v*d*t}),model:type,type,name,reward,neutral:true,owner:0,control:0,progress:0,held:false,ground:!water,decor:true,hostile:false,yaw:h.yaw,hitRadius:type==='airport'?58:31,unitScale:1.5}
   if(!water)scene.prepareField?.(p)
   p.z=scene.groundAt(p.x,p.y)+2;list.push(p)
 }
 return list
}
export function reveal(seen,p,r){
 const cx=p.x/64,cy=p.y/64,k=r/64
 for(let i=Math.max(0,Math.floor(cx-k));i<Math.min(128,cx+k);i++)
 for(let j=Math.max(0,Math.floor(cy-k));j<Math.min(128,cy+k);j++)
 if((i+.5-cx)**2+(j+.5-cy)**2<k*k)seen[j*128+i]=1
}
export function coordinate(s,home,targets,emit){
 return (group,id,point)=>{
   if(!orders[id]||!['air','navy','both'].includes(group)||s.over)return false
   if(id==='push'&&!s.found||['zone','focus'].includes(id)&&!point)return false
   if(group==='navy'&&!s.infrastructure.admiral&&!(s.pilot?.rank>=8)&&!['hold','back'].includes(id))return false
   let target=null
   if(id==='focus'){
     target=targets().filter(v=>v.hostile&&!v.dead&&!v.submerged&&(v.type!=='hq'||s.found)&&(!v.masked||v.targetId&&s.found||s.sensors.some(q=>range(q,v)<q.radius))&&range(v,point)<480).sort((a,b)=>range(point,a)-range(point,b))[0]
     if(!target)return false
   }
   for(const g of ['air','navy']){
     if(group!=='both'&&group!==g)continue
     if(g==='navy'&&!s.infrastructure.admiral&&!(s.pilot?.rank>=8)&&!['hold','back'].includes(id))continue
     s.orders[g]={id,explicit:true,point:point&&{x:point.x,y:point.y},target}
   }
   emit('support',{text:'指令 · '+orders[id]})
   return true
 }
}
// Coarse sea routes, followed by a local hull check as each ship moves.
const paths=new WeakMap()
export function sail(scene,a,dest,dt){
 const d=range(a,dest)
 if(d<115)return
 const key=Math.floor(dest.x/128)+64*Math.floor(dest.y/128)
 let cache=paths.get(scene)
 if(!cache)paths.set(scene,cache=new Map())
 let field=cache.get(key)
 const wet=(x,y)=>x>50&&y>50&&x<8142&&y<8142&&!scene.isLand?.(x,y)
 if(!field){
   field=new Int16Array(4096).fill(-1)
   const queue=[]
   for(let i=0;i<4096;i++){
     const x=(i%64)*128+64,y=(i>>6)*128+64
     if(wet(x,y)&&Math.hypot(x-dest.x,y-dest.y)<260){field[i]=0;queue.push(i)}
   }
   for(let j=0;j<queue.length;j++){
     const q=queue[j]
     for(const n of [q-1,q+1,q+64,q-64]){
       if(field[n]!==-1||Math.abs(n%64-q%64)>1)continue
       if(wet(n%64*128+64,(n>>6)*128+64)){field[n]=field[q]+1;queue.push(n)}
     }
   }
   if(cache.size>12)cache.clear()
   cache.set(key,field)
 }
 let best=Infinity,heading=a.yaw
 for(let i=0;i<16;i++){
   const ang=Math.atan2(dest.x-a.x,a.y-dest.y)+i*Math.PI/8
   const x=a.x+Math.sin(ang)*92,y=a.y-Math.cos(ang)*92
   if(!wet(x,y))continue
   const cost=field[(x>>7)+(y>>7)*64],score=(cost<0?10000:cost*128)+Math.hypot(x-dest.x,y-dest.y)*.3
   if(score<best){best=score;heading=ang}
 }
 const turn=Math.atan2(Math.sin(heading-a.yaw),Math.cos(heading-a.yaw))*dt*1.7
 navigate(scene,a,turn,44*dt,dt)
}
