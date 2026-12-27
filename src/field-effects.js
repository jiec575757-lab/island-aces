// Local emitter coordinates use the same axes and scale as the voxel meshes.
const rgb=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r
const hot=rgb(255,124,36),gold=rgb(255,204,74),sun=rgb(255,250,177),red=rgb(249,58,32)
const sky=rgb(70,194,255),aqua=rgb(103,255,244),white=rgb(231,255,255),purple=rgb(190,115,255)
const {sin,cos,PI}=Math
const sides=[-1,1]
export function fieldEffects(a,sc,t,plot,groundAt){
 const id=a.model
 if(a.dead||a.masked||a.submerged)return
 const c=cos(a.yaw),s=sin(a.yaw)
 const at=(x,y,z,col,r=.48,bias=1.5)=>plot(a.x+(c*x-s*y)*sc,a.y+(s*x+c*y)*sc,a.z+z*sc,col,r*sc,5,bias)
 const blink=(x,y,z,col,h)=>{at(x,y,z,col,h*1.45);at(x,y,z,sun,h*.53,2)}
 function burn(x,y,z,length,color){
  const len=length*(.91+.09*sin(t*26+x))
  for(let i=0;i<=12;i++){
   const u=i/12
   at(x+sin(i+t*23)*u*.38,y+u*len,z,i<3?white:i<7?color:color===gold?hot:color,1.2-u)
  }
 }
 function plume(x,y,z,seed,k){
  for(let j=0;j<12;j++){
   const u=(t*.41+j*.079+seed)%1
   const v=sin(j*3+seed+u*5)
   at(x+k*(u*u*9+v*1.4),y+k*sin(j+u*4),z+u*k*24,u<.1?gold:u<.24?hot:u<.47?rgb(52,51,62):rgb(94,90,99),k*(1.2+u*2.4)*(u>.8?5-5*u:1))
   if(j%2===0)at(x+sin(j*2+u)*5*k,y+v*3,z+u*k*18,j%4?gold:hot,.47*(1-u))
  }
 }
 if(id==='strip'){
  for(let j=-40;j<27;j+=6)for(const side of sides){
   const pulse=((j+40+t*38)%66)<7
   at(side*7,j,1.7,pulse?white:aqua,pulse?.87:.28)
  }
 }else if(id==='core'){
  if(t%1.35<.28)blink(5,-6,42.5,red,.9)
  if(a.hp<a.maxHp*.56)plume(-6,3,25,1,.86)
  if(a.hp<a.maxHp*.27)plume(5,-10,15,2,1.32)
 }else if(id==='light'){
  const angle=t*.72+a.x
  for(let j=0;j<65;j++){
   const d=2+j*1.8
   for(const side of sides){
    const b=angle+side*.052
    at(cos(b)*d,sin(b)*d,27-j*.36,j<11?sun:j<34?rgb(232,202,110):rgb(154,153,119),.8-j*.01)
   }
  }
  blink(0,0,27,gold,3)
 }else if(id==='buoy'||id==='breakwater'){
  if((t+.05*a.x)%2<.48)blink(0,0,id==='buoy'?14:12,id==='buoy'?hot:aqua,1.6)
 }else if(id==='vent')plume(0,0,18,a.x%1,.92)
 else if(id==='block'){
  if((t+a.y*.01)%2<.37)blink(5,4,40,red,.62)
 }else if(a.type==='boss'){
  const phase=a.phase||1
  if(id==='boss0'||id==='boss2'){
   for(const side of sides)for(let j=0;j<8;j++){
    const x=id==='boss0'?-3:side*16
    at(x+side*5,36-((j*10+t*22)%80),id==='boss0'?10:12,id==='boss0'?gold:aqua,.64)
   }
   if(id==='boss2')for(let i=0;i<18;i++)at(9*cos(t*3+i*.35),9*sin(t*3+i*.35),16,i%3?sky:white,.65)
  }
  if(id==='boss1'||id==='stormSky'){
   for(const side of sides)for(const end of sides){
    const x=side*(id==='boss1'?35:31),y=end*(id==='boss1'?12:20)
    for(let j=0;j<4;j++)for(let k=1;k<8;k++){
     const r=t*8+j*PI/2+.065*k
     at(x+k*cos(r),y+k*sin(r),id==='boss1'?3:6,k>6?gold:rgb(135,169,188),.46)
    }
   }
   if(id==='boss1')for(const side of sides)for(const x of [16,22])burn(side*x,35,0,10,gold)
  }
  if(id==='boss3'){
   plume(0,0,30,1,1.32)
   for(let j=0;j<44;j++){
    const r=t*.21+j*2.4,u=(j*.714+t*.68)%1,x=a.x+cos(r)*86,y=a.y+sin(r)*86
    plot(x,y,groundAt(x,y)+3+u*18,u>.45?hot:gold,1.65*(1-u),3)
   }
  }
  if(id==='boss4'){
   for(const side of sides)for(let j=0;j<26;j++){
    const u=(j*.217+t*.74)%1
    at(side*(24+u*4),j*2.9-34,Math.sin(j*3)*.4+u*3, j%3?white:sky,1.15*(1-u))
   }
  }
  if(id==='boss5'){
   for(let k=0;k<4;k++)for(let j=0;j<18;j++){
    const b=t*(.64+.08*phase)+k*PI/2-j*.043
    at(cos(b)*30,sin(b)*30,7.5,j<4?white:aqua,1.32-j*.06)
   }
  }
  if(id==='boss6')for(const side of sides)for(const x of [10,19])burn(side*x,x-9,4,10,purple)
  if(id==='stormSky'||id==='stormSea'||id==='boss7'){
   for(const side of sides){
    burn(side*8,19,9,9,gold)
    if(sin(t*5+side)>.2)blink(side*9,8,26,hot,.95)
   }
  }
  if(phase>1)plume(-8,4,id==='boss6'?6:12,2,.74)
  if(phase>2)plume(7,9,id==='boss6'?5:14,1,.94)
 }
}
