import assert from 'node:assert/strict'
import {createCombat,ENEMIES,enemyGrowth} from '../src/combat.js'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {visibleContact} from '../src/navigation.js'
import {size,cells} from '../src/front.js'
const p={x:0,y:0,z:110,yaw:0,pitch:0,roll:0,speed:90}
const scene={telemetry:p,groundAt:()=>0,isLand:()=>false,setCombat(){},setCombatFlight(){},restart(sp){if(sp)Object.assign(p,sp,{z:110})}}
let hits=[]
const c=createCombat(scene,(e,d)=>{if(e==='collision')hits.push(d.name)},()=>.22,{autoFire:false,frontline:true})
const tick=n=>{for(let i=0;i<n;i++)c.step(.05)}
function setup(region=0){
  c.start('easy',0,region)
  c.targets.splice(1)
  tick(102)
  hits=[]
}
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b)
function add(type,overrides={}){
 const d=ENEMIES[type],a={...d,type,id:99,hostile:true,dead:false,maxHp:d.hp,hp:d.hp,stun:3,age:0,x:p.x,y:p.y,z:p.z,yaw:0,grade:1,...overrides}
 c.targets.push(a)
 return a
}
c.start('normal')
assert.equal(c.state.fieldSize,8192)
assert.equal(c.state.explored.length,cells*cells)
const f=c.targets.find(a=>a.type==='fighter'),base=c.targets[0],oldHp=base.maxHp
f.hp=f.maxHp*.45
const speed=c.state.stats.speed
c.awardXP(100)
const s=c.state
assert.equal(s.level,3)
assert.equal(s.maxHp,110)
assert.equal(s.hp,110)
assert.equal(s.stats.ammoMax,66)
assert.equal(s.ammo,66)
close(s.stats.speed,speed*1.03)
assert(s.enemyPower>1&&f.grade===3&&base.maxHp>oldHp&&f.maxHp>3)
close(f.hp/f.maxHp,.45)
for(const k of ['cadence','move','projectile','detection'])assert(enemyGrowth(3)[k]>enemyGrowth(1)[k])
while(c.state.selecting)c.skipUpgrade()
tick(150)
assert(c.targets.filter(a=>a.type==='fighter').length>1)
assert(c.targets.filter(a=>a.type==='fighter').every(a=>a.grade===3&&a.maxHp>3))
console.log('Level-up, proportional enemy HP and new reinforcements OK')
setup()
assert.equal(c.state.maxHp,100)
const known=c.state.explored.slice()
Object.assign(p,{x:2500,y:2500})
tick(2)
assert(c.state.explored.reduce((a,b)=>a+b)>known.reduce((a,b)=>a+b))
assert(known.every((v,i)=>!v||c.state.explored[i]))
const target={x:p.x+100,y:p.y,hostile:true}
assert(visibleContact(target,p,c.state))
for(const changes of [{x:p.x+1200},{occluded:true},{dead:true},{stealth:true,age:5},{submerged:true}])assert(!visibleContact({...target,...changes},p,c.state))
assert(!visibleContact(target,p,{...c.state,blackout:true}))
for(const [x,y,yaw,name] of [[120,1200,-Math.PI/2,'西'],[size-120,1200,Math.PI/2,'东'],[1000,120,0,'北'],[1000,size-120,Math.PI,'南']]){
 Object.assign(p,{x,y,yaw});tick(1);assert.equal(c.state.edge,'near');assert.equal(c.state.edgeName,name)
 p.x+=120*Math.sin(yaw);p.y-=120*Math.cos(yaw);tick(1);assert.equal(c.state.edge,'limit')
}
console.log('Fog memory, radar filtering and four boundary warnings OK')
for(const type of Object.keys(ENEMIES)){
 setup()
 const a=add(type)
 tick(1)
 const heavy=a.ground||a.marine
 assert.equal(c.state.hp,heavy?0:70,type+' physical damage')
 assert.equal(c.state.over,!!heavy)
 assert.equal(a.dead,!heavy)
 assert.equal(hits.length,1)
 tick(10);assert.equal(hits.length,1)
}
for(const cfg of [{hostile:false},{submerged:true},{dead:true},{z:0}]){
 setup()
 add('sub',cfg);tick(1);assert.equal(c.state.hp,100)
}
setup()
add('fighter',{x:p.x+21})
p.x+=42
tick(1)
assert.equal(hits.length,1)
console.log(Object.keys(ENEMIES).length,'enemy classes, cooldown, fast passage, exclusions OK')
function discover(map){
 setup(map)
 const b=c.targets[0]
 Object.assign(p,{x:b.x,y:b.y+350});tick(1)
 assert(c.state.found)
 return b
}
discover(0)
const ids=c.installations.filter(a=>a.type==='facility'||a.type==='hq').map(a=>a.targetId)
for(const id of ids){
 discover(0)
 const obj=c.installations.find(a=>a.targetId===id)
 Object.assign(p,{x:obj.x,y:obj.y,z:obj.z+obj.height/2})
 tick(1)
 assert(c.state.over&&c.state.hp===0)
 assert(hits.includes(obj.name),id+' '+hits)
}
for(let i=0;i<8;i++){
 const b=discover(i)
 b.hp*=.8;tick(2)
 const obj=c.installations.find(a=>a.type==='boss')
 assert(obj,'boss missing '+i)
 obj.stun=1
 Object.assign(p,{x:obj.x,y:obj.y,z:obj.z+obj.height/2})
 tick(1)
 assert(c.state.over&&c.state.hp===0)
 assert(hits.includes(obj.name),i+' '+hits)
}
console.log(ids.length,'HQ targets and 8 bosses OK')
const v=createScene({...DEFAULT_PARAMS,view:'top',intro:false,followPointer:false})
v.resize(480,288)
v.restart({x:1200,y:2200,yaw:0})
v.setCombatFlight({fieldSize:size,speed:1,agility:1.25,plane:0})
const fly=n=>{for(let j=0;j<n;j++)v.step(.05)}
fly(20)
const cruise=v.telemetry.speed
assert(v.dash()&&!v.dash())
fly(5);assert(v.telemetry.speed>2.5*cruise)
fly(6);assert(v.telemetry.dashLeft===0&&Math.abs(v.telemetry.speed-cruise)<1)
assert(!v.dash());fly(89);assert(v.dash())
v.restart({x:10,y:1000,yaw:-Math.PI/2});fly(40)
close(v.telemetry.x,0);close(v.telemetry.speed,0);close(v.telemetry.headingCamera,0);close(v.telemetry.yaw,-Math.PI/2)
v.setKeys(1,0,false,0);fly(30);assert(v.telemetry.x>0)
console.log('Heading, edge stop and escape, burst speed and cooldown OK')
