import assert from 'node:assert/strict'
import {planes} from '../src/campaign.js'
import {planeVoxels} from '../src/arsenal.js'
import {drawParticles} from '../src/particles.js'
import {createScene,DEFAULT_PARAMS} from '../src/scene.js'
import {UNIT_MODELS} from '../src/unit-models.js'
import {structures} from '../src/fortress.js'

const models={...UNIT_MODELS,...structures}
for(const p of planes)models[p.code]=planeVoxels(p.id)
for(const [id,points] of Object.entries(models)){
 const key=(x,y,z)=>x*1048576+y*1024+z
 const remaining=new Set(points.map(([x,y,z,c])=>{
  assert([x,y,z].every(Number.isInteger)&&c.every(Number.isFinite),id)
  return key(x,y,z)
 }))
 const queue=[remaining.values().next().value]
 remaining.delete(queue[0])
 for(const n of queue)for(const d of [-1048576,1048576,1024,-1024,1,-1])if(remaining.delete(n+d))queue.push(n+d)
 assert.equal(remaining.size,0,id+' detached parts')
}
for(const medium of ['air','water','soil','marine','shield','flare']){
 const kind=medium==='flare'?'flare':'blast'
 for(const t of [0,.075,.2,.48,.82,.99]){
  const event={kind,medium,x:10,y:15,z:5,size:23,carry:12,yaw:.82,life:1.65*(1-t),maxLife:1.65}
  const sample=()=>{
   const path=[]
   drawParticles(event,(...point)=>{assert(point.every(Number.isFinite),medium);path.push(point)},()=>0)
   return path
  }
  const path=sample()
  if(t===.2)assert(path.length>20,medium)
  assert.deepEqual(path,sample())
 }
}
for(const view of ['top','chase','cockpit']){
 const scene=createScene({...DEFAULT_PARAMS,view,intro:false,flameStyle:'pixel',jetScale:1.4})
 scene.resize(480,288)
 for(let i=0;i<50;i++)scene.step(.02)
 const frames=new Set()
 for(const {id,nozzle,ranks} of planes){
  scene.setCombatFlight({plane:id,nozzle,loadout:ranks,parts:{},shield:true,speed:1,agility:1})
  const data=scene.render()
  assert.equal(data.length,480*288*4)
  frames.add(Buffer.from(data).toString('base64'))
 }
 console.log(view,frames.size,'unique frames')
 assert.equal(frames.size,8)
}
console.log(Object.keys(models).length,'connected meshes, 6 effect types, 24 airframe views OK')
