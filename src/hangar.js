import {skills} from './specials.js'
import {planes,regions,evolutions,facilities} from './campaign.js'
import {upgradeById} from './upgrades.js?v=4.0.0'
import {drawStudy} from './upgrade-preview.js?v=4.0.0'
const $=id=>document.getElementById(id)
export function hangar(combat,start,clear){
 const modal=$('briefing'),grid=$('roster'),detail=$('brief-detail'),nav=$('section-nav')
 let kit=null,plane=0,map=0,trial=false,badges=new Set([0]),wins=new Set(),tab=0,selection=0
 try{
   const a=JSON.parse(localStorage.getItem('island-aces-28'))
   if(a){badges=new Set([0,...a.badges]);wins=new Set(a.wins);trial=a.trial!==false;plane=planes[a.plane]?.id||0;map=regions[a.map]?.id||0}
 }catch{}
 let officer={xp:0,sorties:0,mastery:Array(8).fill(0),zones:[0],alt:[],last:''}
 try{Object.assign(officer,JSON.parse(localStorage.getItem('aces-officer-4'))||{})}catch{}
 for(const i of wins)if(!officer.zones.includes(i))officer.zones.push(i)
 if(!trial&&!officer.zones.includes(map))map=0
 const rank=()=>Math.min(8,Math.floor(Math.sqrt(officer.xp/120)))
 const skill=i=>Math.min(30,1+Math.floor(officer.mastery[i]/100))
 const persist=()=>{try{localStorage.setItem('aces-officer-4',JSON.stringify(officer));localStorage.setItem('island-aces-28',JSON.stringify({plane,map,trial,badges:[...badges],wins:[...wins]}))}catch{}}
 if(!trial&&!badges.has(plane))plane=0
 function record(id){
   if(!id?.token)return ''
   const s=id,repeat=s.token===officer.last
   if(repeat&&(!s.won||officer.wonLast))return ''
   officer.last=s.token;officer.wonLast=s.won
   if(!repeat)officer.sorties++
   const points=(repeat?0:50+Math.min(150,s.kills*3))+(s.won?130:0)
   officer.xp+=points;officer.mastery[s.plane]+=points
   let msg='功勋 +'+points+'　'+planes[s.plane].name+' Lv.'+skill(s.plane)
   const next=planes.find(p=>!badges.has(p.id))
   if(next&&!repeat){badges.add(next.id);msg+='　解锁 '+next.name}
   if(s.won){
     wins.add(s.region)
     const routes=[[1,2],[4],[3],[5],[5],[6],[7],[]]
     const z=[...routes[s.region],0,1,2,4,3,5,6,7].find(i=>!officer.zones.includes(i)&&(i!==5||officer.zones.includes(3)&&officer.zones.includes(4))&&(i<6||officer.zones.includes(i-1)))
     if(z!==undefined){officer.zones.push(z);msg+='　开放 '+regions[z].name}
   }
   persist();return msg
 }
 function close(){
   modal.hidden=true;clear();$('flight').focus({preventScroll:true})
 }
 function show(t=0){
   if(combat.state.selecting||combat.state.over)return
   clear();tab=t;modal.hidden=false
   selection=t===0?plane:t===1?map:0
   render()
 }
 function render(){
   const active=combat.state.active,s=combat.state
   $('brief-title').textContent=active?'战术面板':'出击准备'
   $('try-all').checked=trial;$('brief-trial').hidden=active
   $('brief-difficulty').hidden=active;$('brief-difficulty').value=$('difficulty').value
   $('brief-summary').textContent=planes[plane].code+' '+planes[plane].name+'  /  '+regions[map].name
   const tabs=active?[[3,'攻击目标'],[2,'武器进化']]:[[0,'战机机库'],[1,'作战地图'],[2,'武器进化']]
   nav.replaceChildren()
   for(const [i,name] of tabs){
    const b=document.createElement('button');b.textContent=name;b.classList.toggle('picked',i===tab);b.dataset.panel=i
    b.onclick=()=>show(i);nav.append(b)
   }
   let options
   if(tab===0)options=planes.map(a=>({label:a.name,sub:a.role,code:a.code,model:a.id,status:badges.has(a.id)?'已解锁':trial?'试驾':'锁定',
     info:a.perk+'　/　Lv.3 Q '+skills[a.id].name+' · '+skills[a.id].detail,meta:'HP '+a.hp+'　航速 '+Math.round(a.speed*100)+'%',detail:'完成一局解锁下一架战机 · 熟练度 Lv.'+skill(a.id)}))
   if(tab===1)options=regions.map(a=>({label:a.name,sub:a.boss,code:'ZONE 0'+(a.id+1),status:wins.has(a.id)?'已征服':officer.zones.includes(a.id)?'已开放':trial?'自由选图':'胜利解锁',model:'boss'+a.id,
    info:a.climate,meta:a.boss,detail:a.attack,color:a.water}))
   if(tab===2)options=evolutions.map((e,i)=>({label:e.name,sub:e.style+'流',code:'EVO 0'+(i+1),status:active?(s.evolved.includes(e.key)?'已进化':(s.ranks[e.a]?1:0)+(s.ranks[e.b]?1:0)+' / 2'):'',model:plane,evo:e,info:e.desc,
    meta:upgradeById[e.a].name+' ＋ '+upgradeById[e.b].name,detail:'两件装备各获得 1 级即自动进化。受干扰时组合暂时失效。'}))
   if(tab===3){
    options=[{label:'自动索敌',sub:'最近目标',code:'AUTO',model:plane,info:'面向目标，进入射程后自动开火。',meta:'自动选择最近的敌人',id:'auto',detail:'选定目标不在射界时，仍可攻击其他单位。'}]
    for(const a of combat.installations){
     const f=facilities.find(o=>o.key===a.targetId)
     options.push({label:f?.name||(a.type==='hq'?'主指挥中心':a.name),sub:a.dead?'已摧毁':Math.ceil(a.hp)+' / '+a.maxHp,model:a.model,id:a.targetId,dead:a.dead,
      status:s.target===a.targetId?'当前目标':'',code:a.type==='boss'?'BOSS':a.targetId.toUpperCase(),meta:a.dead?'已失去功能':'耐久 '+Math.ceil(a.hp)+' / '+a.maxHp,
      info:a.result||f?.desc||'指挥中心与首领共享核心生命。任意一方耗尽血量即胜利。',detail:'金箭头引导接近，青色标记为选定目标。可按 T 快速切换。'})
    }
    selection=Math.max(0,options.findIndex(a=>a.id===s.target))
   }
   const label=tab===0?'已解锁 '+badges.size+' / 8':tab===1?'已征服 '+wins.size+' / 8':tab===2?'组合进化 '+String(evolutions.length).padStart(2,'0'):'战术暂停'
   $('brief-count').textContent=label
   function pick(i){
    const a=options[i];selection=i
    if(tab===0&&(trial||badges.has(i)))plane=i
    if(tab===1&&(trial||officer.zones.includes(i)))map=i
    if(tab===3&&!a.dead)combat.focus(a.id)
    persist()
    $('brief-summary').textContent=planes[plane].code+' '+planes[plane].name+'  /  '+regions[map].name
    const btn=$('trial-kit')
    btn.hidden=active||!trial||tab!==2&&!kit
    btn.textContent=kit&&(kit===a.evo||!a.evo)?'卸下 '+kit.name:'试装本组'
    btn.onclick=()=>{kit=kit===a.evo||!a.evo?null:a.evo;pick(i)}
    if(kit&&tab===2)$('brief-summary').textContent='已试装 '+kit.name
    detail.innerHTML='<small>'+a.code+'　/　'+(a.status||a.sub)+'</small><canvas width="248" height="142"></canvas><strong>'+a.label+'</strong><b>'+a.meta+'</b><p>'+a.info+'</p><p>'+a.detail+'</p>'
    drawStudy(detail.querySelector('canvas'),'study'+a.model+(a.evo?.key||''),a.model,a.evo)
    for(const [j,b] of Array.from(grid.children).entries()){
      b.classList.toggle('chosen',j===i)
      if(tab===3)b.querySelector('i').textContent=options[j].id===combat.state.target?'当前目标':''
    }
    $('brief-go').disabled=!trial&&(tab===0&&!badges.has(i)||tab===1&&!officer.zones.includes(i))
    $('brief-go').textContent=active?'继续作战 ▶':tab===0?'选择地图 →':'立即出击 ▶'
   }
   grid.replaceChildren()
   for(const [i,a] of options.entries()){
    const b=document.createElement('button');b.className='slot';b.dataset.index=i
    if(a.id)b.dataset.target=a.id
    b.innerHTML='<small>'+a.code+'<i>'+a.status+'</i></small><canvas width="150" height="96"></canvas><strong>'+a.label+'</strong><span>'+a.sub+'</span>'
    if(a.color)b.style.setProperty('--tone','#'+a.color)
    if(a.dead)b.classList.add('scrap')
    b.onclick=()=>pick(i)
    grid.append(b)
    drawStudy(b.querySelector('canvas'),'study'+a.model+(a.evo?.key||''),a.model,a.evo)
   }
   grid.scrollTop=0;pick(selection)
   grid.children[selection]?.scrollIntoView({block:'nearest'})
 }
 $('brief-go').onclick=()=>{if(combat.state.active){close();return}if(tab===0){show(1);return}close();start()}
 $('brief-back').onclick=close
 $('try-all').onchange=e=>{trial=e.target.checked;if(!trial){kit=null;if(!officer.zones.includes(map))map=0}if(!trial&&!badges.has(plane))plane=0;persist();show(0)}
 $('brief-difficulty').onchange=e=>{$('difficulty').value=e.target.value;$('difficulty').dispatchEvent(new Event('change'))}
 function cycle(){
   const s=combat.state
   if(!s.active||s.over||s.selecting)return
   const opts=['auto',...combat.installations.filter(a=>!a.dead).map(a=>a.targetId)]
   combat.focus(opts[(opts.indexOf(s.target)+1)%opts.length])
 }
 function cyclePlane(step){
   do{plane=(plane+step+planes.length)%planes.length}while(!trial&&!badges.has(plane))
   persist()
 }
 return {openMap:()=>show(1),officer,skill,rank,pilot(){return {level:skill(plane),alt:officer.alt.includes(plane),rank:rank()}},
 setAlt(){officer.alt=officer.alt.includes(plane)?officer.alt.filter(i=>i!==plane):[...officer.alt,plane];persist()},
 selectZone(i,free=false){trial=free;map=i;if(!trial){kit=null;if(!badges.has(plane))plane=0}persist()},
 cleared:i=>wins.has(i),cyclePlane,get wins(){return wins.size},get trial(){return trial},open:()=>show(combat.state.active?3:0),close,record,cycle,get kit(){return kit},get plane(){return plane},get map(){return map},get shown(){return !modal.hidden}}
}
