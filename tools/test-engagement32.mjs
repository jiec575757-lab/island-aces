import assert from 'node:assert/strict'
import {createCombat,ENEMIES} from '../src/combat.js'
import {sweepHull} from '../src/hulls.js'
import {offensive} from '../src/siege.js'
const p={x:0,y:0,z:100,yaw:0,pitch:0,roll:0,speed:92}
const scene={telemetry:p,groundAt:()=>0,isLand:()=>false,setCombat(){},setCombatFlight(){},restart(sp){Object.assign(p,sp,{z:100})}}
const c=createCombat(scene,()=>{},()=>.22,{autoFire:false,frontline:true})
const tick=n=>{for(let i=0;i<n;i++)c.step(.05)}
function setup(plane=0){
 c.start('easy',plane,0,{a:'shield'})
 const launch=c.targets.find(a=>a.type==='fighter')
 assert.equal(launch.cruise,68*offensive.airSpeed)
 c.targets.splice(1)
 Object.assign(p,{x:3400,y:3200,z:100,yaw:0})
 tick(1)
}
function add(type,at={},options={}){
 const d=ENEMIES[type]
 const a={...d,type,id:99,hostile:true,dead:false,maxHp:d.hp,stun:1,age:0,x:at.x??p.x,y:at.y??p.y,z:at.z??p.z,yaw:0,grade:1,...options}
 c.targets.push(a)
 return a
}
setup(1)
assert(c.state.grace>0&&c.state.shield===0)
add('fighter')
tick(1)
assert.equal(c.state.hp,52.5)
assert.equal(c.state.shield,0)
assert.equal(c.state.kills,0)
for(const hp of [30,7.5,0]){add('fast');tick(1);assert.equal(c.state.hp,hp)}
assert(c.state.over&&c.state.crash===ENEMIES.fast.name)
setup(2)
add('carrier');tick(1)
assert(c.state.over&&c.state.hp===0)
setup()
const patrol=c.defenders.find(a=>a.type==='patrol')
assert(patrol)
add('fighter',patrol)
tick(1);assert(Math.abs(patrol.hp-patrol.maxHp*.7)<1e-6)
for(let i=0;i<3;i++){add('fighter',patrol);tick(1)}assert(patrol.dead)
setup(7)
const wing=c.targets.find(a=>a.type==='ally')
add('fighter',{...wing,x:wing.x+12})
tick(1);assert(Math.abs(wing.hp-wing.maxHp*.7)<1e-6)
assert.equal(c.state.hp,110)
const wreck=add('base',wing)
wreck.x+=21;wreck.z-=7
tick(1);assert(wing.dead)
console.log('Retired shield ignored, spawn grace, 30% HP, fourth impact, wing and patrol verified')
setup()
const hunter=add('fighter',{x:p.x,y:p.y+1000},{zone:{x:p.x,y:p.y+1000,radius:120,phase:0},shot:0,stun:0})
tick(1)
assert(c.state.detected&&c.state.tracking===1&&hunter.pursuit>3)
assert(!c.state.locked)
assert(c.state.stats.radarRange===1120&&c.state.scoutRadius>=1020)
p.x+=1800
tick(1);assert(hunter.pursuit>0&&hunter.lastSeen.x!==p.x)
tick(72);assert.equal(hunter.pursuit,0)
for(const [type,gun,missile] of [['fighter',8,0],['hunter',10,10],['warship',5,7],['base2',4,6],['bomber',0,6]]){
 setup()
 const a=add(type,{y:p.y+465,z:ENEMIES[type].marine||ENEMIES[type].ground?2:100},{stun:0,shot:0,rocket:0,sam:0})
 tick(1)
 const rounds=c.effects.filter(e=>e.enemy)
 if(gun)assert(rounds.some(e=>e.kind==='bullet'&&Math.abs(e.damage-1.6*gun*(a.ground||a.marine?1:1.25))<1e-5),type+' gun')
 if(missile)assert(rounds.some(e=>e.kind==='missile'&&Math.abs(e.damage-1.6*missile*(a.ground||a.marine?1:1.25))<1e-5),type+' missile')
 if(type==='fighter')assert(a.shot<2&&c.state.locked)
}
console.log('Detection, pursuit, fire range, cadence and revised gun, rocket, missile damage verified')
setup()
const jet={x:0,y:0,z:100,yaw:0}
const fighter={...jet,model:'fighter',type:'fighter'}
const at=x=>({...jet,x})
assert(sweepHull(at(70),at(-70),fighter,fighter,scene,0)<1)
const high={...jet,z:180}
assert.equal(sweepHull(high,high,fighter,fighter,scene,0),Infinity)
const carrier={...jet,type:'carrier',model:'carrier',z:3}
const bow={...jet,y:-52,z:10}
assert(sweepHull(bow,bow,carrier,carrier,scene,0)<=1)
const side={...bow,x:65}
assert.equal(sweepHull(side,side,carrier,carrier,scene,0),Infinity)
carrier.yaw=Math.PI/2
assert.equal(sweepHull(bow,bow,carrier,carrier,scene,0),Infinity)
const starboard={...bow,x:52,y:0}
assert(sweepHull(starboard,starboard,carrier,carrier,scene,0)<=1)
console.log('Moving sweep, overflight, bow and rotated hull verified')

setup()
tick(104)
p.speed=0
add('base4',{y:p.y+280,z:2},{stun:0,shot:99,laserClock:0})
tick(18)
assert(Math.abs(c.state.hp-(100-13*1.6*.5))<1e-6)
p.speed=92
console.log('Laser multiplier and difficulty applied exactly once')
