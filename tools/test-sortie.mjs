import assert from 'node:assert/strict'
import {createCombat,ENEMIES} from '../src/combat.js'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {UPGRADES} from '../src/upgrades.js'
import {incoming,radarVisible,impactPart,clearSight} from '../src/sortie.js'
import {writeFile} from 'node:fs/promises'
const results={}
const fixture=(variant,autoFire=false)=>{
  const p={x:0,y:0,z:110,yaw:0,roll:0,pitch:0,speed:0},events=[]
  let flight
  const scene={telemetry:p,setCombat(){},setCombatFlight(v){flight=v},groundAt(){return 0},isLand(x){return x<65}}
  const c=createCombat(scene,(type,data)=>events.push({...data,type}),()=>variant==='wing'?.51:variant==='secondary'?.85:.001,{autoFire})
  const tick=(n=1)=>{for(let i=0;i<n;i++)c.step(.05)}
  const park=()=>c.targets.filter(a=>a.hostile).forEach((a,i)=>Object.assign(a,{takeoff:null,x:700+i*20,y:0,shot:999,rocket:999,sam:999,speed:0}))
  const real=['easy','normal','hard'].includes(variant)
  c.start(real?variant:'hard')
  if(!real){c.targets.shift();c.targets.push({...c.targets[0],id:99})}
  const shot=(a,enemy=false)=>{c.effects.push({kind:'bullet',enemy,x:a.x,y:a.y,z:a.z+(a.height||0)*.4,vx:0,vy:0,vz:0,damage:a.hp,life:2});tick()
    while(c.state.selecting)assert.ok(c.chooseUpgrade(c.state.choices[0].id))}
  return {c,scene,p,events,park,tick,shot,get flight(){return flight}}
}
const missile={kind:'missile',enemy:true,playerTarget:true,homing:true,x:260,y:0,z:110,speed:105,vx:-105,vy:0,vz:0,damage:10,life:5,maxLife:5}
{
  const f=fixture(),{p,c,tick,events}=f;f.park()
  assert.equal(incoming([{...missile,enemy:false},{...missile,vx:99}],p),null)
  const a=c.targets[0];Object.assign(a,{x:0,y:-250,yaw:0});tick();assert.equal(c.state.alert,'被发现')
  a.yaw=Math.PI;tick();assert.equal(c.state.alert,'被锁定')
  c.effects.push({...missile});tick();assert.equal(c.state.alert,'导弹来袭')
  assert.ok(Math.abs(c.state.threat.bearing-Math.PI/2)<.01)
  tick(49);const alerts=events.filter(e=>e.type==='incoming')
  assert.ok(alerts.length>=4&&alerts.at(-1).urgent)
  assert.equal(c.state.threat,null);assert.ok(c.state.parts.right&&f.flight.agility<1.65)
  tick(10);c.damage(5,{x:0,y:20});tick();assert.ok(f.flight.speed<1)
  assert.equal(impactPart(p,{x:0,y:-10}),'nose');assert.equal(impactPart(p,{x:-10,y:0}),'left')
  tick(162);assert.deepEqual(c.state.parts,{});assert.equal(f.flight.speed,1)
  results.alerts=alerts.map(a=>a.distance)
}
{
  const f=fixture(),{p,c,tick}=f;f.park()
  c.setFiring(true);tick(109);assert.equal(c.state.hot,true)
  c.setFiring(false);tick(68);assert.ok(c.state.heat===0&&!c.state.hot)
  const r=c.state.radarRange;p.z=250;assert.ok(c.state.radarRange>r)
  c.setWeather('fog');tick();assert.ok(c.state.radarRange<r)
  c.setWeather('storm',true);tick();assert.ok(c.state.blackout);tick(16);assert.ok(!c.state.blackout)
  p.z=20;assert.ok(!clearSight({groundAt:(x,y)=>Math.abs(y+50)<10?40:0},p,{x:0,y:-100,z:20}))
  const e=c.targets[0];Object.assign(e,ENEMIES.ew,{x:100,age:0});tick(13)
  assert.ok(c.state.ew);tick(c.state.blackout?9:0);assert.equal(c.state.ghosts.length,3)
  assert.ok(!radarVisible({...e,stealth:true,age:5},{}));e.dead=true;tick();assert.ok(!c.state.ew)
  results.weatherAndHeat=true
}
import {difficulties,traits} from '../src/siege.js'
results.campaign=[]
for(const [difficulty,rule] of Object.entries(difficulties)){
  const {c,tick,events,shot}=fixture(difficulty)
  const [base,first,second]=c.targets
  assert.ok(base.type==='hq'&&base.hp===rule.hp&&Math.abs(Math.hypot(base.x,base.y)-285)<.001)
  assert.ok(first.takeoff&&second.takeoff&&first.sourceId===base.id)
  const start={...first};tick(32)
  assert.ok(Math.hypot(first.x-start.x,first.y-start.y)>30&&first.z===start.z)
  assert.ok(first.speed>start.speed&&first.takeoff)
  tick(24);assert.ok(first.z>start.z+5&&first.pitch>0)
  tick(28);assert.ok(!first.takeoff&&first.z>start.z+30)
  assert.equal(c.targets.length,rule.initial+1)
  first.hp=1.5
  c.awardXP(c.state.xpNext);assert.ok(c.chooseUpgrade('rapid'))
  assert.ok(c.targets.includes(first)&&first.hp===1.5&&c.targets.length===rule.initial+1)
  for(const a of c.targets.slice(1))Object.assign(a,{takeoff:null,x:1800+a.id,y:0,shot:999,sam:999,rocket:999,speed:0})
  tick(21)
  c.effects.push({...missile,kind:'bullet',x:0,vx:0})
  tick();assert.equal(c.state.hp,100-10*rule.damage)
  for(let k=0;k<600&&c.state.wave===1;k++)tick()
  assert.equal(c.state.wave,2);tick(84)
  assert.ok(c.targets.includes(first)&&first.hp===1.5&&first.x===1800+first.id)
  assert.ok(c.targets.includes(base)&&c.targets.length===rule.initial+rule.batch+3,JSON.stringify([difficulty,c.state.elapsed,c.state.hp,c.targets.map(a=>[a.type,a.x,a.z,a.takeoff?.time])]))
  const satellite=c.targets.find(a=>a.type==='base')
  assert.ok(satellite&&Math.hypot(satellite.x-base.x,satellite.y-base.y)<400)
  assert.ok(events.filter(e=>e.type==='spawn').every(e=>e.detail&&e.name))
  assert.equal(events.filter(e=>e.type==='spawn').length,c.targets.length)
  shot(satellite);assert.ok(!c.state.over&&c.targets.includes(first))
  shot(base);assert.ok(c.state.over&&c.state.won&&!c.state.selecting&&c.targets.includes(first))
  assert.ok(!c.revive(c.runId))
  assert.equal(events.filter(e=>e.type==='over').length,1)
  c.start(difficulty);assert.ok(!c.state.won&&c.state.wave===1)
  results.campaign.push(difficulty)
}
{
  const {c,tick,p}=fixture('easy')
  p.x=-1400 // isolate tanker healing from the command post's defenses
  for(let k=0;k<1150&&c.state.wave<3;k++){
    for(const a of c.targets)if(a.hostile){a.shot=100;a.sam=100;if(!a.ground&&!a.takeoff){a.x=1650;a.speed=0}}
    tick()
  }
  assert.equal(c.state.wave,3)
  const t=c.targets.find(a=>a.type==='tanker')
  c.damage(42);Object.assign(t,{x:p.x+10,y:0});tick()
  assert.equal(c.state.hp,88);assert.equal(t.dead,true);assert.equal(c.state.boostSupply,undefined)
  assert.ok(c.targets.every(a=>!a.hostile||traits[a.type]))
  results.tanker=true
}
{
  const {c,tick,park}=fixture('wing');park()
  c.awardXP(40);assert.ok(c.chooseUpgrade('wingman'));tick()
  c.cycleWing();c.effects.push({...missile,x:100});tick(2)
  assert.ok(!c.effects.some(e=>e.enemy&&e.kind==='missile'))
  c.targets.find(a=>a.hostile).x=400;c.cycleWing();assert.equal(c.state.wingMode,2);tick(25)
  assert.ok(c.targets.find(a=>a.type==='ally').x>120)
  c.cycleWing();assert.equal(c.state.wingMode,0)
  results.wingModes=true
}
{
  const {c,tick,park}=fixture('secondary');park()
  c.awardXP(40);assert.ok(c.chooseUpgrade('secondary'))
  Object.assign(c.targets[0],{x:0,y:-210})
  tick(21)
  const shots=c.effects.filter(e=>!e.enemy&&e.kind==='bullet')
  assert.equal(shots.length,2);assert.ok(shots[0].x*shots[1].x<0)
  assert.ok(Math.abs(shots[0].damage+shots[1].damage-.3)<.0001)
  results.pairedCannons=true
}
{
  const f=fixture(),{tick,c}=f;f.park()
  const [hunter,relay,command]=c.targets
  Object.assign(hunter,{x:0,y:-400,yaw:Math.PI,shot:0})
  tick();assert.ok(!c.state.locked)
  Object.assign(relay,ENEMIES.awacs,{type:'awacs',x:125,y:-450,speed:0})
  tick();assert.ok(c.state.relay&&c.state.locked)
  const normal=hunter.shot
  Object.assign(command,ENEMIES.command,{type:'command',x:-130,y:-390,speed:0})
  hunter.shot=0;tick();assert.ok(hunter.shot<normal*.82)
  relay.dead=true;tick();assert.ok(!c.state.relay&&!c.state.locked)
  results.relayAndCommand=true
}
{
  const f=fixture(),{tick,c,shot}=f;f.park()
  const [sub,heli,cargo]=c.targets
  Object.assign(sub,ENEMIES.sub,{type:'sub',age:6,speed:0,x:240,y:0,z:2,sam:0})
  Object.assign(heli,ENEMIES.heli,{type:'heli',speed:0})
  tick();assert.ok(sub.submerged&&!radarVisible(sub,c.state))
  shot(sub);assert.equal(sub.hp,36)
  c.effects.splice(0);sub.age=13.99;tick();assert.ok(!sub.submerged&&c.effects.some(e=>e.kind==='missile'&&e.enemy))
  tick(55);assert.ok(heli.z<40)
  Object.assign(cargo,ENEMIES.cargo,{type:'cargo',x:-160,y:0,speed:0})
  c.setFiring(true);tick(10);c.setFiring(false)
  assert.ok(c.state.ammo<60);shot(cargo);assert.equal(c.state.ammo,60);assert.equal(c.state.heat,0)
  results.subHeliCargo=true
}
results.fittings={}
for(const view of ['top','chase']){
  const s=createScene({...DEFAULT_PARAMS,view,intro:false,jetScale:.6});s.resize(427,267)
  const frame=loadout=>{s.setCombatFlight({speed:1,agility:1.65,loadout});return Buffer.from(s.render())}
  s.setCombatFlight({speed:1,agility:1.65})
  for(let i=0;i<140;i++)s.step(.02)
  const before=frame({})
  for(const u of UPGRADES){
    const after=frame({[u.id]:1})
    const changed=after.reduce((n,b,i)=>n+Number(i%4===0&&b!==before[i]),0)
    results.fittings[u.id]??={};results.fittings[u.id][view]=changed
  }
  s.setKeys(0,-1,false,0);for(let i=0;i<70;i++)s.step(.02)
  const up=s.telemetry.energy;s.setKeys(0,1,false,0);for(let i=0;i<80;i++)s.step(.02)
  const down=s.telemetry.energy;s.setKeys(1,0,false,0);for(let i=0;i<125;i++)s.step(.02)
  results.energy={up,down,turn:s.telemetry.energy}
  assert.ok(up<.94&&down>1.06&&s.telemetry.energy<.95,JSON.stringify(results.energy))
}
console.log(results)
for(const [id,counts] of Object.entries(results.fittings))assert.ok(counts.top&&counts.chase,id)
await writeFile('artifacts/sortie-tests.json',JSON.stringify(results,null,2))

