import {auxiliary} from './auxiliary.js?v=4.0.0'
import {refit} from './refit.js'
import { decodeJet, JET_W, JET_L, JET_PALETTE } from './jet-model.js?v=4.0.0'

// Solid voxel volumes, using the original fighter's stepped forms and palette.
const G=[91,99,111],D=[45,52,62],L=[153,163,174],O=[235,91,31],C=[40,172,187],K=[24,30,39],Y=[229,184,92]
const volume=parts=>{
  const map=new Map()
  const box=(x,y,z,w,l,h,c)=>{for(let k=0;k<h;k++)for(let j=0;j<l;j++)for(let i=0;i<w;i++)map.set(`${x+i},${y+j},${z+k}`,[x+i,y+j,z+k,c])}
  parts(box)
  return [...map.values()]
}
const jetPalette=new Map(JET_PALETTE.map(([id,r,g,b,f])=>[id,{rgb:[r,g,b],family:f}]))
const fighter=type=>volume(b=>{
  const accent=type==='fast'?Y:type==='tank'?[163,120,186]:type==='ally'?C:O
  decodeJet(true,true).forEach((slice,z)=>{
    for(let y=0;y<JET_L;y++)for(let x=0;x<JET_W;x++){
      const entry=jetPalette.get(slice[y*JET_W+x]);if(!entry)continue
      // Keep the donor fuselage. Alter only the outer wing panels on elites.
      const span=Math.abs(x-16.5)
      if(type==='fast' && span>11.5 && y<=36)continue
      if(type==='hunter' && span>12.5 && y<=36)continue
      const brightness=Math.max(...entry.rgb)/255
      const color=entry.family===1?accent.map(v=>Math.round(v*brightness)):entry.family===2?(type==='ally'?C:Y).map(v=>Math.round(v*brightness)):entry.rgb
      b(x-17,y-25,z-5,1,1,1,color)
    }
  })
  for(const side of [-1,1]){
    const panel=(x,y,z,w,l,h,c)=>b(side===1?x:-x-w,y,z,w,l,h,c)
    if(type==='fast'){
      // Compact delta with clipped tips and narrow forward canards.
      for(let i=0;i<6;i++)panel(3+i,-10+i,-1,1,4,1,i===5?Y:G)
      panel(11,1,-1,1,9,2,D);panel(11,2,1,1,7,1,Y)
      panel(1,6,3,1,9,3,D);panel(1,9,6,1,6,1,Y)
    }else if(type==='tank'){
      // Broad wing shoulders and paired armored nacelles.
      for(let x=6;x<=18;x++){
        const y=-6+Math.floor((x-6)/3)
        panel(x,y,-2,1,12-y,3,D);panel(x,y,1,1,10-y,1,x>16?accent:G)
      }
      panel(8,-8,-3,5,22,6,D);panel(9,-7,3,3,19,1,G)
      panel(9,-9,-1,3,2,3,K);panel(9,-9,2,3,2,1,L)
      for(const y of [-3,1,5])panel(9,y,4,3,1,1,accent)
      panel(9,13,-2,3,2,4,K);panel(10,15,-1,1,1,2,O)
      panel(4,-7,2,3,13,2,D);panel(4,-7,4,3,9,1,G)
    }else if(type==='striker'){
      // Four square unguided rocket pods, each with a dark recessed face.
      for(const x of [8,13]){
        panel(x,-6,-3,3,17,4,D);panel(x,-6,1,3,14,1,G)
        panel(x,-6,2,3,2,1,O);panel(x,-7,-2,3,1,3,K)
        panel(x+1,-7,-1,1,1,1,O);panel(x+1,-3,2,1,9,1,L)
      }
    }else if(type==='hunter'){
      // Cranked, forward swept tips and long seeker rails.
      for(let x=8;x<=17;x++){
        const y=2-(x-8)
        panel(x,y,-1,1,9,2,D);panel(x,y,1,1,7,1,x===15?O:G)
      }
      panel(16,-13,-2,3,19,4,D);panel(17,-16,-1,1,23,2,L)
      panel(16,-10,2,3,3,1,O);panel(17,-14,2,1,4,1,K)
    }
  }
})
const turret=(b,x,y,z)=>{
  b(x-4,y-4,z,9,9,2,D);b(x-3,y-3,z+2,7,7,4,G);b(x-2,y-3,z+6,5,6,1,L)
  for(const dx of [-2,2]){b(x+dx,y-14,z+3,1,12,2,D);b(x+dx,y-14,z+4,1,9,1,L);b(x+dx,y-15,z+3,1,1,2,K)}
  b(x-3,y,z+5,7,2,1,O)
}

const foundation=(b,r)=>{
  for(let z=0;z<6;z++){
    const edge=r-Math.floor(z/2)*2
    for(let y=-edge;y<=edge;y++){
      const half=Math.min(edge,Math.floor(edge*1.65)-Math.abs(y))
      b(-half,y,z,half*2+1,1,1,z===5?L:z<2?D:G)
    }
  }
}
const rocketPods=(b,x,y,z)=>{
  b(x-7,y-5,z,15,11,5,D);b(x-6,y-4,z+5,13,9,2,G)
  for(const dx of [-4,0,4])for(const dy of [-2,2]){
    b(x+dx-1,y+dy-1,z+7,3,3,2,K);b(x+dx,y+dy,z+8,1,1,1,O)
  }
}
const hangar=(b,x,y,z)=>{
  b(x-11,y-9,z,23,19,12,D);b(x-10,y-8,z+12,21,17,3,G);b(x-8,y-7,z+15,17,15,1,L)
  b(x-8,y-9,z+2,17,1,7,K);b(x-6,y-9,z+10,13,1,1,O)
  for(const dx of [-10,9])b(x+dx,y-10,z,2,4,12,G)
}
const beamTurret=(b,x,y,z)=>{
  b(x-8,y-7,z,17,15,4,D);b(x-6,y-5,z+4,13,11,6,G);b(x-4,y-4,z+10,9,9,2,L)
  b(x-3,y-16,z+5,7,16,5,D);b(x-2,y-17,z+6,5,7,3,L);b(x-1,y-18,z+7,3,1,1,O)
  for(const dx of [-6,6])b(x+dx,y-3,z+7,1,7,2,C)
}

// Large, slow support aircraft retain the original stepped silhouette and metal palette.
function specialAircraft(type){
  return volume(b=>{
    const relay=type==='awacs',heavy=type==='bomber',span=relay?35:heavy?32:24
    const trim=relay?C:heavy?O:[183,124,208]
    for(let y=-27;y<=26;y++){
      const r=Math.min(heavy?5:4,1+Math.floor((y+27)/2),1+Math.floor((26-y)/3))
      b(-r,y,-2,r*2+1,1,5,heavy?D:G)
      b(1-r,y,3,r*2-1,1,1,relay?L:G)
      if(y>=-20&&y<=-14)b(-2,y,4,5,1,2,y===-20?L:y===-16?K:C)
    }
    for(const s of [-1,1]){
      for(let x=3;x<=span;x++){
        const front=Math.round((heavy?.59:relay?.18:.81)*x)-12
        const length=(heavy?24:15)-Math.floor(x*.27)
        b(s*x,front,-1,1,length,3,heavy?D:G)
        b(s*x,front,2,1,length-1,1,x>=span-3?trim:heavy?G:L)
        b(s*x,front,3,1,1,1,x%8?G:K)
      }
      for(const offset of (heavy||relay?[11,23]:[10])){
        const y=(heavy?Math.round(offset*.6):3)-15
        b(s*offset-2,y,-4,5,17,5,K);b(s*offset-2,y,1,5,15,3,G)
        b(s*offset-1,y+2,4,3,12,1,L);b(s*offset-2,y+4,4,5,2,1,trim)
        b(s*offset-1,y+17,-3,3,1,3,O)
      }
      b(s<0?-12:0,18,1,13,6,2,G);b(s*10-1,18,3,3,6,1,trim)
      const fin=relay?0:6*s
      for(let z=3;z<=13;z++)b(fin-1,11+z, z,3,15-z,1,z>=11?trim:D)
      if(heavy)for(const x of [7,15,19]){
        b(s*x-1,1,-4,3,15,4,K);b(s*x-1,2,1,3,11,3,D);b(s*x-1,3,4,3,3,1,O)
      }
      if(type==='ew'){
        b(22*s-2,-4,-2,5,23,5,D)
        for(let y=-3;y<17;y+=4)b(22*s-2,y,3,5,2,2,trim)
        b(22*s,-9,0,1,7,1,L);b(22*s,-11,0,1,3,1,C)
        b(4*s,-2,3,1,1,10,L);b(4*s-1,-2,13,3,1,1,trim)
      }
    }
    if(relay){
      for(const s of [-1,1])b(3*s,-4,4,1,8,6,D)
      for(let y=-13;y<=13;y++){
        const r=Math.floor(Math.sqrt(169-y*y))
        b(-r,y,10,2*r+1,1,3,K);b(-r,y,13,2*r+1,1,1,Math.abs(y)<2?L:D)
        b(-r,y,12,1,1,1,C);b(r,y,12,1,1,1,C)
      }
      b(-2,-2,14,5,5,1,C)
    }
  })
}
const white=[218,227,227],green=[42,183,116]
const transport=role=>volume(b=>{
  const fuel=role==='tanker',command=role==='command',trim=command?Y:fuel?C:O
  for(let y=-24;y<26;y++){
    const r=Math.min(6,2+Math.floor((y+24)/2),1+Math.floor((26-y)/2))
    b(-r,y,-4,2*r+1,1,7,command?L:G);b(1-r,y,3,2*r-1,1,2,command||fuel?white:L)
    if(y===-19||y===-18)b(-4,y,5,9,1,1,K)
    if(y>9&&y<14)b(-r,y,-1,2*r+1,1,5,trim)
  }
  for(const s of [-1,1]){
    for(let x=4;x<=34;x++){
      const y=Math.floor(x*.22)-11
      b(x*s,y,1,1,14-Math.floor(x*.15),3,x>31?trim:command?white:L)
      b(x*s,y,4,1,1,1,D)
    }
    for(const x of [12,24]){
      b(s*x-2,-11,-3,5,15,5,D);b(s*x-1,-12,-2,3,1,3,K);b(s*x-2,-9,2,5,3,3,trim)
    }
    b(s>0?0:-14,18,1,15,5,2,L)
    if(!command&&!fuel)b(s*6-1,0,-3,3,12,6,D)
  }
  b(-1,17,4,3,9,9,command?white:G);b(-1,18,11,3,8,2,trim)
  if(fuel){for(let i=0;i<17;i++)b(-1,23+i,-1-Math.floor(i/3),3,1,2,D);b(-4,36,-6,9,2,1,C);b(-1,40,-7,3,4,2,Y)}
  if(command){for(const y of [-10,-4,2,8]){b(-1,y,5,3,2,3,D);b(0,y,8,1,1,y+13>8?8:5,K);b(-3,y,10,7,1,1,Y)}}
  if(!fuel&&!command){b(-4,16,-4,9,4,7,D);for(let z=-3;z<3;z+=2)b(-3,20,z,7,1,1,O)}
})
const helicopter=medical=>volume(b=>{
  const body=medical?white:G,trim=medical?green:O
  b(-5,-11,-4,11,20,9,body);b(-4,-14,-3,9,4,6,body)
  b(-4,-13,0,9,6,4,K);b(-3,-14,0,7,2,3,C);b(0,-14,0,1,4,4,D)
  b(-2,7,0,5,17,3,body);b(-1,20,2,3,4,8,trim);b(-3,22,1,1,1,12,D)
  for(const s of [-1,1]){
    b(s*5,-9,-7,1,18,1,K);b(s*5,3,-6,1,2,3,G);b(s*5,-6,-6,1,2,3,G)
    if(medical){b(s*6,-2,-1,1,8,2,trim);b(s*6,1,-4,1,2,8,trim)}
    else{b(s>0?4:-13,-4,-1,10,6,2,D);b(s*11-1,-7,-4,4,10,4,K);b(s*11-1,-6,-1,4,2,2,O)}
  }
  b(-1,-2,5,3,3,5,D);b(-22,-2,10,45,2,1,K);b(-1,-23,10,2,45,1,D);b(-2,-3,11,4,4,1,trim)
  if(medical){b(-4,3,5,9,3,1,trim);b(-1,0,5,3,9,1,trim)}
})
const extraModels={
  cargo:transport('cargo'),command:transport('command'),
  heli:helicopter(false),
  stealth:volume(b=>{
    for(let x=-30;x<=30;x++){
      const y=Math.round(Math.abs(x)*.94)-20,l=29-Math.floor(Math.abs(x)*.77)+Math.round(4*Math.abs(Math.sin(x*.33)))
      b(x,y,-1,1,l,2,K);b(x,y,1,1,l-2,1,D);b(x,y,2,1,1,1,G)
      if(Math.abs(x)===7)b(x,0,2,1,8,2,O)
    }
    for(const x of [-8,5]){b(x,-6,-5,4,16,5,K);b(x,9,-4,4,2,2,O)}
    b(-3,-12,2,7,16,2,K);b(-2,-11,4,5,6,1,C);b(-1,-10,5,3,6,1,G)
  }),
  sub:volume(b=>{
    for(let y=-33;y<=32;y++){
      const r=Math.max(1,Math.round(Math.sqrt(1-(y/33)**2)*6))
      b(-r,y,-3,2*r+1,1,5,K);b(1-r,y,2,2*r-1,1,2,D)
    }
    b(-3,-6,4,7,12,7,K);b(-2,-6,11,5,11,1,G);b(-9,-3,7,19,3,1,D)
    b(0,0,12,1,1,7,K);b(0,-2,18,1,3,1,Y);b(-12,25,0,25,5,2,G);b(-1,26,0,3,6,9,D)
    for(const y of [-23,-18,-13,10,15])b(-2,y,4,5,3,1,G)
  }),
  drop:volume(b=>{
    b(-6,-6,-5,13,13,11,Y);b(-5,-5,6,11,11,1,O)
    for(const s of [-1,1]){b(s*4,-6,-5,2,13,13,D);for(const t of [-1,1])b(s*5,t*5,7,1,1,13,L)}
    for(let i=0;i<5;i++)b(-12+i*2,-12+i*2,20+i*2,25-i*4,25-i*4,2,i%2?C:white)
  })
}
// Airfield apron, two striped runways and paired blast shelters.
function strip(b,x,front,back,z){
  b(x-9,front,z,19,back-front+1,1,D)
  for(const side of [-1,1]){
    b(x+side*8,front,z,1,back-front+1,1,L)
    for(let y=front+2;y<back;y+=6)b(x+side*9,y,z+1,1,2,1,C)
  }
  for(let y=front+10;y<back-3;y+=8)b(x,y,z,1,4,1,white)
  for(let i=-6;i<=6;i+=2)b(x+i,front+2,z,1,5,1,white)
  for(let i=0;i<5;i++)for(const side of [-1,1])b(x+side*i,front+9+i,z,1,1,1,Y)
}
function beacon(b,x,y,z,color){
  b(x-1,y-1,z,3,3,3,D);b(x-1,y-1,z+3,3,3,1,color);b(x,y,z+4,1,1,1,white)
}
function commandField(b){
  for(let y=-56;y<=56;y++){
    const r=37-Math.max(0,Math.abs(y)-49)
    b(-r,y,0,2*r+1,1,3,y%12===0?D:G)
    b(1-r,y,3,2*r-1,1,1,y%8===0?G:L)
  }
  for(const s of [-1,1]){
    const x=s*19
    strip(b,x,-52,30,4)
    hangar(b,x,41,4)
    for(let i=-8;i<=8;i+=4)b(x+i,35,20,1,13,1,G)
    for(const k of [-1,1])beacon(b,x+k*10,30,4,Y)
    for(const y of [-42,-14,12,35])beacon(b,33*s,y,4,O)
    for(let y=-29;y<=19;y+=8){
      b(32*s-2,y,4,5,6,4,D);b(32*s-2,y,8,5,6,1,G)
      for(const dy of [1,3])b(32*s-1,y+dy,9,3,1,1,L)
    }
  }
  for(const y of [-38,32]){
    b(-7,y-7,4,15,15,4,D);turret(b,0,y,8)
    for(const x of [-6,6])b(x,y,8,1,7,1,Y)
  }
  b(-8,-19,4,17,36,6,D);b(-7,-18,10,15,34,3,L)
  b(-5,-12,13,11,22,13,G)
  for(let z=15;z<=24;z+=4)for(let x=-4;x<=4;x+=2)b(x,-13,z,1,1,2,K)
  b(-7,-9,25,15,18,3,D);b(-6,-8,28,13,16,4,C);b(-8,-10,32,17,20,2,L)
  for(let x=-6;x<=6;x+=3)b(x,-9,28,1,18,4,D)
  b(-1,-1,34,3,3,10,D);b(-7,-1,42,15,3,4,G);b(-6,-2,43,13,1,2,C)
  b(4,3,34,1,1,16,white);b(4,3,49,7,1,4,O);b(5,3,50,2,1,2,Y)
  for(const x of [-4,4])beacon(b,x,17,11,O)
  // Wrap the glass bridge and add access ladders on the two exposed walls.
  for(const side of [-1,1]){
    for(let y=-8;y<=7;y++){
      b(side*6,y,28,1,1,4,y%4===0?D:C)
      b(side*7,y,26,1,1,1,y%3===0?Y:G)
      if(y%4===0)for(const z of [15,20])b(side*5,y,z,1,3,2,K)
    }
    for(const z of [13,18,23])b(side*5,-11,z,1,20,1,L)
    for(let row=0;row<5;row++)b(side*19-9,50,5+row*2,19,1,1,G)
    for(const off of [-8,8])b(side*19+off,50,5,1,1,11,O)
    for(let y=33;y<=47;y+=4)b(side*30,y,6,1,2,3,K)
    b(side*19-4,51,8,9,1,1,Y)
  }
  for(let z=13;z<25;z+=2)b(-1,10,z,3,1,1,Y)
  for(const x of [-5,-2,1,4])b(x,8,28,2,1,4,C)

}
export const UNIT_MODELS={
  hq:volume(commandField),
  ...extraModels,
  awacs:specialAircraft('awacs'),bomber:specialAircraft('bomber'),ew:specialAircraft('ew'),
  fighter:fighter('fighter'),striker:fighter('striker'),fast:fighter('fast'),tank:fighter('tank'),hunter:fighter('hunter'),ally:fighter('ally'),
  missile:volume(b=>{
    // Octagonal body, rounded seeker, cruciform fins and recessed nozzle.
    for(let y=-16;y<=13;y++){
      const r=y<-14?0:y<-11?1:y<-8?2:y>11?2:3
      for(let z=-r;z<=r;z++)for(let x=-r;x<=r;x++)if(Math.abs(x)+Math.abs(z)<=r*1.6+.2)
        b(x,y,z,1,1,1,y<-12?K:y<-9?C:y===-6||y===-5?O:z===r?L:G)
    }
    for(let y=4;y<=12;y++){
      const span=3+Math.floor((y-4)/2)
      b(-span,y,0,span*2+1,1,1,y>10?O:D);b(0,y,-span,1,1,span*2+1,y>10?O:D)
    }
    b(-1,13,-1,3,1,3,K);b(0,14,0,1,1,1,Y)
    for(const x of [-4,4])b(x,-3,0,1,5,1,L)
  }),
  drone:volume(b=>{
    for(let y=-14;y<=11;y++){
      const w=y<-10?1:y<-5?2:y>7?2:3,h=y<-9?2:y>7?3:5
      b(-w,y,-2,w*2+1,1,h,y%6===0?L:G)
    }
    for(let x=4;x<=16;x++){
      const y=-5+Math.floor((x-4)*.65),len=Math.max(3,8-Math.floor((x-4)/3))
      b(x,y,0,1,len,2,x>13?D:G);b(-x,y,0,1,len,2,x>13?D:G)
    }
    b(-2,-10,3,5,7,2,C);b(-1,-9,5,3,4,1,L)
    b(-2,4,3,1,7,5,D);b(2,4,3,1,7,5,D);b(-2,7,8,5,3,1,O)
    for(const x of [-7,5]){b(x,1,-3,3,10,4,D);b(x,10,-2,3,1,2,O)}
    b(-1,12,-1,3,2,3,K);b(0,13,0,1,1,1,O)
  }),
  base:volume(b=>{
    for(let z=0;z<5;z++){const r=z<2?17:15;for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(Math.abs(x)+Math.abs(y)<r*1.75)b(x,y,z,1,1,1,z===4?L:D)}
    b(-10,-7,5,21,20,6,G);b(-9,-6,11,19,18,1,L);b(-10,3,8,21,2,2,O)
    b(-5,8,5,11,6,4,D);b(-4,13,5,9,1,3,K);b(-3,13,9,7,1,1,L)
    turret(b,0,-2,12)
    for(const x of [-15,11]){
      b(x,-9,5,5,16,3,D)
      for(let i=0;i<3;i++){b(x,-8+i*5,8,5,4,4,G);b(x,-8+i*5,12,5,4,1,L);b(x,-9+i*5,9,5,1,2,K);b(x,-7+i*5,11,5,1,1,O)}
    }
    b(9,9,12,2,2,13,D);b(5,9,22,10,2,5,G);b(6,8,23,8,1,3,C)
    b(-14,12,5,3,3,4,O);b(12,12,5,3,3,4,O)
    // Amber perimeter bollards and a white radar mast.
    for(const x of [-14,12])for(const y of [-12,10])b(x,y,5,3,3,3,Y)
    b(4,9,24,12,2,1,L)
  }),
  base2:volume(b=>{
    foundation(b,23)
    b(-12,-9,6,25,26,7,G);b(-11,-8,13,23,24,2,L)
    b(-12,12,9,25,2,2,O);turret(b,0,-10,14)
    for(const x of [-13,13])rocketPods(b,x,7,10)
    b(-3,11,15,7,6,7,D);b(-2,11,22,5,5,2,C)
    for(const x of [-13,13]){
      b(x-6,0,9,13,2,5,O)
      for(let i=-4;i<=4;i+=4)b(x+i,-1,13,2,2,2,Y)
      for(let i=0;i<4;i++)b(x-4+i*3,14,7,2,4,1,O)
    }
  }),
  base3:volume(b=>{
    foundation(b,29)
    hangar(b,0,10,6);b(-9,-26,6,19,30,1,D)
    for(let y=-25;y<-1;y+=5)b(-1,y,7,3,2,1,Y)
    for(const x of [-19,19]){turret(b,x,-5,6);rocketPods(b,x,13,6)}
    b(5,14,22,4,4,10,D);b(2,14,30,10,2,3,L);b(3,13,31,8,1,1,C)
    for(const x of [-12,11]){
      b(x,-25,7,2,26,1,L)
      for(let y=-23;y<0;y+=6)b(x,y,8,2,2,1,C)
    }
    for(let y=3;y<20;y+=4)b(-9,y,23,18,1,1,L)
  }),
  base4:volume(b=>{
    foundation(b,25)
    b(-14,-10,6,29,24,8,D);b(-12,-8,14,25,20,4,G);b(-10,-7,18,21,18,1,L)
    beamTurret(b,0,-2,19)
    for(const x of [-18,18]){
      b(x-4,2,6,9,12,11,G);b(x-3,3,17,7,10,2,L);b(x-2,3,19,5,10,1,C)
    }
    turret(b,0,16,6)
    for(const x of [-18,18])for(let z=10;z<=19;z+=3)b(x-4,-4,z,9,2,1,[61,231,255])
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      b(Math.round(10*Math.cos(a)),Math.round(10*Math.sin(a))-2,19,2,2,1,C)
    }
  }),
  base5:volume(b=>{
    foundation(b,36)
    b(-17,0,6,35,30,13,D);b(-15,1,19,31,27,4,G);b(-13,2,23,27,24,2,L)
    hangar(b,0,-13,6);b(-7,-33,6,15,16,1,G);b(-1,-33,7,3,13,1,Y)
    beamTurret(b,0,17,25)
    for(const x of [-24,24]){rocketPods(b,x,11,9);turret(b,x,-9,6);b(x-2,16,6,5,6,15,G);b(x-1,17,21,3,4,1,C)}
    b(-12,27,25,3,3,12,D);b(-15,27,35,12,2,3,G);b(-14,26,36,10,1,1,C)
    for(const x of [-31,26])for(const y of [-22,16]){
      b(x,y,6,6,8,13,D);b(x,y,19,6,8,2,[221,60,49]);b(x+1,y+1,21,4,6,1,Y)
    }
    for(const x of [-15,13])b(x,4,24,3,23,1,[221,60,49])
  }),
  jammer:volume(b=>{
    foundation(b,27)
    b(-14,-8,6,29,24,8,D);b(-12,-6,14,25,20,3,G);b(-10,-5,17,21,18,2,L)
    b(-5,-4,19,11,13,5,K);b(-4,-3,24,9,11,2,G);b(-2,-2,26,5,9,1,O)
    for(const x of [-9,8]){b(x,-2,19,2,8,10,D);b(x,-1,28,2,7,2,L)}
    b(-2,4,19,5,5,10,G);b(-1,5,29,3,3,8,D)
    for(const z of [33,38]){
      b(-10,4,z,21,2,2,D);b(-8,3,z+2,17,1,1,C)
      for(const x of [-10,-5,0,5,10])b(x,3,z+2,1,1,1,O)
    }
    b(-12,-16,6,25,7,3,D);b(-10,-15,9,21,5,2,G)
    for(let x=-8;x<=8;x+=4){b(x,-14,11,2,3,2,K);b(x,-13,13,1,1,1,O)}
    turret(b,0,17,6)
    for(const z of [33,38]){
      b(-11,2,z,23,1,2,[178,105,255])
      for(let x=-10;x<=10;x+=5)b(x,1,z,2,1,2,[252,212,255])
    }
    for(const x of [-18,16])b(x,-10,6,3,24,2,[151,103,233])
  }),

  warship:volume(b=>{
    for(let y=-43;y<=39;y++){
      const half=Math.min(13,Math.floor((y+47)*.48),Math.floor((44-y)*1.2))
      for(let z=-4;z<=6;z++){const w=Math.max(1,half-(z<0?3:0));b(-w,y,z,w*2+1,1,1,z===6?L:z===3?O:z<1?K:D)}
    }
    for(const x of [-12,12])b(x,-19,7,1,42,1,L)
    b(-8,-2,7,17,21,5,G);b(-6,0,12,13,16,4,D);b(-5,1,16,11,12,3,L)
    b(-6,0,14,13,1,2,C);b(-6,2,14,1,8,2,C);b(6,2,14,1,8,2,C)
    b(-2,8,19,5,5,8,D);b(-1,7,27,3,3,5,G);b(-7,7,30,15,2,3,L);b(-6,6,31,13,1,1,C)
    turret(b,0,-26,7);turret(b,0,27,7)
    for(const x of [-9,5])for(let y=-15;y<=-6;y+=5){b(x,y,7,5,4,4,D);b(x,y,11,5,4,1,G);b(x+1,y+1,12,3,2,1,O)}
    b(-5,20,7,11,4,4,G);b(-4,21,11,9,2,1,K)
    b(-4,34,7,9,4,1,L);b(-1,33,8,3,6,1,C)
  }),
  gunboat:volume(b=>{
    for(let y=-25;y<=22;y++){
      const half=Math.min(9,Math.floor((y+28)*.62),25-y)
      for(let z=-3;z<=4;z++){const w=Math.max(1,half-(z<0?2:0));b(-w,y,z,w*2+1,1,1,z===4?L:z===2?O:K)}
    }
    b(-5,0,5,11,13,5,G);b(-4,1,10,9,10,2,L);b(-5,0,8,11,1,2,C)
    b(0,8,12,1,2,9,D);b(-4,8,19,9,1,2,G);turret(b,0,-12,5)
    for(const x of [-7,5]){b(x,13,5,3,6,3,D);b(x,14,8,3,3,1,O)}
  }),
  carrier:volume(b=>{
    for(let y=-60;y<=60;y++){
      const half=Math.min(21,11+Math.floor((y+60)*.6),12+Math.floor((60-y)*.8))
      for(let z=-5;z<=8;z++){
        const w=half-(z<0?4:z<5?2:0)
        b(-w,y,z,w*2+1,1,1,z===8?G:z===4?O:z<0?K:D)
      }
      for(const x of [-half,half])b(x,y,9,1,1,1,L)
    }
    b(-13,-57,9,17,115,1,D)
    for(let y=-54;y<=54;y+=8)b(-6,y,10,2,4,1,Y)
    for(const y of [-50,48])b(-12,y,10,15,2,1,L)
    b(10,-5,9,10,36,8,G);b(11,0,17,9,20,5,D);b(12,1,22,8,18,2,L)
    b(11,0,19,9,1,2,C);b(11,2,19,1,15,2,C);b(16,9,24,2,2,7,D);b(13,9,30,8,2,2,L)
    for(const y of [-28,43]){b(10,y,9,9,8,2,G);turret(b,14,y,11)}
    b(-20,26,10,5,14,2,D);b(-19,32,12,3,2,1,O)
  }),
}


// Use the exposed surface of each solid to attach small fittings without floating voxels.
function finishUnit(id,voxels){
  return volume(b=>{
    const tops=new Map()
    for(const [x,y,z,c] of voxels){
      b(x,y,z,1,1,1,c)
      const k=x+','+y
      if(!tops.has(k)||tops.get(k)<z)tops.set(k,z)
    }
    const paint=(x,y,c,h=1)=>{
      const z=tops.get(x+','+y)
      if(z!=null)b(x,y,z+1,1,1,h,c)
    }
    if(['base3','base5'].includes(id)){
      const front=id==='base3'?-58:-73,back=id==='base3'?-2:-23
      b(-11,front,0,23,back-front+1,6,G);strip(b,0,front,back,6)
    }
    if(id.startsWith('base')||id==='jammer'||id==='support'){
      const r=id==='support'?7:id==='base'?12:18
      for(const s of [-1,1]){
        for(let i=0;i<5;i++)paint(s*(r-i),-r,i%2?K:Y)
        for(let y=2;y<=10;y+=3)paint(s*(r-1),y,id==='support'?C:O,2)
      }
    }else if(['gunboat','warship','carrier','sub'].includes(id)){
      const span={gunboat:8,warship:12,carrier:19,sub:5}[id]
      for(const s of [-1,1])for(let i=-18;i<=18;i+=4){
        paint(s*span,i,i%3===0?Y:L,2);paint(s*span,i+1,D)
      }
      if(id==='carrier')for(let x=-11;x<=1;x+=2)for(let y=-48;y<-43;y++)paint(x,y,white)
      if(id==='sub')for(const y of [6,16])for(let x=-2;x<=2;x++)paint(x,y,L)
    }else if(['heli','rescue'].includes(id)){
      for(const s of [-1,1]){
        b(s*20-1,-2,10,3,2,1,Y);b(-1,s*20-1,10,2,3,1,Y)
        b(s*5,-9,1,1,4,2,C);b(s*5,-4,1,1,3,2,K)
      }
    }else if(id==='drop'){
      for(const x of [-4,4])b(x,-7,-2,2,1,4,L)
    }else if(id==='missile'){
      for(const x of [-2,2])for(let y=-1;y<=7;y+=2)paint(x,y,y===3?Y:L)
    }else{
      const wide=['cargo','tanker','command','awacs','bomber','ew'].includes(id)
      for(const s of [-1,1]){
        const outer=wide?23:id==='stealth'?21:id==='fast'?10:13
        for(let x=outer-3;x<=outer;x++){
          const panel=[...tops.keys()].filter(k=>k.startsWith(s*x+',')).map(k=>Number(k.split(',')[1]))
          const y=Math.min(...panel)
          if(!Number.isFinite(y))continue
          paint(s*x,y+1,G);paint(s*x,y+2,x===outer?(s>0?C:O):L)
          if(x===outer)paint(s*x,y+3,white)
        }
        for(let y=3;y<=10;y+=2)paint(s*(wide?8:4),y,y===9?L:D)
        if(wide){
          for(let y=-10;y<13;y+=4)paint(s*3,y,K)
          for(let x=12;x<=17;x++)paint(s*x,3,Y)
        }
        if(id==='ally')b(s===1?7:-9,13,-1,2,4,2,D)
        if(id==='drone')b(7*s-1,9,1,2,2,1,Y)
      }
    }
  })
}
for(const id in UNIT_MODELS)if(id!=='hq')UNIT_MODELS[id]=finishUnit(id,UNIT_MODELS[id])
for(const id in UNIT_MODELS)UNIT_MODELS[id]=refit(id,UNIT_MODELS[id])
// Keep the original inserts for equipment cards. Combat uses its own finished models.
export const CARD_PARTS={ally:UNIT_MODELS.ally,missile:UNIT_MODELS.missile,drone:UNIT_MODELS.drone}
for(const key of ['ally','missile','drop','bullet'])UNIT_MODELS[key]=auxiliary(key,UNIT_MODELS[key])
export const UNIT_STYLES={
  bullet:{scale:.22},
  hq:{scale:1.9},
  cargo:{airframe:true},command:{airframe:true},heli:{airframe:true},stealth:{airframe:true},sub:{scale:1},drop:{scale:.68},
  awacs:{airframe:true},bomber:{airframe:true},ew:{airframe:true},
  fighter:{airframe:true},striker:{airframe:true},fast:{airframe:true},tank:{airframe:true},hunter:{airframe:true},ally:{airframe:true},
  missile:{scale:.48},drone:{scale:.68},base:{scale:1.35},base2:{scale:1.12},base3:{scale:1.15},base4:{scale:1.2},base5:{scale:1.18},jammer:{scale:1.22},
  warship:{scale:1.1},gunboat:{scale:1.1},carrier:{scale:1},
}
