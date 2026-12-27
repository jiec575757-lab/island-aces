import {workshop,ink,iron,steel,slate,rim,silver,white,red,orange,gold,ice,blue,violet,sides} from './machining.js'

// The storm machine keeps its amber optic and paired railguns throughout deployment.
export const capitalScale={boss0:1.35,boss1:1.58,boss2:1.29,boss3:1.53,boss4:1.68,boss5:1.69,boss6:1.62,boss7:1.49,stormSea:1.45,stormSky:1.49}
export function capitalShip(id){
 const m=workshop(),{box:b,pin:p,bevel:cut,disk,vent,hatch,gun,aerial,tower,jet,runway}=m
 function hull(x,rx,l,z,trim){
  for(let j=-l;j<=l;j++){
   const w=rx-Math.floor(Math.max(0,-j-l+rx*2)*.42)-Math.max(0,j-l+4)
   const row=(k,n,r,c)=>b(x-r,j,k,2*r+1,1,n,c)
   row(-2,z,Math.max(1,w-2),iron);row(1,2,Math.max(1,w-1),trim)
   row(z-2,2,w,steel);row(z,1,w,j%12?slate:steel)
   if(w>4)for(const s of sides){
    p(x+s*w,j,z,j%7===0?gold:rim)
    if(j%11===0)b(x+s*(w-1),j,3,1,1,z-4,slate)
    if(j%4===0)p(x+s*(w-1),j,z-3,ink)
   }
  }
 }
 function rail(x,y,z,c){
  cut(x,y,z,4,11,5,steel);cut(x,y,z+5,3,9,1,rim)
  for(const s of sides){
   b(x+2*s-1,y-23,z+2,3,18,3,iron)
   b(x+s*2,y-22,z+5,1,16,1,c)
   b(x+2*s-1,y-24,z+2,3,4,4,slate);b(x+s*2,y-25,z+3,1,1,2,c)
   b(x+s*4,y-4,z+3,1,9,1,ink)
  }
  vent(x-2,y,z+6,5,9);b(x-2,y-6,z+6,5,2,1,c)
 }
 function turbine(x,y,z,r,c){
  disk(x,y,z,r,3,iron);disk(x,y,z+3,r,1,rim,r-1)
  disk(x,y,z+3,r-2,1,ink);disk(x,y,z+4,r-2,1,c,r-2)
  for(let i=0;i<8;i++){
   const t=i*Math.PI/4
   for(let j=2;j<=r-3;j++)b(x+Math.round(j*Math.cos(t+j*.07)),y+Math.round(j*Math.sin(t+j*.07)),z+4,2,1,1,slate)
  }
  disk(x,y,z+4,2,2,steel);p(x,y,z+6,white)
 }
 function core(x,y,z,r,c){
  disk(x,y,z,r,3,iron);disk(x,y,z+3,r-1,2,rim)
  disk(x,y,z+5,r-2,2,ink);disk(x,y,z+7,r-3,2,c)
  disk(x,y,z+9,r-5,1,white)
  for(const s of sides)for(const t of sides)b(x+s*(r-2)-1,y+t*3,z+3,3,3,6,steel)
 }
 if(id==='boss0'){
  // Central flight deck flanked by two offset gun barges and armored outriggers.
  hull(0,13,49,8,red);runway(-3,-43,9,87)
  tower(7,10,9);aerial(10,-2,9,14)
  for(const s of sides){
   for(const y of [-22,17]){b(15*s-7,y,2,15,9,6,iron);b(15*s-7,y,8,15,7,1,rim)}
   const x=s*21
   hull(x,7,33,9,red)
   for(const y of [-19,0,20])gun(x,y,10,orange,3)
   for(const y of [-12,8,27])vent(x-4,y,10,9,5)
   for(let j=-28;j<31;j+=9)b(27*s,j,9,1,5,2,orange)
   b(x-5,33,3,11,2,3,ink);b(x-4,35,4,9,1,1,orange)
  }
  for(const y of [-26,-13,29])hatch(5,y,9,7,10)
  b(-11,-40,9,1,80,1,orange)
 }else if(id==='boss1'){
  // Airborne launch platform. Four exposed lift fans, long outboard runway spines.
  cut(0,1,-5,10,29,10,iron,8);cut(0,1,5,8,28,2,slate,7)
  for(const s of sides){
   b(s*22-16,-11,-2,33,22,3,steel)
   const x=s*19
   cut(x,1,-4,8,33,10,steel,5);runway(x,-28,6,59,orange)
   for(const y of [-12,12]){
    turbine(35*s,y,0,10,gold)
    b(29*s-3,y-2,-3,7,5,4,iron)
   }
   b(x-5,-32,-1,11,1,4,ink);b(x-4,-33,0,9,1,1,gold)
   for(const dx of [-4,0,4])b(x+dx,-32,-2,1,1,6,slate)
   jet(x-3,34,0,3,orange);jet(x+3,34,0,3,orange)
   b(s*11-1,-18,3,3,38,2,rim)
   for(let j=-14;j<=16;j+=6)b(s*11-1,j,5,3,3,1,orange)
   jet(5*s,29,0,4,orange)
   b(8*s-1,13,7,3,10,5,iron);b(8*s-1,18,12,3,6,3,gold)
  }
  cut(0,-25,-3,6,6,6,steel,4);b(-4,-31,0,9,1,2,blue);b(-2,-31,1,5,1,1,ice)
  tower(0,2,7,ice);vent(-4,13,7,9,12);b(-2,-25,7,5,11,1,gold)
  b(-5,-15,7,11,2,2,ink);b(-4,-16,8,9,1,1,ice)
 }else if(id==='boss2'){
  // Twin hulls with transverse armored bridges and a shield emitter.
  for(const y of [-22,0,22]){
   cut(0,y,3,18,5,5,steel);b(-9,y-4,8,19,9,1,iron)
   b(-9,y,9,19,1,1,ice)
  }
  for(const s of sides){
   const x=s*16
   hull(x,9,49,10,blue);runway(x,-43,11,87,ice)
   for(const y of [-28,-5,22]){
    const a=26*s
    cut(a,y,5,3,7,7,iron);hatch(a-2,y-6,12,5,6,ice)
    b(a-2,y+1,12,5,5,1,steel);b(a-2,y+2,13,5,2,1,ice)
   }
   b(8*s,-37,11,1,75,1,ice)
   for(let j=0;j<3;j++)b(x-4,33+j*3,11,9,1,1,white)
   jet(x,48,6,3,ice)
  }
  tower(0,21,9);core(0,0,10,8,ice);gun(0,-21,9,ice,3)
 }else if(id==='boss3'){
  // Caldera bunker: cooled basalt casemates, radial conduits and an open crucible.
  const basalt=[59,47,51],rust=[153,63,36]
  disk(0,0,0,30,5,iron);disk(0,0,5,29,1,rust);disk(0,0,6,23,6,basalt)
  disk(0,0,12,22,2,steel);disk(0,0,14,16,7,iron)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=Math.round(24*Math.cos(a)),y=Math.round(24*Math.sin(a))
    for(let j=11;j<23;j++){
     const u=Math.round(Math.cos(a+.38)*j),v=Math.round(Math.sin(a+.38)*j)
     b(u-1,v-1,6,3,3,10,red);b(u,v,16,2,2,1,gold)
    }
    cut(x,y,3,6,6,12,steel);cut(x,y,15,6,6,1,orange);cut(x,y,16,5,5,2,iron)
    if(i%2)gun(x,y,18,gold,3)
    else{
     disk(x,y,18,4,8,slate);disk(x,y,26,4,2,red);disk(x,y,28,3,1,ink);disk(x,y,29,2,1,orange)
     for(const s of sides)b(x+s*3,y-2,18,1,5,7,iron)
    }
  }
  disk(0,0,21,15,2,red);disk(0,0,23,14,3,steel)
  disk(0,0,26,13,2,ink);disk(0,0,28,10,1,orange);disk(0,0,29,7,1,gold)
  disk(0,0,30,4,1,white)
  for(const x of [-10,10])for(const y of [-9,9]){
   cut(x,y,22,4,4,11,iron);cut(x,y,33,3,3,1,rust);vent(x-2,y-2,34,5,5,orange)
   b(x-1,y+4,26,3,1,5,orange)
  }
 }else if(id==='boss4'){
  // Pressure hull and two rows of independently capped vertical launch tubes.
  for(let y=-38;y<=38;y++){
   const w=1+Math.floor(10*Math.sqrt(1-(y/38)**2))
   b(-w,y,-3,w*2+1,1,9,iron);b(1-w,y,6,w*2-1,1,2,steel)
   if(w>5)b(3-w,y,8,w*2-5,1,1,slate)
  }
  for(const s of sides){
   const x=s*13
   cut(x,-1,-2,6,25,8,ink,5);b(x-5,-22,6,11,43,1,steel)
   for(let j=-18;j<=18;j+=9){
    disk(x,j,7,4,2,iron);disk(x,j,9,3,1,rim)
    disk(x,j,10,2,1,ink);disk(x,j,11,1,1,j===0?gold:red)
    p(x,j,12,white)
   }
   for(let j=0;j<4;j++)b(s*6,-25-j*2,7,2,1,2,ink)
   for(let j=-16;j<17;j+=6)b(s*19-1,j,0,2,3,4,steel)
   b(s*19,-20,4,1,39,1,blue)
   for(let j=-19;j<19;j+=5)b(s*19,j,5,1,2,1,ice)
   for(let i=0;i<18;i++)b(s*(7+i),24+Math.floor(i/3),1,1,10-Math.floor(i/3),2,steel)
   jet(5*s,36,2,4,blue)
   b(s*4,21,9,1,10,6,iron);b(s*4,26,15,1,4,1,gold)
  }
  cut(0,1,9,5,10,10,iron,4);cut(0,1,19,4,9,2,slate,4)
  b(-4,-8,17,9,1,2,ice);b(-13,-2,15,27,3,2,iron)
  aerial(-2,1,21,9);aerial(2,5,21,7,orange)
  for(const y of [-23,-15,13])vent(-3,y,9,7,7)
 }else if(id==='boss5'){
  // Flying annular command station with four suspended laser batteries.
  disk(0,0,-3,15,9,iron);disk(0,0,6,14,2,steel)
  for(const s of sides){
   b(-4,s*21-11,-1,9,23,5,slate);b(s*21-11,-4,-1,23,9,5,slate)
  }
  disk(0,0,-2,35,6,iron,26);disk(0,0,4,35,1,rim,26)
  disk(0,0,5,33,1,steel,28);disk(0,0,6,31,1,ice,30)
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=Math.round(Math.cos(a)*30),y=Math.round(Math.sin(a)*30)
   cut(x,y,4,3,3,4,iron,1);b(x-2,y-1,8,5,3,1,blue)
   if(i%3===0)aerial(x,y,8,8)
   else p(x,y,9,white)
  }
  for(const s of sides)for(const t of sides){
   const x=23*s,y=21*t
   cut(x,y,-6,5,6,13,steel);rail(x,y,7,ice)
   b(x-1,y-6,-5,3,1,8,ice)
  }
  core(0,0,8,10,ice)
  for(const s of sides){b(11*s-1,-5,7,3,10,12,iron);b(11*s,-5,19,1,10,1,ice)}
 }else if(id==='boss6'){
  // Sawtooth flying wing, shielded exhaust slots and a raised black-glass spine.
  for(let x=-47;x<=47;x++){
   const i=Math.abs(x),y=-30+Math.floor(i*.98),len=39-Math.floor(i*.69)+Math.abs(i%14-7)
   const h=i<7?6:i<18?4:i<33?3:2
   b(x,y,-2,1,len,h+2,ink);b(x,y+1,h,1,len-4,1,i%14<3?steel:iron)
   b(x,y+2,h+1,1,1,1,i<8?rim:slate)
   if(i>23&&i<41)p(x,y+len-7,h+1,i%6?slate:ink)
   if(i>37||i>=17&&i<=20)b(x,y+4,h+1,1,2,1,violet)
   if(i>8&&i<34)b(x,y+len-4,h+1,1,1,1,i%7?iron:orange)
  }
  for(const s of sides){
   for(const i of [10,19]){
    const x=i*s,y=i-20
    cut(x,y,2,4,10,5,ink);cut(x,y,7,3,8,1,steel)
    vent(x-2,y-7,8,5,9);b(x-2,y+10,4,5,1,1,violet)
    b(x-2,y-3,-5,5,16,3,iron);for(let j=0;j<3;j++)b(x-1,y+j*4,-6,3,2,1,red)
   }
  }
  cut(0,-12,6,5,14,2,iron,5);cut(0,-18,8,3,6,2,blue,3)
  b(-1,-22,10,3,6,1,ice);b(0,-24,10,1,13,1,iron);vent(-3,-7,8,7,10)
 }else{
  const sea=id==='stormSea',sky=id==='stormSky'
  if(sea){
   hull(0,15,43,7,red)
   for(const t of sides){
    hatch(-6,30*t-5,8,13,11,orange)
    for(const x of [-9,9])vent(x-1,30*t-4,8,4,9)
    for(let j=-4;j<=4;j+=4)for(let k of [-2,2]){b(j-1,30*t+k-1,9,3,3,1,ink);p(j,30*t+k,10,orange)}
   }
  }
  cut(0,0,3,16,18,10,iron,6);cut(0,0,13,13,16,5,slate,5)
  for(const s of sides){
   if(sea)hull(s*23,7,35,9,red)
   if(sky)for(let i=12;i<46;i++){
    const y=Math.floor(i*.46)-21
    b(i*s,y,4,1,34-Math.floor(i*.45),5,steel)
    b(i*s,y,9,1,2,1,i>30?orange:rim)
   }
   for(const t of sides){
    const x=25*s,y=t*20
    for(let j=0;j<=13;j++){
      const a=s*(10+j),d=t*(9+j),z=10-Math.floor(j*.43)
      b(a-4,d-4,z,9,9,7,steel);b(a-2,d-2,z+7,5,5,1,j%5?iron:gold)
    }
    if(sky)turbine(x+6*s,y,3,9,orange)
    else if(sea)gun(x,y,10,orange)
    else{
     cut(x,y,0,8,12,9,ink,3);cut(x,y,9,7,11,4,steel,3)
     for(let j=-9;j<10;j+=3)b(x-8,y+j,2,17,1,4,slate)
     vent(x-4,y-6,13,9,13);b(x+s*6,y-7,13,1,15,1,orange)
    }
   }
   rail(s*14,-5,13,orange);jet(s*8,18,9,4,gold)
   b(s*9-2,6,18,5,8,7,iron);vent(s*9-2,6,25,5,8,orange)
  }
  for(const s of sides){
    if(sky){
      for(let x=22;x<=44;x++){
       const y=Math.floor(x*.46)-21
       b(s*x,y+4,9,1,2,1,x>37?orange:iron)
       b(s*x,y+27-Math.floor(x*.45),9,1,2,1,x%5?slate:iron)
      }
      vent(s*30-3,-3,10,7,8)
    b(s*23-2,-5,10,5,13,2,iron);b(s*23,-4,12,1,10,1,gold)
      b(s*38,-2,10,2,10,1,rim)
    }else if(sea){
      vent(s*23-4,-6,10,9,12)
      b(s*28,-24,10,1,48,1,gold)
    }
  }
  core(0,2,18,9,orange);cut(0,-14,16,8,5,6,iron)
  b(-6,-19,18,13,1,2,red);b(-3,-20,18,7,1,2,gold);b(-1,-21,18,3,1,2,white)
  for(const s of sides)aerial(s*6,11,18,11)
 }
 return m.finish()
}