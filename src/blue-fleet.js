import {workshop,ink,iron,steel,slate,rim,silver,white,blue,ice,gold,orange,sides} from './machining.js'
const navy=[29,67,105],sea=[23,119,157],teal=[35,198,192],foam=[157,226,229]
function harbor(){
 const {box:b,bevel,disk,runway,tower,aerial,gun,hatch,vent,finish}=workshop()
 // Paired taxiways, staggered hardened shelters and a terraced ATC block.
 bevel(0,0,-2,45,57,4,iron,11);bevel(0,0,2,44,56,1,slate,11)
 for(let i=-39;i<=39;i+=13)b(i,-50,3,1,101,1,steel)
 for(const s of sides){
   runway(s*26,-47,4,95,ice)
   for(let y=-43;y<48;y+=9){
    b(s*38-2,y,3,4,6,1,steel);b(s*39,y,4,1,4,1,sea)
    b(s*34,y,3,1,5,1,gold)
   }
   for(const y of [-31,16,34]){
    bevel(s*10,y,3,7,7,5,iron);bevel(s*10,y,8,6,7,2,navy)
    bevel(s*10,y,10,5,7,1,blue);vent(s*10-3,y-4,11,7,8)
    b(s*17,y-5,3,1,11,5,ink);b(s*17,y-4,7,1,9,1,ice)
    for(const t of sides)b(s*10+t*5,y-6,10,1,13,1,foam)
   }
   gun(s*12,-44,3,teal)
   for(let j=0;j<4;j++)b(s*41,-34+j*23,3,1,3,2,ice)
 }
 bevel(0,-5,3,15,11,5,navy);bevel(0,-5,8,13,10,2,silver)
 for(const s of sides){hatch(8*s-3,-9,10,7,9,ice);aerial(12*s,-12,10,s===1?14:9,ice)}
 tower(0,-4,10);disk(0,-4,20,5,2,navy);disk(0,-4,22,4,1,ice)
 for(const s of sides)b(-8,s*48,3,17,1,1,ice)
 b(-1,45,3,3,7,1,white);b(-4,47,3,9,3,1,white)
 return finish()
}
function flak(){
 const {box:b,bevel,disk,gun,vent,aerial,finish}=workshop()
 disk(0,0,-1,14,3,iron);disk(0,0,2,13,2,slate);disk(0,0,4,11,2,navy)
 disk(0,0,6,9,1,teal);disk(0,0,7,9,2,steel)
 for(const s of sides){
  for(const d of sides){bevel(s*10,d*9,0,3,3,5,iron);b(s*10-1,d*9-1,5,3,3,1,gold)}
  gun(s*6,0,9,ice,3);vent(s*6-2,3,15,5,3)
  b(s*6-2,-15,13,5,2,1,navy)
  for(let k=-2;k<=2;k+=2)b(s*6+k,-18,14,1,6,1,silver)
 }
 bevel(0,2,8,3,5,9,navy);b(-2,-3,14,5,1,2,ice);aerial(0,5,16,6)
 return finish()
}
function frigate(){
 const {box:b,disk,bevel,gun,tower,vent,aerial,hatch,finish}=workshop()
 for(let y=-44;y<=41;y++){
  const n=Math.min(11,1+Math.floor((y+44)*.34),8+41-y)
  b(-n,y,-2,2*n+1,1,4,navy);b(-n,y,2,2*n+1,1,3,steel)
  if(n>1)b(1-n,y,5,n*2-1,1,1,rim)
  if(n>3)b(2-n,y,6,n*2-3,1,1,iron)
  for(const s of sides)if(y%6===0)b(s*n,y,4,1,1,1,ice)
 }
 gun(0,-23,7,ice,3);tower(0,-1,7);aerial(-2,1,17,12,teal)
 disk(3,0,17,2,4,silver);disk(3,0,21,2,1,blue)
 for(const s of sides){
  hatch(s*6-2,-17,7,5,7,ice)
  for(const y of [7,14]){bevel(s*5,y,7,3,3,5,navy);vent(s*5-2,y-2,12,5,5)}
  b(s*10,0,5,1,21,2,teal);b(s*9,-5,7,1,6,1,foam)
 }
 bevel(0,30,7,9,10,2,slate);disk(0,30,9,8,1,ice,7)
 for(const s of sides)b(s*3,26,9,1,9,1,white)
 b(-3,30,9,7,1,1,white);b(-3,38,9,7,1,1,gold)
 return finish()
}
function patrol(){
 const {box:b,bevel,finish}=workshop()
 for(let y=-20;y<=17;y++){
   const n=Math.min(5,Math.floor((y+20)/3),2+17-y)
   b(-n,y,-1,2*n+1,1,3,steel);b(-n,y,2,2*n+1,1,1,y<-12?foam:blue)
 }
 bevel(0,-6,3,2,6,2,navy);bevel(0,-7,5,1,4,1,ice)
 for(const s of sides){
   for(let x=3;x<=20;x++){
     const y=Math.floor(x*.8)-5,d=15-Math.floor(x*.56)
     b(s*x,y,0,1,d,2,slate);b(s*x,y,2,1,d,1,x>=17?teal:silver)
     b(s*x,y,2,1,1,1,navy);b(s*x,y+d-1,2,1,1,1,blue)
     if(x<12)b(s*x,10+Math.floor(x*.55),1,1,5,1,navy)
   }
   b(s*5-1,-2,2,3,19,2,navy);b(s*5-1,17,2,3,2,2,ice)
   for(let k=0;k<7;k++)b(s*5,8+k,2+k,1,8-k,1,k>4?teal:steel)
   b(s*12,1,-2,1,13,2,silver);b(s*12,0,-2,1,2,2,orange)
   b(s*18,10,3,1,4,1,white)
 }
 return finish()
}
function station(type){
 const {box:b,bevel,disk,aerial,gun,hatch,vent,finish}=workshop()
 bevel(0,0,-2,16,13,4,iron,4);bevel(0,0,2,15,12,2,slate,4)
 for(const side of sides){
   b(side*13,-8,4,1,17,1,ice)
   for(let y=-8;y<=8;y+=4)b(side*14,y,4,1,2,1,gold)
 }
 if(type==='depot'){
   bevel(0,0,4,11,10,7,navy,3)
   bevel(0,0,11,10,10,2,silver,3);bevel(0,0,13,8,8,1,white,2)
   for(const s of sides){b(s*10,-5,7,1,12,2,blue);b(s*8,-10,4,1,1,7,ice)}
   b(-6,-11,4,13,2,6,ink);b(-5,-11,9,11,2,1,teal)
   b(-2,-6,14,5,13,1,teal);b(-6,-2,14,13,5,1,teal)
   aerial(11,7,4,12,ice)
 }else if(type==='control'){
   bevel(0,0,4,8,7,6,navy,3);vent(-5,-4,10,11,8)
   disk(0,0,10,4,3,steel);disk(0,0,13,3,8,iron)
   for(const s of sides){aerial(s*11,5,4,14,ice);b(s*4,-2,11,1,4,8,blue)}
   for(let x=-9;x<=9;x++){const y=Math.round(x*x/30);b(x,y-2,18,1,3,8,rim);b(x,y-3,19,1,1,6,x%3?sea:ice)}
   b(-1,-6,21,3,6,2,gold);b(-1,-1,26,3,2,1,orange)
 }else{
   for(let i=-1;i<=1;i++){
     const x=i*9
     bevel(x,0,4,4,10,7,steel,2);bevel(x,0,11,4,9,3,navy,2)
     hatch(x-3,-6,14,7,12,ice)
     for(const k of sides)b(x+k*3,-8,14,1,17,1,silver)
     b(x-2,-10,7,5,1,2,teal)
   }
 }
 return finish()
}
export function blueFleet(){return {lancer:jet(false),hammer:jet(true),medic:medic(),grid:generator(),samBlue:battery(),cruiser:destroyer(),control:station('control'),depot:station('depot'),bulwark:station('bulwark'),harbor:harbor(),flak:flak(),frigate:frigate(),patrol:patrol()}}

// Fleet expansion. All six models share the harbor's cold hulls and cyan identification strips.
function jet(heavy){
 const {box:b,bevel,vent,finish}=workshop()
 const span=heavy?35:21
 for(let y=-27;y<=22;y++){
   const w=Math.min(heavy?7:4,Math.floor((y+27)/3),24-y)
   b(-w,y,-2,w*2+1,1,4,iron);b(-w,y,2,w*2+1,1,1,y<-19?navy:silver)
   if(y>=-17&&y<18)b(-2,y,3,5,1,1,heavy?slate:blue)
 }
 bevel(0,-10,4,heavy?4:2,7,2,navy)
 bevel(0,-11,6,heavy?3:1,5,1,ice)
 if(heavy)b(0,-17,6,1,12,1,iron)
 vent(-2,1,4,5,9)
 for(const side of sides){
   for(let i=3;i<=span;i++){
     const x=i*side,y=Math.floor(i*(heavy?.53:1.12))-(heavy?10:13),n=Math.floor((span-i)*(heavy?.42:.92))+4
     b(x,y,-1,1,n,3,steel);b(x,y,2,1,n,1,i>span-4?teal:heavy?slate:white)
     b(x,y,2,1,2,1,navy);b(x,y+n-2,2,1,2,1,blue)
     if(i%9===0)b(x,y+2,2,1,n-4,1,rim)
     if(i<14)b(x,9+Math.floor(i*.62),1,1,6,1,navy)
   }
   for(const d of heavy?[9,19]:[5]){
     const x=d*side,y=heavy?Math.floor(d*.5)-9:-7
     bevel(x,y+12,0,2,12,5,navy);b(x-1,y,1,3,2,3,ink)
     b(x-1,y+2,5,3,14,1,blue);b(x-1,y+22,1,3,4,3,steel);b(x-1,y+26,1,3,1,2,ice)
     if(d<12)for(let k=0;k<8;k++)b(x,9+k,4+k,1,11-k,1,k>5?teal:navy)
   }
   for(const d of heavy?[14,24,28]:[10,16]){
     const y=Math.floor(d*(heavy?.53:1.12))-17,x=side*d
     b(x-1,y,-4,3,13,3,silver);b(x,y-2,-3,1,2,1,gold);b(x-2,y+10,-3,5,3,1,iron)
   }
 }
 return finish()
}
function medic(){
 const {box:b,bevel,disk,finish}=workshop()
 bevel(0,0,-3,6,11,8,white,4);bevel(0,-7,1,5,6,5,navy,3)
 b(-4,-12,3,9,2,2,ice);b(0,-13,1,1,10,5,steel)
 b(-2,9,0,5,14,3,blue);b(-8,20,2,17,4,1,white)
 b(-5,0,5,11,9,1,teal);b(-1,1,6,3,7,1,white);b(-3,3,6,7,3,1,white)
 for(const side of sides){
   b(side*10-5,-1,0,11,5,2,navy);b(side*5,-8,-5,1,18,2,steel)
   const x=side*16
   disk(x,0,0,8,3,teal,7);disk(x,0,3,8,1,white,7);disk(x,0,0,2,4,slate)
   b(x-6,0,2,13,1,1,iron);b(x,-6,2,1,13,1,iron);b(x,0,4,1,1,1,gold)
 }
 return finish()
}
function generator(){
 const {box:b,bevel,disk,vent,aerial,finish}=workshop()
 bevel(0,0,-1,16,13,4,iron,4);bevel(0,0,3,15,12,2,slate,4)
 for(const s of sides){
   const x=s*7
   disk(x,-3,5,6,3,navy);disk(x,-3,8,5,8,silver);disk(x,-3,10,5,2,blue)
   disk(x,-3,16,6,2,steel);disk(x,-3,18,5,1,ice,4);disk(x,-3,18,3,1,ink)
   b(x-1,2,6,3,8,2,gold);aerial(s*13,9,5,10,teal)
 }
 bevel(0,8,5,10,3,4,navy);vent(-8,6,9,17,5)
 return finish()
}
function battery(){
 const {box:b,disk,bevel,aerial,finish}=workshop()
 disk(0,0,-1,14,3,iron);disk(0,0,2,12,3,steel);disk(0,0,5,10,1,teal)
 bevel(0,0,6,8,6,5,navy);aerial(0,5,11,9)
 for(const s of sides){
   for(const x of [4,9])for(let i=0;i<17;i++){
     const z=9+Math.floor(i*.6)
     b(s*x-2,8-i,z,5,1,5,i===3||i===12?blue:steel)
     b(s*x-1,8-i,z+5,3,1,1,i<15?silver:gold)
     if(i===16)b(s*x-1,-10,z+1,3,2,3,ink)
   }
   b(s*11,-8,2,2,16,2,ice)
 }
 return finish()
}
function destroyer(){
 const {box:b,bevel,tower,gun,aerial,disk,finish}=workshop()
 for(let y=-45;y<=42;y++){
   const n=Math.min(11,Math.floor((y+45)*.44),48-y)
   b(-n,y,-2,2*n+1,1,7,navy);b(-n,y,5,2*n+1,1,2,slate)
   if(n>3)b(2-n,y,7,2*n-3,1,1,steel)
   for(const s of sides)if(y%5===0)b(n*s,y,5,1,1,2,teal)
 }
 gun(0,-27,8,ice,2);tower(0,-1,8,teal);bevel(0,1,18,3,5,6,navy)
 disk(0,0,24,5,2,silver);disk(0,0,26,4,1,ice)
 for(const side of sides){
   aerial(6*side,8,8,15)
   for(const y of [-20,-15,14,19,24,29])for(const i of [1,5]){
     const x=side<0?-i-3:i
     b(x,y,8,4,5,2,iron);b(x+1,y+1,10,2,3,1,y<0?gold:ice)
   }
   b(side*9,-11,7,1,38,1,blue)
 }
 gun(0,37,8,teal)
 return finish()
}
