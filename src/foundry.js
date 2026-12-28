// Each tier uses the same voxel parts in the flight renderer and the construction chart.
export const chassis={
 flak:['双联炮','四联炮','六管近防炮'],samBlue:['双发架','四发架','八井垂发阵列'],
 grid:['潮汐发电机','双涡轮','聚变反应堆'],sensorBlue:['单面天线','旋转雷达','相控阵列'],
 hangarPatrol:['小型机库','双机位','地下机库'],yard:['船台','重型船坞','综合军港']
}
const dark=[22,39,56],steel=[80,115,144],silver=[161,192,205],ice=[200,242,252],teal=[21,177,193],lamp=[98,255,233],amber=[255,167,54],red=[214,72,31]
export function assemble(id,input,level=1,damaged=0,badge=0,live=false){
 const n=Math.min(3,level),out=new Map()
 function add(x,y,z,c){out.set((z+50)*65536+(y+128)*256+x+128,[x,y,z,c])}
 function box(x,y,z,w,l,h,c){for(let i=0;i<w;i++)for(let j=0;j<l;j++)for(let k=0;k<h;k++)add(x+i,y+j,z+k,c)}
 const cap={flak:11,samBlue:10,grid:9,sensorBlue:11}
 for(const [x,y,z,c] of input)if(z<=(cap[id]??100))add(x,y,z,c)
 if(id==='flak'||id==='samBlue'){
   box(-7,-6,10,15,14,5,steel);box(-6,-5,15,13,11,1,silver)
   for(const sign of [-1,1]){
     box(sign*8-2,-5,12,5,11,7,teal);box(sign*8-2,-5,19,5,11,1,ice)
     for(let k=-3;k<=3;k+=2)box(sign*8-1,k,20,3,1,1,dark)
   }
   const gun=id==='flak',count=gun?n*2:2**n
   if(!gun&&n===3){
     for(let i=0;i<8;i++){
       const x=-7+i%4*4,y=-5+Math.floor(i/4)*6
       box(x,y,16,4,5,5,silver);box(x,y,21,3,4,1,dark);box(x+1,y+1,22,1,2,1,amber)
     }
   }else for(let k=0;k<count;k++){
     const x=Math.round((k-(count-1)/2)*(gun?2.6:4))-1
     box(x,-17,16,2,20,2,dark);box(x,-10,16,2,12,3,gun?steel:silver)
     box(x,-18,16,2,3,2,gun?ice:amber);box(x,-19,16,2,1,2,gun?dark:red)
   }
   box(-3,2,16,7,4,5,dark);box(-2,1,19,5,1,1,lamp)
 }else if(id==='grid'){
   for(let x=-12;x<=12;x++)for(let y=-12;y<=12;y++){
     const r=n===2?Math.hypot(Math.abs(x)-6,y):Math.hypot(x,y)
     const m=n===2?5:n===1?7:11
     if(r<=m)for(let z=9;z<=(n===3?23:16);z++)add(x,y,z,r>m-1?z%4?steel:ice:r>m-2?lamp:r<m*.45?n===3?ice:amber:(Math.floor(Math.atan2(y,x)*3+r*.4)&1)?teal:dark)
   }
 }else if(id==='sensorBlue'){
   box(-3,-3,10,7,7,12,steel);box(-5,-5,21,11,11,2,teal)
   for(let side=0;side<(n===3?4:n===2&&live?0:1);side++)for(let i=-13;i<=13;i++)for(let j=0;j<10;j++){
     const x=i,y=(n===3?-12:0)+Math.floor(j/4),z=23+j
     add([x,-y,-x,y][side],[y,x,-y,-x][side],z,j===0||j===9||Math.abs(i)===13?silver:i%4===0||j%3===0?dark:n===1?teal:lamp)
   }
   if(n!==2||!live)box(-1,0,33,3,1,1,amber)
 }else if(id==='hangarPatrol'&&n>1){
   box(-18,-17,28,37,31,2,steel)
   for(const x of [-16,2]){
     box(x,-15,30,15,26,1,dark)
     for(let i=-14;i<11;i+=4)box(x+1,i,31,13,3,1,n===3?steel:silver)
     box(x+7,-14,32,1,23,1,amber)
     for(let j=0;j<(n===3?4:1);j++)box(x+2+j*3,-16,32,2,1,1,lamp)
   }
   if(n===3){box(-6,-14,32,13,24,1,dark);box(-1,-12,33,3,18,1,ice);box(-5,-4,33,11,3,1,teal)}
 }else if(id==='yard'&&n>1){
   for(let i=0;i<n-1;i++){
     const y=-12+i*21
     for(const x of [-16,15])box(x,y,5,2,4,25,steel)
     box(-18,y,30,37,4,3,amber)
     for(let x=-16;x<16;x+=4)box(x,y,33,2,4,1,dark)
     box(-9+i*14,y,27,6,5,8,teal);box(-8+i*14,y,35,4,4,1,lamp)
   }
 }else if(n>1){
   for(let i=0;i<n;i++)box(-10+i*4,9,19,3,4,3,amber)
 }
 const result=[]
 for(const [x,y,z,c] of out.values()){
   if(damaged&&x+y>18-damaged*10&&z>6&&z+((x*3+y*7)&7)>32-damaged*8)continue
   const char=damaged&&x+y>14-damaged*8&&z>4
   result.push([x,y,z,char?(z%9===1&&x%5===0?red:dark):badge&&c[1]>c[0]*1.45&&c[2]>130?amber:c])
 }
 return result
}


// Articulated subassemblies, centred on local pivots.
export function hardware(key){
 const parts=[]
 function box(x,y,z,w,d,h,c){for(let i=0;i<w;i++)for(let j=0;j<d;j++)for(let k=0;k<h;k++)parts.push([x+i,y+j,z+k,c])}
 if(key==='truck'||key==='repairVan'){
   box(-2,-5,1,5,11,2,dark);box(-2,-5,3,5,4,3,amber)
   box(-1,-6,4,3,1,2,teal);box(-2,0,3,5,6,3,key==='truck'?steel:ice)
   if(key==='repairVan'){box(-1,3,6,3,1,1,red);box(0,2,6,1,3,1,red)}
   for(const x of [-3,3])for(const y of [-4,2])box(x,y,0,1,3,3,dark)
   box(0,-4,6,1,1,1,lamp)
 }else if(key==='mount'){
   box(-3,-3,0,7,7,2,dark);box(-3,-2,2,7,5,3,steel);box(-2,-2,5,5,5,1,silver)
   for(const x of [-2,2]){box(x,-10,4,1,8,1,ice);box(x,-11,4,1,2,1,dark)}
   box(-1,1,6,3,1,1,amber)
 }else if(key==='deckJet'){
   box(0,-5,0,1,10,2,ice);box(-1,-2,0,3,6,1,steel)
   for(const s of [-1,1])for(let i=1;i<=5;i++)box(i*s,i-3,1,1,3,1,i===5?red:silver)
   box(0,-3,2,1,3,1,teal);box(-2,4,1,5,1,1,ice)
 }else if(key==='array'){
   box(-1,-1,0,3,3,4,steel)
   for(let i=-12;i<=12;i++)box(i,Math.floor(i*i/40),3,1,2,6,i%4===0?dark:teal)
   box(-12,0,9,25,1,1,ice);box(-1,-2,9,3,2,1,lamp)
 }else if(key==='landing'){
   box(0,0,-5,1,1,6,silver)
   for(const x of [-1,1])box(x,-1,-7,1,3,3,dark)
 }else if(key==='flap'){
   box(-4,-1,0,9,3,1,steel);box(-4,2,0,9,1,1,ice)
 }
 return parts
}
export function breach(source,stage){
 const out=[],r=stage*7
 for(const [x,y,z,c] of source){
   const d=Math.hypot(x-7,y+4)
   if(d<r&&z>10+(d-r)*.45)continue
   if(d<r+1.5&&z>5)out.push([x,y,z,z%3?dark:steel])
   else out.push([x,y,z,c])
 }
 for(let k=0;k<32;k++){
   const a=k*Math.PI/16
   for(let j=1;j<r;j++){
     const x=7+Math.round(j*Math.cos(a)),y=-4+Math.round(j*Math.sin(a))
     out.push([x,y,10,j<3?ice:j%5===0?amber:k%4===0?silver:dark])
   }
 }
 return out
}