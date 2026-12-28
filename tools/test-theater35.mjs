import assert from 'node:assert/strict'
import {createCombat} from '../src/combat.js'
import {defense,goods} from '../src/front.js'
import {stageAt,stages,orders} from '../src/theater.js'
import {perkPrice,UPGRADES,drawPerk} from '../src/upgrades.js'
import {structures} from '../src/fortress.js'
const scene={groundAt:()=>0,isLand:()=>false,setCombat(){},setCombatFlight(){},telemetry:{z:110,yaw:0,speed:0},restart(p){Object.assign(this.telemetry,p,{z:110})}}
for(const g of goods)assert(structures[g.id]?.length>1000,g.id)
assert.equal(goods.length,25)
let seed=18
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const bins=[0,0,0,0]
for(let i=0;i<10000;i++)bins[drawPerk(UPGRADES,rng).rarity]++
bins.forEach((n,i)=>assert(Math.abs(n-[5000,3000,1500,500][i])<160))
console.log('Initial rarity draws',bins)
const c=createCombat(scene,()=>{},rng,{frontline:true,autoFire:false})
c.start('normal')
assert.equal(c.state.coins,150)
assert(c.buy('frigate'))
c.awardXP(40)
const pick=c.state.choices[0]
assert(!c.chooseUpgrade(pick.id)&&c.state.coins===10&&c.state.selecting)
assert(c.skipUpgrade()&&!c.state.selecting)
c.start('normal')
c.awardXP(40)
const choice=c.state.choices[0]
assert.equal(choice.price,perkPrice(choice))
assert(c.chooseUpgrade(choice.id))
assert.equal(c.state.coins,150-choice.price)
assert(!c.chooseUpgrade(choice.id))
assert(c.state.report.perks===choice.price)
for(const u of UPGRADES.filter(u=>u.single)){
 let found=false
 for(let i=0;i<140&&!found;i++){
   c.start('easy');c.awardXP(40)
   if(c.state.choices.some(k=>k.id===u.id)){
     assert(c.chooseUpgrade(u.id));found=true
     if(u.id==='glass')assert.equal(c.state.maxHp,63)
     if(u.id==='salvo'){c.beginAim();c.releaseAim();assert.equal(c.state.manualShots,2)}
     if(u.id==='marshal')assert.equal(c.state.commandBonus,1.45)
     if(u.id==='war')assert.equal(c.state.stats.fireRate,21)
     if(u.id==='legion')assert.equal(c.state.stats.damage,.7)
     c.awardXP(100);assert(!c.state.choices.some(k=>k.id===u.id))
   }
 }
 assert(found,u.id)
}
function fixture(){
 const p={x:4100,y:7900,z:110,yaw:0,speed:0}
 const s={active:true,elapsed:0,hp:40,maxHp:100,ammo:0,ammoCap:60,enemyPower:1,difficultyId:'normal',report:{spent:0}}
 const home={x:4100,y:7600,yaw:0},enemy={x:4100,y:850,z:20,type:'hq',ground:true,hostile:true,hp:100000}
 const actors=[enemy],effects=[],hits=[]
 const f=defense({scene,state:s,home,enemy,emit(){},sound(){},blast(){},hit:(v,n)=>hits.push(n),actors:()=>actors,effects:()=>effects,lose(){throw Error('lost')},rules:{pace:1}})
 s.coins=50000
 const tick=seconds=>{for(let j=0;j<Math.round(seconds*20);j++){s.elapsed+=.05;f.update(.05,p,0);for(let i=effects.length-1;i>=0;i--)if(effects[i].life<=0)effects.splice(i,1)}}
 const get=type=>f.extra.find(a=>!a.dead&&a.type===type)
 return {s,f,p,home,enemy,actors,tick,get,hits,effects}
}
{
 const {s,f,tick,get,p,actors}=fixture()
 assert.equal(s.powerMax,100)
 tick(1);assert.equal(s.hp,40)
 assert(f.buy('depot'));Object.assign(p,{x:s.station.x,y:s.station.y});tick(.1)
 assert(f.dock());tick(3);assert(Math.abs(s.hp-49)<.02)
 const station=s.station
 station.hp=1
 const enemy={x:station.x,y:station.y,z:100,raid:true,shot:0,id:1,type:'bomber'}
 f.raid(enemy,.1);tick(1)
 assert(!s.station&&!s.docked&&station.dead)
 let health=s.hp;tick(2);assert.equal(health,s.hp)
 assert(f.buy('depot')&&get('depot')!==station)
 assert(f.buy('mint')&&f.buy('sensorBlue'));tick(1)
 assert.equal(s.radarBonus,230);assert.equal(s.income,19)
 for(const q of s.posts){
   assert(structures[q.model]?.length)
   Object.assign(p,{x:q.x,y:q.y});tick(3.1)
   assert(q.held,q.type)
 }
 assert.equal(s.income,31);assert.equal(Object.keys(s.held).length,8)
 assert(get('cruiser'));assert.equal(s.sensors.length,3);assert(s.sensors.some(a=>a.type==='sensorBlue'&&a.radius===1120))
 console.log('Destructible station, income, radar, 8 neutral sites and port support OK')
}
{
 const {s,f,enemy,get,tick,p,hits}=fixture()
 assert(!f.buy('subBay'))
 for(const id of ['grid','grid','grid','grid','research','commandBlue','swarmBay','yard','subBay','dock','dock','admiral','airshop'])assert(f.buy(id),id)
 tick(16);for(const id of ['blueDrone','frigate','blueSub','dread'])assert(get(id),id)
 assert(!f.command('air','push'));f.discover()
 for(const order of Object.keys(orders))assert(f.command('both',order,enemy))
 assert(f.command('both','zone',{x:4100,y:4900}))
 const ship=get('blueSub'),y=ship.y
 tick(20);assert(ship.y<y-200)
 assert(f.command('air','push'))
 tick(90);assert(get('cruiser'));assert(hits.length>0)
 console.log('Fleet movement, production, research gate, all six air/naval orders OK')
}
{
 const {s,f,tick}=fixture()
 assert(f.buy('mint'))
 for(const t of [1,120.1,300.1,480.1,720.1,1080.1]){
   tick(t-s.elapsed)
   assert.equal(s.stage,stages[stageAt(t)])
   assert.equal(!!s.counter,t>=480)
 }
 assert.equal(s.earnedCoins,108*19)
 console.log('18 minute phase and economy clock, 108 payouts OK')
}
