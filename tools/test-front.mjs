import assert from 'node:assert/strict'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {createCombat} from '../src/combat.js'
import {amplified} from '../src/specials.js'
const scene=createScene({...DEFAULT_PARAMS,view:'chase',intro:false,altitude:110,followPointer:false})
scene.resize(480,288)
let seed=3
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const c=createCombat(scene,()=>{},random,{autoFire:false,frontline:true})
let economyOnly=false
const tick=n=>{
 for(let i=0;i<n&&!c.state.over;i++){
   c.step(.05)
   while(c.state.selecting){
     const key=c.state.choices.find(u=>u.id==='amp')?.id||c.state.choices[0].id
     assert(!economyOnly&&!c.state.ranks.amp&&key==='amp'&&c.chooseUpgrade(key)||c.skipUpgrade())
   }
 }
}
const hit=a=>{
 c.effects.unshift({target:a,kind:'bullet',enemy:false,x:a.x,y:a.y,z:a.z+(a.height||0)*.4,vx:0,vy:0,vz:0,damage:6000,life:2})
 tick(1)
}
const edges=new Set()
for(let i=0;i<8;i++){
 seed=i===7?1400:i*1197+37
 c.start('easy',i,i)
 const p=scene.telemetry,s=c.state
 edges.add(Math.round(p.yaw*2/Math.PI))
 assert(Math.min(p.x,p.y,8192-p.x,8192-p.y)<150)
 assert.equal(s.fieldSize,8192)
 assert.equal(s.found,false)
 assert.equal(c.installations.length,0)
 assert(!c.focus('core'))
 assert(!c.buy('hammer'));assert(!c.buy('nonexistent'))
 assert.equal(c.state.coins,150);assert(!c.activate())
 assert(c.defenders.some(v=>v.takeoff))
 assert(c.targets.some(t=>t.raid&&t.takeoff))
 assert(s.berths>0)
 scene.step(.02);scene.render()
 const enemy=c.targets.find(a=>a.type==='hq')
 assert(Math.hypot(p.x-enemy.x,p.y-enemy.y)>2000)
 c.waypoint(100,200);assert.equal(c.state.route.y,200)
 tick(80)
 assert(!c.defenders.some(v=>v.takeoff))
 const fighter=c.targets.find(a=>a.type==='fighter')
 hit(fighter)
 assert.equal(c.state.coins,165)
 assert(c.buy('flak'));assert.equal(c.state.coins,85)
 assert(!c.buy('frigate'))
 scene.restart({x:enemy.x,y:enemy.y+350,yaw:0})
 tick(3);assert(c.state.found);assert(c.installations.length>=10);assert(!c.state.route)
 assert(c.focus('core'));scene.step(.02);scene.render()
 for(const a of c.installations.slice(1,10))if(a.targetId!=='ammo'&&!a.dead)hit(a)
 assert(c.buy('frigate'))
 const ship=c.defenders.find(v=>v.type==='frigate');assert(!scene.isLand(ship.x,ship.y))
 // Do not park over the hostile runway during the naval wave.
 scene.restart({x:p.x,y:p.y,yaw:p.yaw})
 tick(500)
 for(const a of [...c.targets])if(a.hostile&&!a.ground&&!a.dead)hit(a)
 assert(c.buy('patrol'));assert.equal(c.state.hangars,1)
 assert(c.state.level>=3&&c.state.ranks.amp>=1&&c.state.ranks.amp<=3)
 if(i!==3)assert(c.activate())
 hit(enemy);assert(c.state.won)
 console.log('zone',i,'berths',s.berths,'spawn',Math.round(p.x),Math.round(p.y),'won')
}
assert.equal(edges.size,4)
for(let id=0;id<8;id++)assert.notEqual(amplified(id).boost,amplified(id,3).boost)
economyOnly=true
for(const diff of ['easy','normal','hard']){
 let unprotected
 for(const buy of [false,true]){
   seed=73;c.start(diff)
   // Isolate unattended base survival from a pilot killed on the runway.
   // A parked test observer can now be detected by the additional patrols.
   c.checkpoint().S.grace=360
   const h=c.state.home
   scene.restart({x:h.x+Math.cos(h.yaw)*(h.x<4096?1800:-1800)*Math.sign(Math.cos(h.yaw)||1),y:h.y+Math.sin(h.yaw)*(h.y<4096?1800:-1800)*Math.sign(Math.sin(h.yaw)||1),yaw:h.yaw})
   for(let i=0;i<6600&&!c.state.over;i++){
     tick(1)
     if(buy&&i%100===0){c.buy('bulwark');c.buy('flak');c.buy('depot');c.buy('shore');c.buy('prism')}
   }
   const s=c.state
   console.log('Stop reason',s.baseLost?'base':s.over?'pilot':'timeout',s.elapsed,s.home.hp)
   assert(s.earnedCoins>0)
   if(s.baseLost)assert(!s.won&&!c.revive(c.runId))
   if(diff==='hard'&&!buy)assert(s.baseLost)
   if(!buy)unprotected=s.elapsed
   else{
     assert(s.elapsed>unprotected||s.home.hp>0,'defense must prolong survival or hold for 330 s')
     assert(s.elapsed>=120)
     if(diff==='easy')assert(s.home.hp>0)
   }
   console.log('defense',diff,buy,Math.round(s.elapsed),Math.round(s.home.hp),s.kills,s.earnedCoins)
 }
}
console.log('Exploration, objective discovery, defense, end conditions and purchases OK')
