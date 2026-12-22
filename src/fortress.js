import {UNIT_MODELS} from './unit-models.js'
import {regions} from './campaign.js'
const D=[44,51,64],K=[21,28,39],G=[89,102,115],L=[161,178,183],Y=[255,191,70],O=[239,76,32],T=[66,217,213],W=[225,225,198]
export const structures={},sizes={}
function model(id,scale,make){
 const v=new Map()
 const b=(x,y,z,w,d,h,c)=>{for(let i=x;i<x+w;i++)for(let j=y;j<y+d;j++)for(let k=z;k<z+h;k++)v.set(i+','+j+','+k,[i,j,k,c])}
 make(b)
 structures[id]=[...v.values()];sizes[id]=scale
}
function gun(b,x,y,z){
 b(x-3,y-3,z,7,7,3,G);b(x-2,y-2,z+3,5,5,2,D)
 for(let s of [-1,1])b(x+s,y-10,z+4,1,10,1,L)
 b(x-2,y+2,z+4,5,1,1,O)
}
model('pad',1.9,b=>{
 for(let i=-56;i<=56;i++){let w=41-Math.max(0,Math.abs(i)-50);b(-w,i,0,w*2+1,1,3,D);b(-w+1,i,3,w*2-1,1,1,i%9===0?D:G)}
 for(let s of [-1,1])for(let y=-48;y<52;y+=8)b(s*40,y,4,1,2,1,Y)
})
structures.core=UNIT_MODELS.hq.filter(([x,y,z])=>Math.abs(x)<=8&&Math.abs(y)<21&&z>=4)
sizes.core=1.9
model('strip',1.9,b=>{
 b(-7,-44,0,15,88,1,D)
 for(let s of [-1,1]){b(s*6,-44,0,1,88,1,L);for(let i=-43;i<44;i+=6)b(s*7,i,1,1,1,1,Y)}
 for(let i=-40;i<42;i+=7)b(0,i,0,1,4,1,W)
 for(let x=-5;x<=5;x+=2)b(x,-43,0,1,4,1,W)
 b(-8,29,0,17,13,7,G);b(-7,29,0,15,2,6,K);b(-8,29,7,17,13,2,L)
 for(let i=-6;i<=6;i+=3)b(i,29,9,1,13,1,D)
 b(-8,29,7,17,1,1,O)
})
for(const key of ['sensor','power','ammo','fuel','repair','aa','silo','wreck','vent','block','light','ice','reef','bridge']){
 model(key,1.65,b=>{
  if(key==='wreck'){
    for(let x=-10;x<=10;x++)for(let y=-9;y<=9;y++){
      const r=Math.hypot(x*.93,y)+.65*Math.sin(7*x+13*y)
      if(r>9)continue
      b(x,y,0,1,1,r>7?2+(x*y&1):1,r<5?K:r<7?D:G)
      if(r>6&&Math.abs(x*7+y*5)%13===0)b(x,y,2,2,1,2+Math.abs(x%4),D)
      if(r>3&&r<6&&(x+2*y)%7===0)b(x,y,1,1,1,2,O)
    }
    return}
  if(key==='ice'||key==='reef'||key==='vent'){
    let ice=key==='ice',lava=key==='vent'
    for(let j=0;j<9;j++){let w=10-j;b(-w,-w,j*2,w*2,w*2,2,ice?(j>5?W:[135,203,228]):lava?(j>6?O:D):j%2?[255,132,117]:Y)}
    return
  }
  if(key==='bridge'){b(-5,-28,9,11,56,2,D);for(let j=-25;j<28;j+=10){b(-4,j,0,9,2,9,G);b(0,j,11,1,4,1,Y)}return}
  if(key==='block'){b(-7,-8,0,15,16,30,G);for(let j=2;j<29;j+=3){b(-8,-8,j,17,17,2,D);for(let i=-6;i<=6;i+=3)b(i,9,j,2,1,1,i%2?T:Y)}b(-3,0,30,5,4,3,L);return}
  if(key==='light'){for(let i=0;i<6;i++)b(-3,-3,i*4,7,7,4,i%2?W:O);b(-4,-4,24,9,9,1,D);b(-3,-3,25,7,7,4,Y);b(-4,-4,29,9,9,1,O);return}
  b(-7,-7,0,15,15,3,D);b(-6,-6,3,13,13,1,G)
  if(key==='aa')gun(b,0,0,4)
  if(key==='sensor'){b(-3,-3,4,7,7,7,L);b(-1,-1,11,3,3,6,G);b(-7,-1,16,15,3,5,K);for(let i=-6;i<=6;i+=2)b(i,-2,17,1,5,3,T);b(0,0,21,1,1,2,O)}
  if(key==='repair'){b(-9,-7,3,19,15,7,G);b(-8,7,3,17,1,6,K);b(-10,-7,10,21,16,2,L);b(-2,-6,12,5,13,1,T);b(-6,-2,12,13,5,1,T)}
  if(key==='ammo')for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){b(5*i-2,5*j-2,4,4,4,5,[123,97,60]);b(5*i,5*j-2,9,1,4,1,Y)}
  if(key==='silo')for(let i of [-3,3])for(let j of [-3,3]){b(i-2,j-2,4,5,5,2,K);b(i-1,j-1,6,3,3,3,L);b(i,j,9,1,1,2,O)}
  if(key==='power'||key==='fuel')for(let i of [-4,4]){
   let n=key==='fuel'?7:13
   for(let j=-3;j<=3;j++){let w=4-Math.max(0,Math.abs(j)-1);b(i+j,-w,4,1,2*w,n,L);b(i+j,-w,7,1,2*w,2,key==='fuel'?O:Y)}
   b(i-2,-2,4+n,5,5,1,key==='fuel'?D:K)
  }
 })
}
function copy(b,id,x,y,z,tint=false){
 for(const [u,v,w,c] of UNIT_MODELS[id])b(u+x,v+y,w+z,1,1,1,tint&&c[0]>140?[128,89,157]:c)
}
for(const {id,key} of regions)model('boss'+id, [1.55,1.9,1.28,1.6,2,2,2,1.55][id], b=>{
 if(key==='sea'||key==='twin'){
  copy(b,'carrier',0,0,0)
  for(const s of [-1,1]){b(16*s-4,-34,2,9,68,6,D);for(let y=-27;y<=28;y+=18)gun(b,16*s,y,8)}
  if(key==='twin'){
    for(const s of [-1,1]){
      b(s*18-5,-33,13,11,68,2,G)
      for(let y=-32;y<=30;y+=6)b(18*s,y,15,1,3,1,T)
      b(s*18-5,-32,15,1,63,1,L);b(s*18+5,-32,15,1,63,1,L)
    }
    for(let y of [-21,20]){b(-18,y,15,37,4,2,D);b(-13,y,17,27,1,1,T)}
    b(-4,11,15,9,8,9,L);b(-5,10,21,11,10,2,T)
  }
 }else if(key==='sky'||key==='city'||key==='night'){
  copy(b,key==='night'?'stealth':'bomber',0,0,0,key==='night')
  for(let s of [-1,1]){
    for(let i=5;i<39;i++){let f=key==='night'?Math.floor(i*.8)-14:Math.floor(i*.23)-10;b(i*s,f,0,1,Math.max(6,23-Math.floor(i*.38)),3,i%8===0?L:key==='night'?K:G)}
    for(let i=10;i<36;i+=10){b(i*s-3,-5,0,7,24,5,D);b(i*s-2,19,1,5,1,3,key==='city'?T:O);b(i*s,-6,5,1,17,1,Y)}
    if(key==='city')for(let j=-10;j<12;j+=6)b(s*7,j,7,7,2,3,T)
  }
  b(-4,-5,4,9,13,6,G);b(-5,-6,10,11,15,1,L);b(-4,-7,8,9,1,2,T)
  if(key==='sky'){
    for(let s of [-1,1]){
      b(s*20-6,-18,6,13,38,2,L);b(s*20-5,-17,8,11,36,1,D)
      for(let j=-16;j<19;j+=6)b(20*s,j,9,1,3,1,Y)
      b(s*20-6,15,2,13,5,4,G);b(s*20-5,20,3,11,1,2,O)
    }
    b(-3,2,11,7,9,1,Y)
  }
  if(key==='city'){
    b(-1,-2,10,3,4,7,D)
    for(let x=-15;x<=15;x++){
      const w=Math.round(Math.sqrt(240-x*x)*.64)
      b(x,-w,16,1,w*2,2,T);b(x,-w,18,1,w*2,1,L)
      if(w>4)b(x,-w+3,19,1,w*2-6,1,G)
    }
    for(let x of [-36,-24,24,36]){b(x-1,0,2,3,4,11,L);b(x-1,0,13,3,4,3,T)}
  }
 }else if(key==='dive'){
  copy(b,'sub',0,0,0)
  for(let s of [-1,1]){b(9*s-5,-24,0,11,48,6,D);for(let y=-21;y<22;y+=7){b(9*s-2,y,6,5,5,1,K);b(9*s-1,y+1,7,3,3,1,O)}}
 }else if(key==='storm'){
  for(let s of [-1,1]){
    for(let j of [-1,1]){
      let x=23*s,y=18*j
      b(x-7,y-10,0,15,21,8,K);b(x-6,y-9,8,13,19,3,G)
      for(let i=-9;i<=9;i+=3)b(x-7,y+i,3,15,1,5,D)
      gun(b,x,y,11)
    }
    b(15*s-8,-20,7,17,41,6,D);b(s*14-3,-35,14,7,50,5,G);b(s*14-2,-36,15,5,1,3,T)
    b(s*14,-34,19,1,43,1,T)
  }
  b(-9,-16,8,19,34,12,G);b(-7,-12,20,15,27,5,L);b(-6,-13,22,13,1,2,T)
  b(-4,2,25,9,12,6,D);gun(b,0,8,31)
  for(let i=-5;i<=5;i+=2)b(i,-9,25,1,8,1,O)
 }else{
  for(let n=0;n<5;n++){let d=24-4*n;b(-d,-d,6*n,d*2+1,d*2+1,5,n%2?D:G);b(-d,-d,6*n+5,d*2+1,d*2+1,1,key==='lava'?O:T)}
  for(let s of [-1,1])for(let j of [-1,1])gun(b,s*19,j*19,10)
  for(let s of [-1,1])for(let j of [-1,1]){
    b(s*17-4,j*17-4,8,9,9,11,D);b(s*17-4,j*17-4,16,9,9,1,Y)
    gun(b,s*17,j*17,19)
  }
  b(-4,-4,30,9,9,10,L);b(-5,-5,37,11,11,2,O)
 }
})


model('magma',1.8,b=>{b(-4,-8,0,9,16,2,O);b(-4,-3,2,9,6,1,Y)})
