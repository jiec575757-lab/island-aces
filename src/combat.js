import {afloat,navigate,hull} from './ocean.js'
import {drawPerk,perkPrice} from './upgrades.js'
import {sweepHull} from './hulls.js'
import {defense,plan} from './front.js'
import {skills,amplified,unlockLevel} from './specials.js'
import {bonuses} from './career.js'
import {planes,regions,pairs,activeEvolutions,campaignStats} from './campaign.js'
import {operation} from './operation.js?v=4.0.0'
import { clearSight, wingModes, incoming, impactPart } from './sortie.js'
import {reconnect} from './snapshot.js'
import { mobilize, logistics, purchase, doctrine, industry, wreck } from './war.js'
import { mobilization, offensive, difficulties, headquarters, satelliteTypes, formations, fleet, runway, taxi, traits } from './siege.js?v=4.0.0'
import { UPGRADES, upgradeById, deriveStats, xpRequired, PLAYER_MAX_HP, WING_SHARE } from './upgrades.js?v=4.0.0'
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
  gunboat:{name:'海狼巡洋舰',hp:28,speed:42,damage:4,contact:28,xp:42,elite:true,model:'gunboat',marine:true,hitRadius:28,height:26,muzzle:14,water:hull({type:'gunboat'})},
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
  sub:{name:'潜艇',hp:36,speed:16,damage:0,contact:18,xp:86,model:'sub',elite:true,marine:true,water:hull({type:'sub'}),hitRadius:23,height:17,muzzle:12,missiles:'homing'},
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
export function createCombat(scene,onEvent=()=>{},random=Math.random,{autoFire=true,frontline=false}={}){
  let S={},actors=[],effects=[],ranks={},stats=deriveStats(),timers={},sequence=0,offers=[],pending=0,refreshes=0,wingSlots=[],pendingFlights=[],rules=difficulties.easy,manualFire=false,enemyRounds=0
  let front=null,op=null,plane=planes[0],region=regions[0],ev=new Set(),escorts=[],beamTime=0,volley=0
  let training=bonuses(),lastPosition=null
  function promoteEnemy(a){
    if(!front||!isHostile(a))return a
    a.grade=S.level
    if(a.type==='boss'){
      a.hp=op.base.hp;a.maxHp=op.base.maxHp
      return a
    }
    if(!a.maxHp)return a
    a.stockHp??=a.maxHp
    const structure=a.ground||a.type==='facility'
    const growth=(structure ? .018 : .065)*rules.growth*(S.level-1)
    const max=a.stockHp*(1+Math.min(structure ? .24 : 1.2,growth))
    a.hp*=max/a.maxHp;a.maxHp=max
    return a
  }
  function advance(){
    if(!front)return
    const gain=ranks.glass?3:5;plane.hp+=gain;S.maxHp=plane.hp;S.hp+=gain
    S.enemyPower=offensive.damage*(1+Math.min(.65,.04*rules.growth*(S.level-1)))
    for(const a of targets())promoteEnemy(a)
    rebuildStats()
    S.ammo=Math.min(stats.ammoMax,S.ammo+3)
  }
  const fighting=()=>op&&actors.includes(op.base)&&!op.base.dead
  const selectedObjective=()=>op?.selected()||S.war?.sites.find(a=>a.targetId===S.target&&!a.dead)
  const targets=()=>fighting()?actors.concat(op.targets):actors
  const fieldDamage=(amount,from)=>damage(amount*rules.damage*S.enemyPower,from)
  let jammer=null,runId=0
  const suppressed=new Set()
  const ownedWings=()=>wingSlots.map(s=>s.actor).filter(a=>a&&!a.dead)
  const livingWings=()=>suppressed.has('wingman')?[]:ownedWings()
  const shieldAvailable=()=>stats.shieldMax>0?S.shield:0
  const cloaked=()=>using(4)||(!suppressed.has('cloak')&&S.cloak>0)
  let best=0;try{best=Number(localStorage.getItem('island-aces-best')||0)}catch{}
  const emit=(type,data={})=>onEvent(type,data)
  const sound=(cue,source,level=1)=>emit('sound',{cue,source,level})
  let warningClock=0,weather='clear',lightning=0
  // Preserve the runway animation and ground/sea elevations. Only airborne units
  // share the pilot's cruise altitude in the level overhead view.
  const alignFlights=p=>{
    if(!p.levelFlight)return
    const align=a=>{
      if(a.dead||a.takeoff||a.ground||a.marine||a.decor)return
      a.z=p.z
      a.pitch=0
    }
    actors.forEach(align)
    front?.extra.forEach(align)
    op?.bosses.forEach(align)
  }
  const sync=()=>{
    if(S.active)alignFlights(scene.telemetry)
    if(S.active&&!S.over)updateInterference(scene.telemetry)
    updateFiring()
    const at=scene.telemetry
    const units=actors.filter(a=>!a.submerged&&(!front||!a.hostile||((a.type!=='hq'||S.found)&&horizontal(a,at)<1150)))
    if(front){
      if(S.war)for(const q of S.war.wrecks){
        const age=S.elapsed-q.at
        if(horizontal(at,q)>920||q.marine&&age>30)continue
        if(age<3.2)units.push({...q,model:q.original,decor:true,pitch:q.marine?age*.17:0,roll:age*.14,z:q.z-age*age*(q.marine?4:3)})
        units.push({...q,model:'wreck',decor:true,ruin:true,marine:false,oil:q.marine,z:q.marine?-2:q.z,unitScale:q.marine?.46:1.2})
      }
      if(horizontal(at,front.home)<1500)units.push(front.home)
      for(const site of S.posts)if(horizontal(at,site)<1250)units.push(site)
      for(const unit of front.extra)if(!unit.dead&&horizontal(at,unit)<1400)units.push(unit)
    }
    if(fighting()&&(!front||S.found&&horizontal(at,op.base)<1600))units.push(...op.paint(),...escorts)
    if(using(7))units.push(...formation(scene.telemetry))
    scene.setCombat(units,effects)
    const broken=S.parts||{}
    scene.setCombatFlight?.(S.active?{
      firing:S.firing,pilot:S.pilot,commander:S.war?.commander,elapsed:S.elapsed,fieldSize:S.fieldSize,docked:S.docked,hazard:S.hazard,repairSite:S.station,repairRadius:S.repairRadius,plane:plane.id,region:region.id,nozzle:plane.nozzle,rotor:ev.has('vulcan')&&S.firing?Math.floor(S.elapsed*18)%12:0,evolved:[...ev],
      activeId:S.skillTime>0?plane.id:null,skillProgress:1-S.skillTime/(S.skillDuration||1),
      speed:stats.speed*(using(1)?1.45+.05*S.amp:1)*(broken.engine?.82:1)*(cloaked()&&ev.has('ghost')?1.6:1),
      agility:stats.agility*(1-.12*Number(!!broken.left)-.12*Number(!!broken.right)),
      shield:S.phaseShield>0||shieldAvailable()>0,armor:S.hp<=plane.hp*.5&&stats.armor>0,cloaked:cloaked(),
      parts:broken,loadout:front?{...ranks,missile:1}:ranks,suppressed,approach:!front&&S.elapsed<4?S.elapsed:null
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
  function blast(p,size=6,kind='blast'){
    const medium=p.medium||(p.marine?'marine':p.ground?'soil':'air')
    const life=kind==='flare'?1.15:kind!=='blast'?.48:size<=6?(medium==='water'?.48:.29):size>=20?1.65:1.15
    const carry=medium==='air'&&size>6?Math.min(38,(p.speed||0)*.36):0
    effects.push({kind,x:p.x,y:p.y,z:p.z+(p.height||0)*.4,size,life,maxLife:life,medium,yaw:p.yaw||0,carry})
  }
  const save=()=>{if(S.score>best){best=S.score;try{localStorage.setItem('island-aces-best',String(best))}catch{}}}
  function rebuildStats(){
    ev=new Set(activeEvolutions(ranks,suppressed).map(e=>e.key))
    stats=campaignStats(deriveStats(Object.fromEntries(Object.entries(ranks).filter(([id])=>!suppressed.has(id)))),plane,ev)
    const levels=frontline&&S.active?S.level-1:0
    if(frontline)stats.radarRange+=offensive.radar-620
    if(frontline){
      stats.fireRate*=ranks.war?2:1
      stats.speed*=ranks.fort?.8:1
      stats.damage*=ranks.legion?.7:1
      stats.missileInterval*=ranks.salvo?1.6:1
      S.commandBonus=ranks.marshal?1.45:1
    }
    stats.speed*=1+.015*levels
    stats.ammoMax+=training.ammo+levels*3;stats.ammoRegen+=training.supply;stats.damage*=training.power
    if(S.pilot?.level>=20){stats.agility*=1.08;stats.ammoMax+=8}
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
  function seaPos(base,bearing,def){
    // Search outward from the airfield. Check hull clearance before placing a ship.
    for(let d=fleet.inner;d<=fleet.outer;d+=30){
      for(let i=0;i<48;i++){
        const a=bearing+i*2.399,{x,y}=atDistance(base,a,d)
        if(actors.some(v=>v.marine&&!v.dead&&horizontal(v,{x,y})<v.hitRadius+def.hitRadius+35))continue
        for(const yaw of [a+Math.PI/2,a,a+Math.PI/4,a-Math.PI/4]){
          if(afloat(scene,x,y,yaw,def.water,!!front))return{x,y,z:2,yaw}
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
    if(!pos||S.war&&!source?.garrison&&!def.ground&&!purchase(S.war,type,def.marine))return null
    const zone=patrol&&air(def)&&type!=='drone'?{...pos,radius:145+(id%3)*18,phase:a}:null
    if(zone){
      Object.assign(pos,atDistance(zone,a,zone.radius*.58))
      pos.z=Math.max(pos.z,scene.groundAt(pos.x,pos.y)+18)
    }
    return promoteEnemy({
      ...pos,id,type,...def,speed:def.speed*(front&&air(def)?offensive.airSpeed:1),maxHp:def.hp,grade:S.level,hostile:true,
      yaw:pos.yaw??Math.atan2(p.x-pos.x,-(p.y-pos.y)),roll:0,pitch:0,
      shot:front&&air(def)?.75+id%3*.3:2.5+id%3*.6,sam:front&&air(def)?2:5+id%2,rocket:front&&air(def)?2.5:6+id%3,laserClock:6+id%3,
      launchClock:def.launch,healFlash:0,age:0,collision:0,dead:false,zone,sourceId:source?.id,
    })
  }
  const airCount=()=>actors.filter(a=>isHostile(a)&&air(a)&&!a.regional).length
  const hq=()=>actors.find(a=>a.type==='hq'&&isHostile(a))
  function announce(a){
    if(front&&!S.found&&(a.type==='hq'||industry[a.type]))return
    emit('spawn',{type:a.type,name:a.name,detail:traits[a.type]})
  }
  function launch(source,type,lane=1,delay=0){
    if(!source||source.dead||airCount()>=rules.cap)return null
    if(source.type==='hq'&&op&&!op.alive(lane===1?'strip1':'strip2'))return null
    const a=spawn(type,{source,bearing:source.yaw,distance:0})
    if(!a)return null
    if(front){
      a.raid=!['cargo','awacs','command','ew'].includes(type)&&(lane===1||source.type!=='hq'&&a.id%2===0)
      if(a.raid){
        a.role=type==='bomber'?'bomber':type==='fast'?'dive':['escort','flank','pursuit','raider'][a.id%4]
        a.group=100+S.wave
        if(S.war?.commander===2&&a.damage)a.missiles='salvo'
      }else a.role=['lure','dive','pursuit','standoff'][a.id%4]
      if(!a.raid)a.zone={x:source.x,y:source.y,z:90,radius:435,phase:a.id}
      a.masked=true
    }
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
    if(front&&industry[type]){
      a.name=industry[type][0]
      if(type==='base')Object.assign(a,{model:'base3',hitRadius:36})
    }
    scene.prepareField?.(a)
    a.z=scene.groundAt(a.x,a.y)+1
    promoteEnemy(a);actors.push(a);announce(a)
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
        if(front&&Math.min(pos.x,pos.y,S.fieldSize-pos.x,S.fieldSize-pos.y)<120){base.sites.pop();continue}
        establishBase(satelliteTypes[index],pos,yaw)
        S.satellites++
        return
      }
    }
  }
  function seedSquadrons(){
    const h=front.home
    const sectors=[[.22,.22],[.78,.22],[.22,.78],[.78,.78],[.5,.5]]
    for(let index=0;index<=sectors.length;index++){
      const raid=index===sectors.length
      const center=raid?atDistance(h,h.yaw,1240):{x:sectors[index][0]*S.fieldSize,y:sectors[index][1]*S.fieldSize}
      const yaw=bearingTo(center,h)
      const half=raid?3:1
      for(let n=-half;n<=half;n++){
        const jet=spawn(raid&&n===0?'bomber':'fighter',{source:{...center,z:90,height:0,garrison:true},bearing:yaw,distance:0})
        if(!jet)continue
        Object.assign(jet,atDistance(atDistance(center,yaw,n===0?55:Math.abs(n)===3?-330:0),yaw+Math.PI/2,n*86),
          {regional:true,group:index,yaw,raid,formationSlot:n,role:raid?(n===0?'bomber':Math.abs(n)===2?'flank':'escort'):'patrol',zone:raid?null:{...center,radius:575,phase:n*.25+index},shot:1.3})
        actors.push(jet)
      }
    }
    S.sectors=sectors.length;S.nextFleet=18;S.shipWaves=0
  }
  function coastalAttack(){
    if(S.elapsed<S.nextFleet||S.war.loss.base2)return
    S.nextFleet=S.elapsed+4
    if(actors.filter(a=>isHostile(a)&&a.marine&&a.raid).length>=(S.elapsed<300?3:2))return
    const type=S.war.commander===1||S.shipWaves%3===2?'warship':'gunboat',h=front.home,d=ENEMIES[type]
    for(let r=940;r>=460;r-=40)for(let i=0;i<56;i++){
      const a=h.yaw+i*2.399,q=atDistance(h,a,r),yaw=a+Math.PI
      if(Math.min(q.x,q.y,S.fieldSize-q.x,S.fieldSize-q.y)<65||!afloat(scene,q.x,q.y,yaw,d.water))continue
      if([...actors,...front.extra].some(v=>v.marine&&horizontal(q,v)<130))continue
      if(!purchase(S.war,type,true))return
      const ship=promoteEnemy({...d,...q,type,hostile:true,raid:true,id:sequence++,z:2,yaw,age:0,maxHp:d.hp,shot:4,sam:5,rocket:8,roll:0,pitch:0})
      actors.push(ship);S.shipWaves++;S.nextFleet=S.elapsed+[24,30,44,54,60][S.phaseIndex]*(S.enemyHeld.port?.8:1)/S.war.sea
      emit('spawn',{type,name:d.name,detail:'近海突袭 · 正向我方基地推进'})
      return
    }
  }
  function startWave(base){
    S.wave++;S.countdown=rules.interval+Math.min(0,S.countdown)
    if(front){
      S.countdown=rules.interval*[1.24,1.4,1.35,1.55,1.75][S.phaseIndex]
      const sky=front.extra.filter(v=>!v.dead&&['flak','samBlue','prism'].includes(v.type)).length
      const fleet=front.extra.filter(v=>!v.dead&&v.marine).length
      S.enemyPlan=sky>=3?'舰炮压制':fleet>=2?'轰炸突袭':['编队突袭','海空协同','两翼包抄','纵深拦截','核心固守'][S.phaseIndex]
      if(sky>=3&&S.phaseIndex===1)S.nextFleet=Math.min(S.nextFleet,S.elapsed+20)
    }
    if(!front&&S.wave%2===0)addSatellite(base)
    // Ships have their own berths so a full squadron cannot suppress naval waves.
    if((!front||S.elapsed>=(S.war.navalAt||0))&&S.wave>=fleet.first&&(S.wave-fleet.first)%fleet.period===0){
      const start=(S.wave-fleet.first)/fleet.period
      for(let i=0;i<fleet.types.length;i++){
        const type=fleet.types[(start+i)%fleet.types.length]
        if(S.wave<SPAWN_UNLOCKS[type])continue
        const ship=spawn(type,{source:base,bearing:base.yaw+S.wave})
        if(ship&&front)S.war.navalAt=S.elapsed+rules.interval*fleet.period/S.war.sea-.1
        if(ship&&region.id===4){
          actors.push(ship);announce(ship)
          const second=spawn(type,{source:base,bearing:base.yaw+S.wave+Math.PI})
          if(second){actors.push(second);announce(second)}
          break
        }
        if(ship){actors.push(ship);announce(ship);break}
      }
    }
    if(front&&S.wave>1&&airCount()>=rules.cap&&actors.filter(a=>a.raid&&isHostile(a)).length<Math.floor(rules.cap/2)){
      const reserve=actors.find(a=>a.zone&&!a.raid&&!a.regional&&isHostile(a)&&air(a)&&a.damage>0&&!a.takeoff)
      if(reserve){reserve.zone=null;reserve.raid=true}
    }
    const count=S.wave===1?rules.initial:rules.batch
    for(let i=0;i<count;i++){
      let choice=i===0?formations[(S.wave-1)%formations.length]:'fighter'
      if(front&&i===2&&S.elapsed>=45){
        const assault=S.counter?['bomber','fast','bomber','fighter']:['fast','fighter','fighter']
        const next=assault[S.wave%assault.length]
        if(S.wave>=SPAWN_UNLOCKS[next])choice=next
      }
      if(front&&i===2&&S.wave>=2){
        choice=S.enemyPlan==='轰炸突袭'?'bomber':['fighter','bomber','fast','hunter','stealth'][S.phaseIndex]
      }
      if(front)choice=doctrine(S.war,S.wave,i,choice)
      if(airCount()>=rules.cap)break
      // Additional pairs leave the hangar only after the previous pair clears it.
      if(!op.alive(i%2?'strip2':'strip1'))continue
      if(i<2){
        if(!launch(base,choice,i?-1:1,i*.55))launch(base,'fighter',i?-1:1,i*.55)
      }else pendingFlights.push({at:S.elapsed+3.4*Math.floor(i/2)+i%2*.55,type:choice,lane:i%2?-1:1})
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
    if(front){logistics(S,dt);coastalAttack()}
    S.countdown-=dt*(S.war?.air||1)*(1+(S.enemyHeld?.factory?.15:0)+(S.enemyHeld?.oil?.08:0))
    if(S.countdown<=1e-8)startWave(base)
    while(pendingFlights.length&&pendingFlights[0].at<=S.elapsed){
      const f=pendingFlights.shift()
      launch(base,f.type,f.lane)
    }
  }
  function start(difficulty='easy',airframe=0,map=0,kit=null,research={},pilot={},checkpoint=null){
    training=bonuses(research)
    const spec=planes[airframe]||planes[0]
    front=null;op=null;plane={...spec,hp:Math.round(spec.hp*training.hull)};region=regions[map]||regions[0]
    escorts=[];ev=new Set();beamTime=0;volley=0
    runId++;rules=difficulties[difficulty]||difficulties.easy
    if(frontline)rules={...rules,...mobilization[difficulty]||mobilization.easy}
    actors=[];effects=[];ranks={};stats=deriveStats();timers={};sequence=0;offers=[];pending=0;refreshes=0;wingSlots=[];pendingFlights=[];manualFire=false
    jammer=null;suppressed.clear();warningClock=0;lightning=0
    S={report:{air:0,ships:0,buildings:0,damage:{},spent:0,perks:0},rack:4,rackTime:0,manualShots:0,enemyPower:frontline?offensive.damage:1,skillTime:0,cooldown:0,skillUses:0,ambush:0,skillCD:skills[plane.id].cd*training.charge,coreProgress:0,difficultyId:difficulty,plane:plane.id,region:region.id,maxHp:plane.hp,target:"auto",destroyed:[],phase:1,bossActive:false,phaseShield:0,difficulty:rules.name,won:false,satellites:0,countdown:0,tracking:0,heat:0,hot:false,wingMode:0,parts:{},threat:null,active:true,over:false,revived:false,hp:plane.hp,shield:0,score:0,kills:0,wave:0,level:1,xp:0,elapsed:0,firing:false,shotClock:0,ammo:60,recovery:0,grace:rules.grace,cloak:0}
    S.pilot=pilot
    if(pilot.alt&&pilot.level>=10)S.skillCD=24*training.charge
    cancelAim();ranks={...plane.ranks}
    if(pilot.rank>=3&&!ranks.radar)ranks.radar=1
    if(kit)for(const id of [kit.a,kit.b])if(upgradeById[id])ranks[id]??=1
    rebuildStats();S.ammo=stats.ammoMax;S.shield=stats.shieldMax
    scene.clearFields?.();scene.setRegion?.(region.id,plane,frontline);scene.pointerLeave?.();scene.release?.()
    const mapPlan=frontline?structuredClone(checkpoint?.S.origin||plan(random,scene)):null
    S.origin=structuredClone(mapPlan);S.log=[]
    S.token=Date.now()+'-'+Math.random()
    scene.restart?.(mapPlan?.spawn)
    if(frontline){
      front=defense({scene,state:S,...mapPlan,emit,hit,blast,sound,rules,targets,actors:()=>actors,effects:()=>effects,lose(){
        S.baseLost=true;S.over=true;S.won=false;S.firing=false;S.threat=null;offers=[];pending=0;save()
        emit('over',{...S,best})
      }})
      front.scan(scene.telemetry)
      S.coins+=pilot.rank>=5?30:0

    }
    const p=scene.telemetry
    lastPosition={...p}
    const base=establishBase('hq',mapPlan?.enemy??atDistance(p,p.yaw+.06,285),mapPlan?.enemy.yaw??p.yaw+1.22)
    base.sites=[]
    op=operation({base,region,scene,state:S,emit,hit,blast,shot:projectile,sound,damage:fieldDamage,laser:fireLaser,
      xp:n=>{S.report.buildings++;front?.earn({type:'facility'},S.guardSabotage);awardXP(n)},pace:()=>rules.pace*(front?1+(S.enemyPower/offensive.damage-1)*.7:1),hidden:cloaked,actors:()=>actors,effects:()=>effects,
      spawnFighter:(boss,type,other=false)=>{
        if(airCount()>=rules.cap)return
        if(boss.marine){launch(boss,'fighter',1,other?2.8:0);return}
        const jet=spawn(type,{source:boss,bearing:boss.yaw+(other?1:-1),distance:35})
        if(jet){actors.push(jet);announce(jet)}
      }})
    if(front){
      base.masked=true
      mobilize(S,random)
      for(let i=0;i<satelliteTypes.length;i++)addSatellite(base)
      S.war.sites=actors.filter(a=>industry[a.type])
      for(const a of S.war.sites){
        const [name,result]=industry[a.type]
        Object.assign(a,{name,result,targetId:a.type,industrial:true})
        if(a.type==='base')Object.assign(a,{model:'base3',launch:16,launchClock:16,capacity:2})
      }
    }
    if(checkpoint){
      const d=checkpoint
      reconnect(d,[[d.S.home,front.home],[d.op.base,op.base],...op.sites.map((v,i)=>[d.op.sites[i],v])])
      Object.assign(S,d.S);front.load(d.front);op.load(d.op)
      ;({actors,effects,ranks,stats,timers,sequence,offers,pending,refreshes,wingSlots,pendingFlights,plane,training,lastPosition,escorts,beamTime,volley,warningClock,weather,lightning}=d)
      ev=new Set(d.ev);scene.flightLoad?.(d.flight);cancelAim()
    }else{startWave(base);if(front)seedSquadrons()}
    sync()
  }
  function stop(){
    scene.moorings=[]
    cancelAim();save();S.active=false;S.over=false;S.firing=false;S.threat=null;S.home=null;S.fieldSize=0;S.parts={};S.ew=false;S.relay=false
    actors=[];effects=[];offers=[];pending=0;refreshes=0;wingSlots=[];pendingFlights=[];jammer=null
    front=null;op=null;plane=planes[0];region=regions[0];escorts=[];suppressed.clear();scene.clearFields?.();scene.setRegion?.(0,null);rebuildStats();sync()
  }
  function revive(expectedRun){
    if(!S.active||!S.over||S.won||S.baseLost||S.revived||expectedRun!==runId)return false
    if(S.crash){scene.clearWreck?.();lastPosition={...scene.telemetry};S.crash=null}
    S.revived=true;S.over=false;S.hp=plane.hp*.5;S.ammo=stats.ammoMax
    S.heat=0;S.hot=false;S.grace=3;S.recovery=0;S.shotClock=0;S.parts={};S.threat=null;warningClock=0
    effects=effects.filter(e=>!e.enemy||!isRound(e))
    scene.release?.();sync();emit('revived');return true
  }
  function offer(exclude=[]){
    if(!pending||offers.length)return
    if(!exclude.length)refreshes=2
    const pool=UPGRADES.filter(u=>(!u.single||front&&!ranks[u.id])&&!exclude.includes(u.id)&&(u.id!=='amp'||S.level-pending+1>=unlockLevel&&(ranks.amp||0)<3));offers=[]
    if(!exclude.length&&S.level-pending+1===unlockLevel&&!ranks.amp)offers.push(pool.splice(pool.findIndex(u=>u.id==='amp'),1)[0].id)
    while(offers.length<3){
      const index=front?pool.indexOf(drawPerk(pool,random)):Math.floor(random()*pool.length)
      offers.push(pool.splice(index,1)[0].id)
    }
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
      S.xp-=xpRequired(S.level);S.level++;pending++;advance();if(S.level===unlockLevel)S.newSkill=true
    }
    offer()
  }
  function chooseUpgrade(id){
    if(!offers.includes(id)||!S.active||S.over)return false
    if(front){
      const cost=perkPrice(upgradeById[id],(ranks[id]||0)+1)
      if(cost>S.coins)return false
      S.coins-=cost;S.report.perks+=cost
      if(id==='glass'){S.maxHp=plane.hp=Math.ceil(plane.hp*.6);S.hp=Math.min(S.hp,plane.hp)}
    }
    const pair=pairs[id],newEvo=pair&&!ranks[id]&&ranks[pair.a===id?pair.b:pair.a]
    ranks[id]=(ranks[id]||0)+1;rebuildStats();pending--;offers=[]
    updateInterference(scene.telemetry)
    if(['missile','flare','drone','cloak','secondary','laser'].includes(id))timers[id]=Math.min(timers[id]??1,1)
    for(const a of actors)if(a.hostile&&a.grade<S.level)a.grade=S.level
    emit('chosen',{id,rank:ranks[id]})
    if(newEvo)emit('evolved',pair)
    offer();if(S.newSkill&&!pending){S.newSkill=false;emit('support',{text:'主动技能就绪 · '+skills[plane.id].name})}sync();return true
  }
  function damage(amount,from){
    if(!S.active||S.over||offers.length||S.grace>0||S.phaseShield>0)return false
    if(using(2)){
      const p=scene.telemetry,front=from&&Math.cos(bearingTo(p,from)-p.yaw)>0
      amount*=front?.5-.05*S.amp:.8
    }
    if(ranks.fort)amount*=.68
    S.lastHit=from?.name||from?.type||"敌方火力"
    S.log.push({at:S.elapsed,source:S.lastHit,amount:Math.ceil(amount)});if(S.log.length>8)S.log.shift()
    const absorbed=Math.min(shieldAvailable(),amount);S.shield-=absorbed;S.hp=Math.max(0,S.hp-(amount-absorbed)*(S.hp<=plane.hp*.5?1-stats.armor:1));S.recovery=0;S.grace=rules.name===difficulties.easy.name?.85:rules.name===difficulties.normal.name?.55:.45
    if(amount>absorbed&&S.hp>0){
      const part=impactPart(scene.telemetry,from)
      S.parts[part]=8
    }
    emit('hit',{hp:S.hp,shield:S.shield,shielded:absorbed===amount})
    if(S.hp<=0){S.over=true;S.firing=false;S.threat=null;save();blast(scene.telemetry,20);emit('over',{...S,best})}
    return true
  }
  function kill(a,credit=true,guard=false){
    if(a.dead)return;a.dead=true
    wreck(S,a)
    if(a.industrial){
      S.war.loss[a.type]=true;logistics(S,0)
      if(S.target===a.type)S.target='auto'
      emit('support',{text:a.name+'被毁 · '+a.result})
    }
    blast(a,a.marine?32:a.ground?23:12)
    if(credit)emit("defeated",{id:a.type})
    if(!credit){sound('explosion',a,.8);return}
    S.report[a.marine?'ships':a.ground?'buildings':'air']++
    const coins=front?.earn(a,guard)
    if(a.type==='cargo')supply('运输机击破 · 修复 15 并补弹',15)
    if(a.type==='hq'){
      offers=[];pending=0;op?.finish();S.score+=3000;S.kills++;S.over=true;S.won=true;S.firing=false;S.threat=null;save()
      sound('explosion',a,1.5);emit('over',{...S,best});return
    }
    S.kills++;S.score+=Math.round(a.xp*10*(1+.06*(a.grade-1)));S.hp=Math.min(plane.hp,S.hp+(guard?0:stats.killHeal));save()
    const xp=Math.round(a.xp*(1+.12*(a.grade-1)))
    emit('kill',{coins,score:S.score,kills:S.kills,name:a.name,xp,source:a,heavy:!!(a.ground||a.marine)});awardXP(xp)
  }
  function hit(a,amount,canCrit=true,environment=false,guard=false,weapon='支援与连锁'){
    if(a.dead||S.over)return
    if(front&&!S.found&&a.targetId)front.discover()
    const crit=canCrit&&random()<stats.critChance, impact=a
    let n=amount*(crit?stats.critMultiplier:1)
    if(!environment){
      if(weapon==='僚机')n*=S.commandBonus||1
      else n*=(ranks.glass?1.8:1)*(ranks.marshal?.8:1)*(ranks.rage?1+.7*(1-S.hp/plane.hp):1)
      if(plane.id===5&&(a.ground||a.marine))n*=2
      if(ev.has('ghost')&&cloaked())n*=2
      if(a.targetId)n*=a.type==='facility'?3:2
    }
    if(a.type==='boss'){
      if(S.linkShield>0){let absorb=Math.min(n,S.linkShield);S.linkShield-=absorb;n-=absorb}
      a=op.base
    }
    if(a.type==='hq'&&region.id===3&&!environment)n*=.68+.08*Math.min(4,S.destroyed.length)
    const key=guard&&weapon!=='定点炮火'?'基地部队':weapon
    S.report.damage[key]=(S.report.damage[key]||0)+Math.min(Math.max(0,a.hp),n)
    a.hp-=n;if(a.type==='hq')S.coreProgress=Math.max(S.coreProgress,Math.min(1,1-a.hp/a.maxHp));blast(impact,crit||impact.type==='boss'?6:4)
    if(a.type==='hq'&&op)for(const boss of op.bosses)boss.hp=Math.max(0,a.hp)
    if(a.hp<=0){if(a.type==='facility'){S.guardSabotage=guard;op.sabotage(a);S.guardSabotage=false}else kill(a,true,guard)}
  }
  function allyDamage(ally,amount,impact=false){
    if(!impact)amount*=rules.damage
    if(!ally||ally.dead)return
    const absorbed=Math.min(!impact&&stats.shieldMax>0?ally.shield:0,amount);ally.shield-=absorbed;ally.recovery=0
    ally.hp=Math.max(0,ally.hp-(amount-absorbed))

    if(ally.hp<=0){ally.dead=true;blast(ally,9);wingSlots[ally.slot].revive=stats.wingRevive;emit('support',{text:`僚机 ${ally.slot+1} 被击落 / 正在重建`})}
  }
  const hitCenter=a=>({...a,z:a.z+(a.height??0)*.4})
  const bearingTo=(from,to)=>Math.atan2(to.x-from.x,from.y-to.y)
  function nearest(p,range=stats.autoRange,cone=Math.PI){
    let target=null,best=range
    const preferred=fighting()&&selectedObjective()
    if(preferred&&!(region.id===5&&op.covers(p,preferred))&&!preferred.masked&&!preferred.submerged&&dist(p,hitCenter(preferred))<=range&&Math.abs(angle(bearingTo(p,preferred)-p.yaw))<=cone)return preferred
    for(const a of targets()){if(!isHostile(a)||a.takeoff||a.submerged||a.masked||a.hp<=0||region.id===5&&op?.covers(p,a))continue;const d=dist(p,hitCenter(a)),bearing=bearingTo(p,a);if(d<best&&Math.abs(angle(bearing-p.yaw))<=cone){target=a;best=d}}
    return target
  }
  // A separate magazine keeps manual missiles independent of the automatic Falcon perk.
  let locks=[],cursor=null
  function refreshLocks(){
    const p=scene.telemetry,limit=Math.min(S.rack,1+Math.floor(S.aimTime/.4),3)
    const choices=[]
    for(const a of targets()){
      if(!isHostile(a)||a.takeoff||a.submerged||a.masked||a.occluded||a.targetId&&!S.found||a.stealth&&a.age%7>=4)continue
      const distance=dist(p,hitCenter(a))
      if(distance>Math.min(S.aimTime>=.22?980:660,stats.radarRange*altitudeFactor(p)))continue
      const error=Math.abs(angle(bearingTo(p,a)-p.yaw))
      const pixel=cursor&&scene.aimDistance?scene.aimDistance(a,cursor):Infinity
      if(error>(S.aimTime>=.22?1.28:.83)&&pixel>40)continue
      if(!clearSight(scene,p,hitCenter(a)))continue
      choices.push({a,score:pixel<48?pixel:90+error*65+distance*.04-(a.targetId===S.target?40:0)})
    }
    for(const a of locks)a.manualLock=false
    locks=choices.sort((a,b)=>a.score-b.score).slice(0,limit).map(o=>o.a)
    for(const a of locks)a.manualLock=true
    S.lockCount=locks.length;S.lockName=locks[0]?.name||''
  }
  function cancelAim(){
    for(const a of locks)a.manualLock=false
    locks=[];cursor=null;S.aiming=false;S.aimTime=0;S.lockCount=0;S.lockName=''
  }
  function beginAim(point){
    if(!front||!S.active||S.over||S.aiming||offers.length||!S.rack)return false
    S.aiming=true;cursor=point;S.aimTime=0;refreshLocks()
    return true
  }
  function releaseAim(){
    if(!S.aiming)return false
    if(S.over||!S.active||offers.length||!S.rack){cancelAim();return false}
    refreshLocks()
    const p=scene.telemetry,selected=locks.length?locks:[null]
    for(const t of selected){
      const side=S.rack%2?1:-1
      const launch={...p,...atDistance(p,p.yaw+Math.PI/2,7*side)}
      const yaw=cursor&&Number.isFinite(cursor.bearing)?cursor.bearing:p.yaw
      for(const offset of ranks.salvo?[-.05,.05]:[0])projectile({...launch,yaw:yaw+(!t?offset:0),pitch:t?p.pitch:0},t,{kind:'missile',offset:t?offset:0,damage:7+1.5*(ranks.missile||0),speed:410,life:3.2,homing:!!t,manual:true})
      S.rack--;S.manualShots+=ranks.salvo?2:1
    }
    sound('missile-launch',p,1.15);cancelAim();return true
  }
  function rackStep(dt){
    if(S.rack<4){
      S.rackTime+=dt*(S.inHarbor?2:1)/(ranks.salvo?1.6:1)
      if(S.rackTime>=4-1e-6){S.rack++;S.rackTime=S.rack===4?0:Math.max(0,S.rackTime-4)}
    }
    if(S.aiming){S.aimTime+=dt;refreshLocks()}
  }
  function updateFiring(){
    if(!S.active||S.over||offers.length){S.firing=false;return null}
    const target=nearest(scene.telemetry,stats.cannonRange,stats.cannonCone)
    S.firing=!S.hot&&(autoFire?!!target:manualFire)
    return target
  }
  function projectile(p,target,{enemy=false,kind='bullet',speed=450,damage=stats.damage,life=2.4,homing=true,offset=0,range,canCrit=true,mainGun=false,manual=false}={}){
    if(enemy&&enemyRounds>=(front?150:MAX_ENEMY_ROUNDS))return
    if(front&&enemy&&kind==='bullet'&&horizontal(p,scene.telemetry)<650&&enemyRounds>64&&Math.abs(offset)>.04)return
    if(!enemy&&kind==="missile"&&S.held?.cache)damage*=1.3
    if(enemy)damage*=(kind==="missile"&&S.enemyHeld?.cache?1.12:1)*S.enemyPower*(front&&p.hostile&&air(p)&&p.type!=='boss'?offensive.airDamage:1)
    let yaw=p.yaw,pitch=p.pitch*.65||0
    if(target){const travel=kind==='bullet'?dist(p,target)/speed*.7:0;const dx=target.x+Math.sin(target.yaw||0)*(target.speed||0)*travel-p.x,dy=target.y-Math.cos(target.yaw||0)*(target.speed||0)*travel-p.y;yaw=Math.atan2(dx,-dy);pitch=Math.atan2(hitCenter(target).z-p.z,Math.hypot(dx,dy))}
    yaw+=offset
    const cp=Math.cos(pitch),ox=Math.sin(yaw)*cp,oy=-Math.cos(yaw)*cp,oz=Math.sin(pitch),off=p.ground||p.marine?4:13
    const guidanceDelay=kind==='missile'&&offset!==0 ? .28 : 0
    const weapon=mainGun?(ev.has('vulcan')?'六管火神炮':'机炮'):kind==='drone'?'无人机':kind==='missile'?(manual?'机载导弹':ev.has('hive')?'蜂巢导弹':'猎隼导弹'):p.type==='ally'?'僚机':p.model==='drone'?'无人机':'副炮与技能'
    effects.push({kind,weapon,sourceName:enemy?p.name||p.type:null,manual,mainGun,hot:!enemy&&ev.has('vulcan'),enemy,damage,target,homing,playerTarget:enemy&&!target?.type,speed,yaw,pitch,x:p.x+ox*off,y:p.y+oy*off,z:p.z+oz*off,px:p.x+ox*off,py:p.y+oy*off,pz:p.z+oz*off,vx:ox*speed,vy:oy*speed,vz:oz*speed,life,maxLife:life,range,canCrit,guidanceDelay})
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
      if(segment(p,from,end)<8)damage(damageAmount*rules.damage*S.enemyPower,from)
      for(const ally of livingWings())if(segment(ally,from,end)<9)allyDamage(ally,damageAmount*S.enemyPower)
    }else{
      let first=null,nearestDistance=Infinity
      for(const a of targets())if(isHostile(a)&&!a.submerged&&!a.masked){
        const center=hitCenter(a),d=dist(from,center)
        const ahead=(center.x-from.x)*(end.x-from.x)+(center.y-from.y)*(end.y-from.y)+(center.z-from.z)*(end.z-from.z)
        if(ahead>0&&d<nearestDistance&&segment(center,from,end)<(a.hitRadius??11)){first=a;nearestDistance=d}
      }
      if(first)hit(first,damageAmount,false,false,false,'脉冲激光')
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
        if(!front)for(const a of actors)if(isHostile(a)&&air(a)&&dist(a,ally)<13&&a.collision<=0){allyDamage(ally,a.contact);a.collision=1;hit(a,.4,false);break}
      }
    }
    periodic('missile',stats.missileInterval,()=>{const t=nearest(p);if(!t)return false
      const volleyTargets=ev.has('hive')?[t,...targets().filter(a=>a!==t&&isHostile(a)&&!a.masked&&!a.takeoff&&!a.submerged&&dist(p,a)<stats.autoRange).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,4)]:[t];
      (ranks.salvo?volleyTargets.concat(volleyTargets):volleyTargets).forEach((u,i)=>projectile(p,u,{kind:'missile',offset:i?((i%2?1:-1)*.08*i):0,speed:190,damage:stats.missileDamage,life:7}))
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
    periodic('drone',stats.droneInterval,()=>{const t=nearest(p);if(!t)return false;for(const x of ranks.legion?[-8,8]:[3])projectile({...p,x:p.x+x},t,{kind:'drone',speed:130,damage:stats.droneDamage,life:9});sound('drone-launch',p)})
    periodic('flare',stats.flareInterval,()=>{
      const nearby=effects.filter(e=>e.enemy&&e.life>0&&isRound(e)&&dist(p,e)<=240)
      if(!nearby.length)return false
      for(const e of nearby)e.life=0
      if(ranks.salvage)S.ammo=Math.min(stats.ammoMax,S.ammo+nearby.length*2)
      blast(p,90,'flare')
      emit('ability',{cue:'flare',text:'热焰干扰 · 240 m 内拦截 '+nearby.length+' 发'})
    })
    periodic('cloak',stats.cloakInterval,()=>{if(using(4)||S.ambush>0)return;S.cloak=stats.cloakDuration;emit('ability',{cue:'cloak',text:'光学隐形 / 敌人失去锁定'})})
  }
  function pulse(p,size,seconds){
    for(const a of targets())if(isHostile(a)&&dist(a,p)<=size)a.stun=Math.max(a.stun||0,seconds)
    blast(p,size,'pulse');sound('jam',p)
  }
  // Each active uses simulation time. Pause, upgrade selection and replay freeze it.
  const using=id=>plane.id===id&&S.skillTime>0
  function activate(){
    if(!S.active||S.over||offers.length||S.cooldown>0||S.skillTime>0)return false
    if(S.level<unlockLevel)return false
    if(S.pilot?.alt&&S.pilot.level>=10){
      const p=scene.telemetry;S.cooldown=24*training.charge;S.skillUses++
      S.phaseShield=1.6+.08*(ranks.amp||0)
      pulse(p,210,1.8);blast(p,210,'phase')
      emit('support',{text:'折跃屏障 · 短暂免伤与脉冲干扰'});return true
    }
    const p=scene.telemetry,skill=amplified(plane.id,suppressed.has('amp')?0:ranks.amp)
    S.amp=skill.n;S.skillDuration=skill.duration
    if(plane.id===3){
      const locks=targets().filter(a=>isHostile(a)&&!a.takeoff&&!a.masked&&!a.submerged&&dist(p,a)<=500)
      if(!locks.length){emit('support',{text:'500 米内无可锁定目标'});return false}
      const preferred=selectedObjective()
      locks.sort((a,b)=>(a===preferred?-1:b===preferred?1:dist(a,p)-dist(b,p)))
      for(let i=0;i<8+S.amp;i++){
        const side=i%2?1:-1,from={...p,...atDistance(p,p.yaw+Math.PI/2,side*8)}
        projectile(from,locks[i%Math.min(4,locks.length)],{kind:'missile',offset:side*(.12+.075*(i>>1)),speed:242,damage:2.4+.2*S.amp,life:5,canCrit:false})
      }
    }
    S.skillTime=skill.duration;S.cooldown=skill.cd*training.charge;S.skillUses++
    S.skillNext=0;S.skillShots=0
    if(using(0)){S.hot=false;S.heat=Math.min(S.heat,55)}
    if(using(1)||using(4)){
      for(const e of effects)if(e.kind==='missile'&&e.enemy&&e.playerTarget)e.homing=false
      if(using(1))S.grace=Math.max(S.grace,.35)
      else S.ambush=0
    }
    if(using(6)){
      pulse(p,360+30*S.amp,skill.duration)
      for(const e of effects)if(isRound(e)&&e.enemy&&dist(e,p)<=360+30*S.amp)e.life=0
    }
    emit('ability',{text:plane.name+' · '+skill.name,cue:skill.cue})
    sync();return true
  }
  function specialStep(dt,p){
    S.cooldown=Math.max(0,S.cooldown-dt)
    S.ambush=Math.max(0,S.ambush-dt)
    if(!S.skillTime)return
    S.skillNext-=dt
    if(using(5)&&S.skillNext<=0&&S.skillShots<5+S.amp){
      const side=(S.skillShots%2?1:-1)
      const pos=atDistance(p,p.yaw+Math.PI/2,side*6)
      const end=atDistance(pos,p.yaw,Math.max(12,p.speed*.54))
      end.z=scene.groundAt(end.x,end.y)+1
      effects.push({kind:'payload',...pos,z:p.z,yaw:p.yaw,end,life:.72,maxLife:.72})
      S.skillNext+=.29;S.skillShots++
    }
    if(using(7)&&S.skillNext<=0){
      const drone=formation(p)[S.skillShots%3],t=nearest(drone,480)
      if(t)projectile(drone,t,{damage:1.3+.1*S.amp,speed:530,canCrit:false})
      S.skillNext+=.24;S.skillShots++
    }
    S.skillTime=Math.max(0,S.skillTime-dt)
    if(plane.id===4&&!S.skillTime)S.ambush=4+S.cloak
  }
  function formation(p){
    return Array.from({length:3},(_,i)=>{
      const a=S.elapsed*1.9+i*Math.PI*2/3
      return {...atDistance(p,a,35),z:p.levelFlight?p.z:p.z+Math.sin(2*a)*6,yaw:p.yaw,model:'drone',decor:true,unitScale:.74}
    })
  }
  function dropStrike(q){
    const land=scene.isLand?.(q.x,q.y)??q.z>1
    blast({...q,medium:land?'soil':'water'},20);sound('explosion',q,.7)
    for(const a of targets())if(!S.over&&isHostile(a)&&!a.submerged&&(a.ground||a.marine)&&horizontal(q,a)<35+(a.hitRadius||0)){
      hit(a,3,false)
    }
  }

  function systems(dt,p){
    S.phaseShield=Math.max(0,S.phaseShield-dt)
    const cycle=(id,period,fn)=>{timers[id]=(timers[id]??0)-dt;if(timers[id]<=0){timers[id]=period;fn()}}
    if(plane.id===6)cycle('radio',10,()=>pulse(p,340,2.5))
    if(ev.has('ghost')&&cloaked())cycle('trail',.14,()=>blast(p,9,'ghost'))
    if(ev.has('ciws'))cycle('intercept',.19,()=>{
      const shots=effects.filter(e=>e.enemy&&isRound(e)&&e.life>0&&dist(p,e)<130).sort((a,b)=>dist(p,a)-dist(p,b))
      for(const [i,e] of shots.slice(0,2).entries()){
        if(ranks.salvage)S.ammo=Math.min(stats.ammoMax,S.ammo+2)
        e.life=0;blast(e,5);effects.push({...atDistance(p,p.yaw+Math.PI/2,i?9:-9),z:p.z,kind:'laser',end:{x:e.x,y:e.y,z:e.z},life:.07,maxLife:.07})
      }
    })
    if(ev.has('nest')){
      escorts=Array.from({length:ranks.legion?8:4},(_,i)=>({...atDistance(p,S.elapsed*1.65+i*Math.PI/(ranks.legion?4:2),26),z:p.levelFlight?p.z:p.z+Math.sin(S.elapsed*3+i)*5,model:'drone',decor:true,yaw:p.yaw,unitScale:.62}))
      cycle('swarm',ranks.legion?.215:.43,()=>{const d=escorts[volley++%escorts.length],u=nearest(d,480);if(u)projectile(d,u,{damage:2.4,speed:490})})
    }
    if(beamTime>0){
      beamTime-=dt;cycle('burn',.09,()=>{
        const target=nearest(p,stats.cannonRange+160,stats.cannonCone*1.6)
        if(!target)return
        const end=beamEndpoint(p,hitCenter(target),stats.cannonRange+160)
        effects.push({kind:'laser',orbital:true,x:p.x,y:p.y,z:p.z,end,life:.12,maxLife:.12})
        for(const a of targets())if(isHostile(a)&&!a.masked&&!a.submerged&&segment(hitCenter(a),p,end)<(a.hitRadius||11)+4)hit(a,stats.laserDamage*.5,false,false,false,'轨道激光炮')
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
    a.launchClock=(a.launchClock??a.launch)-dt*(S.war?.air||1)
    if(a.launchClock>0)return
    a.launchClock=2
    if(airCount()>=rules.cap||aircraft.filter(jet=>jet.sourceId===a.id&&isHostile(jet)).length>=a.capacity)return
    const fighter=launch(a,a.industrial&&a.type==='base3'?'bomber':'fighter')
    if(fighter){a.launchClock=a.launch/rules.pace;aircraft.push(fighter)}
  }
  function sweep(a,growth,muzzle,target,repeat=false){
    const wide=a.ground||a.marine
    const count=Math.min(9,growth.volley+(wide?2:front?2:0)),spacing=wide?.14:front?.066:.115
    const center=wide?Math.sin(a.age*3+a.id)*.17:0
    if(enemyRounds<MAX_ENEMY_ROUNDS)sound('enemy-shot',muzzle,wide?.65:.43)
    for(let i=0;i<count;i++)projectile(muzzle,target,{enemy:true,speed:(wide?220:200)*growth.projectile,damage:a.damage,life:3.6,offset:center+(i-(count-1)/2)*spacing})
    if(repeat)return
    if(front&&!wide){a.salvo=2;a.burstWait=.115}
    const interval=a.marine?.85:a.ground?1.05:a.type==='fast'?2.65:2.2
    a.shot=interval/growth.cadence
  }
  function launchMissiles(a,growth,muzzle,target){
    const mode=a.missiles
    if(op&&!op.alive('silo')&&a.ground)a.sam=1
    if((mode==='barrage'||mode==='combined')&&a.rocket<=0){

      const count=Math.min(9,3+growth.volley),range=(front&&air(a)?560:420)+35*(growth.detection-1)
      if(enemyRounds<MAX_ENEMY_ROUNDS)sound('missile-launch',muzzle,.85)
      for(let i=0;i<count;i++)projectile(muzzle,target,{enemy:true,kind:'missile',homing:false,speed:150*growth.projectile,damage:6,range,life:6,offset:(i-(count-1)/2)*.15})

      a.rocket=a.type==='bomber'?(front?9/growth.cadence:9):7/growth.cadence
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
      const side=a.id%2?1:-1,lane=front?15+(a.id%4)*7:24+(a.id%4)*13
      let tx=target.x+Math.cos(target.yaw||0)*side*lane,ty=target.y+Math.sin(target.yaw||0)*side*lane
      for(const other of aircraft)if(other!==a&&isHostile(other)){
        const sx=a.x-other.x,sy=a.y-other.y,dd=Math.hypot(sx,sy)
        if(dd>0&&dd<58){tx+=sx/dd*(58-dd)*2;ty+=sy/dd*(58-dd)*2}
      }
      desired=bearingTo(a,{x:tx,y:ty});if(horizontal(a,target)<58)desired+=side*.9
      if(!front&&a.zone&&horizontal(a,a.zone)>a.zone.radius*.95)desired=bearingTo(a,a.zone)
    }
    const speed=a.speed*growth.move*(a.raid&&front&&horizontal(a,front.home)>900&&horizontal(a,p)>900?1.35:1)
    if(a.marine){
      const base=a.raid&&front?front.home:hq()
      const course=base?bearingTo(a,base)-Math.PI/2+Math.atan((horizontal(a,base)-340)/85):a.yaw+Math.sin(a.age*.14+a.id)*dt*.13
      navigate(scene,a,clamp(angle(course-a.yaw),-dt*.55,dt*.55),speed*dt,dt,!!front)
      a.z=2+Math.sin(a.age*1.1+a.id)*.3;a.roll=Math.sin(a.age*.7)*.018;a.pitch=Math.sin(a.age*.9)*.012
    }else if(a.ground){
      a.z=scene.groundAt(a.x,a.y)+2;a.roll=0;a.pitch=0
    }else{
      const turnLimit=(a.type==='bomber'?.54:a.type==='awacs'?.65:a.type==='drone'?2.1:a.zone?1.8:1)*(front?offensive.turn:1)
      const turn=clamp(angle(desired-a.yaw),-turnLimit,turnLimit)
      a.yaw+=turn*dt;a.roll+=(turn*.65-a.roll)*Math.min(1,dt*4)
      Object.assign(a,atDistance(a,a.yaw,speed*dt))
      if(p.levelFlight){a.z=p.z;a.pitch=0;return}
      const altitude=a.type==="heli"?scene.groundAt(a.x,a.y)+26:Math.max(scene.groundAt(a.x,a.y)+14,(target?.z??a.zone?.z??p.z)+Math.sin(a.age*.5+a.id)*8)
      a.pitch=clamp((altitude-a.z)*.012,-.35,.35);a.z+=(altitude-a.z)*Math.min(1,dt*(a.type==='drone'?1.7:.75))
    }
  }
  // Sweep both aircraft in the same frame. A fast dash can cross an entire hull in a single tick.
  function contact(a,p,prev,dt){
    a.collision=Math.max(0,(a.collision||0)-dt)
    if(a.collision||!isHostile(a)||a.submerged||S.over||offers.length)return
    const before=a.lastSolid&&dist(a,a.lastSolid)<90?a.lastSolid:a
    const start={x:prev.x-before.x,y:prev.y-before.y,z:prev.z-before.z}
    const end={x:p.x-a.x,y:p.y-a.y,z:p.z-a.z}
    const zero={x:0,y:0,z:0}
    if(air(a)&&a.type!=='boss'){
      if(segment(zero,start,end)>=(a.hitRadius??(a.type==='drone'?13:a.type==='tank'?17:15)))return
    }else{
      const c=Math.cos(a.yaw||0),sn=Math.sin(a.yaw||0)
      const runway=a.model==='strip',flying=air(a)
      const [length,width]=a.marine?hull(a):runway?[85,14]:[a.hitRadius||20,a.hitRadius||20]
      const h=Math.max(5,(a.height||12)/2)
      const local=u=>({x:(u.x*c+u.y*sn)/(width+6),y:(u.x*sn-u.y*c)/(length+6),z:(u.z-(flying?0:h))/(h+5)})
      if(segment(zero,local(start),local(end))>1)return
    }
    const amount=a.contact??(a.type==='boss'?42:a.type==='facility'?22:18)
    const got=damage(amount*rules.damage*S.enemyPower,a)
    a.collision=1
    if(got&&!S.over){
      blast(p,7);emit('collision',{name:a.name||a.type})
      if(a.type==='drone')kill(a,false)
      else if(air(a)&&a.type!=='boss')hit(a,2,false)
    }
  }
  // Physical contact bypasses armour, weapon grace and shields. An enemy
  // aircraft breaks up on impact, so a crossing only counts once per aircraft.
  function impact(f,a,at){
    const fighter=air(a)&&a.type!=='boss'
    const loss=(f.type?f.maxHp:S.maxHp)*(fighter?.3:1)
    if(fighter)kill(a,false)
    if(f.type){
      if(f.type==='ally')allyDamage(f,loss,true)
      else{
        f.hp=Math.max(0,f.hp-loss)
        if(!f.hp){f.dead=true;front.release(f);blast(at,13);sound('explosion',at)}
      }
      return
    }
    const name=a.name||a.type
    S.lastHit='撞击 · '+name;S.log.push({at:S.elapsed,source:S.lastHit,amount:Math.ceil(loss)})
    if(S.log.length>8)S.log.shift()
    S.hp=Math.max(0,S.hp-loss);S.recovery=0
    emit('collision',{name,loss,lethal:!S.hp})
    emit('hit',{hp:S.hp,shield:S.shield,shielded:false})
    if(S.hp){
      S.grace=Math.max(S.grace,.45)
      blast(at,12)
    }else{
      S.crash=name;S.over=true;S.firing=false;S.threat=null
      scene.crashAt?.(at)
      save();blast(at,28);sound('explosion',at,1.4);emit('over',{...S,best})
    }
  }
  const pose=a=>({x:a.x,y:a.y,z:a.z,yaw:a.yaw,pitch:a.pitch,roll:a.roll})
  const previous=(a,last)=>last&&dist(a,last)<Math.max(90,(a.speed||0)*S.dt+25)?last:a
  function forecast(a,last,seconds){
    const dt=Math.max(S.dt,.001)
    return {...pose(a),type:a.type,model:a.model,scale:a.scale,unitScale:a.unitScale,x:a.x+(a.x-last.x)*seconds/dt,y:a.y+(a.y-last.y)*seconds/dt,z:a.z+(a.z-last.z)*seconds/dt}
  }
  function warnContact(p,bodies){
    if(S.elapsed<(S.nextCheck||0))return
    S.nextCheck=S.elapsed+.1;S.hazard=null
    const next=forecast(p,previous(p,lastPosition),1.35)
    let earliest=1
    for(const a of bodies){
      if(a.dead||Math.abs(a.x-p.x)>520||Math.abs(a.y-p.y)>520)continue
      const predicted=forecast(a,previous(a,a.lastSolid),1.35)
      const t=sweepHull(next,p,predicted,a,scene,plane.id)
      if(t<earliest){
        earliest=t;S.hazard={name:a.name||'甲板',seconds:t*1.35,x:a.x,y:a.y,z:a.z,clearance:Math.ceil(a.z+(a.height||18)+16),radius:a.hitRadius||20,heavy:!air(a)||a.type==='boss'}
      }
    }
  }
  function solidContacts(p){
    const bodies=targets().filter(a=>isHostile(a)&&!a.submerged)
    if(fighting())bodies.push(op.deck)
    const friends=[p,...actors.filter(a=>!a.hostile&&!a.dead),...front.extra.filter(a=>!a.dead&&!a.decor)]
    const contacts=[]
    for(const f of friends){
      const from=previous(f,f===p?lastPosition:f.lastSolid)
      for(const a of bodies){
        if(Math.abs(a.x-f.x)>500||Math.abs(a.y-f.y)>500)continue
        const t=sweepHull(f,from,a,previous(a,a.lastSolid),scene,plane.id)
        if(t<=1)contacts.push({t,f,a,at:{x:from.x+(f.x-from.x)*t,y:from.y+(f.y-from.y)*t,z:from.z+(f.z-from.z)*t}})
      }
      if(f!==p)f.lastSolid=pose(f)
    }
    warnContact(p,bodies)
    for(const a of bodies)a.lastSolid=pose(a)
    for(const a of targets())if(a.submerged)a.lastSolid=null
    lastPosition={...pose(p),levelFlight:p.levelFlight}
    contacts.sort((u,v)=>u.t-v.t)
    for(const {f,a,at} of contacts){
      if(S.over)break
      if(!a.dead&&!f.dead){impact(f,a,at);S.hazard=null;S.nextCheck=0}
    }
  }
  function collisions(dt,p){
    if(front){if(!S.over&&!offers.length)solidContacts(p);return}
    const from=lastPosition&&dist(lastPosition,p)<Math.max(90,(p.speed||0)*dt+25)?lastPosition:p
    for(const a of targets())if(isHostile(a)){
      contact(a,p,from,dt)
      a.lastSolid=a.submerged?null:{x:a.x,y:a.y,z:a.z}
    }
    lastPosition={x:p.x,y:p.y,z:p.z,levelFlight:p.levelFlight}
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
      const growth=enemyGrowth(a.grade,S.elapsed,rules)
      if(command&&command!==a&&!command.dead&&horizontal(command,a)<command.command){growth.move*=1.15;growth.cadence*=1.3}
      if(front){
        growth.move=Math.min(growth.move,1.44)
        growth.projectile=Math.min(growth.projectile,1.46)
        growth.volley=Math.min(growth.volley,2)
        growth.cadence=Math.min(growth.cadence,1.42)
      }
      growth.cadence*=rules.pace
      const linked=relay&&!relay.dead&&relay!==a&&horizontal(a,relay)<relay.relay
      const inZone=linked||!a.zone||horizontal(p,a.zone)<=a.zone.radius
      const sensors=growth.detection*(S.windowEnd>S.elapsed?.72:1)*(S.war?.vision||1)*(linked?1.3:1)*visibility*(op&&!op.alive('sensor')?.65:1)*(region.id===6?.7:1)
      const aircraftAI=front&&air(a)
      const range=(a.marine?620:a.ground?575:aircraftAI?offensive.fire:335)*sensors
      let acquired=null
      if(front){
        if(aircraftAI)growth.cadence*=offensive.airCadence
        const radius=(a.raid?offensive.raidSearch:offensive.search)*sensors*(S.enemyHeld.relay?1.1:1)*(S.enemyHeld.island&&horizontal(p,S.enemyHeld.island)<1650?1.3:1)
        const seen=target&&horizontal(a,target)<radius&&clearSight(scene,hitCenter(a),target)&&!(region.id===5&&op?.covers(target,a))
        if(seen){
          acquired=target
          a.pursuit=aircraftAI?3.5:0
          a.lastSeen={x:target.x,y:target.y,z:target.z}
          if(target===p&&(a.damage||a.missiles||a.laser||a.relay||a.pulse))S.detected=true
        }else a.pursuit=Math.max(0,(a.pursuit||0)-dt)
      }else acquired=inZone&&(!a.occluded||linked)?target:null
      let attackBase=front&&a.raid&&(a.marine||!acquired||a.role==='bomber'||a.role==='raider'||horizontal(a,front.home)<410)
      let course=attackBase?{...front.home,z:90}:acquired||(a.pursuit>0?a.lastSeen:null)
      if(aircraftAI&&a.role){
        const runway=hq(),d=horizontal(a,p),h=front.home,side=a.id%2?1:-1
        if(a.hp<a.maxHp*.24&&a.type!=='drone'&&runway&&op.alive('repair'))a.retreat=true
        if(a.retreat&&runway&&op.alive('repair')){
          attackBase=false;acquired=null;course={...runway,z:150}
          if(horizontal(a,runway)<320){a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.18*dt);if(a.hp>=a.maxHp*.87)a.retreat=false}
        }else if(S.war?.coordination!==false&&a.role==='escort'&&horizontal(a,h)>420){
          const leader=aircraft.find(v=>v.type==='bomber'&&!v.dead&&v.raid&&!v.takeoff&&horizontal(v,a)<900)
          if(leader&&(!acquired||d>420)){course={...atDistance(leader,leader.yaw+side*1.9,105),z:leader.z+12};growth.move*=Math.min(1,leader.speed/a.speed+.06)}
        }else if(a.role==='flank'&&!a.flanked){
          const goal=atDistance(h,h.yaw+side*1.18,570)
          if(horizontal(a,goal)<120||horizontal(a,h)<405)a.flanked=true
          else course={...goal,z:138}
        }else if(acquired&&a.role==='dive'){
          if(d<190&&!a.passUntil){a.passUntil=S.elapsed+2.3;a.escape=atDistance(a,a.yaw,670)}
          if(S.elapsed<a.passUntil){course={...a.escape,z:180};growth.move*=1.25}
          else{a.passUntil=0;course={...acquired,z:d>550?180:acquired.z}}
        }else if(acquired&&a.role==='lure'&&d<470&&runway&&horizontal(a,runway)>220)course={...runway,z:120}
        else if(acquired&&a.role==='standoff'&&d<400)course={...atDistance(acquired,bearingTo(acquired,a)+side*.75,425),z:acquired.z}
        else if(S.war?.coordination!==false&&a.raid&&attackBase&&horizontal(a,h)>800&&a.role!=='bomber'){
          const lead=aircraft.find(v=>v.raid&&v.group===a.group&&v.id<a.id&&!v.takeoff&&!v.dead&&horizontal(a,v)<600)
          if(lead)course={...atDistance(lead,lead.yaw+side*2.15,84+(a.id%3)*35),z:lead.z}
        }
      }
      if(front&&a.mission&&!a.retreat&&!a.raid&&a.mission.owner!==-1){
        const q=a.mission
        const close=horizontal(a,q)<285
        const intercept=acquired&&horizontal(acquired,q)<260
        course=intercept?acquired:{...atDistance(q,a.id+S.elapsed*.6,close?86:0),z:98}
        if(close)growth.move*=.58
      }
      if(front&&a.raid&&a.marine&&a.sam<=0){
        const fighter=front.extra.find(v=>!v.dead&&!v.takeoff&&!v.ground&&!v.marine&&horizontal(v,a)<530)
        if(fighter){front.aa(a,fighter);a.sam=5}
      }
      moveEnemy(a,course,p,growth,dt,aircraft)
      if(attackBase)front.raid(a,dt)
      a.submerged=a.type==='sub'&&a.age%14>=6
      if(a.submerged)continue
      a.occluded=!clearSight(scene,p,hitCenter(a))||region.id===5&&op?.covers(p,a)
      a.masked=!!(front&&a.type==='hq'&&!S.found)||dist(a,p)>Math.max(700,stats.radarRange)*visibility*altitudeFactor(p)||a.occluded
      serviceSquad(a,dt,aircraft)
      const cone=aircraftAI?.74:.4
      const aim=!attackBase&&acquired&&dist(a,acquired)<range&&a.type!=='drone'&&clearSight(scene,hitCenter(a),acquired)?acquired:null
      if(!attackBase&&acquired===p&&air(a)&&(front||dist(a,p)<range)&&!a.occluded&&a.type!=='cargo')S.tracking++
      if(aim===p&&(a.damage||a.missiles||a.laser||a.relay||a.pulse)){
        S.detected=true
        if((a.damage||a.missiles||a.laser)&&(a.marine||a.ground||Math.abs(angle(bearingTo(a,p)-a.yaw))<cone))S.locked=true
      }
      if(!aim)a.salvo=0
      const muzzle={...a,z:a.z+(a.muzzle??0)}
      if(!op||op.alive('power'))enemyLaser(a,muzzle,aim,p,growth,dt)
      if(aim&&!S.over&&(a.ground||a.marine||Math.abs(angle(bearingTo(a,aim)-a.yaw))<cone)){
        if(a.salvo>0){
          a.burstWait-=dt
          if(a.burstWait<=0){sweep(a,growth,muzzle,aim,true);a.salvo--;a.burstWait+=.115}
        }else if(a.damage>0&&a.shot<=0)sweep(a,growth,muzzle,aim)
        launchMissiles(a,growth,muzzle,aim)
      }
    }
  }
  function step(dt){
    if(!S.active||S.over||offers.length)return
    dt=clamp(dt,0,.05);S.dt=dt;S.elapsed+=dt;S.recovery+=dt
    const p=scene.telemetry
    if(lastPosition&&!!lastPosition.levelFlight!==!!p.levelFlight){
      lastPosition={...p}
      for(const a of targets())a.lastSolid=null
      if(front)for(const a of front.extra)a.lastSolid=null
      S.nextCheck=0;S.hazard=null
    }
    alignFlights(p)
    updateInterference(p)
    tickOperations(dt,p)
    for(const a of targets())if(a.stun>0)a.stun=Math.max(0,a.stun-dt)
    if(front){
      S.ammoCap=stats.ammoMax;S.salvage=!!ranks.salvage
      front.update(dt,p,suppressed.has('radar')?0:ranks.radar)
      if(S.over||offers.length){sync();return}
    }
    if(fighting())op.update(dt,p)
    alignFlights(p)
    if(S.over||offers.length){sync();return}
    if(front)rackStep(dt)
    specialStep(dt,p)
    systems(dt,p)
    if(p.dashLeft>0){
      if(!S.dashing&&ranks.overclock){S.heat=Math.min(100,S.heat+35);if(S.heat>=100)S.hot=true}
      if(ranks.ember&&!(timers.ash>0)){
        effects.push({kind:'embers',x:p.x,y:p.y,z:p.z,life:3,maxLife:3,tick:0})
        timers.ash=.09
      }
    }
    S.dashing=p.dashLeft>0;timers.ash=(timers.ash||0)-dt
    lightning=Math.max(0,lightning-dt);
    S.heat=Math.max(0,S.heat-dt*training.cool*(region.id===1?1.65:1)*(S.hot?34:S.firing?4:24))
    if(S.hot&&S.heat<=35)S.hot=false
    for(const part in S.parts){
      S.parts[part]-=dt
      if(S.parts[part]<=0)delete S.parts[part]
    }
    for(const key of ['grace','cloak'])S[key]=Math.max(0,S[key]-dt)
    S.shotClock=Math.max(-dt,S.shotClock-dt);S.ammo=Math.min(stats.ammoMax,S.ammo+stats.ammoRegen*dt)
    const cannonTarget=updateFiring()
    const burst=using(0),cost=(ranks.war?1.8:1)*(burst?.5:1)*(ev.has("vulcan")?.5:1)
    for(let i=0;i<(burst?6:1)&&S.firing&&S.shotClock<=0&&S.ammo>=cost;i++){
      if(S.pilot?.level>=15&&cannonTarget&&!(S.expertNext>S.elapsed)){
        const i=plane.id
        S.expertNext=S.elapsed+[2.8,2,4,4,3.5,4.5,4,3.5][i]
        const weapon=['穿云弹','截击弹','破甲双弹','集束追击弹','静默穿刺弹','重型破舰弹','干扰弹头','蜂巢护航弹'][i]
        const count=[1,1,2,3,1,1,1,2][i]
        for(let j=0;j<count;j++){
          projectile(p,cannonTarget,{kind:'missile',damage:[4,2.5,3,2,5,cannonTarget.ground||cannonTarget.marine?8:4,2,2.5][i],speed:[332,500,275,310,420,240,375,330][i],offset:(j-(count-1)/2)*.32})
          Object.assign(effects.at(-1),{weapon,expert:i})
        }
      }
      projectile(p,cannonTarget,{speed:430+p.speed*.15,mainGun:true})
      S.ammo-=cost
      S.heat=Math.min(100,S.heat+(ev.has("vulcan")?1.2:2.4)*(burst?.5:1))
      S.hot=S.heat>=100;S.shotClock+=(S.parts.nose?1.25:1)/stats.fireRate/(burst?1.4:1);emit('shot')
    }
    enemyRounds=effects.filter(e=>e.enemy&&e.life>0&&isRound(e)).length
    support(dt,p)
    stepHostiles(dt,p)
    alignFlights(p)
    collisions(dt,p)
    if(!S.over&&!offers.length)for(const e of [...effects]){
      if(e.baseShot||e.life<=0)continue // A flare removes ordnance without detonating it.
      e.life-=dt
      if(e.kind==='embers'){
        e.tick-=dt
        if(e.tick<=0){e.tick=.35;for(const v of targets())if(isHostile(v)&&!v.submerged&&dist(e,hitCenter(v))<68)hit(v,.55,false,false,false,'余烬推进器')}
        continue
      }
      if(e.kind==='payload'){
        if(e.life<=0)dropStrike(e.end)
        if(S.over||offers.length)break
        continue
      }
      if(e.life<=0){
        if(e.kind==='missile'||e.kind==='drone'){blast(e,e.kind==='missile'?17:20);emit('detonate',{kind:e.kind,reason:'timeout',x:e.x,y:e.y,z:e.z})}
        continue
      }
      if(!isRound(e))continue
      if(e.kind==='missile'){
        const path=e.trail??=[],last=path[path.length-1]
        if(!last||last[3]-e.life>=.026){
          path.push([e.x,e.y,e.z,e.life])
          if(path.length>19)path.shift()
        }
      }
      e.px=e.x;e.py=e.y;e.pz=e.z
      if(e.guidanceDelay>0)e.guidanceDelay-=dt
      if(e.kind!=='bullet'&&e.homing!==false&&!(e.guidanceDelay>0)){
        let target=e.target
        if(e.playerTarget)target=cloaked()?null:p
        else if(e.enemy&&(target?.dead||(target?.type==='ally'&&suppressed.has('wingman'))))target=cloaked()?livingWings()[0]:p
        else if(target?.dead||target?.submerged)target=e.target=e.manual?null:nearest(e)
        const t=target&&hitCenter(target);if(t){const d=dist(e,t)||1,blend=Math.min(1,dt*(e.kind==='drone'?3.5:e.enemy?1.9:e.manual?8:2.8));e.vx+=((t.x-e.x)/d*e.speed-e.vx)*blend;e.vy+=((t.y-e.y)/d*e.speed-e.vy)*blend;e.vz+=((t.z-e.z)/d*e.speed-e.vz)*blend}
        e.yaw=Math.atan2(e.vx,-e.vy);e.pitch=Math.atan2(e.vz,Math.hypot(e.vx,e.vy))
      }
      const travel=e.range===undefined?dt:Math.min(dt,e.range/e.speed)
      e.x+=e.vx*travel;e.y+=e.vy*travel;e.z+=e.vz*travel
      if(e.range!==undefined)e.range-=travel*e.speed
      const floor=scene.groundAt(e.x,e.y)
      if(e.z<floor){
        const t=clamp((e.pz-floor)/(e.pz-e.z||1),0,1),x=e.px+(e.x-e.px)*t,y=e.py+(e.y-e.py)*t
        e.life=0;blast({x,y,z:scene.groundAt(x,y),medium:(scene.isLand?.(x,y)??floor>0)?'soil':'water'},e.kind==='missile'?13:5);if(e.kind!=='bullet')sound('explosion',e,.7);continue}
      const prev={x:e.px,y:e.py,z:e.pz},r=e.kind==='bullet'?8:11
      if(e.enemy){if(segment(p,prev,e)<r){const shield=S.phaseShield>0||shieldAvailable()>0;damage(e.damage*rules.damage,{x:p.x-e.vx,y:p.y-e.vy,name:(e.sourceName&&ENEMIES[e.sourceName]?.name||e.sourceName||'敌军')+(e.kind==='missile'?'导弹':'炮火')});e.life=0;blast(shield?{...p,medium:'shield',yaw:e.yaw}:e,e.kind==='missile'?13:3)}else{const ally=actors.find(a=>!a.dead&&(a.type==='ally')&&segment(a,prev,e)<(a.marine?42:a.protected?17:10));if(ally){allyDamage(ally,e.damage);e.life=0;blast(e,e.kind==='missile'?13:3)}}}
      else for(const a of (e.target?.targetId?[e.target,...targets().filter(u=>!u.targetId)]:targets()))if(isHostile(a)&&!a.submerged&&segment(hitCenter(a),prev,e)<(a.hitRadius??r+2)){
        const strike=e.mainGun&&S.ambush>0&&!cloaked()
        if(strike){S.ambush=0;blast(a,16);sound('explosion',a,.7)}
        if(e.expert===6&&a.type!=='boss')a.stun=Math.max(a.stun||0,1.2)
        hit(a,e.damage+(strike?10+3*S.amp:0),e.canCrit!==false,false,false,e.weapon);e.life=0;if(e.kind!=='bullet')blast(e,16);break}
      if(e.life>0&&e.range<=1e-6){e.life=0;blast(e,17);emit('detonate',{kind:e.kind,reason:'range',x:e.x,y:e.y,z:e.z})}
      if(S.over||offers.length)break
    }
    actors=actors.filter(a=>!a.dead);effects=effects.filter(e=>e.life>0)
    instruments(dt,p);sync()
  }
  S={active:false,over:false,hp:PLAYER_MAX_HP,shield:0,score:0,kills:0,wave:1,level:1,xp:0,elapsed:0,ammo:60,cloak:0}
  return{
    checkpoint(){if(front&&S.active&&!S.over)return {S,actors,effects,ranks,stats,timers,sequence,offers,pending,refreshes,wingSlots,pendingFlights,plane,training,lastPosition,escorts,beamTime,volley,warningClock,weather,lightning,ev:[...ev],flight:scene.flightSave?.(),front:front.save(),op:op.save()}},
    manage(action,a,q){if(!front||offers.length||!front.manage(action,a,q))return false;sync();return true},
    validPlot(a,q){return front?.valid(a,q)},
    linked(a){return front?.linked(a)},
    start,stop,step,damage,activate,beginAim,releaseAim,cancelAim,aimAt(point){if(S.aiming)cursor=point},
    order(group,id,point){return front?.command(group,id,point)},
    dock(){const d=front?.dock();sync();return d},
    skipUpgrade(){
      if(!front||!S.active||S.over||!offers.length)return false
      pending--;offers=[];offer();if(!pending)S.newSkill=false;sync();return true
    },
    buy(id){if(!front||offers.length||!front.buy(id))return false;sync();return true},
    retire(id){if(!front||offers.length||!front.retire(id))return false;sync();return true},
    requestAid(id){if(!front||offers.length||!front.requestAid(id))return false;sync();return true},
    get supportMenu(){return front?.supportMenu()||[]},
    get market(){return front?.stock()||[]},
    get defenders(){return front?[front.home,...front.extra]:[]},
    waypoint(x,y){front?.route(x,y)},
    chooseUpgrade,refreshUpgrades,awardXP,revive,
    setWeather(id,flash=false){weather=id;if(flash)lightning=.75},
    get installations(){return fighting()&&(!front||S.found)?[op.base,...op.targets,...(S.war?.sites||[])]:[]},
    focus(id){if(fighting()&&(id==='auto'||this.installations.some(a=>a.targetId===id&&!a.dead))){S.target=id;sync();return true}return false},
    cycleWing(){if(S.active&&!S.over&&!offers.length)S.wingMode=(S.wingMode+1)%wingModes.length},
    get runId(){return runId},
    setFiring(v){manualFire=!!v;updateFiring()},
    get state(){const wings=livingWings(),waiting=wingSlots.filter(s=>!s.actor||s.actor.dead).map(s=>Math.max(0,s.revive));return{...S,evolved:[...ev],parts:{...S.parts},baseHp:hq()?.hp??0,baseMax:op?.base.maxHp??rules.hp,radarRange:Math.round((stats.radarRange+(S.radarBonus||0))*altitudeFactor(scene.telemetry)*(weather==='fog'?.65:1)*(region.id===6?.7:1)*(S.ew?.55:1)),shield:shieldAvailable(),cloak:cloaked()?Math.max(S.cloak,using(4)?S.skillTime:0):0,jammed:!!jammer,suppressed:[...suppressed],best,enemies:actors.filter(a=>a.hostile&&!a.dead).length,selecting:offers.length>0,choices:offers.map(id=>({...upgradeById[id],rank:(ranks[id]||0)+1,price:perkPrice(upgradeById[id],(ranks[id]||0)+1)})),pending,refreshesRemaining:offers.length?refreshes:0,ranks:{...ranks},stats:{...stats},xpNext:xpRequired(S.level),timers:{...timers},ally:wings[0]?{hp:wings[0].hp,maxHp:wings[0].maxHp}:null,allies:wingSlots.map((s,i)=>({slot:i,hp:s.actor&&!s.actor.dead?s.actor.hp:0,maxHp:stats.wingHp,revive:Math.max(0,s.revive)})),allyRevive:waiting.length?Math.min(...waiting):0,unlocked:Object.keys(SPAWN_UNLOCKS).filter(id=>SPAWN_UNLOCKS[id]<=S.wave)}},
    get targets(){return actors},get effects(){return effects},
  }
}
