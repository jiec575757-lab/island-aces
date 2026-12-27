export const unlockLevel=3
export const skills=[
 ['火力全开','双联加速炮',26,2,'2 秒内射速提高 40%，耗弹与热量减半。','shot'],
 ['超音速突进','矢量加力器',22,1.5,'1.5 秒内加速 45%，甩开追踪导弹，免伤 0.35 秒。','flare'],
 ['钢铁壁垒','折叠重盾',31,4,'4 秒内正面减伤 50%，其他方向减伤 20%。','shield'],
 ['饱和攻击','蜂巢发射舱',32,1.4,'向 500 米内最多 4 个目标发射 8 枚导弹，每枚 2.4 伤害。','missile-launch'],
 ['幽灵突袭','折光晶阵',27,2.5,'隐形 2.5 秒，现身后 4 秒内首次机炮命中追加 10 点伤害。','cloak'],
 ['地毯轰炸','串列弹舱',38,1.7,'沿航线投下 5 枚炸弹，打击地面与舰船。','missile-launch'],
 ['电磁风暴','脉冲天线',35,2.5,'瘫痪 360 米内敌军 2.5 秒，清除范围内来弹。','jam'],
 ['集群出击','无人机巢',42,6,'召出 3 架无人机，伴飞并自动射击 6 秒。','support']
].map(([name,part,cd,duration,detail,cue],id)=>({name,part,cd,duration,detail,cue,id,model:'special'+id}))
export function amplified(id,n=0){
 n=Math.min(3,n)
 const a=skills[id],time=a.duration+[.3,.2,.5,0,.3,.29,.35,1][id]*n
 const boost=[('持续 '+time.toFixed(1)+' 秒'),('加速 '+(45+5*n)+'% · '+time.toFixed(1)+' 秒'),('正面减伤 '+(50+5*n)+'% · '+time.toFixed(1)+' 秒'),(8+n)+' 枚 · 单发 '+(2.4+.2*n).toFixed(1),'伏击 +'+(10+3*n)+' · '+time.toFixed(1)+' 秒隐形',(5+n)+' 枚炸弹',(360+30*n)+' 米 · '+Number(time.toFixed(2))+' 秒', '伴飞 '+time+' 秒 · 单发 '+(1.3+.1*n).toFixed(1)][id]
 return {...a,duration:time,boost,n}
}
