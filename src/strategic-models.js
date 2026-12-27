import {workshop,ink,iron,steel,slate,rim,silver,white,blue,ice,gold,orange,sides} from './machining.js'
const navy=[24,61,99],mint=[50,224,173],copper=[203,108,38],violet=[172,132,255]
const plans={
 prism:'棱镜激光塔',shore:'双联岸防炮',aegis:'护盾发生器',swarmBay:'蜂群中心',airshop:'航空维修中心',
 yard:'造船厂',dock:'重型船坞',subBay:'潜艇基地',admiral:'海军指挥部',mint:'资源中心',sensorBlue:'雷达站',
 research:'军事研究所',commandBlue:'指挥中心',blueDrone:'巡防无人机',blueSub:'深海潜艇',dread:'重型战列舰',
 oil:'石油平台',airport:'中立机场',port:'海军港口',cache:'废弃军库',relay:'通信中心',factory:'军事工厂',island:'雷达岛',rocket:'导弹基地',hangarPatrol:'战斗机机库',hangarLancer:'重型机库',hangarHammer:'轰炸机机库'
}
export const modelNames=plans
export function strategicHull(id){
 const {box:b,disk:d,bevel:v,gun,vent,aerial,tower,hatch,finish}=workshop()
 const stripe=Object.keys(plans).indexOf(id)>=16?gold:ice
 if(id.startsWith('hangar')){
   const n=id==='hangarHammer'?3:id==='hangarLancer'?2:1,w=10+n*4
   v(0,0,0,w+4,21,2,iron,3)
   for(let j=0;j<6;j++){
     b(-w+j,0,2+2*j,2*(w-j)+1,18,2,j<4?navy:silver)
     if(j<4)b(-w+3,0,2+2*j,2*w-5,9,2,ink)
   }
   b(-w+3,0,10,2*w-5,1,1,ice)
   for(const side of sides){
     for(const y of [1,8,15])b(side*w-1,y,2,3,2,7,slate)
     b(side*(w+1),-18,2,1,18,1,ice)
     vent(side*(w-7)-2,3,14,5,12)
   }
   for(let i=0;i<n;i++){
     const x=Math.round(9*(i-(n-1)*.5))
     b(x,-18,2,1,18,1,gold);b(x-1,-14,3,3,11,2,silver)
     b(x,-15,4,1,6,2,blue)
     for(const side of sides)for(let k=2;k<5;k++)b(x+side*k,-12+k,3,1,3,1,k===4?ice:steel)
   }
   aerial(w+2,11,2,16,ice);return detail(id,finish())
 }
 if(id==='blueDrone'){
   v(0,-2,0,3,8,3,navy);v(0,-5,3,2,3,1,ice)
   for(const s of sides){for(let x=2;x<=13;x++)b(s*x,x-7,0,1,6,2,x>10?blue:silver)
     b(5*s-1,0,1,3,10,3,steel);b(5*s-1,10,2,3,1,2,ice);b(s*10,3,-2,1,7,2,gold)}
   return detail(id,finish())
 }
 if(['blueSub','dread'].includes(id)){
   const sub=id==='blueSub',len=sub?38:54
   for(let y=-len;y<=len;y++){
     const w=Math.round((sub?7:13)*Math.sqrt(1-(y/len)**2))
     b(-w,y,-3,w*2+1,1,6,navy)
     if(w>1)b(1-w,y,3,w*2-1,1,2,sub?iron:rim)
     if(w>3)b(2-w,y,5,w*2-3,1,1,steel)
     if(y%7===0)for(const s of sides)b(s*w,y,2,1,2,2,ice)
   }
   if(sub){
     v(0,1,6,3,8,7,iron);b(-3,-4,12,7,2,1,ice);aerial(0,1,13,7)
     b(-14,26,0,29,5,2,slate);b(-1,29,2,3,7,7,navy)
     for(const s of sides)for(let y=-21;y<-8;y+=5)hatch(s*3-1,y,6,3,4,gold)
   }else{
     tower(0,0,6,ice);tower(0,14,6,ice);aerial(0,1,16,16)
     for(const y of [-35,-20,33,46])gun(0,y,6,gold,3)
     for(const s of sides)for(const y of [-10,6,22])gun(8*s,y,6,ice,2)
   }
   return detail(id,finish())
 }
 if(id==='airport'){
   v(0,0,0,34,50,2,iron,6)
   for(const s of sides){
     b(s*9,-47,2,1,94,1,white);b(s*13,-47,2,1,94,1,gold)
     for(let y=-42;y<45;y+=7){b(s*11,y,2,1,2,1,ice);b(-1,y,2,3,3,1,white)}
     for(const y of [-26,17,35]){v(s*23,y,2,7,8,5,navy);v(s*23,y,7,6,7,2,silver);vent(s*23-4,y-5,9,9,11)}
   }
   tower(24,-5,3);aerial(24,-5,13,10);return detail(id,finish())
 }
 const pier=['yard','dock','port','subBay'].includes(id)
 v(0,0,-2,20,pier?26:17,4,iron,5);v(0,0,2,19,pier?25:16,2,slate,4)
 for(const s of sides){
   b(s*16,-13,4,1,27,1,stripe)
   for(const t of sides){hatch(s*15-2,t*13-2,4,5,5,gold);b(s*18,t*11,4,1,3,2,navy)}
 }
 function mast(x,y,z,r){
   d(x,y,z,4,3,iron);d(x,y,z+3,2,8,steel)
   for(let i=-r;i<=r;i++){
     const offset=Math.round(i*i/(r*2)),h=Math.round(Math.sqrt(r*r-i*i)*.55)
     b(x+i,y+offset,z+11-h,1,2,h*2+1,navy)
     b(x+i,y+offset-1,z+11-h,1,1,h*2+1,i%3?blue:ice)
   }
   b(x,y-6,z+11,1,7,1,gold)
 }
 if(pier){
   b(-10,-24,4,21,43,1,navy)
   for(const s of sides){
     b(s*12-2,-24,4,5,47,4,rim)
     for(let y=-21;y<22;y+=5)b(s*12-2,y,8,5,2,1,gold)
     b(s*14-1,-3,8,3,5,14,steel)
     if(id==='dock'||id==='port')b(s*15-2,13,8,5,5,11,copper)
   }
   b(-16,-3,22,33,5,3,gold);b(-2,-3,19,5,5,4,ink);b(0,-1,10,1,1,10,iron)
   if(id==='dock')b(-16,13,19,33,5,3,gold)
   if(id==='subBay'){v(0,-6,5,4,15,3,iron,4);v(0,-2,8,2,4,3,steel)}
   if(id==='port')tower(0,15,4,ice)
   if(id==='yard')for(const s of sides)for(let i=-18;i<=16;i+=6)b(s*6-1,i,5,3,1,4,rim)
 }else if(id==='shore'||id==='prism'||id==='aegis'){
   d(0,0,4,14,3,navy);d(0,0,7,12,1,ice);d(0,0,8,11,3,steel)
   if(id==='shore'){
     for(const s of sides){gun(s*6,0,11,ice,2);b(s*6-2,-23,15,5,17,3,iron);b(s*6-1,-25,16,3,20,2,silver);b(s*6-2,-25,16,5,3,2,ink)}
   }else if(id==='prism'){
     d(0,0,11,6,7,iron)
     for(let j=0;j<16;j++)b(-3,-j,14+Math.floor(j*.6),7,1,6,j%4?navy:rim)
     b(-2,-17,24,5,2,4,ice);b(-1,-18,25,3,2,2,white)
     for(const s of sides)b(6*s-1,-5,11,3,10,10,blue)
   }else{
     d(0,0,11,3,15,mint)
     for(let z=11;z<=26;z+=5)d(0,0,z,9,2,z===26?white:blue,7)
     for(const s of sides){b(s*8,-2,11,2,5,16,navy);b(s*8,-1,27,2,3,1,ice)}
   }
 }else if(['sensorBlue','island','admiral','commandBlue','relay'].includes(id)){
   v(0,0,4,13,11,6,navy);v(0,0,10,12,10,2,silver)
   if(id==='relay'){for(const s of sides){aerial(s*8,0,12,24);b(s*8-1,-2,19,3,2,9,blue)}mast(0,0,12,5)}
   if(id==='island'||id==='sensorBlue'){mast(0,0,12,id==='island'?14:11);aerial(-12,6,11,13);if(id==='island')aerial(11,5,10,19)}
   if(id==='admiral'||id==='commandBlue'){tower(0,-2,12);aerial(0,0,22,12);for(const s of sides)b(s*9-1,-9,12,3,18,4,steel)
     if(id==='admiral')mast(0,7,12,7);else{b(-8,-9,20,17,3,2,ice);b(-7,-9,22,15,5,2,navy)}}
 }else if(id==='oil'||id==='mint'||id==='factory'){
   for(const s of sides){
     d(s*9,3,4,6,10,silver);d(s*9,3,10,6,2,copper);d(s*9,3,14,6,2,steel);d(s*9,3,16,4,1,gold,3)
     b(s*9-1,-10,4,3,9,3,copper)
     if(id==='factory')for(const x of [6,11]){d(s*x,-9,5,2,x+9,steel);d(s*x,-9,12+x,2,2,orange)}
     if(id==='oil')for(const t of sides)for(let i=0;i<31;i++)b(s*(8-Math.floor(i/5)),t*(7-Math.floor(i/5))-4,5+i,2,2,1,i%6?copper:white)
   }
   if(id==='oil')for(let i=0;i<5;i++)v(0,-4,10+i*6,9-i,8-i,1,steel)
   if(id==='mint'){v(0,-9,4,13,4,5,navy);vent(-10,-11,9,21,5);aerial(0,-7,10,9,gold)}
 }else{
   v(0,0,4,14,12,8,navy);v(0,0,12,13,11,2,silver)
   b(-11,-13,5,23,2,6,ink);b(-11,-14,10,23,1,1,stripe)
   for(const s of sides)vent(s*11-2,-7,14,5,15)
   if(id==='research'){for(let j=0;j<8;j++)d(0,0,14+j,Math.round(Math.sqrt(64-j*j)),1,j%3?blue:ice);aerial(12,11,4,13)}
   if(id==='swarmBay'){for(const s of sides)for(const t of sides){d(s*4,t*5,14,4,2,iron);d(s*4,t*5,16,3,1,ice,2)}}
   if(id==='airshop'){b(-2,-9,14,5,19,1,mint);b(-8,-2,14,17,5,1,mint);aerial(-13,8,13,8)}
   if(id==='cache')for(let k=-1;k<=1;k++){b(k*6-2,-7,14,5,15,6,copper);b(k*6-2,-4,20,5,2,1,gold)}
   if(id==='rocket')for(const side of sides){const x=side*5;d(x,0,14,5,3,iron);d(x,0,17,3,9,white);d(x,0,26,2,3,orange);d(x,0,29,1,2,gold)}
 }
 return detail(id,finish())
}

// Distinct roof plans and superstructures readable from the north-up camera.
function detail(id,source){
 const {box:b,bevel:v,disk:d,hatch,vent,aerial,tower,jet,pin,finish}=workshop(source)
 const cobalt=[39,97,165],signal=[255,89,45],glass=[39,188,211],yellow=[255,197,53]
 const roof=(x,y,z,w,h,trim)=>{
   v(x,y,z,w,h,2,iron);v(x,y,z+2,w-1,h-1,1,trim)
   for(let j=y-h+2;j<y+h-1;j+=3)b(x-w+2,j,z+3,2*w-3,1,1,slate)
 }
 const crate=(x,y,z,c)=>{
   b(x-2,y-4,z,5,9,4,c)
   for(const s of sides){b(x-2,y+3*s,z+4,5,1,1,iron);pin(x+2*s,y-4,z+4,silver)}
 }
 const light=(x,y,z,c)=>{d(x,y,z,2,2,iron);d(x,y,z+2,1,1,c);pin(x,y,z+3,white)}
 if(id==='blueDrone'){
   for(const s of sides){
     d(s*10,6,2,4,2,ink,3);d(s*10,6,4,4,1,blue,3)
     b(s*10-2,6,3,5,1,1,ice);pin(s*10,6,4,white)
     b(s*5,-1,4,1,8,1,cobalt);b(s*5,8,4,1,3,1,ice)
   }
   b(-1,-10,2,3,5,2,steel);pin(0,-10,4,signal)
   return finish()
 }
 if(id==='blueSub'||id==='dread'){
   const sub=id==='blueSub'
   for(const s of sides){
     if(sub){
       for(let y=-24;y<=22;y+=4)b(6*s,y,3,1,2,1,slate)
       b(s*4-1,7,6,3,13,1,navy);vent(s*4-1,8,7,3,10)
       b(2*s,0,13,1,1,6,ink);b(2*s,-1,19,1,3,1,gold)
       b(7*s-3,-14,0,7,4,2,iron)
       jet(3*s,38,0,2,glass)
     }else{
       for(let y=-31;y<31;y+=6)hatch(s*10-1,y,6,3,5,cobalt)
       for(let y=-30;y<=36;y+=4)b(s*9,y,6,1,2,1,white)
       for(let y=-14;y<=22;y+=12)for(let j=0;j<3;j++)d(5*s,y+j*3,7,1,2,ink)
       d(5*s,8,7,3,8,slate);d(5*s,8,15,3,2,signal,2);d(5*s,8,15,2,2,ink)
       b(6*s,-40,6,1,10,1,ice);light(9*s,25,7,s===1?mint:signal)
     }
   }
   if(!sub){b(-8,1,29,17,3,2,iron);b(-7,0,30,15,1,1,glass);aerial(0,1,31,6)}
   else{d(0,-28,6,3,1,ink);d(0,-28,7,2,1,glass,1)}
   return finish()
 }
 if(id.startsWith('hangar')){
   const heavy=id==='hangarLancer',bomb=id==='hangarHammer',w=bomb?22:heavy?18:14
   const trim=bomb?signal:heavy?gold:ice
   for(const side of sides){
     for(let j=0;j<6;j++)b(side*(w-j),0,4+j*2,1,18,1,j%2?rim:steel)
     for(const y of [-16,-8,0])light(side*(w+2),y,2,trim)
     b(side*(w-3),0,5,1,1,6,trim)
     if(bomb)for(let j=0;j<3;j++)crate(side*(w-3),-14+j*10,2,j%2?iron:copper)
     if(heavy){d(side*11,11,12,5,4,navy);d(side*11,11,16,4,1,trim,3);vent(side*11-2,9,17,5,5)}
   }
   if(bomb){b(-21,4,16,43,2,2,copper);for(const s of sides)b(s*20,4,3,2,2,13,gold);roof(0,12,14,8,4,iron)}
   else if(!heavy){v(-10,13,10,5,6,7,navy);v(-10,13,17,6,6,2,glass);v(-10,13,19,6,6,1,white);aerial(-10,12,20,7)}
   for(let k=-5;k<=5;k++)b(k,Math.abs(k)+2,14,1,3,1,trim)
   return finish()
 }
 if(id==='airport'){
   for(const s of sides){
     for(const y of [-42,-36,34,40])for(let k=1;k<=3;k++)b(k*2*s,y,3,1,4,1,white)
     for(let y=-38;y<40;y+=8)b(30*s,y,2,2,5,1,slate)
     for(let y=-16;y<6;y+=10)if(s<0){d(-23,y,2,5,7,white);d(-23,y,9,4,2,copper);d(-23,y,11,3,1,steel)}
   }
   b(19,-8,20,11,2,2,glass);aerial(24,-6,22,11,gold)
   return finish()
 }
 // Separate shipyards by crane type, mooring layout and hull under construction.
 if(['yard','port','dock','subBay'].includes(id)){
   for(const s of sides){
     for(let j=-23;j<=22;j+=6){
       b(18*s-1,j,4,3,4,1,iron);pin(s*18,j+1,5,j%3?gold:ice)
       b(10*s,j,5,1,2,3,ink)
     }
     b(s*14,-23,9,1,47,1,iron)
     for(let k=0;k<12;k++)b(s*14-1,-3,9+k,3,1,1,k%3?copper:gold)
     if(id==='dock'){b(s*16-2,13,19,5,5,5,signal);b(16*s,-1,23,1,17,1,iron)}
     if(id==='port')for(let j=0;j<3;j++)crate(s*6,-18+j*11,5,[signal,cobalt,gold][j])
     if(id==='yard')b(s*5,-17,6,1,34,4,steel)
     if(id==='subBay'){
       for(let j=0;j<9;j++)b(s*(10-j)-1,5,6+j,3,13,2,j%3?navy:rim)
       light(s*12,19,9,signal)
     }
   }
   b(-15,-3,25,31,1,1,white)
   b(4,-5,21,6,7,6,navy);b(4,-6,24,6,1,2,glass)
   if(id==='dock'){v(0,-1,5,7,19,4,iron,7);v(0,-1,9,6,18,1,rim,6);tower(0,6,10);hatch(-3,-15,10,7,10,signal)}
   if(id==='port'){aerial(-17,17,5,23);b(-19,13,27,4,10,2,orange)}
   if(id==='subBay')b(-3,5,15,7,13,2,steel)
   return finish()
 }
 const trim=({prism:violet,shore:gold,aegis:mint,airshop:mint,swarmBay:yellow,cache:copper,research:violet,rocket:signal,oil:orange,mint:gold,factory:signal,relay:gold})[id]||ice
 for(const s of sides){
   b(18*s,-9,4,1,19,1,iron)
   for(let y=-8;y<=9;y+=4)b(18*s,y,5,1,2,1,trim)
   if(id==='shore'){for(let j=0;j<5;j++)b(6*s-2,-18+3*j,18,5,1,1,j%2?slate:iron);hatch(s*6-3,6,12,7,6,gold)}
   if(id==='prism'){b(s*7,-4,20,1,10,2,trim);for(let j=0;j<4;j++)b(s*4,-j*4,18+j*2,1,2,3,violet)}
   if(id==='aegis')for(let j=0;j<15;j++){const x=Math.round(14*Math.cos(j*.113));b(s*x-1,-1,13+j,3,3,1,j%3?navy:mint)}
   if(id==='sensorBlue')roof(10*s,5,12,4,6,cobalt)
   if(id==='island'){d(13*s,-9,4,5,5,iron);d(13*s,-9,9,5,2,gold,4);aerial(s*13,-9,10,11)}
   if(id==='relay')for(let j=0;j<4;j++)b(8*s-2,-3,19+j*3,5,1,1,white)
   if(id==='admiral'){for(let y=-8;y<9;y+=6)hatch(10*s-2,y,16,5,5,glass);aerial(15*s,-9,6,17)}
   if(id==='commandBlue'){roof(s*11,2,15,5,9,navy);b(11*s,-8,17,2,19,1,ice)}
   if(id==='factory'){roof(10*s,4,17,6,8,iron);for(let j=0;j<3;j++)b(s*11-2,-9,16+j*3,5,2,1,white)}
   if(id==='mint'){d(s*9,3,17,5,1,navy);d(s*9,3,18,4,1,gold,3);b(s*9-1,1,18,3,5,1,gold)}
   if(id==='oil')for(let k=0;k<3;k++){b(s*14-1,-12,5+5*k,3,2,5,k===1?white:copper);light(s*14,-12,20,signal)}
   if(id==='swarmBay')for(const t of sides){
     d(s*6,t*6,14,5,3,navy);d(s*6,t*6,17,5,1,yellow,4)
     b(s*6-2,t*6,18,5,1,1,silver);b(s*6,t*6-3,18,1,6,1,ice)
   }
   if(id==='airshop'){b(s*13,-12,7,3,26,3,mint);b(s*13,-11,10,3,23,2,white);light(s*14,11,12,mint)}
   if(id==='research'){v(s*13,0,6,4,11,8,navy);b(s*13,-8,14,2,18,2,violet);d(s*13,7,16,3,2,white)}
   if(id==='cache'){crate(s*11,-5,14,iron);crate(s*11,6,14,copper);for(let j=0;j<4;j++)b(s*8-2,4+j,20,4-j,1,1,slate)}
   if(id==='rocket'){b(s*11,-6,14,2,13,8,steel);for(let j=0;j<5;j++)b(s*11-1,-5+j*2,22,4,1,1,signal);aerial(s*12,10,12,13)}
 }
 if(id==='mint'){b(-2,-9,10,5,24,3,ink);for(let i=0;i<8;i++)b(-1,-8+3*i,13,3,2,1,i%2?gold:copper)}
 if(id==='oil'){v(0,-4,36,4,4,1,gold);aerial(0,-4,37,7,signal)}
 if(id==='research')d(0,0,19,9,1,violet,8)
 if(id==='commandBlue'){v(0,-8,23,9,4,2,white);b(-7,-12,23,15,1,1,glass)}
 if(id==='aegis')d(0,0,28,6,1,mint,5)
 if(id==='relay')b(-8,1,30,17,2,1,gold)
 return finish()
}
