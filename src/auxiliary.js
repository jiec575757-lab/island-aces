import {workshop,ink,iron,steel,slate,rim,silver,white,red,orange,gold,ice,blue,sides} from './machining.js'
const teal=[26,196,177],green=[40,185,112]
export function auxiliary(id,base){
 const {box:b,pin:p,bevel:cut,jet,disk,vent,hatch,gun,aerial,finish}=workshop(base)
 if(id==='ally'){
  cut(0,-11,1,2,6,3,ink);cut(0,-11,4,1,4,2,blue,1);b(0,-14,6,1,3,1,ice)
  for(const s of sides){
   for(let i=6;i<=17;i++){
    const y=i-10
    b(i*s,y,0,1,8,2,steel);b(i*s,y,2,1,1,1,silver)
    b(i*s,y+1,2,1,2,1,i<9?iron:teal);p(i*s,y+6,2,ink)
   }
   cut(s*5,0,1,2,8,3,slate);vent(s*5-1,-6,4,3,10,iron)
   jet(s*3,18,-1,2,ice)
   b(s*8,8,1,1,9,6,iron);b(s*8,11,7,1,6,1,teal)
   p(s*17,9,3,s===1?ice:orange)
  }
 }else if(id==='tanker'){
  cut(0,-18,5,4,3,1,iron);b(-3,-21,6,7,2,1,blue);b(-1,-21,7,3,1,1,ice)
  for(const s of sides){
   for(let j=-11;j<10;j+=3)b(s*6,j,1,1,2,2,blue)
   for(const i of [12,24]){
    const x=s*i
    cut(x,-4,0,2,8,5,slate);b(x-2,-8,5,5,3,1,teal);b(x-1,-13,-2,3,1,4,ink)
    b(x,-12,3,1,3,2,silver);jet(x,5,0,2,orange)
   }
   for(let i=7;i<34;i++){
    const y=Math.floor(i*.22)-11
    p(s*i,y+1,4,slate);p(i*s,y+11-Math.floor(i*.15),4,i%6?rim:steel)
    if(i===17||i===29)b(i*s,y,4,1,10,1,teal)
   }
   cut(30*s,2,-2,2,7,4,steel);b(s*30-1,10,-1,3,2,2,teal)
   b(s*3,22,-2,1,4,2,steel);b(s*3,35,-6,1,3,2,orange)
  }
  b(-3,-7,5,7,12,1,silver);b(-1,-6,6,3,10,1,teal);b(-3,-2,6,7,2,1,teal)
  b(-1,37,-7,3,5,2,slate);b(-2,42,-8,5,2,4,iron);p(0,44,-6,gold)
 }else if(id==='rescue'){
  for(const s of sides){
   b(s*5,-10,0,1,6,4,blue);b(s*5,-10,3,1,3,1,ice)
   b(s*4-1,-5,4,3,10,4,iron);b(s*4,-4,8,1,8,1,green)
   jet(s*4,7,5,2,orange)
   b(s*5,-11,-7,1,22,1,slate);b(s*5,0,-7,1,3,1,orange)
   for(let j=0;j<4;j++)b(s*(5+j),j-3,5,1,2,1,green)
   b(s*6,-3,0,1,8,2,green);b(s*6,0,-3,1,2,8,green)
  }
  b(8,-3,3,2,4,3,iron);b(9,-2,-5,1,1,9,rim);b(8,-2,-6,3,1,2,orange)
  disk(0,-1,11,2,1,rim);p(0,-1,12,orange)
  b(-1,-13,-5,3,4,2,iron);b(-1,-14,-5,3,1,1,white)
  for(let j=10;j<20;j+=3)b(-2,j,3,5,1,1,green)
 }else if(id==='support'){
  gun(0,-1,6,teal,2)
  for(const s of sides){
   cut(s*8,0,2,2,6,4,steel);vent(s*8-2,-4,6,5,8)
   b(s*8-2,4,6,5,2,1,teal);b(s*8,-6,6,1,1,2,ice)
  }
  aerial(6,6,6,8,ice);b(-4,7,7,9,1,1,ice)
 }else if(id==='drop'){
  for(const s of sides){
   for(const t of sides)b(s*5,t*5,7,1,1,14,silver)
   b(s*6,-5,3,1,10,2,steel);b(-5,s*6,3,10,1,2,steel)
   for(let i=-10;i<=10;i+=5)b(s*11,i,20,1,2,2,teal)
  }
  hatch(-3,-3,7,7,7,teal);b(-1,-7,-2,3,1,6,white);b(-3,-7,0,7,1,2,white)
  disk(0,0,30,3,1,teal);disk(0,0,31,1,1,orange)
 }else if(id==='missile'){
  for(let j=-9;j<=10;j++){
   b(-1,j,3,3,1,1,j===1||j===9?orange:j%4?rim:steel)
   for(const s of sides)p(s*3,j,0,j===1||j===9?orange:slate)
  }
  for(const s of sides){
   for(let j=0;j<6;j++){const w=j>>1;b(s*(4+w),j+7,0,1,5-j%2,1,j>3?red:iron)}
   b(s*2,-7,2,1,11,1,silver)
  }
  b(0,-17,0,1,3,1,ice);jet(0,15,0,3,orange)
 }else if(id==='bullet'){
  // Copper driving bands, ogive, dark heel and luminous tracer cup.
  for(let j=-13;j<=9;j++){
   const r=Math.min(5,Math.ceil((j+14)*.56))
   for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(x*x+z*z<=r*r+.1){
    const c=j<-10?white:j<-4?rim:j===-4||j===6?ink:j<4?(z>2?gold:[193,100,38]):j<=5?orange:steel
    p(x,j,z,c)
   }
  }
  jet(0,11,0,4,orange)
 }
 return finish()
}
export function terrainProp(id,base){
 const {box:b,pin:p,bevel:cut,disk,vent,hatch,aerial,finish}=workshop(['ice','reef','vent'].includes(id)?[]:base)
 if(id==='ice'){
  for(const [x,y,r,h] of [[1,-1,9,18],[-7,2,6,9],[6,5,5,11],[0,7,6,6]]){
   for(let j=0;j<h;j++){
    const w=Math.max(1,Math.ceil(r*(1-j/h*.84)))
    const c=j<2?[80,168,196]:j<h*.55?[133,202,224]:j<h*.77?[179,225,238]:[222,246,250]
    cut(x+Math.floor(j/6),y,j,w,Math.max(1,w-1),1,c,Math.ceil(w*.5))
   }
  }
 }else if(id==='reef'){
  disk(0,0,0,9,3,steel);disk(0,0,3,7,2,[188,144,106])
  for(let i=0;i<10;i++){
   const x=Math.round(6*Math.sin(i*2.4)),y=Math.round(6*Math.cos(i*2.4)),h=4+(i*7)%9
   const c=i%3?[233,100,86]:gold
   b(x,y,3,2,2,h,c);p(x,y,3+h,white)
   for(const s of sides){b(x-2+(s>0?3:0),y,h,3,1,1,c);b(x+(s>0?3:-2),y,h,1,1,3,c)}
  }
 }else if(id==='vent'){
  for(let i=0;i<14;i++){
   const r=13-Math.floor(i*.65)
   disk(0,0,i,r,1,i<10?iron:steel)
   for(let k=0;k<4;k++){
    const a=k*1.57+Math.sin(k+i*.32)*.18
    b(Math.round((r-1)*Math.cos(a)),Math.round((r-1)*Math.sin(a)),i,2,2,1,i%3?orange:gold)
   }
  }
  disk(0,0,14,5,1,ink);disk(0,0,15,4,1,red);disk(0,0,16,3,1,orange);disk(0,0,17,2,1,gold)
 }else if(id==='light'){
  disk(0,0,0,6,4,steel);disk(0,0,4,5,1,rim)
  for(const s of sides){
   b(4*s,-4,24,1,9,4,iron);b(-4,4*s,24,9,1,1,silver)
   b(-3,3*s,28,7,1,1,white)
  }
  disk(0,0,30,3,2,red);b(0,0,32,1,1,5,iron);p(0,0,37,orange)
 }else if(id==='block'){
  for(const s of sides){
   for(let z=4;z<28;z+=3)for(let j=-6;j<=6;j+=3){
    b(8*s,j,z,1,2,1,(z+j)%5?blue:gold);b(j,-8,z,2,1,1,(z-j)%4?steel:ice)
   }
   b(7*s,-7,2,1,1,28,rim)
  }
  vent(-5,-5,30,11,5);aerial(5,4,30,10,orange)
 }else if(id==='bridge'){
  for(let s of sides){
   b(s*5,-28,11,1,56,2,rim)
   for(let t of sides){
    b(s*5,t*13,4,1,1,22,steel)
    for(let j=0;j<13;j++)b(s*5,t*(13+j),24-j,1,1,2,silver)
    b(s*5,t*13,26,1,1,1,orange)
   }
   for(let j=-28;j<28;j+=7)p(s*4,j,11,gold)
  }
 }else if(id==='magma'){
  for(let i=-7;i<8;i++)b(Math.round(Math.sin(i*.7)*2),i,2,2,1,1,i%3?orange:white)
 }else if(id==='wreck'){
  for(const s of sides){
   b(6*s,-1,1,2,3,5,iron);b(6*s,0,6,2,1,1,red)
   for(let j=0;j<5;j++)b(s*(5-j),-4,j,2,1,2,steel)
  }
 }
 return finish()
}