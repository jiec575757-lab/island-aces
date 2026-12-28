import assert from 'node:assert/strict'
import {defense,services} from '../src/front.js'
import {modelNames} from '../src/strategic-models.js'
import {structures} from '../src/fortress.js'
import {readFileSync} from 'node:fs'
const p={x:4100,y:7900,z:110,yaw:0,speed:0}
const s={active:true,elapsed:0,hp:40,maxHp:100,ammo:0,ammoCap:60,enemyPower:1,difficultyId:'normal',report:{spent:0}}
const home={x:4100,y:7600,yaw:0},enemy={x:4100,y:850,z:20,type:'hq',ground:true,hostile:true,hp:100000}
const actors=[enemy],effects=[],events=[]
const scene={telemetry:p,groundAt:()=>0,isLand:()=>false}
const f=defense({scene,state:s,home,enemy,emit:(event,data)=>events.push([event,data]),sound(){},blast(){},hit:(v,n)=>{
 v.hp-=n;if(v.hp<=0){v.dead=true;f.earn(v,true)}
},actors:()=>actors,effects:()=>effects,lose(){throw Error('lost')},rules:{pace:1}})
const tick=seconds=>{for(let j=0;j<Math.round(seconds*20);j++){s.elapsed+=.05;f.update(.05,p,0);for(let i=effects.length-1;i>=0;i--)if(effects[i].life<=0)effects.splice(i,1)}}
assert(f.buy('mint'));assert(!f.buy('mint'))
tick(120.1)
assert.equal(s.accounts.mint.gold,108)
assert.equal(s.accounts.mint.spent,105)
assert.equal(s.coins,45+19*12)
assert(f.retire('mint'));const collected=s.accounts.mint.gold;tick(10)
assert.equal(s.accounts.mint.gold,collected);assert.equal(s.accounts.mint.refund,52)
assert.equal(f.earn({},false),15);assert.equal(f.earn({},true),7);assert.equal(f.earn({},true),8)
assert.deepEqual(events.filter(([k])=>k==='credit').map(([,d])=>d.value),[15,7,8])
assert(f.buy('flak'))
const gun=f.extra.find(a=>a.type==='flak')
actors.push({...gun,type:'fighter',ground:false,z:85,hp:1,hostile:true,y:gun.y-12})
tick(1)
assert.equal(s.accounts.flak.kills,1)
assert.equal(s.accounts.flak.gold,7)
assert.equal(s.accounts.flak.damage,1)
console.log('Economy: payouts, refunds, player, half-credit carry and shot attribution OK')
tick(348.75)
assert(s.elapsed<480)
assert(!f.supportMenu().find(g=>g.id==='relief').block)
tick(.2);assert(s.elapsed>=480)
assert(!f.requestAid('barrage'))
f.route(enemy.x,enemy.y)
const low={...enemy,type:'fighter',z:60,ground:false,hp:31},high={...low,z:220},outside={...low,x:enemy.x+211}
actors.push(low,high,outside)
const balance=s.coins
assert(f.requestAid('barrage'));assert(!f.requestAid('barrage'))
f.route(0,0)
tick(.5);assert(effects.some(e=>e.kind==='artillery'));assert.equal(enemy.hp,100000)
tick(3.5)
assert.equal(enemy.hp,99840)
assert(low.dead&&!high.dead&&!outside.dead)
assert.equal(s.accounts.barrage.damage,191)
assert.equal(s.coins,balance-220+8)
s.coins=1000
gun.hp=2;home.hp=100
assert(f.requestAid('rescue'));assert.equal(home.hp,260);assert.equal(s.hp,75);assert.equal(gun.hp,52)
assert.equal(s.accounts.rescue.repair,245);assert(!f.requestAid('rescue'))
assert(f.requestAid('relief'));assert(!f.requestAid('relief'));assert.equal(s.coins,525)
const crew=()=>f.extra.filter(a=>a.factory==='relief')
assert.equal(crew().length,3);assert(crew().every(a=>a.takeoff));tick(12)
assert(crew().every(a=>!a.takeoff&&Number.isFinite(a.x+a.y+a.z)))
tick(54);assert(f.requestAid('relief'));assert.equal(crew().length,6)
tick(66);assert(!f.requestAid('relief'))
s.coins=0
assert(!f.requestAid('barrage'));assert(!f.requestAid('rescue'))
console.log('Immediate aid, target snapshot, range, 5 shells, allied launch, cap, cooldown, repair, overdraft OK')
for(const id in modelNames){
 const model=JSON.parse(readFileSync('models/'+id+'.json','utf8'))
 assert(JSON.stringify(model.voxels)===JSON.stringify(structures[id]),id)
 assert.equal(readFileSync('models/'+id+'.vox').toString('ascii',0,4),'VOX ')
}
console.log(Object.keys(modelNames).length+' live voxel models match export')
