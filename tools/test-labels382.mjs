import assert from 'node:assert/strict'
import {contactLabels,contactName} from '../src/contact-labels.js'
import {goods} from '../src/front.js'
import {points} from '../src/theater.js'
const nodes=[],badge={style:{setProperty(){}},querySelector(){return {style:{}}}}
globalThis.document={
 getElementById(id){return id==='unit-labels'?{appendChild(v){nodes.push(v);return v}}:badge},
 createElement(){return {style:{},hidden:true}}
}
const scene={combatUnits:[],screenPoint:a=>a.off?null:{x:a.x,y:a.y,radius:12},telemetry:{x:540,y:360}}
const s={elapsed:0},paint=contactLabels(scene,{runId:1},{width:1080,height:720,style:{}})
function tick(t){
 s.elapsed=t;paint(s,1)
 return nodes.filter(n=>!n.hidden).map(n=>n.textContent)
}
for(const type of [...goods.map(g=>g.id),'ally','strike','blueSub','dread','blueDrone','hangarPatrol','hangarLancer','hangarHammer','harbor']){
 const u={type,x:125,y:300}
 scene.combatUnits=[u]
 assert(contactName(u),type)
 assert.deepEqual(tick(0),[contactName(u)])
 for(let i=1;i<=29;i++)assert.equal(tick(i/10).length,1)
 assert.deepEqual(tick(3.01),[])
 u.off=true;tick(3.3);u.off=false;assert.deepEqual(tick(3.4),[])
 u.off=true;tick(4);u.off=false;assert.deepEqual(tick(4.6),[contactName(u)])
}
for(const [type,name] of points){
 const u={type,name,decor:true,progress:0,x:225,y:300,owner:0,side:0}
 scene.combatUnits=[u]
 for(let i=0;i<40;i++)assert.deepEqual(tick(i/10),[name])
 assert.deepEqual(tick(4.1),[])
 u.off=true;tick(5.2);u.off=false;assert.deepEqual(tick(5.4),[name])
 u.contested=true;u.progress=.48;u.side=1
 assert.deepEqual(tick(9.6),[name+' 48%'])
}
const red={name:'敌机',hostile:true,x:225,y:200}
scene.combatUnits=[red]
assert.deepEqual(tick(0),['敌机'])
assert.deepEqual(tick(3),[])
red.off=true;tick(4);red.off=false;assert.deepEqual(tick(5),[])
scene.combatUnits=Array.from({length:11},(_,i)=>({type:'patrol',x:190*(i%5+1),y:100+180*Math.floor(i/5)}))
assert.equal(tick(6).length,8)
scene.combatUnits=[{type:'ally',x:350,y:250,dead:true},{type:'patrol',off:true},{type:'blueSub',submerged:true}]
assert.equal(tick(6.1).length,0)
console.log('Friendly names, 8 neutral sites, timers, re-entry, occlusion and cap OK')
