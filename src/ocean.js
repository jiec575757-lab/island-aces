// Half-length and half-beam in world metres, including protruding voxels.
const hulls={
 gunboat:[31,11],warship:[51,16],carrier:[65,24],sub:[34,13],
 blueSub:[40,15],frigate:[48,13],cruiser:[47,13],dread:[56,15],
 boss0:[85,50],boss2:[82,49],boss4:[82,53],stormSea:[81,57]
}
export const hull=a=>hulls[a.model||a.type]||a.water||[56,18]
// Scan all cells touched by the oriented hull. Expand by the cell half diagonal.
// A 2 m terrain sample represents a square, not a point on the coastline.
export function afloat(scene,x,y,yaw,water,bounded=true){
 if(!Number.isFinite(x+y+yaw))return false
 const step=scene.terrainStep||2
 const margin=.71*step+6,L=water[0]+margin,B=water[1]+margin
 const sn=Math.sin(yaw),cs=Math.cos(yaw)
 const dx=Math.abs(sn)*L+Math.abs(cs)*B,dy=Math.abs(cs)*L+Math.abs(sn)*B
 if(bounded&&(x<dx||y<dy||x+dx>8192||y+dy>8192))return false
 if(!scene.isLand)return true
 if(scene.moorings)for(const site of scene.moorings){
   const a=x-site.x,b=y-site.y
   if(Math.abs(a*sn-b*cs)<L+site.r&&Math.abs(a*cs+b*sn)<B+site.r)return false
 }
 if(scene.isLand(x,y)||scene.isLand(x+sn*L,y-cs*L)||scene.isLand(x-sn*L,y+cs*L))return false
 const sa=Math.abs(sn)>1e-8,ca=Math.abs(cs)>1e-8
 const spanX=sa?L/Math.abs(sn):Infinity,spanY=ca?B/Math.abs(cs):Infinity
 for(let v=Math.floor((y-dy)/step)*step+step/2;v<=y+dy;v+=step){
   const r=v-y
   if((!sa&&Math.abs(cs*r)>L)||(!ca&&Math.abs(sn*r)>B))continue
   const u=sa?cs*r/sn:0,t=ca?-sn*r/cs:0
   const left=x+Math.max(u-spanX,t-spanY),right=x+Math.min(u+spanX,t+spanY)
   for(let h=Math.ceil((left-step/2)/step)*step+step/2;h<=right;h+=step)
     if(scene.blocksHull?scene.blocksHull(h,v):scene.isLand(h,v))return false
 }
 return true
}
// Check rotations as well as translation. Back off when the bow is pinned.
export function navigate(scene,a,turn,distance,dt,bounded=true){
 const [l,w]=a.water=hull(a)
 const valid=(x,y,yaw)=>afloat(scene,x,y,yaw,a.water,bounded)
 function attempt(angle,d){
   const yaw=a.yaw+angle,x=a.x+Math.sin(yaw)*d,y=a.y-Math.cos(yaw)*d
   const n=Math.max(1,Math.ceil((Math.abs(d)+Math.hypot(l,w)*Math.abs(angle))/2.8))
   for(let k=n;k>0;k--)if(!valid(a.x+(x-a.x)*k/n,a.y+(y-a.y)*k/n,a.yaw+angle*k/n))return false
   Object.assign(a,{x,y,yaw})
   return true
 }
 const sign=a.avoidSide||1
 if(a.avoid>0){
   a.avoid-=dt
   if(attempt(sign*dt*1.25,distance*.36)||attempt(sign*dt*1.25,0)||attempt(0,-distance*.65))return
   a.avoidSide=-sign;a.avoid=0
 }
 if(attempt(turn,distance))return
 a.avoidSide=turn>0?-1:1;a.avoid=1.15
 if(!attempt(a.avoidSide*dt,0)&&!attempt(-a.avoidSide*dt,0))attempt(0,-distance*.65)
}
