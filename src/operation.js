import {afloat,navigate,hull} from './ocean.js'
import {HQ_SCALE as H,BOSS_SCALE as B,MAIN_DECK} from './battle-scale.js'
import {facilities} from './campaign.js'
const hypot=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),dir=(p,q)=>Math.atan2(q.x-p.x,p.y-q.y)
const offset=(p,yaw,d)=>({x:p.x+Math.sin(yaw)*d,y:p.y-Math.cos(yaw)*d})
const live=a=>a.hostile&&!a.dead&&!a.submerged&&!a.takeoff
export function operation(api){
 const {base,region,scene,emit,state:s,hit,blast,shot,spawnFighter,sound,damage}=api
 const {key}=region
 const fixed=[],props=[],bosses=[],timed=[]
 const center=(x,y)=>({x:base.x+x*Math.cos(base.yaw)-y*Math.sin(base.yaw),y:base.y+x*Math.sin(base.yaw)+y*Math.cos(base.yaw)})
 base.model='core';base.hitRadius=20*H;base.height=68*H;base.targetId='core'
 const deck={...base,model:'pad',decor:true,hostile:false,priority:false}
 const sites=facilities.map((f,i)=>{
  const a={...center(f.x*H,f.y*H),...{name:f.name,targetId:f.key,hp:f.hp,maxHp:f.hp},type:'facility',id:-1-i,hostile:true,ground:true,model:i<2?'strip':f.key,yaw:base.yaw,
    hitRadius:f.r*H,z:base.z+4*MAIN_DECK+.5,height:(i<2?4:19)*H,age:0,dead:false}
  fixed.push(a);return a
 })
 const by=Object.fromEntries(sites.map(a=>[a.targetId,a]))
 const alive=id=>!by[id]?.dead
 let phase=1,clock=0,active=false,tick=0,nextAir=9,nextAA=7,nextSAM=12,nextSpecial=5,fire=0,heatAt=0,finale=false
 const water=(size,turn,model)=>{
  for(let r=272;r<=(s.fieldSize?1350:660);r+=28)for(let i=0;i<60;i++){
   const p=offset(base,turn+2.399*i,r)
   if(afloat(scene,p.x,p.y,base.yaw,hull({model}),!!s.fieldSize)&&bosses.every(a=>hypot(a,p)>size*2+35))return p
  }
  return null
 }
 function landscape(){
  const island=(x,y)=>scene.isLand?.(x,y)
  const clutter=[]
  for(let j=0;j<152;j++){
   const p=offset(base,2.399*j,190+(j*81)%565),land=island(p.x,p.y)
   const z=scene.groundAt(p.x,p.y),coast=land&&z<8
   let model
   if(key==='sea'&&coast)model='palms'
   if(key==='sea'&&!land&&j%17===0)model='buoy'
   if(key==='sky'&&!land)model=j%3?'floe':'ice'
   if(key==='twin'&&land&&z>3)model='mesa'
   if(key==='dive'&&!land)model=j%8?'reef':'buoy'
   if(key==='lava'&&land)model='vent'
   if(key==='city'&&land)model=j%4===0?'bridge':'block'
   if(key==='night'&&land&&j%3===0)model='light'
   if(key==='storm')model=coast?'breakwater':!land&&j%8===0?'buoy':null
   if(!model||clutter.some(a=>hypot(p,a)<(model==='light'?125:59)))continue
   const scale=model==='block'?1.5+j%5*.43:model==='bridge'?2:model==='mesa'?.8+(j%4)*.26:.55+(j%6)*.16
   const site={...p,z:z-(land?1:0),yaw:key==='city'?(j%8?0:Math.PI/2):j*.73,model,decor:true,unitScale:scale}
   props.push(site);clutter.push(site)
   if(clutter.length>=38)break
  }
 }
 landscape()
 function addBoss(mode,i=0){
  const sky=['sky','city','night'].includes(mode),land=mode==='lava'||mode==='ground'
  const model=key==='storm'?(phase===1?'boss7':phase===2?'stormSea':'stormSky'):'boss'+region.id
  let anchor=sky?offset(base,base.yaw,172):land?offset(base,base.yaw+Math.PI,246):water(68*B,base.yaw+1+i*1.7,model)
  if(!anchor)return
  const p={...anchor,z:sky?136:land?scene.groundAt(anchor.x,anchor.y)+1:3}
  const a={...p,id:-31-i,type:'boss',mode,hostile:true,elite:true,targetId:'boss'+i,priority:true,age:0,model,name:region.boss+(key==='twin'?[' · 左舷',' · 右舷'][i]:''),ground:land,marine:!sky&&!land,water:hull({model}),yaw:base.yaw,height:(sky?12:land?55:25)*B,hitRadius:(land?35:33)*B,hp:base.hp,maxHp:base.maxHp,origin:p}
  if(land){
    for(let j=props.length-1;j>=0;j--)if(hypot(props[j],p)<115)props.splice(j,1)
    scene.prepareField?.({...a,type:'base4',hitRadius:66});a.z=scene.groundAt(a.x,a.y)+1}
  if(mode==='lava')for(let j=0;j<48;j++){
    const q=offset(a,j*Math.PI/24,86)
    props.push({...q,z:scene.groundAt(q.x,q.y),model:'magma',yaw:j*Math.PI/24,decor:true})
  }
  bosses.push(a)
 }
 function deploy(){
  for(const a of bosses){a.dead=true;blast(a,33)}
  bosses.length=0
  addBoss(key==='storm'?['ground','sea','sky'][phase-1]:key)
  if(key==='twin')addBoss(key,1)
  if(!bosses.length)addBoss('sky')
  s.boss=region.boss;s.phase=phase;s.bossActive=true
  if(key==='twin'&&!active)s.linkShield=95
  active=true;clock=0;nextSpecial=3;nextAir=5
  emit('spawn',{name:region.boss,type:bosses[0].model,detail:region.attack})
  sound('thunder',base)
 }
 function warn(a,to,kind,n){
  const fx={x:a.x,y:a.y,z:a.z+16*B,kind:'laser-warn',end:to,life:1.45,maxLife:1.45,enemy:true}
  if(kind==='laser')api.effects().push(fx)
  else api.effects().push({...to,kind:'danger',life:1.45,maxLife:1.45,size:38})
  timed.push({at:s.elapsed+1.45,from:a,to,kind,n,fx})
 }
 function sabotage(a){
  if(a.dead)return
  a.hp=0;a.dead=true
  props.push({...a,decor:true,hostile:false,dead:false,model:'wreck',unitScale:1.42*H,ruin:true})
  if(a.model==='strip')for(let i of [-1,1])props.push({...offset(a,a.yaw,49*H*i),z:a.z,yaw:a.yaw,model:'wreck',ruin:true,decor:true})
  blast(a,26);sound('explosion',a)
  s.destroyed.push(a.targetId);s.score+=300;s.kills++
  if(s.target===a.targetId)s.target='core'
  if(a.targetId==='power'){
    for(const v of api.actors())if(v.laser)v.beam=null
    for(const e of api.effects())if(e.kind==='laser-warn')e.life=0
  }
  if(a.targetId==='ammo'){
    for(const t of [...sites,base].filter(t=>!t.dead&&hypot(t,a)<150*H))
      timed.push({at:s.elapsed+.12+hypot(t,a)/(133*H),kind:'chain',to:t})
  }
  if(a.targetId==='fuel'){fire=16;heatAt=0}
  emit('sabotage',{key:a.targetId,text:facilities.find(f=>f.key===a.targetId).desc})
  api.xp(44)
 }
 function update(dt,p){
  if(base.dead||finale)return
  tick+=dt
  for(const a of props)if(a.ruin)a.age=(a.age||0)+dt
  if(!active&&(!s.fieldSize||s.found)&&(s.wave>=3||base.hp<=base.maxHp*.9))deploy()
  const ratio=base.hp/base.maxHp,newPhase=ratio<=.33?3:ratio<=.66?2:1
  if(active&&phase!==newPhase){
    phase=newPhase;s.phase=phase
    if(key==='storm')deploy()
    if(key==='twin')s.linkShield=65
    for(const a of bosses)blast(a,27)
    nextSpecial=1.7
    emit('support',{text:region.boss+' · 阶段 '+phase+' / 3'})
  }
  if(fire>0){
    fire-=dt;heatAt-=dt
    if(heatAt<=0){
      heatAt=.5;blast({...by.fuel,z:by.fuel.z+11},21)
      for(const a of [...sites,...api.actors()])if(live(a)&&hypot(a,by.fuel)<=92*(a.targetId?H:1)&&a.z<69)hit(a,a===base?5:4,false,true)
      if(hypot(p,by.fuel)<70&&p.z<58)damage(4,by.fuel)
    }
  }
  for(let i=timed.length-1;i>=0;i--){
    const t=timed[i];if(t.at>s.elapsed)continue
    timed.splice(i,1)
    if(s.over)return
    if(t.kind==='chain'&&!t.to.dead){blast(t.to,33);sound('explosion',t.to);hit(t.to,t.to===base?230:94,false,true)}
    if(t.kind==='laser'&&alive('power')&&!t.from.dead&&!t.from.stun)api.laser(t.fx,t.to,true,11,p)
    if(t.kind==='bomb'&&!t.from.dead){
      const z=scene.groundAt(t.to.x,t.to.y)
      if(t.to.z-z>20)blast(t.to,32)
      else blast({...t.to,medium:scene.isLand?.(t.to.x,t.to.y)?'soil':'water',z},32)
      sound('explosion',t.to)
      if(hypot(p,t.to)<39&&Math.abs(p.z-t.to.z)<56)damage(12,t.to)
    }
  }
  if(base.dead||s.over)return
  const canSee=!api.hidden()&&hypot(base,p)<(alive('sensor')?560:364)
  if(alive('repair'))for(const a of api.actors())if(live(a)&&!a.ground&&!a.marine&&hypot(a,base)<240&&a.hp<a.maxHp){
    a.hp=Math.min(a.maxHp,a.hp+dt*1.8)
    if(Math.floor(tick*2)!==Math.floor((tick-dt)*2))api.effects().push({...a,kind:'repair',life:.42,maxLife:.42,size:12})
  }
  if(canSee&&alive('aa')&&!by.aa.stun&&tick>=nextAA){
    for(let i=-1;i<=1;i++)shot(by.aa,p,{enemy:true,damage:4,speed:235,offset:i*.105})
    nextAA=tick+3.4/api.pace()
  }
  if(canSee&&alive('silo')&&!by.silo.stun&&tick>=nextSAM){
    shot(by.silo,p,{enemy:true,kind:'missile',damage:8,speed:116,life:5});sound('missile-launch',by.silo);nextSAM=tick+10/api.pace()
  }
  if(!active)return
  clock+=dt
  const hidden=api.hidden()
  for(const a of bosses){
    a.hp=base.hp;a.age+=dt;a.phase=phase
    if(a.stun>0)continue
    if(a.marine){
      const far=hypot(a,base)>Math.max(585,hypot(a.origin,base)+90)
      const delta=dir(a,base)-a.yaw
      navigate(scene,a,far?Math.sin(delta)*dt*.75:dt*.08,dt*(10+3*phase),dt,!!s.fieldSize)
    }else if(!a.ground){
      const k=clock*(.18+phase*.04)
      a.x=base.x+Math.sin(k)*169;a.y=base.y-Math.cos(k)*169;a.yaw=k+Math.PI/2;a.z=p.levelFlight?p.z:138+Math.sin(k*2)*20
    }
    a.submerged=key==='dive'&&clock%13>9;a.masked=key==='night'&&clock%10>6&&hypot(p,a)>210
    if(a.submerged)continue
    if(a.ground&&key==='lava'&&Math.abs(hypot(p,a)-86)<21&&p.z<55)damage(8,a)
  }
  const boss=bosses[0]
  if(key==='twin'&&s.linkShield>0&&bosses.length===2){
    const link=bosses[1]
    api.effects().push({kind:'laser',orbital:true,x:boss.x,y:boss.y,z:boss.z+30*B,end:{x:link.x,y:link.y,z:link.z+30*B},life:dt+.008,maxLife:dt+.008})
  }
  if((key==='sky'||key==='sea')&&clock>=nextAir&&!boss.stun){
    spawnFighter(boss,key==='sky'?'drone':'fighter')
    if(key==='sky'||phase>1)spawnFighter(boss,'fighter',true)
    nextAir=clock+12-phase*2
  }
  if(clock>=nextSpecial){
    for(const a of bosses){
      if(a.submerged||a.stun||hidden||hypot(p,a)>(alive('sensor')?800:520))continue
      let m={...a,z:a.z+15*B}
      if(a.mode==='city'||(key==='storm'&&phase===3)){
        if(alive('power'))for(let n=-phase;n<=phase;n++)warn(a,{...offset(p,p.yaw+Math.PI/2,30*n),z:p.z},'laser')
        sound('jam',a)
      }else if(key==='night'||a.mode==='lava'||a.mode==='ground'){
        for(let n=-phase;n<=phase;n++)warn(a,{...offset(offset(p,p.yaw,88),p.yaw+Math.PI/2,43*n),z:p.z},'bomb')
      }else if(a.mode==='dive'||a.mode==='sky'){
        if(alive('silo'))for(let n=-phase;n<=phase;n++)shot({...m,x:m.x+n*11},p,{kind:'missile',enemy:true,offset:n*.21,damage:7,speed:123,life:6})
      }else for(let n=-phase;n<=phase;n++){
        shot({...m,x:m.x+n*15},p,{enemy:true,damage:6,speed:200+phase*17,offset:n*.085,life:4})
      }
      sound('enemy-shot',m)
    }
    nextSpecial=clock+(7.6-phase*1.35)/api.pace()
  }
 }
 function covers(p,a){
  if(key!=='city')return false
  return props.some(t=>{
    if(t.model!=='block')return false
    const dx=a.x-p.x,dy=a.y-p.y,f=((t.x-p.x)*dx+(t.y-p.y)*dy)/(dx*dx+dy*dy||1)
    return f>0&&f<1&&Math.hypot(p.x+f*dx-t.x,p.y+f*dy-t.y)<t.unitScale*9&&p.z+f*(a.z-p.z)<t.z+t.unitScale*32
  })
 }
 function selected(){return [base,...fixed,...bosses].find(a=>a.targetId===s.target&&!a.dead)}
 function paint(){
  const out=[deck,...props.filter(t=>t.ruin||t.model==='magma'||(!bosses.some(a=>a.marine&&hypot(a,t)<104)&&!base.sites?.some(v=>hypot(v,t)<112))),...fixed.filter(a=>!a.dead),...bosses.filter(a=>!a.dead&&!a.submerged&&!a.masked)]
  const target=selected()
  for(const a of [base,...fixed,...bosses])a.focus=a===target
  return out
 }
 function finish(){
  finale=true
  s.ending=[base,...bosses,...sites.filter(a=>!a.dead)].map(({x,y,z})=>({x,y,z}))
  for(const a of bosses)a.dead=true
 }
 return {save:()=>({base,sites,props,bosses,timed,phase,clock,active,tick,nextAir,nextAA,nextSAM,nextSpecial,fire,heatAt,finale}),
 load(d){
   ;({phase,clock,active,tick,nextAir,nextAA,nextSAM,nextSpecial,fire,heatAt,finale}=d)
   for(const [a,b] of [[props,d.props],[bosses,d.bosses],[timed,d.timed]])a.splice(0,a.length,...b)
 },deck,update,alive,sabotage,paint,finish,covers,selected,bosses,sites,base,get targets(){return [...fixed,...bosses]},get active(){return active}}
}
