import {structures,sizes} from './fortress.js?v=4.0.0'
import {UNIT_MODELS,UNIT_STYLES} from './unit-models.js?v=4.0.0'
import {planeVoxels} from './arsenal.js?v=4.0.0'
import {JET_PIVOT_Y} from './jet-model.js?v=4.0.0'

// Renderer and collision bodies must use the same local axes and model scales.
export function modelScale(j,scale=1){
 const id=j.model||j.kind||j.type,style=UNIT_STYLES[id]
 return j.unitScale??(style?.airframe?scale*(j.scale||1):sizes[id]||style?.scale||1)
}
export function axes(j) {
    const cs = Math.cos(j.yaw||0)
    const sn = Math.sin(j.yaw||0)
    const roll = j.roll||0
    const cr = Math.cos(roll)
    const sr = Math.sin(roll)
    // right wing dips for a positive roll
    const rx = cs * cr
    const ry = sn * cr
    const rz = -sr
    const u2x = cs * sr
    const u2y = sn * sr
    const u2z = cr
    const cp = Math.cos(j.pitch||0)
    const sp = Math.sin(j.pitch||0)
    const fx = sn * cp + u2x * sp
    const fy = -cs * cp + u2y * sp
    const fz = u2z * sp
    const ux = u2x * cp - sn * sp
    const uy = u2y * cp + cs * sp
    const uz = u2z * cp
    return { rx, ry, rz, fx, fy, fz, ux, uy, uz, cr }
  }

// Merge occupied voxels into small local boxes. Empty sea around a bow,
// the gaps beside a tower and the air above a runway remain passable.
const cache=new Map(),players=new WeakMap()
function tree(boxes){
 if(boxes.length===1)return boxes[0]
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(const b of boxes)for(let k=0;k<3;k++){
   lo[k]=Math.min(lo[k],b.lo[k]);hi[k]=Math.max(hi[k],b.hi[k])
 }
 let axis=0
 for(let k=1;k<3;k++)if(hi[k]-lo[k]>hi[axis]-lo[axis])axis=k
 boxes.sort((a,b)=>a.lo[axis]-b.lo[axis])
 const mid=boxes.length>>1
 return {lo,hi,left:tree(boxes.slice(0,mid)),right:tree(boxes.slice(mid))}
}
function build(voxels){
 const buckets=new Map()
 let radius=0
 for(const [x,y,z] of voxels){
   const id=(Math.floor(x/4)*256+Math.floor(y/4))*256+Math.floor(z/4)
   let box=buckets.get(id)
   if(!box){box={lo:[x-.5,y-.5,z-.5],hi:[x+.5,y+.5,z+.5]};buckets.set(id,box)}
   else{
     const v=[x,y,z]
     for(let i=0;i<3;i++){box.lo[i]=Math.min(box.lo[i],v[i]-.5);box.hi[i]=Math.max(box.hi[i],v[i]+.5)}
   }
   radius=Math.max(radius,x*x+y*y+z*z)
 }
 const boxes=[...buckets.values()]
 for(const b of boxes){
   b.center=b.lo.map((x,i)=>(x+b.hi[i])/2)
   b.half=b.center.map((x,i)=>x-b.lo[i])
 }
 return {boxes,tree:tree(boxes.slice()),radius:Math.sqrt(radius)+2}
}
function player(rows,plane){
 if(!rows){
   const key='player'+plane
   if(!cache.has(key))cache.set(key,build(planeVoxels(plane)))
   return cache.get(key)
 }
 if(!players.has(rows)){
   const voxels=[]
   rows.forEach((row,z)=>{for(let i=0;i<row.a.length;i++)voxels.push([row.a[i],-row.b[i],z-JET_PIVOT_Y])})
   players.set(rows,build(voxels))
 }
 return players.get(rows)
}
export function solidModel(id){
 if(!cache.has(id))cache.set(id,build(structures[id]||UNIT_MODELS[id]))
 return cache.get(id)
}
function basis(j){
 const b=axes(j)
 return [[b.rx,b.ry,b.rz],[-b.fx,-b.fy,-b.fz],[b.ux,b.uy,b.uz]]
}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
// Transform friendly coordinates into the hostile model's frame at each end
// of the simulation step. This also accounts for moving ships and rolling jets.
function transform(f,e,s){
 const own=basis(f),enemy=basis(e),d=[f.x-e.x,f.y-e.y,f.z-e.z]
 return enemy.map(axis=>[dot(axis,d)/s,...own.map(v=>dot(axis,v)/s)])
}
function trace(node,start,delta,half,best){
 let lo=0,hi=best
 for(let k=0;k<3;k++){
   const d=delta[k],a=node.lo[k]-half[k]-start[k],b=node.hi[k]+half[k]-start[k]
   if(Math.abs(d)<1e-8){if(a>0||b<0)return best;continue}
   lo=Math.max(lo,(d>0?a:b)/d);hi=Math.min(hi,(d>0?b:a)/d)
   if(lo>hi)return best
 }
 if(!node.left)return lo
 const left=trace(node.left,start,delta,half,best)
 return left===0?0:trace(node.right,start,delta,half,left)
}
function position(m,c){return m[0]+m[1]*c[0]+m[2]*c[1]+m[3]*c[2]}
function extent(m,h){return Math.abs(m[1])*h[0]+Math.abs(m[2])*h[1]+Math.abs(m[3])*h[2]}
export function sweepHull(f,from,e,prev,scene,plane){
 const scale=scene.modelScale||1,fs=f.type?modelScale(f,scale):scale,es=modelScale(e,scale)
 const dx=f.x-e.x,dy=f.y-e.y,dz=f.z-e.z
 const distance2=dx*dx+dy*dy+dz*dz
 const travel=Math.abs(dx-from.x+prev.x)+Math.abs(dy-from.y+prev.y)+Math.abs(dz-from.z+prev.z)
 if(distance2>(travel+100*(fs+es))**2)return Infinity
 const enemy=solidModel(e.model||e.type)
 if(distance2>(travel+enemy.radius*es+60*fs)**2)return Infinity
 const friend=f.type?solidModel(f.model||f.type):player(scene.hullRows,plane)
 if(distance2>(travel+friend.radius*fs+enemy.radius*es)**2)return Infinity
 const a=transform(from,prev,es),b=transform(f,e,es)
 const start=[],delta=[],half=[]
 let first=1.000001
 for(const box of friend.boxes){
   const c=box.center,h=box.half
   for(let k=0;k<3;k++){
     start[k]=a[k][0]+(position(a[k],c)-a[k][0])*fs
     delta[k]=b[k][0]+(position(b[k],c)-b[k][0])*fs-start[k]
     half[k]=fs*Math.max(extent(a[k],h),extent(b[k],h))
   }
   first=trace(enemy.tree,start,delta,half,first)
   if(!first)return 0
 }
 return first<=1?first:Infinity
}
