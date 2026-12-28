import assert from 'node:assert/strict'
import {defense,goods} from '../src/front.js'
import {structures} from '../src/fortress.js'

for(const g of goods)assert(structures[g.id]?.length>1500,g.id)
function world(){
 const scene={isLand:()=>false,groundAt:()=>0}
 const s={difficultyId:'normal',active:true,hp:60,maxHp:100,elapsed:0}
 const p={x:3000,y:6950,z:110,yaw:0,speed:0}
 const home={x:3000,y:6720,yaw:0},enemy={x:3000,y:1100,z:0,hp:1800,type:'hq',hostile:true,ground:true}
 const actors=[enemy],effects=[],hits=[]
 const f=defense({scene,state:s,home,enemy,emit:()=>{},sound:()=>{},blast:()=>{},lose:()=>assert.fail('home lost'),rules:{pace:1},
   actors:()=>actors,effects:()=>effects,hit:(a,n,crit,env,base)=>{assert(base&&env&&!crit);hits.push(a);a.hp-=n}})
 s.coins=5000
 const tick=seconds=>{for(let i=0;i<Math.round(seconds*20);i++){s.elapsed+=.05;f.update(.05,p,0)}}
 const get=id=>f.extra.find(a=>a.type===id&&!a.dead)
 return {s,f,p,home,enemy,tick,actors,effects,hits,get}
}
{
 const {f,s,tick}=world()
 assert.equal(f.earn({type:'fighter'}),15)
 assert.equal(f.earn({},true),7);assert.equal(f.earn({},true),8);assert.equal(s.guardIncome,15)
 assert(f.buy('flak'));for(let i=0;i<5;i++)f.earn({raid:true})
 const before=s.coins;tick(1);assert.equal(s.coins,before+60);assert(s.firstGrant)
 assert(f.buy('samBlue')&&f.buy('samBlue')&&f.buy('flak'))
 assert(!f.buy('samBlue'));assert.equal(s.powerUsed,60)
 assert(f.buy('cruiser'));assert(!f.buy('cruiser'));assert(f.buy('grid'));assert(f.buy('cruiser'));assert(!f.buy('frigate'))
 const paid=s.coins
 assert(f.retire('cruiser'));assert.equal(s.coins,paid+107);assert(f.buy('frigate'));assert.equal(s.powerUsed,97)
 assert(f.retire('grid'));assert.equal(s.powerMax,100);assert(f.retire('samBlue'));assert(f.buy('flak'))
 const a=f.extra.find(a=>a.type==='frigate')
 a.dead=true;f.release(a);f.release(a);assert.equal(s.powerUsed,72);assert(f.buy('frigate'))
}
{
 const {s,f,home,tick,actors,hits,get}=world()
 assert(f.buy('samBlue')&&f.buy('cruiser')&&f.buy('medic')&&f.buy('depot'))
 const flak=get('samBlue'),ship=get('cruiser')
 const bomber={x:flak.x,y:flak.y-610,z:83,type:'bomber',raid:true,hp:100,hostile:true}
 const boat={x:home.x,y:home.y-980,z:1,type:'gunboat',marine:true,raid:true,hp:100,hostile:true}
 actors.push(bomber,boat)
 flak.hp=20;home.hp=200;s.baseAlert=4
 tick(2);assert(Math.abs(home.hp-200.275)<.01)
 tick(6);assert(flak.hp>20);assert(hits.includes(boat)&&hits.includes(bomber))
 assert(ship.hp===ship.maxHp)
}
{
 const {s,f,tick,get,actors,home,hits}=world()
 assert(f.buy('lancer'));tick(8)
 const plane=get('lancer');assert(!plane.takeoff)
 const raid={x:home.x,y:home.y-750,z:110,type:'fighter',hostile:true,raid:true,hp:100}
 actors.push(raid);tick(5);assert(hits.includes(raid))
 plane.dead=true;tick(27);assert(!get('lancer'));tick(2);assert(get('lancer').takeoff);assert.equal(s.powerUsed,18)
}
{
 const {s,f,tick,get,enemy}=world()
 assert(f.buy('research'));assert(f.buy('hammer'));tick(25);assert(!get('hammer'))
 f.discover();tick(.1);assert(get('hammer').takeoff);assert.equal(s.escorts,2)
 tick(70);assert(s.strikeHits>=20);assert(enemy.hp<1550)
 tick(42);assert(!get('hammer'));assert.equal(s.escorts,0)
 tick(35);assert(get('hammer'));assert(f.retire('hammer'));tick(1);assert(!get('hammer'))
}
console.log('V3.4: income, grants, power, berths, retirement, repairs, missiles, replenishment and repeat sorties OK')
