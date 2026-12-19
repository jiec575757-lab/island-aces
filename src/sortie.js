// Flight instruments use the player's local frame: straight ahead is zero.
export function incoming(rounds,p){
  let best=null,count=0
  for(const e of rounds){
    if(!e.enemy||e.kind!=='missile'||e.life<=0)continue
    const x=e.x-p.x,y=e.y-p.y,z=e.z-p.z,d=Math.hypot(x,y,z)
    if(d>520||d<.01)continue
    const vx=e.vx-Math.sin(p.yaw)*(p.speed||0),vy=e.vy+Math.cos(p.yaw)*(p.speed||0)
    const closing=-(vx*x+vy*y+e.vz*z)/d
    if(closing<=0)continue
    const eta=d/closing
    const miss=Math.hypot(x+vx*eta,y+vy*eta,z+e.vz*eta)
    if((!e.homing||!e.playerTarget)&&(miss>28||eta>e.life+.05))continue
    count++
    if(!best||eta<best.eta)best={bearing:Math.atan2(x,-y)-p.yaw,eta,distance:Math.round(d),urgent:eta<1.35||d<115}
  }
  return best?{...best,count}:null
}

export function impactPart(p,from){
  if(!from)return 'engine'
  const dx=from.x-p.x,dy=from.y-p.y
  const side=dx*Math.cos(p.yaw)+dy*Math.sin(p.yaw)
  const ahead=dx*Math.sin(p.yaw)-dy*Math.cos(p.yaw)
  if(Math.abs(side)>Math.abs(ahead)*.65)return side<0?'left':'right'
  return ahead<0?'engine':'nose'
}

export const missions=[
  {id:'escort',title:'护航运输机',duration:28},
  {id:'raid',title:'突袭岛屿基地',type:'base',count:2,duration:60},
  {id:'fleet',title:'保卫航母',duration:35},
  {id:'ace',title:'王牌对决',type:'stealth',count:1,duration:50},
  {id:'supply',title:'抢先取空投',duration:32},
  {id:'evac',title:'带伤返航',duration:35},
  {id:'battle',title:'编队空战',duration:65},
  {id:'hunt',title:'截击预警机',type:'awacs',count:1,duration:45},
  {id:'intercept',title:'拦截轰炸编队',type:'bomber',count:2,duration:60},
  {id:'hold',title:'干扰区生存',type:'ew',count:1,duration:30},
]
export function objective(wave){
  if(wave%5)return null
  const def=missions[(wave/5-1)%missions.length]
  return {...def,remaining:def.duration,kills:0,salvos:0}
}
export function outcome(m,empty){
  if(m.failed)return 'lost'
  if(m.completed)return 'won'
  if(['escort','fleet','supply','evac','battle'].includes(m.id))return m.remaining<=0?'lost':null
  if(m.id==='hold')return empty||m.remaining<=0?'won':null
  if(m.kills>=m.count)return 'won'
  if(m.remaining<=0||m.salvos>=4||empty)return 'lost'
  return null
}
export const partNames={left:'左翼',right:'右翼',engine:'引擎',nose:'机炮'}
export function missionText(s){
  const m=s.mission
  if(s.intermission)return s.intermission
  if(!m)return '第 '+s.wave+' 波　击破 '+s.waveKills+'/'+s.quota
  const progress=m.detail?' '+m.detail:m.count&&m.id!=='hold'?' '+m.kills+'/'+m.count:''
  return (s.drill?'演练':s.wave+' 波')+'　'+m.title+progress+'　'+Math.ceil(m.remaining)+'s'+(m.id==='intercept'?'　齐射 '+m.salvos+'/4':'')
}


export function clearSight(scene,from,to){
  const distance=Math.hypot(to.x-from.x,to.y-from.y)
  const steps=Math.min(64,Math.ceil(distance/10))
  for(let i=1;i<steps;i++){
    const t=i/steps
    if(scene.groundAt(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t)>=from.z+(to.z-from.z)*t)return false
  }
  return true
}
export function radarVisible(a,s){
  return !a.dead&&!a.submerged&&(!a.hostile||(!s.blackout&&!a.masked&&(!a.stealth||a.age%7<4)))
}
export const wingModes=['跟随','防御','自由攻击']
