import assert from 'node:assert/strict'
import {defense} from '../src/front.js'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {createCombat,ENEMIES} from '../src/combat.js'
import {afloat,hull,navigate} from '../src/ocean.js'
import {UPGRADES} from '../src/upgrades.js'
import {evolutions,planes} from '../src/campaign.js'
assert.equal(UPGRADES.length,26)
assert.equal(evolutions.length,6)
for(const e of evolutions)for(const k of [e.a,e.b])assert(UPGRADES.some(v=>v.id===k))
const scene=createScene({...DEFAULT_PARAMS,intro:false,view:'top',followPointer:false})
scene.resize(340,200)
let renders=0,checks=0
for(let zone=0;zone<8;zone++){
 scene.clearFields();scene.setRegion(zone,null,true)
 const p={x:4100,y:7400,yaw:0,z:110,speed:0},s={active:true,elapsed:0,hp:40,maxHp:100,ammo:0,ammoCap:60,enemyPower:1,difficultyId:'normal',report:{spent:0}}
 const home={x:4000,y:7600,yaw:0},enemy={x:4100,y:850,z:20,type:'hq',ground:true,hostile:true,hp:100000}
 const actors=[enemy],fx=[]
 const f=defense({scene,state:s,home,enemy,emit(){},sound(){},blast(){},hit(){},actors:()=>actors,effects:()=>fx,lose(){throw Error('lost')},rules:{pace:1}})
 const tick=seconds=>{for(let j=0;j<Math.round(seconds*20);j++){s.elapsed+=.05;f.update(.05,p,0)}}
 const oil=s.posts.find(a=>a.type==='oil'),port=s.posts.find(a=>a.type==='port')
 for(const q of [oil,port])assert(!scene.isLand(q.x,q.y),q.type)
 Object.assign(p,{x:oil.x,y:oil.y})
 tick(1.5);assert(Math.abs(oil.progress-.5)<.001)
 const foe={...p,type:'fighter',hostile:true,shot:99,id:66}
 actors.push(foe)
 tick(4);assert(oil.contested&&!oil.held&&Math.abs(oil.progress-.5)<.001)
 foe.x+=400;tick(1.5);assert(oil.held&&s.income===22)
 foe.x=oil.x;p.x+=400;tick(5);assert(!oil.held&&!s.held.oil&&s.income===10&&oil.owner===0)
 tick(5);assert(s.enemyHeld.oil&&oil.owner===-1)
 foe.dead=true;p.x=oil.x;tick(6);assert(oil.held&&!s.enemyHeld.oil)
 Object.assign(p,{x:port.x,y:port.y});tick(3.15)
 assert(f.extra.some(a=>a.factory==='port'))
 s.coins=30000
 for(const id of ['grid','grid','grid','grid','research','admiral','yard','dock','dock','subBay'])assert(f.buy(id),id)
 tick(15)
 for(const type of ['frigate','blueSub','dread','cruiser'])assert(f.extra.some(a=>a.type===type),type)
 const ships=f.extra.filter(a=>a.marine)
 for(const ship of ships){
   assert(ship.water)
   scene.restart({...ship,yaw:0});scene.step(.02)
   scene.setCombat(ships,[]);scene.render();renders++
 }
 f.command('navy','zone',{x:1800,y:4000})
 for(let j=0;j<600;j++){
    tick(.05)
    for(const a of ships){
      assert(afloat(scene,a.x,a.y,a.yaw,a.water),a.type+' zone '+zone)
      checks++
    }
 }
 console.log('zone',zone,ships.map(a=>a.type).join(' '),'OK')
}
const reef={terrainStep:2,isLand:(x,y)=>Math.floor(y/2)===500&&x>488&&x<492}
const boat={x:500,y:1100,yaw:0,type:'dread'}
for(let i=0;i<60;i++){
 navigate(reef,boat,0,2,.05)
 assert(afloat(reef,boat.x,boat.y,boat.yaw,hull(boat)))
}
console.log('Full hull checks',checks,'live renders',renders,'neutralization, contention, recapture, port, ocean OK')
let seed=88
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const c=createCombat(scene,()=>{},rng,{frontline:true,autoFire:true})
// Isolate rendering load from the pilot dying early.
planes[0].hp=1000000
c.start('normal')
const base=c.targets[0],h=c.state.home
let peak=0,dispatch=false,red=false
for(let j=0;j<3600;j++){
 const s=c.state
 if(s.over)throw Error('unexpected end at '+s.elapsed+' '+s.crash+' '+s.lastHit)
 if(j%60===0)scene.restart({x:h.x,y:h.y,yaw:h.yaw})
 if(j%10===0)for(const e of c.targets)if(e.hostile&&!e.ground&&!e.marine&&e.raid)e.shot=0
 // Percentage collision damage scales with max HP. Refill the observer for this naval soak only.
 const live=c.checkpoint().S
 live.hp=live.maxHp
 h.hp=h.maxHp=1e6
 scene.step(.05);c.step(.05)
 while(c.state.selecting)c.skipUpgrade()
 if(j%8===0){scene.render();renders++}
 for(const a of [...c.targets,...c.installations]){
   if(a.mission)dispatch=true
   if(a.marine&&!a.dead){assert(afloat(scene,a.x,a.y,a.yaw,hull(a)),a.type+' on land');checks++}
   assert(Number.isFinite(a.x+a.y+a.z))
   assert(!a.service&&a.type!=='rescue')
 }
 red||=Object.keys(s.enemyHeld).length>0
 peak=Math.max(peak,c.effects.length)
}
assert(dispatch&&red)
console.log('180s combat',c.state.wave,peak,checks,renders)
