import assert from 'node:assert/strict'
import {career,levels,rewards,bonuses} from '../src/career.js'
import {createCombat} from '../src/combat.js'
import {skills} from '../src/specials.js'
import {structures} from '../src/fortress.js'
import {planes} from '../src/campaign.js'
const store=new Map(),storage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null}
let bank=career(storage)
assert.equal(bank.points,100)
assert(bank.change('ammo',1))
assert.equal(bank.points,40)
assert(!bank.change('ammo',1))
assert.equal(career(storage).ranks.ammo,1)
assert(bank.change('ammo',-1))
assert.equal(bank.points,100)
assert(!bank.change('ammo',-1))
const won={over:true,kills:25,elapsed:100,coreProgress:1,won:true,difficultyId:'easy'}
assert.equal(bank.settle(0,{...won,over:false}),0)
assert.equal(bank.settle(0,{...won,won:false}),55)
assert.equal(bank.settle(0,won),32)
assert.equal(bank.settle(0,won),0)
assert.deepEqual(['easy','normal','hard'].map(difficultyId=>rewards({...won,difficultyId})),[87,102,117])
for(let i=1;i<18;i++)bank.settle(i,won)
const total=bank.points
for(const k of ['ammo','supply','hull'])for(let i=0;i<3;i++)assert(bank.change(k,1))
assert(!bank.change('hull',1))
assert(bank.change('charge',1))
assert(!bank.change('power',1))
bank=career(storage)
assert.equal(bank.used,10)
assert.equal(bank.points,total-1110)
for(const [id,n] of Object.entries(bank.ranks))for(let i=0;i<n;i++)assert(bank.change(id,-1))
assert.equal(bank.points,total)
assert.equal(levels({ammo:-3}).ammo,0)
assert.equal(bonuses({power:99}).power,1.06)
assert.equal(career({getItem(){throw Error()}}).saved,false)
const p={x:0,y:0,z:110,yaw:0,pitch:0,roll:0,speed:90}
let units,flight,shots=0
const scene={telemetry:p,groundAt:()=>0,isLand:x=>x<65,setCombat:a=>units=a,setCombatFlight:x=>flight=x}
const c=createCombat(scene,t=>{if(t==='shot')shots++},()=>.22,{autoFire:false})
function step(n){
 for(let i=0;i<n;i++){
  c.step(.05)
  while(c.state.selecting)c.chooseUpgrade(c.state.choices[0].id)
 }
}
c.start('easy',0,0,null,{ammo:3,supply:3,hull:3,charge:1})
assert.equal(c.state.ammo,78)
assert.equal(c.state.maxHp,112)
assert.equal(c.state.stats.ammoRegen,3.36)
assert.equal(c.state.skillCD,25.22)
c.setFiring(true);step(20)
const normal=shots
assert(c.state.ammo<78&&c.state.heat>0)
c.stop()
for(const a of skills){
 assert(structures[a.model].length>100)
 c.start('easy',a.id)
 assert.equal(c.state.maxHp,planes[a.id].hp)
 assert.equal(c.state.ammo,60)
 assert(!c.activate())
 c.awardXP(40);assert(!c.state.choices.some(u=>u.id==='amp'));c.chooseUpgrade(c.state.choices[1].id);assert(!c.activate())
 c.awardXP(60);assert(c.state.choices.some(u=>u.id==='amp'));c.chooseUpgrade(c.state.choices.find(u=>u.id!=="amp"&&u.id!=="shield").id)
 if(a.id===2)step(102)
 const speed=flight.speed
 if(a.id===3){
   p.x=4000;assert(!c.activate());assert.equal(c.state.cooldown,0);p.x=0
 }
 if(a.id===1||a.id===6)c.effects.push({...p,kind:'missile',life:1,homing:true,enemy:true,playerTarget:true})
 assert(c.activate(),a.name)
 assert(!c.activate())
 assert.equal(flight.activeId,a.id)
 assert.equal(c.state.cooldown,a.cd)
 assert.equal(c.state.skillUses,1)
 switch(a.id){
  case 0:
   shots=0;c.setFiring(true);step(20)
   assert(c.state.ammo<60&&c.state.ammo>52&&c.state.heat>0);assert(shots>=normal*1.2)
   break
  case 1:assert.equal(flight.speed,speed*1.45);assert(!c.effects.find(e=>e.enemy).homing);break
  case 2:{
    const hp=c.state.hp
    assert(c.damage(20,{x:0,y:-50,z:110}))
    assert.equal(c.state.hp,hp-10)
    step(19);assert(c.damage(20,{x:0,y:50,z:110}));assert.equal(c.state.hp,hp-26)
    break
  }
  case 3:assert.equal(c.effects.filter(e=>e.kind==='missile').length,8);break
  case 4:assert(flight.cloaked);step(52);assert(c.state.ambush>3.8);break
  case 5:step(29);assert.equal(c.state.skillShots,5);assert(c.effects.some(e=>e.kind==='payload'));break
  case 6:assert(c.installations.some(t=>t.stun===2.5));assert(!c.effects.some(e=>e.enemy&&e.life>0));break
  case 7:assert.equal(units.filter(a=>a.decor&&a.model==='drone').length,3);step(10);assert(c.state.skillShots>=3);break
 }
 step(1)
 assert(c.state.cooldown<a.cd)
 c.stop();assert(!c.activate())
}
c.start('easy',0)
c.awardXP(c.state.xpNext);assert(!c.activate())
step(1);assert(!c.activate());c.awardXP(60);step(1);assert(c.activate())
step(525);assert(c.activate())
console.log('Career, storage, 8 active skills, cooldown, blocked activation and refunds OK')

const batch=createCombat(scene,()=>{},()=>.9999,{autoFire:false})
batch.start('easy',3)
batch.awardXP(100)
assert(!batch.state.choices.some(a=>a.id==='amp'))
assert(batch.chooseUpgrade(batch.state.choices[0].id))
for(let n=1;n<=3;n++){
 if(n>1)batch.awardXP(batch.state.xpNext)
 assert(batch.chooseUpgrade('amp'))
 assert.equal(batch.state.ranks.amp,n)
}
batch.awardXP(batch.state.xpNext)
assert(!batch.state.choices.some(a=>a.id==='amp'))
assert(batch.chooseUpgrade(batch.state.choices[0].id))
assert(batch.activate())
assert.equal(batch.effects.filter(e=>e.kind==='missile').length,11)
console.log('Queued level offers, three-level amplification cap and salvo count OK')
