import assert from 'node:assert/strict'
import {createCombat,ENEMIES} from '../src/combat.js'
import {mobilization} from '../src/siege.js'
const p={z:110,pitch:0,roll:0,speed:0}
const scene={telemetry:p,groundAt:()=>0,isLand:()=>false,setCombat(){},setCombatFlight(){},restart(sp){Object.assign(p,sp,{z:110})}}
const c=createCombat(scene,()=>{},()=>.12,{autoFire:false,frontline:true})
const tick=n=>{for(let i=0;i<n;i++)c.step(.05)}
function init(id=0,kit){
 c.start('easy',id,0,kit)
 assert.equal(c.targets.filter(a=>a.regional).length,22)
 assert.equal(new Set(c.targets.filter(a=>a.regional).map(a=>a.group)).size,6)
 c.targets.splice(1)
 Object.assign(p,{x:3200,y:3300,z:110,yaw:0})
}
function jet(x,y){
 const a={...ENEMIES.fighter,x,y,z:110,id:98+c.targets.length,grade:1,type:'fighter',age:0,shot:0,hostile:true,stun:4,hp:100,maxHp:100,yaw:Math.PI}
 c.targets.push(a);return a
}
for(let i=0;i<8;i++){
 init(i)
 assert(c.beginAim());assert(c.releaseAim());assert.equal(c.state.rack,3)
 assert.equal(c.effects.find(e=>e.manual).homing,false)
 for(const x of [-98,0,98])jet(p.x+x,p.y-410)
 assert(c.beginAim());tick(18)
 assert.equal(c.state.lockCount,3)
 assert(c.releaseAim())
 assert.equal(c.state.rack,0);assert.equal(c.state.manualShots,4)
 assert.equal(new Set(c.effects.filter(e=>e.manual&&e.homing).map(e=>e.target.id)).size,3)
 assert(!c.beginAim())
 tick(62);assert.equal(c.state.rack,1)
 assert(c.beginAim());c.cancelAim();assert(!c.releaseAim())
}
console.log('8 aircraft: tap, 3 distinct locks, empty rack, reload, cancel OK')
init()
const a=jet(p.x,p.y-440);a.stun=0;a.speed=0
tick(6)
const shots=c.effects.filter(e=>e.enemy&&e.kind==='bullet')
assert.equal(shots.length,9);assert(shots.every(e=>e.damage===16))
assert(new Set(shots.map(e=>e.life)).size===3)
console.log('3 x 3 rounds, 16 raw damage each OK')
init(0,{a:'flare'})
const missile=d=>({x:p.x+d,y:p.y,z:p.z,enemy:true,kind:'missile',speed:0,vx:0,vy:0,vz:0,life:6,maxLife:6,homing:false})
const near=missile(210),far=missile(265),friendly={...missile(60),enemy:false}
c.effects.push(near,far,friendly)
const drone=jet(p.x+160,p.y);drone.type='drone';drone.model='drone'
tick(23)
assert(!c.effects.includes(near)&&c.effects.includes(far)&&c.effects.includes(friendly)&&!drone.dead)
console.log('Flares remove only enemy ammunition inside 240m OK')
init()
tick(105);c.damage(42)
const hp=c.state.hp;tick(10);assert.equal(c.state.hp,hp)
Object.assign(p,{x:c.state.home.x,y:c.state.home.y});tick(20)
assert.equal(c.state.hp,hp)
assert(c.buy('depot'));tick(1);assert(c.dock());tick(20)
assert(Math.abs(c.state.hp-hp-3)<.001)
assert(c.beginAim());c.releaseAim();tick(40);assert.equal(c.state.rack,4)
for(let i=0;i<9;i++){
 const a=jet(p.x+800,p.y);a.hp=1;a.raid=true
 c.effects.unshift({kind:'bullet',x:a.x,y:a.y,z:a.z,life:1,damage:99,enemy:false,vx:0,vy:0,vz:0})
 tick(1);while(c.state.selecting)c.skipUpgrade()
}
tick(1);assert(c.state.firstGrant&&!c.state.counter)
assert(c.buy('bulwark'));assert.equal(c.state.home.maxHp,620)
assert.equal(c.state.repairRadius,180)
assert.equal(c.market.length,25)
console.log('Harbor healing, faster reload, economic unlock, base upgrade, counterattack OK')
init()
let enemyFire=false
for(let i=0;i<910;i++){
 c.targets.splice(1,c.targets.length-1,...c.targets.slice(1).filter(a=>a.raid&&a.marine))
 tick(1);while(c.state.selecting)c.skipUpgrade();enemyFire||=c.effects.some(e=>e.baseShot&&e.enemy)
}
assert(c.targets.some(a=>a.marine&&a.raid));assert(enemyFire);assert(c.state.shipWaves>=2)
assert(!c.targets.some(a=>a.type==='tanker'))
console.log('Coastal raid and anti-base fire OK',mobilization.easy.batch)

init()
const base=c.targets[0]
Object.assign(p,{x:base.x,y:base.y+500,z:250})
tick(2)
assert(c.state.strikeCount===2&&c.defenders.filter(a=>a.type==='strike').every(a=>a.takeoff))
for(let i=0;i<1350&&!c.state.over&&c.state.strikeHits<12;i++){
 c.targets.splice(1)
 c.effects.splice(0,c.effects.length,...c.effects.filter(e=>!e.enemy))
 tick(1)
}
assert(c.state.strikeHits===12&&base.hp<base.maxHp)
console.log('Both strike aircraft reached HQ and delivered 12 missiles',c.state.strikeHits)
