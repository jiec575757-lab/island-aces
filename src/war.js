// Costs are charged only once a launch or a safe berth is confirmed.
export const doctrines=[
 ['赤隼','高速截击','fast'],['沉锚','重舰推进','warship'],['流火','导弹齐射','hunter'],
 ['夜鸦','隐身干扰','ew'],['断粮者','袭击经济设施','bomber'],['蚁后','无人机群','drone']
]
export const industry={
 base:['军用机场','出机速率 −30%'],base3:['重型机库','封锁新轰炸机'],base2:['海军港口','停止建造舰艇'],
 base4:['通信中心','失去编队协同'],base5:['军事工厂','装备产量 −65%'],jammer:['预警雷达','侦测距离 −25%']
}
export function mobilize(s,rng){
 const commander=Math.floor(rng()*6)%6
 s.war={commander,title:doctrines[commander][0],style:doctrines[commander][1],fuel:130,parts:125,spent:0,loss:{},wrecks:[]}
 logistics(s,0)
}
export function logistics(s,dt){
 const w=s.war,l=w.loss,b=s.held,r=s.enemyHeld
 w.air=l.base?.7:1
 w.coordination=!l.base4&&!b.relay
 w.vision=(l.jammer?.75:1)*(b.island?.86:r.island?1.1:1)
 w.sea=(b.oil?.55:r.oil?1.12:1)*(w.commander===1?1.4:1)
 w.oil=(s.destroyed.includes('fuel')?.48:1)*(b.oil?.54:r.oil?1.3:1)*2.15
 w.fabrication=(l.base5?.35:1)*(b.factory?.7:r.factory?1.25:1)*2
 w.fuel=Math.min(150,w.fuel+w.oil*dt)
 w.parts=Math.min(150,w.parts+w.fabrication*dt)
}
export function purchase(w,type,marine){
 if(!w)return true
 if(marine&&w.loss.base2||type==='bomber'&&w.loss.base3)return false
 const cost=marine?(type==='gunboat'?13:22):type==='drone'?2:type==='bomber'?10:5
 const fuel=marine?cost*1.4:cost
 if(w.fuel<fuel||w.parts<cost)return false
 w.fuel-=fuel;w.parts-=cost;w.spent+=cost
 return true
}
export function doctrine(w,wave,i,fallback){
 if(!w||i===1||i>2&&w.commander!==5)return fallback
 const n=w.commander
 if(n===1)return fallback
 if(n===3)return (wave+i/2)%2?'stealth':'ew'
 return doctrines[n][2]
}
export function wreck(s,a){
 if(!s.war||!a.ground&&!a.marine)return
 const q=s.war.wrecks
 q.push({x:a.x,y:a.y,z:a.z,yaw:a.yaw,marine:a.marine,original:a.model||a.type,at:s.elapsed})
 if(q.length>55)q.splice(Math.max(0,q.findIndex(r=>r.marine)),1)
}
