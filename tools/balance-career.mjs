// Simulate repeated flybys using only the normal controls, target selection and level-ups.
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {createCombat} from '../src/combat.js'
const scene=createScene({...DEFAULT_PARAMS,view:'chase',intro:false,altitude:110,jetScale:.6,flameStyle:'pixel',followPointer:false})
scene.resize(480,288)
let seed=290
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const c=createCombat(scene,()=>{},random)
for(let round=0;round<8;round++)for(let id=0;id<8;id++)for(const research of [{},{ammo:3,supply:3,power:3,charge:1}]){
 seed=290+round*73
 c.start('easy',id,0,null,research)
 let passing=false
 for(let n=0;n<5000&&!c.state.over;n++){
   const state=c.state
   if(state.selecting){
     const prefs=['damage','rapid','missile','radar','secondary','laser','wingman','regen','vampire']
     c.chooseUpgrade(prefs.find(id=>state.choices.some(u=>u.id===id))||state.choices[0].id)
     continue
   }
   if(!state.cooldown)c.activate()
   const a=c.installations.find(a=>!a.dead&&a.targetId==='ammo')||c.installations[0]
   if(state.target!==a.targetId)c.focus(a.targetId)
   const p=scene.telemetry,r=Math.hypot(a.x-p.x,a.y-p.y)
   const yaw=Math.atan2(a.x-p.x,p.y-a.y)-p.yaw
   if(r<68)passing=true
   if(r>234)passing=false
   scene.setKeys(passing?0:Math.min(1,Math.max(-1,2.4*Math.atan2(Math.sin(yaw),Math.cos(yaw)))),0,false,0)
   scene.step(.05);c.step(.05)
 }
 const s=c.state
 console.log(round,id, research.ammo||0, Math.round(s.elapsed),s.skillUses,Math.round(s.hp),Math.round(s.baseHp),s.won)
 c.stop()
}
