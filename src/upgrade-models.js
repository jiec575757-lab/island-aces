import {workshop} from './machining.js'
import { CARD_PARTS as UNIT_MODELS } from './unit-models.js?v=3.8.2'

// Each model uses the same integer [x,y,z,rgb] format as the combat units.
const ink=[24,30,39],dark=[48,55,68],steel=[88,98,114],rim=[148,163,175],silver=[202,212,215]
const orange=[236,85,18],gold=[255,177,52],light=[255,241,178],brass=[165,97,37]
const cyan=[41,183,200],ice=[142,249,255],teal=[8,93,118],violet=[162,124,202],purple=[88,70,137]
const red=[213,53,47],rose=[255,134,101],mint=[98,241,184],green=[30,140,109]
const sides=[-1,1]

const specialParts={war:'四联重炮组',glass:'棱晶弹芯',overclock:'超载磁环',salvage:'拦截回收器',salvo:'联装弹架',legion:'机械蜂巢',fort:'复合堡垒',rage:'红线动力泵',ember:'余烬喷口',marshal:'指挥相控阵'}
export const UPGRADE_PARTS={...specialParts,
  rapid:'多管机炮',speed:'矢量喷口',damage:'穿甲弹组',
  crit:'反射式瞄准镜',critDamage:'高能弹头',missile:'猎隼导弹',flare:'热焰投放器',
  drone:'无人机群',wingman:'守望僚机',
  armor:'复合装甲板',vampire:'回收泵',cloak:'光学隐形机体',secondary:'左右翼独立副炮',
  radar:'雷达天线',laser:'脉冲发射器',amp:'谐振增幅核心'
}

function volume(draw){
  const cells=new Map()
  function dot(x,y,z,color){
    x=Math.round(x);y=Math.round(y);z=Math.round(z)
    cells.set(x+','+y+','+z,[x,y,z,color])
  }
  function box(x,y,z,w,l,h,color){
    for(let a=0;a<w;a++)for(let b=0;b<l;b++)for(let k=0;k<h;k++)dot(x+a,y+b,z+k,color)
  }
  // Round sections in the x-z plane, or in the x-y plane when upright.
  function disk(x,y,z,r,color,hole=0,upright=false){
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      const d=Math.hypot(i,j)
      if(d<=r+.32 && d>=hole-.3)dot(x+i,y+(upright?j:0),z+(upright?0:j),color)
    }
  }
  function drum(y,len,r,color,x=0,z=0){
    for(let i=y;i<y+len;i++)disk(x,i,z,r,color)
  }
  function post(x,y,z,h,r,color){
    for(let i=z;i<z+h;i++)disk(x,y,i,r,color,0,true)
  }
  function stamp(id,x,y,z,modify){
    for(const [u,v,w,c] of UNIT_MODELS[id]){
      const color=modify?modify(u,v,w,c):c
      if(color)dot(x+u,y+v,z+w,color)
    }
  }
  draw({dot,box,disk,drum,post,stamp})
  return [...cells.values()]
}
const parts={
  rapid({drum,box,disk}){
    drum(-16,13,7,steel);drum(-15,2,8,dark);drum(-8,2,7,orange);drum(-5,3,8,rim)
    drum(-2,2,7,dark);drum(0,17,2,ink)
    box(-4,-13,7,9,7,2,dark);box(-3,-13,9,7,2,1,gold)
    for(let i=0;i<6;i++){
      const x=Math.round(5*Math.sin(i*Math.PI/3)),z=Math.round(5*Math.cos(i*Math.PI/3))
      drum(0,20,1,rim,x,z);disk(x,20,z,1,silver);disk(x,21,z,0,ink)
    }
    for(const y of [4,5,15,16,17])drum(y,1,7,y===16?orange:steel)
    for(let i=0;i<5;i++)drum(-12,9,1,gold,-8,i*2-4)
  },
  speed({drum,disk,dot,box}){
    drum(-16,21,8,steel);drum(-14,2,9,rim);drum(-8,2,9,dark);drum(0,2,9,orange)
    for(const x of sides)box(x*9-1,-12,-2,3,17,5,dark)
    for(let y=4;y<=14;y++){
      const r=8+Math.floor((y-4)/4)
      for(let i=0;i<90;i++){
        const a=i*Math.PI/45
        for(const rr of [r,r-1])dot(Math.cos(a)*rr,y,Math.sin(a)*rr,y===14?rim:i%9<2?ink:i%9<5?steel:dark)
      }
    }
    for(let r=8;r>=0;r--)disk(0,12,0,r,[light,light,light,gold,gold,orange,orange,red,ink][r])
    for(let i=0;i<5;i++)box(-4,-13+i*3,8,9,1,1,i===2?gold:rim)
  },
  damage({post,box}){
    for(const [x,y,z] of [[-8,0,1],[0,-3,6],[8,0,0]]){
      post(x,y,z,13,3,brass);post(x,y,z+1,2,3,gold);post(x,y,z+11,1,3,gold)
      post(x,y,z+13,3,2,orange);post(x,y,z+16,4,2,rim)
      post(x,y,z+20,2,1,silver);post(x,y,z+22,2,0,light)
      box(x-2,y+2,z+4,1,1,7,gold)
    }
    box(-12,0,6,25,3,4,dark);box(-12,3,8,25,1,1,rim)
  },
  crit({drum,disk,box}){
    box(-6,-8,-11,13,18,3,steel);box(-5,-7,-8,11,13,3,dark)
    drum(-8,10,9,dark);drum(-7,2,10,rim);drum(1,3,10,steel);drum(4,1,9,ink)
    disk(0,5,0,8,cyan);disk(0,6,0,7,teal);disk(0,7,0,6,dark)
    disk(0,8,0,4,gold,4);box(0,8,-7,1,1,15,orange);box(-7,8,0,15,1,1,orange)
    box(-1,9,-1,3,1,3,light);box(-3,-4,9,7,6,3,rim);box(-2,-4,12,5,6,1,dark)
    box(-6,7,3,3,1,2,ice)
  },
  critDamage({post,box,dot}){
    post(0,0,-9,3,7,dark);post(0,0,-6,9,6,steel);post(0,0,-4,3,6,red)
    post(0,0,3,2,6,gold);post(0,0,5,4,5,orange);post(0,0,9,2,3,gold)
    for(const x of sides)box(x*6-1,-1,-8,3,3,9,rim)
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5
      for(let r=1;r<(i%2?7:12);r++){
        const l=r<5?1:0
        for(let k=-l;k<=l;k++)dot(Math.cos(a)*r+k,1,13+Math.sin(a)*r,r<4?light:r<7?gold:orange)
      }
    }
    post(0,0,11,5,2,light)
  },
  missile({stamp}){stamp('missile',0,0,0)},
  flare({box,dot}){
    box(-10,-4,-4,21,10,8,dark);box(-11,-4,-1,23,10,3,steel);box(-10,-4,4,21,10,1,rim)
    for(let x=-8;x<=8;x+=4){
      for(const y of [-2,3])box(x-1,y-1,4,3,3,1,ink)
      box(x-1,6,-1,3,1,2,orange)
      for(let i=0;i<12;i++){
        const z=5+i+(x===0?6:0),u=x*(1+i*.075)
        dot(u,2,z,i>7?gold:rim)
        if(i>7)dot(u+1,2,z,orange)
        if(i===11){box(u-2,2,z,5,1,1,light);box(u,2,z-2,1,1,5,light)}
      }
    }
  },
  drone({stamp}){stamp('drone',0,-15,5);for(const s of sides)stamp('drone',s*21,10,0)},
  wingman({stamp}){stamp('ally',0,0,0)},
  armor({box}){
    for(let layer=0;layer<3;layer++){
      const y=layer*5,z=-layer*3,w=12-layer*2
      for(let i=0;i<15;i++){
        const dx=Math.max(0,Math.abs(i-7)-4),r=w-dx
        box(-r,y+Math.floor(i/4),z+i,r*2+1,4,1,i<2?ink:layer===2?steel:dark)
        box(-r+1,y+Math.floor(i/4)+4,z+i,r*2-1,1,1,i===14?silver:i>11?rim:layer===2?steel:dark)
      }
      if(layer===2)for(const s of sides)for(let i=0;i<7;i++)box(i*s,18,2-Math.floor(i/2),1,1,3,gold)
    }
  },
  vampire({box,post}){
    post(0,0,-2,4,7,ink);post(0,0,1,2,7,rim)
    post(0,0,3,15,5,red);post(0,0,13,5,5,teal);post(0,0,18,3,7,steel);post(0,0,21,3,3,dark)
    for(const s of sides){
      box(s*6-1,-1,2,2,3,17,rim);box(s*9-1,-1,5,2,3,14,dark)
      box(s<0?-10:4,-1,4,7,3,2,steel);box(s<0?-10:4,-1,18,7,3,2,steel)
      box(s*9-1,-1,10,2,3,3,orange)
    }
    box(-3,4,4,1,1,12,rose);box(-1,6,6,3,1,7,light);box(-3,6,8,7,1,3,light)
  },
  cloak({stamp,box}){
    stamp('ally',0,0,0,(x,y,z,c)=>x<0?c:y%3===0?null:z>=3?violet:purple)
    for(let i=0;i<5;i++)box(7+i%2*4,-8+i*6,6,9+i%3*3,1,1,i%2?ice:violet)
  },
  secondary({post,box,drum}){
    for(const s of sides){
      const x=10*s
      post(x,0,-4,3,10,dark);post(x,0,-1,2,9,rim);post(x,0,1,4,8,steel)
      box(x-5,-5,5,11,12,4,rim);box(x-3,-5,9,7,5,3,dark);box(x-2,0,10,5,1,2,cyan)
      drum(5,6,3,dark,x,6);drum(10,13,1,silver,x,6)
      drum(20,4,2,steel,x,6);drum(22,1,2,orange,x,6);drum(24,1,1,ink,x,6)
    }
  },
  radar({post,box,dot}){
    post(0,0,-5,3,8,dark);post(0,0,-2,2,7,rim);post(0,0,0,6,3,steel)
    for(let u=-14;u<=14;u++)for(let v=-9;v<=9;v++){
      const d=(u/14)**2+(v/9)**2
      if(d>1)continue
      const y=Math.round(4*d-v*.42)
      for(let i=0;i<2;i++)dot(u,y+i,12+v,i===0?dark:d>.82?silver:u%5===0||v%4===0?rim:steel)
    }
    for(let i=0;i<=10;i++)for(const s of sides)dot(s*(10-i),4+i*.6,9+i*.6,dark)
    box(-1,10,14,3,3,3,orange);box(-1,13,15,3,1,1,light)
    box(-4,7,-2,9,1,1,cyan)
  },
  amp({box,disk,post}){
    post(0,0,-7,4,11,steel);post(0,0,-3,2,9,purple)
    post(0,0,-1,11,5,violet);post(0,0,10,2,4,ice)
    for(const z of [-1,3,7,10])disk(0,0,z,8,z===3?ice:silver,5,true)
    for(const x of sides)for(const y of sides){
      box(6*x-1,6*y-1,-4,3,3,14,dark);box(6*x-1,6*y-1,10,3,3,2,gold)
      box(6*x,6*y,12,1,1,2,light)
    }
    for(const s of sides)box(-2,s*5,0,5,1,10,ice)
  },
  laser({box,drum,disk}){
    drum(-14,22,5,dark);drum(-14,5,6,rim);drum(-8,2,6,orange)
    for(let i=-5;i<8;i+=3)drum(i,1,6,steel)
    drum(8,4,5,rim);disk(0,12,0,4,ink);disk(0,13,0,3,gold)
    drum(14,14,1,light)
    for(const s of sides){
      box(s*6-1,-9,-2,3,27,5,steel);box(s*6-1,-8,3,3,25,1,rim)
      box(s*6-1,12,4,3,5,1,gold)
    }
    box(-1,-8,6,3,15,1,gold)
  }
}
const cache=new Map()
function moduleHull(id){
 const {box:b,bevel:v,disk:d,vent,hatch,aerial,finish}=workshop()
 const tint=[gold,ice,violet,mint,orange,gold,cyan,red,orange,violet][Object.keys(specialParts).indexOf(id)]
 v(0,0,-5,11,12,4,dark,4);v(0,0,-1,10,11,2,steel,4)
 for(const s of sides){b(s*9,-8,1,2,17,1,tint);vent(s*7-1,4,1,3,6)}
 switch(id){
 case 'war':case 'salvo':
   for(const x of [-6,-2,2,6]){
     b(x-1,-12,1,3,21,4,ink);b(x-1,-15,5,3,18,2,rim)
     if(id==='war'){b(x,-22,6,1,17,2,silver);b(x-1,-22,6,3,3,2,ink)}
     else{b(x-1,-18,5,3,5,2,light);b(x,-21,5,1,4,2,orange)}
     b(x-1,-6,7,3,2,1,tint)
   }break
 case 'overclock':case 'rage':case 'glass':
   for(let z=0;z<17;z++){const w=id==='glass'?Math.max(1,7-Math.abs(z-8)):4
     d(0,0,z,w,1,z%4?tint:light)
     if(id!=='glass'&&z%4===0)d(0,0,z,8,2,id==='rage'?brass:purple,6)}
   for(const s of sides)b(s*7,-1,0,2,3,13,dark)
   break
 case 'marshal':aerial(0,2,1,15);for(let x=-10;x<=10;x++){const y=Math.round(x*x/21);b(x,y-3,6,1,2,9,dark);b(x,y-4,7,1,1,7,x%3?tint:ice)}break
 case 'ember':case 'salvage':
   for(const s of sides){const x=s*5
     for(let y=-8;y<11;y++){const w=y>5?4:3;b(x-w,y,1,w*2+1,1,6,y%3?dark:tint)}
     b(x-3,11,1,7,2,6,ink);b(x-2,13,2,5,1,4,tint)
     if(id==='salvage')for(let i=0;i<6;i++)b(s*(5+i)-1,-10-i,1,3,3,5,mint)}
   break
 case 'legion':for(const s of sides)for(let j=-1;j<=1;j++){d(s*4,j*7,1,3,6,ink);d(s*4,j*7,7,3,1,tint,2);d(s*4,j*7,7,1,1,rim)}break
 case 'fort':for(let i=-1;i<=1;i++){v(i*6,0,1,3,10,5,steel);hatch(i*6-2,-8,6,5,17,ice);b(i*6,-7,7,1,11,1,silver)}break
 }
 return finish()
}
export function upgradeVoxels(id){
  if(specialParts[id]&&!cache.has(id))cache.set(id,moduleHull(id))

  if(!cache.has(id))cache.set(id,volume(parts[id]))
  return cache.get(id)
}

