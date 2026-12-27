// Compact fittings built in the same local coordinate system and paint indices as the hull.
// x is lateral, y is the original sprite row measured from the nose, z is the slice.
export const fittings={
  amp(b){for(const s of [-1,1]){b(7*s-1,27,6,3,5,3,4);b(7*s,27,9,1,5,1,38);b(7*s-1,28,10,3,1,1,20);b(7*s-1,30,10,3,1,1,20)}},
  rapid(b){for(const x of [-3,-1,1,3]){b(x,5,5,1,8,1,6);b(x,5,6,1,2,1,2)}},
  speed(b){for(const s of [-1,1]){b(5*s-1,35,5,3,9,3,4);b(5*s-1,42,6,3,3,2,20);b(5*s,44,6,1,1,1,52)}},
  damage(b){for(const s of [-1,1]){b(s*5-1,17,6,3,6,2,3);for(let y=17;y<23;y+=2)b(s*5-1,y,8,3,1,1,22)}},
  shield(b){for(const x of [-8,8]){b(x-1,33,6,3,5,2,34);b(x-1,34,8,3,3,1,37);b(x,35,9,1,1,1,38)}},
  crit(b){b(-1,9,6,3,3,2,3);b(0,9,8,1,3,2,37);b(-1,11,9,3,1,1,38)},
  critDamage(b){for(const s of [-1,1]){b(s*7-1,20,5,3,5,2,18);b(s*7-1,21,7,3,2,1,21)}},
  missile(b){for(const s of [-1,1]){
    const x=s*19
    b(s>0?14:-19,28,4,6,5,2,3);b(x-1,16,3,3,24,3,8)
    b(x,12,4,1,5,2,38);b(x-1,15,4,3,3,2,36);b(x-1,21,3,3,3,4,20)
    b(x-3,35,4,7,3,1,5);b(x,34,5,1,6,4,19);b(x-1,40,3,3,1,3,2);b(x,40,4,1,1,1,21)
  }},
  flare(b){for(const x of [-10,10]){b(x-1,34,5,3,5,3,3);for(let y=34;y<=38;y+=2)b(x-1,y,8,3,1,1,21)}},
  drone(b){for(const x of [-12,12]){b(x-1,25,5,3,8,3,3);b(x-2,29,8,5,2,1,6);b(x,26,8,1,2,1,37)}},
  wingman(b){for(const x of [-6,6]){b(x,34,8,1,5,3,35);b(x,35,11,1,2,2,38)}},
  ground(b){b(3,23,6,4,4,3,4);b(4,23,9,2,4,1,36);b(5,23,10,1,1,3,7)},
  regen(b){b(-2,30,8,5,5,1,34);b(0,31,9,1,3,1,38);b(-1,32,9,3,1,1,38)},
  armor(b){for(const x of [-8,8])for(let y=25;y<33;y+=3){b(x-2,y,6,5,3,2,4);b(x-2,y,8,5,2,1,8);b(x+1,y,8,1,2,1,20)}},
  vampire(b){for(const x of [-3,3]){b(x-1,34,7,3,6,2,17);b(x,35,9,1,4,1,20)}},
  cloak(b){for(const x of [-14,14])for(let i=0;i<3;i++)b(x-1,28+i*3,6,3,1,2,35+i)},
  secondary(b){
    for(const x of [-11,11]){
      b(x-2,20,5,5,8,3,3);b(x-1,20,8,3,7,2,6);b(x-1,25,10,3,2,1,20)
      b(x,7,8,1,14,2,8);b(x-1,6,8,3,3,2,2);b(x-1,10,8,3,2,2,19)
    }
  },
  radar(b){b(0,22,8,1,2,3,4);b(-4,20,11,9,4,1,7);b(-3,19,11,7,6,1,5);b(-3,21,12,7,1,1,37)},
  laser(b){for(const x of [-9,9]){b(x-1,11,4,3,16,2,3);b(x,11,6,1,14,1,22);b(x,10,5,1,2,1,53)}}
}
for(const [i,id] of ['war','glass','overclock','salvage','salvo','legion','fort','rage','ember','marshal'].entries()){
 fittings[id]=b=>{
   const x=[4,6,5,12,16,10,8,3,6,9][i],y=[5,14,28,18,23,25,18,26,37,20][i]
   for(const s of [-1,1]){
     b(s*x-1,y,7,3,8,2,3);b(s*x-1,y+1,9,3,5,1,8)
     b(s*x,y,10,1,7,1,[21,37,34,38,20,21,37,19,20,34][i])
     if(i===0||i===4)b(s*x,y-6,8,1,9,1,6)
   }
 }
}
export const smokePoints={left:[-13,-6],right:[13,-6],engine:[0,-18],nose:[0,15]}
export function fittedSlices(base,flight,pivot){
  const rows=base.map(({a,b,c})=>({a:[...a],b:[...b],c:[...c]}))
  for(const [id,rank] of Object.entries(flight.loadout||{})){
    if(!rank||!fittings[id])continue
    const offline=flight.suppressed?.has(id)
    fittings[id]((x,y,z,w,l,h,paint)=>{
      for(let k=z;k<z+h;k++)for(let i=x;i<x+w;i++)for(let j=y;j<y+l;j++){
        const row=rows[k]
        row.a.push(i);row.b.push(pivot-j);row.c.push(offline?3:paint)
      }
    })
  }
  for(const key in flight.parts){
    const [x,y]=smokePoints[key]
    for(const row of rows)for(let i=0;i<row.c.length;i++){
      const d=(row.a[i]-x)**2+(row.b[i]-y)**2
      if(d<16)row.c[i]=d<3?19:d<9?1:2
    }
  }
  return rows
}

