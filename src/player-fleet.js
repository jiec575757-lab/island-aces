import {workshop,sides} from './machining.js'
// The first airframe also appears outside combat and in the original 34×46 slice viewer.
export function petrel(slices){
 for(const s of sides){
  const put=(x,y,z,n)=>{slices[z][34*y+(s<0?16-x:17+x)]=n}
  for(let j=0;j<11;j++){
   const y=10+j,h=j<2||j>8?8:10
   for(let z=6;z<h;z++){put(0,y,z,34);put(1,y,z,2)}
   put(0,y,h,j===7?3:j<4?(s<0?38:37):35)
   put(1,y,h-1,j===7?2:36)
  }
  for(let x=5;x<=16;x++){
   const y=13+x
   for(let j=0;j<8;j++)put(x,y+j,5,j===0?7:j===1?3:j<4?x>9?20:5:j===6?2:4)
   for(let j=1;j<6;j++)put(x,y+j,4,3)
   if(x===16)put(x,y+3,6,s<0?21:38)
  }
  for(let j=0;j<12;j++){
   put(4,18+j,7,j<2?8:j<5?2:j%2?5:3)
   put(5,18+j,7,j<2?6:j<5?1:j===9?21:4)
   put(3,23+j,8,j%4?5:7)
   put(0,23+j,8,j<2?20:3)
  }
  for(let j=0;j<9;j++){
   put(8,33+j,6,j<3?4:3)
   for(let k=7;k<=7+Math.min(5,j);k++)put(8,33+j,k,k>=11?20:k===10?7:3)
  }
  for(let x=0;x<4;x++){
   for(let y=37;y<43;y++)put(x,y,7,y===41?7:x===0||x===3?2:y%2?4:6)
   for(let k=3;k<=6;k++)put(x,43,k,x===0||x===3||k===3||k===6?2:51)
  }
 }
 return slices
}
// Span and chord at the wingtip also define the two condensation trail emitters.
export const tips=[[15.5,33],[15,34],[22,28],[17,31],[25,36],[29,31],[23,30],[26,32]]
const cache=new Map()
export function airframe(id,pivot){
 if(cache.has(id))return cache.get(id)
 const {box:b,pin:p,bevel:cut,disk,finish}=workshop()
 const [span]=tips[id],ghost=id===4,heavy=id===2||id===5,white=id===3||id===7
 const metal=ghost?3:white?7:heavy?5:6
 const [front,sweep,depth,taper]=[[],[15,1.42,19,1.14],[16,.32,19,.4],[18,.63,16,.46],[8,1.16,28,1.02],[15,.46,20,.5],[16,.46,16,.38],[16,.61,20,.48]][id]
 for(let y=0;y<=41;y++){
  const w=Math.min(heavy?6:5,Math.floor(y/(id===1?3:2)),3+Math.floor((42-y)/3))
  const h=y<3?1:y<7?2:y>34?2:3
  b(-w,y,5-h,w*2+1,1,h*2,ghost?2:3)
  if(w>0){
   b(-w,y,5-h,w*2+1,1,1,2)
   for(const s of sides){
    p(s*w,y,4+h,y%7?ghost?3:4:2)
    if(y>7&&y<15)p(s*w,y,5,y<12?19:7)
   }
  }
  b(-w,y,5+h,w*2+1,1,1,y<4?3:metal)
  if(w>=2)b(1-w,y,6+h,2*w-1,1,1,ghost?3:y<8?7:5)
 }
 // Raised glass, curved front, frame dividing the two stations on the large types.
 const wide=heavy||id===7,cy=ghost?8:10
 for(let i=0;i<(wide?14:11);i++){
  const w=Math.min(wide?3:2,1+Math.floor(i/2)),y=cy+i,h=i<2||i>(wide?11:8)?10:11
  b(-w,y,7,2*w+1,1,h-6,2)
  b(1-w,y,h,2*w-1,1,1,i===6||i===11?3:i<3?37:35)
  if(i!==6&&i!==11)p(1-w,y,h,i<4?38:36)
 }
 for(const s of sides){
  const q=(x,y,z,w,d,h,n)=>b(s===1?x:1-x-w,y,z,w,d,h,n)
  for(let x=4;x<=span;x++){
   const k=x-4,y=front+Math.floor(k*sweep),len=Math.max(4,Math.round(depth-taper*k))+(ghost?Math.abs(x%8-4):0)
   const top=x<9?7:6
   q(x,y,3,1,len,top-3,ghost?2:3)
   q(x,y,top,1,len-1,1,x%7===0?metal-1:metal)
   q(x,y,top,1,1,1,ghost?5:8)
   q(x,y+len-3,top,1,2,1,x%5?4:2)
   if(x>span-5||x>=8&&x<=9)q(x,y+1,top,1,Math.min(x>span-3?len-2:2,len-1),1,x===span?18:20)
   if(x===span)p(s*x,y+2,top+1,s===1?38:21)
   if(!ghost&&x>10&&x<span-4)q(x,y+3,top,1,1,1,metal-2)
  }
  // Control surface seams, access doors and alternating wingtip strobes.
  for(let x=10;x<span-3;x++){
   const k=x-4,y=front+Math.floor(k*sweep),len=Math.round(depth-taper*k)
   if(len>=9){
    p(s*x,y+len-4,6,x%4?3:7)
    if(x%5===2){p(s*x,y+4,6,7);p(s*x,y+5,6,4)}
   }
  }
  q(1,6,8,1,2,1,ghost?4:7)
  q(3,12,9,1,3,1,ghost?4:6)
  // Intake ramps and exhaust collars share their axes with the flame renderer.
  const engine=Math.round(1.96*[1,.8,1.42,1.15,.93,1.65,1.26,1.48][id])
  q(4,15,4,3,18,4,metal-1);q(4,14,5,3,1,3,1);q(4,14,8,3,5,1,metal)
  for(let j=19;j<=26;j+=2)q(4,j,8,3,1,1,2)
  q(engine-1,26,3,3,18,5,3)
  for(let y=26;y<=41;y++)q(engine-1,y,8,3,1,1,y===40?7:y===35?20:y>35?y%2?2:4:metal-1)
  q(engine-1,43,3,3,1,4,1);q(engine,43,4,1,1,2,52)
  if(!ghost){
   const x=[0,6,10,7,0,13,9,11][id]
   q(3,32,4,x-2,8,2,metal-2)
   for(let j=0;j<9;j++){
    const h=Math.min(7,2+Math.floor(j*1.3))
    q(x,32+j,5,1,1,h,metal-2);q(x,32+j,h+4,1,1,1,j>=4?20:7)
    if(h>=6)q(x,32+j,9,1,1,1,7)
   }
  }
  if(id===1){
   for(let x=3;x<10;x++)q(x,8+x,5,1,4,2,x<8?6:20)
   q(4,24,9,1,11,1,20);q(12,27,4,1,10,2,7)
  }else if(id===2){
   cut(s*8,24,2,3,11,6,3);q(6,13,8,5,20,1,6)
   for(let j=15;j<32;j+=4){q(6,j,9,5,3,1,4);q(7,j,10,3,1,1,20)}
   q(15,14,2,4,17,5,3);q(15,16,7,4,12,1,5);q(15,18,8,4,2,1,20)
   q(16,7,4,2,8,2,2);q(16,8,6,1,6,1,7)
  }else if(id===3){
   for(const x of [10,15]){
    q(x-1,17,2,3,19,5,3);q(x-1,18,7,3,14,1,8)
    q(x-1,20,8,3,3,1,20);q(x,13,4,1,5,2,37)
    for(let y=26;y<32;y+=2)q(x-1,y,8,3,1,1,4)
   }
  }else if(ghost){
   for(let x=4;x<=18;x++){const y=8+Math.floor((x-4)*1.16);q(x,y+4,7,1,3,1,x%6===0?5:2)}
   q(7,18,6,4,15,2,2);q(7,19,8,4,1,1,6);q(8,22,8,2,8,1,3)
   q(7,32,7,4,1,1,19)
  }else if(id===5){
   for(const x of [10,21]){
    const y=x===10?12:19
    cut(s*x,y+10,2,3,10,6,3);q(x-2,y,8,5,18,1,5)
    q(x-1,y,4,3,1,3,1);q(x-2,y+3,9,5,2,1,20)
    for(let i=7;i<14;i+=2)q(x-1,y+i,9,3,1,1,2)
    q(x-1,y+20,4,3,1,2,51)
   }
   for(const x of [15,18,25]){q(x-1,19,1,3,12,3,2);q(x,16,2,1,7,1,20)}
  }else if(id===6){
   cut(s*21,26,3,2,11,5,3)
   for(let j=18;j<=35;j+=4)q(19,j,8,5,2,1,20)
   q(21,10,5,1,9,1,7);q(21,9,5,1,2,1,38)
   q(12,21,6,2,8,3,4);q(12,23,9,1,1,4,37)
  }else if(id===7){
   cut(s*14,27,2,4,9,6,4)
   q(11,19,8,7,17,1,7);q(11,22,9,7,3,1,20)
   for(let y=26;y<34;y+=2)q(12,y,9,5,1,1,2)
   q(13,36,4,3,1,2,36);q(21,26,6,2,8,1,20)
   q(9,18,6,1,6,6,4);q(9,18,12,1,3,1,38)
  }
 }
 for(const s of sides){
  const a=[0,6,10,7,0,13,9,11][id]
  if(a)for(let j=34;j<40;j++)p(s*a,j,7,j===35?7:j===36?20:4)
  if(id===2||id===5){
   const x=id===2?17:10
   for(const i of id===2?[x]:[10,21]){
    const y=id===2?14:i===10?12:19
    for(let h=0;h<4;h++)p(s*(i-1+h%2),y,5+Math.floor(h/2),1)
    for(let k=0;k<3;k++)p(s*(i-1+k),y,7,7)
   }
  }
  if(id===7)for(let j=0;j<3;j++)b(s*14-2,18,4+j,5,1,1,j===1?36:2)
 }
 for(let j=25;j<37;j+=3)b(-1,j,9,3,2,1,j===25?20:3)
 if(id===6){
  b(-2,25,7,5,4,5,3);disk(0,27,11,9,1,2);disk(0,27,12,9,1,7,8);disk(0,27,12,7,1,4)
  b(-8,26,12,17,2,1,20);disk(0,27,12,2,1,38)
 }
 const rows=Array.from({length:13},()=>({a:[],b:[],c:[]}))
 for(const [x,y,z,c] of finish()){rows[z].a.push(x);rows[z].b.push(pivot-y);rows[z].c.push(c)}
 cache.set(id,rows);return rows
}