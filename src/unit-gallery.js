import { UNIT_MODELS } from './unit-models.js?v=2.4.0'
import { buildVoxelMesh } from './voxel-mesh.js'
import { drawVoxelMesh } from './voxel-renderer.js'
import { UPGRADES } from './upgrades.js'
import { UPGRADE_PARTS } from './upgrade-models.js'
import { drawUpgrade } from './upgrade-preview.js'
let gearRotated=false
const gear=document.querySelector('#gear-gallery')
UPGRADES.forEach(({id,name},i)=>{
  const article=document.createElement('article')
  article.className='unit-card'
  article.innerHTML='<canvas width="288" height="210" data-gear="'+id+'"></canvas><h3>G'+String(i+1).padStart(2,'0')+' / '+name+'</h3><p>'+UPGRADE_PARTS[id]+'</p><div class="model-links"><a href="models/gear-'+id+'.vox" download>下载 .vox</a><a href="models/gear-'+id+'.json" download>下载 JSON</a></div>'
  gear.append(article)
})
const definitions=[
  ['hq','HQ / 敌方总基地','双跑道 · 塔台雷达 · 地面机库 · 摧毁即获胜'],
  ['fighter','F-07 / 巡逻战机','原机体积重建 · 立体座舱 · 双发喷口'],
  ['fast','F-09 / 疾风截击机','鸭翼 · 三角翼 · 黄色识别带'],
  ['tank','A-12 / 重甲攻击机','宽直翼 · 机背肩甲 · 双侧装甲舱'],
  ['striker','R-04 / 火箭突击机','橙色四联挂架 · 后掠翼 · 直射火箭'],
  ['hunter','H-08 / 猎手战机','前掠翼 · 翼尖导弹 · 橙色识别带'],
  ['awacs','AE-16 / 空中预警机','机背圆盘 · 支援附近敌人探测'],
  ['bomber','B-17 / 重型轰炸机','宽翼四发 · 腹部火箭挂架'],
  ['ew','EW-18 / 电子战飞机','紫色翼尖吊舱 · 周期雷达干扰'],
  ['tanker','KC / 空中加油机','青色识别带 · 尾部加油杆'],
  ['stealth','S-19 / 隐形战机','暗灰飞翼 · 内嵌双发'],
  ['heli','H-20 / 武装直升机','低空旋翼 · 两侧火箭巢'],
  ['cargo','T-21 / 补给运输机','高翼货舱 · 机尾舱门'],
  ['command','C-22 / 空中指挥机','白色机体 · 通信天线阵列'],
  ['rescue','RH / 救援直升机','白色机体 · 绿色急救标识'],
  ['sub','SS-23 / 潜艇','深色艇体 · 指挥塔与潜望镜'],
  ['drop','DZ / 空投补给箱','青白降落伞 · 橙色货箱'],
  ['ally','W-01 / 守望僚机','原机翼型 · 青色友军涂装'],
  ['missile','M-12 / 猎隼追踪导弹','八棱弹体 · 四片立体尾翼 · 凹入式喷口'],
  ['drone','D-04 / 蜂群无人机','厚实中央机身 · 双尾翼 · 双发动机吊舱'],
  ['base','AA-01 / 一级防空基地','装甲堡垒 · 双联高射炮 · 维修雷达塔'],
  ['base2','AA-02 / 二级火箭基地','双侧火箭阵列 · 防空炮塔 · 装甲基座'],
  ['base3','AA-03 / 三级机库基地','立体机库 · 起飞滑道 · 防空导弹'],
  ['base4','AA-04 / 四级激光基地','高位激光炮 · 双侧供能塔'],
  ['base5','AA-05 / 五级要塞基地','机库跑道 · 激光炮 · 多组导弹发射架'],
  ['jammer','EW-06 / 电磁雷达基地','双层雷达阵列 · 装甲控制室 · 侧置防空炮'],
  ['support','GS-01 / 地面协同','分层装甲 · 双联炮组 · 青色友军面板'],
  ['warship','DD-06 / 苍礁驱逐舰','收尖舰艏 · 雷达桅杆 · 前后炮塔 · 垂直发射井'],
  ['gunboat','CL-03 / 海狼巡洋舰','折角船体 · 独立舰桥 · 艏部双联炮'],
  ['carrier','CV-01 / 远洋航空母舰','全长飞行甲板 · 斜置起飞线 · 舷侧舰岛'],
]
const meshes=Object.fromEntries(Object.entries(UNIT_MODELS).map(([id,v])=>[id,buildVoxelMesh(v)]))
let rotation=30,view='iso'
const gallery=document.querySelector('#unit-gallery')
for(const [id,title,note]of definitions){
  const card=document.createElement('article');card.className='unit-card'
  card.innerHTML=`<canvas width="288" height="210" data-unit="${id}" aria-label="${title}"></canvas><h3>${title}</h3><p>${note}</p><div class="model-links"><a href="models/${id}.vox" download>下载 .vox</a><a href="models/${id}.json" download>下载 JSON</a></div>`
  gallery.append(card)
}
function draw(){
  for(const canvas of gear.querySelectorAll('canvas'))drawUpgrade(canvas,canvas.dataset.gear,view,gearRotated?rotation:undefined)
  for(const canvas of gallery.querySelectorAll('canvas')){
    const ctx=canvas.getContext('2d'),mesh=meshes[canvas.dataset.unit],w=canvas.width,h=canvas.height
    const image=ctx.createImageData(w,h),frame=new Uint32Array(image.data.buffer),depth=new Float32Array(w*h)
    frame.fill(0xff4b3916);depth.fill(1e9)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x%18===0||y%18===0)frame[y*w+x]=0xff51401c
    const a=rotation*Math.PI/180,c=view==='iso'?Math.cos(a):1,s=view==='iso'?Math.sin(a):0,tn=view==='iso'?.55:0
    const basis=view==='top'?[[1,0,0],[0,0,-1],[0,-1,0]]:view==='side'?[[0,1,0],[1,0,0],[0,0,1]]:[[1,0,0],[0,1,0],[0,0,1]]
    const points=[]
    for(const x of mesh.bounds[0])for(const y of mesh.bounds[1])for(const z of mesh.bounds[2]){
      const wx=basis[0][0]*x+basis[1][0]*y+basis[2][0]*z,wy=basis[0][1]*x+basis[1][1]*y+basis[2][1]*z,wz=basis[0][2]*x+basis[1][2]*y+basis[2][2]*z
      points.push([wx*c-wy*s,-wz+tn*(wx*s+wy*c)])
    }
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys)
    const scale=Math.min((w-44)/(maxX-minX),(h-40)/(maxY-minY))
    const faces=drawVoxelMesh(mesh,{x:0,y:0,z:0},basis,1,{x:0,y:0,z:0,cos:c,sin:s,q:0,scale,tan:tn,cx:w/2-(minX+maxX)*scale/2,cy:h/2-(minY+maxY)*scale/2},frame,depth,w,h)
    canvas.dataset.faces=faces;ctx.putImageData(image,0,0)
  }
}
document.querySelector('#unit-rotation').addEventListener('input',e=>{gearRotated=true;rotation=Number(e.target.value);draw()})
document.querySelectorAll('[data-unit-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.unitView;document.querySelectorAll('[data-unit-view]').forEach(v=>v.classList.toggle('selected',v===b));draw()}))
draw()
