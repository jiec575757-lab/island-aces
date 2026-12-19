import assert from 'node:assert/strict'
import {createCombat,ENEMIES} from '../src/combat.js'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {UPGRADES} from '../src/upgrades.js'
import {incoming,objective,missions,radarVisible,impactPart,clearSight} from '../src/sortie.js'
import {writeFile} from 'node:fs/promises'
const results={}
const fixture=(drill,autoFire=false)=>{
  const p={x:0,y:0,z:110,yaw:0,roll:0,pitch:0,speed:0},events=[]
  let flight
  const scene={telemetry:p,setCombat(){},setCombatFlight(v){flight=v},groundAt(){return 0},isLand(x){return x<65}}
  const c=createCombat(scene,(type,data)=>events.push({type,...data}),()=>.001,{autoFire})
  const tick=(n=1)=>{for(let i=0;i<n;i++)c.step(.05)}
  const park=()=>c.targets.filter(a=>a.hostile).forEach((a,i)=>Object.assign(a,{x:700+i*20,y:0,shot:999,rocket:999,sam:999,speed:0}))
  c.start(drill)
  const shot=(a,enemy=false)=>{c.effects.push({kind:'bullet',enemy,x:a.x,y:a.y,z:a.z+(a.height||0)*.4,vx:0,vy:0,vz:0,damage:999,life:2});tick()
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
{
  const f=fixture(),{c,tick}=f;f.park()
  for(let i=1;i<5;i++){
    c.targets.forEach(a=>a.dead=true)
    for(let t=0;t<65&&c.state.wave===i;t++)tick()
    assert.equal(c.state.wave,i+1)
    if(i===2){const t=c.targets.find(a=>a.type==='tanker');Object.assign(t,{x:20,y:0});tick();assert.ok(c.state.boostSupply>11)}
  }
  assert.equal(c.state.mission.id,'escort')
  assert.equal(objective(55).id,'escort');assert.equal(objective(6),null)
}
results.missions=[]
for(const m of missions){
  const f=fixture(m.id),{c,p,tick,shot,events}=f
  assert.equal(c.state.mission.id,m.id);assert.ok(c.state.drill)
  if(m.id==='ace'){tick();assert.equal(c.state.enemies,1);assert.equal(c.targets.length,1)}
  if(m.id==='battle')assert.equal(c.targets.filter(a=>a.squad).length,6)
  if(m.id==='evac')assert.ok(c.state.parts.engine)
  if(m.id==='supply'||m.id==='evac'){
    const a=c.targets.find(a=>a.priority)
    p.x=a.x;p.y=a.y;tick()
  }else if(['escort','fleet','hold'].includes(m.id)){
    f.park()
    for(let i=0;i<730&&!c.state.intermission;i++)tick()
  }else{
    for(const a of c.targets.filter(a=>a.priority||m.id==='battle'&&a.hostile))shot(a)
    tick()
  }
  assert.equal(c.state.missionsWon,1,m.id+' '+JSON.stringify(c.state.mission))
  assert.ok(c.state.score>=500);assert.equal(events.filter(e=>e.type==='mission-end').length,1)
  tick(62);assert.ok(!c.state.mission&&!c.state.intermission)
  results.missions.push(m.id)
}
for(const id of ['fleet','escort','supply','intercept']){
  const f=fixture(id),{c,tick,shot}=f
  if(id==='supply'){
    const drop=c.targets.find(a=>a.type==='drop')
    Object.assign(c.targets.find(a=>a.racer),{x:drop.x,y:drop.y});tick()
  }else if(id==='intercept'){
    for(let k=0;k<2;k++){
      c.targets.filter(a=>a.priority).forEach(a=>Object.assign(a,{x:0,y:-210,yaw:Math.PI,speed:0,rocket:0}))
      tick()
    }
  }else shot(c.targets.find(a=>a.protected),true)
  assert.match(c.state.intermission,/未完成/,id)
}
{
  const f=fixture('escort'),{c,tick}=f;f.park();tick()
  c.cycleWing();c.effects.push({...missile,x:100});tick(2)
  assert.ok(!c.effects.some(e=>e.enemy&&e.kind==='missile'))
  c.targets.find(a=>a.hostile).x=400;c.cycleWing();assert.equal(c.state.wingMode,2);tick(25)
  assert.ok(c.targets.find(a=>a.type==='ally').x>120)
  c.cycleWing();assert.equal(c.state.wingMode,0)
  results.wingModes=true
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
{
  const f=fixture(),{c,p,tick}=f
  for(let i=1;i<=5;i++){
    c.targets.forEach(a=>a.dead=true)
    for(let j=0;j<65&&c.state.wave===i;j++)tick()
  }
  const rescue=c.targets.find(a=>a.type==='rescue')
  assert.ok(rescue);c.damage(31,{x:0,y:100})
  assert.ok(c.state.parts.engine)
  Object.assign(p,{x:rescue.x,y:rescue.y});tick()
  assert.equal(c.state.hp,94);assert.deepEqual(c.state.parts,{})
  results.rescue=true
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

