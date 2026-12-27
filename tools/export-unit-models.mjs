import {modelNames} from '../src/strategic-models.js'
import {planeVoxels} from '../src/arsenal.js'
import {structures} from '../src/fortress.js'
import { UNIT_MODELS } from '../src/unit-models.js'
import { UPGRADE_PARTS, upgradeVoxels } from '../src/upgrade-models.js'
import { writeFile } from 'node:fs/promises'
const int=v=>{const b=Buffer.alloc(4);b.writeInt32LE(v);return b}
const chunk=(id,data,children=Buffer.alloc(0))=>Buffer.concat([Buffer.from(id),int(data.length),int(children.length),data,children])
const gear=Object.keys(UPGRADE_PARTS).map(id=>['gear-'+id,upgradeVoxels(id)])
for(const [id,voxels] of [...Array.from({length:8},(_,i)=>['player0'+(i+1),planeVoxels(i)]),...Object.entries(UNIT_MODELS),...Object.entries(structures).filter(([id])=>modelNames[id]||/^(lancer|medic|hammer|cruiser|samBlue|grid|depot|bulwark|control|harbor|flak|frigate|patrol|special|boss|storm|core|pad|strip|sensor|power|ammo|fuel|repair|aa|silo|ice|vent|bridge|light|block|magma|reef|wreck|palms|mesa|floe|buoy|breakwater)/.test(id)),...gear]){
  if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
  const min=[0,1,2].map(i=>Math.min(...voxels.map(v=>v[i]))),max=[0,1,2].map(i=>Math.max(...voxels.map(v=>v[i])))
  const size=max.map((v,i)=>v-min[i]+1),colors=[...new Set(voxels.map(v=>v[3].join(',')))],rgba=Buffer.alloc(1024)
  if(colors.length>255||size.some(n=>n>256))throw Error('VOX limits exceeded for '+id)
  colors.forEach((c,i)=>rgba.set([...c.split(',').map(Number),255],i*4))
  const entries=voxels.map(([x,y,z,c])=>Buffer.from([x-min[0],y-min[1],z-min[2],colors.indexOf(c.join(','))+1]))
  const children=Buffer.concat([chunk('SIZE',Buffer.concat(size.map(int))),chunk('XYZI',Buffer.concat([int(entries.length),...entries])),chunk('RGBA',rgba)])
  await writeFile(new URL(`../models/${id}.vox`,import.meta.url),Buffer.concat([Buffer.from('VOX '),int(150),chunk('MAIN',Buffer.alloc(0),children)]))
  await writeFile(new URL(`../models/${id}.json`,import.meta.url),JSON.stringify({name:id,source:modelNames[id]?'Island Aces 3.6 / Classic':gear.slice(19).some(([key])=>key===id)?'Island Aces 3.5 / Classic':/^(lancer|medic|hammer|cruiser|samBlue|grid)$/.test(id)?'Island Aces 3.4 / Classic':/^(depot|bulwark|control)$/.test(id)?'Island Aces 3.3 / Classic':/^(harbor|flak|frigate|patrol|gear-amp)$/.test(id)?'Island Aces 3.0 / Classic':id.startsWith('special')?'Island Aces 2.9 / Classic':id.startsWith('gear-')?'Island Aces 2.8.1 / Classic':/^(palms|mesa|floe|buoy|breakwater)$/.test(id)?'Island Aces 2.8.3 / Classic':'Island Aces 2.8.2 / Classic',size,origin:min,voxels}))
  console.log(`${id}: ${entries.length} solid voxels, ${size.join('×')}`)
}
