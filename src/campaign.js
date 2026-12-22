export const planes=[
 ['F-01','海燕','均衡',100,1,'标准机炮，适合首次出击',{},'#f0580e','#1e8ca0',1,1,'初始战机'],
 ['F-02','猎鹰','高速',75,1.45,'转向提升 32%，短翼高速截击',{},'#18c3e8','#efb642',.8,1.32,'击落疾风精英'],
 ['A-03','野牛','重装',180,.75,'双侧重炮，副炮伤害翻倍',{secondary:1},'#ffb43a','#51bde1',1.42,.9,'摧毁防空炮塔'],
 ['M-04','蜂鸟','导弹',90,1.05,'双联发射架，开局携带追踪导弹',{missile:1},'#ff5246','#fcb55d',1.15,1.08,'摧毁导弹井'],
 ['S-05','幽灵','隐身',70,1.25,'每 22 秒自动隐身',{cloak:1},'#ab8cfa','#8bf0dc',.93,1.13,'击落隐形战机'],
 ['B-06','雷神','轰炸',160,.70,'对地和对舰伤害增加 100%',{},'#e96238','#ffc553',1.65,.86,'炸毁弹药库'],
 ['E-07','先知','电子战',85,.95,'每 10 秒自动干扰 340 米内敌人',{},'#46e7c0','#63ccea',1.26,1.05,'摧毁雷达站'],
 ['C-08','蜂后','指挥',110,.85,'两架僚机伴飞，可切换队形',{wingman:2},'#f3d764','#9eb8ff',1.48,.98,'取得任意一次胜利']
].map(([code,name,role,hp,speed,perk,ranks,accent,canopy,nozzle,turn,unlock],id)=>({code,name,role,hp,speed,perk,ranks,accent,canopy,nozzle,turn,unlock,id}))
export const regions=[
 ['翡翠群岛','海上移动要塞','碧海与绿色岛链','移动炮台交叉射击，甲板持续出动战机','sea','307baf','76b94c','ffe49b'],
 ['极地冰海','巨型空中母舰','浮冰与雪地 · 炮温冷却加快 65%','空投无人机群，伴飞截击机','sky','528bb7','cfeaff','91cbd5'],
 ['赤金沙漠','双体超级航母','沙丘峡谷 · 沙暴周期压缩雷达','双舰共用护盾，两翼交错齐射','twin','267786','da904b','fff0bc'],
 ['火山群岛','火山军事要塞','熔岩与火山灰 · 热流抬升','熔岩环带、装甲层与弹道轰击','lava','363653','82413e','ff6a23'],
 ['珊瑚浅海','深海潜航堡垒','浅滩与礁石 · 加倍舰队','深潜规避，浮出后多井连射','dive','1aa5ac','62c791','ffcf9e'],
 ['机械都市','天空指挥中心','楼群与立交 · 高楼遮挡探测','多束激光预瞄，压制飞行仪表','city','3e596e','74829a','ffdd87'],
 ['午夜海域','巨型隐形轰炸机','星夜灯塔 · 夜间视距缩短','周期隐身，投放成片延时炸弹','night','102b5d','293d61','e6b867'],
 ['风暴海峡','最终战争机器','风暴浪峰 · 强风与仪表闪断','陆上重炮、海上齐射、空中追击','storm','254565','456658','a1d9ff']
].map(([name,boss,climate,attack,key,water,land,shore],id)=>({name,boss,climate,attack,key,water,land,shore,id}))
export const evolutions=[
 ['rapid','damage','vulcan','六管火神炮','射速翻倍，弹药消耗与升温减半','机炮'],
 ['missile','radar','hive','蜂巢导弹阵列','一次最多锁定 5 个目标','导弹'],
 ['secondary','crit','ciws','双翼近防炮','双翼拦截来袭弹药','机炮'],
 ['drone','wingman','nest','无人机母舰','4 架环绕式战斗无人机','召唤'],
 ['shield','armor','phase','相位护盾','每 12 秒免疫伤害 2.5 秒','装甲'],
 ['laser','critDamage','orbital','轨道激光炮','持续 1.6 秒的贯穿光束','激光'],
 ['cloak','speed','ghost','幽灵引擎','隐形时提速 60%，攻击翻倍','隐身'],
 ['flare','ground','emp','电磁脉冲','干扰弹瘫痪周围敌军 4 秒','召唤'],
 ['regen','vampire','mend','自修复装甲','战斗中每秒额外修复 3 点，缩短部件损伤','装甲']
].map(([a,b,key,name,desc,style])=>({a,b,key,name,desc,style}))
export const pairs=Object.fromEntries(evolutions.flatMap(e=>[[e.a,e],[e.b,e]]))
export const facilities=[
 ['strip1','一号跑道',180,36,15,15,'右跑道停飞'],
 ['strip2','二号跑道',180,-36,15,15,'左跑道停飞'],
 ['sensor','雷达站',100,-67,-53,12,'敌军探测距离缩短 35%'],
 ['power','发电站',150,67,-49,13,'敌方激光系统断电'],
 ['ammo','弹药库',100,-67,15,13,'连爆周围建筑并重创核心'],
 ['fuel','燃料库',80,67,13,13,'燃烧 16 秒，持续波及附近敌军'],
 ['repair','维修机库',180,0,81,16,'停止基地范围维修'],
 ['aa','防空炮塔',60,0,-76,12,'基地防空炮停火'],
 ['silo','导弹发射井',100,67,76,13,'关闭基地与首领的制导导弹']
].map(([key,name,hp,x,y,r,desc])=>({key,name,hp,x,y,r,desc}))
export const activeEvolutions=(ranks,disabled=new Set())=>evolutions.filter(({a,b})=>ranks[a]&&ranks[b]&&!disabled.has(a)&&!disabled.has(b))
export const scores=[
 [45,48,41,43,0,7,12,15,10,7,5,10],[50,46,53,48,12,19,14,21,17,14,7,9],[43,39,46,41,0,1,7,8,12,8,7,1],[38,41,37,36,0,0,7,6,12,0,3,1],
 [40,47,43,38,0,12,7,14,3,15,7,5],[47,43,50,45,12,7,14,19,17,12,7,5],[42,40,38,37,0,7,10,14,17,14,10,7],[38,41,43,45,0,7,3,10,5,12,7,14]
]
export function campaignStats(base,plane,ev){
 const stats={...base,speed:base.speed*plane.speed,agility:base.agility*plane.turn}
 if(plane.id===2)stats.secondaryDamage*=2
 if(ev.has('vulcan'))stats.fireRate*=2
 if(ev.has('mend'))stats.regen+=3
 return stats
}
export function paintMap(id,m,defaultColor){
 if(!id)return defaultColor
 const z=regions[id],color=m<4?z.water:m<6?z.shore:z.land
 const k=m<4?.74+.18*m:m<6?1:m>=15?1.32:m>=12?.76:m>=9?.71:.98+(m-7)*.11
 if(id===3&&[5,9,13].includes(m))return [254,95,19]
 if(id===6&&m===9)return [255,216,77]
 return [0,2,4].map(i=>Math.min(255,parseInt(color.slice(i,i+2),16)*k))
}
