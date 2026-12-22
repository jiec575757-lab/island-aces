import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {createCombat} from '../src/combat.js'
import {regions} from '../src/campaign.js'
import assert from 'node:assert/strict'
const scene=createScene({...DEFAULT_PARAMS,view:'chase',intro:false,altitude:110,flameStyle:'pixel',followPointer:false})
scene.resize(480,288)
const c=createCombat(scene,()=>{},()=>.22)
for(const r of regions){
 c.start('easy',0,r.id)
 c.focus('core')
 for(let j=0;j<35;j++){scene.step(.05);c.step(.05)}
 const base=c.installations[0]
 const health=base.hp
 base.hp=1000
 c.step(.05);scene.render()
 const names=()=>c.installations.filter(a=>a.type==='boss').map(a=>a.mode)
 const first=names()
 base.hp=600;c.step(.05);scene.render()
 const second=names()
 base.hp=200;c.step(.05);scene.render()
 console.log(r.name,1200-health,'damage',first,second,names(), 'frame',scene.render().length)
 assert(health<1200)
 assert.equal(first[0],r.id===7?'ground':r.key)
 if(r.id===2)assert.equal(first.length,2)
 if(r.id===7){assert.equal(second[0],'sea');assert.equal(names()[0],'sky')}
 c.stop()
}
