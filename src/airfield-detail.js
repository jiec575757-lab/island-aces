import {workshop,ink,iron,steel,slate,rim,silver,white,red,orange,gold,ice,blue,sides} from './machining.js'
export function fitBuilding(id,source){
 const m=workshop(source),{box:b,pin:p,bevel:cut,disk,vent,hatch,gun,aerial}=m
 if(id==='core'){
  for(const s of sides){
   b(s*7,-10,13,2,19,2,steel)
   b(s*6,-7,14,1,2,11,iron)
   for(const y of [-4,2])b(s*6,y,19,1,2,5,blue)
   b(s*7,-6,24,1,14,1,gold)
   b(s*7,-7,27,1,14,1,rim)
  }
  b(-5,9,29,11,1,1,ice);b(-4,-14,15,9,1,4,iron)
  b(-2,-15,16,5,1,2,gold);aerial(5,-6,34,8)
 }else if(id==='pad'){
  for(const s of sides){
   for(const x of [9,29,40])b(s*x,-48,4,1,99,1,x===40?rim:steel)
   for(let j=-48;j<49;j+=12){
    b(s*40-1,j,4,3,3,2,iron);p(s*40,j+1,6,gold)
    b(s*29,j,4,1,5,1,white)
   }
   for(let y=-39;y<48;y+=12)b(33*s-3,y,4,7,1,1,rim)
   for(const y of [-49,49]){
    b(s*19-18,y,4,37,2,1,iron)
    for(let x=2;x<37;x+=5)b(s*x,y,5,2,1,1,gold)
   }
  }
  for(let y of [-28,26])b(-8,y,4,17,1,1,white)
 }else if(id==='strip'){
  for(let y of [-31,14,22])b(-5,y,1,11,1,1,rim)
  for(const s of sides){
   for(let i=1;i<=4;i++)p(s*i,-36+i,1,gold)
   for(let j=-41;j<=26;j+=6)b(7*s,j,1,1,1,1,ice)
   for(let j=32;j<=41;j+=3)b(s*8,j,1,1,1,8,rim)
   b(s*6,30,8,2,11,1,orange);b(s*7,28,0,1,1,8,gold)
  }
  vent(-4,33,9,9,7);b(-4,28,6,9,1,1,ice)
 }else{
  for(const s of sides){
   b(s*7,-5,3,1,11,1,steel)
   for(const y of [-7,7]){
    b(s*6-1,y,3,3,1,1,iron);p(s*6,y,4,gold)
   }
  }
  if(id==='sensor'){
   disk(0,0,11,4,2,steel)
   for(let x=-8;x<=8;x++){
    const y=Math.floor(x*x/23)
    b(x,-y,16,1,2,6,iron);b(x,-y-1,17,1,1,4,x%3?blue:ice)
    b(x,2+y,17,1,1,4,x%4?slate:rim);b(x,1,17,1,1+y,2,iron)
    p(x,-y,22,rim)
   }
   aerial(0,-5,4,9);b(-1,-7,19,3,7,1,rim);p(0,-7,20,orange)
  }else if(id==='ammo'){
   for(const x of [-5,0,5])for(const y of [-5,0,5]){
    for(const s of sides)b(x+s,y-2,4,1,4,6,iron)
    b(x-2,y+1,5,4,1,1,gold);b(x-2,y-2,8,4,1,1,orange)
   }
   b(-8,4,4,2,4,4,steel);b(-8,4,8,2,4,1,orange)
  }else if(id==='power'||id==='fuel'){
   const power=id==='power',z=power?17:11
   for(const x of [-4,4]){
    disk(x,0,z,3,1,rim);disk(x,0,z+1,2,1,power?iron:silver)
    disk(x,0,z+2,1,1,power?ice:orange)
    for(let i=5;i<z;i+=2)b(x-1,4,i,3,1,1,steel)
    b(x-1,-6,4,2,2,z-6,power?blue:red)
    if(power)for(let i=11;i<=15;i+=2)b(x-2,-4,i,5,1,1,ice)
   }
   b(-4,-6,z-2,9,1,1,rim);b(-5,-7,4,11,2,2,iron)
   if(power)aerial(0,5,4,11)
  }else if(id==='repair'){
   for(let j=0;j<4;j++)b(-7,-8,3+j*2,15,1,1,iron)
   b(-5,-8,10,11,1,1,ice)
   for(const s of sides){
    b(s*7,-8,3,1,1,7,gold)
    b(8*s,-7,3,1,15,10,slate);b(8*s,-7,13,1,15,1,orange)
    for(let y=-6;y<8;y+=4)b(s*9,y,3,1,1,8,rim)
    b(s*7,7,3,1,1,7,gold)
   }
   for(const x of [-5,0,5])b(x,7,4,1,1,5,steel)
   b(-6,8,9,13,1,1,ice)
  }else if(id==='aa'){
   for(const s of sides)b(s*3,-2,10,1,5,1,steel)
   gun(0,0,4,gold,3);aerial(5,4,4,7,orange)
   for(const s of sides)vent(s*6-1,-3,4,3,6)
  }else if(id==='silo'){
   for(const x of [-3,3])for(const y of [-3,3]){
    b(x-1,y-1,7,3,3,4,rim);b(x,y,11,1,1,2,orange)
    for(const s of sides)b(x+s*2,y-2,6,1,5,2,steel)
   }
   for(const s of sides){
    b(s*6,-5,4,1,11,2,iron)
    for(let j=-4;j<6;j+=4)p(s*6,j,6,gold)
    for(const t of sides)b(s*3-1,t*3-1,9,3,3,1,red)
   }
   b(-1,-7,3,3,1,3,gold)
  }
 }
 return m.finish()
}