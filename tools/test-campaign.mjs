import assert from 'node:assert/strict'
import {createCombat} from '../src/combat.js'
import {UPGRADES} from '../src/upgrades.js'
import {planes,regions,evolutions,facilities,scores} from '../src/campaign.js'
import {planeVoxels} from '../src/arsenal.js'
import {structures} from '../src/fortress.js'
function run(plane=0,zone=0,kit=null){
 const p={x:0,y:0,z:110,yaw:0,pitch:0,roll:0,speed:0}
 let units=[],flight,rng=.003
 const scene={telemetry:p,groundAt:()=>0,isLand:x=>x<65,setCombat(a){units=a},setCombatFlight(x){flight=x}}
 const c=createCombat(scene,()=>{},()=>rng,{autoFire:false})
 c.start('easy',plane,zone,kit)
 function tick(n=1){
  for(let i=0;i<n;i++){
   c.step(.05)
   while(c.state.selecting)assert(c.chooseUpgrade(c.state.choices[0].id))
  }
 }
 function grant(id){
   rng=(UPGRADES.findIndex(a=>a.id===id)+.1)/(UPGRADES.filter(u=>!u.single&&(c.state.level>2||u.id!=='amp')).length)
   c.awardXP(c.state.xpNext-c.state.xp)
   assert(c.chooseUpgrade(id),id)
 }
 function shoot(key,damage=500){
   const a=c.installations.find(a=>a.targetId===key)
   assert(a&&!a.dead,key)
   c.effects.unshift({kind:'bullet',target:a,x:a.x,y:a.y,z:a.z+a.height*.4,vx:0,vy:0,vz:0,damage,life:2,enemy:false,canCrit:false})
   tick()
 }
 return {tick,grant,c,p,shoot,get units(){return units},get flight(){return flight}}
}
assert.equal(new Set(scores.map(String)).size,8)
assert.equal(new Set(planes.map(p=>JSON.stringify(planeVoxels(p.id)))).size,8)
for(const region of regions){
 const i=region.id,f=run(i,i),{tick,c,shoot}=f
 assert.equal(c.state.hp,[100,75,180,90,70,160,85,110][i])
 assert.equal(c.state.stats.speed,planes[i].speed)
 assert.deepEqual(c.installations.map(a=>a.hp),[1200,180,180,100,150,100,80,180,60,100])
 assert(structures['boss'+i].length>2000)
 const core=c.installations[0]
 tick()
 if(i===6)assert(core.stun>0)
 if(i===7)assert.equal(c.state.allies.length,2)
 core.hp=1070;tick()
 const boss=()=>c.installations.filter(a=>a.type==='boss')
 assert.equal(boss().length,i===2?2:1)
 assert.equal(c.state.boss,region.boss)
 assert.equal(c.state.phase,1)
 assert.equal(boss()[0].mode,i===7?'ground':region.key)
 tick(68)
 if(i===4){tick(117);assert(boss()[0].submerged);tick(80);assert(!boss()[0].submerged)}
 if(i===6){tick(60);assert(boss()[0].masked);tick(80);assert(!boss()[0].masked)}
 if(i===5)assert(c.effects.some(e=>e.kind==='laser-warn'))
 core.hp=700;tick();assert.equal(c.state.phase,2)
 if(i===7){assert(boss()[0].marine);assert.equal(boss()[0].model,'stormSea')}
 if(i===2){shoot('boss1',20);assert.equal(c.state.linkShield,25);assert.equal(core.hp,700)}
 core.hp=310;tick();assert.equal(c.state.phase,3)
 if(i===7){assert.equal(boss()[0].mode,'sky');assert.equal(boss()[0].model,'stormSky')}
 shoot('boss0',600);assert(c.state.won)
}
for(const site of facilities){
 const f=run(),{c,tick,shoot}=f
 assert(c.focus(site.key));shoot(site.key)
 assert.equal(c.state.target,'core');assert(!c.focus(site.key))
 assert(c.state.destroyed.includes(site.key))
 tick(31)
 assert(f.units.some(a=>a.ruin&&a.model==='wreck'&&a.age>1))
 if(site.key==='ammo'){assert(c.state.baseHp<=970);assert(c.state.destroyed.includes('fuel'))}
 if(site.key==='fuel')assert(c.state.baseHp<1200)
}
{
 const {c,tick,shoot,p}=run()
 const base=c.installations[0],first=c.targets.filter(a=>!a.marine&&!a.ground&&a.sourceId===base.id).map(a=>a.id)
 shoot('strip1');shoot('strip2');p.x=-1500;tick(190)
 assert(c.state.wave>=2)
 assert(c.targets.filter(a=>!a.marine&&!a.ground&&a.sourceId===base.id).every(a=>first.includes(a.id)))
 shoot('core',610);assert(c.state.won)
}
for(const e of evolutions){
 const f=run(),{c,tick,grant}=f
 grant(e.b);assert.equal(c.state.evolved.length,0);grant(e.a)
 assert.deepEqual(c.state.evolved,[e.key])
 assert.notDeepEqual(planeVoxels(0,e),planeVoxels(0))
 if(e.key==='ciws')c.effects.push({...f.p,x:70,kind:'bullet',enemy:true,life:2,damage:3,vx:-50,vy:0,vz:0})
 tick()
 switch(e.key){
 case 'ciws':assert(!c.effects.some(a=>a.enemy&&a.kind==='bullet'&&a.life>0));break
 case 'vulcan':c.setFiring(true);tick(2);assert(c.effects.some(a=>a.hot));break
 case 'phase':assert(c.state.phaseShield>2);break
 case 'nest':assert.equal(f.units.filter(a=>a.decor&&a.model==='drone').length,4);break
 case 'mend':assert(Math.abs(c.state.stats.regen-.67)<.001);break
 case 'orbital':tick(22);assert(c.effects.some(e=>e.orbital));break
 case 'ghost':tick(22);assert(c.state.cloak>0&&f.flight.speed>1.6);break
 case 'emp':tick(22);assert(c.installations[0].stun>3);break
 case 'hive':tick(21);assert.equal(new Set(c.effects.filter(e=>e.kind==='missile').map(e=>e.target)).size,5);break
 }
}
console.log('Campaign OK · 8 airframes, 8 bosses × 3 phases, 10 objectives, 6 equipment combinations')
