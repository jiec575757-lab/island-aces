import {controlColor,controlLabel} from './capture.js'
import {goods} from './front.js'
import {modelNames} from './strategic-models.js'

const friendlyNames={
 ...Object.fromEntries(goods.map(a=>[a.id,a.name])), ...modelNames,
 harbor:'我方前线基地',patrol:'巡逻战机',strike:'反攻攻击机',lancer:'游隼拦截机',
 hammer:'重锤轰炸机',medic:'白鹭抢修机',ally:'守望僚机',drone:'蜂群无人机'
}
export function contactName(a){
 if(a.hostile||a.progress!==undefined)return a.name
 return a.name||friendlyNames[a.type]||friendlyNames[a.model]
}
export function contactLabels(scene,combat,world){
 const host=document.getElementById('unit-labels'),badge=document.getElementById('capture-status')
 const text=badge.querySelector('strong'),fill=badge.querySelector('i')
 const nodes=Array.from({length:8},()=>host.appendChild(document.createElement('span')))
 const sightings=new WeakMap()
 const swarm={}
 let runId
 return (s,scale)=>{
   const q=s.capturing
   badge.hidden=!q
   if(q){
     const pct=Math.round(q.progress*100)
     const value=q.name+'　'+controlLabel(q)+'　'+pct+'%'
     if(value!==text.textContent)text.textContent=value
     badge.style.setProperty('--owner',controlColor(q))
     fill.style.width=pct+'%'
   }
   const bounds=[],w=world.width*scale,h=world.height*scale
   // Keep first-contact labels clear of the capture meter, including landscape touch play.
   const small=h<=500,player=scene.telemetry
   const busy=(x,y)=>q&&Math.abs(x-w/2)<(small?146:185)&&Math.abs(y-h*(small?.26:.24)-(small?17:23))<(small?28:36)
   if(runId!==combat.runId){sightings.delete(swarm);runId=combat.runId}
   const pilot=scene.screenPoint(player)
   let i=0,swarmShown=false
   const show=a=>{
     if(a.dead||a.submerged||a.masked||a.occluded||a.hostile&&a.takeoff)return
     const post=a.progress!==undefined,drone=a.decor&&a.model==='drone'
     if(a.decor&&!post&&!drone||drone&&swarmShown)return
     const title=contactName(a)
     if(!title)return
     const at=scene.screenPoint(a)
     if(!at)return
     // Re-arm after a genuine exit. A one-frame edge flicker must not keep a name on screen.
     const key=drone?swarm:a
     const persistent=post&&(a===q||a.contested||a.side&&a.side!==a.owner)
     let seen=sightings.get(key)
     if(!seen||(!a.hostile&&s.elapsed-seen.last>=1&&s.elapsed>=seen.until)){
       seen={last:s.elapsed,until:0}
       sightings.set(key,seen)
     }
     seen.last=s.elapsed
     if(i===nodes.length||!persistent&&seen.until&&s.elapsed>=seen.until)return
     const x=Math.max(58,Math.min(w-58,at.x*scale)),height=at.y*scale
     let y=height-Math.min(84,Math.max(28,at.radius*scale+11))
     if(y<54)y=height+32
     const blocked=y=>y<46||y>h-52||busy(x,y)||pilot&&Math.abs(x-pilot.x*scale)<76&&Math.abs(y-pilot.y*scale)<42||bounds.some(p=>Math.abs(x-p.x)<110&&Math.abs(y-p.y)<22)
     if(blocked(y)){
       y=[y-22,height+36,y-44,height+58,y-66].find(t=>!blocked(t))
       if(y===undefined)return
     }
     bounds.push({x,y})
     if(drone)swarmShown=true
     if(!seen.until)seen.until=s.elapsed+(post?4:a.hostile?2.7:3)
     const el=nodes[i++],name=title+(persistent&&a!==q?' '+Math.round(a.progress*100)+'%':'')
     if(el.textContent!==name)el.textContent=name
     el.style.color=post?controlColor(a):a.hostile?'#ffd0ac':'#87ffeb'
     el.style.transform='translate('+Math.round(x+parseFloat(world.style.left||0))+'px,'+Math.round(y+parseFloat(world.style.top||0))+'px) translate(-50%,-50%)'
     el.hidden=false
   }
   // Use the actual render list, including hangars, ships, wingmen and neutral sites.
   if(q)show(q)
   const units=scene.combatUnits
   for(const a of units)if(a!==q&&!a.hostile)show(a)
   for(const a of units)if(a.hostile)show(a)
   for(;i<nodes.length;i++)nodes[i].hidden=true
 }
}