// Draw in the aircraft's rolling frame so the emitters turn with the wings.
const rgb=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r
const ivory=rgb(255,252,210),amber=rgb(255,179,47),hot=rgb(254,91,27),aqua=rgb(71,247,255),sky=rgb(41,156,235),lilac=rgb(183,117,255),red=rgb(255,74,61),green=rgb(91,255,179)
export function specialFX(id,u,j,ax,size,t,plot){
 const {sin,cos,PI}=Math
 function at(x,y,z,col,w=.9){
   plot(j.x+(x*ax.rx-y*ax.fx+z*ax.ux)*size,j.y+(x*ax.ry-y*ax.fy+z*ax.uy)*size,j.z+(x*ax.rz-y*ax.fz+z*ax.uz)*size,col,w*size,4,2)
 }
 for(const s of [-1,1]){
  if(id===0){
   const len=7+5*sin(58*t+s)
   for(let k=0;k<len;k++)at(s*5,-17-k,7,k<3?ivory:k<6?amber:hot,1.7-k*.12)
   for(let k=0;k<9;k++)at(s*(6+k),-7+k*1.2,7+sin(t*25+k)*k*.32,k%2?amber:hot,.65)
  }
  if(id===1){
   for(let k=0;k<34;k++)at(6*s,14+k,6,k<9?ivory:k<24?aqua:sky,2.3-k*.06)
   for(let k=0;k<36;k++)at(s*(15+k*.66),5+k*.85,Math.sin(.16*k+t*4)*2,k%6?sky:aqua,.86)
   for(let k=0;k<7;k++)for(let n=0;n<11;n++)at(s*(23+k*6),((t*172+47*k)%130)-60+n,1,k%2?ivory:aqua,.48)
  }
  if(id===2){
   for(let i=0;i<57;i++){
    const a=i*.026
    at(s*32*sin(a),-32*cos(a),2,i%7?amber:ivory,1.4)
    if(i%10<8)at(s*29*sin(a),-29*cos(a),6,ivory,.65)
    if(i%10===0)for(let n=0;n<10;n++)at(s*32*sin(a),-32*cos(a),n-2,amber,.73)
   }
  }
  if(id===3)for(let k=0;k<9;k++){
   const d=(u*2+k*.09)%1
   at(s*(7+d*19),-7-d*38,7+d*6,k%3?red:ivory,1.55*(1-d))
  }
  if(id===4)for(let k=0;k<3;k++)for(let n=0;n<27;n++){
   const w=(u*6+k*.333)%1
   if(n%6!==0)at(s*(n+w*3),n*1.18-17+w*43,3+w*3,n%3?lilac:aqua,1.1*(1-w))
  }
  if(id===5)for(let i=0;i<5;i++){
   const d=(u*8+i*.19)%1
   at(s*9,4+8*d,10, i%2?hot:amber,1.2)
  }
 }
 if(id===6||id===7){
  for(let n=0;n<108;n++){
   const a=n*PI/54+t*1.7
   if(id===6){
    const k=n%9,r=15+((u*4)%1)*66+Math.sin(24*a+7*t)*2
    at(cos(a)*r,sin(a)*r,4+cos(a*6)*3,k%3?aqua:ivory,1.12)
    if(n%3)at(cos(a)*17,sin(a)*17,9,k>3?sky:aqua,.8)
   }else if(n%18<6)at(cos(a)*33,sin(a)*33,3,n%18===0?ivory:green,.97)
  }
 }
}
