import assert from 'node:assert/strict'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {createCombat} from '../src/combat.js'
const prefs={...DEFAULT_PARAMS,levelTop:true,altitude:110,jetScale:.6,view:'top',intro:false,followPointer:true,invertY:false}
const scene=createScene(prefs)
scene.resize(394,244)
const t=()=>scene.telemetry
const move=(x,y,n=10,boost=false)=>{
 scene.setKeys(x,y,boost)
 for(let i=0;i<n;i++){
   scene.step(.05)
   if(scene.view==='top')assert.equal(t().z,110)
 }
 scene.render()
 return t()
}
const spawn={x:4096,y:4096,yaw:1.1}
scene.setCombatFlight({fieldSize:8192,speed:1,agility:1.25,plane:0})
for(const zone of [0,3,7]){
 scene.setRegion(zone,null,true);scene.restart(spawn)
 const a=move(0,0)
 assert(a.x>spawn.x+17&&a.y<spawn.y&&a.yaw===spawn.yaw&&a.speed>80)
 const b=move(0,1,26),c=move(0,-1,26)
 assert(b.yaw===a.yaw&&c.yaw===a.yaw&&c.y<b.y)
 const d=move(1,0,14)
 assert(d.yaw>c.yaw+.5)
 const e=move(-1,1,22)
 assert(e.yaw<d.yaw-.5)
 const f=move(0,0,30)
 assert(Math.abs(f.turn)<.001&&f.speed>80)
 scene.pointerMove(325,44)
 const g=move(0,0,12)
 assert(Math.abs(g.yaw-f.yaw)>.05)
 scene.pointerLeave()
 const h=move(0,0,12,true)
 assert(h.speed>120)
 assert(scene.dash())
 const j=move(0,1,6)
 assert(j.speed>250)
 console.log(zone,'constant cruise, turn, mouse, boost, dash OK')
}
for(const view of ['chase','cockpit']){
 scene.restart(spawn)
 move(0,0)
 scene.setParams({...prefs,view})
 const a=move(0,1,26)
 assert(!a.levelFlight&&a.z>135)
 scene.setParams(prefs)
 const b=move(0,-1,10)
 assert(b.levelFlight&&b.z===110)
 scene.setParams({...prefs,view})
 const c=move(0,0,1)
 assert(Math.abs(c.z-a.z)<4)
 const d=move(0,-1,30)
 assert(d.z<c.z-22)
 scene.setParams(prefs)
 move(0,0)
 console.log(view,'height input, restoration and return to level flight OK')
}
let seed=438
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const combat=createCombat(scene,()=>{},rng,{frontline:true,autoFire:true})
combat.start('easy',7,0)
let taxi=0,airborne=0,friendly=0,sea=0
for(let i=0;i<200;i++){
 scene.setKeys(i%60<30?1:-1,i%20<10?-1:1,false)
 scene.step(.05);combat.step(.05)
 while(combat.state.selecting)combat.skipUpgrade()
 assert(!combat.state.over)
 assert.equal(t().z,110)
 for(const u of [...combat.targets,...combat.installations,...combat.defenders]){
   if(u.dead||u.decor||u.ground)continue
   if(u.takeoff){taxi++;continue}
   if(u.marine){assert(u.z<8);sea++;continue}
   assert.equal(u.z,110,u.type)
   if(u.hostile)airborne++;else friendly++
 }
 if(i%10===0)scene.render()
}
assert(taxi&&airborne&&friendly&&sea)
console.log({taxi,airborne,friendly,sea})
