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

export const partNames={left:'左翼',right:'右翼',engine:'引擎',nose:'机炮'}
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
