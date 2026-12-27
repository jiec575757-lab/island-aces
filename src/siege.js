import {HQ_SCALE as H,BOSS_SCALE as B} from './battle-scale.js'
// Campaign balance. Reinforcements add to the same battlefield throughout the sortie.
export const offensive={airSpeed:2.04,turn:1.95,airCadence:2.13,airDamage:1.25,damage:1.6,search:1120,raidSearch:800,fire:520,radar:1120}
export const mobilization={
 easy:{initial:4,batch:4,interval:7,cap:15},
 normal:{initial:5,batch:5,interval:6,cap:20},
 hard:{initial:6,batch:6,interval:5,cap:26}
}
export const difficulties={
  easy:{name:'轻松',hp:1200,initial:2,interval:8,batch:2,cap:8,damage:.5,pace:.72,growth:.3,grace:5},
  normal:{name:'标准',hp:1800,initial:3,interval:7,batch:3,cap:12,damage:.75,pace:.86,growth:.55,grace:4},
  hard:{name:'挑战',hp:2400,initial:4,interval:6,batch:4,cap:18,damage:1,pace:1,growth:1,grace:1.8}
}
export const headquarters={name:'敌方总基地',model:'hq',type:'hq',ground:true,elite:true,priority:true,
  speed:0,damage:0,contact:12,xp:0,hitRadius:58,height:64,muzzle:35}
export const satelliteTypes=['base','base3','base2','base4','base5','jammer']
export const formations=['fighter','fast','striker','tank','hunter','drone','heli','cargo','ew','stealth','bomber','awacs','command']
export const fleet={first:2,period:3,types:['gunboat','warship','carrier','sub'],inner:240,outer:480}
export const traits={
  hq:'双跑道生产敌机，摧毁即胜利',
  fighter:'高速逼近，远距追击',fast:'高速截击，擅长逼近',tank:'重装耐打，正面持续压制',
  striker:'直射火箭，横向机动躲避',hunter:'追踪导弹，注意方位警报',drone:'高速接近，接触自爆',
  base:'防空扫射，维修周边敌机',base2:'扇形火箭，维修周边敌机',base3:'跑道增援，发射追踪导弹',
  base4:'激光炮台，避开虚线预警',base5:'跑道增援，火箭与激光齐射',jammer:'近距离禁用最多五种增益',
  gunboat:'快速巡航，扇形扫射',warship:'舰炮扫射，追踪导弹齐射',carrier:'甲板起飞，维修周边敌机',
  awacs:'扩大周围敌机探测范围',bomber:'重甲宽翼，发射成排火箭',ew:'雷达假目标，短暂信号丢失',
  stealth:'周期隐去雷达信号',heli:'低空慢飞，直射火箭',cargo:'击落修复 15 点并补弹',
  command:'加快附近敌机移动和开火',sub:'下潜隐蔽，浮出后发射导弹'
}
// Runway coordinates are in world metres, along the same local axes as the voxel deck.
const decks={
  harbor:{lane:52,start:-71,end:93,height:11},
  hq:{lane:36*H,start:-46*H,end:94*H,height:11*H},
  boss0:{lane:-3*1.35*B,start:-36*1.35*B,end:42*1.35*B,height:11*1.35*B},
  base3:{lane:0,start:9,end:66,height:12},
  base5:{lane:0,start:32,end:85,height:12},
  carrier:{lane:-5,start:-41,end:49,height:14}
}
export function runway(source,lane=1,delay=0){
  const r=decks[source.model]||decks[source.type],side=r.lane*(source.type==='hq'||source.type==='harbor'?lane:1)
  return {...r,x:source.x+Math.cos(source.yaw)*side,y:source.y+Math.sin(source.yaw)*side,z:source.z+r.height,yaw:source.yaw,time:-delay}
}
export function taxi(a,dt,groundAt){
  const r=a.takeoff
  r.time+=dt
  const t=Math.max(0,r.time),u=Math.min(1,t/2.35)
  const speed=2*(r.end-r.start)/2.35
  const d=r.start+(r.end-r.start)*u*u+Math.max(0,t-2.35)*speed
  a.x=r.x+Math.sin(r.yaw)*d;a.y=r.y-Math.cos(r.yaw)*d
  a.yaw=r.yaw;a.pitch=Math.min(.34,Math.max(0,t-1.75)*.65)
  a.z=Math.max(r.z+Math.max(0,t-1.94)**2*16,groundAt(a.x,a.y)+4)
  a.speed=u*speed
  if(t>=3.75){a.speed=a.cruise;a.takeoff=null}
}
