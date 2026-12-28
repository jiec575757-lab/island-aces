import assert from 'node:assert/strict'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {createCombat} from '../src/combat.js'
import {encode,decode} from '../src/snapshot.js'
import {industry,logistics,purchase,doctrines,doctrine,mobilize} from '../src/war.js'
import {chassis,assemble} from '../src/foundry.js'
import {structures} from '../src/fortress.js'
import {afloat,hull} from '../src/ocean.js'
const scene=createScene({...DEFAULT_PARAMS,levelTop:true,view:'top',intro:false,altitude:110,clouds:0,shadow:false,followPointer:false})
scene.resize(420,320)
scene.setRegion(0,null,true)
const camera={x:1030,y:1200,yaw:0}
function terrain(x,y){
  scene.restart({x,y,yaw:0})
  return Buffer.from(scene.render(true))
}
const sample=terrain(camera.x,camera.y)
for(const [x,y] of [[4096,0],[0,4096],[4096,4096]]){
  const image=terrain(camera.x+x,camera.y+y)
  assert(!image.equals(sample),'world cannot repeat at 4096 m')
}
let checked=0
for(const x of [1300,5400])for(const y of [1300,5400]){
  let q
  for(let i=0;i<400;i++){
    const X=x+(i%20)*49,Y=y+Math.floor(i/20)*49
    if(afloat(scene,X,Y,0,[115,115])){q={x:X,y:Y};break}
  }
  assert(q)
  const rgb=terrain(q.x,q.y),point=scene.screenPoint({...q,z:0})
  assert(point)
  let blue=0
  for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
    const k=4*((Math.floor(point.y)+i)*420+Math.floor(point.x)+j)
    if(rgb[k+2]>rgb[k]&&rgb[k+2]>rgb[k+1])blue++
  }
  assert(blue>500,'sea not rendered over navigable water')
  checked++
}
console.log(checked,'quadrants: projected water matches navigation and terrain does not wrap at half-span')
for(const [k] of Object.entries(chassis)){
 const views=[1,2,3].map(n=>JSON.stringify(assemble(k,structures[k],n)))
 assert.equal(new Set(views).size,3,k)
}
for(let i=0;i<6;i++){
 const s={held:{},enemyHeld:{},destroyed:[]}
 mobilize(s,()=>i/6+.01)
 assert.equal(s.war.title,doctrines[i][0])
 assert(doctrine(s.war,1,0,'fighter'))
 assert(purchase(s.war,'gunboat',true))
 s.held.oil={};logistics(s,1);assert(s.war.sea<1)
 s.war.fuel=0;assert(!purchase(s.war,'fighter',false))
}
console.log('18 building variants and six commanders OK')
const c=createCombat(scene,()=>{},()=>.32,{autoFire:false,frontline:true})
c.start('easy',0,0,null,{}, {rank:8,level:20,alt:true})
let s=c.checkpoint().S
s.coins=5000
const h=s.home
assert.equal(s.war.sites.length,6)
assert(c.manage('place','flak',{x:h.x+200,y:h.y,yaw:0}))
assert(!c.manage('place','flak',{x:h.x+200,y:h.y,yaw:0}))
assert(!c.manage('place','flak',{x:h.x+500,y:h.y,yaw:0}))
assert(c.manage('place','sensorBlue',{x:h.x+200,y:h.y+100,yaw:0}))
const gun=c.defenders.find(a=>a.type==='flak')
assert(c.linked(gun))
gun.hp-=24;const gold=s.coins
assert(c.manage('repair',gun));assert.equal(gun.hp,gun.maxHp);assert.equal(gold-s.coins,11)
assert(c.manage('upgrade',gun));assert(c.manage('upgrade',gun));assert(!c.manage('upgrade',gun))
assert(c.manage('move',gun,{x:h.x-200,y:h.y,yaw:1.57}))
assert(!c.linked(gun));assert(c.buy('depot'))
c.waypoint(h.x,h.y);assert(c.requestAid('barrage'));assert(!c.requestAid('barrage'))
for(const q of s.war.sites){
 const a=q
 c.effects.unshift({target:a,kind:'bullet',enemy:false,x:a.x,y:a.y,z:a.z+a.height*.4,vx:0,vy:0,vz:0,damage:8000,life:2})
 c.step(.05)
 while(c.state.selecting)c.skipUpgrade()
 assert(a.dead,a.type)
}
assert.equal(s.war.air,.7);assert(!s.war.coordination)
assert(!purchase(s.war,'bomber',false));assert(!purchase(s.war,'carrier',true))
assert(c.activate());assert(s.phaseShield>0)
const post=s.posts[0]
post.held=true;post.owner=1;post.control=1;s.held[post.type]=post
c.awardXP(300)
const state=c.state
const blob=encode(c.checkpoint())
assert(blob.length<1200000)
const data=decode(blob)
c.stop();c.start('easy',0,0,null,{},data.S.pilot,data)
s=c.checkpoint().S
assert.deepEqual(c.state.choices,state.choices)
while(c.state.selecting)c.skipUpgrade()
assert.equal(s.coins,state.coins)
assert(c.defenders.includes(s.station))
assert(s.held[post.type]===s.posts[0])
assert(c.targets.includes(c.installations[0]))
assert(c.defenders[0]===s.home)
assert(!c.requestAid('barrage'))
assert.equal(s.war.sites.filter(a=>a.dead).length,6)
const g=c.defenders.find(a=>a.type==='flak')
assert.equal(g.tier,3)
assert(c.manage('sell',g))
for(let i=0;i<500;i++){
 scene.step(.05);c.step(.05)
 while(c.state.selecting)c.skipUpgrade()
 if(i%20===0)scene.render()
}
assert(!c.targets.some(a=>industry[a.type]))
assert(!c.state.over)
console.log('Placement, rotation, adjacency, repair, upgrades, salvage, industrial losses, special, immediate support and saved references OK.',blob.length,'chars')
