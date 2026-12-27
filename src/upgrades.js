// The first version stays simple: each passive has explicit ranks and predictable values.
export const UPGRADES = [
  ['rapid','连装机炮','机炮射速 +20%，弹药自动补充 +0.65 发/秒'],
  ['speed','矢量引擎','巡航速度 +7%，转向同步提升 5%'],
  ['damage','穿甲弹芯','机炮伤害每级 +25%'],
  null,
  ['crit','精密瞄准','暴击率 +10%，最高 50%'],
  ['critDamage','致命打击','暴击伤害 +25%，基础暴击 1.6 倍'],
  ['missile','猎隼导弹','每 8 秒发射一枚追踪导弹，一级伤害 4.5，升级 +1.5'],
  ['flare','热焰干扰','清除本机 240 米内敌弹和导弹，冷却 16 秒，升级缩短间隔'],
  ['drone','蜂群无人机','每 14 秒发射一架追踪自爆无人机，一级伤害 6，升级 +2'],
  ['wingman','守望编队','每级增加 1 架僚机（最多 5 架），继承主机 20% 核心属性，各自作战并自动复活'],
  null,
  null,
  ['armor','应急装甲','生命不高于 50% 时，机体所受伤害每级降低 10%，最高 50%'],
  ['vampire','战场回收','每次击杀回复 0.35×等级 机体生命'],
  ['cloak','光学隐形','每 22 秒隐形 3 秒，升级延长持续并缩短间隔'],
  ['secondary','自动副炮','左右翼副炮齐射，合计伤害为机炮的 30%，独立开火'],
  ['radar','广域雷达','雷达 +150 米，机炮射程 +70 米，单侧索敌角 +2°（最高 30°）'],
  ['laser','脉冲激光','自动向前方目标发射激光，一级 5 伤害，升级提高伤害并缩短间隔'],
  ['amp','技能增幅器','强化本机主动技能的专属效果，最多 3 级。'],
  ['war','战争机器','机炮射速翻倍，单发耗弹增加 80%。'],
  ['glass','玻璃大炮','自身伤害 +80%，最大生命 −40%。'],
  ['overclock','超载反应堆','冲刺冷却降到 2.5 秒，每次加热 35 点。'],
  ['salvage','弹幕回收','干扰弹或近防炮每拦截一发，回收 2 发机炮弹。'],
  ['salvo','饱和打击','手动和自动导弹双发，装填时间增加 60%。'],
  ['legion','机械军团','自爆无人机与母舰编队翻倍，机炮伤害 −30%。'],
  ['fort','空中堡垒','受到的武器伤害 −32%，巡航速度 −20%。'],
  ['rage','狂战机','每损失 10% 生命，武器伤害提高 7%。'],
  ['ember','余烬推进器','冲刺留下 3 秒灼烧轨迹，打击 68 米内的敌军。'],
  ['marshal','战场指挥官','守军和僚机伤害 +45%，自身伤害 −20%。']
].flatMap((item,i)=>{
 // Retired IDs remain empty to keep existing guide notes and price rows aligned.
 if(!item)return []
 const [id,name,description]=item
 const [rarity,price]=[[0,38],[0,26],[0,36],[1,64],[0,30],[0,24],[1,65],[1,55],[1,58],[2,98],[1,50],[0,34],[0,32],[1,56],[2,88],[1,60],[0,25],[2,92],[1,60],
 [2,95],[3,145],[2,85],[1,48],[3,150],[2,94],[2,105],[2,88],[2,90],[3,140]][i]
 return {id,name,description,number:i+1,rarity,price,single:i>=19}
})
export const qualities=['普通','稀有','史诗','传说']
export const perkPrice=(u,rank=1)=>Math.round(u.price*(1+.32*(rank-1)))
export function drawPerk(pool,random){
 const bins=[0,1,2,3].map(i=>pool.filter(u=>u.rarity===i))
 const weights=bins.map((b,i)=>b.length?[50,30,15,5][i]:0)
 let n=random()*weights.reduce((a,b)=>a+b)
 for(let i=0;i<4;i++)if((n-=weights[i])<0)return bins[i][Math.floor(random()*bins[i].length)]
 return pool[0]
}
export const upgradeById=Object.fromEntries(UPGRADES.map(u=>[u.id,u]))
export const xpRequired=level=>40+18*(level-1)+2*(level-1)**2
export const PLAYER_MAX_HP=100
export const WING_SHARE=.2
export function deriveStats(r={}){
  const n=id=>r[id]||0, timer=(base,id,step,min)=>Math.max(min,base-step*(Math.max(0,n(id)-1)))
  return {
    fireRate:10.5*(1+.2*n('rapid')), ammoRegen:3+.65*n('rapid'), ammoMax:60,
    speed:1+.07*n('speed'), agility:1.65*(1+.05*n('speed')), damage:1+.25*n('damage'),
    shieldMax:0, shieldRegen:0,
    critChance:Math.min(.5,.1*n('crit')), critMultiplier:1.6+.25*n('critDamage'),
    missileInterval:timer(8,'missile',.8,3), missileDamage:3+1.5*n('missile'),
    flareInterval:timer(16,'flare',2,6),
    droneInterval:timer(14,'drone',1,5), droneDamage:4+2*n('drone'),
    wingHp:PLAYER_MAX_HP*WING_SHARE, wingRevive:timer(22,'wingman',1.5,10),wingCount:Math.min(5,n('wingman')),
    laserInterval:timer(8,'laser',.75,2.75), laserDamage:5+2.25*Math.max(0,n('laser')-1),
    regen:0, armor:Math.min(.5,.1*n('armor')),
    killHeal:.35*n('vampire'), cloakInterval:timer(22,'cloak',2,10), cloakDuration:Math.min(6,2+n('cloak')),
    secondaryInterval:Math.max(.32,1.1-.08*n('secondary')), secondaryDamage:.3*(1+.05*Math.max(0,n('secondary')-1)),
    radarRange:620+150*n('radar'), autoRange:460+50*n('radar'),
    cannonRange:450+70*n('radar'), cannonCone:Math.min(30,25+2*n('radar'))*Math.PI/180
  }
}
