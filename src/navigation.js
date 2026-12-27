import {controlColor} from './capture.js'
import {size,cells} from './front.js'
const ice='#5df4e2',red='#ff7047',gold='#ffd078'
const cache=new WeakMap(),firstSeen=new WeakMap()
export const gridName=a=>String.fromCharCode(65+Math.min(7,Math.floor(a.x*8/size)))+(1+Math.min(7,Math.floor(a.y*8/size)))
export function visibleContact(a,p,s){
 if(a.dead||a.submerged||a.type==='hq'||a.type==='harbor')return false
 if(!a.hostile)return true
 if(Math.hypot(a.x-p.x,a.y-p.y)>s.radarRange&&!s.sensors?.some(q=>Math.hypot(a.x-q.x,a.y-q.y)<=q.radius)&&!(s.held?.relay&&a.raid))return false
 return !a.hostile||!(s.blackout||a.occluded||a.stealth&&a.age%7>=4||a.type==='boss'&&a.masked)
}
// Cache geography, never unit positions. Explored land stays dim after leaving sensor range.
function terrain(scene,s){
 let item=cache.get(s.explored)
 if(!item){
   const image=document.createElement('canvas')
   image.width=image.height=cells*2
   const c=image.getContext('2d')
   c.fillStyle='#0a1b2c';c.fillRect(0,0,image.width,image.height)
   c.fillStyle='#153246'
   for(let y=0;y<256;y++)for(let x=y%7;x<256;x+=7)c.fillRect(x,y,1,1)
   item={image,c,known:new Uint8Array(cells*cells)}
   cache.set(s.explored,item)
 }
 for(let k=0;k<s.explored.length;k++){
   if(!s.explored[k]||item.known[k])continue
   item.known[k]=1
   const x=(k%cells)*2,y=Math.floor(k/cells)*2
   for(let i=x;i<x+2;i++)for(let j=y;j<y+2;j++){
     const wx=i*32,wy=j*32,h=scene.groundAt(wx,wy)
     item.c.fillStyle=scene.isLand(wx,wy)?h>16?'#639562':h>7?'#89b37d':'#b5cc8e':h>0?'#2e88a4':'#1e648c'
     item.c.fillRect(i,j,1,1)
   }
 }
 return item.image
}
export function drawMap(canvas,scene,combat,s,mini=true){
 if(!s.home||!s.explored)return
 const p=scene.telemetry,c=canvas.getContext('2d'),w=canvas.width,k=w/size
 const at=v=>Math.max(3,Math.min(w-3,v*k))
 c.save();c.imageSmoothingEnabled=false
 const world=terrain(scene,s)
 c.drawImage(world,0,0,w,w)
 c.fillStyle='#041b316b';c.fillRect(0,0,w,w)
 const rad=s.radarRange*k
 c.save();c.beginPath();c.arc(at(p.x),at(p.y),rad,0,7);c.clip()
 c.drawImage(world,0,0,w,w);c.fillStyle='#65e7ff24';c.fillRect(0,0,w,w);c.restore()
 c.strokeStyle='#83ebe6c9';c.lineWidth=mini?1.4:2;c.stroke()
 c.fillStyle='#9bc7df3a'
 for(let i=0;i<w;i+=w/8){c.fillRect(i,0,1,w);c.fillRect(0,i,w,1)}
 if(!mini){
   c.font='bold 13px monospace';c.fillStyle='#a3c3d9'
   for(let i=0;i<8;i++){c.fillText(String.fromCharCode(65+i),i*64+28,17);c.fillText(i+1,5,i*64+34)}
 }
 if(s.intel&&!s.found){
   const {x,y,width}=s.intel
   c.fillStyle='#ffb33722';c.fillRect(x*k,y*k,width*k,width*k)
   c.strokeStyle=gold;c.lineWidth=1.6;c.setLineDash([5,4]);c.strokeRect(x*k,y*k,width*k,width*k);c.setLineDash([])
   c.fillStyle=gold;c.font='bold '+(mini?13:21)+'px monospace';c.fillText('?',Math.min(w-13,(x+width/2)*k-4),Math.min(w-6,(y+width/2)*k+5))
 }
 function dot(a,color,r,square=false){
   const x=at(a.x),y=at(a.y)
   c.beginPath();if(square)c.rect(x-r,y-r,2*r,2*r);else c.arc(x,y,r,0,7)
   c.strokeStyle='#031629';c.lineWidth=2;c.stroke();c.fillStyle=color;c.fill()
 }
 const line=(a,b,color)=>{c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();c.moveTo(at(a.x),at(a.y));c.lineTo(at(b.x),at(b.y));c.stroke()}
 // Decoys are ambiguous returns, never real contacts or permanent markers.
 for(const ghost of s.ghosts||[]){
   const d=ghost.r*s.radarRange/48
   const x=p.x+Math.sin(ghost.angle)*d,y=p.y-Math.cos(ghost.angle)*d
   if(x<0||x>size||y<0||y>size)continue
   dot({x,y},'#db82ee',mini?2.5:4)
 }
 if(s.route){c.setLineDash([4,4]);line(p,s.route,gold);c.setLineDash([]);dot(s.route,gold,mini?3:5)}
 if(!mini&&s.route&&s.elapsed>=480){
   c.beginPath();c.arc(s.route.x*k,s.route.y*k,210*k,0,2*Math.PI)
   c.strokeStyle=gold;c.fillStyle='#ffb02e40';c.lineWidth=2;c.fill();c.stroke()
 }
 for(const q of s.sensors||[]){
   c.strokeStyle='#64bcea88';c.beginPath();c.arc(at(q.x),at(q.y),q.radius*k,0,7);c.stroke()
 }
 const labels=[],pending=[]
 function tag(a,label,color,priority=false){
   if(!label)return
   if(mini&&(firstSeen.get(a)??Infinity)<s.elapsed&&!priority)return
   pending.push({a,label,color,priority})
 }
 for(const q of s.posts||[]){
   const color=controlColor(q)
   dot(q,color,mini?3:6,true)
   const busy=q.contested||q.side&&q.side!==q.owner
   if(q.progress>0&&q.progress<1||q.contested){
     c.beginPath();c.arc(at(q.x),at(q.y),mini?6:10,-Math.PI/2,Math.PI*2*q.progress-Math.PI/2)
     c.strokeStyle=q.control<0?red:ice;c.lineWidth=mini?2:3;c.stroke()
   }
   tag(q,q.name+(busy&&!mini?' '+(q.contested?'争夺':Math.round(q.progress*100)+'%'):''),color,!!busy)
 }
 if(s.repairRadius&&s.station){
   c.strokeStyle='#71f3ce';c.setLineDash([3,3]);c.lineWidth=1.3
   c.beginPath();c.arc(at(s.station.x),at(s.station.y),s.repairRadius*k,0,Math.PI*2);c.stroke();c.setLineDash([])
 }
 dot(s.home,s.baseAlert>0?gold:ice,mini?5:7,true)
 const objective=combat.installations[0]
 let count=0
 for(const a of [...combat.defenders,...combat.targets,...combat.installations]){
   if(a.decor||a===s.home||!visibleContact(a,p,s))continue
   count++
   if(a.hostile)tag(a,a.name,red)
   const tint=a.hostile?(a.type==='boss'?gold:red):ice
   if(!mini&&a.raid)line(a,{x:a.x+Math.sin(a.yaw)*88,y:a.y-Math.cos(a.yaw)*88},tint)
   dot(a,tint,a.type==='facility'?(mini?1.25:2):mini?2.6:a.raid?5:3.5,a.ground||a.marine)
 }
 if(s.found&&objective){dot(objective,red,mini?4:6,true);tag(objective,'敌方总部',red)}
 const height=mini?19:16
 c.font='bold '+(mini?17:13)+'px sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#041928'
 const used=new Set()
 for(const {a,label,color,priority} of pending.sort((a,b)=>Number(b.priority)-Number(a.priority)||Number(b.a.hostile)-Number(a.a.hostile)||Number(firstSeen.has(b.a))-Number(firstSeen.has(a.a)))){
   if(mini&&labels.length>=2||used.has(label)&&mini)continue
   const half=c.measureText(label).width/2+3,x=Math.max(half,Math.min(w-half,a.x*k))
   const y=[-11,24,-29,42,-47,60].map(d=>a.y*k+d).find(y=>y>height&&y<w-3&&
     !labels.some(t=>Math.abs(t.x-x)<t.half+half&&Math.abs(t.y-y)<height))
   if(y===undefined)continue
   if(mini&&!firstSeen.has(a))firstSeen.set(a,s.elapsed+3.2)
   used.add(label);labels.push({x,y,half})
   c.fillStyle=color;c.strokeText(label,x,y);c.fillText(label,x,y)
 }
 canvas.dataset.names=[...used].join('、')
 canvas.dataset.contacts=count
 c.translate(at(p.x),at(p.y));c.rotate(p.yaw)
 c.fillStyle='#fff';c.strokeStyle='#092038';c.lineWidth=1.6
 const r=mini?8:11
 c.beginPath();c.moveTo(0,-r);c.lineTo(-r*.72,r*.8);c.lineTo(0,r*.42);c.lineTo(r*.72,r*.8);c.closePath();c.stroke();c.fill()
 c.restore()
}
