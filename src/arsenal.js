import {airframe} from './player-fleet.js?v=3.8.2'
import {planes} from './campaign.js'
import {JET_PALETTE,decodeJet,JET_PIVOT_K} from './jet-model.js?v=3.8.2'
import {fittedSlices} from './hardpoints.js'
const palette=new Map(JET_PALETTE.map(([n,r,g,b])=>[n,[r,g,b]]))
export function prototypeRows(base,flight,pivot){
 return flight.plane?airframe(flight.plane,pivot):base
}
export function mountSpecial(rows,flight,pivot){
 const add=(x,y,z,w,l,h,c)=>{for(let k=z;k<z+h;k++)for(let j=y;j<y+l;j++)for(let i=x;i<x+w;i++){rows[k].a.push(i);rows[k].b.push(pivot-j);rows[k].c.push(c)}}
 for(const e of flight.evolved||[])for(const s of [-1,1]){
  switch(e){
   case 'vulcan':{
     const phase=(flight.rotor||0)*Math.PI/6
     for(let i=0;i<3;i++){
       const theta=i*2*Math.PI/3+phase
       add(s*4+Math.round(Math.cos(theta)*2),1,7+Math.round(Math.sin(theta)*2),1,13,1,i===0?21:8)
     }
     add(s*4-2,9,5,5,3,5,3);break
   }
   case 'hive':for(let i=0;i<3;i++){let x=s*(14+i*3);add(x-1,17+i*2,6,3,14,3,4);add(x,15+i*2,7,1,5,2,20);add(x-1,26+i*2,9,3,2,1,8)}break
   case 'ciws':add(s*12-3,21,7,7,7,3,7);for(let i=-2;i<=2;i+=2)add(s*12+i,12,10,1,14,2,3);break
   case 'nest':add(s*12-4,27,6,9,12,2,2);for(let i=0;i<4;i++)add(s*12-3,28+i*3,8,7,1,1,37);break
   case 'phase':for(let i=0;i<5;i++)add(s*(10+i),33+i,8,2,5,2,34+i);break
   case 'orbital':add(s*7-2,9,7,5,21,3,3);add(s*7,6,10,1,19,1,53);add(s*7-1,11,10,3,2,1,21);break
   case 'ghost':add(s*4-1,32,7,3,14,3,2);add(s*4,36,10,1,11,1,37);break
   case 'emp':for(let i=0;i<4;i++)add(s*(3+i*2),21+i,9,2,4,3,34+i);break
   case 'mend':add(s*4-2,27,9,5,7,2,8);add(s*4,28,11,1,5,1,20);add(s*4-1,30,11,3,1,1,20)
  }
 }
 return rows
}
export function planeVoxels(plane,evo){
 const base=decodeJet().map(slice=>{
  const row={a:[],b:[],c:[]}
  slice.forEach((n,i)=>{if(n){row.a.push(i%34-16.5);row.b.push(JET_PIVOT_K-Math.floor(i/34));row.c.push(n)}})
  return row
 })
 const spec=planes[plane],flight={plane,parts:{},loadout:evo?{...spec.ranks,[evo.a]:1,[evo.b]:1}:spec.ranks,evolved:evo?[evo.key]:[]}
 const rows=mountSpecial(fittedSlices(prototypeRows(base,flight,JET_PIVOT_K),flight,JET_PIVOT_K),flight,JET_PIVOT_K)
 const map=new Map()
 rows.forEach((row,z)=>row.c.forEach((n,i)=>{
   const x=Math.round(row.a[i]),y=Math.round(JET_PIVOT_K-row.b[i])-25
   let c=palette.get(n)||[222,230,245]
   if(plane&&n>=17&&n<40){const h=n<33?spec.accent:spec.canopy;c=[1,3,5].map(j=>Math.min(255,Math.round(parseInt(h.slice(j,j+2),16)*[.32,.51,.75,1,1.24,1.46][(n-1)%16])))}
   map.set([x,y,z].join(),[x,y,z-5,c])
 }))
 return [...map.values()]
}
