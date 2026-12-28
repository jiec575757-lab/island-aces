const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const captureRadius=260
const able=a=>!a.dead&&!a.takeoff&&!a.submerged&&!a.ground&&!a.decor&&!(a.stun>0)&&!['boss','cargo','medic','rescue','support'].includes(a.type)
export const controlColor=q=>q.contested?'#ffbc5d':q.control<0?'#ff805d':q.control>0?'#74ffe4':'#ffda82'
export function controlLabel(q){
 if(q.contested)return '争夺中 · 暂停'
 if(q.side&&q.side*q.control<0)return q.side===1?'清除敌控 · 剩余':'我方控制 · 剩余'
 if(q.side&&q.side*q.control<1)return q.side===1?'我方占领中':'敌方占领中'
 return q.owner>0?'我方控制':q.owner<0?'敌方控制':q.control>0?'我方进度':q.control<0?'敌方进度':'中立'
}
export function territory(s,actors,extra,emit,change){
 s.enemyHeld={}
 s.dispatchAt=60
 // Dispatch existing regional fighters. Never conjure capture progress remotely.
 function dispatch(enemies){
   const assigned=new Set()
   for(const a of enemies)if(a.mission){
     if(a.mission.owner===-1||a.missionUntil<=s.elapsed||a.retreat||a.raid)a.mission=null
     else assigned.add(a.mission)
   }
   if(s.elapsed<s.dispatchAt||assigned.size>=2)return
   s.dispatchAt=s.elapsed+30
   let best=Infinity,unit,objective
   for(const a of enemies){
     if(!a.regional||a.raid||a.retreat||a.mission||a.type!=='fighter')continue
     for(const q of s.posts){
       if(q.owner===-1||assigned.has(q))continue
       const score=distance(a,q)+(q.owner===1?-1400:0)+(q.side===1?-500:0)
       if(score<best){best=score;unit=a;objective=q}
     }
   }
   if(!unit)return
   unit.mission=objective;unit.missionUntil=s.elapsed+75
   if(s.held.relay)emit('support',{text:'截获敌机航向 · '+objective.name})
 }
 return function update(dt,p){
   const foes=actors().filter(a=>a.hostile&&able(a))
   const allies=extra.filter(able)
   dispatch(foes)
   s.capturing=null
   for(const q of s.posts){
     const near=a=>distance(a,q)<=captureRadius
     const pilot=near(p),blue=pilot||allies.some(near),red=foes.some(near)
     q.contested=blue&&red
     q.side=blue===red?0:blue?1:-1
     if(pilot)s.capturing=q
     if(q.side&&q.control!==q.side){
       // Clear the current owner's influence before a neutral point can transfer.
       const amount=dt/(pilot?3:5)
       q.control=Math.max(-1,Math.min(1,q.control+q.side*amount))
       if(Math.abs(q.control)<1e-7)q.control=0
       if(Math.abs(q.control)>1-1e-7)q.control=Math.sign(q.control)
       const owner=Math.abs(q.control)===1?q.control:q.owner*q.control>0?q.owner:0
       if(owner!==q.owner){
         delete s.held[q.type];delete s.enemyHeld[q.type]
         q.owner=owner;q.held=owner===1;q.neutral=!owner
         if(owner)(q.held?s.held:s.enemyHeld)[q.type]=q
         change(q,pilot)
       }
     }
     q.progress=Math.abs(q.control)
     if(q.owner===1&&red&&!q.warned){emit('support',{text:q.name+' 遭到争夺 · M 派兵'});q.warned=true}
     if(!red)q.warned=false
   }
 }
}
