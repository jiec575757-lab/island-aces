import {planes} from './campaign.js'
import {JET_PALETTE,decodeJet,JET_PIVOT_K} from './jet-model.js'
import {fittedSlices} from './hardpoints.js'
const palette=new Map(JET_PALETTE.map(([n,r,g,b])=>[n,[r,g,b]]))
export function prototypeRows(base,flight,pivot){
 const id=flight.plane||0
 const rows=base.map(({a,b,c})=>({a:[...a],b:[...b],c:[...c]}))
 const block=(x,y,z,w,l,h,col)=>{
  for(let k=z;k<z+h;k++)for(let j=y;j<y+l;j++)for(let i=x;i<x+w;i++){
    rows[k].a.push(i);rows[k].b.push(pivot-j);rows[k].c.push(col)
  }
 }
 if(id){
  // Replace the original outer wing sections, keeping the cockpit pivot and attachment grid.
  const [span,front,sweep,depth,taper,nose,can]=[
    [],[13,20,1.2,12,.8,1,10],[21,19,.32,17,.18,3,12],[18,22,.64,14,.5,2,9],
    [22,15,1.14,21,1.06,0,8],[27,16,.38,18,.34,4,14],[21,18,.52,15,.43,3,10],[24,20,.4,18,.46,2,13]
  ][id]
  for(const row of rows){
   const cut={a:[],b:[],c:[]}
   for(let k=0;k<row.a.length;k++){
    const i=row.a[k],j=Math.round(pivot-row.b[k])
    if(Math.abs(i)>6.1||row.c[k]>=33&&row.c[k]<=39&&j<22)continue
    cut.a.push(i);cut.b.push(row.b[k]);cut.c.push(id===4&&row.c[k]<=9?Math.max(1,row.c[k]-2):row.c[k])
   }
   Object.assign(row,cut)
  }
  const dark=id===4?2:4
  for(let j=0;j<can;j++){
   const w=Math.min(1+Math.floor(nose/2),1+Math.floor(Math.min(j,can-j)/2))
   block(-w,9+j,8,w*2+1,1,2,2)
   block(1-w,9+j,10,2*w-1,1,1,j===3+id%5?4:j<3?37:35)
  }
  for(const side of [-1,1]){
   for(let x=4;x<=span;x++){
    const y=front+Math.floor((x-4)*sweep),len=Math.max(3,Math.round(depth-taper*(x-4)))
    block(x*side,y,3,1,len,2,2)
    block(x*side,y,5,1,len-1,1,x>span-3?19:x%6===0?3:dark)
    block(x*side,y,6,1,1,1,x>span-3?21:7)
    block(x*side,y+len-4,6,1,2,1,x<9?6:dark+1)
   }
   const pod=side*(span-3)
   block(pod-1,front+Math.round((span-6)*sweep)-2,2,3,10,2,3)
   block(pod,front+Math.round((span-6)*sweep)-3,3,1,3,1,21)
   let x=side*(6+nose)
   block(Math.min(x,side*3),33,4,Math.abs(x)-2,7,2,dark)
   block(x-1,32,5,3,10,2,dark)
   block(x,35,7,1,7,id===4?1:5,5)
   block(x,37,id===4?8:12,1,4,1,20)
   if(id===2||id===5||id===7)block(x-1,15,3,3,18,3,5)
   if(id===5||id===7)block(15*side-1,19,4,3,17,3,6)
   if(id===3)block(15*side-1,17,5,3,17,2,8)
   if(id===1)block(6*side,14,6,1,9,1,20)
  }
  if(id===6){block(0,25,7,1,3,5,3);for(let x=-8;x<=8;x++){const r=Math.round(Math.sqrt(65-x*x)*.6);block(x,26-r,11,1,r*2,1,8);block(x,26,12,1,1,1,35)}}
  if(id===7)for(let s of [-1,1])block(s*12,25,6,3,9,2,19)
 }
 return rows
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
   if(plane&&n>=17&&n<40){const h=n<33?spec.accent:spec.canopy;c=[1,3,5].map(j=>Math.round(parseInt(h.slice(j,j+2),16)*(.38+.1*((n-1)%16))))}
   map.set([x,y,z].join(),[x,y,z-5,c])
 }))
 return [...map.values()]
}
