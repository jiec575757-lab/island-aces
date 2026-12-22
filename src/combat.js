import {planes,regions,pairs,activeEvolutions,campaignStats} from './campaign.js'
import {operation} from './operation.js'
import { clearSight, wingModes, incoming, impactPart } from './sortie.js'
import { difficulties, headquarters, satelliteTypes, formations, fleet, runway, taxi, traits } from './siege.js?v=2.4.1'
import { UPGRADES, upgradeById, deriveStats, xpRequired, PLAYER_MAX_HP, WING_SHARE } from './upgrades.js?v=2.8.0'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), angle=a=>a-Math.PI*2*Math.round(a/(Math.PI*2))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const segment=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz||1),0,1);return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t,p.z-a.z-dz*t)}
export const ENEMIES={
  fighter:{name:'巡逻战机',hp:3,speed:68,damage:8,contact:12,xp:10,scale:1,model:'fighter'},
  fast:{name:'疾风精英',hp:6,speed:105,damage:5,contact:18,xp:16,scale:.82,elite:true,model:'fast'},
  tank:{name:'重甲精英',hp:16,speed:45,damage:11,contact:26,xp:27,scale:1.18,elite:true,model:'tank'},
  striker:{name:'火箭突击机',hp:7,speed:65,damage:8,contact:18,xp:22,scale:1,elite:true,model:'striker',missiles:'straight'},
  hunter:{name:'猎手精英',hp:9,speed:63,damage:10,contact:18,xp:25,scale:1,elite:true,model:'hunter',missiles:'homing'},
  drone:{name:'自爆无人机',hp:2,speed:96,damage:16,contact:16,xp:16,scale:.7,elite:true,model:'drone'},
  base:{name:'一级防空基地',hp:36,speed:0,damage:4,contact:18,xp:32,elite:true,model:'base',ground:true,hitRadius:24,height:31,muzzle:18,healRadius:165,heal:1.2},
  gunboat:{name:'海狼巡洋舰',hp:28,speed:42,damage:4,contact:28,xp:42,elite:true,model:'gunboat',marine:true,hitRadius:28,height:26,muzzle:14,water:[30,11]},
  base2:{name:'二级火箭基地',hp:96,speed:0,damage:4,contact:28,xp:52,elite:true,model:'base2',ground:true,hitRadius:28,height:35,muzzle:19,healRadius:170,heal:1.4,missiles:'barrage'},
  warship:{name:'苍礁驱逐舰',hp:68,speed:22,damage:5,contact:38,xp:84,elite:true,model:'warship',marine:true,hitRadius:43,height:35,muzzle:19,water:[51,16],missiles:'salvo'},
  base3:{name:'三级机库基地',hp:222,speed:0,damage:4,contact:38,xp:94,elite:true,model:'base3',ground:true,hitRadius:36,height:38,muzzle:21,healRadius:190,heal:1.6,launch:6,capacity:3,missiles:'homing'},
  base4:{name:'四级激光基地',hp:126,speed:0,damage:4,contact:28,xp:88,elite:true,model:'base4',ground:true,hitRadius:31,height:40,muzzle:23,healRadius:180,heal:1.5,laser:true},
  carrier:{name:'远洋航空母舰',hp:150,speed:14,damage:3,contact:46,xp:150,elite:true,model:'carrier',marine:true,hitRadius:61,height:31,muzzle:16,water:[65,24],healRadius:235,heal:2,launch:5,capacity:4},
  base5:{name:'五级要塞基地',hp:360,speed:0,damage:5,contact:42,xp:165,elite:true,model:'base5',ground:true,hitRadius:43,height:49,muzzle:27,healRadius:225,heal:2,launch:5,capacity:4,missiles:'combined',laser:true},
  jammer:{name:'电磁雷达基地',hp:234,speed:0,damage:4,contact:34,xp:155,elite:true,model:'jammer',ground:true,hitRadius:34,height:49,muzzle:19,jamRadius:330},
  awacs:{name:'空中预警机',hp:16,speed:47,damage:0,contact:15,xp:45,scale:1,elite:true,model:'awacs',relay:520,hitRadius:16},
  bomber:{name:'重型轰炸机',hp:22,speed:53,damage:0,contact:22,xp:52,scale:1,elite:true,model:'bomber',missiles:'barrage',hitRadius:17},
  ew:{name:'电子战飞机',hp:11,speed:74,damage:5,contact:14,xp:38,scale:1,elite:true,model:'ew',pulse:400},
  stealth:{name:'隐形战机',hp:9,speed:88,damage:6,contact:12,xp:42,scale:.95,elite:true,model:'stealth',stealth:true,missiles:'homing'},
  heli:{name:'武装直升机',hp:12,speed:32,damage:6,contact:12,xp:35,scale:1,elite:true,model:'heli',missiles:'straight'},
  cargo:{name:'补给运输机',hp:14,speed:44,damage:0,contact:14,xp:36,scale:1,elite:true,model:'cargo',hitRadius:17},
  command:{name:'空中指挥机',hp:18,speed:49,damage:0,contact:18,xp:55,scale:1,elite:true,model:'command',command:360,hitRadius:16},
  sub:{name:'潜艇',hp:36,speed:16,damage:0,contact:18,xp:86,model:'sub',elite:true,marine:true,water:[33,10],hitRadius:23,height:17,muzzle:12,missiles:'homing'},
}

export const SPAWN_UNLOCKS=Object.fromEntries([...formations.map((id,i)=>[id,i+1]),...fleet.types.map((id,i)=>[id,fleet.first+i*fleet.period]),...satelliteTypes.map((id,i)=>[id,2*i+2])])
export const ENEMY_LIMITS={gunboat:1,warship:1,tank:3,base:2,base2:2,base3:1,base4:1,carrier:1,base5:1,jammer:1,awacs:1,bomber:2,ew:1,command:1,cargo:1,sub:1,stealth:2,heli:2}
const atDistance=(p,bearing,distance)=>({x:p.x+Math.sin(bearing)*distance,y:p.y-Math.cos(bearing)*distance})
const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const altitudeFactor=p=>clamp(1+((p.z??110)-110)*.0018,.84,1.32)
const air=a=>!a.ground&&!a.marine
const isHostile=a=>a.hostile&&!a.dead
const isRound=e=>e.kind==='bullet'||e.kind==='missile'||e.kind==='drone'

const MAX_ENEMY_ROUNDS=640
const JAMMED_PASSIVES=5
export function enemyGrowth(level,elapsed=0,rules=difficulties.hard){
  const ranks=Math.max(0,level-1)*rules.growth,minutes=elapsed/60*rules.growth
  return {
    move:Math.min(2,1+.033*ranks+.12*minutes),
    projectile:Math.min(2.15,1+.038*ranks+.17*minutes),
    volley:Math.min(Math.ceil(7*rules.growth),1+Math.floor(ranks/4)+Math.floor(elapsed*rules.growth/48)),
    cadence:Math.min(2.65,1+.063*ranks+.24*minutes),
    detection:Math.min(1.85,1+.035*ranks+.095*minutes),
    missiles:Math.min(Math.ceil(5*rules.growth),1+Math.floor(ranks/4)),
  }
}
export function createCombat(scene,onEvent=()=>{},random=Math.random,{autoFire=true}={}){
  let S={},actors=[],effects=[],ranks={},stats=deriveStats(),timers={},sequence=0,offers=[],pending=0,refreshes=0,wingSlots=[],pendingFlights=[],rules=difficulties.easy,manualFire=false,enemyRounds=0
  let op=null,plane=planes[0],region=regions[0],ev=new Set(),escorts=[],beamTime=0,volley=0
  const fighting=()=>op&&actors.includes(op.base)&&!op.base.dead
  const targets=()=>fighting()?actors.concat(op.targets):actors
  const fieldDamage=(amount,from)=>damage(amount*rules.damage,from)
  let jammer=null,runId=0
  const suppressed=new Set()
  const ownedWings=()=>wingSlots.map(s=>s.actor).filter(a=>a&&!a.dead)
  const livingWings=()=>suppressed.has('wingman')?[]:ownedWings()
  const shieldAvailable=()=>stats.shieldMax>0?S.shield:0
  const cloaked=()=>!suppressed.has('cloak')&&S.cloak>0
  let best=0;try{best=Number(localStorage.getItem('island-aces-best')||0)}catch{}
  const emit=(type,data={})=>onEvent(type,data)
  const sound=(cue,source,level=1)=>emit('sound',{cue,source,level})
  let warningClock=0,weather='clear',lightning=0
  const sync=()=>{
    if(S.active&&!S.over)updateInterference(scene.telemetry)
    updateFiring()
    const units=actors.filter(a=>!a.submerged)
    if(fighting())units.push(...op.paint(),...escorts)
    scene.setCombat(units,effects)
    const broken=S.parts||{}
    scene.setCombatFlight?.(S.active?{
      plane:plane.id,region:region.id,nozzle:plane.nozzle,rotor:ev.has('vulcan')&&S.firing?Math.floor(S.elapsed*18)%12:0,evolved:[...ev],
      speed:stats.speed*(broken.engine?.82:1)*(cloaked()&&ev.has('ghost')?1.6:1),
      agility:stats.agility*(1-.12*Number(!!broken.left)-.12*Number(!!broken.right)),
      shield:S.phaseShield>0||shieldAvailable()>0,armor:S.hp<=plane.hp*.5&&stats.armor>0,cloaked:cloaked(),
      parts:broken,loadout:ranks,suppressed,approach:S.elapsed<4?S.elapsed:null
    }:null)
  }
  function instruments(dt,p){
    S.ew=region.key==="twin"&&S.elapsed%22>14||region.key==="city"&&S.bossActive&&S.elapsed%14>10||actors.some(a=>isHostile(a)&&!a.stun&&a.pulse&&horizontal(p,a)<=a.pulse&&a.age%8<4)
    S.blackout=region.key==="storm"&&S.elapsed%9>8||lightning>0||(S.ew&&S.elapsed%2<.4)
    S.ghosts=S.ew&&!S.blackout?[0,1,2].map(k=>({angle:k*2.1+S.elapsed*.63,r:22+k*10})):[]
    S.alert=S.over?'':S.locked?'被锁定':S.detected?'被发现':''
    S.relay=actors.some(a=>isHostile(a)&&a.relay)
    S.threat=S.over?null:incoming(effects,p)
    if(S.threat)S.alert="导弹来袭"
    if(!S.threat){warningClock=0;return}
    warningClock-=dt
    const period=clamp(S.threat.eta*.24,.17,.85)
    if(warningClock<=0||warningClock>period){
      emit('incoming',S.threat);warningClock=period
    }
  }
  const blast=(p,size=6,kind='blast')=>effects.push({kind,x:p.x,y:p.y,z:p.z,size,life:.48,maxLife:.48})
  const save=()=>{if(S.score>best){best=S.score;try{localStorage.setItem('island-aces-best',String(best))}catch{}}}
  function rebuildStats(){
    ev=new Set(activeEvolutions(ranks,suppressed).map(e=>e.key))
    stats=campaignStats(deriveStats(Object.fromEntries(Object.entries(ranks).filter(([id])=>!suppressed.has(id)))),plane,ev)
    if(!ev.has('phase'))S.phaseShield=0
    if(!ev.has('orbital'))beamTime=0
    if(!ev.has('nest'))escorts=[]
  }
  function wingPosition(p,i){
    const row=Math.floor(i/2),across=(i%2?-1:1)*(28+row*18),behind=18+row*22
    return {x:p.x+Math.cos(p.yaw)*across-Math.sin(p.yaw)*behind,y:p.y+Math.sin(p.yaw)*across+Math.cos(p.yaw)*behind,z:p.z-3-row*2}
  }
  function updateInterference(p){
    const source=actors.find(a=>a.jamRadius&&!a.stun&&isHostile(a)&&horizontal(p,a)<=a.jamRadius)??null
    const previous=jammer,hadWings=suppressed.has('wingman')
    if(source!==previous){jammer=source;suppressed.clear()}
    let changed=source!==previous
    if(source&&suppressed.size<JAMMED_PASSIVES){
      const pool=Object.keys(ranks).filter(id=>!suppressed.has(id))
      while(pool.length&&suppressed.size<JAMMED_PASSIVES){
        suppressed.add(pool.splice(Math.floor(random()*pool.length),1)[0])
        changed=true
      }
    }
    if(!changed)return
    rebuildStats()
    if(!hadWings&&suppressed.has('wingman'))actors=actors.filter(a=>a.type!=='ally')
    if(hadWings&&!suppressed.has('wingman')){
      for(const ally of ownedWings()){
        Object.assign(ally,wingPosition(p,ally.slot),{yaw:p.yaw,roll:p.roll,pitch:p.pitch})
        actors.push(ally)
      }
    }
    if(source!==previous)emit('interference',{active:!!source,count:suppressed.size})
  }
  function landPos(p,min=130,bearing=p.yaw,footprint=22){
    for(let i=0;i<160;i++){const a=bearing+i*2.399,d=min+(i%10)*32,x=p.x+Math.sin(a)*d,y=p.y-Math.cos(a)*d
      if(scene.isLand&&![[0,0],[footprint,0],[-footprint,0],[0,footprint],[0,-footprint]].every(([dx,dy])=>scene.isLand(x+dx,y+dy)))continue
      if(!actors.some(a=>a.ground&&!a.dead&&horizontal(a,{x,y})<(a.hitRadius??22)+footprint+20))return{x,y,z:scene.groundAt(x,y)+2}}
    return null
  }
  function clearWater(x,y,[length,beam],yaw){
    if(!scene.isLand)return true
    const sn=Math.sin(yaw),cs=Math.cos(yaw)
    for(const ahead of [-length,0,length])for(const side of [-beam,0,beam])if(scene.isLand(x+sn*ahead+cs*side,y-cs*ahead+sn*side))return false
    return true
  }
  function seaPos(base,bearing,def){
    // Search outward from the airfield. Check hull clearance before placing a ship.
    for(let d=fleet.inner;d<=fleet.outer;d+=30){
      for(let i=0;i<48;i++){
        const a=bearing+i*2.399,{x,y}=atDistance(base,a,d)
        if(actors.some(v=>v.marine&&!v.dead&&horizontal(v,{x,y})<v.hitRadius+def.hitRadius+35))continue
        for(const yaw of [a+Math.PI/2,a,a+Math.PI/4,a-Math.PI/4]){
          if(!clearWater(x,y,def.water,yaw))continue
          const [length,beam]=def.water,sn=Math.sin(yaw),cs=Math.cos(yaw)
          let clear=true
          for(let u=-length;clear&&u<=length;u+=5)for(let v=-beam;v<=beam;v+=4){
            if(scene.isLand?.(x+sn*u+cs*v,y-cs*u+sn*v)){clear=false;break}
          }
          if(clear)return{x,y,z:2,yaw}
        }
      }
    }
    return null
  }
  function spawn(type='fighter',{bearing,distance=220+(sequence%5)*28,patrol=false,replacing,source}={}){
    if(ENEMY_LIMITS[type]&&actors.filter(a=>a!==replacing&&isHostile(a)&&a.type===type).length>=ENEMY_LIMITS[type]*(region.id===4&&ENEMIES[type].marine?2:1))return null
    const p=scene.telemetry,id=sequence++,def=ENEMIES[type],a=bearing??p.yaw+id*2.399
    let pos
    if(def.ground)pos=landPos(p,Math.max(155,distance),a,def.hitRadius*.65)
    else if(def.marine)pos=seaPos(source,a,def)
    else{
      pos=atDistance(source??p,a,distance)
      pos.z=source?source.z+source.height+12:p.z+((id%3)-1)*12
      pos.z=Math.max(scene.groundAt(pos.x,pos.y)+18,pos.z)
    }
    if(!pos)return null
    const zone=patrol&&air(def)&&type!=='drone'?{...pos,radius:145+(id%3)*18,phase:a}:null
    if(zone){
      Object.assign(pos,atDistance(zone,a,zone.radius*.58))
      pos.z=Math.max(pos.z,scene.groundAt(pos.x,pos.y)+18)
    }
    return{
      ...pos,id,type,...def,maxHp:def.hp,grade:S.level,hostile:true,
      yaw:pos.yaw??Math.atan2(p.x-pos.x,-(p.y-pos.y)),roll:0,pitch:0,
      shot:2.5+id%3*.6,sam:5+id%2,rocket:6+id%3,laserClock:6+id%3,
      launchClock:def.launch,healFlash:0,age:0,collision:0,dead:false,zone,sourceId:source?.id,
    }
  }
  const airCount=()=>actors.filter(a=>isHostile(a)&&air(a)).length
  const hq=()=>actors.find(a=>a.type==='hq'&&isHostile(a))
  function announce(a){
    emit('spawn',{type:a.type,name:a.name,detail:traits[a.type]})
  }
  function launch(source,type,lane=1,delay=0){
    if(!source||source.dead||airCount()>=rules.cap)return null
    if(source.type==='hq'&&op&&!op.alive(lane===1?'strip1':'strip2'))return null
    const a=spawn(type,{source,bearing:source.yaw,distance:0})
    if(!a)return null
    a.cruise=a.speed;a.takeoff=runway(source.type==="boss"?{...source,type:"carrier"}:source,lane,delay)
    taxi(a,0,(x,y)=>scene.groundAt(x,y))
    actors.push(a);announce(a)
    return a
  }
  function establishBase(type,center,yaw){
    const def=type==='hq'?headquarters:ENEMIES[type]
    const hp=type==='hq'?rules.hp:def.hp
    const a={...def,...center,type,hp,maxHp:hp,id:sequence++,hostile:true,age:0,grade:S.level,
      yaw,pitch:0,roll:0,shot:4,sam:6,rocket:8,launchClock:def.launch,laserClock:6,collision:0,dead:false}
    scene.prepareField?.(a)
    a.z=scene.groundAt(a.x,a.y)+1
    actors.push(a);announce(a)
    return a
  }
  function addSatellite(base){
    const index=S.satellites
    if(index>=satelliteTypes.length)return
    // Try the planned sector first, then other clear sites around the same ring.
    for(let i=0;i<72;i++){
      const offset=Math.ceil(i/2)*(i%2?5:-5)
      const yaw=base.yaw+Math.PI*(index/3+offset/180)
      for(const radius of index%2?[385,320]:[320,385]){
        const pos=atDistance(base,yaw,radius)
        if(base.sites.some(site=>horizontal(site,pos)<215))continue
        if([...actors,...(op?.bosses||[])].some(a=>(a.marine||a.type==="boss"&&a.ground)&&!a.dead&&horizontal(a,pos)<185))continue
        base.sites.push(pos)
        establishBase(satelliteTypes[index],pos,yaw)
        S.satellites++
        return
      }
    }
  }
  function startWave(base){
    S.wave++;S.countdown=rules.interval+Math.min(0,S.countdown)
    if(S.wave%2===0)addSatellite(base)
    // Ships have their own berths so a full squadron cannot suppress naval waves.
    if(S.wave>=fleet.first&&(S.wave-fleet.first)%fleet.period===0){
      const start=(S.wave-fleet.first)/fleet.period
      for(let i=0;i<fleet.types.length;i++){
        const type=fleet.types[(start+i)%fleet.types.length]
        if(S.wave<SPAWN_UNLOCKS[type])continue
        const ship=spawn(type,{source:base,bearing:base.yaw+S.wave})
        if(ship&&region.id===4){
          actors.push(ship);announce(ship)
          const second=spawn(type,{source:base,bearing:base.yaw+S.wave+Math.PI})
          if(second){actors.push(second);announce(second)}
          break
        }
        if(ship){actors.push(ship);announce(ship);break}
      }
    }
    const count=S.wave===1?rules.initial:rules.batch
    for(let i=0;i<count;i++){
      const choice=i===0?formations[(S.wave-1)%formations.length]:'fighter'
      if(airCount()>=rules.cap)break
      // Additional pairs leave the hangar only after the previous pair clears it.
      if(!op.alive(i%2?'strip2':'strip1'))continue
      if(i<2){
        if(!launch(base,choice,i?-1:1,i*.55))launch(base,'fighter',i?-1:1,i*.55)
      }else pendingFlights.push({at:S.elapsed+3.4+(i-2)*.65,type:choice,lane:i%2?-1:1})
    }
    if(S.wave%3===0){
      const p=scene.telemetry,type=S.wave%6===0?'rescue':'tanker'
      actors.push({...atDistance(p,p.yaw+.09,295),z:p.z,yaw:p.yaw,id:sequence++,type,model:type,
        service:true,hp:100,maxHp:100,hostile:false,age:0,scale:1,roll:0,pitch:0})
      emit('support',{text:type==='tanker'?'加油机接近 · 可恢复 30 生命':'救援机接近 · 可修复机体'})
    }
    emit('wave',{wave:S.wave})
  }
  function supply(text,hp){
    S.hp=Math.min(plane.hp,S.hp+hp);S.ammo=stats.ammoMax;S.heat=0;S.hot=false
    emit('support',{text})
  }
  function tickOperations(dt,p){
    const base=hq()
    if(!base)return
    S.countdown-=dt
    if(S.countdown<=1e-8)startWave(base)
    while(pendingFlights.length&&pendingFlights[0].at<=S.elapsed){
      const f=pendingFlights.shift()
      launch(base,f.type,f.lane)
    }
    for(const a of actors){
      if(!a.service||a.dead)continue
      a.age+=dt
      if(horizontal(p,a)<100){
        if(a.type==='rescue'){S.parts={};supply('救援到达 · 修复 25',25)}
        else{
          const recovered=Math.min(30,plane.hp-S.hp)
          S.hp+=recovered
          emit('support',{text:'空中加油 · 生命 +'+Math.round(recovered)})
        }
        a.dead=true
      }else if(a.age>=20)a.dead=true
      else{
        if(a.type==='rescue')a.yaw=bearingTo(a,p)
        Object.assign(a,atDistance(a,a.yaw,dt*(a.type==='rescue'?57:38)))
        a.z=Math.max(scene.groundAt(a.x,a.y)+22,a.z+(p.z-a.z)*dt)
      }
    }
  }
  function start(difficulty='easy',airframe=0,map=0,kit=null){
    op=null;plane=planes[airframe]||planes[0];region=regions[map]||regions[0]
    escorts=[];ev=new Set();beamTime=0;volley=0
    runId++;rules=difficulties[difficulty]||difficulties.easy
    actors=[];effects=[];ranks={};stats=deriveStats();timers={};sequence=0;offers=[];pending=0;refreshes=0;wingSlots=[];pendingFlights=[];manualFire=false
    jammer=null;suppressed.clear();warningClock=0;lightning=0
    S={plane:plane.id,region:region.id,maxHp:plane.hp,target:"auto",destroyed:[],phase:1,bossActive:false,phaseShield:0,difficulty:rules.name,won:false,satellites:0,countdown:0,tracking:0,heat:0,hot:false,wingMode:0,parts:{},threat:null,active:true,over:false,revived:false,hp:plane.hp,shield:0,score:0,kills:0,wave:0,level:1,xp:0,elapsed:0,firing:false,shotClock:0,ammo:60,recovery:0,grace:rules.grace,cloak:0}
    ranks={...plane.ranks}
    if(kit)for(const id of [kit.a,kit.b])if(upgradeById[id])ranks[id]??=1
    rebuildStats();S.shield=stats.shieldMax
    scene.clearFields?.();scene.setRegion?.(region.id,plane);scene.pointerLeave?.();scene.release?.();scene.restart?.()
    const p=scene.telemetry
    const base=establishBase('hq',atDistance(p,p.yaw+.06,285),p.yaw+1.22)
    base.sites=[]
    op=operation({base,region,scene,state:S,emit,hit,blast,shot:projectile,sound,damage:fieldDamage,laser:fireLaser,
      xp:awardXP,pace:()=>rules.pace,hidden:cloaked,actors:()=>actors,effects:()=>effects,
      spawnFighter:(boss,type,other=false)=>{
        if(airCount()>=rules.cap)return
        if(boss.marine){launch(boss,'fighter',1,other?2.8:0);return}
        const jet=spawn(type,{source:boss,bearing:boss.yaw+(other?1:-1),distance:35})
        if(jet){actors.push(jet);announce(jet)}
      }})
    startWave(base);sync()
  }
  function stop(){
    save();S.active=false;S.over=false;S.firing=false;S.threat=null;S.parts={};S.ew=false;S.relay=false
    actors=[];effects=[];offers=[];pending=0;refreshes=0;wingSlots=[];pendingFlights=[];jammer=null
    op=null;plane=planes[0];region=regions[0];escorts=[];suppressed.clear();scene.clearFields?.();scene.setRegion?.(0,null);rebuildStats();sync()
  }
  function revive(expectedRun){
    if(!S.active||!S.over||S.won||S.revived||expectedRun!==runId)return false
    S.revived=true;S.over=false;S.hp=plane.hp*.5;S.ammo=stats.ammoMax
    S.heat=0;S.hot=false;S.grace=3;S.recovery=0;S.shotClock=0;S.parts={};S.threat=null;warningClock=0
    effects=effects.filter(e=>!e.enemy||!isRound(e))
    scene.release?.();sync();emit('revived');return true
  }
  function offer(exclude=[]){
    if(!pending||offers.length)return
    if(!exclude.length)refreshes=2
    const pool=UPGRADES.filter(u=>!exclude.includes(u.id));offers=[]
    for(let i=0;i<3;i++)offers.push(pool.splice(Math.floor(random()*pool.length),1)[0].id)
    S.firing=false;emit('upgrade',{level:S.level,choices:offers.slice()})
  }
  function refreshUpgrades(){
    if(!S.active||S.over||!pending||!offers.length||refreshes<=0)return false
    const previous=offers;refreshes--;offers=[];offer(previous);return true
  }
  function awardXP(value){
    if(!S.active||S.over||value<=0)return
    S.xp+=value
    while(S.xp>=xpRequired(S.level)){
      S.xp-=xpRequired(S.level);S.level++;pending++
    }
    offer()
  }
  function chooseUpgrade(id){
    if(!offers.includes(id)||!S.active||S.over)return false
    const pair=pairs[id],newEvo=pair&&!ranks[id]&&ranks[pair.a===id?pair.b:pair.a]
    ranks[id]=(ranks[id]||0)+1;rebuildStats();pending--;offers=[]
    updateInterference(scene.telemetry)
    if(id==='shield')S.shield=Math.min(ranks.shield*30,S.shield+30)
    if(['missile','flare','drone','ground','cloak','secondary','laser'].includes(id))timers[id]=Math.min(timers[id]??1,1)
    if(id==='shield')for(const ally of ownedWings())ally.shield+=30*WING_SHARE
    for(const a of actors)if(a.hostile&&a.grade<S.level)a.grade=S.level
    emit('chosen',{id,rank:ranks[id]})
    if(newEvo)emit('evolved',pair)
    offer();sync();return true
  }
  function damage(amount,from){
    if(!S.active||S.over||offers.length||S.grace>0||S.phaseShield>0)return false
    const absorbed=Math.min(shieldAvailable(),amount);S.shield-=absorbed;S.hp=Math.max(0,S.hp-(amount-absorbed)*(S.hp<=plane.hp*.5?1-stats.armor:1));S.recovery=0;S.grace=rules===difficulties.easy?.85:rules===difficulties.normal?.55:.45
    if(amount>absorbed&&S.hp>0){
      const part=impactPart(scene.telemetry,from)
      S.parts[part]=8
    }
    emit('hit',{hp:S.hp,shield:S.shield,shielded:absorbed===amount})
    if(S.hp<=0){S.over=true;S.firing=false;S.threat=null;save();blast(scene.telemetry,20);emit('over',{...S,best})}
    return true
  }
  function kill(a,credit=true){
    if(a.dead)return;a.dead=true;blast(a,a.marine?32:a.ground?23:12)
    if(credit)emit("defeated",{id:a.type})
    if(!credit){sound('explosion',a,.8);return}
    if(a.type==='cargo')supply('运输机击破 · 修复 15 并补弹',15)
    if(a.type==='hq'){
      offers=[];pending=0;op?.finish();S.score+=3000;S.kills++;S.over=true;S.won=true;S.firing=false;S.threat=null;save()
      sound('explosion',a,1.5);emit('over',{...S,best});return
    }
    S.kills++;S.score+=Math.round(a.xp*10*(1+.06*(a.grade-1)));S.hp=Math.min(plane.hp,S.hp+stats.killHeal);save()
    const xp=Math.round(a.xp*(1+.12*(a.grade-1)))
    emit('kill',{score:S.score,kills:S.kills,name:a.name,xp,source:a,heavy:!!(a.ground||a.marine)});awardXP(xp)
  }
  function hit(a,amount,canCrit=true,environment=false){
    if(a.dead||S.over)return
    let n=amount*(canCrit&&random()<stats.critChance?stats.critMultiplier:1)
    if(!environment){
      if(plane.id===5&&(a.ground||a.marine))n*=2
      if(ev.has('ghost')&&cloaked())n*=2
      if(a.targetId)n*=a.type==='facility'?3:2
    }
    if(a.type==='boss'){
      if(S.linkShield>0){let absorb=Math.min(n,S.linkShield);S.linkShield-=absorb;n-=absorb}
      blast(a,6);a=op.base
    }
    if(a.type==='hq'&&region.id===3&&!environment)n*=.68+.08*Math.min(4,S.destroyed.length)
    a.hp-=n;blast(a,4)
    if(a.type==='hq'&&op)for(const boss of op.bosses)boss.hp=Math.max(0,a.hp)
    if(a.hp<=0){if(a.type==='facility')op.sabotage(a);else kill(a)}
  }
  function allyDamage(ally,amount){
    amount*=rules.damage
    if(!ally||ally.dead)return
    const absorbed=Math.min(stats.shieldMax>0?ally.shield:0,amount);ally.shield-=absorbed;ally.recovery=0
    ally.hp=Math.max(0,ally.hp-(amount-absorbed))

    if(ally.hp<=0){ally.dead=true;blast(ally,9);wingSlots[ally.slot].revive=stats.wingRevive;emit('support',{text:`僚机 ${ally.slot+1} 被击落 / 正在重建`})}
  }
  const hitCenter=a=>({...a,z:a.z+(a.height??0)*.4})
  const bearingTo=(from,to)=>Math.atan2(to.x-from.x,from.y-to.y)
  function nearest(p,range=stats.autoRange,cone=Math.PI){
    let target=null,best=range
    const preferred=fighting()&&op.selected()
    if(preferred&&!(region.id===5&&op.covers(p,preferred))&&!preferred.masked&&!preferred.submerged&&dist(p,hitCenter(preferred))<=range&&Math.abs(angle(bearingTo(p,preferred)-p.yaw))<=cone)return preferred
    for(const a of targets()){if(!isHostile(a)||a.takeoff||a.submerged||a.masked||a.hp<=0||region.id===5&&op?.covers(p,a))continue;const d=dist(p,hitCenter(a)),bearing=bearingTo(p,a);if(d<best&&Math.abs(angle(bearing-p.yaw))<=cone){target=a;best=d}}
    return target
  }
  function updateFiring(){
    if(!S.active||S.over||offers.length){S.firing=false;return null}
    const target=nearest(scene.telemetry,stats.cannonRange,stats.cannonCone)
    S.firing=!S.hot&&(autoFire?!!target:manualFire)
    return target
  }
  function projectile(p,target,{enemy=false,kind='bullet',speed=450,damage=stats.damage,life=2.4,homing=true,offset=0,range,canCrit=true}={}){
    if(enemy&&enemyRounds>=MAX_ENEMY_ROUNDS)return
    let yaw=p.yaw,pitch=p.pitch*.65||0
    if(target){const travel=kind==='bullet'?dist(p,target)/speed*.7:0;const dx=target.x+Math.sin(target.yaw||0)*(target.speed||0)*travel-p.x,dy=target.y-Math.cos(target.yaw||0)*(target.speed||0)*travel-p.y;yaw=Math.atan2(dx,-dy);pitch=Math.atan2(hitCenter(target).z-p.z,Math.hypot(dx,dy))}
    yaw+=offset
    const cp=Math.cos(pitch),ox=Math.sin(yaw)*cp,oy=-Math.cos(yaw)*cp,oz=Math.sin(pitch),off=p.ground||p.marine?4:13
    const guidanceDelay=kind==='missile'&&offset!==0 ? .28 : 0
    effects.push({kind,hot:!enemy&&ev.has('vulcan'),enemy,damage,target,homing,playerTarget:enemy&&!target?.type,speed,yaw,pitch,x:p.x+ox*off,y:p.y+oy*off,z:p.z+oz*off,px:p.x+ox*off,py:p.y+oy*off,pz:p.z+oz*off,vx:ox*speed,vy:oy*speed,vz:oz*speed,life,maxLife:life,range,canCrit,guidanceDelay})
    if(enemy)enemyRounds++
  }
  function beamEndpoint(from,toward,length){
    const scale=length/(dist(from,toward)||1)
    const dx=(toward.x-from.x)*scale,dy=(toward.y-from.y)*scale,dz=(toward.z-from.z)*scale
    const steps=Math.ceil(length/6)
    for(let i=1;i<=steps;i++){
      const t=i/steps,x=from.x+dx*t,y=from.y+dy*t,z=from.z+dz*t
      if(z<=scene.groundAt(x,y)||i===steps)return{x,y,z}
    }
    return toward
  }
  function fireLaser(from,end,enemy,damageAmount,p){
    effects.push({kind:'laser',x:from.x,y:from.y,z:from.z,end,enemy,life:.18,maxLife:.18})
    if(enemy){
      if(segment(p,from,end)<8)damage(damageAmount*rules.damage,from)
      for(const ally of livingWings())if(segment(ally,from,end)<9)allyDamage(ally,damageAmount)
    }else{
      let first=null,nearestDistance=Infinity
      for(const a of targets())if(isHostile(a)&&!a.submerged&&!a.masked){
        const center=hitCenter(a),d=dist(from,center)
        const ahead=(center.x-from.x)*(end.x-from.x)+(center.y-from.y)*(end.y-from.y)+(center.z-from.z)*(end.z-from.z)
        if(ahead>0&&d<nearestDistance&&segment(center,from,end)<(a.hitRadius??11)){first=a;nearestDistance=d}
      }
      if(first)hit(first,damageAmount,false)
    }
    emit('laser',{enemy})
  }
  function periodic(id,interval,action){if(suppressed.has(id)||!ranks[id])return;timers[id]=(timers[id]??1)-S.dt;if(timers[id]<=0&&action()!==false)timers[id]=interval}
  function support(dt,p){
    for(let i=0;i<stats.wingCount;i++){
      const slot=wingSlots[i]??=( {actor:null,revive:0} ),side=i%2? -1:1,row=Math.floor(i/2),across=side*(28+row*18),behind=18+row*22
      let {x,y}=wingPosition(p,i)
      let ally=slot.actor
      let targetZ=p.z-3-row*2,heading=p.yaw
      const intercept=S.wingMode===1?effects.find(e=>e.enemy&&e.kind==='missile'&&e.life>0&&dist(e,p)<160):null
      const prey=S.wingMode===2?nearest(p,700):null
      if(prey){
        heading=bearingTo(p,prey)
        const advance=Math.min(300,Math.max(0,horizontal(p,prey)-100))
        const waypoint=atDistance(p,heading,advance)
        x=waypoint.x+Math.cos(heading)*across;y=waypoint.y+Math.sin(heading)*across
        targetZ=Math.max(scene.groundAt(x,y)+25,(p.z+prey.z)/2)
      }else if(S.wingMode===1){
        const a=S.elapsed*1.7+i*Math.PI*2/stats.wingCount
        x=p.x+Math.cos(a)*38;y=p.y+Math.sin(a)*38
      }
      if(!ally||ally.dead){slot.revive-=dt;if(slot.revive<=0){ally=slot.actor={x,y,z:targetZ,yaw:p.yaw,roll:0,pitch:0,type:'ally',model:'ally',slot:i,hostile:false,scale:.62,hp:stats.wingHp,maxHp:stats.wingHp,shield:stats.shieldMax*WING_SHARE,recovery:0,ammo:stats.ammoMax*WING_SHARE,shot:i*.08};actors.push(ally);emit('support',{text:`守望僚机 ${i+1} 已就位`})}}
      else{
        const agility=1+(stats.agility/1.65-1)*WING_SHARE,follow=Math.min(1,dt*3*(1+(stats.speed-1)*WING_SHARE))
        ally.x+=(x-ally.x)*follow;ally.y+=(y-ally.y)*follow;ally.z+=(targetZ-ally.z)*Math.min(1,dt*2)
        ally.yaw+=angle(heading-ally.yaw)*Math.min(1,dt*6*agility);ally.roll=p.roll;ally.pitch=p.pitch
        ally.shot-=dt;ally.recovery+=dt
        ally.hp=Math.min(ally.maxHp,ally.hp+stats.regen*WING_SHARE*dt)
        if(ally.recovery>=6&&stats.shieldMax>0)ally.shield=Math.min(stats.shieldMax*WING_SHARE,ally.shield+stats.shieldRegen*WING_SHARE*dt)
        ally.ammo=Math.min(stats.ammoMax*WING_SHARE,ally.ammo+stats.ammoRegen*WING_SHARE*dt)
        if(intercept&&ally.shot<=0&&ally.ammo>=1){
          intercept.life=0;blast(intercept,9);ally.ammo--;ally.shot=1.8;sound('wing-shot',ally)
        }
        const t=nearest(ally,S.wingMode===1?200:460+(stats.autoRange-460)*WING_SHARE)
        if(t&&ally.shot<=0&&ally.ammo>=1){
          const crit=random()<stats.critChance*WING_SHARE?1+(stats.critMultiplier-1)*WING_SHARE:1
          projectile(ally,t,{damage:stats.damage*WING_SHARE*crit,canCrit:false})
          ally.ammo--;ally.shot=1/(stats.fireRate*WING_SHARE);sound('wing-shot',ally,.47)
        }
        for(const a of actors)if(isHostile(a)&&air(a)&&dist(a,ally)<13&&a.collision<=0){allyDamage(ally,a.contact);a.collision=1;hit(a,.4,false);break}
      }
    }
    periodic('missile',stats.missileInterval,()=>{const t=nearest(p);if(!t)return false
      const volleyTargets=ev.has('hive')?[t,...targets().filter(a=>a!==t&&isHostile(a)&&!a.masked&&!a.takeoff&&!a.submerged&&dist(p,a)<stats.autoRange).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,4)]:[t]
      volleyTargets.forEach((u,i)=>projectile(p,u,{kind:'missile',offset:i?((i%2?1:-1)*.08*i):0,speed:190,damage:stats.missileDamage,life:7}))
      sound('missile-launch',p)})
    periodic('secondary',stats.secondaryInterval,()=>{
      const t=nearest(p);if(!t)return false
      for(const side of [-1,1]){
        const gun=atDistance(p,p.yaw+side*Math.PI/2,8)
        projectile({...p,...gun},t,{damage:stats.damage*stats.secondaryDamage*.5,speed:490})
      }
      sound('wing-shot',p,.62)
    })
    periodic('laser',stats.laserInterval,()=>{
      const range=stats.cannonRange+85,t=nearest(p,range,stats.cannonCone)
      if(!t)return false
      if(ev.has("orbital")){beamTime=1.6;timers.burn=0;return}
      fireLaser({x:p.x,y:p.y,z:p.z},beamEndpoint(p,hitCenter(t),range),false,stats.laserDamage,p)
    })
    periodic('drone',stats.droneInterval,()=>{const t=nearest(p);if(!t)return false;projectile({...p,x:p.x+3},t,{kind:'drone',speed:130,damage:stats.droneDamage,life:9});sound('drone-launch',p)})
    periodic('flare',stats.flareInterval,()=>{if(ev.has('emp'))pulse(p,520,4);for(const e of effects)if(e.enemy&&isRound(e))e.life=0;for(const a of actors)if(a.hostile&&a.type==='drone'&&!a.dead){blast(a,8);a.dead=true}blast(p,90,'flare');emit('ability',{cue:'flare',text:'干扰弹 / 敌方弹幕已清空'})})
    periodic('cloak',stats.cloakInterval,()=>{S.cloak=stats.cloakDuration;emit('ability',{cue:'cloak',text:'光学隐形 / 敌人失去锁定'})})
    periodic('ground',stats.groundInterval,()=>{const pos=landPos(p,70);if(!pos)return false;actors.push({...pos,type:'support',model:'support',ground:true,hostile:false,yaw:p.yaw,life:stats.groundDuration,shot:0,hp:1,maxHp:1});emit('support',{text:'地面支援已部署'})})
  }
  function pulse(p,size,seconds){
    for(const a of targets())if(isHostile(a)&&dist(a,p)<size)a.stun=seconds
    blast(p,size,'pulse');sound('jam',p)
  }
  function systems(dt,p){
    S.phaseShield=Math.max(0,S.phaseShield-dt)
    const cycle=(id,period,fn)=>{timers[id]=(timers[id]??0)-dt;if(timers[id]<=0){timers[id]=period;fn()}}
    if(plane.id===6)cycle('radio',10,()=>pulse(p,340,2.5))
    if(ev.has('phase'))cycle('phase',12,()=>{S.phaseShield=2.5;blast(p,55,'phase')})
    if(ev.has('mend'))cycle('patch',1.5,()=>{blast(p,19,'repair');for(const key in S.parts)S.parts[key]=Math.max(.01,S.parts[key]-1.5)})
    if(ev.has('ghost')&&cloaked())cycle('trail',.14,()=>blast(p,9,'ghost'))
    if(ev.has('ciws'))cycle('intercept',.19,()=>{
      const shots=effects.filter(e=>e.enemy&&isRound(e)&&e.life>0&&dist(p,e)<130).sort((a,b)=>dist(p,a)-dist(p,b))
      for(const [i,e] of shots.slice(0,2).entries()){
        e.life=0;blast(e,5);effects.push({...atDistance(p,p.yaw+Math.PI/2,i?9:-9),z:p.z,kind:'laser',end:{x:e.x,y:e.y,z:e.z},life:.07,maxLife:.07})
      }
    })
    if(ev.has('nest')){
      escorts=Array.from({length:4},(_,i)=>({...atDistance(p,S.elapsed*1.65+i*Math.PI/2,26),z:p.z+Math.sin(S.elapsed*3+i)*5,model:'drone',decor:true,yaw:p.yaw,unitScale:.62}))
      cycle('swarm',.43,()=>{const d=escorts[volley++%4],u=nearest(d,480);if(u)projectile(d,u,{damage:2.4,speed:490})})
    }
    if(beamTime>0){
      beamTime-=dt;cycle('burn',.09,()=>{
        const target=nearest(p,stats.cannonRange+160,stats.cannonCone*1.6)
        if(!target)return
        const end=beamEndpoint(p,hitCenter(target),stats.cannonRange+160)
        effects.push({kind:'laser',orbital:true,x:p.x,y:p.y,z:p.z,end,life:.12,maxLife:.12})
        for(const a of targets())if(isHostile(a)&&!a.masked&&!a.submerged&&segment(hitCenter(a),p,end)<(a.hitRadius||11)+4)hit(a,stats.laserDamage*.5,false)
      })
    }
  }
  function serviceSquad(a,dt,aircraft){
    if(a.heal){
      let healing=false
      for(const jet of aircraft){
        if(!isHostile(jet)||jet.hp>=jet.maxHp||dist(a,jet)>a.healRadius)continue
        jet.hp=Math.min(jet.maxHp,jet.hp+a.heal*dt);healing=true
      }
      if(healing){
        a.healFlash=(a.healFlash??0)-dt
        if(a.healFlash<=0){
          a.healFlash=1.15
          effects.push({kind:'repair',x:a.x,y:a.y,z:a.z+5,size:a.healRadius,life:.85,maxLife:.85})
        }
      }
    }
    if(!a.launch)return
    a.launchClock=(a.launchClock??a.launch)-dt
    if(a.launchClock>0)return
    a.launchClock=2
    if(airCount()>=rules.cap||aircraft.filter(jet=>jet.sourceId===a.id&&isHostile(jet)).length>=a.capacity)return
    const fighter=launch(a,'fighter')
    if(fighter){a.launchClock=a.launch/rules.pace;aircraft.push(fighter)}
  }
  function sweep(a,growth,muzzle,target){
    const wide=a.ground||a.marine
    const count=Math.min(9,growth.volley+(wide?2:0)),spacing=wide?.14:.115
    const center=wide?Math.sin(a.age*3+a.id)*.17:0
    if(enemyRounds<MAX_ENEMY_ROUNDS)sound('enemy-shot',muzzle,wide?.65:.43)
    for(let i=0;i<count;i++)projectile(muzzle,target,{enemy:true,speed:(wide?220:200)*growth.projectile,damage:a.damage,life:3.6,offset:center+(i-(count-1)/2)*spacing})
    const interval=a.marine?.85:a.ground?1.05:a.type==='fast'?2.65:2.2
    a.shot=interval/growth.cadence
  }
  function launchMissiles(a,growth,muzzle,target){
    const mode=a.missiles
    if(op&&!op.alive('silo')&&a.ground)a.sam=1
    if((mode==='barrage'||mode==='combined')&&a.rocket<=0){

      const count=Math.min(9,3+growth.volley),range=420+35*(growth.detection-1)
      if(enemyRounds<MAX_ENEMY_ROUNDS)sound('missile-launch',muzzle,.85)
      for(let i=0;i<count;i++)projectile(muzzle,target,{enemy:true,kind:'missile',homing:false,speed:150*growth.projectile,damage:6,range,life:6,offset:(i-(count-1)/2)*.15})

      a.rocket=a.type==='bomber'?9:7/growth.cadence
    }
    if(!mode||mode==='barrage'||a.sam>0)return
    const count=mode==='salvo'||mode==='combined'?growth.missiles:1,wide=a.ground||a.marine
    if(enemyRounds<MAX_ENEMY_ROUNDS)sound('missile-launch',muzzle,.68)
    for(let i=0;i<count;i++)projectile(muzzle,target,{enemy:true,kind:'missile',homing:mode!=='straight',speed:(wide?130:145)*growth.projectile,damage:wide?7:10,life:6,offset:(i-(count-1)/2)*.28})
    a.sam=(a.marine?5.4:a.ground?5:8)/growth.cadence
  }
  function enemyLaser(a,muzzle,target,p,growth,dt){
    if(!a.laser)return
    if(a.beam){
      a.beam.life-=dt
      if(a.beam.life<=0){
        fireLaser(a.beam,a.beam.end,true,13,p)
        a.beam=null
      }
      return
    }
    if(!target||a.laserClock>0)return
    const from={x:muzzle.x,y:muzzle.y,z:muzzle.z},lead=.21
    const aim={x:target.x+Math.sin(target.yaw||0)*(target.speed||0)*lead,
      y:target.y-Math.cos(target.yaw||0)*(target.speed||0)*lead,z:target.z}
    const end=beamEndpoint(from,aim,640*growth.detection)
    const warning={kind:'laser-warn',...from,end,enemy:true,life:.74,maxLife:.74}
    a.beam={...warning};effects.push(warning)
    a.laserClock=8.4/growth.cadence
    emit('laser-warning')
  }
  function moveEnemy(a,target,p,growth,dt,aircraft){
    let desired=target?bearingTo(a,target):a.yaw+.35
    if(a.zone&&!target){
      a.zone.phase+=dt*.65
      const waypoint=atDistance(a.zone,a.zone.phase,a.zone.radius*.62)
      desired=bearingTo(a,waypoint)
      if(horizontal(a,a.zone)>a.zone.radius*.9)desired=bearingTo(a,a.zone)
    }
    if(target&&air(a)&&a.type!=='drone'){
      const side=a.id%2?1:-1,lane=24+(a.id%4)*13
      let tx=target.x+Math.cos(target.yaw||0)*side*lane,ty=target.y+Math.sin(target.yaw||0)*side*lane
      for(const other of aircraft)if(other!==a&&isHostile(other)){
        const sx=a.x-other.x,sy=a.y-other.y,dd=Math.hypot(sx,sy)
        if(dd>0&&dd<58){tx+=sx/dd*(58-dd)*2;ty+=sy/dd*(58-dd)*2}
      }
      desired=bearingTo(a,{x:tx,y:ty});if(horizontal(a,target)<58)desired+=side*.9
      if(a.zone&&horizontal(a,a.zone)>a.zone.radius*.95)desired=bearingTo(a,a.zone)
    }
    const speed=a.speed*growth.move
    if(a.marine){
      const base=hq()
      if(base){
        const course=bearingTo(a,base)-Math.PI/2+Math.atan((horizontal(a,base)-340)/85)
        a.yaw+=clamp(angle(course-a.yaw),-dt*.55,dt*.55)
      }else a.yaw+=Math.sin(a.age*.14+a.id)*dt*.13
      const {x,y}=atDistance(a,a.yaw,speed*dt)
      if(clearWater(x,y,a.water,a.yaw)){a.x=x;a.y=y}else a.yaw+=dt*1.1
      a.z=2+Math.sin(a.age*1.1+a.id)*.3;a.roll=Math.sin(a.age*.7)*.018;a.pitch=Math.sin(a.age*.9)*.012
    }else if(a.ground){
      a.z=scene.groundAt(a.x,a.y)+2;a.roll=0;a.pitch=0
    }else{
      const turnLimit=a.type==='bomber'?.54:a.type==='awacs'?.65:a.type==='drone'?2.1:a.zone?1.8:1
      const turn=clamp(angle(desired-a.yaw),-turnLimit,turnLimit)
      a.yaw+=turn*dt;a.roll+=(turn*.65-a.roll)*Math.min(1,dt*4)
      Object.assign(a,atDistance(a,a.yaw,speed*dt))
      const altitude=a.type==="heli"?scene.groundAt(a.x,a.y)+26:Math.max(scene.groundAt(a.x,a.y)+14,(target?.z??a.zone?.z??p.z)+Math.sin(a.age*.5+a.id)*8)
      a.pitch=clamp((altitude-a.z)*.012,-.35,.35);a.z+=(altitude-a.z)*Math.min(1,dt*(a.type==='drone'?1.7:.75))
    }
  }
  function contact(a,p){
    if(a.collision>0)return
    if(air(a)){
      const radius=a.hitRadius??(a.type==='drone'?13:a.type==='tank'?17:15)
      if(dist(a,p)>=radius)return
      if(a.type==='drone'){damage(a.contact*rules.damage,a);kill(a,false);return}
    }else{
      if(p.z<a.z-5||p.z>a.z+a.height)return
      if(a.marine){
        const dx=p.x-a.x,dy=p.y-a.y,sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
        const [length,width]=a.water
        if(((dx*sn-dy*cs)/length)**2+((dx*cs+dy*sn)/width)**2>=1)return
      }else if(horizontal(p,a)>=a.hitRadius)return
    }
    const got=damage(a.contact*rules.damage,a);a.collision=1
    if(got&&air(a))hit(a,2,false)
  }
  function stepHostiles(dt,p){
    const groups=actors.filter(isHostile),aircraft=groups.filter(air)
    S.detected=false;S.locked=false;S.tracking=0
    const relay=groups.find(a=>a.relay),command=groups.find(a=>a.command)
    const visibility=weather==='fog'?.62:weather==='storm'?.85:1
    const target=cloaked()?(livingWings()[0]||null):p
    for(const a of groups){
      if(a.dead||a.stun>0||S.over||offers.length)continue
      if(a.takeoff){taxi(a,dt,(x,y)=>scene.groundAt(x,y));continue}
      a.age+=dt
      for(const clock of ['shot','sam','rocket','laserClock'])a[clock]=(a[clock]??0)-dt
      a.collision=Math.max(0,a.collision-dt)
      const growth=enemyGrowth(a.grade,S.elapsed,rules)
      if(command&&command!==a&&!command.dead&&horizontal(command,a)<command.command){growth.move*=1.15;growth.cadence*=1.3}
      growth.cadence*=rules.pace
      const linked=relay&&!relay.dead&&relay!==a&&horizontal(a,relay)<relay.relay
      const inZone=linked||!a.zone||horizontal(p,a.zone)<=a.zone.radius
      const acquired=inZone&&(!a.occluded||linked)?target:null
      moveEnemy(a,acquired,p,growth,dt,aircraft)
      a.submerged=a.type==='sub'&&a.age%14>=6
      if(a.submerged)continue
      a.occluded=!clearSight(scene,p,hitCenter(a))||region.id===5&&op?.covers(p,a)
      a.masked=dist(a,p)>Math.max(700,stats.radarRange)*visibility*altitudeFactor(p)||a.occluded
      serviceSquad(a,dt,aircraft)
      const range=(a.marine?620:a.ground?575:335)*growth.detection*(linked?1.3:1)*visibility*(op&&!op.alive('sensor')?.65:1)*(region.id===6?.7:1)
      const aim=acquired&&dist(a,acquired)<range&&a.type!=='drone'&&clearSight(scene,hitCenter(a),acquired)?acquired:null
      if(acquired===p&&air(a)&&dist(a,p)<range&&!a.occluded&&a.type!=='cargo')S.tracking++
      if(aim===p&&(a.damage||a.missiles||a.laser||a.relay||a.pulse)){
        S.detected=true
        if((a.damage||a.missiles||a.laser)&&(a.marine||a.ground||Math.abs(angle(bearingTo(a,p)-a.yaw))<.4))S.locked=true
      }
      const muzzle={...a,z:a.z+(a.muzzle??0)}
      if(!op||op.alive('power'))enemyLaser(a,muzzle,aim,p,growth,dt)
      if(aim&&!S.over&&(a.ground||a.marine||Math.abs(angle(bearingTo(a,aim)-a.yaw))<.4)){
        if(a.damage>0&&a.shot<=0)sweep(a,growth,muzzle,aim)
        launchMissiles(a,growth,muzzle,aim)
      }
      contact(a,p)
    }
  }
  function step(dt){
    if(!S.active||S.over||offers.length)return
    dt=clamp(dt,0,.05);S.dt=dt;S.elapsed+=dt;S.recovery+=dt
    const p=scene.telemetry
    updateInterference(p)
    tickOperations(dt,p)
    for(const a of targets())if(a.stun>0)a.stun=Math.max(0,a.stun-dt)
    if(fighting())op.update(dt,p)
    if(S.over||offers.length){sync();return}
    systems(dt,p)
    lightning=Math.max(0,lightning-dt);
    S.heat=Math.max(0,S.heat-dt*(region.id===1?1.65:1)*(S.hot?34:S.firing?4:24))
    if(S.hot&&S.heat<=35)S.hot=false
    for(const part in S.parts){
      S.parts[part]-=dt*(1+Math.min(1,stats.regen*.5))
      if(S.parts[part]<=0)delete S.parts[part]
    }
    for(const key of ['grace','cloak'])S[key]=Math.max(0,S[key]-dt)
    S.shotClock=Math.max(-dt,S.shotClock-dt);S.ammo=Math.min(stats.ammoMax,S.ammo+stats.ammoRegen*dt);S.hp=Math.min(plane.hp,S.hp+stats.regen*dt)
    if(S.recovery>=6&&stats.shieldMax>0)S.shield=Math.min(stats.shieldMax,S.shield+stats.shieldRegen*dt)
    const cannonTarget=updateFiring()
    if(S.firing&&S.shotClock<=0&&S.ammo>=(ev.has("vulcan")?.5:1)){projectile(p,cannonTarget,{speed:430+p.speed*.15});S.ammo-=ev.has("vulcan")?.5:1;S.heat=Math.min(100,S.heat+(ev.has("vulcan")?1.2:2.4));S.hot=S.heat>=100;S.shotClock+=(S.parts.nose?1.25:1)/stats.fireRate;emit('shot')}
    enemyRounds=effects.filter(e=>e.enemy&&e.life>0&&isRound(e)).length
    support(dt,p)
    for(const a of actors)if(!a.hostile&&a.ground&&!a.dead){
      a.life-=dt;a.shot-=dt
      if(a.life<=0){a.dead=true;continue}
      if(suppressed.has('ground'))continue
      const t=nearest(a,stats.autoRange+200)
      if(t&&a.shot<=0){projectile({...a,z:a.z+8},t,{kind:'missile',speed:240,damage:stats.groundDamage,life:5});a.shot=1.2;sound('missile-launch',a,.62)}
    }
    stepHostiles(dt,p)
    if(!S.over&&!offers.length)for(const e of [...effects]){
      if(e.life<=0)continue // A flare removes ordnance without detonating it.
      e.life-=dt
      if(e.life<=0){
        if(e.kind==='missile'||e.kind==='drone'){blast(e,e.kind==='missile'?17:20);emit('detonate',{kind:e.kind,reason:'timeout',x:e.x,y:e.y,z:e.z})}
        continue
      }
      if(!isRound(e))continue
      e.px=e.x;e.py=e.y;e.pz=e.z
      if(e.guidanceDelay>0)e.guidanceDelay-=dt
      if(e.kind!=='bullet'&&e.homing!==false&&!(e.guidanceDelay>0)){
        let target=e.target
        if(e.playerTarget)target=cloaked()?null:p
        else if(e.enemy&&(target?.dead||(target?.type==='ally'&&suppressed.has('wingman'))))target=cloaked()?livingWings()[0]:p
        else if(target?.dead)target=e.target=nearest(e)
        const t=target&&hitCenter(target);if(t){const d=dist(e,t)||1,blend=Math.min(1,dt*(e.kind==='drone'?3.5:e.enemy?1.9:2.8));e.vx+=((t.x-e.x)/d*e.speed-e.vx)*blend;e.vy+=((t.y-e.y)/d*e.speed-e.vy)*blend;e.vz+=((t.z-e.z)/d*e.speed-e.vz)*blend}
        e.yaw=Math.atan2(e.vx,-e.vy);e.pitch=Math.atan2(e.vz,Math.hypot(e.vx,e.vy))
      }
      const travel=e.range===undefined?dt:Math.min(dt,e.range/e.speed)
      e.x+=e.vx*travel;e.y+=e.vy*travel;e.z+=e.vz*travel
      if(e.range!==undefined)e.range-=travel*e.speed
      if(e.z<scene.groundAt(e.x,e.y)){e.life=0;blast(e,e.kind==='missile'?13:4);if(e.kind!=='bullet')sound('explosion',e,.7);continue}
      const prev={x:e.px,y:e.py,z:e.pz},r=e.kind==='bullet'?8:11
      if(e.enemy){if(segment(p,prev,e)<r){damage(e.damage*rules.damage,{x:p.x-e.vx,y:p.y-e.vy});e.life=0;blast(e,e.kind==='missile'?13:3)}else{const ally=actors.find(a=>!a.dead&&(a.type==='ally')&&segment(a,prev,e)<(a.marine?42:a.protected?17:10));if(ally){allyDamage(ally,e.damage);e.life=0;blast(e,e.kind==='missile'?13:3)}}}
      else for(const a of (e.target?.targetId?[e.target,...targets().filter(u=>!u.targetId)]:targets()))if(isHostile(a)&&!a.submerged&&segment(hitCenter(a),prev,e)<(a.hitRadius??r+2)){hit(a,e.damage,e.canCrit!==false);e.life=0;if(e.kind!=='bullet')blast(e,16);break}
      if(e.life>0&&e.range<=1e-6){e.life=0;blast(e,17);emit('detonate',{kind:e.kind,reason:'range',x:e.x,y:e.y,z:e.z})}
      if(S.over||offers.length)break
    }
    actors=actors.filter(a=>!a.dead);effects=effects.filter(e=>e.life>0)
    instruments(dt,p);sync()
  }
  S={active:false,over:false,hp:PLAYER_MAX_HP,shield:0,score:0,kills:0,wave:1,level:1,xp:0,elapsed:0,ammo:60,cloak:0}
  return{start,stop,step,damage,chooseUpgrade,refreshUpgrades,awardXP,revive,
    setWeather(id,flash=false){weather=id;if(flash)lightning=.75},
    get installations(){return fighting()?[op.base,...op.targets]:[]},
    focus(id){if(fighting()&&(id==='auto'||this.installations.some(a=>a.targetId===id&&!a.dead))){S.target=id;sync();return true}return false},
    cycleWing(){if(S.active&&!S.over&&!offers.length)S.wingMode=(S.wingMode+1)%wingModes.length},
    get runId(){return runId},
    setFiring(v){manualFire=!!v;updateFiring()},
    get state(){const wings=livingWings(),waiting=wingSlots.filter(s=>!s.actor||s.actor.dead).map(s=>Math.max(0,s.revive));return{...S,evolved:[...ev],parts:{...S.parts},baseHp:hq()?.hp??0,baseMax:rules.hp,radarRange:Math.round(stats.radarRange*altitudeFactor(scene.telemetry)*(weather==='fog'?.65:1)*(region.id===6?.7:1)*(S.ew?.55:1)),shield:shieldAvailable(),cloak:cloaked()?S.cloak:0,jammed:!!jammer,suppressed:[...suppressed],best,enemies:actors.filter(a=>a.hostile&&!a.dead).length,selecting:offers.length>0,choices:offers.map(id=>({...upgradeById[id],rank:(ranks[id]||0)+1})),pending,refreshesRemaining:offers.length?refreshes:0,ranks:{...ranks},stats:{...stats},xpNext:xpRequired(S.level),timers:{...timers},ally:wings[0]?{hp:wings[0].hp,maxHp:wings[0].maxHp}:null,allies:wingSlots.map((s,i)=>({slot:i,hp:s.actor&&!s.actor.dead?s.actor.hp:0,maxHp:stats.wingHp,revive:Math.max(0,s.revive)})),allyRevive:waiting.length?Math.min(...waiting):0,unlocked:Object.keys(SPAWN_UNLOCKS).filter(id=>SPAWN_UNLOCKS[id]<=S.wave)}},
    get targets(){return actors},get effects(){return effects},
  }
}
