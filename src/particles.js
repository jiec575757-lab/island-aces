// Sample trajectories from event age. No coupling to the simulation's random stream.
const rgb=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r
const white=rgb(255,255,225),gold=rgb(255,208,66),hot=rgb(255,127,28),fire=rgb(209,54,20)
const soot=rgb(50,46,57),char=rgb(83,77,81),ash=rgb(130,127,127)
const foam=rgb(225,255,255),surf=rgb(123,222,240),sea=rgb(40,158,196),blue=rgb(53,187,255)
const earth=rgb(114,86,62),sand=rgb(212,168,103),dust=rgb(240,211,157)
const sin=Math.sin,cos=Math.cos
const rays=Array.from({length:48},(_,i)=>{
 const a=2.39996323*i
 return [cos(a),sin(a),.5+.5*sin(i*168.2+4),.5+.5*cos(i*54.4)]
})
export function drawParticles(e,plot,groundAt,span=24){
 const u=1-e.life/e.maxLife,age=e.maxLife*u,r=e.size
 const yaw=e.yaw||0,c=cos(yaw),s=sin(yaw)
 if(e.kind==='flare'){
  for(const side of [-1,1])for(let k=0;k<6;k++)for(let j=7;j>=0;j--){
   const t=u-k*.024-j*.024
   if(t<0)continue
   const x=side*(span*.29+(1-Math.exp(-2*t))*r*(.33+k*.12)),y=span*.42+t*(92-k*11)
   plot(e.x+c*x-s*y,e.y+s*x+c*y,e.z+4*t*k-36*t*t+j*.5,
        j>4?ash:j>2?hot:j?gold:white,(j?1:2.3)*(1-t),3)
  }
  return
 }
 if(e.medium==='shield'){
  for(let i=-18;i<=18;i++){
   const a=yaw+i*.052,d=span*(.96+.16*u)-Math.abs(i)*.13
   plot(e.x-sin(a)*d,e.y+cos(a)*d,e.z+sin(i*.35)*u*4,Math.abs(i)<10*(1-u)?foam:blue,1.8*(1-u),3,4)
  }
  return
 }
 const soil=e.medium==='soil',water=e.medium==='water',ship=e.medium==='marine'
 const surface=soil||water||ship,small=r<=6
 const drift=(1-Math.exp(-2.8*age))*(e.carry||0)/2.8
 const x=e.x+s*drift,y=e.y-c*drift,z=e.z
 const stride=small?6:23,theta=sin(e.x*3.7+e.y*7.3),ct=cos(theta),st=sin(theta)
 // Expanding pressure front at the impact surface.
 if(surface&&(!small||water)&&u<.84){
  const rad=r*(.4+Math.sqrt(u)*2.25),floor=ship?.7:z+.65
  for(let i=0;i<48;i++){
   const [dx,dy,h]=rays[i]
   if(h<u*.65)continue
   plot(x+dx*rad,y+dy*rad,floor+(.5-u)*h,soil?sand:h>.6?foam:surf,r*.085*(1-u),3)
  }
 }
 // Expanding airburst shell or a low skirt of sea spray.
 if(!small&&u<.38){
  const front=Math.sqrt(u/.38),radius=r*(.34+front*1.69)
  for(let j=0;j<84;j++){
   const a=j*Math.PI/42+theta,b=sin(a*4+u*5)
   if(sin(j*1.47)<front*1.45-1)continue
   const d=radius*(1+.033*b)
   if(!surface)plot(x+d*cos(a),y+d*sin(a),z+b*2,front<.59?gold:ash,(1-front)*r*.057,2)
   if(water||ship){
    const f=ship?1:z+.5,k=r*(.38+.58*front),h=Math.max(0,1-front)*k
    plot(x+k*cos(a),y+k*sin(a),f+h*(1.7+b),j%4?foam:surf,h*.28,4)
   }
  }
 }
 // Secondary fireballs ignite behind the advancing front.
 if(!small&&!water&&u<.6)for(let j=0;j<5;j++){
   const [vx,vy,k,h]=rays[j*3],t=(u-.045-j*.042)*2.8
   if(t<0||t>=1)continue
   const v=r*(.4+h*.6)*(1+.36*t),a=x+(vx*ct-vy*st)*v,b=y+(vy*ct+vx*st)*v
   const f=z+r*(.14+t*(.66+k)),w=r*Math.sqrt(t)*(1-t)*(.5+k*.49)
   plot(a,b,f,fire,w,8);plot(a,b,f+w*.19,t<.41?gold:hot,w*.7,6)
   if(t<.26)plot(a,b,f,white,w*.33,4)
 }
 // A layered smoke column grows as the core cools. Each lobe has a lit shoulder.
 if(!small&&!water){
  for(let i=12;i>=0;i--){
   const [dx,dy,h,k]=rays[i],t=u-k*.17
   if(t<0||t>.74+.26*k)continue
   const a=r*(.14+.62*Math.sqrt(t))*(i%3===0?.28:1),d=r*(.22+.28*h)*Math.min(1,(1-t)*3.4)
   const px=x+dx*a+r*t*.67,py=y+dy*a,pz=z+r*(t*(1.3+1.4*h)+k*.47)
   const brown=soil&&i%2
   plot(px,py,pz,brown?earth:t<.18?fire:t<.5?soot:char,d,13)
   plot(px-d*.24,py-d*.18,pz+d*.33,brown?sand:t<.16?hot:t<.44?char:ash,d*.69,10)
  }
 }
 if(!water&&u<.46){
  const heat=1-u/.46,size=r*heat*(.4+Math.min(1,u*10))
  for(let i=0;i<(small?3:10);i++){
   const [dx,dy,h,k]=rays[i],off=size*(.2+h*.52),a=x+off*dx,b=y+off*dy,f=z+off*(k-.38)+u*r
   plot(a,b,f,heat>.73?hot:fire,size*.41,11,r*.36)
   plot(a,b,f+.12*size,heat>.52?gold:hot,size*.28,8,r*.4)
  }
  plot(x,y,z+u*r,heat>.47?white:gold,size*.48,12,r*.5)
  if(u<.14)for(let i=-8;i<=8;i++)plot(x+i*r*.21,y,z,Math.abs(i)>4?gold:white,.88,2,r*.6)
 }
 // Ballistic fragments lose horizontal speed to drag. A hard surface allows one short rebound.
 for(let i=0;i<stride;i++){
  const [a,b,h,k]=rays[i],dx=a*ct-b*st,dy=b*ct+a*st
  const spray=water||(ship&&i%2===0),metal=!small&&!spray&&i%3===0
  if(u>(metal?.74:.4)+k*(metal?.26:.47))continue
  const speed=r*(.65+1.95*k)*(spray?.62:1)
  const lift=r*(spray?4+6*h:surface?2+4*h:h*5-1.65)
  const gravity=small?r*4:Math.max(48*e.maxLife**2,r*5)
  for(let j=metal?1:3;j>=0;j--){
   const t=u-.022*j
   if(t<0)continue
   const d=speed*(1-Math.exp(-3*t)),px=x+dx*d,py=y+dy*d
   let pz=z+t*(lift-gravity*t)
   const floor=surface?ship?0:z:groundAt(px,py)
   if(pz<floor){
    if(!metal||pz<floor-r)continue
    pz=floor+(floor-pz)*.28
   }
   const color=spray?(j>1?sea:h>.42?foam:surf):metal?(sin(t*38+i)>0?ash:soot):
       soil&&i%2?(j?earth:dust):j>1?fire:j===1?hot:u<.24?white:gold
   const size=(metal||spray?.092:.051)*r*(1-j*.18)*(1-u)
   plot(px,py,pz,color,size,4,small?5:1)
   if(metal)plot(px+cos(t*23+i)*size*1.7,py,pz+sin(t*23+i)*size*1.7,u<.34?hot:char,size*.7,3)
  }
 }
}
