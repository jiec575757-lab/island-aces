import { clearSight, wingModes, missions, incoming, impactPart, objective, outcome } from './sortie.js'
import { UPGRADES, upgradeById, deriveStats, xpRequired, PLAYER_MAX_HP, WING_SHARE } from './upgrades.js?v=2.3.0'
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
  base:{name:'一级防空基地',hp:12,speed:0,damage:4,contact:18,xp:32,elite:true,model:'base',ground:true,hitRadius:24,height:31,muzzle:18,healRadius:165,heal:1.2},
  gunboat:{name:'海狼巡洋舰',hp:28,speed:42,damage:4,contact:28,xp:42,elite:true,model:'gunboat',marine:true,hitRadius:28,height:26,muzzle:14,water:[30,11]},
  base2:{name:'二级火箭基地',hp:32,speed:0,damage:4,contact:28,xp:52,elite:true,model:'base2',ground:true,hitRadius:28,height:35,muzzle:19,healRadius:170,heal:1.4,missiles:'barrage'},
  warship:{name:'苍礁驱逐舰',hp:68,speed:22,damage:5,contact:38,xp:84,elite:true,model:'warship',marine:true,hitRadius:43,height:35,muzzle:19,water:[51,16],missiles:'salvo'},
  base3:{name:'三级机库基地',hp:74,speed:0,damage:4,contact:38,xp:94,elite:true,model:'base3',ground:true,hitRadius:36,height:38,muzzle:21,healRadius:190,heal:1.6,launch:12,capacity:3,missiles:'homing'},
  base4:{name:'四级激光基地',hp:42,speed:0,damage:4,contact:28,xp:88,elite:true,model:'base4',ground:true,hitRadius:31,height:40,muzzle:23,healRadius:180,heal:1.5,laser:true},
  carrier:{name:'远洋航空母舰',hp:150,speed:14,damage:3,contact:46,xp:150,elite:true,model:'carrier',marine:true,hitRadius:61,height:31,muzzle:16,water:[65,24],healRadius:235,heal:2,launch:9,capacity:4},
  base5:{name:'五级要塞基地',hp:120,speed:0,damage:5,contact:42,xp:165,elite:true,model:'base5',ground:true,hitRadius:43,height:49,muzzle:27,healRadius:225,heal:2,launch:10,capacity:4,missiles:'combined',laser:true},
  jammer:{name:'电磁雷达基地',hp:78,speed:0,damage:4,contact:34,xp:155,elite:true,model:'jammer',ground:true,hitRadius:34,height:49,muzzle:19,jamRadius:330},
  awacs:{name:'空中预警机',hp:16,speed:47,damage:0,contact:15,xp:45,scale:1,elite:true,model:'awacs',relay:520,hitRadius:16},
  bomber:{name:'重型轰炸机',hp:22,speed:53,damage:0,contact:22,xp:52,scale:1,elite:true,model:'bomber',missiles:'barrage',hitRadius:17},
  ew:{name:'电子战飞机',hp:11,speed:74,damage:5,contact:14,xp:38,scale:1,elite:true,model:'ew',pulse:400},
  stealth:{name:'隐形战机',hp:9,speed:88,damage:6,contact:12,xp:42,scale:.95,elite:true,model:'stealth',stealth:true,missiles:'homing'},
  heli:{name:'武装直升机',hp:12,speed:32,damage:6,contact:12,xp:35,scale:1,elite:true,model:'heli',missiles:'straight'},
  cargo:{name:'补给运输机',hp:14,speed:44,damage:0,contact:14,xp:36,scale:1,elite:true,model:'cargo',hitRadius:17},
  command:{name:'空中指挥机',hp:18,speed:49,damage:0,contact:18,xp:55,scale:1,elite:true,model:'command',command:360,hitRadius:16},
  sub:{name:'潜艇',hp:36,speed:16,damage:0,contact:18,xp:86,model:'sub',elite:true,marine:true,water:[33,10],hitRadius:23,height:17,muzzle:12,missiles:'homing'},
}
const TYPES_BY_STRENGTH=Object.keys(ENEMIES)
export const SPAWN_UNLOCKS=Object.fromEntries(TYPES_BY_STRENGTH.slice(1).map((type,i)=>[type,i+2]))
export const ENEMY_LIMITS={tank:3,base:2,base2:2,base3:1,base4:1,carrier:1,base5:1,jammer:1,awacs:1,bomber:2,ew:1,command:1,cargo:1,sub:1,stealth:2,heli:2}
const unlockedTypes=level=>TYPES_BY_STRENGTH.slice(0,level)
const atDistance=(p,bearing,distance)=>({x:p.x+Math.sin(bearing)*distance,y:p.y-Math.cos(bearing)*distance})
const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const altitudeFactor=p=>clamp(1+((p.z??110)-110)*.0018,.84,1.32)
const air=a=>!a.ground&&!a.marine
const isHostile=a=>a.hostile&&!a.dead
const isRound=e=>e.kind==='bullet'||e.kind==='missile'||e.kind==='drone'
const MAX_ENEMIES=32
const MAX_ENEMY_ROUNDS=640
const JAMMED_PASSIVES=5
export const encounterSize=(level,elapsed,wave=1)=>Math.min(26,4+level-1+Math.floor(elapsed/24)+Math.min(4,wave-1))
export function enemyGrowth(level,elapsed=0){
  const ranks=Math.max(0,level-1),minutes=elapsed/60
  return {
    move:Math.min(2,1+.033*ranks+.12*minutes),
    projectile:Math.min(2.15,1+.038*ranks+.17*minutes),
    volley:Math.min(7,1+Math.floor(ranks/4)+Math.floor(elapsed/48)),
    cadence:Math.min(2.65,1+.063*ranks+.24*minutes),
    detection:Math.min(1.85,1+.035*ranks+.095*minutes),
    missiles:Math.min(5,1+Math.floor(ranks/4)),
  }
}
export function createCombat(scene,onEvent=()=>{},random=Math.random,{autoFire=true}={}){
  let S={},actors=[],effects=[],ranks={},stats=deriveStats(),timers={},sequence=0,offers=[],pending=0,refreshes=0,wingSlots=[],nextWave=0,reinforce=0,unintroduced=new Set(),manualFire=false,enemyRounds=0
  let jammer=null,runId=0
  const suppressed=new Set()
  const ownedWings=()=>wingSlots.map(s=>s.actor).filter(a=>a&&!a.dead)
  const solo=()=>S.mission?.id==='ace'
  const livingWings=()=>solo()||suppressed.has('wingman')?[]:ownedWings()
  const shieldAvailable=()=>stats.shieldMax>0?S.shield:0
  const cloaked=()=>!suppressed.has('cloak')&&S.cloak>0
  let best=0;try{best=Number(localStorage.getItem('island-aces-best')||0)}catch{}
  const emit=(type,data={})=>onEvent(type,data)
  const sound=(cue,source,level=1)=>emit('sound',{cue,source,level})
  let warningClock=0,weather='clear',lightning=0
  const sync=()=>{
    if(S.active&&!S.over)updateInterference(scene.telemetry)
    updateFiring();scene.setCombat(actors.filter(a=>!a.submerged),effects)
    const broken=S.parts||{}
    scene.setCombatFlight?.(S.active?{
      speed:stats.speed*(S.boostSupply>0?1.25:1)*(broken.engine?.82:1),
      agility:stats.agility*(1-.12*Number(!!broken.left)-.12*Number(!!broken.right)),
      shield:shieldAvailable()>0,armor:S.hp<=50&&stats.armor>0,cloaked:cloaked(),
      parts:broken,loadout:ranks,suppressed
    }:null)
  }
  function instruments(dt,p){
    S.ew=actors.some(a=>isHostile(a)&&a.pulse&&horizontal(p,a)<=a.pulse&&a.age%8<4)
    S.blackout=lightning>0||(S.ew&&S.elapsed%2<.4)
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
  const save=()=>{if(!S.drill&&S.score>best){best=S.score;try{localStorage.setItem('island-aces-best',String(best))}catch{}}}
  function rebuildStats(){
    stats=deriveStats(Object.fromEntries(Object.entries(ranks).filter(([id])=>!suppressed.has(id))))
  }
  function wingPosition(p,i){
    const row=Math.floor(i/2),across=(i%2?-1:1)*(28+row*18),behind=18+row*22
    return {x:p.x+Math.cos(p.yaw)*across-Math.sin(p.yaw)*behind,y:p.y+Math.sin(p.yaw)*across+Math.cos(p.yaw)*behind,z:p.z-3-row*2}
  }
  function updateInterference(p){
    const source=actors.find(a=>a.jamRadius&&isHostile(a)&&horizontal(p,a)<=a.jamRadius)??null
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
  function seaPos(p,min,bearing,def){
    for(let i=0;i<180;i++){
      const a=bearing+i*2.399,d=min+(i%12)*35,x=p.x+Math.sin(a)*d,y=p.y-Math.cos(a)*d
      if(clearWater(x,y,def.water,a)&&!actors.some(v=>v.marine&&!v.dead&&horizontal(v,{x,y})<v.hitRadius+def.hitRadius+35))return{x,y,z:2,yaw:a}
    }
    return null
  }
  function spawn(type='fighter',{bearing,distance=220+(sequence%5)*28,patrol=false,replacing,source}={}){
    if(ENEMY_LIMITS[type]&&actors.filter(a=>a!==replacing&&isHostile(a)&&a.type===type).length>=ENEMY_LIMITS[type])return null
    const p=scene.telemetry,id=sequence++,def=ENEMIES[type],a=bearing??p.yaw+id*2.399
    let pos
    if(def.ground)pos=landPos(p,Math.max(155,distance),a,def.hitRadius*.65)
    else if(def.marine)pos=seaPos(p,Math.max(240,distance),a,def)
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
  function nextHostile(bearing,distance,patrol){
    const pool=unlockedTypes(S.level)
    const type=pool.length===1||sequence%3===0?'fighter':pool[1+(sequence+S.wave)%(pool.length-1)]
    return spawn(type,{bearing,distance,patrol})??spawn('fighter',{bearing,distance,patrol})
  }
  const desiredCount=()=>encounterSize(S.level,S.elapsed,S.wave)
  const liveCount=()=>actors.filter(isHostile).length
  function introduceEnemies(){
    for(const type of unintroduced){
      if(!actors.some(a=>isHostile(a)&&a.type===type)){
        const a=spawn(type,{patrol:type!=='fast'})
        if(!a)continue
        if(liveCount()>=desiredCount()){
          const replace=actors.find(v=>isHostile(v)&&v.type==='fighter')
          if(!replace)continue
          replace.dead=true
        }
        actors.push(a)
      }
      unintroduced.delete(type);emit('enemy-unlock',{name:ENEMIES[type].name,level:SPAWN_UNLOCKS[type]})
    }
  }
  function finishWave(result){
    if(nextWave)return
    const m=S.mission
    if(m){
      if(result==='won'){
        S.missionsWon++;S.score+=500;S.hp=Math.min(PLAYER_MAX_HP,S.hp+15);S.ammo=stats.ammoMax;save()
      }
      S.intermission=result==='won'?'任务完成  +500 分 · 修复 15 · 补弹':'任务未完成 · 继续出击'
      emit('mission-end',{id:m.id,result})
    }else S.intermission='第 '+S.wave+' 波完成 · 下一波即将抵达'
    nextWave=3
    actors=actors.filter(a=>!a.hostile&&!a.missionUnit)
    effects=effects.filter(e=>!isRound(e)&&e.kind!=='laser-warn')
    S.threat=null;S.ew=false;S.relay=false
    emit('clear',{wave:S.wave})
  }
  function checkWave(){
    const empty=liveCount()===0
    if(['escort','fleet','supply','evac'].includes(S.mission?.id)&&!actors.some(a=>a.priority&&!a.hostile&&!a.dead))S.mission.failed=true
    const result=S.mission?outcome(S.mission,empty):empty||S.waveKills>=S.quota?'won':null
    if(result)finishWave(result)
    return !!result
  }
  function friendly(type,pos,options={}){
    const a={...pos,type,model:type,id:sequence++,yaw:scene.telemetry.yaw,roll:0,pitch:0,hostile:false,
      hp:100,shield:0,age:0,shot:1,scale:1,missionUnit:true,...options}
    a.maxHp=a.hp;actors.push(a);return a
  }
  function missionWave(m,p){
    const point=(d,off=0)=>({...atDistance(p,p.yaw+off,d),z:p.z})
    const enemy=(type,bearing,distance,flags={})=>{
      const a=spawn(type,{bearing:p.yaw+bearing,distance})
      if(a)actors.push(Object.assign(a,flags))
      return a
    }
    const guard={priority:true,protected:true}
    if(m.id==='escort'){
      friendly('cargo',point(130,.25),{...guard,hp:95,speed:46})
      m.length=1100;m.travel=0
    }
    if(m.id==='fleet'){
      const pos=seaPos(p,240,p.yaw,ENEMIES.carrier)
      if(!pos)return false
      friendly('carrier',pos,{...guard,marine:true,hp:180,water:[65,24],height:31,hitRadius:61,yaw:pos.yaw})
      enemy('bomber',.35,375,{raider:true})
    }
    if(m.id==='escort'||m.id==='fleet'){
      for(const s of [-1,1])enemy('fighter',s*1.15,320,{raider:true})
    }
    if(m.id==='supply'){
      const pos=point(420,-.46)
      friendly('drop',pos,{priority:true})
      enemy('cargo',.39,605,{racer:true})
    }
    if(m.id==='evac'){
      S.hp=Math.min(55,S.hp);S.parts.engine=15
      friendly('rescue',point(760,.95),{priority:true})
    }
    if(m.id==='battle'){
      m.count=12
      for(const side of [-1,1]){
        for(let i=0;i<3;i++)friendly('ally',point(55+i*38,side*.62),{squad:true,hp:42,scale:.8})
        for(let i=0;i<6;i++)enemy(['command','fighter','heli','fighter','stealth','fighter'][i],side*(.45+.06*i),360+i*32)
      }
      return true
    }
    for(let i=0;i<(m.count||0);i++){
      const a=enemy(m.type,i?-.65:.24,295+i*70,{priority:true,rocket:7+i*3})
      if(!a)return false
      if(m.id==='ace')Object.assign(a,{ace:true,name:'幽影王牌',hp:32,maxHp:32,shot:1,sam:2})
    }
    return true
  }
  function supply(text,hp){
    S.hp=Math.min(PLAYER_MAX_HP,S.hp+hp);S.ammo=stats.ammoMax;S.heat=0;S.hot=false
    emit('support',{text})
  }
  function tickOperations(dt,p){
    const m=S.mission
    if(nextWave)return
    const objectiveUnit=actors.find(a=>a.priority&&!a.hostile)
    if(m){
      m.remaining=Math.max(0,m.remaining-dt)
      if(m.id==='battle'){
        m.detail=S.waveKills+'/'+m.count
        m.completed=S.waveKills>=m.count||!liveCount()
      }
      if(m.id==='escort'||m.id==='fleet'){
        if(!objectiveUnit||objectiveUnit.dead)m.failed=true
        else {
          const a=objectiveUnit
          if(m.id==='escort'){
            m.travel=Math.min(m.length,m.travel+dt*a.speed)
            Object.assign(a,atDistance(a,a.yaw,a.speed*dt));a.z=Math.max(a.z,scene.groundAt(a.x,a.y)+25)
            m.completed=m.travel>=m.length
          }else m.completed=m.remaining<=0
          m.detail=Math.ceil(a.hp)+' HP'+(m.travel?' · '+Math.ceil(m.length-m.travel)+'m':'')
        }
      }
      if(m.id==='supply'||m.id==='evac'){
        const a=objectiveUnit
        if(!a){m.failed=true;return}
        a.z=Math.max(a.z,scene.groundAt(a.x,a.y)+20)
        const d=horizontal(p,a),racer=actors.find(a=>a.racer&&!a.dead)
        m.detail=Math.ceil(d)+'m'
        m.completed=d<80
        if(m.completed){
          if(m.id==='evac')S.parts={}
          supply(m.id==='evac'?'抵达救援区 · 机体修复':'空投回收 · 补给完成',25)
        }else if(racer&&horizontal(racer,a)<65)m.failed=true
      }
    }
    for(const a of actors){
      if(a.hostile||a.dead||!a.missionUnit)continue
      a.age+=dt
      if(a.service){
        if(a.type==='tanker')Object.assign(a,atDistance(a,a.yaw,dt*38))
        if(horizontal(p,a)<100){
          if(a.type==='rescue'){S.parts={};supply('救援到达 · 修复 25',25)}
          else{S.boostSupply=12;supply('加油完成 · 12 秒加速',0)}
          a.dead=true
        }else if(a.age>=20)a.dead=true
        else if(a.type==='rescue'){
          a.yaw=bearingTo(a,p);Object.assign(a,atDistance(a,a.yaw,57*dt))
          a.z=Math.max(scene.groundAt(a.x,a.y)+22,a.z+(p.z-a.z)*dt)
        }
      }
      if(a.squad||a.marine){
        const t=nearest(a,1100)
        if(!t)continue
        if(a.squad){
          a.yaw=bearingTo(a,t)
          Object.assign(a,atDistance(a,a.yaw,Math.min(75*dt,Math.max(0,horizontal(a,t)-90))))
          a.z=Math.max(scene.groundAt(a.x,a.y)+20,a.z+(t.z-a.z)*dt)
        }
        a.shot-=dt
        if(a.shot<=0&&horizontal(a,t)<390){
          projectile({...a,z:a.z+(a.marine?20:0)},t,{damage:1})
          a.shot=a.marine?.45:.68
        }
      }
    }
  }
  function makeWave(){
    const p=scene.telemetry,count=desiredCount(),offset=S.wave*.31,spread=Math.PI*2/count
    if(solo()){
      for(const a of ownedWings())actors.push(Object.assign(a,wingPosition(p,a.slot)))
    }
    S.waveKills=0;S.quota=Math.min(12,S.wave+3);S.mission=objective(S.wave);S.intermission=''
    if(solo())actors=actors.filter(a=>a.type!=='ally'&&a.type!=='support')
    if(S.mission&&!missionWave(S.mission,p)){
      // A landless map or a completely dry map cannot host a base or a carrier.
      actors=actors.filter(a=>!a.hostile&&!a.missionUnit)
      S.mission=objective(40);missionWave(S.mission,p)
    }
    const m=S.mission
    if(!m&&S.wave%3===0){
      const type=S.wave%6===0?'rescue':'tanker'
      friendly(type,{...atDistance(p,p.yaw+.17,345),z:p.z},{service:true,priority:true})
      emit('support',{text:type==='tanker'?'前方加油机 · 接近补给':'前方救援机 · 接近维修'})
    }
    const limit=!m?count:m.id==='ace'?1:m.id==='battle'?12:Math.min(9,count)
    for(let i=liveCount();i<limit;i++){
      const patrol=S.wave>1&&i%4===1
      const a=m?spawn(i%4===0?'fast':'fighter',{bearing:p.yaw+offset+i*spread,distance:315+i*20}):nextHostile(p.yaw+offset+i*spread+(i%2?.08:-.08),patrol?390:185+(i*43%4)*27,patrol)
      actors.push(a)
    }
    if(!m)introduceEnemies()
    nextWave=0;reinforce=8;emit('wave',{wave:S.wave,level:S.level})
  }
  function reinforcements(dt){
    reinforce-=dt
    if(reinforce>0)return
    reinforce=Math.max(2.5,8/enemyGrowth(S.level,S.elapsed).cadence)
    introduceEnemies()
    if(liveCount()<desiredCount())actors.push(nextHostile(undefined,345+(sequence%4)*35,sequence%3===1))
  }
  function start(drill){
    runId++
    actors=[];effects=[];ranks={};stats=deriveStats();timers={};sequence=0;offers=[];pending=0;refreshes=0;wingSlots=[];nextWave=0;unintroduced=new Set();manualFire=false
    jammer=null;suppressed.clear();warningClock=0
    const training=missions.findIndex(m=>m.id===drill)
    if(training>=0){ranks={missile:1,secondary:1,armor:1,wingman:1};rebuildStats()}
    S={drill:training>=0,boostSupply:0,heat:0,hot:false,wingMode:0,parts:{},threat:null,missionsWon:0,ew:false,relay:false,active:true,over:false,revived:false,hp:PLAYER_MAX_HP,shield:0,score:0,kills:0,wave:training<0?1:5*(training+1),level:1,xp:0,elapsed:0,firing:false,shotClock:0,ammo:60,recovery:0,grace:1.8,cloak:0}
    scene.release?.();scene.restart?.();makeWave();sync()
  }
  function stop(){save();S.active=false;S.over=false;S.firing=false;S.threat=null;S.parts={};S.mission=null;S.intermission='';S.ew=false;S.relay=false;actors=[];effects=[];offers=[];pending=0;refreshes=0;wingSlots=[];jammer=null;suppressed.clear();rebuildStats();sync()}
  function revive(expectedRun){
    if(!S.active||!S.over||S.revived||expectedRun!==runId)return false
    S.revived=true;S.over=false;S.hp=PLAYER_MAX_HP*.5;S.ammo=stats.ammoMax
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
      const type=TYPES_BY_STRENGTH[S.level-1]
      if(type)unintroduced.add(type)
    }
    offer()
  }
  function chooseUpgrade(id){
    if(!offers.includes(id)||!S.active||S.over)return false
    ranks[id]=(ranks[id]||0)+1;rebuildStats();pending--;offers=[]
    updateInterference(scene.telemetry)
    if(id==='shield')S.shield=Math.min(ranks.shield*30,S.shield+30)
    if(['missile','flare','drone','ground','cloak','secondary','laser'].includes(id))timers[id]=Math.min(timers[id]??1,1)
    if(id==='shield')for(const ally of ownedWings())ally.shield+=30*WING_SHARE
    for(const a of actors)if(a.hostile&&a.grade<S.level)a.grade=S.level
    emit('chosen',{id,rank:ranks[id]})
    if(!pending&&!nextWave&&!checkWave()){
      if(!S.mission){
        introduceEnemies()
        for(let i=liveCount();i<desiredCount();i++)actors.push(nextHostile(undefined,undefined,i%4===1))
      }
    }
    offer();sync();return true
  }
  function damage(amount,from){
    if(!S.active||S.over||offers.length||S.grace>0)return false
    const absorbed=Math.min(shieldAvailable(),amount);S.shield-=absorbed;S.hp=Math.max(0,S.hp-(amount-absorbed)*(S.hp<=50?1-stats.armor:1));S.recovery=0;S.grace=.45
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
    if(!credit){sound('explosion',a,.8);return}
    if(a.type==='cargo')supply('运输机击破 · 修复 15 并补弹',15)
    S.waveKills++;if(a.priority&&S.mission)S.mission.kills++
    S.kills++;S.score+=Math.round(a.xp*10*(1+.06*(a.grade-1)));S.hp=Math.min(PLAYER_MAX_HP,S.hp+stats.killHeal);save()
    const xp=Math.round(a.xp*(1+.12*(a.grade-1)))
    emit('kill',{score:S.score,kills:S.kills,name:a.name,xp,source:a,heavy:!!(a.ground||a.marine)});awardXP(xp)
  }
  function hit(a,amount,canCrit=true){if(a.dead)return;const critical=canCrit&&random()<stats.critChance;a.hp-=amount*(critical?stats.critMultiplier:1);blast(a,critical?4:2);if(a.hp<=0)kill(a);else sound('impact',a,critical?.8:.55)}
  function allyDamage(ally,amount){
    if(!ally||ally.dead)return
    const absorbed=Math.min(stats.shieldMax>0?ally.shield:0,amount);ally.shield-=absorbed;ally.recovery=0
    ally.hp=Math.max(0,ally.hp-(amount-absorbed))
    if(ally.hp<=0&&ally.missionUnit){
      ally.dead=true;blast(ally,14)
      if(ally.protected&&S.mission)S.mission.failed=true
      return
    }
    if(ally.hp<=0){ally.dead=true;blast(ally,9);wingSlots[ally.slot].revive=stats.wingRevive;emit('support',{text:`僚机 ${ally.slot+1} 被击落 / 正在重建`})}
  }
  const hitCenter=a=>({...a,z:a.z+(a.height??0)*.4})
  const bearingTo=(from,to)=>Math.atan2(to.x-from.x,from.y-to.y)
  function nearest(p,range=stats.autoRange,cone=Math.PI){
    let target=null,best=range
    for(const a of actors){if(!isHostile(a)||a.submerged||a.masked||a.hp<=0)continue;const d=dist(p,hitCenter(a)),bearing=bearingTo(p,a);if(d<best&&Math.abs(angle(bearing-p.yaw))<=cone){target=a;best=d}}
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
    effects.push({kind,enemy,damage,target,homing,playerTarget:enemy&&!target?.type,speed,yaw,pitch,x:p.x+ox*off,y:p.y+oy*off,z:p.z+oz*off,px:p.x+ox*off,py:p.y+oy*off,pz:p.z+oz*off,vx:ox*speed,vy:oy*speed,vz:oz*speed,life,maxLife:life,range,canCrit,guidanceDelay})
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
      if(segment(p,from,end)<8)damage(damageAmount,from)
      for(const ally of livingWings())if(segment(ally,from,end)<9)allyDamage(ally,damageAmount)
    }else{
      let first=null,nearestDistance=Infinity
      for(const a of actors)if(isHostile(a)&&!a.submerged){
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
    for(let i=0;!solo()&&i<stats.wingCount;i++){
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
    periodic('missile',stats.missileInterval,()=>{const t=nearest(p);if(!t)return false;projectile(p,t,{kind:'missile',speed:190,damage:stats.missileDamage,life:7});sound('missile-launch',p)})
    periodic('secondary',stats.secondaryInterval,()=>{const t=nearest(p);if(!t)return false;projectile(p,t,{damage:stats.damage*stats.secondaryDamage,speed:490});sound('wing-shot',p,.62)})
    periodic('laser',stats.laserInterval,()=>{
      const range=stats.cannonRange+85,t=nearest(p,range,stats.cannonCone)
      if(!t)return false
      fireLaser({x:p.x,y:p.y,z:p.z},beamEndpoint(p,hitCenter(t),range),false,stats.laserDamage,p)
    })
    periodic('drone',stats.droneInterval,()=>{const t=nearest(p);if(!t)return false;projectile({...p,x:p.x+3},t,{kind:'drone',speed:130,damage:stats.droneDamage,life:9});sound('drone-launch',p)})
    periodic('flare',stats.flareInterval,()=>{for(const e of effects)if(e.enemy&&isRound(e))e.life=0;for(const a of actors)if(a.hostile&&a.type==='drone'&&!a.dead){blast(a,8);a.dead=true}blast(p,90,'flare');emit('ability',{cue:'flare',text:'干扰弹 / 敌方弹幕已清空'})})
    periodic('cloak',stats.cloakInterval,()=>{S.cloak=stats.cloakDuration;emit('ability',{cue:'cloak',text:'光学隐形 / 敌人失去锁定'})})
    if(!solo())periodic('ground',stats.groundInterval,()=>{const pos=landPos(p,70);if(!pos)return false;actors.push({...pos,type:'support',model:'support',ground:true,hostile:false,yaw:p.yaw,life:stats.groundDuration,shot:0,hp:1,maxHp:1});emit('support',{text:'地面支援已部署'})})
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
    if(liveCount()>=MAX_ENEMIES||aircraft.filter(jet=>jet.sourceId===a.id&&isHostile(jet)).length>=a.capacity)return
    const fighter=spawn('fighter',{bearing:a.yaw+(a.id%2?.65:-.65),distance:a.hitRadius+18,source:a})
    if(fighter){a.launchClock=a.launch;actors.push(fighter);aircraft.push(fighter)}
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
    if((mode==='barrage'||mode==='combined')&&a.rocket<=0){
      const before=enemyRounds
      const count=Math.min(9,3+growth.volley),range=420+35*(growth.detection-1)
      if(enemyRounds<MAX_ENEMY_ROUNDS)sound('missile-launch',muzzle,.85)
      for(let i=0;i<count;i++)projectile(muzzle,target,{enemy:true,kind:'missile',homing:false,speed:150*growth.projectile,damage:6,range,life:6,offset:(i-(count-1)/2)*.15})
      if(a.priority&&a.type==='bomber'&&S.mission&&enemyRounds>before)S.mission.salvos++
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
    const speed=a.speed*growth.move*(a.ace&&a.age%6<1.6?1.8:1)
    if(a.marine){
      a.yaw+=Math.sin(a.age*.14+a.id)*dt*.13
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
      if(a.type==='drone'){damage(a.contact,a);kill(a,false);return}
    }else{
      if(p.z<a.z-5||p.z>a.z+a.height)return
      if(a.marine){
        const dx=p.x-a.x,dy=p.y-a.y,sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
        const [length,width]=a.water
        if(((dx*sn-dy*cs)/length)**2+((dx*cs+dy*sn)/width)**2>=1)return
      }else if(horizontal(p,a)>=a.hitRadius)return
    }
    const got=damage(a.contact,a);a.collision=1
    if(got&&air(a))hit(a,2,false)
  }
  function stepHostiles(dt,p){
    const groups=actors.filter(isHostile),aircraft=groups.filter(air)
    S.detected=false;S.locked=false
    const relay=groups.find(a=>a.relay),command=groups.find(a=>a.command)
    const asset=actors.find(a=>a.protected&&!a.dead)
    const drop=actors.find(a=>a.type==='drop')
    const visibility=weather==='fog'?.62:weather==='storm'?.85:1
    const target=cloaked()?(livingWings()[0]||null):p
    for(const a of groups){
      if(a.dead||S.over||offers.length)continue
      if(!a.priority&&(a.zone||a.ground)&&horizontal(p,a.zone??a)>1750){a.dead=true;continue}
      if(!a.priority&&!a.raider&&!a.racer&&!a.zone&&!a.ground&&horizontal(p,a)>(a.marine?1500:1050)){
        const found=spawn(a.type,{replacing:a})
        if(found)Object.assign(a,found,{id:a.id,hp:a.hp,maxHp:a.maxHp,sourceId:a.sourceId,launchClock:a.launchClock,beam:null})
        continue
      }
      a.age+=dt
      for(const clock of ['shot','sam','rocket','laserClock'])a[clock]=(a[clock]??0)-dt
      a.collision=Math.max(0,a.collision-dt)
      const growth=enemyGrowth(a.grade,S.elapsed)
      if(command&&command!==a&&!command.dead&&horizontal(command,a)<command.command){growth.move*=1.15;growth.cadence*=1.3}
      if(a.ace)growth.cadence*=1.5
      if(a.racer&&drop){
        a.yaw=bearingTo(a,drop);Object.assign(a,atDistance(a,a.yaw,dt*34));continue
      }
      const linked=relay&&!relay.dead&&relay!==a&&horizontal(a,relay)<relay.relay
      const inZone=linked||!a.zone||horizontal(p,a.zone)<=a.zone.radius
      const acquired=a.raider&&asset?asset:inZone&&(!a.occluded||linked)?target:null
      moveEnemy(a,acquired,p,growth,dt,aircraft)
      a.submerged=a.type==='sub'&&a.age%14>=6
      if(a.submerged)continue
      a.occluded=!clearSight(scene,p,hitCenter(a))
      a.masked=dist(a,p)>Math.max(700,stats.radarRange)*visibility*altitudeFactor(p)||a.occluded
      serviceSquad(a,dt,aircraft)
      const range=(a.marine?620:a.ground?575:335)*growth.detection*(linked?1.3:1)*visibility
      const aim=acquired&&dist(a,acquired)<range&&a.type!=='drone'&&clearSight(scene,hitCenter(a),acquired)?acquired:null
      if(aim===p){
        S.detected=true
        if((a.damage||a.missiles||a.laser)&&(a.marine||a.ground||Math.abs(angle(bearingTo(a,p)-a.yaw))<.4))S.locked=true
      }
      const muzzle={...a,z:a.z+(a.muzzle??0)}
      enemyLaser(a,muzzle,aim,p,growth,dt)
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
    lightning=Math.max(0,lightning-dt);S.boostSupply=Math.max(0,S.boostSupply-dt)
    S.heat=Math.max(0,S.heat-dt*(S.hot?34:S.firing?4:24))
    if(S.hot&&S.heat<=35)S.hot=false
    for(const part in S.parts){
      S.parts[part]-=dt*(1+Math.min(1,stats.regen*.5))
      if(S.parts[part]<=0)delete S.parts[part]
    }
    for(const key of ['grace','cloak'])S[key]=Math.max(0,S[key]-dt)
    S.shotClock=Math.max(-dt,S.shotClock-dt);S.ammo=Math.min(stats.ammoMax,S.ammo+stats.ammoRegen*dt);S.hp=Math.min(PLAYER_MAX_HP,S.hp+stats.regen*dt)
    if(S.recovery>=6&&stats.shieldMax>0)S.shield=Math.min(stats.shieldMax,S.shield+stats.shieldRegen*dt)
    const cannonTarget=updateFiring()
    if(S.firing&&S.shotClock<=0&&S.ammo>=1){projectile(p,cannonTarget,{speed:430+p.speed*.15});S.ammo--;S.heat=Math.min(100,S.heat+2.4);S.hot=S.heat>=100;S.shotClock+=(S.parts.nose?1.25:1)/stats.fireRate;emit('shot')}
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
      if(e.enemy){if(segment(p,prev,e)<r){damage(e.damage,{x:p.x-e.vx,y:p.y-e.vy});e.life=0;blast(e,e.kind==='missile'?13:3)}else{const ally=actors.find(a=>!a.dead&&(a.type==='ally'||a.protected)&&segment(a,prev,e)<(a.marine?42:a.protected?17:10));if(ally){allyDamage(ally,e.damage);e.life=0;blast(e,e.kind==='missile'?13:3)}}}
      else for(const a of actors)if(isHostile(a)&&!a.submerged&&segment(hitCenter(a),prev,e)<(a.hitRadius??r+2)){hit(a,e.damage,e.canCrit!==false);e.life=0;if(e.kind!=='bullet')blast(e,16);break}
      if(e.life>0&&e.range<=1e-6){e.life=0;blast(e,17);emit('detonate',{kind:e.kind,reason:'range',x:e.x,y:e.y,z:e.z})}
      if(S.over||offers.length)break
    }
    actors=actors.filter(a=>!a.dead);effects=effects.filter(e=>e.life>0)
    if(!S.over&&!offers.length){
      if(nextWave||checkWave()){
        nextWave-=dt
        if(nextWave<=0){S.wave++;makeWave()}
      }else if(!S.mission)reinforcements(dt)
    }
    instruments(dt,p);sync()
  }
  S={active:false,over:false,hp:PLAYER_MAX_HP,shield:0,score:0,kills:0,wave:1,level:1,xp:0,elapsed:0,ammo:60,cloak:0}
  return{start,stop,step,damage,chooseUpgrade,refreshUpgrades,awardXP,revive,
    setWeather(id,flash=false){weather=id;if(flash)lightning=.75},
    cycleWing(){if(S.active&&!S.over&&!offers.length)S.wingMode=(S.wingMode+1)%wingModes.length},
    get runId(){return runId},
    setFiring(v){manualFire=!!v;updateFiring()},
    get state(){const wings=livingWings(),waiting=wingSlots.filter(s=>!s.actor||s.actor.dead).map(s=>Math.max(0,s.revive));return{...S,parts:{...S.parts},mission:S.mission?{...S.mission}:null,radarRange:Math.round(stats.radarRange*altitudeFactor(scene.telemetry)*(weather==='fog'?.65:1)*(S.ew?.55:1)),shield:shieldAvailable(),cloak:cloaked()?S.cloak:0,jammed:!!jammer,suppressed:[...suppressed],best,enemies:actors.filter(a=>a.hostile&&!a.dead).length,selecting:offers.length>0,choices:offers.map(id=>({...upgradeById[id],rank:(ranks[id]||0)+1})),pending,refreshesRemaining:offers.length?refreshes:0,ranks:{...ranks},stats:{...stats},xpNext:xpRequired(S.level),timers:{...timers},ally:wings[0]?{hp:wings[0].hp,maxHp:wings[0].maxHp}:null,allies:wingSlots.map((s,i)=>({slot:i,hp:s.actor&&!s.actor.dead?s.actor.hp:0,maxHp:stats.wingHp,revive:Math.max(0,s.revive)})),allyRevive:waiting.length?Math.min(...waiting):0,unlocked:unlockedTypes(S.level)}},
    get targets(){return actors},get effects(){return effects},
  }
}
