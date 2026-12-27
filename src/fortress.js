import {modelNames,strategicHull} from './strategic-models.js'
import {blueFleet} from './blue-fleet.js'
import {specialModel} from './special-models.js'
import {coastModel} from './coast.js'
import {HQ_SCALE,BOSS_SCALE} from './battle-scale.js'
import {terrainProp} from './auxiliary.js?v=3.8.2'
import {fitBuilding} from './airfield-detail.js'
import {UNIT_MODELS} from './unit-models.js?v=3.8.2'
import {capitalShip,capitalScale} from './capital-ships.js'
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
for(const [id,scale] of Object.entries(capitalScale)){
 structures[id]=capitalShip(id)
 sizes[id]=scale
}
model('magma',1.8,b=>{b(-4,-8,0,9,16,2,O);b(-4,-3,2,9,6,1,Y)})

for(const id of ['core','pad','strip','sensor','power','ammo','fuel','repair','aa','silo'])structures[id]=fitBuilding(id,structures[id])

for(const key of ['ice','reef','vent','light','block','bridge','wreck','magma'])structures[key]=terrainProp(key,structures[key])

for(const id of Object.keys(capitalScale))sizes[id]*=BOSS_SCALE
for(const id of ['pad','core','strip','sensor','power','ammo','fuel','repair','aa','silo'])sizes[id]*=HQ_SCALE

for(const key of ['palms','mesa','floe','buoy','breakwater']){
 structures[key]=coastModel(key)
 sizes[key]=1
}

for(let i=0;i<8;i++)structures['special'+i]=specialModel(i)

Object.assign(structures,blueFleet())
Object.assign(sizes,{harbor:2,flak:1,frigate:1.05,patrol:.64,cruiser:1,samBlue:1,grid:1,lancer:.63,hammer:.78,medic:.68})

for(const id of Object.keys(modelNames)){structures[id]=strategicHull(id);sizes[id]=id==='blueDrone'?.58:1}
