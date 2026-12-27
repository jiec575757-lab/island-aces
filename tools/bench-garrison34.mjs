import assert from 'node:assert/strict'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {createCombat} from '../src/combat.js'
const scene=createScene({...DEFAULT_PARAMS,view:'chase',intro:false,altitude:110,followPointer:false})
scene.resize(480,288)
let seed=3
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const c=createCombat(scene,()=>{},random,{autoFire:false,frontline:true})
const tick=n=>{
 for(let i=0;i<n&&!c.state.over;i++){
   c.step(.05)
   while(c.state.selecting){
     const key=c.state.choices.find(u=>u.id==='amp')?.id||c.state.choices[0].id
     assert(c.chooseUpgrade(key)||c.skipUpgrade())
   }
 }
}

// Run one scenario pair at a time. Each seed uses the same starting aircraft and region.
const legacy=['flak','frigate','patrol','depot','bulwark','control']
const mixed=['flak','samBlue','bulwark','lancer','frigate','control','grid','medic','depot','grid','cruiser','patrol','flak','bulwark','grid','control']
for(const id of [73,1400,7219,4825]){
 for(const path of [legacy,mixed]){
   seed=id;c.start('normal',0,0)
   let index=0
   for(let i=0;i<6600&&!c.state.over;i++){
     tick(1)
     if(i%100!==0)continue
     if(path===legacy){for(const unit of path)c.buy(unit)}
     else if(path[index]&&c.buy(path[index]))index++
   }
   const s=c.state
   console.log({seed:id,plan:path===legacy?'legacy':'mixed',seconds:Math.round(s.elapsed),hp:Math.round(s.home.hp),guard:s.guardIncome,total:s.earnedCoins})
 }
}
