import assert from 'node:assert/strict'
import {createCombat,ENEMIES,SPAWN_UNLOCKS,ENEMY_LIMITS,enemyGrowth,encounterSize} from '../src/combat.js'
import {UPGRADES,deriveStats,xpRequired} from '../src/upgrades.js'
import {createWeather} from '../src/weather.js'
import {writeFile} from 'node:fs/promises'
const checks=[]
{
 assert.deepEqual([1,2,3,4,5].map(xpRequired),[40,60,84,112,144])
 const f=fixture();f.park();f.c.awardXP(30);assert.equal(f.c.state.level,1);assert.equal(f.c.state.selecting,false)
 f.c.awardXP(10);assert.equal(f.c.state.level,2);assert.equal(f.c.state.xp,0);assert.equal(f.c.state.xpNext,60);f.c.chooseUpgrade(f.c.state.choices[0].id)
 f.c.awardXP(145);assert.equal(f.c.state.level,4);assert.equal(f.c.state.pending,2);assert.equal(f.c.state.xp,1);assert.equal(f.c.state.xpNext,112)
 checks.push('Harder progression: three 10-XP kills no longer level up, four reach level 2; 40/60/84/112/144 thresholds consume XP and preserve overflow across queued levels')
}
function fixture(autoFire=false){
  const p={x:0,y:0,z:110,yaw:0,pitch:0,roll:0,speed:0},events=[];let wanted='rapid'
  const scene={get telemetry(){return{...p}},groundAt(){return 0},isLand(x){return x<60},restart(){},setCombat(){},setCombatFlight(){}}
  const c=createCombat(scene,(type,data)=>events.push({type,...data}),()=> (UPGRADES.findIndex(u=>u.id===wanted)+.1)/UPGRADES.length,{autoFire})
  const step=seconds=>{for(let i=0;i<Math.round(seconds/.02);i++)c.step(.02)}
  const park=()=>c.targets.forEach(a=>{if(a.hostile)Object.assign(a,{x:650+a.id*2,y:50,z:a.marine?2:110,speed:0,shot:999,sam:999,rocket:999,laserClock:999,launchClock:999})})
  const grant=id=>{wanted=id;c.awardXP(c.state.xpNext-c.state.xp);c.chooseUpgrade(id);park()}
  c.start();return{c,p,events,step,park,grant}
}
function place(f,type,position={}){
  const def=ENEMIES[type],a={...def,type,id:200+f.c.targets.length,x:0,y:-220,z:def.ground||def.marine?2:f.p.z,
    yaw:Math.PI,pitch:0,roll:0,age:0,grade:f.c.state.level,hostile:true,maxHp:def.hp,speed:0,collision:0,
    shot:999,sam:999,rocket:999,laserClock:999,launchClock:def.launch,...position}
  f.c.targets.push(a);return a
}
{
  const f=fixture();f.park()
  assert.deepEqual(Object.values(SPAWN_UNLOCKS),Array.from({length:22},(_,i)=>i+2))
  for(let level=1;level<=23;level++){
    assert.equal(f.c.state.level,level)
    for(const actor of f.c.targets.filter(a=>a.hostile&&!a.dead))assert.ok(!SPAWN_UNLOCKS[actor.type]||SPAWN_UNLOCKS[actor.type]<=level,`${actor.type} appeared too early at ${level}`)
    for(const [type,unlock]of Object.entries(SPAWN_UNLOCKS))if(unlock===level)assert.ok(f.c.targets.some(a=>a.type===type&&!a.dead),`${type} introduced at its exact level`)
    assert.ok(f.c.state.enemies<=26)
    if(level<23)f.grant('shield')
  }
  const early=fixture();early.park();for(let wave=0;wave<3;wave++){early.c.targets.forEach(a=>a.dead=true);early.step(3.2);assert.ok(early.c.targets.filter(a=>a.hostile).every(a=>a.type==='fighter'))}
  checks.push('A new enemy type at each level 2–23, no early elite bypass through waves, and immediate introductions on suitable terrain')
}
{
  const f=fixture();f.park();assert.equal(ENEMY_LIMITS.tank,3)
  const check=()=>{
    const live=f.c.targets.filter(a=>a.hostile&&!a.dead),level=f.c.state.level
    assert.ok(live.filter(a=>a.type==='tank').length<=3,`Too many heavy fighters at level ${level}, wave ${f.c.state.wave}`)
    const {elapsed,wave}=f.c.state
    if(f.c.state.mission){
      const solo=f.c.state.mission.id==='ace',large=f.c.state.mission.id==='battle'
      assert.ok(solo?live.length===1:large?live.length===12:live.length>=8&&live.length<=9)
      for(const a of live)assert.equal(a.maxHp,a.ace?32:ENEMIES[a.type].hp)
      return
    }
    assert.ok(live.length>=encounterSize(level,Math.max(0,elapsed-.2),wave)&&live.length<=encounterSize(level,elapsed,wave),'Capped tanks are replaced so total population still fills')
    for(const a of live){assert.equal(a.maxHp,ENEMIES[a.type].hp,`${a.type} max HP at level ${level}`);assert.equal(a.hp,a.maxHp);assert.equal(a.damage,ENEMIES[a.type].damage)}
  }
  for(let level=1;level<=45;level++){
    check()
    for(let wave=0;wave<4;wave++){f.c.targets.forEach(a=>a.dead=true);f.step(3.2);f.park();check()}
    if(level<45)f.grant('shield')
  }
  checks.push('Across levels 1–45 and 180 replacement waves: at most three living heavy fighters, full ordinary encounters, separate special objectives and one 32-HP ace')
}
{
  const f=fixture();f.park();for(let level=2;level<=5;level++)f.grant('shield')
  const countTanks=()=>f.c.targets.filter(a=>a.type==='tank'&&!a.dead).length
  while(countTanks()<ENEMY_LIMITS.tank)place(f,'tank',{x:620+countTanks()*10})
  const tanks=f.c.targets.filter(a=>a.type==='tank'&&!a.dead),wounded=tanks[0];wounded.hp=7;wounded.zone=null
  f.grant('shield');assert.equal(wounded.hp,7);assert.equal(wounded.maxHp,16);assert.equal(wounded.grade,6)
  Object.assign(wounded,{x:2000,y:0});f.step(.02)
  assert.equal(wounded.type,'tank');assert.equal(wounded.hp,7);assert.equal(wounded.maxHp,16);assert.ok(Math.hypot(wounded.x,wounded.y)<950)
  assert.equal(f.c.targets.filter(a=>a.type==='tank'&&!a.dead).length,3,'Relocation reuses its own heavy-fighter slot')
  f.c.targets.forEach(a=>a.dead=true);f.step(3.2)
  assert.ok(f.c.targets.some(a=>a.type==='tank'&&!a.dead),'Dead heavy fighters release their slots for reinforcements')
  assert.ok(f.c.targets.filter(a=>a.type==='tank'&&!a.dead).length<=3)
  checks.push('Wounded heavy fighters retain exact HP on level-up and distant relocation at the three-aircraft cap; dead fighters free reinforcement slots')
}
{
  const f=fixture(true);f.park();const t=f.c.targets[0];Object.assign(t,{x:0,y:-460,z:110,hp:1000,maxHp:1000})
  f.step(.1);assert.equal(f.c.state.firing,false)
  f.grant('radar');Object.assign(t,{x:Math.sin(26*Math.PI/180)*460,y:-Math.cos(26*Math.PI/180)*460,z:110});f.step(.02)
  assert.equal(f.c.state.firing,true);assert.equal(f.c.state.stats.cannonRange,520);assert.ok(f.c.state.stats.cannonCone>26*Math.PI/180)
  const base=deriveStats();assert.equal(base.ammoRegen,3);assert.equal(base.cannonRange,450);assert.ok(Math.abs(base.cannonCone-25*Math.PI/180)<1e-9)
  const refill=fixture();refill.park();refill.c.setFiring(true);refill.step(15);refill.c.setFiring(false);const ammo=refill.c.state.ammo;refill.step(1);assert.ok(Math.abs(refill.c.state.ammo-ammo-3)<1e-7)
  checks.push('450m / +/-25 degrees gate, radar increases range and cone, base reload measured at exactly 3 rounds per second')
}
{
  const f=fixture();f.park()
  for(let rank=1;rank<=6;rank++){
    f.grant('wingman');f.step(.04);assert.equal(f.c.state.allies.length,Math.min(5,rank));assert.equal(f.c.targets.filter(a=>a.type==='ally'&&!a.dead).length,Math.min(5,rank))
  }
  const wings=f.c.targets.filter(a=>a.type==='ally'&&!a.dead),dead=wings[1]
  f.c.effects.push({kind:'bullet',enemy:true,x:dead.x,y:dead.y,z:dead.z,px:dead.x,py:dead.y,pz:dead.z,vx:0,vy:0,vz:0,damage:999,life:1,maxLife:1})
  f.step(.02);assert.ok(dead.dead);assert.equal(f.c.state.allies.filter(a=>a.hp>0).length,4)
  const timer=f.c.state.allies[1].revive;assert.ok(timer>10)
  f.park();f.step(timer+.1);assert.equal(f.c.state.allies.filter(a=>a.hp>0).length,5)
  assert.ok(wings.filter(a=>a!==dead).every(a=>!a.dead),'Surviving wingmen stay independent')
  checks.push('Wing passive adds one independently damaged and revived aircraft per rank up to five; surviving slots do not respawn together')
}
{
  const speeds=[]
  for(const grade of [1,7,13,25]){
    const f=fixture();f.park();const a=f.c.targets[0];Object.assign(a,{...ENEMIES.fighter,type:'fighter',x:0,y:-220,z:110,yaw:Math.PI,grade,shot:0,sam:999,hp:1000,maxHp:1000})
    const before=a.y;f.step(.02);const bullets=f.c.effects.filter(e=>e.enemy&&e.kind==='bullet')
    assert.equal(bullets.length,enemyGrowth(grade).volley);assert.ok(bullets.every(b=>b.damage===ENEMIES.fighter.damage));speeds.push({flight:Math.abs(a.y-before)/.02,bullet:bullets[0].speed})
  }
  for(let i=1;i<speeds.length;i++){assert.ok(speeds[i].flight>speeds[i-1].flight);assert.ok(speeds[i].bullet>speeds[i-1].bullet)}
  for(const type of ['striker','hunter']){
    const f=fixture();f.park();const a=f.c.targets[0];Object.assign(a,{...ENEMIES[type],type,x:0,y:-250,z:110,yaw:Math.PI,grade:10,shot:999,sam:0,speed:0,hp:100,maxHp:100})
    f.step(.02);const m=f.c.effects.find(e=>e.enemy&&e.kind==='missile');assert.ok(m);const vx=m.vx;f.p.x=100;f.step(.15)
    if(type==='striker'){assert.equal(m.homing,false);assert.equal(m.vx,vx)}else{assert.ok(m.homing);assert.ok(m.vx>vx)}
  }
  for(const type of ['base','warship']){
    const f=fixture();f.park();f.c.targets.push({...ENEMIES[type],type,id:80,x:210,y:-200,z:2,yaw:0,pitch:0,roll:0,age:0,grade:1,shot:0,sam:0,collision:0,hostile:true,hp:100,maxHp:100})
    f.step(.02);const a=f.c.targets.find(a=>a.type===type);assert.ok(a.shot<=1.05);if(type==='warship')assert.equal(a.sam,5.4/enemyGrowth(1,f.c.state.elapsed).cadence)
  }
  checks.push('Higher levels increase measured flight speed, projectile speed and volley count; straight and homing aircraft missiles behave differently; bases and ships fire faster')
}
{
  for(const grade of [1,7,13,19,25,45])for(const [type,def]of Object.entries(ENEMIES)){
    const f=fixture();f.park();const a=f.c.targets[0]
    Object.assign(a,{...def,type,x:210,y:-180,z:def.ground||def.marine?2:110,yaw:Math.atan2(-210,-180),grade,shot:0,sam:0,rocket:0,collision:0,hp:def.hp,maxHp:def.hp})
    if(type==='drone')a.speed=0
    f.step(.02)
    const bullets=f.c.effects.filter(e=>e.enemy&&e.kind==='bullet'),missiles=f.c.effects.filter(e=>e.enemy&&e.kind==='missile')
    assert.equal(a.hp,def.hp);assert.equal(a.maxHp,def.hp);assert.equal(a.damage,def.damage)
    const growth=enemyGrowth(grade),surface=def.ground||def.marine
    assert.equal(bullets.length,type==='drone'||!def.damage?0:growth.volley+(surface?2:0),`${type} volley at grade ${grade}`)
    assert.ok(bullets.every(e=>e.damage===def.damage),`${type} cannon damage at grade ${grade}`)
    const straight=missiles.filter(e=>e.range!==undefined),other=missiles.filter(e=>e.range===undefined)
    const hasBarrage=['barrage','combined'].includes(def.missiles)
    const count={straight:1,homing:1,salvo:growth.missiles,combined:growth.missiles}[def.missiles]??0
    assert.equal(straight.length,hasBarrage?Math.min(9,3+growth.volley):0)
    assert.ok(straight.every(e=>e.damage===6&&!e.homing))
    assert.equal(other.length,count)
    assert.ok(other.every(e=>e.damage===(surface?7:10)),`${type} missile damage at grade ${grade}`)
    if(type==='drone'){
      f.step(2);Object.assign(a,{x:f.p.x,y:f.p.y,z:f.p.z});f.step(.02);assert.equal(f.c.state.hp,100-ENEMIES.drone.damage,'Drone contact damage remains fixed')
    }
  }
  checks.push('Real cannon, homing and rocket barrage counts for every enemy type scale while per-shot damage, collision damage and HP stay fixed')
}
{
  const f=fixture();f.park()
  const initial=f.c.state.enemies
  for(let i=0;i<52;i++){f.step(1);f.park()}
  assert.ok(f.c.state.enemies>initial,'Reinforcement population rises with time without a kill or level')
  assert.equal(f.c.state.level,1)
  const a=place(f,'fighter',{shot:0,speed:68})
  const before=a.y;f.step(.02)
  const rounds=f.c.effects.filter(e=>e.enemy&&e.kind==='bullet')
  assert.equal(rounds.length,2);assert.ok(rounds.every(e=>e.speed>200&&e.damage===a.damage))
  assert.ok(Math.abs(a.y-before)/.02>68);assert.ok(a.shot<2.2)
  checks.push('Surviving increases live enemy count, movement speed, bullet count and bullet speed while shortening the fire interval')
}
{
  const f=fixture();f.park()
  const patrol=place(f,'fighter',{y:-220,shot:0,speed:34,grade:25,zone:{x:0,y:-320,z:110,radius:130,phase:.6}})
  f.step(1);assert.notEqual(patrol.y,-220);assert.equal(patrol.zone.y,-320)
  assert.ok(!f.c.effects.some(e=>e.enemy),'An enemy in cannon range holds fire while the player is outside its fixed patrol zone')
  f.p.y=-220;Object.assign(patrol,{x:0,y:-320,z:f.p.z,yaw:Math.PI,speed:0});f.step(.02)
  assert.ok(f.c.effects.some(e=>e.enemy),'Patrol starts firing upon entry')
  f.c.effects.splice(0);f.p.y=0;patrol.shot=0;f.step(.02)
  assert.ok(!f.c.effects.some(e=>e.enemy),'A patrol stops firing once the player leaves')
  checks.push('A patrol retains its fixed zone and starts and stops firing when the player crosses its boundary')
}
{
  for(const type of ['carrier','base3','base5']){
    const f=fixture();f.park()
    const a=place(f,type,{launchClock:0}),hurt=place(f,'fighter',{y:a.y+50,z:78,hp:1}),far=place(f,'fighter',{y:a.y-440,hp:1})
    const friendly={...hurt,type:'support',hostile:false,ground:true,life:30};f.c.targets.push(friendly)
    f.step(.04)
    assert.ok(hurt.hp>1);assert.equal(far.hp,1);assert.equal(friendly.hp,1)
    assert.ok(f.c.effects.some(e=>e.kind==='repair'))
    const launched=f.c.targets.find(jet=>jet.sourceId===a.id)
    assert.ok(launched?.hostile&&launched.z>a.z+a.height)
    f.step(a.launch+.1);assert.equal(f.c.targets.filter(jet=>jet.sourceId===a.id).length,2)
    for(let i=0;i<a.capacity;i++){a.launchClock=0;f.step(.02)}
    assert.equal(f.c.targets.filter(jet=>jet.sourceId===a.id).length,a.capacity)
  }
  checks.push('Carrier, hangar base and fortress produce repeated hostile launches at takeoff height, heal only nearby enemy planes, and respect squad limits')
}
{
  const f=fixture();f.park();const a=place(f,'base2',{x:-100,rocket:0})
  f.step(.02)
  const rockets=f.c.effects.filter(e=>e.enemy&&e.kind==='missile')
  assert.ok(rockets.length>=4&&rockets.every(e=>!e.homing))
  const rocket=rockets[0],vx=rocket.vx,{x,y,z,range}=rocket
  f.p.x=180;f.step(.5);assert.equal(rocket.vx,vx)
  f.step(3)
  const blast=f.events.find(e=>e.type==='detonate'&&e.reason==='range')
  assert.ok(blast);assert.ok(Math.abs(Math.hypot(blast.x-x,blast.y-y,blast.z-z)-range)<1e-7)
  assert.ok(f.c.targets.includes(a));assert.equal(f.c.state.hp,100)
  checks.push('Non-homing base rocket salvos keep their heading and detonate at the programmed range')
}
{
  const f=fixture();f.park();f.step(2)
  const base=place(f,'base4',{laserClock:0});f.step(.02)
  assert.ok(f.c.effects.some(e=>e.kind==='laser-warn'));assert.equal(f.c.state.hp,100)
  f.p.x=120;f.step(.76);assert.ok(f.c.effects.some(e=>e.kind==='laser'&&e.enemy));assert.equal(f.c.state.hp,100)
  f.p.x=0;base.laserClock=0;f.step(.02);f.step(.76);assert.equal(f.c.state.hp,87)
  base.laserClock=0;f.step(.02);f.step(.5);f.step(.26);assert.equal(f.c.state.hp,74)
  const player=fixture();player.grant('laser')
  const target=place(player,'tank',{y:-470});player.step(1.02)
  assert.ok(player.c.effects.some(e=>e.kind==='laser'&&!e.enemy));assert.equal(target.hp,11);assert.equal(player.c.state.ammo,60)
  checks.push('Lasers warn, keep a fixed aim, hit instantly, remain dangerous on repeated shots, and the passive targets enemies without consuming cannon ammunition')
}
{
  for(const [type,def]of Object.entries(ENEMIES)){
    const f=fixture();f.park();f.step(2)
    f.p.z=def.ground||def.marine?9:110
    place(f,type,{x:0,y:0,z:def.ground||def.marine?2:f.p.z})
    f.step(.02);assert.equal(f.c.state.hp,100-def.contact,type+' collision damage')
  }
  const f=fixture();for(const passive of ['wingman','shield','rapid','damage','regen'])f.grant(passive)
  f.step(.04);const ally=f.c.targets.find(a=>a.type==='ally'),stats=f.c.state.stats
  assert.equal(ally.hp,20);assert.equal(ally.shield,stats.shieldMax*.2);assert.equal(ally.ammo,stats.ammoMax*.2)
  place(f,'tank',{x:70,y:-150});f.step(.02)
  const round=f.c.effects.find(e=>e.kind==='bullet'&&!e.enemy)
  assert.ok(round);assert.equal(round.damage,stats.damage*.2);assert.equal(ally.shot,1/(stats.fireRate*.2))
  checks.push('All hostile types apply tiered collision damage and wingmen inherit one fifth of the player’s core combat stats')
}
{
  const f=fixture();f.park()
  for(const id of ['rapid','speed','damage','shield','crit','wingman'])f.grant(id)
  f.step(.04)
  const jammer=place(f,'jammer',{x:0,y:-220,shot:999})
  f.step(.02)
  const disabled=f.c.state.suppressed
  assert.equal(f.c.state.jammed,true);assert.equal(disabled.length,5);assert.equal(new Set(disabled).size,5)
  assert.ok(disabled.every(id=>f.c.state.ranks[id]>0))
  assert.equal(f.c.state.stats.damage,disabled.includes('damage')?1:1.25)
  assert.equal(f.c.state.stats.shieldMax,disabled.includes('shield')?0:30)
  assert.equal(f.c.state.stats.critChance,disabled.includes('crit')?0:.1)
  assert.equal(f.c.targets.some(a=>a.type==='ally'&&!a.dead),!disabled.includes('wingman'))
  f.step(.2);assert.deepEqual(f.c.state.suppressed,disabled,'The selected passive types stay stable while inside the same field')
  f.step(2);assert.ok(f.c.damage(10))
  const lostShield=disabled.includes('shield')
  assert.equal(f.c.state.hp,lostShield?90:100)
  f.p.y=jammer.y+jammer.jamRadius+1;f.step(.02)
  assert.equal(f.c.state.jammed,false);assert.deepEqual(f.c.state.suppressed,[])
  assert.equal(f.c.state.stats.damage,1.25);assert.equal(f.c.state.stats.shieldMax,30);assert.equal(f.c.state.stats.critChance,.1)
  assert.equal(f.c.state.shield,lostShield?30:20)
  assert.equal(f.c.targets.filter(a=>a.type==='ally'&&!a.dead).length,1)
  f.p.y=0;f.step(.02);assert.equal(f.c.state.suppressed.length,5)
  jammer.dead=true;f.step(.02);assert.equal(f.c.state.jammed,false)
  checks.push('Electromagnetic base disables five owned types, pauses their effects and restores them on exit or destruction')
}
{
  const f=fixture();f.grant('laser');f.grant('laser');f.grant('wingman');f.park()
  f.step(.06)
  const wing=f.c.targets.find(a=>a.type==='ally');wing.hp=9
  place(f,'jammer',{y:-ENEMIES.jammer.jamRadius})
  const timer=f.c.state.timers.laser
  f.step(1.5)
  assert.equal(f.c.state.suppressed.length,2)
  assert.equal(f.c.state.ranks.laser,2);assert.equal(f.c.state.timers.laser,timer)
  assert.equal(f.c.state.stats.wingCount,0);assert.equal(f.c.state.ally,null)
  assert.ok(!f.c.effects.some(e=>e.kind==='laser'&&!e.enemy))
  f.p.y=1;f.step(.02);assert.equal(f.c.state.ally.hp,9)
  f.p.y=0;f.step(.02);assert.equal(f.c.state.jammed,true)
  f.c.stop();assert.equal(f.c.state.jammed,false);assert.deepEqual(f.c.state.suppressed,[])
  f.c.start();assert.equal(f.c.state.jammed,false);assert.deepEqual(f.c.state.ranks,{})
  checks.push('Interference pauses all ranks of a selected passive and keeps weapon cooldown and wing health intact')
}
{
  const draws=[],canvas={width:200,height:100,dataset:{},getContext(){return{clearRect(){},fillRect(...a){draws.push(a)},set fillStyle(v){}}}},changes=[],thunder=[]
  const w=createWeather(canvas,v=>changes.push(v.id),()=>thunder.push(true));w.setMode('auto');w.step(65.1);assert.equal(w.state.current,'cloudy');w.step(65.1);assert.equal(w.state.current,'rain');w.render();assert.ok(draws.length>100)
  w.setMode('storm');w.step(8.1);assert.equal(thunder.length,1);assert.ok(w.state.flash>0);w.render()
  w.setMode('fog');w.step(130);assert.equal(w.state.current,'fog');assert.equal(canvas.dataset.mode,'fog');assert.equal(w.setMode('bad'),false)
  checks.push('Weather cycles after 65 seconds, rain renders pixel drops, storms trigger thunder and fixed weather remains selected')
}
const report={version:'1.8.0',passed:true,checks};await writeFile(new URL('../artifacts/progression-validation.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))
