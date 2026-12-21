// Preserve the original 34 × 46 × 13 stack, paint indices and nozzle anchors.
// Each side uses the same local offsets from the fuselage centreline.
export function refineJet(slices){
  for(const side of [-1,1]){
    const set=(x,y,z,c)=>{slices[z][34*y+(side<0?16-x:17+x)]=c}
    // Narrow canopy, dark seals and a raised central rib.
    for(let y=11;y<=19;y++){
      const z=y<13?8:y<18?9:8
      set(0,y,z,y===19?3:y===16?34:side<0?36:35)
      set(1,y,z-1,y===16||y===19?2:34)
      if(y>12&&y<18)set(0,y,z+1,y===16?4:side<0&&y<16?37:35)
    }
    if(side<0)set(0,14,10,38)
    // Intakes and a recessed channel along each engine cover.
    for(let y=20;y<34;y++){
      set(3,y,7,y===20?6:y<24?2:4)
      set(4,y,7,y===20?7:y<24?1:y%4===0?3:5)
      set(5,y,6,y<24?4:y===29?6:3)
      if(y>=24)set(2,y,8,y===31?3:y===24?6:5)
    }
    for(let y=24;y<30;y++)set(0,y,8,y%2?3:5)
    // Inset ailerons, low-profile underwing rails, original orange tips.
    for(let x=7;x<14;x++){
      set(x,32,x<11?5:4,x===13?18:2)
      set(x,33,x<11?5:4,x<13?5:19)
    }
    for(let y=26;y<=36;y++){
      set(9,y,3,3);set(9,y,2,y===26?6:y===34?18:4)
      if(y>27&&y<35)set(8,y,3,2)
    }
    // Flush fastening strips and cooling slots on each original wing.
    for(let i=0;i<4;i++){
      set(8+i,27+i,5,i===3?8:6)
      set(6,25+i*2,6,i===0?7:3)
    }
    set(15,31,5,side<0?21:37)
    // Root of the swept fins and ribbed engine collars.
    for(let y=35;y<=41;y++){
      set(4,y,7,3)
      set(5,y,8,y>38?18:4)
      set(6,y,8,y<38?3:y===38?6:4)
      if(y>37)set(6,y,9,y===39?5:3)
      set(1,y,8,y<39?4:y%2?2:5)
    }
    for(let x=0;x<4;x++){
      set(x,42,7,x===1?5:3)
      set(x,43,6,x===0||x===3?2:4)
    }
  }
  return slices
}
