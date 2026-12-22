async()=>{
 const {planes,regions,evolutions,facilities,scores}=await import('./src/campaign.js')
 const {drawStudy}=await import('./src/upgrade-preview.js')
 const {UPGRADES,upgradeById}=await import('./src/upgrades.js')
 const {createScene,DEFAULT_PARAMS}=await import('./src/scene.js')
 const {createCombat}=await import('./src/combat.js')
 const items=[],canvas=document.createElement('canvas')
 canvas.width=336;canvas.height=200
 function card(code,group,title,kind,rule,art,model,evo,links=''){
   const views={}
   for(const view of ['top','side','iso']){
     drawStudy(canvas,'ref'+code,model,evo,view)
     views[view]=canvas.toDataURL()
   }
   items.push({code,group,title,kind,rule,art,pic:'ref'+code,source:'campaign.js / '+code,links,views})
 }
 const num=(prefix,i)=>prefix+String(i+1).padStart(2,'0')
 for(const a of planes)card(num('P',a.id),'可驾驶战机',a.code+' '+a.name,a.role,a.hp+' HP · '+Math.round(a.speed*100)+'% 航速 · '+a.perk,'解锁条件　'+a.unlock,a.id)
 const link=k=>num('G',UPGRADES.findIndex(u=>u.id===k))
 evolutions.forEach((e,i)=>card(num('Q',i),'武器进化',e.name,e.style+'流',upgradeById[e.a].name+' ＋ '+upgradeById[e.b].name+'，各 1 级',e.desc,0,e,link(e.a)+' '+link(e.b)))
 card('H01','总基地设施','主指挥中心','核心','轻松 1200 · 标准 1800 · 挑战 2400','首领与指挥中心共用生命值，摧毁即获胜。','core')
 facilities.forEach((f,i)=>card(num('H',i+1),'总基地设施',f.name,f.hp+' HP',f.desc,'G 选择目标，T 快速切换。摧毁后留下燃烧的残骸。',i<2?'strip':f.key))
 card('H11','总基地设施','弹坑与废墟','战损','被摧毁的设施本局无法复原。','战斗时叠加黑烟、火苗与余烬。','wreck')
 for(const a of regions){
   const i=a.id
   card(num('B',i),'首领',a.boss,'三阶段',a.attack,'核心生命低于或等于 66% 和 33% 时转阶段。','boss'+i,null,num('Z',i)+' '+num('J',i))
   items.push({code:num('J',i),group:'声音',kind:'首领配乐',title:a.boss,rule:a.name+' · 试听三阶段变奏',art:'',source:'flight-audio.js / boss'+i+'-music',values:{score:scores[i],stage:i},links:num('B',i)})
 }
 const w=480,h=288
 canvas.width=w;canvas.height=h
 const scene=createScene({...DEFAULT_PARAMS,view:'chase',intro:false,altitude:110,jetScale:.6,flameStyle:'pixel',followPointer:false})
 scene.resize(w,h)
 const c=createCombat(scene,()=>{},()=>.22,{autoFire:false})
 for(const a of regions){
   const i=a.id
   c.start('easy',i,i)
   for(let n=0;n<33;n++){scene.step(.02);c.step(.02)}
   canvas.getContext('2d').putImageData(new ImageData(scene.render(),w,h),0,0)
   items.push({code:num('Z',i),group:'作战地图',title:a.name,kind:a.boss,rule:a.climate,art:a.attack,pic:'zone'+i,source:'scene.js / '+a.key,links:num('B',i)+' '+num('P',i),png:canvas.toDataURL()})
   c.stop()
 }
 return items
}
