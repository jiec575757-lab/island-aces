// Local axes: bow toward -Y, dorsal surfaces toward +Z. Dimensions in voxels.
export const ink=[15,22,33],iron=[39,50,65],steel=[66,82,103],slate=[95,114,133],rim=[149,170,183],silver=[200,216,219],white=[241,240,209],red=[201,55,26],orange=[255,106,32],gold=[255,191,61],blue=[37,153,193],ice=[100,245,245],violet=[176,115,240],sides=[-1,1]
export function workshop(source=[]){
 const cells=new Map(),key=(x,y,z)=>x*1048576+y*1024+z
 for(const v of source)cells.set(key(...v),v)
 function box(x,y,z,w,d,h,c){
  for(let i=x;i<x+w;i++)for(let j=y;j<y+d;j++)for(let k=z;k<z+h;k++){
   if(c)cells.set(key(i,j,k),[i,j,k,c])
   else cells.delete(key(i,j,k))
  }
 }
 const pin=(x,y,z,c)=>box(x,y,z,1,1,1,c)
 function bevel(x,y,z,rx,ry,h,c,cut=2){
  for(let i=-ry;i<=ry;i++){
   const r=rx-Math.max(0,Math.abs(i)-ry+Math.min(rx,ry,cut))
   box(x-r,y+i,z,2*r+1,1,h,c)
  }
 }
 function disk(x,y,z,r,h,c,inner=0){
  for(let i=-r;i<=r;i++){
   const t=Math.floor(Math.sqrt(r*r-i*i)),gap=Math.abs(i)>=inner?0:Math.ceil(Math.sqrt(inner*inner-i*i))
   if(!gap)box(x-t,y+i,z,t*2+1,1,h,c)
   else for(const s of sides)box(x+(s<0?-t:gap),y+i,z,t-gap+1,1,h,c)
  }
 }
 function vent(x,y,z,w,d,c=slate){
  box(x,y,z,w,d,1,ink)
  for(let j=1;j<d;j+=2)box(x+1,y+j,z,w-2,1,1,c)
 }
 function hatch(x,y,z,w,d,tint=gold){
  box(x,y,z,w,d,1,ink);box(x+1,y+1,z,w-2,d-2,1,steel)
  box(x+1,y+1,z,w-2,1,1,rim);box(x+1,y+d-2,z,2,1,1,tint)
 }
 function gun(x,y,z,tint=orange,n=2){
  disk(x,y,z,5,2,iron);bevel(x,y,z+2,4,4,3,slate)
  bevel(x,y,z+5,3,3,1,rim);box(x-2,y+2,z+4,5,2,1,ink)
  box(x-1,y+3,z+4,3,1,1,tint)
  for(let i=0;i<n;i++){
   const u=x+2*i-n+1
   box(u,y-10,z+4,1,9,2,iron);box(u,y-13,z+5,1,9,1,silver)
   box(u,y-14,z+5,1,3,1,ink);pin(u,y-11,z+5,tint)
  }
  for(const s of sides)box(x+s*4,y-1,z+3,1,3,1,tint)
 }
 function aerial(x,y,z,h,c=ice){
  box(x-1,y-1,z,3,3,3,steel);box(x,y,z+3,1,1,h-2,silver)
  box(x-3,y,z+h-3,7,1,1,iron);pin(x,y,z+h+1,c)
 }
 function tower(x,y,z,c=ice){
  bevel(x,y,z,6,8,5,steel);bevel(x,y,z+5,5,7,5,iron)
  for(const s of sides){
   box(x+s*5,y-4,z+6,1,9,2,c);box(x+s*5,y,z+6,1,1,2,iron)
   box(x-3,y+s*7,z+6,7,1,2,blue);pin(x,y+s*7,z+7,c)
   vent(x+s*5-1,y-4,z+5,3,7)
  }
  bevel(x,y,z+8,6,8,1,silver);bevel(x,y,z+9,4,5,2,slate)
  box(x-1,y,z+11,3,3,6,iron);box(x-5,y,z+16,11,2,2,rim)
  box(x-4,y+1,z+16,9,1,1,c);aerial(x+3,y+3,z+11,8,orange)
 }
 function jet(x,y,z,r,c=orange){
  for(let k=-r;k<=r;k++){
   const a=r-Math.max(0,Math.abs(k)-r+1)
   box(x-a,y-4,z+k,2*a+1,5,1,Math.abs(k)===r?slate:iron)
   if(Math.abs(k)<r){
    box(x-a+1,y,z+k,2*a-1,1,1,ink)
    if(Math.abs(k)<r-1)box(x-a+2,y+1,z+k,2*a-3,1,1,c)
   }
  }
  pin(x,y+1,z,white)
 }
 function runway(x,y,z,length,trim=gold){
  box(x-6,y,z,13,length,1,iron)
  for(let j=0;j<length;j+=7)box(x,y+j,z,1,Math.min(4,length-j),1,white)
  for(const s of sides){
    box(x+s*5,y,z,1,length,1,rim)
    for(let j=2;j<length-1;j+=6)box(x+s*6,y+j,z,1,2,1,trim)
    for(let i=1;i<5;i++)pin(x+s*i,y+i+6,z,trim)
  }
  for(let i=-4;i<=4;i+=2)box(x+i,y+1,z,1,3,1,white)
 }
 return {box,pin,bevel,disk,vent,hatch,gun,aerial,tower,jet,runway,finish:()=>[...cells.values()]}
}