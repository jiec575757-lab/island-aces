import {assemble} from './foundry.js'
import {structures} from './fortress.js?v=4.0.0'
import {planeVoxels} from './arsenal.js?v=4.0.0'
export function drawStudy(canvas,key,id,progress,view='iso'){
  if(!meshes.has(key))meshes.set(key,buildVoxelMesh(typeof id==='number'?planeVoxels(id,progress):structures[id]||UNIT_MODELS[id]))
  present(canvas,meshes.get(key),view,typeof id==='string'?212:32,key,.67)
}
import { upgradeVoxels, UPGRADE_PARTS } from './upgrade-models.js?v=4.0.0'
import { UNIT_MODELS } from './unit-models.js?v=4.0.0'
import { buildVoxelMesh } from './voxel-mesh.js?v=4.0.0'
import { drawVoxelMesh } from './voxel-renderer.js'

const meshes=new Map()
const angles={rapid:48,speed:52,shield:24,crit:22,missile:52,wingman:35,armor:31,laser:57,radar:24}
const bases={
  iso:[[1,0,0],[0,1,0],[0,0,1]],
  top:[[1,0,0],[0,0,-1],[0,1,0]],
  side:[[0,1,0],[1,0,0],[0,0,1]]
}
export function drawUpgrade(canvas,id,view='iso',angle=angles[id]??33){
  if(!meshes.has(id))meshes.set(id,buildVoxelMesh(upgradeVoxels(id)))
  present(canvas,meshes.get(id),view,angle,UPGRADE_PARTS[id],['wingman','drone','cloak','missile'].includes(id)?.72:.46)
}
export function drawBuilding(canvas,id,tier=1,top=false,badge=0){
 const key='tier-'+id+'-'+tier+'-'+badge
 if(!meshes.has(key))meshes.set(key,buildVoxelMesh(assemble(id,structures[id]||UNIT_MODELS[id],tier,0,badge)))
 present(canvas,meshes.get(key),top?'top':'iso',33,id,.64)
}
export function drawContact(canvas,id,name){
  const key='unit-'+id
  if(!meshes.has(key))meshes.set(key,buildVoxelMesh(UNIT_MODELS[id]||structures[id]))
  present(canvas,meshes.get(key),'iso',32,name,.62)
}
function present(canvas,mesh,view,angle,name,slope){
  const w=canvas.width,h=canvas.height,basis=bases[view]
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h)
  const frame=new Uint32Array(image.data.buffer),depth=new Float32Array(w*h)
  depth.fill(Infinity)
  const a=view==='iso'?angle*Math.PI/180:0,c=Math.cos(a),s=Math.sin(a)
  const tilt=view==='iso'?slope:0
  // Fit to the projected silhouette so long barrels and short modules share a scale on the card.
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(const face of mesh.faces)for(const [x,y,z] of face.vertices){
    const px=basis[0][0]*x+basis[1][0]*y+basis[2][0]*z
    const py=basis[0][1]*x+basis[1][1]*y+basis[2][1]*z
    const pz=basis[0][2]*x+basis[1][2]*y+basis[2][2]*z
    const u=px*c-py*s,v=tilt*(px*s+py*c)-pz
    left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v)
  }
  const scale=Math.min(w*.82/(right-left),h*.82/(bottom-top))
  const origin={x:0,y:0,z:0},camera={...origin,cos:c,sin:s,q:0,scale,tan:tilt,
    cx:(w-(right+left)*scale)/2,cy:(h-(top+bottom)*scale)/2}
  const faces=drawVoxelMesh(mesh,origin,basis,1,camera,frame,depth,w,h,[-.55,.6,1])
  canvas.dataset.faces=faces
  canvas.setAttribute('aria-label',name+'模型')
  ctx.putImageData(image,0,0)
}
export function preview(id){
  const canvas=document.createElement('canvas')
  canvas.width=144;canvas.height=86;canvas.className='upgrade-model'
  canvas.dataset.part=id
  drawUpgrade(canvas,id)
  return canvas
}


export function drawHero(canvas,id,yaw=212){
 const key='hero'+id
 if(!meshes.has(key))meshes.set(key,buildVoxelMesh(planeVoxels(id)))
 present(canvas,meshes.get(key),'iso',yaw,'出击战机',.61)
}
