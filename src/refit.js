import {workshop,ink,iron,steel,slate,rim,silver,white,red,orange,gold,ice,blue,violet,sides} from './machining.js'

const flightColors={fighter:orange,fast:gold,tank:violet,striker:red,hunter:orange}
function interceptor(id,m){
 const {box:b,jet}=m,trim=flightColors[id]
 const hull=id==='tank'?steel:iron
 // Retain the half-cell symmetry of the original sprite stack.
 for(const s of sides){
  const q=(x,y,z,w,d,h,c)=>b(s===1?x:-x-w,y,z,w,d,h,c)
  q(7,13,-1,2,4,2,iron);q(0,-26,0,1,6,1,slate);q(0,-24,1,1,2,1,trim)
  for(let j=0;j<12;j++){
   const w=j<2||j>9?1:2,h=j<2||j>9?3:4
   q(0,j-17,1,w+1,2,h,ink)
   q(0,j-17,h,w,1,1,j===3||j===9?iron:j<3?white:j<6?gold:[151,91,40])
  }
  q(0,-12,5,1,3,1,gold);q(0,-11,5,1,1,1,white)
  q(3,-7,1,3,12,2,hull);q(3,-8,1,3,1,2,ink);q(3,-8,3,3,5,1,rim)
  for(let y=-3;y<4;y+=2)q(3,y,3,3,1,1,slate)
  q(2,6,3,3,7,1,steel);q(2,7,4,2,1,1,trim)
  q(1,10,3,1,4,1,rim)
  jet(s>0?3:-4,18,-1,2,orange)
  if(id==='fighter'){
   for(let i=7;i<16;i++){
    const y=i-9
    q(i,y,1,1,9,1,i<13?steel:trim)
    q(i,y,2,1,1,1,silver);q(i,y+2,2,1,2,1,trim)
    q(i,y+7,2,1,1,1,ink)
   }
   q(11,1,-2,1,9,2,iron);q(11,-1,-2,1,3,1,silver)
   q(7,11,4,1,6,2,iron);q(7,15,6,1,3,1,orange)
  }
  if(id==='fast'){
   for(let x=4;x<15;x++){
    const y=2*x-16,d=20-x
    q(x,y,0,1,d,2,x>=12?iron:steel)
    q(x,y,2,1,1,1,gold);q(x,y+3,2,1,2,1,x>=10?gold:rim)
   }
   for(let x=3;x<10;x++)q(x,x-16,1,1,3,1,x<8?slate:gold)
   q(6,8,2,2,9,2,steel);q(6,10,4,1,6,3,iron);q(6,13,7,1,4,1,gold)
   q(2,-18,0,1,6,1,silver)
  }
  if(id==='tank'){
   q(7,-9,-2,7,23,4,steel);q(8,-10,-2,5,2,4,ink)
   q(8,-8,2,5,19,2,slate);q(8,-8,4,5,3,1,rim)
   for(let j=-4;j<9;j+=4){q(8,j,4,5,3,1,steel);q(9,j,5,3,1,1,violet)}
   q(4,-4,5,3,9,1,rim);q(4,0,6,3,2,1,violet)
   q(16,-6,-3,2,14,3,iron);q(16,-9,-2,1,6,1,silver)
   q(14,-3,2,4,2,1,violet);q(14,7,2,5,2,1,iron)
   jet(s>0?10:-11,15,0,3,orange)
  }
  if(id==='striker'){
   for(const x of [7,13]){
    const y=x===7?-9:-5
    q(x,y,-3,5,16,5,steel);q(x,y-1,-3,5,2,5,ink)
    q(x,y+1,2,5,13,1,slate);q(x,y+2,3,5,3,1,orange)
    for(const w of [1,3]){
     for(const z of [-2,0])q(x+w,y-2,z,1,2,1,orange)
     q(x+w,y+6,3,1,6,1,iron)
    }
    q(x+1,y+14,-1,3,2,3,ink)
   }
   q(6,8,2,3,7,1,red);q(6,10,3,2,2,1,silver)
  }
  if(id==='hunter'){
   for(let x=7;x<=17;x++){
    const y=10-x
    q(x,y,2,1,6,1,steel);q(x,y,3,1,1,1,rim);q(x,y+3,3,1,1,1,orange)
   }
   q(16,-13,-1,3,18,3,rim);q(17,-17,0,1,5,1,ink)
   q(16,-12,2,3,2,1,red);q(17,-9,2,1,11,1,white);q(15,1,1,5,3,1,iron)
   q(17,1,2,1,4,3,red);q(8,8,1,2,6,2,steel)
  }
 }
}
function heavy(id,m){
 const {box:b,pin:p,bevel,disk,vent,jet,aerial}=m
 const cargo=id==='cargo',command=id==='command',relay=id==='awacs',bomb=id==='bomber',ew=id==='ew'
 const trim=command?gold:relay?ice:ew?violet:orange,bright=command?white:bomb?steel:rim
 // Flush glazing, side ports, service panels and rows of airbrakes.
 const width=cargo||command?6:bomb?5:4
 // Narrow the nose toward a sloped radome below the glazing.
 for(let n=0;n<6;n++){
   const y=(command||cargo?-24:-27)+n,r=(command||cargo?2:1)+Math.floor(n/2)
   b(-r,y,-5,r*2+1,1,12,null)
   b(-r,y,-1,r*2+1,1,3,n<2?iron:steel)
   b(1-r,y,2,2*r-1,1,1+Math.floor(n/2),n<2?slate:bright)
   if(n>=2)b(1-r,y,-2,2*r-1,1,1,iron)
 }
 bevel(0,-16,4,3,5,2,iron);b(-2,-20,6,5,4,1,blue);b(-2,-20,7,5,1,1,ice);b(0,-20,7,1,5,1,iron)
 for(const s of sides){
  const q=(x,y,z,w,d,h,c)=>b(s>0?x:1-x-w,y,z,w,d,h,c)
  q(2,-19,5,2,4,1,blue);q(3,-18,6,1,3,1,ice)
  q(width,-12,0,1,24,2,iron)
  for(let j=-11;j<11;j+=4)q(width,j,1,1,2,1,command?ice:rim)
  for(let i=6;i<=(ew?24:bomb?32:34);i++){
   const y=cargo||command?Math.floor(i*.22)-11:Math.round((bomb?.59:relay?.18:.81)*i)-12
   const l=(cargo||command?14-Math.floor(i*.15):(bomb?24:15)-Math.floor(i*.27))
   const z=cargo||command?4:3
   q(i,y,z,1,1,1,i%8===0?ink:slate)
   q(i,y+1,z,1,1,1,bright)
   q(i,y+l-3,z,1,2,1,i%6?slate:iron)
   if(i===16||i===27)q(i,y+1,z,1,l-3,1,steel)
   if(i>=27&&i<30)q(i,y+1,z,1,l-3,1,trim)
  }
  for(const x of (ew?[10]:cargo||command?[12,24]:[11,23])){
   const y=cargo||command?-12:bomb?Math.round(x*.6)-15:-12
   q(x-2,y,-3,5,15,6,steel);q(x-2,y,3,5,14,2,slate)
   q(x-1,y+1,5,3,11,1,bright);q(x-2,y+3,5,5,2,1,trim)
   q(x-2,y-1,-2,5,1,5,rim);q(x-1,y-2,-1,3,2,3,ink);q(x,y-2,0,1,1,1,slate)
   jet(s*x,y+16,0,2,orange)
  }
  q(4,18,3,8,6,1,bright);q(10,18,4,2,6,1,trim);q(4,22,4,6,1,1,steel)
  if(bomb){
   for(let i=6;i<=21;i++)q(i,i-18,-2,1,9,2,iron)
   for(let i of [7,15,19]){q(i-1,0,-5,3,13,3,slate);q(i,-4,-4,1,5,1,orange)}
   q(4,-12,3,1,24,1,red);q(6,15,5,1,9,3,steel)
  }
  if(ew){q(21,-7,3,3,26,1,steel);for(let y=-5;y<19;y+=5)q(20,y,4,5,2,1,violet);q(22,-10,1,1,4,3,ice)}
  if(cargo){
   q(5,1,-2,3,12,6,steel);q(5,2,4,3,9,1,iron)
   for(let y=2;y<13;y+=3)q(5,y,5,3,1,1,rim)
   q(4,16,-3,1,6,6,orange);q(9,8,0,2,12,2,iron)
  }
  if(command){q(3,-12,5,2,23,1,silver);q(3,6,6,2,4,1,gold);q(6,12,0,1,2,4,gold)}
 }
 if(relay){
  disk(0,0,14,13,1,steel);disk(0,0,15,12,1,silver,11);disk(0,0,15,10,1,iron)
  b(-12,-1,16,25,3,1,ice);disk(0,0,17,3,1,slate);disk(0,0,18,1,1,white)
  for(const s of sides)b(-5,6*s,16,11,1,1,rim)
 }else if(command){
  bevel(0,-5,6,2,4,2,steel);aerial(0,-6,8,10,gold)
  for(const s of sides)b(s*2,1,7,1,7,2,ice)
 }else{
  vent(-2,-9,6,5,9);bevel(0,-4,4,3,6,2,steel)
  for(let j=2;j<=13;j+=4){b(-2,j,4,5,3,2,slate);b(-1,j,6,3,1,1,trim)}
 }
}
function small(id,m){
 const {box:b,pin:p,bevel,vent,jet,disk}=m
 if(id==='heli'){
  bevel(0,-11,-5,4,5,5,iron);b(-3,-16,-3,7,1,2,rim);b(-1,-17,-3,3,1,1,ice)
  b(-1,-14,-7,3,4,3,iron);b(0,-21,-6,1,8,1,slate)
  b(-1,9,2,3,13,2,steel);b(-1,16,4,3,2,1,orange)
  for(const s of sides){
   b(s*4-1,-5,3,3,12,4,iron);b(s*4,-4,7,1,6,1,rim);jet(s*4,8,4,2,orange)
   b(s*5,-11,0,1,4,4,blue);b(s*5,-6,0,1,4,4,ink);b(s*5,-9,3,1,2,1,ice)
   const x=s*11
   b(x-2,-9,-4,5,11,5,steel);b(x-2,-10,-4,5,1,5,ink)
   for(const k of sides)for(const j of sides)p(x+k,-11,-2+j,orange)
   b(x-2,-8,1,5,2,1,orange);b(x,-5,1,1,6,1,rim)
   b(-3,22+s*2,5,1,5,1,silver)
  }
  disk(0,-1,11,3,1,slate);p(0,-1,12,orange)
 }else if(id==='drone'){
  bevel(0,-8,3,2,4,2,ink);b(-1,-11,5,3,5,1,orange);b(0,-11,6,1,3,1,white)
  vent(-2,-3,3,5,6)
  for(const s of sides){
   jet(s*6,11,-1,2,orange)
   for(let i=4;i<17;i++){
    const y=-5+Math.floor((i-4)*.65)
    b(s*i,y,2,1,2,1,i>11?orange:steel);p(s*i,y+2,2,silver)
   }
   b(s*6,-1,2,1,7,1,iron)
  }
 }else{
  for(const s of sides){
   for(let i=4;i<=29;i++){
    const y=Math.round(i*.94)-20,x=i*s
    b(x,y+1,2,1,2,1,steel)
    p(x,y+3,2,i>23?blue:ink)
    if(i<18)b(x,y+6,2,1,13-i%6,1,i%5===0?iron:steel)
    if(i>=19&&i<=23)b(x,y+5,2,1,2,1,slate)
   }
   b(s*6-2,-5,2,5,14,2,ink);vent(s*6-2,-5,4,5,9,steel)
   b(s*6-1,9,3,3,1,1,red)
  }
  b(-1,-12,5,3,5,1,blue);b(0,-12,6,1,4,1,ice)
 }
}
export function refit(id,source){
 if(!flightColors[id]&&!['awacs','bomber','ew','cargo','command','heli','stealth','drone','gunboat','warship','carrier','sub','hq','jammer'].includes(id)&&!id.startsWith('base'))return source
 const m=workshop(source)
 if(flightColors[id])interceptor(id,m)
 else if(['awacs','bomber','ew','cargo','command'].includes(id))heavy(id,m)
 else if(['heli','stealth','drone'].includes(id))small(id,m)
 else if(['gunboat','warship','carrier','sub'].includes(id))navy(id,m)
 else if(id==='hq'||id.startsWith('base')||id==='jammer')outpost(id,m)
 else return source
 return m.finish()
}
function navy(id,m){
 const {box:b,pin:p,bevel:cut,gun,disk,aerial,vent,hatch,tower}=m
 if(id==='sub'){
  for(const y of [-24,-17,-10,10,17]){
   disk(0,y,4,3,1,ink);disk(0,y,5,2,1,slate);b(-1,y,6,3,1,1,rim)
  }
  for(const s of sides){
   b(s*5,-13,2,1,26,1,steel);b(s*3,-4,8,1,7,2,blue)
   b(s*2,-5,12,1,9,1,ink);b(s*8,25,2,1,4,1,orange)
   for(let i=-17;i<18;i+=5)b(s*6,i,0,1,3,1,rim)
  }
  b(-2,-6,8,5,1,2,ice);aerial(1,3,12,6,orange);b(0,-2,18,1,1,2,red)
  b(-1,28,9,3,3,1,orange)
  return
 }
 if(id==='carrier'){
  // Catapult rails, angled landing line, arrestor cables and parked folded-wing jets.
  for(let y=-55;y<55;y++){
   const x=6-Math.floor((y+55)/5)
   b(x,y,9,1,1,2,y%9===0?gold:silver)
   for(const i of [-12,2])p(i,y,10,y%6?rim:gold)
   if(y<1)for(const i of [-9,-2])p(i,y,10,steel)
  }
  for(let y=30;y<45;y+=4)b(-13,y,10,16,1,1,ink)
  for(const y of [-37,-18,4,23]){
   b(-20,y-5,9,6,11,1,iron);b(-18,y-4,10,2,9,2,rim)
   b(-20,y,11,6,3,1,silver);b(-18,y-3,12,2,2,1,blue)
   for(const x of [-20,-15])b(x,y+1,12,1,2,3,orange)
  }
  for(const y of [-26,43])gun(14,y,12,orange)
  for(const y of [-14,31])hatch(9,y,10,10,8)
  b(10,0,20,11,20,2,iron);b(11,0,22,9,20,1,silver)
  b(11,-1,18,8,1,2,ice);b(10,0,18,1,17,2,blue)
  b(12,4,23,7,9,4,steel);aerial(13,6,27,10);aerial(17,11,27,7,orange)
  vent(12,14,23,7,5)
  for(const s of sides)for(let j=-36;j<=33;j+=13){
   b(s*20-1,j,3,3,9,5,steel);b(s*21,j+1,5,1,7,2,ink)
   b(s*21,j+1,7,1,2,1,gold);b(s*21,j+6,7,1,2,1,gold)
  }
 }else{
  const big=id==='warship',w=big?12:8
  gun(0,big?-25:-12,big?7:5,orange,big?3:2)
  for(const s of sides){
   const x=w*s
   for(let j=big?-22:-8;j<(big?32:16);j+=7){
    b(x,j,big?7:5,1,4,1,iron);p(x,j,big?8:6,gold)
   }
   if(big){
    for(let y=-15;y<-4;y+=5)hatch(s*7-2,y,12,5,5,orange)
    vent(s*9-2,2,9,5,11);b(s*9-2,2,7,5,11,2,iron)
    b(s*7,2,12,1,9,2,slate);b(s*6,2,14,1,10,2,ice)
    aerial(s*4,7,19,8,red)
   }else{
    b(s*6,1,6,1,8,2,steel);b(s*5,1,8,1,8,1,blue)
    b(s*3,-1,8,1,1,2,ice)
   }
  }
  if(big){
   gun(0,28,8,orange)
   b(-5,0,14,11,1,2,ice);b(-6,2,19,13,1,1,iron)
   vent(-4,12,19,9,4)
   b(-4,5,22,9,2,1,slate);b(-4,5,23,9,1,1,gold);aerial(0,8,32,7,orange)
  }else{
   vent(-3,3,12,7,4);b(-4,8,20,9,1,1,rim);b(-3,7,19,7,1,1,ice)
   hatch(-3,14,5,7,7);b(-1,-7,5,3,4,1,orange)
  }
 }
}
function outpost(id,m){
 const {box:b,pin:p,gun,bevel:cut,disk,aerial,vent,hatch}=m
 if(id==='hq'){
  // The central tower is also cut out for the destructible command post.
  for(const s of sides){
   for(const y of [-16,11]){hatch(s*4-3,y,13,6,6);b(s*7,y,13,1,6,1,orange)}
   for(const y of [-8,0,7]){
    b(s*6,y,13,1,2,12,steel);b(s*6,y,19,1,2,2,gold)
   }
   for(let j=-7;j<8;j+=4)b(s*6,j,30,1,3,1,ice)
   b(s*7,-8,32,1,16,2,steel)
   for(const y of [-30,-5,21])hatch(s*32-2,y,9,5,6,orange)
   vent(s*19-6,39,21,13,8)
  }
  b(-6,8,29,13,1,2,blue);b(-6,-9,29,13,1,2,blue)
  for(let j=-6;j<=6;j+=3)for(const y of [-9,8])b(j,y,28,1,1,4,iron)
  for(const y of [-7,3])vent(-5,y,34,6,5)
  b(-6,1,43,13,1,2,ink);for(let j=-5;j<6;j+=2)b(j,1,43,1,1,2,ice)
  aerial(-5,0,34,13,red);b(-3,-13,16,7,1,1,orange)
  return
 }
 const r={base:15,base2:19,base3:25,base4:21,base5:32,jammer:23}[id],z=id==='base'?5:6
 const color=id==='jammer'?violet:id==='base4'?ice:id==='base5'?red:gold
 for(const s of sides){
  for(const a of sides){
   const x=s*(r-6),y=a*(r-6)
   cut(x,y,z-3,3,3,5,steel,1);b(x-2,y-2,z+2,5,5,1,iron)
   for(let k=-2;k<=2;k+=2)b(x+k,y-2,z+3,1,5,1,color)
  }
  b(s*r,-r+8,z-1,1,r*2-15,1,iron)
  for(let j=-r+8;j<r-7;j+=6)b(s*r,j,z,1,2,1,color)
 }
 if(id==='base'){
  gun(0,-2,12,gold)
  vent(-7,5,12,7,6);hatch(2,5,12,6,6)
  b(-9,10,12,2,2,5,steel);aerial(-8,10,16,7)
  b(-3,13,7,7,1,1,orange)
 }else if(id==='jammer'){
  for(const s of sides){
   b(s*12-2,-6,18,5,16,5,steel)
   for(let j=-5;j<10;j+=3)b(s*12-2,j,23,5,1,2,violet)
   for(let j=0;j<3;j++){
    const x=s*(12+j*2)
    b(x,4,22,2,3,17-2*j,iron);b(x,3,24,1,1,13-2*j,violet)
   }
   aerial(s*18,-9,6,13,violet)
  }
  for(const h of [33,38]){b(-10,3,h,21,1,3,steel);b(-1,4,h,3,3,3,steel)}
  disk(0,1,26,6,2,ink);disk(0,1,28,5,1,violet,4);disk(0,1,29,2,1,white);disk(0,1,28,2,1,red)
 }else{
  for(const s of sides){
   for(let j=-r+9;j<=r-9;j+=7)b(s*(r+1),j,2,1,4,2,iron)
   if(id==='base2'||id==='base4'){
    b(s*10,-14,6,1,7,1,steel)
    vent(s*8-3,-17,6,7,6)
   }
  }
  if(id==='base2'||id==='base3'||id==='base5'){
   const [w,y,h]=id==='base2'?[13,7,19]:id==='base3'?[19,13,15]:[24,11,18]
   for(const s of sides){
    const x=s*w
    for(const u of [-4,0,4])for(const v of [-2,2]){
     b(x+u-1,y+v-1,h,3,3,1,ink);b(x+u,y+v,h+1,1,1,2,rim);p(x+u,y+v,h+3,orange)
    }
    b(x-6,y+5,h-3,13,1,4,steel);b(x-5,y+5,h+1,11,1,1,gold)
    b(x-6,y+2,z,13,2,h-z-6,steel)
   }
  }
  if(id==='base2'){b(17,14,5,2,3,3,iron);gun(0,-10,15,red,3);vent(-5,0,15,11,8);aerial(-4,12,15,9)}
  if(id==='base3'||id==='base5'){
   const y=id==='base3'?10:-13
   for(const s of sides){
    b(s*6-2,y-6,21,5,10,2,steel);vent(s*6-2,y-6,23,5,10)
    for(let j=y-8;j<y+9;j+=4)b(s*11,j,7,1,1,14,slate)
    b(s*9,y-10,7,1,1,10,orange);b(s*5,y-10,16,6,1,1,gold)
    for(let j=-21;j<0;j+=5)b(s*12,y+j,6,1,2,1,ice)
    if(id==='base3'){gun(s*19,-5,6,orange);b(s*8,18,21,1,2,3,steel)}else{b(s*12,-34,0,1,3,6,steel);b(-12,26,22,3,3,4,steel)}
   }
  }
  if(id==='base4'||id==='base5'){
   const y=id==='base4'?-2:17,h=id==='base4'?19:25
   for(const s of sides){
    b(s*3-1,y-17,h+6,3,16,5,iron);b(s*3,y-17,h+11,1,15,1,ice)
    for(let j=-14;j<-4;j+=3)b(s*3-1,y+j,h+11,3,1,1,slate)
    b(s*3-1,y-18,h+7,3,1,3,blue);p(s*3,y-19,h+8,ice)
    if(id==='base4'){
     b(s*18,-4,6,2,7,14,iron);b(0,-12,14,2,3,6,steel);disk(s*17,7,19,5,4,iron);disk(s*17,7,23,4,2,ice);disk(s*17,7,25,3,2,steel)
     vent(s*17-2,5,27,5,5,ice);b(s*12,-6,18,1,15,1,ice)
    }else aerial(10*s,19,25,11,orange)
   }
   vent(-3,y-3,h+12,7,7,blue)
  }
 }
}
