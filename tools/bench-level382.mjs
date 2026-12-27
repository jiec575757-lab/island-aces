// Paired, deterministic trials. Real scene physics and game AI, no rendering or stat overrides.
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {createCombat} from '../src/combat.js'
// Optional counterfactual in this process only. The released rules are untouched.
const variant=process.argv[6]
if(variant){
 const {version}=JSON.parse((await import('node:fs')).readFileSync(new URL('../package.json',import.meta.url),'utf8'))
 const {difficulties,offensive}=await import('../src/siege.js?v='+version)
 if(variant==='damage60')difficulties.normal.damage=.6
 else if(variant==='fire420')offensive.fire=420
 else throw Error('unknown variant')
}
const scene=createScene({...DEFAULT_PARAMS,levelTop:true,altitude:110,jetScale:.6,view:'top',intro:false,followPointer:false})
scene.resize(394,244)
let seed,r
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const c=createCombat(scene,(ev,data)=>{
 if(ev==='collision'){r.rams++;r.ramLoss+=data.loss}
 if(ev==='hit')r.hits++
 if(ev==='kill'&&!r.firstKill)r.firstKill=Math.round(c.state.elapsed)
},rng,{frontline:true,autoFire:true})
const build=['flak','samBlue','flak','bulwark','mint','grid','lancer','frigate','depot','control','grid','samBlue','patrol','bulwark','mint','grid','frigate']
const angle=t=>Math.atan2(Math.sin(t),Math.cos(t))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const bearing=(p,a)=>Math.atan2(a.x-p.x,p.y-a.y)
const limit=Number(process.argv[2]||180)
const ids=(process.argv[3]||'73,1400,7219,4825').split(',').map(Number)
const plans=(process.argv[4]||'orbit,build,evade,sortie').split(',')
const modes=(process.argv[5]||'normal,easy,hard').split(',')
for(const mode of modes)for(const id of ids)for(const plan of plans){
 seed=id
 r={mode,id,plan,rams:0,ramLoss:0,hits:0,offers:0,broke:0,chosen:0}
 c.start(mode,0,0)
 let idx=0
 if(variant)r.variant=variant
 const home=c.state.home
 const flight=plan!=='orbit'&&plan!=='build'
 const objective=c.state.posts.find(a=>a.type==='oil')
 for(let frame=0;frame<limit*20;frame++){
   const s=c.state,p=scene.telemetry
   if(s.over)break
   if(frame%10===0&&plan!=='orbit'&&idx<build.length&&c.buy(build[idx]))idx++
   const going=plan==='sortie'&&s.elapsed>=30&&!s.held.oil
   const anchor=going?objective:home
   const dir=bearing(p,anchor),d=dist(p,anchor)
   let yaw=dir-(Math.PI/2-Math.atan((d-(going?118:220))/125))
   if(flight){
     let close=185,near=null
     for(const a of c.targets)if(a.hostile&&!a.takeoff&&!a.ground&&!a.marine&&!a.dead&&dist(a,p)<close){
       const dx=a.x-p.x,dy=a.y-p.y
       const vx=Math.sin(a.yaw)*a.speed-Math.sin(p.yaw)*p.speed,vy=-Math.cos(a.yaw)*a.speed+Math.cos(p.yaw)*p.speed
       const t=Math.min(.85,Math.max(0,-(dx*vx+dy*vy)/(vx*vx+vy*vy||1)))
       if(Math.hypot(dx+t*vx,dy+t*vy)<70){near=a;close=dist(a,p)}
     }
     if(near){
       const side=angle(bearing(p,near)-p.yaw)>0?-1:1
       yaw=p.yaw+side*1.48
       if(close<115&&Math.abs(angle(bearing(p,near)-p.yaw))>1.1&&!p.dashCD)scene.dash()
     }
     if(frame%10===0&&s.rack&&c.targets.some(a=>a.hostile&&!a.dead&&!a.takeoff&&!a.masked&&dist(a,p)<550&&Math.abs(angle(bearing(p,a)-p.yaw))<.64)){
       if(c.beginAim())c.releaseAim()
     }
     if(s.level>=3&&s.raidCount&&s.cooldown<=0)c.activate()
   }
   scene.setKeys(Math.max(-1,Math.min(1,angle(yaw-p.yaw)*2.1)),0,going&&d>520)
   scene.step(.05);c.step(.05)
   while(c.state.selecting){
     const offer=c.state
     r.offers++
     const affordable=offer.choices.filter(a=>a.price<=offer.coins).sort((a,b)=>a.price-b.price)
     if(!affordable.length)r.broke++
     if(flight&&affordable[0]&&offer.coins>=affordable[0].price+40&&c.chooseUpgrade(affordable[0].id))r.chosen++
     else c.skipUpgrade()
   }
   if(c.state.held.oil)r.oil=true
 }
 const s=c.state
 console.log(JSON.stringify({...r,seconds:+s.elapsed.toFixed(1),cause:s.won?'win':s.baseLost?'base':s.crash?'ram':s.over?'fire':'limit',
   kills:s.kills,income:s.earnedCoins,guard:s.guardIncome,builds:idx,hp:Math.ceil(s.hp),base:Math.ceil(s.home.hp),level:s.level,coins:s.coins}))
 c.stop()
}