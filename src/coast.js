import {workshop,ink,steel,rim,iron,white,orange,red,ice,gold,sides} from './machining.js'
// Small, non-colliding scenic meshes. Local sea level is z=0.
export function coastModel(id){
 const {box:b,pin:p,disk,bevel,finish}=workshop()
 if(id==='palms'){
  disk(0,0,-2,9,3,[163,146,82]);disk(0,0,1,8,1,[203,197,111])
  for(const [x,y,h,d] of [[-4,0,16,-1],[4,2,11,1],[1,-5,9,1]]){
   for(let i=0;i<h;i++)b(x+d*(i>>2),y,2+i,2,2,1,i%4?[108,72,41]:[182,126,61])
   const u=x+d*((h-1)>>2)
   for(let k=0;k<7;k++){
    const a=k*6.283/7+h
    for(let j=0;j<8;j++){
     const z=h+2+Math.round(j*(6-j)*.215)
     b(u+Math.round(Math.cos(a)*j),y+Math.round(Math.sin(a)*j),z-1,2,2,3,
       j>5?[30,108,63]:k%2?[68,147,60]:[123,183,55])
    }
   }
   b(u,y,h+1,2,2,2,[99,149,43])
  }
 }else if(id==='mesa'){
  const layers=[[117,57,42],[170,80,44],[222,128,66],[188,91,53],[241,163,87]]
  bevel(0,0,-3,14,9,6,layers[1],5)
  for(const [x,y,r,h] of [[-5,0,7,26],[6,3,5,16],[8,-4,3,10]]){
   for(let z=3;z<=h;z++){
    const w=r-Math.min(r-1,Math.floor(z/9))+(z>h-4?1:0)
    bevel(x,y,z,w,Math.max(1,w-1),1,layers[z===h?4:z%8===0?0:z%8<3?2:z%3===1?3:1],3)
   }
  }
 }else if(id==='floe'){
  for(const [x,y,r] of [[-5,1,8],[4,0,6],[8,5,4]]){
   bevel(x,y,-2,r,r-1,3,[89,160,192],4)
   bevel(x,y,1,r-1,r-2,1,[163,221,236],3)
   bevel(x,y,2,r-2,r-2,1,[234,250,248],2)
  }
 }else if(id==='buoy'){
  disk(0,0,-2,5,3,ink);disk(0,0,1,4,2,red);disk(0,0,3,4,1,white)
  for(const t of sides)b(t*2,0,4,1,2,6,orange)
  b(-2,-1,10,5,4,1,steel);b(-1,0,11,3,2,3,gold);p(0,0,14,white)
  b(-1,0,4,3,1,3,iron)
 }else if(id==='breakwater'){
  for(let i=-15;i<=15;i++){
   const h=3+Math.round(1.3*Math.sin(i*2.6))
   b(-3,i,-3,7,1,h+3,i%2?iron:steel)
   b(-1,i,h,3,1,1,i%3?rim:steel)
  }
  b(-1,-1,3,3,3,8,white);b(-1,-1,6,3,3,3,red);p(0,0,11,ice)
 }
 return finish()
}
