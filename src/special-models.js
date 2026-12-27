import {workshop,ink,iron,steel,slate,rim,silver,white,red,orange,gold,blue,ice,violet,sides} from './machining.js'
export function specialModel(id){
 const {box:b,pin:p,bevel,disk,vent,jet,finish}=workshop()
 const trim=[orange,ice,gold,red,violet,orange,ice,gold][id]
 // Common titanium saddle. The weapon assemblies are deployed above the wing roots.
 bevel(0,3,1,6,4,3,iron)
 b(-5,0,4,11,7,1,steel)
 vent(-2,1,5,5,5)
 for(const s of sides){
  b(s*5-1,-1,4,3,9,2,slate)
  b(s*5,0,6,1,5,1,trim)
  if(id===0){
   b(5*s-2,-5,3,5,9,4,iron)
   for(const k of [-1,1]){
    b(s*5+k,-15,4,1,13,2,silver);b(s*5+k,-16,4,1,3,2,ink)
    p(s*5+k,-17,5,gold)
   }
   for(let y=-11;y<=-2;y+=3)b(5*s-2,y,4,5,1,3,y===-5?orange:steel)
   b(5*s-2,1,7,5,5,1,slate);b(5*s-2,3,8,5,1,1,orange)
  }else if(id===1){
   bevel(s*6,5,2,3,9,5,steel);b(s*6-1,-2,7,3,11,1,iron)
   b(s*6,0,8,1,9,1,ice);jet(s*6,14,4,3,ice)
   for(let j=0;j<6;j++)b(s*(8+j),j+5,4,1,8,2,j>3?ice:slate)
  }else if(id===2){
   for(let j=0;j<13;j++){
    const y=-6+Math.floor(j*.49)
    b(j*s,y,2,1,6,5,iron);b(j*s,y,7,1,5,1,j%4?rim:gold)
    b(j*s,y-1,3,1,1,4,j%4?steel:ink);p(j*s,y-2,5,gold)
   }
  }else if(id===3){
   bevel(7*s,0,3,4,7,5,iron);b(s*7-3,-6,8,7,13,1,white)
   for(let x=-2;x<=2;x+=2)for(let z=4;z<8;z+=2){
    b(7*s+x,-8,z,1,3,1,red);p(7*s+x,-9,z,gold)
   }
   b(s*7-3,-5,9,7,2,1,red);vent(s*7-2,1,9,5,5)
  }else if(id===4){
   for(let j=0;j<12;j++){
    const y=-7+j
    b(s*j,y,3,1,10,3,ink);b(s*j,y,6,1,8,1,j%4?iron:violet)
    b(s*j,y,7,1,2,1,j<4?ice:violet)
   }
  }else if(id===5){
   b(s*6-4,-4,2,9,12,3,steel)
   for(const x of [4,9]){
    bevel(x*s,1,4,2,9,3,iron);b(x*s-1,-6,7,3,13,1,slate)
    b(x*s-1,-7,6,3,3,2,orange);p(x*s,-8,6,gold)
    b(x*s,6,7,1,5,2,silver);b(x*s-2,9,6,5,1,1,rim)
   }
  }else if(id===6){
   b(s*6,1,6,1,3,5,steel);b(s*6,1,11,1,3,1,ice)
  }else if(id===7){
   bevel(8*s,1,2,5,8,4,steel)
   for(let j=-4;j<9;j+=5){
    b(s*8-4,j,6,9,4,1,ink);b(s*8-3,j+2,7,7,1,1,rim)
    b(s*8,j,7,1,4,1,white);p(8*s,j,8,gold)
   }
   b(12*s,-4,6,1,12,1,gold)
  }
 }
 if(id===6){
  disk(0,3,5,2,3,iron);disk(0,3,8,7,1,steel);disk(0,3,9,6,1,blue)
  disk(0,3,10,5,1,ink);b(-5,3,11,11,1,1,ice);disk(0,3,11,2,1,white)
 }
 return finish()
}
