async()=>{
 const {planes,regions,evolutions,facilities,scores}=await import('./src/campaign.js')
 const {drawBuilding,drawStudy}=await import('./src/upgrade-preview.js')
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
 for(const a of planes)card(num('P',a.id),'可驾驶战机',a.code+' '+a.name,a.role,a.hp+' HP · '+Math.round(a.speed*100)+'% 航速 · '+a.perk,a.id?'每完成一局解锁一架战机。熟练度 5 / 10 / 15 / 20 / 30 级分别解锁涂装、备选技能、追击弹、精英机体和金翼。':'初始战机',a.id)
 const {skills}=await import('./src/specials.js')
 for(const a of skills){
   card(num('K',a.id),'主动技能',a.name,planes[a.id].name+' · '+a.cd+' 秒冷却',a.detail,a.part+' · 局内 3 级解锁，按 Q 或轻触释放。',a.model,null,num('P',a.id))
   items.at(-1).source='special-models.js · skill-effects.js'
 }
 const {goods:catalog}=await import('./src/front.js')
 const blue=[
   ['harbor','我方前线基地','双跑道、舰桥、加固机库和青色导航灯。','基地失守则本局失败。'],
   ['flak','岸防近防炮','双组三联装炮、环状转台和四角支撑。','80 金币，防空射程 460 米。'],
   ['frigate','苍潮护卫舰','舰艏主炮、分层舰桥、雷达桅和舰尾停机坪。','140 金币，防空射程 780 米。'],
   ['patrol','巡逻战机','蓝白后掠翼、双尾翼、翼下挂弹、双喷口。','每 24 秒一批，扩编可提高产量与在役上限。'],
   ['depot','前线维修站','白色装甲屋顶、青色维修十字与侧窗。','每级基地每秒修复 2 点，受击后 4 秒降至 0.5 点，本机每秒额外恢复 3 点，补给半径增加 45 米。'],
   ['bulwark','复合装甲墙','三段式防爆模块与加强肋。','每级基地耐久和当前生命增加 180，减伤增加 10%。'],
   ['control','联合火控塔','弧形相控阵、通信桅杆与天线。','每级守军伤害提高 25%，巡逻机生产周期缩短 3 秒。'],
   ['samBlue','长弓防空阵地','四联倾斜弹箱与青色回转台。','125 金币，11 电力。每 3 秒打击 880 米内的空中目标，与近防炮共用炮位。'],
   ['cruiser','破浪驱逐舰','前后舰炮、双排垂发井与盘状雷达。','215 金币，16 电力。专攻 1240 米内来袭舰艇，与护卫舰共用泊位。'],
   ['grid','潮汐发电站','双冷却塔、发光环和金色管线。','每级提供 20 电力。初始 64，满级 124。'],
   ['lancer','游隼拦截机','尖鼻、双尾翼、两对挂弹。','135 金币，10 电力。前出拦截来袭战机，损失后 28 秒补编。'],
   ['medic','白鹭抢修机','双涵道、白色舱体和维修十字。','115 金币，8 电力。飞往受损防御单位，每秒修复 5 点，损失后 32 秒补编。'],
   ['hammer','重锤轰炸机','长翼、四引擎、重型挂架和并排座舱。','185 金币，14 电力。发现敌营后携 8 枚重弹出击，返航或损失后 35 秒补编。']
 ]
 blue.forEach(([id,title,art,rule],i)=>{
    card(num('Y',i),'基地防御',title,'友军',id==='harbor'?rule:catalog.find(g=>g.id===id).info,art,id,null,'L03 L04')
    items.at(-1).source='blue-fleet.js / '+id
 })
 const {modelNames}=await import('./src/strategic-models.js')
 const {goods}=await import('./src/front.js')
 const {points}=await import('./src/theater.js')
 Object.entries(modelNames).forEach(([id,title],i)=>{
   const post=points.find(a=>a[0]===id),g=goods.find(a=>a.id===id)
   card(num('N',i),post?'战略据点':'基地防御',title,post?'中立':g?g.cost+' 金币 · '+g.power+' 电力':'友军',post?'260 米内占领，双方到场时争夺暂停。控制后，'+post[2]:g?.info||'由基地生产，接受地图指令。',post?'金色为中立，青色为己方，红色为敌军。夺回需先清除对方控制。':'B 查看建设，M 部署指令。',id,null,'L04')
   items.at(-1).source='strategic-models.js / '+id
 })
 const {services}=await import('./src/front.js')
 const {labs,costs,limit}=await import('./src/career.js')
 const {orders,stages}=await import('./src/theater.js')
 const allPrices=g=>Array.from({length:g.limit},(_,i)=>g.cost+(g.step||0)*i).join(' / ')
 for(const item of items){
   const id=item.source.split(' / ')[1]
   const g=goods.find(a=>a.id===id)
   if(g){
     item.kind={unit:'防御',air:'空军',navy:'海军',tech:'科技'}[g.tab]+' · '+(g.power?g.power+' 电力':'供电 +45')
     item.rule='价格 '+allPrices(g)+' 金币。'+g.info+(g.id==='mint'?' 单级分别需 12、18、24 次结算收回投入。':'')+(['aegis','hammer','subBay','dock'].includes(id)?' 需军事研究所。':'')
   }
   if(id?.startsWith('hangar')){
     const license=goods.find(a=>a.id===id.slice(6).toLowerCase())
     item.rule=license.info+' 机库被摧毁会停止补编。'
     item.kind='机库实体'
   }
   if(item.group==='基地防御'&&!g){
     item.rule=({blueDrone:'由蜂群中心生产，射程 340 米。',blueSub:'由潜艇基地生产，优先打击舰艇、地面目标。',dread:'二级重型船坞生产，主炮单轮基础伤害 23。'})[id]||item.rule
   }
 }
 services.forEach((g,i)=>{
   card(num('X',i),'战场支援',g.name,g.cost+' 金币 · '+g.cd+' 秒冷却',g.info,'开局即可按 B 购买。单次消费，不占供电。',g.model,null,'L03 L04')
   items.at(-1).source='front.js / '+g.id
 })
 labs.forEach((l,i)=>items.push({code:num('R',i),group:'机队研发',title:l.name,kind:'局外 · 三级',rule:l.info+' 各级效果 '+[0,1,2,3].map(n=>+(l.base+n*l.step).toFixed(2)+l.unit).join(' → ')+'。',art:'逐级费用 '+costs.join(' / ')+' 研发点，合计最多投入 '+limit+' 级。',source:'career.js / '+l.key,pic:'lab29',links:'L02'}))
 const notes=['回到基地周围拦截。','在本机附近护航。','先在地图选定巡逻中心。','先点击可见敌人附近，再指定集火。','需要先侦察到敌方总基地。','撤回基地，在安全区域整备。']
 Object.entries(orders).forEach(([id,name],i)=>items.push({code:num('O',i),group:'部队指令',title:name,kind:'M · 战区地图',rule:notes[i],art:'可选空军、舰队或全军。舰队远征需海军指挥部。',pic:'map30',source:'theater.js / '+id,links:'L03 N09'}))
 const {chassis}=await import('./src/foundry.js')
 const {doctrines,industry}=await import('./src/war.js')
 let seq=0
 for(const [model,labels] of Object.entries(chassis))for(let n=1;n<=3;n++){
   const code=num('JX',seq++),pic='tier'+code
   drawBuilding(canvas,model,n)
   items.push({code,pic,png:canvas.toDataURL(),title:labels[n-1],group:'建筑升级',kind:'基地布局 · '+n+' 级',rule:labels.join(' → '),art:'B 打开基地布局，点击模型后可升级、维修、旋转或拆除。',source:'foundry.js',links:'T12'})
 }
 doctrines.forEach(([name,style,model],i)=>card(num('CO',i),'敌军指挥官',name,style,'每次新开战局随机抽取一位。图示为该指挥官的主力单位。',['高频出动疾风精英','派遣驱逐舰，舰队节奏加快 40%','突击队使用导弹齐射','电子战机和隐形战机交替出动','轰炸机优先袭击资源中心、发电站和船厂','低成本自爆无人机群'][i],model))
 Object.entries(industry).forEach(([model,[name,result]],i)=>card(num('WI',i),'敌军工业',name,'不可再生',result,'侦察敌营后按 G 选择。摧毁后本局永久生效。',model==='base'?'base3':model))
 const flow=[
   ['海空突袭','开局 5 支地区巡逻队，另有 1 架轰炸机和 6 架护航战机突袭。18 秒开始尝试派舰，首阶段间隔 24 秒，前 5 分钟同时最多 3 艘突袭舰。','battle','E01 Y02'],
   ['战役阶段',stages.map((x,i)=>[0,2,5,8,12][i]+' 分钟 · '+x).join(' → ')+'。守住蓝方基地，摧毁敌方指挥中心获胜。','map30','H01 Y01'],
   ['金币与建设回报','初始 150，每 10 秒 +10。普通敌机 15、精英 24、设施 32、舰艇或分基地 45。守军击杀半额，半枚余数累计。建设并击退 5 个来袭单位奖励 60。按 B 展开投资与战果。','shop30','L04 N10 S27'],
   ['碰撞与冲刺','飞机互撞扣我方最大生命 30%，敌机解体，没有击杀奖励。撞舰艇、建筑或首领立即坠毁。E 冲刺仍可能撞毁。','baseHUD','U02 S26'],
   ['增益与进化','普通、稀有、史诗和传说的基础抽取权重为 50%、30%、15%、5%。重复购买每级加收基础价格的 32%，战术改装限购一次。','choice','G01 Q01'],
   ['战场支援采购','开局即可呼叫炮火、援军或紧急维修。先按 M 标记落点，再按 B 选择定点炮火。','aid36','X01 X02 X03'],
   ['导弹与武器','左键点射，或按住瞄准后松开发射。每 0.4 秒增加一个锁定目标，最多三个。弹仓四枚，每 4 秒补充一枚。机炮自动射击，过热时停火。','battle','G01 G07 S12'],
   ['中立据点争夺','进入 260 米圈内推进占领。玩家需 3 秒，部队需 5 秒。双方同时在场时暂停，夺回据点先清除原控制进度。用 M 地图派遣部队。','map30','T02 T03'],
   ['俯视定高飞行','战机持续前飞，用 A / D、左右方向键、鼠标或摇杆转向。起飞后的双方飞机均在 110 米巡航，俯视时无法升降。机炮恢复前向自动索敌。空格切换追尾或驾驶舱后，可正常升降。','baseHUD','T04 T07'],
   ['视野内的名称','友军进入镜头时显示青色名称 3 秒，中立据点显示金色名称 4 秒。离开镜头至少 1 秒后重新进入会再次提示。占领与争夺期间保留据点名称和进度。敌军仍保留首次发现提示。','baseHUD','T08 T09 Y01']
   ,['敌军资源','作战单位消耗燃料和装备，库存各以 150 为上限。占领油台可降低敌舰出动频率，夺取工厂削减敌装备供给，通信中心影响编队协同。','map30','WI01 WI02 WI03'],
   ['基地布局','点击左侧建筑并在虚线圈内放置，拖动已有建筑，R 旋转。黄色协同圈内，雷达或火控塔支援武器的火力或拦截效率提升 20%。存阵型只保存位置。','plan40','JX01 JX03'],
   ['世界战役','每完成一局解锁一架战机，获胜再开一个战区。存档退出不发放奖励。自由选图可以试驾全部机型。','campaign40','P01 P02'],
   ['局中保存','战局每 10 秒自动保存。暂停返回主页时再保存一次，选择继续战局恢复。新出击会覆盖本机的单个存档。','pause','T13'],
   ['反攻窗口','击退 5 个来袭目标并建设一次，获得 60 金币。敌方接下来 30 秒侦测距离缩短 28%，增援延后。','battle','T03 T11']
 ]
 flow.forEach(([title,rule,pic,links],i)=>items.push({code:num('T',i),group:'战役规则',title,kind:'双基地攻防',rule,art:'',pic,links,source:'combat.js · front.js'}))
 const link=k=>num('G',upgradeById[k].number-1)
 evolutions.forEach((e,i)=>card(num('Q',i>=4?i+1:i),'武器进化',e.name,e.style+'流',upgradeById[e.a].name+' ＋ '+upgradeById[e.b].name+'，各 1 级',e.desc,0,e,link(e.a)+' '+link(e.b)))
 card('H01','总基地设施','主指挥中心','核心','轻松 1200 · 标准 1800 · 挑战 2400','首领与指挥中心共用生命值，摧毁即获胜。总基地长宽均增加 18%，两条跑道同步延长。','core')
 facilities.forEach((f,i)=>card(num('H',i+1),'总基地设施',f.name,f.hp+' HP',f.desc,'G 选择目标，T 快速切换。摧毁后留下燃烧的残骸。',i<2?'strip':f.key))
 card('H11','总基地设施','弹坑与废墟','战损','被摧毁的设施本局无法复原。','战斗时叠加黑烟、火苗与余烬。','wreck')
 for(const a of regions){
   const i=a.id
   const features=['三段式船体、六座三联炮和中置起飞甲板','两条飞行甲板、四座升力风扇及后置喷口','贯通式双舰桥、两侧发射舱和中央护盾装置','熔岩导流槽、环形炮台与开放式反应炉','两排发射井、深潜压力壳和尾部稳定翼','悬浮环带、四组双联光束炮与蓝色能源核心','锯齿后缘、内埋喷口、紫色翼尖和腹部挂弹','分段履带、橙色光学窗口与双肩重炮']
   card(num('B',i),'首领',a.boss,'三阶段',a.attack+'。核心生命降至 66% 和 33% 时转阶段。',features[i]+'。实战长宽较 V2.8.2 增加 25%。','boss'+i,null,num('Z',i)+' '+num('J',i)+(i===7?' B09 B10':''))
   items.push({code:num('J',i),group:'声音',kind:'首领配乐',title:a.boss,rule:a.name+' · 试听三阶段变奏',art:'',source:'flight-audio.js / boss'+i+'-music',values:{score:scores[i],stage:i},links:num('B',i)})
 }
 card('B09','首领形态','战争机器 · 舰形','第二阶段','核心降至 66% 后转移到海上。','装甲浮筒、双侧炮列与橙色核心。','stormSea',null,'B08 B10 Z08')
 card('B10','首领形态','战争机器 · 空中形态','第三阶段','核心降至 33% 后升空。','折叠翼展开，四角升力风扇和双侧光束炮。','stormSky',null,'B08 B09 Z08')
 const props=[
   ['ice','浮冰','极地冰海','分层冰脊和冷色断面'],
   ['reef','珊瑚礁','珊瑚浅海','礁石上的彩色珊瑚枝'],
   ['vent','火山口','火山群岛','深色岩层和炽热火山口'],
   ['light','灯塔','午夜海域','条纹塔身、灯室和天线'],
   ['block','工业大厦','机械都市','窗格、角柱和楼顶机组'],
   ['bridge','立交桥','机械都市','斜拉索和路面标线'],
   ['magma','熔岩','火山群岛','表面岩壳与发光裂隙'],
   ['palms','椰林','翡翠群岛','海岸沙地上的三层棕榈树冠'],
   ['mesa','风蚀岩柱','赤金沙漠','砂岩分层、岩帽和矮石台'],
   ['floe','碎冰排','极地冰海','漂浮冰层的浅蓝剖面与白色积雪'],
   ['buoy','航道浮标','珊瑚浅海','红白相间浮筒，闪烁航标灯'],
   ['breakwater','防波堤','风暴海峡','混凝土堤身、消浪石和青色航标']
 ]
 props.forEach(([id,title,zone,art],i)=>card(num('D',i),'战区地物',title,zone,'战区场景模型',art,id))
 const changes=['椰林与碧色碎浪','冰脊裂纹与碎冰排','沙丘纹路与层状岩柱','炽热岩脉与火山烟柱','水下光纹与闪烁浮标','道路分隔线与楼顶机组','城市暖光与灯塔扫光','浪峰白沫与防波堤']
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
   items.push({code:num('Z',i),group:'作战地图',title:a.name,kind:a.boss,rule:a.climate,art:changes[i]+'。'+a.attack,pic:'zone'+i,source:'scene.js / '+a.key,links:num('B',i)+' '+num('P',i),png:canvas.toDataURL()})
   c.stop()
 }
 return items
}
