// Seamless world-space tiles. Sampling uses only integer coordinates in the raster loop.
export const relief=new Uint8Array(65536),swell=new Uint8Array(65536),veins=new Uint8Array(65536)
const sin=Math.sin,cos=Math.cos
for(let i=0;i<65536;i++){
 const x=(i&255)*Math.PI/128,y=(i>>8)*Math.PI/128
 const bend=sin(x*3+y)*.88+.4*cos(7*y-3*x)+.16*sin(14*x-5*y)
 const ridge=sin(5*y+2*x+bend)+.65*cos(7*x-6*y+bend)+.34*sin(17*y+8*x)+.25*sin(19*x-17*y)
 relief[i]=Math.max(0,Math.min(7,Math.floor(4+ridge*1.9)))
 const a=sin(14*y-3*x+1.7*bend)+.68*sin(23*y+4*x+2*cos(4*x-y))+.44*sin(37*y+6*x+bend)
 swell[i]=Math.round(126+59*a)
 veins[i]=Math.floor(128+127*sin(11*y+3*x+2*bend+.48*sin(6*x+9*y)))
}
export function lightTable(tints,mat,c,zone,pack){
 for(let i=0;i<8;i++){
  let strength=(i-3.5)*(mat<4?.036:mat<6?.021:.029)
  if(zone===6)strength*=1.4
  let [r,g,b]=c.map(v=>v*(1+strength))
  if(mat<4){
   const w=mat===0?.44:mat===1?.76:1
   g+=w*(i-2)*5;b+=w*(i-2)*3
   if(zone===4&&mat>0){r+=w*i*3;g+=6}
  }else if(mat<9&&zone!==1){
   r+=strength*66;b-=strength*52
  }
  tints[mat*8+i]=pack(r,g,b)
 }
}
