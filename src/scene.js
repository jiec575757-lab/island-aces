import {hull} from './ocean.js'
import {assemble,hardware,breach} from './foundry.js'
import {axes,modelScale} from './hulls.js'
import {specialFX} from './skill-effects.js'
import {fieldEffects} from './field-effects.js'
import {relief,swell,veins,lightTable} from './terrain-light.js'
import {HQ_SCALE,MAIN_DECK} from './battle-scale.js'
import {drawParticles} from './particles.js?v=4.0.0'
import {tips} from './player-fleet.js?v=4.0.0'
import {structures,sizes} from './fortress.js?v=4.0.0'
import {paintMap} from './campaign.js'
import {prototypeRows,mountSpecial} from './arsenal.js?v=4.0.0'
// Sprite-stack fighter scene — a small software renderer.
//
// Everything is drawn into one low-resolution pixel buffer, the way the technique works:
//   · the jet is a stack of horizontal slices drawn 1 px apart, turned to any angle
//   · the islands and the clouds are stacks too (a height per ground pixel)
// The buffer is then shown scaled up with hard pixels.
//
// Two views share one camera: the overhead sprite-stack view, and a chase view from behind
// the jet. The camera slides between them, so the switch is a single continuous move.
import { fittedSlices, smokePoints } from './hardpoints.js'
import { UNIT_MODELS } from './unit-models.js?v=4.0.0'
import { buildVoxelMesh } from './voxel-mesh.js?v=4.0.0'
import { drawVoxelMesh } from './voxel-renderer.js'
const silhouettes=new Map()
function footprint(id){
 if(!silhouettes.has(id)){
  const mask=new Uint8Array(128*128)
  for(const [x,y] of structures[id])mask[(y+64)*128+x+64]=1
  silhouettes.set(id,mask)
 }
 return silhouettes.get(id)
}
const combatMeshes=Object.create(null)
const isRotor=([x,y,z])=>z===10&&y<22
function combatMesh(id){
  const voxels=structures[id]||UNIT_MODELS[id]
  if(!voxels)return null
  if(!combatMeshes[id]&&(id==='heli')){
    combatMeshes[id]=buildVoxelMesh(voxels.filter(p=>!isRotor(p)))
    combatMeshes[id+'Rotor']=buildVoxelMesh(voxels.filter(isRotor).map(([x,y,z,col])=>[x,y+1,z,col]))
  }
  return combatMeshes[id]??=buildVoxelMesh(voxels)
}
import {
  JET_W, JET_L, JET_H, JET_PALETTE, decodeJet,
  JET_PIVOT_K, JET_PIVOT_Y, JET_ENGINE_A, JET_ENGINE_Y, JET_ENGINE_R, JET_NOZZLE_K,
  JET_WINGTIP_A, JET_WINGTIP_K, JET_WINGTIP_Y,
} from './jet-model.js?v=4.0.0'
import { buildCockpit, drawCockpit } from './cockpit.js'
export const DEFAULT_PARAMS = {
  speed: 92,
  boost: 1.8,
  agility: 1.25,
  altitude: 64,
  ceiling: 300,
  clearance: 7,
  bank: 52,
  spread: 1,
  jetScale: 1,
  cameraFollow: 0.6,
  view: 'top',
  chaseDistance: 2.6,
  chaseAngle: 12,
  chaseSize: 0.19,
  transition: 1.4,
  timeOfDay: 'day',
  clouds: 0.45,
  land: 0.33,
  seed: 7,
  afterburner: 0.8,
  flameStyle: 'pixel',
  trails: true,
  wingmen: 0,
  shadow: true,
  followPointer: true,
  invertY: true,
  intro: true,
  bodyColor: '#545969',
  accentColor: '#f0580e',
  canopyColor: '#1e8ca0',
}
// ───────────────────────────────────────────────────────────── constants

const HMAX = 40 // tallest terrain stack, trees included
const NC = 1024 // cloud map size (wraps)
const NCM = NC - 1
const NCSHIFT = 10
const CK = 8 // cloud stack height
const CLOUD_ALT = 40
const PIV_K = JET_PIVOT_K // pivot along the fuselage
const PIV_Y = JET_PIVOT_Y // pivot slice (wing level)
const ENGINE_A = JET_ENGINE_A // engines, px off the centre line
const ENGINE_Y = JET_ENGINE_Y // engine centre height
const ENGINE_R = JET_ENGINE_R
const NOZZLE_K = JET_NOZZLE_K
const WINGTIP_A = JET_WINGTIP_A
const WINGTIP_K = JET_WINGTIP_K
const WINGTIP_Y = JET_WINGTIP_Y
const TRAIL_N = 160
const SMOKE_N = 96 // puffs of exhaust smoke kept alive at once
const SMOKE_F = 9 // numbers kept per puff
const ZTOP = CLOUD_ALT + CK // the tallest thing in the world
const VIEW_DIST = 1500 // how far the chase view sees
const FOG_START = 300
const FOG_STEPS = 10 // shades of haze between here and the horizon
const NSKY = 8 // bands in the sky gradient
const EPS = 1e-5
const HOLD = 0.2 // hold before engaging thrusters
const COCKPIT_LOOK = 64 // the cockpit view is centred this far ahead of the jet, px
const COCKPIT_EYE = 3 // the pilot's eyes, px above the jet's middle
const FLAME_MAX = 6 // smooth flames: two a jet
const FLAME_F = 16 // numbers kept per smooth flame
const FLAME_GROW = 1.3 // a smooth flame fades out along its length, so it is drawn this much longer
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
// ───────────────────────────────────────────────────────────── helpers
const pack = (r, g, b) =>
  ((255 << 24) | (clamp255(b) << 16) | (clamp255(g) << 8) | clamp255(r)) >>> 0
// the light that falls into the cockpit
const SUN_DAY = pack(255, 246, 222)
const SUN_SUNSET = pack(255, 170, 92)
const SUN_NIGHT = pack(150, 190, 255)
function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
function mulberry32(seed) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function hash8(o) {
  let h = Math.imul(o ^ (o >>> 13), 0x5bd1e995)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  return (h >>> 24) & 255
}
function wrapAngle(a) {
  return a - Math.PI * 2 * Math.round(a / (Math.PI * 2))
}
export function parseColor(str, fallback) {
  if (!str) return fallback
  let s = String(str).trim()
  if (s[0] === '#') {
    s = s.slice(1)
    if (s.length === 3 || s.length === 4) s = s.split('').map((ch) => ch + ch).join('')
    if (s.length >= 6) {
      const n = parseInt(s.slice(0, 6), 16)
      if (!isNaN(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    return fallback
  }
  const m = s.match(/rgba?\(([^)]+)\)/)
  if (m) {
    const parts = m[1].split(/[ ,/]+/).map(parseFloat)
    if (parts.length >= 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) return [parts[0], parts[1], parts[2]]
  }
  return fallback
}
/** colour grading per time of day (amount 0..1) */
function grade(c, tod, amount) {
  if (tod === 'day' || amount <= 0) return c
  let r, g, b
  if (tod === 'sunset') {
    r = 0.95 * c[0] + 0.1 * c[1] + 12
    g = 0.72 * c[1] + 0.05 * c[0] + 4
    b = 0.7 * c[2] + 0.08 * c[0] + 10
  } else {
    r = 0.22 * c[0] + 2
    g = 0.3 * c[1] + 6
    b = 0.5 * c[2] + 22
  }
  return [c[0] + (r - c[0]) * amount, c[1] + (g - c[1]) * amount, c[2] + (b - c[2]) * amount]
}
// tileable value noise, one octave added into `field`
function addOctave(field, n, cell, amp, rnd) {
  const P = n / cell
  const lat = new Float32Array(P * P)
  for (let i = 0; i < lat.length; i++) lat[i] = rnd()
  const x0 = new Int32Array(n)
  const x1 = new Int32Array(n)
  const tx = new Float32Array(n)
  for (let x = 0; x < n; x++) {
    const g = x / cell
    const i = Math.floor(g)
    const f = g - i
    x0[x] = i % P
    x1[x] = (i + 1) % P
    tx[x] = f * f * (3 - 2 * f)
  }
  for (let y = 0; y < n; y++) {
    const ra = x0[y] * P
    const rb = x1[y] * P
    const ty = tx[y]
    const row = y * n
    for (let x = 0; x < n; x++) {
      const a0 = lat[ra + x0[x]]
      const b0 = lat[rb + x0[x]]
      const va = a0 + (lat[ra + x1[x]] - a0) * tx[x]
      const vb = b0 + (lat[rb + x1[x]] - b0) * tx[x]
      field[row + x] += amp * (va + (vb - va) * ty)
    }
  }
}
function normalise(field) {
  let mn = Infinity
  let mx = -Infinity
  for (let i = 0; i < field.length; i++) {
    const v = field[i]
    if (v < mn) mn = v
    if (v > mx) mx = v
  }
  const k = 1 / (mx - mn || 1)
  for (let i = 0; i < field.length; i++) field[i] = (field[i] - mn) * k
}
// ───────────────────────────────────────────────────────────── materials
// index: 0 deep · 1 mid · 2 shallow · 3 surf · 4 sand · 5 sand speck · 6 grass · 7 grass dark · 8 grass light
//        9 tree top · 10 tree · 11 tree edge · 12 rock · 13 rock dark · 14 rock light · 15 snow · 16 snow shade
const MAT_TOP = [
  [36, 104, 180], [44, 124, 198], [66, 160, 216], [104, 204, 214],
  [238, 220, 164], [222, 200, 140],
  [96, 178, 52], [70, 148, 44], [134, 206, 76],
  [70, 158, 64], [42, 122, 54], [28, 92, 46],
  [146, 140, 134], [118, 112, 110], [178, 172, 162],
  [246, 250, 255], [214, 226, 244],
]
const MAT_SIDE = [
  [36, 104, 180], [44, 124, 198], [66, 160, 216], [104, 204, 214],
  [204, 180, 122], [204, 180, 122],
  [56, 120, 44], [50, 108, 42], [60, 128, 46],
  [24, 78, 42], [22, 72, 40], [20, 64, 38],
  [96, 90, 92], [86, 82, 86], [104, 98, 98],
  [186, 202, 228], [176, 192, 220],
]
const NMAT = MAT_TOP.length
function makeJet(x, y, z, yaw) {
  return {
    x, y, z, yaw, yawRate: 0, roll: 0, pitch: 0, vx: 0, vy: 0,
    trail: [new Float32Array(TRAIL_N * 4), new Float32Array(TRAIL_N * 4)],
    trailHead: 0, trailLen: 0, g: 0, lastTrailX: x, lastTrailY: y,
  }
}
export function createScene(initial) {
  let p = { ...initial },territory=0,aircraftSpec=null
  let N=2048,NM=N-1,NSHIFT=11
  // Frontline uses 2 metres per terrain sample, including the field stamp and the sight rays.
  let cellShift=0
  const terrainIndex=(x,y)=>(((y>>cellShift)&NM)<<NSHIFT)|((x>>cellShift)&NM)
  function setRegion(id,plane,large=false){
    cellShift=large?1:0
    const size=large?4096:2048
    const changed=territory!==id||N!==size
    if(N!==size){N=size;NM=N-1;NSHIFT=large?12:11;heightMap=new Uint8Array(N*N);matMap=new Uint8Array(N*N)}
    territory=id;aircraftSpec=plane
    rebuildPalettes()
    if(changed||worldDirty>0){worldDirty=0;reseat=false;buildWorld()}
  }
  // ── the jet's slices as lists of voxels
  const slices = decodeJet(initial.stockModel !== true)
  const sliceA = []
  const sliceB = []
  const sliceC = []
  const shadowMask = new Uint8Array(JET_W * JET_L)
  let firstSlice = JET_H
  for (let y = 0; y < JET_H; y++) {
    const s = slices[y]
    let n = 0
    for (let o = 0; o < s.length; o++) if (s[o]) n++
    const a = new Float32Array(n)
    const b = new Float32Array(n)
    const c = new Uint8Array(n)
    let j = 0
    for (let k = 0; k < JET_L; k++) {
      for (let i = 0; i < JET_W; i++) {
        const v = s[k * JET_W + i]
        if (!v) continue
        a[j] = i - (JET_W - 1) / 2
        b[j] = PIV_K - k
        c[j] = v
        j++
        shadowMask[k * JET_W + i] = 1
      }
    }
    if (n && y < firstSlice) firstSlice = y
    sliceA.push(a)
    sliceB.push(b)
    sliceC.push(c)
  }
  // the jet from above, for the cockpit's status screen: 0 empty, 1 body, 2 paint, 3 glass
  const jetTop = { w: JET_W, h: JET_L, cells: new Uint8Array(JET_W * JET_L) }
  for (let y = JET_H - 1; y >= 0; y--) {
    for (let o = 0; o < JET_W * JET_L; o++) {
      const v = slices[y][o]
      if (v && jetTop.cells[o] === 0) jetTop.cells[o] = 1 + Math.min(2, (v - 1) >> 4)
    }
  }
  // ── palettes (rebuilt when colours or the time of day change)
  const jetPal = new Uint32Array(96)
  const jetPalLit = new Uint32Array(96) // one tone up, for surfaces turned to the sun
  const jetPalDim = new Uint32Array(96) // one tone down, for surfaces turned away
  let outlineCol = 0
  const tint=new Uint32Array(NMAT*8),detailed=!initial.stockModel
  const topLit = new Uint32Array(NMAT)
  const topShade = new Uint32Array(NMAT)
  const sideLit = new Uint32Array(NMAT)
  const sideShade = new Uint32Array(NMAT)
  const cloudTop = new Uint32Array(CK)
  const cloudSide = new Uint32Array(CK)
  const flamePal = new Uint32Array(6)
  const trailPal = new Uint32Array(3)
  const skyPal = new Uint32Array(NSKY)
  let hazeCol = 0
  let cloudUnder = 0
  let sunCol = 0
  let sunGlow = 0
  let sparkA = 0
  let sparkB = 0
  let foamCol = 0
  let sunX = 0.45
  let sunY = 0.3
  function rebuildPalettes() {
    const tod = territory===6?"night":territory===3?"sunset":p.timeOfDay
    // jet: recolour each family from its key tone
    const keys = {
      0: { key: 4, col: parseColor(p.bodyColor, [84, 89, 105]), def: [84, 89, 105] },
      1: { key: 3, col: parseColor(aircraftSpec?.id?aircraftSpec.accent:p.accentColor, [240, 88, 14]), def: [240, 88, 14] },
      2: { key: 3, col: parseColor(aircraftSpec?.id?aircraftSpec.canopy:p.canopyColor, [30, 140, 160]), def: [30, 140, 160] },
    }
    const keyLum = {}
    for (const row of JET_PALETTE) {
      const fam = row[4]
      if (fam < 3 && ((row[0] - 1) & 15) === keys[fam].key) keyLum[fam] = lum([row[1], row[2], row[3]])
    }
    const jetAmount = tod === 'sunset' ? 0.5 : tod === 'night' ? 0.16 : 0
    for (const row of JET_PALETTE) {
      const idx = row[0]
      const fam = row[4]
      let c = [row[1], row[2], row[3]]
      if (fam < 3) {
        const k = keys[fam]
        const same = k.col[0] === k.def[0] && k.col[1] === k.def[1] && k.col[2] === k.def[2]
        if (!same) {
          const l = lum(c)
          const kl = keyLum[fam] || 100
          if (l <= kl) {
            const f = l / kl
            c = [k.col[0] * f, k.col[1] * f, k.col[2] * f]
          } else {
            const f = (l - kl) / (255 - kl)
            c = [k.col[0] + (255 - k.col[0]) * f, k.col[1] + (255 - k.col[1]) * f, k.col[2] + (255 - k.col[2]) * f]
          }
        }
        c = grade(c, tod, jetAmount)
      }
      jetPal[idx] = pack(c[0], c[1], c[2])
    }
    for (const row of JET_PALETTE) {
      const idx = row[0]
      const fam = row[4]
      jetPalLit[idx] = fam < 3 && jetPal[idx + 1] ? jetPal[idx + 1] : jetPal[idx]
      jetPalDim[idx] = fam < 3 && ((idx - 1) & 15) > 0 ? jetPal[idx - 1] : jetPal[idx]
    }
    cockpit = null // repainted in the new colours shortly
    cockpitDue = 0.3
    const oc = tod === 'night' ? [44, 64, 118] : grade([13, 15, 26], tod, 0.3)
    outlineCol = pack(oc[0], oc[1], oc[2])
    // world
    for (let m = 0; m < NMAT; m++) {
      const t = grade(paintMap(territory,m,MAT_TOP[m]), tod, 1)
      const s = grade(territory?paintMap(territory,m,MAT_SIDE[m]).map(c=>c*.69):MAT_SIDE[m], tod, 1)
      lightTable(tint,m,t,territory,pack)
      topLit[m] = pack(t[0], t[1], t[2])
      sideLit[m] = pack(s[0], s[1], s[2])
      topShade[m] = pack(t[0] * 0.62, t[1] * 0.67, t[2] * 0.8)
      sideShade[m] = pack(s[0] * 0.62, s[1] * 0.67, s[2] * 0.8)
    }
    for (let k = 0; k < CK; k++) {
      const f = k / (CK - 1)
      const ft = Math.min(1, k / 2)
      const ca = tod === 'night' ? 0.72 : 1
      const t = grade([218 + 37 * ft, 230 + 25 * ft, 247 + 8 * ft], tod, ca)
      const s = grade([158 + 44 * f, 182 + 36 * f, 222 + 18 * f], tod, ca)
      cloudTop[k] = pack(t[0], t[1], t[2])
      cloudSide[k] = pack(s[0], s[1], s[2])
    }
    const sa = tod === 'sunset' ? [255, 170, 110] : tod === 'night' ? [70, 110, 190] : [120, 190, 236]
    const sb = tod === 'sunset' ? [255, 226, 170] : tod === 'night' ? [170, 200, 240] : [236, 250, 255]
    const fm = tod === 'sunset' ? [255, 226, 214] : tod === 'night' ? [110, 140, 200] : [240, 252, 255]
    sparkA = pack(sa[0], sa[1], sa[2])
    sparkB = pack(sb[0], sb[1], sb[2])
    foamCol = pack(fm[0], fm[1], fm[2])
    const flames = [[255, 252, 224], [255, 224, 120], [255, 164, 44], [246, 96, 20], [176, 48, 26], [96, 34, 40]]
    for (let i = 0; i < 6; i++) flamePal[i] = pack(flames[i][0], flames[i][1], flames[i][2])
    const tr = [grade([255, 255, 255], tod, 0.8), grade([214, 232, 250], tod, 0.8), grade([170, 204, 240], tod, 0.8)]
    for (let i = 0; i < 3; i++) trailPal[i] = pack(tr[i][0], tr[i][1], tr[i][2])
    // sky: from the horizon up
    const skyA = tod === 'sunset' ? [255, 198, 132] : tod === 'night' ? [36, 56, 110] : [198, 232, 250]
    const skyM = tod === 'sunset' ? [238, 122, 130] : tod === 'night' ? [18, 28, 70] : [122, 190, 240]
    const skyB = tod === 'sunset' ? [84, 68, 150] : tod === 'night' ? [7, 10, 34] : [62, 142, 222]
    for (let i = 0; i < NSKY; i++) {
      const f = i / (NSKY - 1)
      const a = f < 0.5 ? skyA : skyM
      const b = f < 0.5 ? skyM : skyB
      const g = f < 0.5 ? f * 2 : f * 2 - 1
      skyPal[i] = pack(a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, a[2] + (b[2] - a[2]) * g)
    }
    const hz = tod === 'sunset' ? [250, 182, 134] : tod === 'night' ? [28, 44, 92] : [188, 224, 246]
    hazeCol = pack(hz[0], hz[1], hz[2])
    const cu = grade([138, 160, 200], tod, tod === 'night' ? 0.72 : 1)
    cloudUnder = pack(cu[0], cu[1], cu[2])
    const sc2 = tod === 'night' ? [232, 238, 255] : [255, 244, 200]
    const sg = tod === 'night' ? [70, 96, 160] : [255, 222, 150]
    sunCol = pack(sc2[0], sc2[1], sc2[2])
    sunGlow = pack(sg[0], sg[1], sg[2])
    if (tod === 'sunset') { sunX = 0.95; sunY = 0.5 } else if (tod === 'night') { sunX = 0.3; sunY = 0.42 } else { sunX = 0.5; sunY = 0.32 }
  }
  // ── the world: a height and a material per ground pixel
  let heightMap = new Uint8Array(N * N)
  let matMap = new Uint8Array(N * N)
  const cloudN = new Uint8Array(NC * NC)
  const nz = new Uint8Array(256 * 256)
  let spawnX = N / 2
  let spawnY = N / 2
  // Stamp only the current combat bases. Free flight restores the untouched island.
  let landCopy=null,fields=[]
  function prepareField(a){
    if(!landCopy)landCopy=[heightMap.slice(),matMap.slice()]
    fields.push(a)
    const port=a.type==='harbor',main=a.type==='hq',length=port?339:main?115*HQ_SCALE:a.type==='base5'?92:a.type==='base3'||a.model==='base3'?74:a.hitRadius+6
    const width=port?339:main?80*HQ_SCALE:a.hitRadius+9,sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
    const radius=Math.ceil(Math.hypot(width,length)+23)
    for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
      const u=Math.abs(x*cs+y*sn)-width,v=Math.abs(x*sn-y*cs)-length
      const edge=port?Math.hypot(x,y)-331+Math.sin(x*.037)*4+Math.cos(y*.064)*4:Math.max(u,v,(u+v+7)*.72)
      const k=terrainIndex(a.x+x,a.y+y)
      const n=edge+Math.sin(x*.14+y*.09)*2+Math.cos(y*.35)*1.5
      if(n>16)continue
      const f=clamp((n-3)/13,0,1)
      heightMap[k]=Math.round(4*(1-f)+heightMap[k]*f)
      if(n<11)matMap[k]=n>7?5:port&&n<-22&&Math.hypot(x,y)<298&&(Math.abs(x)%80<6||Math.abs(y)%80<6)?12:hash8(k)<30?7:6
    }
  }
  function clearFields(){
    if(landCopy){heightMap.set(landCopy[0]);matMap.set(landCopy[1])}
    landCopy=null;fields=[]
  }
  function buildWorld() {
    const rnd = mulberry32(((p.seed | 0)+territory*47) * 7919 + 13)
    for (let i = 0; i < nz.length; i++) nz[i] = (rnd() * 256) | 0
    const E = new Float32Array(N * N)
    addOctave(E, N, 512, 0.55, rnd)
    addOctave(E, N, 256, 1, rnd)
    addOctave(E, N, 128, 0.5, rnd)
    addOctave(E, N, 64, 0.25, rnd)
    addOctave(E, N, 32, 0.11, rnd)
    addOctave(E, N, 16, 0.05, rnd)
    if(territory===2)for(let o=0;o<E.length;o++){
      let x=o&NM,y=o>>NSHIFT
      E[o]+=.19*Math.sin(x*.075+Math.sin(y*.031))-.75*Math.max(0,1-Math.abs((x+60*Math.sin(y*.018))%495-250)/55)
    }
    normalise(E)
    // sea level from the wanted share of land
    const bins = new Uint32Array(1024)
    for (let o = 0; o < E.length; o++) bins[(E[o] * 1023) | 0]++
    const land = clamp(territory===2?.61:territory===4?.19:territory===5?.57:p.land, 0.02, 0.9)
    let acc = 0
    let sea = 1
    const target = (1 - land) * E.length
    for (let b = 0; b < 1024; b++) {
      acc += bins[b]
      if (acc >= target) { sea = (b + 1) / 1023; break }
    }
    const SAND = 0.012
    const span = Math.max(0.05, 1 - sea - SAND)
    for (let y = 0; y < N; y++) {
      const row = y << NSHIFT
      const rowNW = ((y - 2) & NM) << NSHIFT
      const rowSE = ((y + 2) & NM) << NSHIFT
      for (let x = 0; x < N; x++) {
        const o = row | x
        const e = E[o]
        const hs = hash8(o)
        const d = e - sea
        if (d < 0) {
          const dd = -d + (hs - 128) * 0.00004
          matMap[o] = dd > 0.07 ? 0 : dd > 0.03 ? 1 : dd > 0.008 ? 2 : 3
          heightMap[o] = 0
          continue
        }
        if (d < SAND) {
          matMap[o] = hs < 34 ? 5 : 4
          heightMap[o] = 0
          continue
        }
        const hr = (d - SAND) / span
        // terraces: 8 grass levels (2 px each), 4 rock levels and the snow cap (3 px each)
        let lv = hr < 0.5 ? 1 + ((hr * 16) | 0) : hr < 0.78 ? 9 + (((hr - 0.5) / 0.07) | 0) : 13 + (((hr - 0.78) / 0.09) | 0)
        if (lv > 15) lv = 15
        heightMap[o] = lv <= 8 ? lv * 2 : 16 + (lv - 8) * 3
        const g = E[rowNW | ((x - 2) & NM)] - E[rowSE | ((x + 2) & NM)]
        const lit = g < -0.007
        const shaded = g > 0.007
        if (lv >= 13) matMap[o] = shaded ? 16 : 15
        else if (lv >= 9) matMap[o] = lit ? 14 : shaded ? 13 : hs < 26 ? 13 : 12
        else matMap[o] = lit ? 8 : shaded ? 7 : hs < 22 ? 7 : hs > 240 ? 8 : 6
      }
    }
    // forests: little cones of leaves
    const STEP = 5
    for (let gy = 0; gy < N; gy += STEP) {
      for (let gx = 0; gx < N; gx += STEP) {
        const hs = hash8(gy * 977 + gx * 131 + 7)
        const cx = (gx + (hs & 3)) & NM
        const cy = (gy + ((hs >> 2) & 3)) & NM
        const o = (cy << NSHIFT) | cx
        const m = matMap[o]
        if (m < 6 || m > 8) continue
        const h0 = heightMap[o]
        if (h0 > 14) continue
        const f = E[(((cy + 613) & NM) << NSHIFT) | ((N - 1 - cx + 911) & NM)]
        const pr = (f - sea) * 30
        if (pr <= 0 || pr * 255 < hash8(o + 99)) continue
        const r = 2 + ((hs >> 4) & 1)
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const dist = Math.sqrt(dx * dx + dy * dy)
            if (dist > r + 0.3) continue
            const oo = (((cy + dy) & NM) << NSHIFT) | ((cx + dx) & NM)
            if (matMap[oo] < 4) continue
            const nh = h0 + 1 + Math.round((1 - dist / (r + 0.5)) * (r + 1))
            if (nh > heightMap[oo]) {
              heightMap[oo] = nh
              matMap[oo] = dist < 1.1 ? 9 : dist < r - 0.5 ? 10 : 11
            }
          }
        }
      }
    }
    // a start over open water next to land
    let best = -1
    for (let tries = 0; tries < 400; tries++) {
      const x = (rnd() * N) | 0
      const y = (rnd() * N) | 0
      const here = matMap[(y << NSHIFT) | x]
      if (here > 2) continue
      let landNear = 0
      for (let a = 0; a < 8; a++) {
        const xx = (x + Math.cos(a * 0.785) * 120) & NM
        const yy = (y + Math.sin(a * 0.785) * 120) & NM
        if (matMap[(yy << NSHIFT) | xx] >= 4) landNear++
      }
      if (landNear > best && landNear <= 5) { best = landNear; spawnX = x; spawnY = y }
    }
    // clouds: clusters of round puffs. Each cell holds (rank << 4) | thickness; a cloud shows
    // when its rank is under the cover setting, so the slider adds and removes whole clouds.
    cloudN.fill(0)
    for (let i = 0; i < 200; i++) {
      const rank = i & 15
      const cx = rnd() * NC
      const cy = rnd() * NC
      const sc = 0.6 + rnd() * rnd() * 1.25
      const ang = 0.35 + (rnd() - 0.5) * 1.3
      const len = (12 + rnd() * 24) * sc
      const puffs = 4 + ((rnd() * 7) | 0)
      for (let q = 0; q < puffs; q++) {
        const t = (q / (puffs - 1)) * 2 - 1
        const pxc = cx + Math.cos(ang) * t * len + (rnd() - 0.5) * 9 * sc
        const pyc = cy + Math.sin(ang) * t * len + (rnd() - 0.5) * 9 * sc
        const r = (6 + rnd() * 8) * sc * (1 - 0.45 * Math.abs(t))
        const maxT = clamp(Math.round(r * 0.6), 2, CK)
        const ri = Math.ceil(r)
        for (let dy = -ri; dy <= ri; dy++) {
          for (let dx = -ri; dx <= ri; dx++) {
            const d2 = (dx * dx + dy * dy) / (r * r)
            if (d2 > 1) continue
            const tk = Math.max(1, Math.round(Math.sqrt(1 - d2) * maxT))
            const xx = (Math.round(pxc) + dx) & NCM
            const yy = (Math.round(pyc) + dy) & NCM
            const oo = (yy << NCSHIFT) | xx
            if (tk > (cloudN[oo] & 15)) cloudN[oo] = (rank << 4) | tk
          }
        }
      }
    }
    if(territory===3||territory===5)for(let i=0;i<matMap.length;i++){
      if(matMap[i]<4)continue
      const x=i&NM,y=i>>NSHIFT
      if(territory===3&&Math.abs(Math.sin(.039*x+2*Math.cos(.021*y))+Math.sin(.04*y))<.085)matMap[i]=13
      if(territory===5){
        const road=x%34<6||y%34<6
        heightMap[i]=road?3:5+(hash8((x/34|0)*401+(y/34|0))%7)*5
        matMap[i]=road?(x%34===3||y%34===3?4:12):(x%6===0?8:6)
      }
    }
    const sites=fields;fields=[];landCopy=null
    for(const a of sites)prepareField(a)
  }
  // ── state
  let W = 0
  let H = 0
  let fb = new Uint32Array(0)
  let bytes = new Uint8ClampedArray(0)
  let jetMask = new Uint8Array(0)
  let time = 0
  let introT = 0
  let spreadNow = p.spread
  let holding = false
  let holdT = 0
  let pointerOn = false
  let pointerX = 0
  let pointerY = 0
  let pointerIdle = 99
  let burn = 0 // afterburner, eased in after the intro
  let boost = 0 // 0..1: how hard the thrusters are being pushed (hold)
  let dashLeft=0,dashCD=0,burst=0
  function dash(){
    if(dashCD>0)return false
    dashLeft=.5;dashCD=combatFlight?.loadout?.overclock?2.5:5
    return true
  }
  let boostKey = false
  let padThrust = 0 // 0..1: how far a game controller's trigger is squeezed
  let keyTurn = 0 // flying with the keys: −1 left … +1 right
  let keyClimb = 0 // −1 dive … +1 climb
  let keyMode = false // the keys fly the jet until the pointer moves again
  let altGoal = p.altitude // the height the jet is heading for
  let climbV = 0 // how fast it is climbing, px per second (smoothed)
  let climbTilt = 0 // the jet's climb angle, which the chase camera leans with
  let worldDirty = 0 // seconds until the world is rebuilt (waits for a slider to settle)
  let reseat = false
  const cam = { x: 0, y: 0, yaw: 0, alt: p.altitude } // what the view is centred on (yaw: the overhead heading)
  const follow = { x: 0, y: 0, alt: p.altitude } // the same point as it trails the jet; the cockpit locks on instead
  let jets = []
  // Local game extension. An empty list preserves the shared scene's original picture.
  let combatActors = []
  let combatEffects = []
  let combatFlight = null
  const stockRows=sliceA.map((a,i)=>({a,b:sliceB[i],c:sliceC[i]}))
  let maskWidth=JET_W,activeMask=shadowMask
  function updateSilhouette(flight){
    if(!flight){
      activeMask=shadowMask;maskWidth=JET_W
    }else{
      maskWidth=64;activeMask=new Uint8Array(maskWidth*JET_L)
    }
    jetTop.w=maskWidth;jetTop.cells=new Uint8Array(maskWidth*JET_L)
    for(const row of fitted)for(let n=0;n<row.a.length;n++){
      const x=Math.floor(row.a[n]+maskWidth/2),k=Math.round(PIV_K-row.b[n])
      if(x<0||x>=maskWidth||k<0||k>=JET_L)continue
      const i=x+k*maskWidth;activeMask[i]=1;jetTop.cells[i]=1+Math.min(2,(row.c[n]-1)>>4)
    }
  }
  let fitted=stockRows,layoutKey='',damageClock=0
  function applyFlight(value){
    const layout=value?[value.plane||0,value.rotor||0,...(value.evolved||[]),...Object.keys(value.loadout||{}),':',...Object.keys(value.parts||{}),':',...(value.suppressed||[])].join('|'):''
    if(layout!==layoutKey){
      fitted=layout?mountSpecial(fittedSlices(prototypeRows(stockRows,value,PIV_K),value,PIV_K),value,PIV_K):stockRows
      updateSilhouette(value)
      layoutKey=layout
    }
    combatFlight=value
  }
  let weatherCover=0
  let viewportScale = 1
  let combatMarkers = 0
  let colY = new Int32Array(0) // per screen column: the highest row the ground has reached
  let zbuf = new Float32Array(0) // per pixel: how deep into the view the world is, so it can hide a jet behind it
  // the cockpit view is drawn on a larger square sheet and then turned (the horizon rolls)
  let sheetSide = 0
  let sheet = new Uint32Array(0)
  let sheetMask = new Uint8Array(0)
  let sheetColY = new Int32Array(0)
  let sheetZ = new Float32Array(0)
  let pivotY = 0 // the screen row the cockpit view rolls about
  let cockpit = null
  let cockpitDue = 0.3 // seconds until the cockpit is (re)painted; it is done ahead of time, never mid-move
  let colLo = 0 // the columns and rows being drawn (all of them, except on the sheet)
  let colHi = 0
  let rowLo = 0
  let rowHi = 0
  let frameH = 0 // height of the frame on screen (H is the sheet's while the world is drawn on it)
  let backdrop = new Uint32Array(0) // what was behind a jet, kept while it fades in or out
  let sheetBackdrop = new Uint32Array(0)
  // the view: 0 = overhead, 1 = behind the jet, 2 = in the cockpit, and anywhere between while it moves
  const viewIndex = (v) => (v === 'cockpit' ? 2 : v === 'chase' ? 1 : 0)
  let viewTarget = viewIndex(p.view)
  const levelFlight=()=>!!p.levelTop&&viewTarget===0
  const cruise=110
  let priorAltitude=null
  // How much of each view the camera is in. Each weight glides to its goal through three soft
  // stages, so a change starts and ends gently, goes straight from any view to any other, and
  // can be redirected half-way without a jolt.
  const wChase = [0, 0, 0]
  const wCock = [0, 0, 0]
  wChase.fill(viewTarget === 1 ? 1 : 0)
  wCock.fill(viewTarget === 2 ? 1 : 0)
  let vC = wChase[2] // chase
  let vK = wCock[2] // cockpit (what is left over is the overhead view)
  let jetFade = 1 // how solid the leader is drawn: it fades out as the camera moves into it
  let chaseYaw = 0 // heading of the chase camera (lags the jet a little in turns)
  let yawDiff = 0 // how far the chase heading is from the overhead one, kept continuous
  let vQ = 0 // 1 / camera distance: 0 is the flat sprite-stack view
  let vTan = 1 // how steeply the camera looks down
  let vS = 1 // scale at the jet
  let vCx = 0 // where the jet sits on screen
  let vCy = 0
  let vCos = 1
  let vSin = 0
  let vYaw = 0
  let vIn = 0 // 0..1: how far into the cockpit the camera is
  const smoke = new Float32Array(SMOKE_N * SMOKE_F) // x, y, z, born, size, push x, push y, strength, life
  let smokeHead = 0
  let smokeClock = 0
  let vRoll = 0 // the camera's roll (cockpit only)
  let vSteerY = 0 // the screen row that means "hold this height" when pointing to climb or dive
  let vLean = 1 // how steeply the chase camera would look down if nothing were in its way
  let camFix = 0 // how far the chase camera is moved up or down to stay clear of hills and clouds, px
  let camFloor = 0 // the lowest the chase camera may sit right now, px
  let floorS = 0 // the lowest the jet may fly right now (the ground ahead plus clearance), smoothed
  let energy=1, speedNow = p.speed
  // the pilot's head, swaying with the flying (design pixels; right and down are positive)
  let headX = 0
  let headY = 0
  let headVX = 0
  let headVY = 0
  // Smooth flames are not drawn into the picture: the fire layer over it draws them. For each:
  // nozzle x y, a point straight behind it x y, tip x y (frame px), radius at the nozzle,
  // how much larger things are at the tip, thrust 0..1, strength 0..1, how much of the nozzle,
  // middle and tip can be seen, which flame it is, the afterburner setting, and its true
  // length in nozzle radii.
  const flameData = new Float32Array(FLAME_MAX * FLAME_F)
  const flameOut = { count: 0, data: flameData }
  const flameSeen = new Float32Array(FLAME_MAX * 3).fill(1)
  const flameV = [0, 0, 0]
  /** 0..1: how far the cockpit has slid into place round the camera */
  function cockpitIn() {
    const u = clamp((vK - 0.16) / 0.84, 0, 1)
    return u * u * u * (u * (u * 6 - 15) + 10)
  }
  function updateView() {
    const sc = jetSize()
    const lead = jets[0]
    const top = 1 - vC - vK
    vCx = W >> 1
    vIn = vK
    cam.x = follow.x
    cam.y = follow.y
    cam.alt = follow.alt
    if ((vC === 0 && vK === 0) || !lead) {
      // the plain overhead view, exactly
      vQ = 0
      vTan = 1
      vLean = 1
      vS = viewportScale*(combatFlight?.fieldSize ? .79 : 1)
      vCy = H >> 1
      vSteerY = vCy
      vRoll = 0
      jetFade = 1
      vYaw = cam.yaw
    } else {
      // Each view is a camera pose; the frame shows a blend of the three.
      // chase: behind the jet (under boost it closes in a little, which widens the view)
      const dist = clamp(p.chaseDistance, 1, 8) * JET_L * sc * (1 - 0.16 * (combatFlight?.fieldSize?0:boost))
      const zoomIn = combatFlight?.approach==null ? 1 : .68+.32*clamp((combatFlight.approach-2)/2,0,1)
      const zoom = zoomIn*Math.max(1, (clamp(p.chaseSize, 0.05, 0.6) * W) / (JET_W * sc))
      // cockpit: at the pilot's eyes, looking at a point ahead of the nose
      const focalIn = W * 0.6 * (1 - 0.1 * (combatFlight?.fieldSize?0:boost))
      const ahead = COCKPIT_LOOK * vK
      const sn = Math.sin(lead.yaw)
      const cs = Math.cos(lead.yaw)
      cam.x += (lead.x + sn * ahead - follow.x) * vK
      cam.y += (lead.y - cs * ahead - follow.y) * vK
      cam.alt += (lead.z + COCKPIT_EYE * sc - follow.alt) * vK
      vQ = vC / dist + vK / COCKPIT_LOOK
      vS = viewportScale * Math.exp(top*Math.log(combatFlight?.fieldSize ? .79 : 1) + vC * Math.log(zoom) + vK * Math.log(focalIn / COCKPIT_LOOK))
      // how steeply it looks down: 45° overhead, the chase angle behind, level in the cockpit.
      // The chase camera drops behind the jet as it climbs and rises over it as it dives, and
      // camFix lifts or lowers it to stay clear of the hills and out of the cloud layer.
      const angle = (45 * top + clamp(p.chaseAngle, 2, 40) * vC) * (Math.PI / 180)
      vLean = Math.tan(angle) - 0.5 * climbTilt * vC
      // Keep the first runway in view as the player crosses the island.
      if(combatFlight?.approach!=null){
        const t=combatFlight.approach,blend=clamp((3.7-t)/1.4,0,1)
        vLean+=Math.max(0,Math.min(1.4,lead.z/Math.max(90,285-t*p.speed)+.20)-vLean)*blend*vC
      }
      const free = 1 - vK
      vTan = Math.max(vLean + camFix * vQ * free, (camFloor - cam.alt) * vQ * free, (2 - cam.alt) * vQ)
      // where the jet (or, in the cockpit, the horizon) sits in the frame; a climb drops the horizon
      const focal = vS / vQ
      const cyChase = (H >> 1) + H * (0.14 - 0.03 * (combatFlight?.fieldSize?0:boost))
      const cyIn = pivotY + focal * Math.tan(clamp(lead.pitch * 0.8, -0.6, 0.6))
      vCy = top * (H >> 1) + vC * cyChase + vK * cyIn
      vSteerY = top * (H >> 1) + vC * cyChase + vK * H * 0.34
      // in the cockpit the view rolls and turns exactly with the jet
      vRoll = combatFlight?.fieldSize?0:lead.roll*vK
      const behind = cam.yaw + yawDiff
      vYaw = cam.yaw + yawDiff * (vC + vK) + wrapAngle(-lead.yaw - behind) * vK
      // the jet fades away as the camera moves into it
      const f = clamp((vK - 0.12) / 0.4, 0, 1)
      jetFade = 1 - f * f * (3 - 2 * f)
    }
    vCos = Math.cos(vYaw)
    vSin = Math.sin(vYaw)
  }
  /** how long the afterburner flames are, in jet pixels (before the flicker) */
  function flameLength() {
    return (0.07 + 0.17 * p.afterburner) * JET_L * burn * clamp(1.6 - spreadNow * 0.6, 0, 1) * (1 + 1.6 * boost + 2.3 * burst)
  }
  /** how far the flames bend: the exhaust trails round the inside of a turn */
  function flameBend() {
    const lead = jets[0]
    return lead ? clamp(lead.yawRate / Math.max(0.1, p.agility), -1, 1) * 0.36 : 0
  }
  const groundAt = (x, y) => heightMap[terrainIndex(x,y)]
  /** the tallest ground under a jet and along the next stretch of its path */
  function groundAhead(j, speed) {
    const sn = Math.sin(j.yaw)
    const cs = Math.cos(j.yaw)
    let top = 0
    for (let i = 0; i <= 4; i++) {
      const d = speed * 0.16 * i
      for (let side = -1; side <= 1; side++) {
        const h = groundAt(j.x + sn * d + cs * side * 7, j.y - cs * d + sn * side * 7)
        if (h > top) top = h
      }
    }
    return top
  }
  const jetSize = () => clamp(p.jetScale || 1, 0.4, 2)
  const formX = () => JET_W * 1.2 * jetSize() + 2
  const formY = () => JET_L * 0.74 * jetSize()
  function resetFlight(start) {
    smoke.fill(0);damageClock=0;energy=1;dashLeft=dashCD=burst=0
    const yaw=start?.yaw??.9,sx=start?.x??spawnX,sy=start?.y??spawnY
    priorAltitude=null
    const startZ=levelFlight()?cruise:p.altitude
    jets = [makeJet(sx,sy,startZ,yaw)]
    cam.x = follow.x = sx
    cam.y = follow.y = sy
    cam.yaw = start?0:-yaw*p.cameraFollow
    if(start){
      wChase.fill(viewTarget===1?1:0);wCock.fill(viewTarget===2?1:0)
      vC=wChase[2];vK=wCock[2]
      keyMode=true;pointerOn=false
    }
    cam.alt = follow.alt = startZ
    camFix = 0
    camFloor = 0
    floorS = 0
    chaseYaw = -yaw
    yawDiff = wrapAngle(chaseYaw - cam.yaw)
    introT = p.intro ? 0 : 99
    burn = p.intro ? 0 : 1
    altGoal = p.altitude
    climbV = 0
    climbTilt = 0
    boost = 0
  }
  function syncWingmen() {
    const want = 1 + clamp(Math.round(p.wingmen), 0, 2)
    const lead = jets[0]
    while (jets.length < want) {
      const side = jets.length === 1 ? -1 : 1
      const j = makeJet(
        lead.x + Math.cos(lead.yaw) * side * formX() - Math.sin(lead.yaw) * formY(),
        lead.y + Math.sin(lead.yaw) * side * formX() + Math.cos(lead.yaw) * formY(),
        lead.z, lead.yaw,
      )
      jets.push(j)
    }
    if (jets.length > want) jets.length = want
  }
  rebuildPalettes()
  buildWorld()
  resetFlight()
  syncWingmen()
  function setParams(next) {
    const prev = p
    p = { ...next }
    if (prev.seed !== p.seed) { worldDirty = 0.2; reseat = true }
    if (prev.land !== p.land) worldDirty = 0.2
    if (
      prev.timeOfDay !== p.timeOfDay || prev.bodyColor !== p.bodyColor ||
      prev.accentColor !== p.accentColor || prev.canopyColor !== p.canopyColor
    ) rebuildPalettes()
    if (prev.intro !== p.intro && p.intro) { introT = 0; burn = 0 }
    if (prev.view !== p.view) {
      viewTarget = viewIndex(p.view)
      if(p.levelTop&&(p.view==='top'||prev.view==='top'))pointerOn=false
    }
    syncWingmen()
  }
  function resize(w, h) {
    W = Math.max(8, w | 0)
    H = Math.max(8, h | 0)
    const buf = new ArrayBuffer(W * H * 4)
    fb = new Uint32Array(buf)
    bytes = new Uint8ClampedArray(buf)
    jetMask = new Uint8Array(W * H)
    colY = new Int32Array(W)
    zbuf = new Float32Array(W * H)
    // the square sheet reaches every corner of the frame however far the view is rolled
    pivotY = Math.round(H * 0.34)
    cockpit = null
    cockpitDue = 0.3
    const tall = Math.max(pivotY, H - pivotY)
    sheetSide = (Math.ceil(Math.sqrt((W / 2) * (W / 2) + tall * tall)) + 2) * 2
    sheet = new Uint32Array(sheetSide * sheetSide)
    sheetMask = new Uint8Array(sheetSide * sheetSide)
    sheetColY = new Int32Array(sheetSide)
    sheetZ = new Float32Array(sheetSide * sheetSide)
    backdrop = new Uint32Array(W * H)
    sheetBackdrop = new Uint32Array(sheetSide * sheetSide)
    updateView()
  }
  function pointerMove(x, y) {
    keyMode = false
    pointerOn = true
    pointerX = x
    pointerY = y
    pointerIdle = 0
  }
  function pointerLeave() {
    pointerOn = false
    holding = false
  }
  function press() {
    holding = true
    holdT = 0
  }
  function release() {
    holding = false
  }
  /**
   * Arrow keys / WASD or a game controller's stick: turn −1..1, climb −1..1, whether the boost
   * key is down, and how far a controller's trigger is squeezed (0..1: it opens the thrusters
   * part of the way).
   */
  function setKeys(turn, climb, boostHeld, thrust = 0) {
    keyTurn = clamp(turn, -1, 1)
    keyClimb = levelFlight()?0:clamp(climb, -1, 1)
    boostKey = boostHeld
    padThrust = clamp(thrust, 0, 1)
    if (keyTurn !== 0 || keyClimb !== 0) keyMode = true
  }
  /** on to the next view: overhead → behind the jet → cockpit → overhead */
  function toggleView() {
    viewTarget = (viewTarget + 1) % 3
  }
  function replayIntro() {
    introT = 0
    burn = 0
  }
  // ── simulation
  function step(dtRaw) {
    const dt = clamp(dtRaw, 0, 0.05)
    time += dt
    introT += dt
    pointerIdle += dt
    if (holding) holdT += dt
    if (worldDirty > 0) {
      worldDirty -= dt
      if (worldDirty <= 0) {
        buildWorld()
        if(combatFlight)reseat=false
        if (reseat) {
          const dx = spawnX - jets[0].x
          const dy = spawnY - jets[0].y
          for (const j of jets) { j.x += dx; j.y += dy; j.trailLen = 0; j.lastTrailX = j.x; j.lastTrailY = j.y }
          follow.x += dx
          follow.y += dy
          reseat = false
        }
      }
    }
    if (!cockpit && W > 0) {
      cockpitDue -= dt
      if (cockpitDue <= 0) cockpitArt()
    }
    const introDone = introT > 1.9
    burn += ((introDone ? 1 : 0) - burn) * (1 - Math.exp(-dt * 5))
    // holding down opens the thrusters: longer flames, more speed
    const pushing = introDone && ((holding && holdT >= HOLD) || boostKey)
    const boostGoal = pushing ? 1 : introDone ? padThrust : 0
    boost += (boostGoal - boost) * (1 - Math.exp(-dt * (boostGoal > boost ? 5 : 2.4)))
    if (boost < 0.0005 && boostGoal === 0) boost = 0
    const fixed=levelFlight()
    if(fixed){
      priorAltitude??={z:jets[0].z,goal:altGoal}
      follow.alt=jets[0].z=altGoal=cruise
      climbV=climbTilt=keyClimb=0
    }else if(priorAltitude){
      const j=jets[0]
      follow.alt=j.z=Math.max(priorAltitude.z,groundAt(j.x,j.y)+p.clearance)
      altGoal=priorAltitude.goal
      priorAltitude=null;floorS=0
    }
    // Kinetic energy changes gradually with vertical velocity and sustained G load.
    const lift=clamp(climbV/Math.max(1,p.speed*.55),-1,1)
    const turnLoad=clamp(Math.abs(jets[0].yawRate)/1.6,0,1)
    energy=combatFlight?energy+(1-(.21*lift+.16*turnLoad**2)*(1-.6*boost)-energy)*(1-Math.exp(-dt*1.45)):1
    dashCD=Math.max(0,dashCD-dt);dashLeft=Math.max(0,dashLeft-dt)
    if(dashCD<1e-7)dashCD=0
    burst=dashLeft>0?Math.min(1,(.5-dashLeft)*14,dashLeft*5):0
    const throttle=1+(clamp(p.boost,1,4)-1)*boost
    const speed=combatFlight?.docked&&dashLeft<=0?0:p.speed*energy*(combatFlight?.speed||1)*(throttle+(Math.max(4.1,throttle+.85)-throttle)*burst)
    speedNow = speed
    spreadNow += (p.spread - spreadNow) * (1 - Math.exp(-dt * 11))
    const lead = jets[0]
    const maxRate = Math.max(0.1, p.agility) * (combatFlight?.agility ? combatFlight.agility / 1.25 : 1)
    // how low and how high it may fly: it skims whatever ground lies ahead, with a little
    // room to spare, so it can get close but never hit anything; the ceiling is a setting
    const clearance = clamp(p.clearance, 2, 60)
    const floorNow = fixed?0:groundAhead(lead, speed) + clearance
    if (floorS === 0) floorS = floorNow
    floorS += (floorNow - floorS) * (1 - Math.exp(-dt * (floorNow > floorS ? 9 : 3)))
    const altLo = floorS
    const altHi = Math.max(altLo, p.altitude, clamp(p.ceiling, 20, 900))
    const climbMax = speed * 0.55
    const chase = !fixed && vC + vK > 0.5 // flying from behind or from the seat
    // where to turn and, from behind, how high to fly
    let want = 0
    let flown = false // true while the player is choosing the height
    const stick = p.invertY ? -1 : 1 // like a flight stick, down climbs and up dives
    const steering = p.followPointer && pointerOn && pointerIdle < 5
    if (!introDone) {
      want = 0
    } else if (keyMode || (combatFlight && (Math.abs(keyTurn) > .02 || ((combatFlight.fieldSize||combatFlight.approach!=null)&&!steering)))) {
      want = keyTurn * maxRate
      altGoal += keyClimb * stick * climbMax * dt
      flown = true
    } else if (steering && (chase || project(lead.x, lead.y, lead.z))) {
      const vx = pointerX - prX
      const vy = pointerY - prY
      if (chase) {
        // from behind: point left or right of the jet to turn, above or below it to climb or dive
        const t = clamp((pointerX - vCx) / (W * 0.26), -1, 1)
        if (Math.abs(t) > 0.06) want = t * maxRate
        const raw = pointerY < vSteerY ? (vSteerY - pointerY) / Math.max(1, vSteerY) : -(pointerY - vSteerY) / Math.max(1, H - vSteerY)
        const up = stick * Math.sign(raw) * Math.max(0, Math.abs(raw) - 0.08) / 0.92
        altGoal = up >= 0 ? p.altitude + up * (altHi - p.altitude) : p.altitude + up * (p.altitude - altLo)
        flown = true
      } else {
        flown = true // overhead: keep the height it was flown to
        if (vx * vx + vy * vy > (combatFlight ? 7 : 18) ** 2) {
        const fx = vx * vCos + vy * vSin
        const fy = -vx * vSin + vy * vCos
          const err = wrapAngle(Math.atan2(fx, -fy) - lead.yaw)
          want = clamp(err * (combatFlight ? 4.5 : 2.6), -maxRate, maxRate)
        }
      }
    } else {
      want = maxRate * (0.62 * Math.sin(time * 0.31 + 1.3) + 0.38 * Math.sin(time * 0.73 + 0.4) + 0.22 * Math.sin(time * 0.17))
      want = clamp(want, -maxRate, maxRate)
    }
    lead.yawRate += (want - lead.yawRate) * (1 - Math.exp(-dt * (combatFlight ? 10 : 2.6)))
    lead.yaw += lead.yawRate * dt
    const bankMax = (p.bank * Math.PI) / 180
    const rollTarget = clamp(lead.yawRate / maxRate, -1, 1) * bankMax
    lead.roll += (rollTarget - lead.roll) * (1 - Math.exp(-dt * (combatFlight ? 10 : 5)))
    lead.vx = Math.sin(lead.yaw) * speed
    lead.vy = -Math.cos(lead.yaw) * speed
    if(combatFlight?.fieldSize&&dt>0){
      // Let the pilot steer away. Only the component crossing a border is stopped.
      const limit=combatFlight.fieldSize
      lead.vx=clamp(lead.vx,-lead.x/dt,(limit-lead.x)/dt)
      lead.vy=clamp(lead.vy,-lead.y/dt,(limit-lead.y)/dt)
      speedNow=Math.hypot(lead.vx,lead.vy)
    }
    lead.x+=lead.vx*dt;lead.y+=lead.vy*dt
    if(!combatFlight?.docked&&territory===7)lead.x+=dt*(23*Math.sin(time*1.7)+17*Math.cos(time*.77))
    if(!fixed){
      // height: left alone it drifts back to cruising; it climbs and dives at a limited rate
      if (!flown) altGoal += (p.altitude - altGoal) * (1 - Math.exp(-dt * 0.9))
      altGoal = clamp(altGoal, altLo, altHi)
      let dz = (altGoal + Math.sin(time * 0.9) * 1.5 - lead.z) * (1 - Math.exp(-dt * 3))
      dz = clamp(dz, -climbMax * dt, climbMax * dt)
      if(!combatFlight?.docked&&territory===3&&Math.sin(time*1.1+lead.x*.009)>.28)dz+=dt*42
      lead.z += dz
      // last resort: never closer to what is right underneath than most of the clearance
      const hard = groundAt(lead.x, lead.y) + clearance * 0.7
      if (lead.z < hard) lead.z += (hard - lead.z) * (1 - Math.exp(-dt * 22))
      climbV += (dz / Math.max(dt, 1e-4) - climbV) * (1 - Math.exp(-dt * 6))
      // nose up in a climb, down in a dive (the gentle cruise bob does not count)
      const climbing = Math.sign(climbV) * Math.max(0, Math.abs(climbV) - 3)
      climbTilt = clamp((climbing / Math.max(20, speed)) * 1.25, -0.5, 0.5)
    }
    const pitchTarget = Math.abs(lead.yawRate / maxRate) * 0.1 + climbTilt
    lead.pitch += (pitchTarget - lead.pitch) * (1 - Math.exp(-dt * 4))
    // the pilot's head: it leans into a turn, sinks in a climb and under thrust, lifts in a
    // dive, and is never quite still. On a soft spring, so it overshoots a little and settles.
    const hxGoal = clamp(lead.yawRate / maxRate, -1, 1) * 6.4 + Math.sin(time * 0.53) * 0.3
    const hyGoal = clamp(climbTilt / 0.5, -1, 1) * 3.4 + boost * 1.6 + Math.sin(time * 0.71 + 1) * 0.25
    headVX += ((hxGoal - headX) * 64 - headVX * 11) * dt
    headVY += ((hyGoal - headY) * 64 - headVY * 11) * dt
    headX = clamp(headX + headVX * dt, -8, 8)
    headY = clamp(headY + headVY * dt, -5, 5)
    // wingmen hold formation
    for (let i = 1; i < jets.length; i++) {
      const j = jets[i]
      const side = i === 1 ? -1 : 1
      const tx = lead.x + Math.cos(lead.yaw) * side * formX() - Math.sin(lead.yaw) * formY()
      const ty = lead.y + Math.sin(lead.yaw) * side * formX() + Math.cos(lead.yaw) * formY()
      const k = 1 - Math.exp(-dt * 3.2)
      const ox = j.x
      const oy = j.y
      j.x += lead.vx * dt + (tx - (j.x + lead.vx * dt)) * k
      j.y += lead.vy * dt + (ty - (j.y + lead.vy * dt)) * k
      j.vx = (j.x - ox) / Math.max(dt, 1e-4)
      j.vy = (j.y - oy) / Math.max(dt, 1e-4)
      j.yaw += wrapAngle(lead.yaw - j.yaw) * (1 - Math.exp(-dt * 4))
      j.roll += (lead.roll - j.roll) * (1 - Math.exp(-dt * 3.2))
      j.pitch = lead.pitch
      j.z += (lead.z + Math.sin(time * 1.1 + i * 2) * 1.2 - j.z) * (1 - Math.exp(-dt * 3))
      j.z = fixed?cruise:Math.max(j.z, groundAt(j.x, j.y) + clearance * 0.7)
    }
    for (const j of jets) {
      const gNow = clamp(Math.abs(lead.yawRate) / maxRate + boost * 0.9 + Math.abs(climbTilt), 0, 1)
      j.g += (gNow - j.g) * (1 - Math.exp(-dt * 2.5))
      // wingtip trails
      const ddx = j.x - j.lastTrailX
      const ddy = j.y - j.lastTrailY
      if (ddx * ddx + ddy * ddy > 6.25) {
        j.lastTrailX = j.x
        j.lastTrailY = j.y
        const ax = axes(j)
        for (let w = 0; w < 2; w++) {
          const sc = jetSize()
          const tip=j===jets[0]?tips[combatFlight?.plane||0]:tips[0]
          const a = (w===0?-tip[0]:tip[0])*sc
          const b = (PIV_K - tip[1]) * sc
          const hy = (WINGTIP_Y - PIV_Y) * sc
          const o = j.trailHead * 4
          j.trail[w][o] = j.x + a * ax.rx + b * ax.fx + hy * ax.ux
          j.trail[w][o + 1] = j.y + a * ax.ry + b * ax.fy + hy * ax.uy
          j.trail[w][o + 2] = j.z + a * ax.rz + b * ax.fz + hy * ax.uz
          j.trail[w][o + 3] = time
        }
        j.trailHead = (j.trailHead + 1) % TRAIL_N
        if (j.trailLen < TRAIL_N) j.trailLen++
      }
    }
    // a little dark smoke off the end of each flame, left hanging in the air behind the jet
    damageClock-=dt
    if(combatFlight?.parts&&damageClock<=0){
      damageClock=.044
      const ax=axes(lead),scale=jetSize()
      for(const part in combatFlight.parts){
        const [a,b]=smokePoints[part],o=smokeHead*SMOKE_F
        smoke[o]=lead.x+scale*(a*ax.rx+b*ax.fx+3*ax.ux)
        smoke[o+1]=lead.y+scale*(a*ax.ry+b*ax.fy+3*ax.uy)
        smoke[o+2]=lead.z+scale*(a*ax.rz+b*ax.fz+3*ax.uz)
        smoke[o+3]=time;smoke[o+4]=scale*(3.8+hash8(smokeHead*13)/128)
        smoke[o+5]=-lead.vx*.38;smoke[o+6]=-lead.vy*.38
        smoke[o+7]=1;smoke[o+8]=1.65
        smokeHead=(smokeHead+1)%SMOKE_N
      }
    }
    smokeClock += dt
    const every = 0.034 - 0.012 * boost
    if (smokeClock >= every && burn > 0.6 && p.afterburner > 0.05 && spreadNow < 2) {
      smokeClock = 0
      const len = flameLength()
      const sc = jetSize()
      for (let i = 0; i < jets.length; i++) {
        const j = jets[i]
        const ax = axes(j)
        const side = (smokeHead + i) & 1 ? 1 : -1
        const t = len * 0.78
        const a = (side * ENGINE_A*(combatFlight?.nozzle||1) + flameBend() * ((t * t) / Math.max(1, len))) * sc
        const b = (PIV_K - NOZZLE_K - t) * sc
        const hy = (ENGINE_Y - PIV_Y) * sc
        const o = smokeHead * SMOKE_F
        smoke[o] = j.x + a * ax.rx + b * ax.fx + hy * ax.ux
        smoke[o + 1] = j.y + a * ax.ry + b * ax.fy + hy * ax.uy
        smoke[o + 2] = j.z + a * ax.rz + b * ax.fz + hy * ax.uz
        smoke[o + 3] = time
        smoke[o + 4] = (1.3 + (hash8(smokeHead * 31 + 7) / 255) * 1.2) * sc
        smoke[o + 5] = -lead.vx * 0.3 + (hash8(smokeHead * 17 + 3) - 128) * 0.05
        smoke[o + 6] = -lead.vy * 0.3 + (hash8(smokeHead * 13 + 5) - 128) * 0.05
        smoke[o + 7] = (0.46 + 0.36 * boost) * clamp(p.afterburner * 1.4, 0, 1)
        smoke[o + 8] = 0.75 + 0.5 * boost + (hash8(smokeHead * 5) / 255) * 0.3
        smokeHead = (smokeHead + 1) % SMOKE_N
      }
    }
    // the view weights glide to their goals (three soft stages each)
    const goC = viewTarget === 1 ? 1 : 0
    const goK = viewTarget === 2 ? 1 : 0
    const ease = 1 - Math.exp((-dt * 7.6) / clamp(p.transition, 0.2, 8))
    let settled = true
    for (let i = 0; i < 3; i++) {
      wChase[i] += ((i === 0 ? goC : wChase[i - 1]) - wChase[i]) * ease
      wCock[i] += ((i === 0 ? goK : wCock[i - 1]) - wCock[i]) * ease
      if (Math.abs(wChase[i] - goC) > 0.0004 || Math.abs(wCock[i] - goK) > 0.0004) settled = false
    }
    if (settled) {
      wChase.fill(goC)
      wCock.fill(goK)
    }
    vC = wChase[2]
    vK = wCock[2]
    // camera: ahead of the leader, turning part of the way with it
    const look = (combatFlight?.fieldSize?10:22 + 16 * boost) * (1 - vC - vK)
    const tx = lead.x + Math.sin(lead.yaw) * look
    const ty = lead.y - Math.cos(lead.yaw) * look
    const kc = 1 - Math.exp(-dt * 3.5)
    follow.x += lead.vx * dt + (tx - (follow.x + lead.vx * dt)) * kc
    follow.y += lead.vy * dt + (ty - (follow.y + lead.vy * dt)) * kc
    cam.yaw += ((combatFlight?.fieldSize?0:-lead.yaw * clamp(p.cameraFollow, 0, 1)) - cam.yaw) * (1 - Math.exp(-dt * (combatFlight ? 4 : 1.6)))
    follow.alt += (lead.z - follow.alt) * (1 - Math.exp(-dt * 3))
    // the chase camera keeps clear of the hills behind the jet, and stays out of the cloud
    // layer: under it while the jet is low, over it otherwise
    let fix = 0
    camFloor = 0
    if (vC > 0.3 && vQ > 1e-4) {
      const back = 1 / vQ
      const gx = cam.x + vSin * back
      const gy = cam.y + vCos * back
      let top = 0
      for (let iy = -1; iy <= 1; iy++) for (let ix = -1; ix <= 1; ix++) top = Math.max(top, groundAt(gx + ix * 9, gy + iy * 9))
      camFloor = top + 5
      const nominal = follow.alt + vLean * back
      let want = Math.max(nominal, camFloor)
      if (want > CLOUD_ALT - 3 && want < ZTOP + 3) want = lead.z < CLOUD_ALT - 8 ? Math.max(camFloor, CLOUD_ALT - 3) : ZTOP + 3
      fix = want - nominal
    }
    camFix += (fix - camFix) * (1 - Math.exp(-dt * 7))
    // the chase camera sits behind the jet and swings round a beat late in turns
    chaseYaw += (-lead.yaw - chaseYaw) * (1 - Math.exp(-dt * (combatFlight ? 8 : 3.4)))
    const raw = chaseYaw - cam.yaw
    if (vC === 0 && vK === 0) yawDiff = wrapAngle(raw)
    else yawDiff += wrapAngle(raw - yawDiff)
    updateView()
  }
  // the jet's own axes in the world (x right, y down the map, z up)
  // ── drawing
  //
  // One camera covers both views. A world point lands on screen at
  //   scale = S / (1 + q·depth)     x = Cx + scale·across     y = Cy − scale·(height + slope·depth)
  // With q = 0 this is the flat sprite-stack view: every layer is drawn one pixel above the last.
  // Raising q brings the camera in behind the jet: far things shrink and a horizon appears.
  // Switching views only slides q, the slope, the scale and the heading, so there is no cut.
  const sjx = new Float64Array(3)
  const sjy = new Float64Array(3)
  const srx = new Float64Array(3)
  const sry = new Float64Array(3)
  const sfx = new Float64Array(3)
  const sfy = new Float64Array(3)
  const sic = new Float64Array(3)
  const rowNow = new Int32Array(64) // screen row of every height at this depth step
  const rowPrev = new Int32Array(64) // … and at the step before
  const offX = new Float32Array(64)
  const offY = new Float32Array(64)
  const sliceOrder = new Int32Array(JET_H)
  const sliceKey = new Float64Array(JET_H)
  let prX = 0
  let prY = 0
  let prM = 0
  let prV = 0
  /** world point → screen (prX, prY) and its scale (prM); false when it is behind the camera */
  function project(x, y, z) {
    const dx = x - cam.x
    const dy = y - cam.y
    const depth = -(dx * vSin + dy * vCos)
    const den = 1 + vQ * depth
    if (den < 0.12) return false
    prV = depth
    prM = vS / den
    prX = vCx + prM * (dx * vCos - dy * vSin)
    prY = vCy - prM * (z - cam.alt + vTan * depth)
    return true
  }
  // The islands and clouds, drawn from the nearest ground to the farthest. Every ground pixel
  // is a column of stacked layers: its top is drawn where the column ends and its wall where it
  // starts, and a pixel that is already taken stays taken (nearer things win).
  function drawWorld() {
    const _fb = fb
    const _zb = zbuf
    if (rowLo === 0 && rowHi === H && colLo === 0 && colHi === W) {
      _fb.fill(0)
      _zb.fill(1e9)
    } else {
      for (let y = rowLo; y < rowHi; y++) {
        _fb.fill(0, y * W + colLo, y * W + colHi)
        _zb.fill(1e9, y * W + colLo, y * W + colHi)
      }
    }
    colY.fill(rowHi)
    const c = vCos
    const s = vSin
    const q = vQ
    const S = vS
    const tn = vTan
    const Cx = vCx
    const Cy = vCy
    const A = cam.alt
    // Wrap in world metres. N counts samples, not metres on an 8192 m battlefield.
    const span=N<<cellShift
    const bx = cam.x - Math.floor(cam.x / span) * span + span * 2
    const by = cam.y - Math.floor(cam.y / span) * span + span * 2
    const rankMax = Math.round(clamp(p.clouds+weatherCover, 0, 1) * 16)
    const cloudsOn = rankMax > 0
    const cdx = (time * 7) % NC
    const cdy = (time * 3) % NC
    const csx = sunX * CLOUD_ALT - cdx + NC
    const csy = sunY * CLOUD_ALT - cdy + NC
    const tW1 = ((time * 6) | 0) & 1023
    const tW2 = ((time * 4) | 0) & 1023
    const tF = (time * 36) | 0
    const tide=Math.floor(time*(territory===7?16:6)),crest=territory===7?201:231
    const foamEdge=territory===6?pack(76,132,188):territory===3?pack(207,149,141):pack(128,208,221)
    const iceEdge=pack(108,176,208),melt=pack(255,183,45),coal=pack(114,52,52)
    const panel=pack(67,102,127),glass=pack(118,185,197)
    const street=pack(214,181,114),neon=pack(251,195,97),track=pack(57,74,94)
    const sx = sunX
    const sy = sunY
    const isc = 1 / jetSize()
    const reach = JET_L * 0.75 * jetSize() + 3
    const airborne=p.shadow&&combatActors.find(a=>a.type==='boss'&&!a.ground&&!a.marine&&!a.masked&&!a.dead&&structures[a.model])
    const hull=airborne&&footprint(airborne.model)
    const dxHull=hull?bx+airborne.x-cam.x+sx*airborne.z:0,dyHull=hull?by+airborne.y-cam.y+sy*airborne.z:0
    const rcHull=hull?Math.cos(airborne.yaw)/sizes[airborne.model]:0,rsHull=hull?Math.sin(airborne.yaw)/sizes[airborne.model]:0
    let nShadow = 0
    if (p.shadow && introT > 0.3) {
      for (let j = 0; j < jets.length && j < 3; j++) {
        const jet = jets[j]
        const ax = axes(jet)
        sjx[j] = bx + (jet.x - cam.x) + sx * jet.z
        sjy[j] = by + (jet.y - cam.y) + sy * jet.z
        const cs = Math.cos(jet.yaw)
        const sn = Math.sin(jet.yaw)
        srx[j] = cs
        sry[j] = sn
        sfx[j] = sn
        sfy[j] = -cs
        sic[j] = 1 / (Math.max(0.3, Math.abs(ax.cr)) * jetSize())
        nShadow++
      }
    }
    const _h = heightMap
    const _m = matMap
    const _cn = cloudN
    const _nz = nz
    const _cy = colY
    const hzR = hazeCol & 255
    const hzG = (hazeCol >> 8) & 255
    const hzB = (hazeCol >> 16) & 255
    const mixHaze = (col, keep, fog) =>
      ((255 << 24) |
        (((((col >> 16) & 255) * keep + hzB * fog) >> 8) << 16) |
        (((((col >> 8) & 255) * keep + hzG * fog) >> 8) << 8) |
        (((col & 255) * keep + hzR * fog) >> 8)) >>> 0
    // start where the tallest thing sits on the bottom row; stop when the sea leaves the top
    // of the frame, or at the view distance once there is a horizon
    // (a camera down among the hills and clouds starts right in front of itself instead)
    const below = rowHi - Cy
    const nearest = q > 0 ? -0.85 / q : -1e9
    const camHigh = q > 0 ? A + tn / q : 1e9
    const dn = S * tn + q * below
    let v = camHigh > ZTOP + 1 && dn > 1e-6 ? Math.max(nearest, (S * (A - ZTOP) - below) / dn - 2) : nearest
    // from higher up it sees further, and the haze starts further out
    const viewDist = VIEW_DIST + 3 * A
    const fogStart = FOG_START + 2 * A
    const above = Cy - rowLo + 2
    let vEnd = viewDist
    if (S * tn > q * above) vEnd = Math.min(viewDist, (S * A + above) / (S * tn - q * above))
    let den = 1 + q * v
    let m = S / den
    let R = Cy - m * (tn * v - A) + EPS
    for (let z = 0; z <= ZTOP; z++) rowNow[z] = Math.floor(R - m * z)
    const rowsK = S * (tn + q * A)
    for (let guard = 0; v < vEnd && guard < 4000; guard++) {
      // one step deeper: about one screen row of sea, never coarser than a few pixels across
      let dv = (den * den) / rowsK
      const cap = (2.5 * den) / S
      if (dv > cap) dv = cap
      if (dv < 0.5) dv = 0.5
      v += dv
      den = 1 + q * v
      m = S / den
      R = Cy - m * (tn * v - A) + EPS
      for (let z = 0; z <= ZTOP; z++) {
        rowPrev[z] = rowNow[z]
        rowNow[z] = Math.floor(R - m * z)
      }
      const inv = den / S
      const ax = c * inv
      const ay = -s * inv
      let wx = bx - Cx * ax - v * s
      let wy = by - Cx * ay - v * c
      // distance haze: colours step towards the horizon colour, a few shades at a time
      let fog = 0
      if (q > 0 && v > fogStart) {
        const f = (v - fogStart) / (viewDist - fogStart)
        fog = Math.min(256, ((Math.sqrt(f) * FOG_STEPS + 0.5) | 0) * (256 / FOG_STEPS)) | 0
      }
      const keep = 256 - fog
      const fine = inv < 1.8
      wx += ax * colLo
      wy += ay * colLo
      for (let px = colLo; px < colHi; px++, wx += ax, wy += ay) {
        // clouds: a stack of up to CK layers floating at CLOUD_ALT
        if (cloudsOn) {
          const cv = _cn[((((wy - cdy + NC) | 0) & NCM) << NCSHIFT) | (((wx - cdx + NC) | 0) & NCM)]
          if (cv !== 0 && cv >> 4 < rankMax) {
            const tk = cv & 15
            const zt = CLOUD_ALT + tk - 1
            let y0 = rowNow[zt]
            let y1 = rowPrev[zt]
            if (y0 < rowLo) y0 = rowLo
            if (y1 > rowHi) y1 = rowHi
            if (y0 < y1) {
              let col = cloudTop[tk - 1]
              if (fog > 0) col = mixHaze(col, keep, fog)
              for (let y = y0, o = y0 * W + px; y < y1; y++, o += W) {
                // the thinnest rim is a checker, so the cloud edge is soft
                if (_fb[o] !== 0 || (tk === 1 && ((px + y) & 1) === 0)) continue
                _fb[o] = col
                _zb[o] = v
              }
            }
            // its underside, when the camera is below the clouds
            let u0 = rowPrev[CLOUD_ALT]
            let u1 = rowNow[CLOUD_ALT]
            if (u0 < u1) {
              if (u0 < rowLo) u0 = rowLo
              if (u1 > rowHi) u1 = rowHi
              const col = fog > 0 ? mixHaze(cloudUnder, keep, fog) : cloudUnder
              for (let y = u0, o = u0 * W + px; y < u1; y++, o += W) {
                if (_fb[o] !== 0 || (tk === 1 && ((px + y) & 1) === 0)) continue
                _fb[o] = col
                _zb[o] = v
              }
            }
            for (let k = tk - 2; k >= 0; k--) {
              let ya = rowPrev[CLOUD_ALT + k + 1]
              let yb = rowPrev[CLOUD_ALT + k]
              if (ya < rowLo) ya = rowLo
              if (yb > rowHi) yb = rowHi
              if (ya >= yb) continue
              let col = cloudSide[k]
              if (fog > 0) col = mixHaze(col, keep, fog)
              for (let y = ya, o = ya * W + px; y < yb; y++, o += W) {
                if (_fb[o] === 0) { _fb[o] = col; _zb[o] = v }
              }
            }
          }
        }
        // terrain
        const gx = wx | 0
        const gy = wy | 0
        const idx = terrainIndex(gx,gy)
        const h = territory===7&&_m[idx]<4?Math.round(2+2*Math.sin(gx*.086+gy*.052+time*3)):_h[idx]
        let cY = _cy[px]
        const yT = rowNow[h]
        let yR = rowPrev[h]
        if (yT >= cY && yR >= cY) continue
        const mat = _m[idx]
        // shadows: clouds, then the jets
        let shade = 0
        if (cloudsOn) {
          const sv = _cn[((((gy + csy) | 0) & NCM) << NCSHIFT) | (((gx + csx) | 0) & NCM)]
          if ((sv & 15) > 1 && sv >> 4 < rankMax) shade = 1
        }
        if(hull&&shade===0){
          const x=gx-dxHull+sx*h,y=gy-dyHull+sy*h
          if(Math.abs(x)<132&&Math.abs(y)<132){
            const i=Math.floor(x*rcHull+y*rsHull+64.5),j=Math.floor(y*rcHull-x*rsHull+64.5)
            if((i|j)>>>7===0&&hull[j*128+i])shade=1
          }
        }
        if (shade === 0 && nShadow > 0) {
          for (let j = 0; j < nShadow; j++) {
            const dx = gx - sjx[j] + sx * h
            const dy = gy - sjy[j] + sy * h
            if (dx > -reach && dx < reach && dy > -reach && dy < reach) {
              const a = (dx * srx[j] + dy * sry[j]) * sic[j]
              const b = (dx * sfx[j] + dy * sfy[j]) * isc
              const i = Math.floor(a + maskWidth / 2)
              const k = Math.floor(PIV_K - b + 0.5)
              if (i >= 0 && i < maskWidth && k >= 0 && k < JET_L && activeMask[k * maskWidth + i] === 1) { shade = 1; break }
            }
          }
        }
        let top
        let side
        if (mat < 4) {
          top = shade ? topShade[mat] : topLit[mat]
          if(detailed&&!shade){
            const cell=((gy&255)<<8)|(gx&255)
            const lamp=relief[cell]
            const wave=swell[(((gy-tide)&255)<<8)|((gx+tW2)&255)]
            top=tint[(mat<<3)+lamp]
            if(mat===3){
              const surf=(veins[cell]+tF*2)&255
              top=surf<43||wave>194?foamCol:surf<96?foamEdge:top
            }else if(fine){
              const ripple=swell[(((gy+tW2)&255)<<8)|((gx-tW1)&255)]
              if(wave>crest&&ripple>90)top=wave>235&&ripple>157?sparkB:mat>0||territory===7?foamEdge:sparkA
              else if(wave>178&&ripple>140)top=tint[(mat<<3)+Math.min(7,lamp+2)]
              else if(wave<48)top=tint[(mat<<3)+(lamp>>1)]
              if(territory===4&&mat>0&&veins[cell]>245&&wave>90)top=foamEdge
            }
          }else if (mat === 3) {
            if (((_nz[((gy & 255) << 8) | (gx & 255)] + tF) & 255) < 120) top = shade ? topShade[2] : foamCol
          } else if (shade === 0 && fine) {
            const n1 = _nz[((gy & 255) << 8) | (((gx + tW1) >> 2) & 255)]
            if (n1 > 243) {
              const n2 = _nz[(((gy + 91) & 255) << 8) | (((gx + 1024 - tW2) >> 2) & 255)]
              if (n2 > 128) top = n1 > 252 ? sparkB : sparkA
            }
          }
          side = top
        } else {
          top = shade ? topShade[mat] : topLit[mat]
          side = shade ? sideShade[mat] : sideLit[mat]
          if(detailed&&fine&&!shade){
            const cell=((gy&255)<<8)|(gx&255),ridge=relief[cell],line=veins[cell]
            top=tint[(mat<<3)+ridge]
            if(territory===1&&line>253&&ridge<3)top=iceEdge
            if(territory===2&&mat>=6)top=tint[(mat<<3)+((line+ridge*24)>>6)]
            if(territory===3&&mat===13)top=line>196?melt:line<25?coal:top
            if(territory===5){
              const a=((gx>>cellShift)&NM)%34,b=((gy>>cellShift)&NM)%34
              if(mat===12||mat===4)top=(a===3&&b%8<4||b===3&&a%8<4)?street:track
              else if(a===8||b===8||a===32||b===32)top=side
              else if(a>=14&&a<26&&b>=14&&b<22)top=b%3===0?side:tint[(mat<<3)+6]
            }
            if(territory===6&&mat===9)top=ridge<3?side:((line+tF)>>5)%7?neon:street
          }
        }
        if (fog > 0) {
          top = mixHaze(top, keep, fog)
          side = mixHaze(side, keep, fog)
        }
        // the wall of this column, where it starts …
        if (yR < cY) {
          if (yR < rowLo) yR = rowLo
          const windows=territory===5&&fine&&h>5&&mat>=6&&!shade&&((gx+gy)&3)!==0
          for (let y = yR, o = yR * W + px; y < cY; y++, o += W) {
            if (_fb[o] === 0) {
              let wall=side
              if(windows&&((y-yR)%5===2||(y-yR)%5===3)){
                const pane=(gx+gy+((y-yR)/5|0)*11)&15
                wall=pane<2?street:pane<8?glass:panel
              }
              _fb[o] = wall; _zb[o] = v
            }
          }
          cY = yR
        }
        // … and its top, up to where it ends (unless the camera is below it)
        if (yT < cY) {
          const y0 = yT < rowLo ? rowLo : yT
          for (let y = y0, o = y0 * W + px; y < cY; y++, o += W) {
            if (_fb[o] === 0) { _fb[o] = top; _zb[o] = v }
          }
          cY = yT
        }
        _cy[px] = cY
      }
    }
  }
  // whatever the ground left empty: sky above the horizon, haze below it
  function drawSky() {
    if (vC === 0 && vK === 0) return
    const _fb = fb
    const q = vQ
    const horizon = q > 1e-7 ? vCy - (vS * vTan) / q : -1e9
    const hz = horizon > H ? H : Math.floor(horizon)
    const focal = q > 1e-7 ? vS / q : 1e9
    const tod = territory===6?"night":territory===3?"sunset":p.timeOfDay
    // sun or moon, low over the horizon, opposite the shadows
    if (hz > 0 && tod !== 'day') {
      const sl = Math.sqrt(sunX * sunX + sunY * sunY) || 1
      const dx = -sunX / sl
      const dy = -sunY / sl
      const du = dx * vCos - dy * vSin
      const dv = -(dx * vSin + dy * vCos)
      if (dv > 0.2) {
        const rad = tod === 'sunset' ? W * 0.05 : W * 0.022
        const cxs = vCx + (focal * du) / dv
        const cys = horizon - (focal * (tod === 'sunset' ? 0.12 : 0.3)) / dv
        const reach = rad * 1.9
        const xa = Math.max(0, Math.floor(cxs - reach))
        const xb = Math.min(W - 1, Math.ceil(cxs + reach))
        const ya = Math.max(0, Math.floor(cys - reach))
        const yb = Math.min(hz - 1, Math.ceil(cys + reach))
        for (let y = ya; y <= yb; y++) {
          for (let x = xa; x <= xb; x++) {
            const o = y * W + x
            if (_fb[o] !== 0) continue
            const d = Math.sqrt((x - cxs) * (x - cxs) + (y - cys) * (y - cys)) / rad
            if (d < 1) _fb[o] = sunCol
            else if (d < 1.9 && (1.9 - d) * 14 > BAYER[((y & 3) << 2) | (x & 3)]) _fb[o] = sunGlow
          }
        }
      }
    }
    const span = frameH * 0.75
    const starOff = ((vYaw * focal) | 0) & 4095
    const stars = tod === 'night'
    for (let y = rowLo; y < rowHi; y++) {
      let o = y * W
      o += colLo
      if (y < hz) {
        const t = ((hz - y) / span) * (NSKY - 1)
        for (let x = colLo; x < colHi; x++, o++) {
          if (_fb[o] !== 0) continue
          let b = t | 0
          const edge = (t - b - 0.7) * 3.4
          if (edge > 0 && edge * 16 > BAYER[((y & 3) << 2) | (x & 3)]) b++
          if (b >= NSKY) b = NSKY - 1
          _fb[o] = stars && b > 1 && hash8(((x + starOff) & 4095) * 73 + y * 9973) < 2 ? sunCol : skyPal[b]
        }
      } else {
        for (let x = colLo; x < colHi; x++, o++) if (_fb[o] === 0) _fb[o] = hazeCol
      }
    }
  }
  function drawTrails() {
    if (!p.trails) return
    const LIFE = 2.6
    const _fb = fb
    const _zb = zbuf
    for (const j of jets) {
      if (j === jets[0] && jetFade < 0.5) continue
      const g = j.g
      for (let w = 0; w < 2; w++) {
        const tr = j.trail[w]
        let prevX = 0
        let prevY = 0
        let has = false
        for (let n = 0; n < j.trailLen; n++) {
          const o = ((j.trailHead - 1 - n + TRAIL_N * 2) % TRAIL_N) * 4
          const age = (time - tr[o + 3]) / (LIFE * (0.3 + 0.7 * g))
          if (age >= 1) break
          if (!project(tr[o], tr[o + 1], tr[o + 2])) { has = false; continue }
          const sxp = prX
          const syp = prY
          if (has) {
            // short line from the previous point, thicker when it is close to the camera
            const span = Math.max(Math.abs(sxp - prevX), Math.abs(syp - prevY))
            if (span < 600) {
              const steps = Math.max(1, Math.ceil(span))
              const alpha = age < 0.5 ? 1 : (1 - age) * 2
              const col = age < 0.25 ? trailPal[0] : age < 0.6 ? trailPal[1] : trailPal[2]
              const thick = prM > 2.4 ? 2 : 1
              for (let k = 0; k < steps; k++) {
                const x0 = Math.round(prevX + ((sxp - prevX) * k) / steps)
                const y0 = Math.round(prevY + ((syp - prevY) * k) / steps)
                for (let yy = y0; yy < y0 + thick; yy++) {
                  for (let xx = x0; xx < x0 + thick; xx++) {
                    if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
                    if (_zb[yy * W + xx] < prV - 1) continue // behind a hill or a cloud
                    if (alpha * 16 > BAYER[((yy & 3) << 2) | (xx & 3)]) _fb[yy * W + xx] = col
                  }
                }
              }
            }
          }
          prevX = sxp
          prevY = syp
          has = true
        }
      }
    }
  }
  // dark exhaust smoke: soft round puffs that swell, pale and thin out as they hang in the air
  function drawSmoke() {
    const _fb = fb
    const _zb = zbuf
    const night = (territory===6||p.timeOfDay === 'night') ? 0.55 : 1
    for (let i = 0; i < SMOKE_N; i++) {
      const o = i * SMOKE_F
      const life = smoke[o + 8]
      if (life <= 0) continue
      const age = time - smoke[o + 3]
      if (age < 0 || age >= life) continue
      const u = age / life
      // the exhaust shoves it backwards at first; then it just hangs and rises a little
      const push = (1 - Math.exp(-age * 5)) / 5
      if (!project(smoke[o] + smoke[o + 5] * push, smoke[o + 1] + smoke[o + 6] * push, smoke[o + 2] + age * 2.5)) continue
      const rad = Math.max(0.8, smoke[o + 4] * (1 + 2.4 * u) * prM)
      if (rad > 60) continue
      const alpha = smoke[o + 7] * (1 - u) * (1 - u) * (u < 0.08 ? u / 0.08 : 1) * night
      const shade = 26 + 70 * u
      const cr = shade
      const cg = shade + 1
      const cb = shade + 7
      const x0 = Math.max(0, Math.floor(prX - rad))
      const x1 = Math.min(W - 1, Math.ceil(prX + rad))
      const y0 = Math.max(0, Math.floor(prY - rad))
      const y1 = Math.min(H - 1, Math.ceil(prY + rad))
      const inv = 1 / (rad * rad)
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d2 = ((x - prX) * (x - prX) + (y - prY) * (y - prY)) * inv
          if (d2 > 1) continue
          const at = y * W + x
          if (_zb[at] < prV - 1) continue
          const k = (alpha * (1 - d2 * 0.7) * 256) | 0
          const bg = _fb[at]
          const r = ((bg & 255) * (256 - k) + cr * k) >> 8
          const g = (((bg >> 8) & 255) * (256 - k) + cg * k) >> 8
          const b = (((bg >> 16) & 255) * (256 - k) + cb * k) >> 8
          _fb[at] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
        }
      }
    }
  }
  function drawJet(j, index) {
    const c = vCos
    const s = vSin
    const q = vQ
    const S = vS
    const tn = vTan
    const ax = axes(j)
    const sc = jetSize() * (j.scale || 1)
    // the jet's own axes in view space, per voxel: across the screen (U), into it (V), up (W)
    const rU = (ax.rx * c - ax.ry * s) * sc
    const rV = -(ax.rx * s + ax.ry * c) * sc
    const rW = ax.rz * sc
    const fU = (ax.fx * c - ax.fy * s) * sc
    const fV = -(ax.fx * s + ax.fy * c) * sc
    const fW = ax.fz * sc
    const uU = (ax.ux * c - ax.uy * s) * sc
    const uV = -(ax.ux * s + ax.uy * c) * sc
    const uW = ax.uz * sc
    const dx = j.x - cam.x
    const dy = j.y - cam.y
    const cU = dx * c - dy * s
    const cV = -(dx * s + dy * c)
    const cW = j.z - cam.alt
    // going into the cockpit, the camera moves into the leader, which fades away
    const fade = index === 0 ? jetFade * (combatFlight?.cloaked ? .35 : 1) : 1
    if (fade < 0.004) return
    const fading = fade < 1
    const _bg = backdrop
    const den0 = 1 + q * cV
    if (den0 < 0.2) return
    const m0 = S / den0
    const cx = vCx + m0 * cU
    const cy = vCy - m0 * (cW + tn * cV)
    const far = JET_L * sc * m0 + 40
    if (cx < -far || cy < -far - H || cx > W + far || cy > H + far) return
    // screen steps for one voxel along the wing and along the fuselage, at the jet's centre
    const prx = m0 * rU
    const pry = -m0 * (rW + tn * rV)
    const pfx = m0 * fU
    const pfy = -m0 * (fW + tn * fV)
    const _fb = fb
    const _mk = jetMask
    const _zb = zbuf
    // light: which way each half of the jet faces the sun
    const lx = -sunX
    const ly = -sunY
    const lz = 1.1
    const ll = Math.sqrt(lx * lx + ly * ly + lz * lz)
    const night = (territory===6||p.timeOfDay === 'night')
    const litAt = night ? 0.74 : 0.9
    const dimAt = night ? 0.4 : 0.66
    const lit = (side) => {
      const nx = ax.ux + side * 0.4 * ax.rx
      const ny = ax.uy + side * 0.4 * ax.ry
      const nz2 = ax.uz + side * 0.4 * ax.rz
      const b = (nx * lx + ny * ly + nz2 * lz) / (ll * Math.sqrt(nx * nx + ny * ny + nz2 * nz2))
      return b > litAt ? jetPalLit : b < dimAt ? jetPalDim : jetPal
    }
    const tintEnemy = (source) => {
      if(index===0&&combatFlight?.pilot?.level>=5){
        const paint=combatFlight.pilot.level>=30?[255,192,44]:[[49,232,253],[238,90,36],[230,175,45],[188,122,251],[94,244,185],[253,86,101],[110,215,253],[248,238,187]][combatFlight.plane]
        const coated=new Uint32Array(source)
        for(const [i,,,,family] of JET_PALETTE)if(family===1){
          const col=source[i],gain=Math.max(.24,Math.max(col&255,col>>>8&255,col>>>16&255)/255)
          coated[i]=pack(paint[0]*gain,paint[1]*gain,paint[2]*gain)
        }
        return coated
      }
      if (!j.hostile && j.type !== 'ally') return source
      const result = new Uint32Array(source)
      for (const row of JET_PALETTE) {
        const c = source[row[0]], r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255
        const accent = j.type === 'ally' ? [48,196,205] : j.type === 'fast' ? [245,188,63] : j.type === 'tank' ? [165,119,199] : j.type === 'hunter' ? [239,111,36] : [232,70,35]
        const shade=Math.max(.15,Math.max(r,g,b)/255)
        if(row[4]===1)result[row[0]]=pack(...accent.map(v=>v*shade))
        else if(row[4]===2){const glass=j.type==='ally'?[92,214,226]:[235,173,73];result[row[0]]=pack(...glass.map(v=>v*shade))}
        else if(row[4]===0)result[row[0]]=j.type==='ally'?pack(r*.93,g*1.02,b*1.08):pack(r*1.04+5,g*.94,b*.94)
      }
      return result
    }
    const palL = tintEnemy(lit(-1))
    const palR = tintEnemy(lit(1))
    let x0 = W
    let y0 = H
    let x1 = -1
    let y1 = -1
    // several samples per voxel, more the larger it is drawn, so a turned slice has no pin-holes
    const big = (sc * S) / Math.max(0.2, den0 - q * JET_L * 0.6 * sc)
    const ns = clamp(Math.ceil(big * 2 - 0.24), 2, 8)
    for (let i = 0; i < ns; i++) {
      for (let k = 0; k < ns; k++) {
        const oi = (i + 0.5) / ns - 0.5
        const ok = (k + 0.5) / ns - 0.5
        offX[i * ns + k] = oi * prx + ok * pfx
        offY[i * ns + k] = oi * pry + ok * pfy
      }
    }
    const nOff = ns * ns
    // slices are drawn from the one farthest from eye level to the nearest, so nearer ones cover
    let eye
    if (q < 1e-6) eye = tn * uW - uV >= 0 ? 1e9 : -1e9
    else eye = (-cU * uU + (-1 / q - cV) * uV + (tn / q - cW) * uW) / (sc * sc)
    for (let y = 0; y < JET_H; y++) {
      sliceOrder[y] = y
      sliceKey[y] = Math.abs((y - PIV_Y) * spreadNow - eye)
    }
    for (let i = 1; i < JET_H; i++) {
      const y = sliceOrder[i]
      const key = sliceKey[y]
      let k = i - 1
      while (k >= 0 && sliceKey[sliceOrder[k]] < key) { sliceOrder[k + 1] = sliceOrder[k]; k-- }
      sliceOrder[k + 1] = y
    }
    const it = introT - index * 0.25
    const flameOn = !j.hostile && burn > 0.02 && p.afterburner > 0.01 && spreadNow < 2.6
    const flick = 0.82 + 0.18 * Math.sin(time * 47 + index * 2) * Math.sin(time * 31)
    const flameLen = flameLength() * flick * (combatFlight?.nozzle||1)**.5
    const flameWide = 1.15 * (1 + 0.22 * boost) * (combatFlight?.nozzle||1)**.38
    const behind = vC + vK > 0.5 // seen from behind, the flames sit in front of the whole tail
    const bend = flameBend()
    const arch = climbTilt * 0.35
    const smooth = p.flameStyle === 'realistic'
    const dropOf = (y) => {
      // the intro: slices fall in from the top one after another and land on the stack
      if (it >= 2) return 0
      const tt = (it - (y - firstSlice) * 0.07) / 0.36
      if (tt <= 0) return NaN
      return tt < 1 ? -(1 - tt * tt) * ((H >> 1) + 44) : 0
    }
    // afterburner, sliced the same way so it stacks with the jet
    const flames = (y, bU, bV, bW, drop) => {
      const dyv = (y + 0.5 - ENGINE_Y) / (ENGINE_R * 1.25)
      if (dyv <= -1 || dyv >= 1 || flameLen <= 0.5) return
      const prof = Math.sqrt(1 - dyv * dyv)
      for (let e = -1; e <= 1; e += 2) {
        for (let t = 0; t < flameLen; t += 0.5) {
          const u = t / flameLen
          const rad = ENGINE_R * flameWide * Math.pow(1 - u, 0.75) * prof * (0.9 + 0.2 * Math.sin(t * 1.9 - time * 40 + e))
          if (rad < 0.2) continue
          const b = PIV_K - NOZZLE_K - t
          // the plume trails round the inside of a turn, and along the arc of a climb or dive
          const curl = (t * t) / flameLen
          const swing = bend * curl
          const lift = arch * curl
          for (let a = -rad; a <= rad; a += 0.5) {
            const aa = e * ENGINE_A*(combatFlight?.nozzle||1) + a + swing
            const V = bV + aa * rV + b * fV + lift * uV
            const den = 1 + q * V
            if (den < 0.2) continue
            const m = S / den
            const heat = u * 0.9 + (Math.abs(a) / (rad + 0.01)) * 0.55 + Math.abs(dyv) * 0.3 - 0.16 * (combatFlight?.fieldSize?0:boost)
            const col = flamePal[heat < 0.28 ? 0 : heat < 0.5 ? 1 : heat < 0.75 ? 2 : heat < 1.0 ? 3 : heat < 1.25 ? 4 : 5]
            const fx = Math.round(vCx + m * (bU + aa * rU + b * fU + lift * uU))
            const fy = Math.round(vCy - m * (bW + aa * rW + b * fW + lift * uW + tn * V) + drop)
            const size = Math.max(1, Math.ceil(m * sc * 0.55))
            for (let yy = fy; yy < fy + size; yy++) {
              for (let xx = fx; xx < fx + size; xx++) {
                if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
                const at = yy * W + xx
                if (_zb[at] < V - 1) continue
                if (fading && _mk[at] === 0) _bg[at] = _fb[at]
                _fb[at] = col
                _mk[at] = 2 // flame: never outlined
              }
            }
            if (fx < x0) x0 = fx
            if (fx + size > x1) x1 = fx + size
            if (fy < y0) y0 = fy
            if (fy + size > y1) y1 = fy + size
          }
        }
      }
    }
    // a smooth flame is only measured here: where its nozzle, a point straight behind it and its
    // tip (which swings out in a turn) fall in the frame, and how much of it the world hides
    const smoothFlames = () => {
      // (the fire flickers by itself, so its length is held much steadier than the pixel flames')
      const L = flameLength() * (combatFlight?.nozzle||1)**.5 * (0.94 + 0.3 * (flick - 0.82)) * FLAME_GROW
      const wide = ENGINE_R * (combatFlight?.nozzle||1)**.38 * (1 + 0.12 * boost) * 1.5
      const show = fade * (1 - cockpitIn())
      if (L <= 0.6 || show < 0.01) return
      const hgt = (ENGINE_Y - 0.5 - PIV_Y) * spreadNow
      const bU = cU + hgt * uU
      const bV = cV + hgt * uV
      const bW = cW + hgt * uW
      for (let e = -1; e <= 1; e += 2) {
        if (flameOut.count >= FLAME_MAX) return
        const o = flameOut.count * FLAME_F
        let inView = true
        let mA = 0
        let mC = 0
        for (let n = 0; n < 3; n++) {
          const curl = n === 2 ? L : 0
          const aa = e * ENGINE_A*(combatFlight?.nozzle||1) + bend * curl
          const b = PIV_K - NOZZLE_K - n * 0.5 * L
          const lift = arch * curl
          const V = bV + aa * rV + b * fV + lift * uV
          const den = 1 + q * V
          if (den < 0.2) { inView = false; break }
          const m = S / den
          flameData[o + n * 2] = vCx + m * (bU + aa * rU + b * fU + lift * uU)
          flameData[o + n * 2 + 1] = vCy - m * (bW + aa * rW + b * fW + lift * uW + tn * V)
          flameV[n] = V
          if (n === 0) mA = m
          else if (n === 2) mC = m
        }
        if (!inView) continue
        const rad = wide * sc * mA
        const slot = (index * 2 + (e > 0 ? 1 : 0)) % FLAME_MAX
        for (let n = 0; n < 3; n++) {
          const mid = n === 1
          const px = mid ? 0.25 * flameData[o] + 0.5 * flameData[o + 2] + 0.25 * flameData[o + 4] : flameData[o + n * 2]
          const py = mid ? 0.25 * flameData[o + 1] + 0.5 * flameData[o + 3] + 0.25 * flameData[o + 5] : flameData[o + n * 2 + 1]
          const V = mid ? 0.25 * flameV[0] + 0.5 * flameV[1] + 0.25 * flameV[2] : flameV[n]
          let open = 0
          for (let k = 0; k < 5; k++) {
            const xx = Math.round(px + (k === 1 ? -rad : k === 2 ? rad : 0))
            const yy = Math.round(py + (k === 3 ? -rad : k === 4 ? rad : 0))
            if (xx < 0 || yy < 0 || xx >= W || yy >= H || _zb[yy * W + xx] >= V - 1) open++
          }
          // eased, so a flame slips behind a cloud rather than blinking out
          const at = slot * 3 + n
          flameSeen[at] += (open / 5 - flameSeen[at]) * 0.3
          flameData[o + 10 + n] = flameSeen[at]
        }
        flameData[o + 6] = rad
        flameData[o + 7] = mC / mA
        flameData[o + 8] = boost
        flameData[o + 9] = show
        flameData[o + 13] = slot
        flameData[o + 14] = clamp(p.afterburner, 0, 1)
        flameData[o + 15] = L / wide
        flameOut.count++
      }
    }
    for (let n = 0; n < JET_H; n++) {
      const y = sliceOrder[n]
      const row=index===0?fitted[y]:stockRows[y]
      const cnt = row.c.length
      if (cnt === 0) continue
      const drop = dropOf(y)
      if (drop !== drop) continue
      const hgt = (y - PIV_Y) * spreadNow
      const bU = cU + hgt * uU
      const bV = cV + hgt * uV
      const bW = cW + hgt * uW
      const A = row.a, B = row.b, C = row.c
      for (let v = 0; v < cnt; v++) {
        const a = A[v]
        const b = B[v]
        const V = bV + a * rV + b * fV
        const den = 1 + q * V
        if (den < 0.2) continue
        const m = S / den
        const col = a < 0 ? palL[C[v]] : palR[C[v]]
        const px = vCx + m * (bU + a * rU + b * fU)
        const py = vCy - m * (bW + a * rW + b * fW + tn * V) + drop
        const k = m / m0
        let x = 0
        let yy = 0
        for (let o = 0; o < nOff; o++) {
          x = Math.round(px + offX[o] * k)
          yy = Math.round(py + offY[o] * k)
          if (x < 0 || yy < 0 || x >= W || yy >= H) continue
          const at = yy * W + x
          if (_zb[at] < V - 1) continue // a hill or a cloud is in front
          if (fading && _mk[at] === 0) _bg[at] = _fb[at]
          _fb[at] = col
          _mk[at] = 1
        }
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (yy < y0) y0 = yy
        if (yy > y1) y1 = yy
      }
      if (flameOn && !smooth && !behind) flames(y, bU, bV, bW, drop)
    }
    if (flameOn && smooth) smoothFlames()
    if (flameOn && !smooth && behind) {
      for (let y = 0; y < JET_H; y++) {
        const drop = dropOf(y)
        if (drop !== drop) continue
        const hgt = (y - PIV_Y) * spreadNow
        flames(y, cU + hgt * uU, cV + hgt * uV, cW + hgt * uW, drop)
      }
    }
    // a dark 1 px outline around the whole stack, so it reads over any ground
    x0 = Math.max(1, x0 - 4)
    y0 = Math.max(1, y0 - 4)
    x1 = Math.min(W - 2, x1 + 4)
    y1 = Math.min(H - 2, y1 + 4)
    for (let yy = y0; yy <= y1; yy++) {
      let o = yy * W + x0
      for (let x = x0; x <= x1; x++, o++) {
        if (fading) {
          // let what was behind show through
          if (_mk[o] !== 0) {
            const bg = _bg[o]
            const fg = _fb[o]
            const k = (fade * 256) | 0
            const r = ((bg & 255) * (256 - k) + (fg & 255) * k) >> 8
            const g = (((bg >> 8) & 255) * (256 - k) + ((fg >> 8) & 255) * k) >> 8
            const b = (((bg >> 16) & 255) * (256 - k) + ((fg >> 16) & 255) * k) >> 8
            _fb[o] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
          }
        } else if (_mk[o] === 0 && ((_mk[o - 1] | _mk[o + 1] | _mk[o - W] | _mk[o + W]) & 1) === 1 && _zb[o] >= cV - 2) {
          _fb[o] = outlineCol
        }
      }
    }
    for (let yy = y0 - 1; yy <= y1 + 1; yy++) _mk.fill(0, yy * W + x0 - 1, yy * W + x1 + 2)
  }
  // ── the cockpit view
  //
  // The world is drawn on a larger square sheet and then turned, so the horizon tilts as the
  // jet banks. On top of that come the head-up display, the canopy frame and the instruments.
  /** turn the square sheet by the camera's roll into the frame */
  function turnSheet() {
    const c = Math.cos(vRoll)
    const s = Math.sin(vRoll)
    const half = sheetSide >> 1
    const cx = W >> 1
    const _fb = fb
    const _sh = sheet
    const side = sheetSide
    for (let y = 0; y < H; y++) {
      const dy = y - pivotY
      let sx = half - c * cx - s * dy + 0.5
      let sy = half - s * cx + c * dy + 0.5
      let o = y * W
      for (let x = 0; x < W; x++, o++, sx += c, sy += s) _fb[o] = _sh[(sy | 0) * side + (sx | 0)]
    }
  }
  // the cockpit's fixed metalwork is painted once per size and colour scheme
  function cockpitArt() {
    if (!cockpit || cockpit.W !== W || cockpit.H !== H) {
      const body = []
      const hot = []
      for (let t = 0; t < 9; t++) body.push(jetPal[1 + t])
      for (let t = 0; t < 6; t++) hot.push(jetPal[17 + t])
      cockpit = buildCockpit(W, H, { body, hot })
    }
    return cockpit
  }
  const radarLand = (right, ahead) => {
    const lead = jets[0]
    const sn = Math.sin(lead.yaw)
    const cs = Math.cos(lead.yaw)
    const m = matMap[terrainIndex(lead.x+right*cs+ahead*sn,lead.y+right*sn-ahead*cs)]
    return m >= 12 ? 3 : m >= 4 ? 2 : m >= 2 ? 1 : 0
  }
  const blips = []
  function drawCockpitView() {
    const lead = jets[0]
    // the panel and the hoop slide into place over the later part of the move
    const inPlace = cockpitIn()
    if (inPlace <= 0) return
    const h = clamp((vK - 0.72) / 0.28, 0, 1)
    const sn = Math.sin(lead.yaw)
    const cs = Math.cos(lead.yaw)
    blips.length = 0
    for (let i = 1; i < jets.length; i++) {
      const ex = jets[i].x - lead.x
      const ey = jets[i].y - lead.y
      blips.push(ex * cs + ey * sn, ex * sn - ey * cs)
    }
    // where the sun is from the seat: to one side or the other, ahead or behind
    const tod = territory===6?"night":territory===3?"sunset":p.timeOfDay
    const sl = Math.sqrt(sunX * sunX + sunY * sunY) || 1
    const sunFront = (-sunX * sn + sunY * cs) / sl
    const sunSide = (-sunX * cs - sunY * sn) / sl
    drawCockpit(fb, cockpitArt(), {
      time,
      inPlace,
      hud: h * h * (3 - 2 * h),
      roll: vRoll,
      pitch: lead.pitch,
      heading: lead.yaw,
      speed: speedNow,
      speedMax: p.speed * clamp(p.boost, 1, 4) * 1.08,
      alt: lead.z,
      altMax: Math.max(p.altitude, clamp(p.ceiling, 20, 900)),
      climb: clamp(climbTilt / 0.5, -1, 1),
      turn: clamp(lead.yawRate / Math.max(0.1, p.agility), -1, 1),
      boost,
      pivotY,
      horizonY: vCy,
      focal: vS / vQ,
      // the head sways with the flying, and shudders while the thrusters are open
      headX,
      headY: headY + (boost > 0.2 ? ((((time * 30) | 0) & 1) - 0.5) * 1.5 * boost : 0),
      // light pours over the pilot's shoulder with the sun behind; the hood shades the panel with it ahead
      sunSide,
      sunReach: 0.72 - 0.28 * sunFront,
      sunColor: tod === 'sunset' ? SUN_SUNSET : tod === 'night' ? SUN_NIGHT : SUN_DAY,
      sunPower: tod === 'sunset' ? 1.1 : tod === 'night' ? 0.45 : 1,
      land: radarLand,
      blips,
      jet: jetTop,
    })
  }
  let combatFaces=0
  function drawJammingRange(j){
    for(const [ring,color]of [[1,pack(190,111,224)],[.72,pack(75,196,203)]]){
      let previous=null
      for(let i=0;i<=96;i++){
        const angle=i*Math.PI/48,x=j.x+Math.cos(angle)*j.jamRadius*ring,y=j.y+Math.sin(angle)*j.jamRadius*ring
        if(i%6<3&&project(x,y,groundAt(x,y)+1)){
          const next={x:prX,y:prY,depth:prV}
          if(previous){
            const steps=Math.min(24,Math.max(1,Math.ceil(Math.hypot(next.x-previous.x,next.y-previous.y))))
            for(let s=1;s<=steps;s++){
              const t=s/steps,px=Math.round(previous.x+(next.x-previous.x)*t),py=Math.round(previous.y+(next.y-previous.y)*t)
              if(px<0||py<0||px>=W||py>=H)continue
              const at=py*W+px,depth=previous.depth+(next.depth-previous.depth)*t
              if(zbuf[at]>=depth-2)fb[at]=color
            }
          }
          previous=next
        }else previous=null
      }
    }
  }
  function drawUnitGrounding(j){
    if(j.dead||j.decor)return
    if(j.marine){
      const sn=Math.sin(j.yaw),cs=Math.cos(j.yaw),[length,width]=hull(j)
      const speed=Math.min(1,Math.abs(j.speed??18)/24)
      for(let i=0;i<42;i++)for(const side of [-1,1]){
        const phase=time*5.5-i*.49+side*3,t=i/42
        const along=length*.68+i*(1+speed),across=side*(width*(.82-.27*t)+i*.57+Math.sin(phase)*1.7)
        const x=j.x-sn*along+cs*across,y=j.y+cs*along+sn*across
        if(matMap[terrainIndex(x,y)]>=4||!project(x,y,.6+Math.cos(phase)*.52))continue
        const radius=Math.min(4,Math.ceil((1-t)*2.4*prM))
        for(let k=-radius;k<=radius;k++){
          const px=Math.round(prX+cs*k),py=Math.round(prY+sn*k+Math.sin(k+phase)*.7)
          if(px<0||py<0||px>=W||py>=H||Math.cos(phase+k)<t-.97)continue
          const at=py*W+px;if(zbuf[at]<prV-2-radius)continue
          fb[at]=Math.sin(phase+k)>.2?pack(216,248,240):pack(108,192,201)
        }
      }
    }else if(j.ground){
      if(project(j.x+6,j.y+7,groundAt(j.x,j.y)+.2)){
        const x=prX,y=prY,d=prV,rx=Math.min(56,(j.hitRadius??23)*prM),ry=rx*.48
        for(let yy=Math.max(0,Math.floor(y-ry));yy<=Math.min(H-1,Math.ceil(y+ry));yy++)for(let xx=Math.max(0,Math.floor(x-rx));xx<=Math.min(W-1,Math.ceil(x+rx));xx++){
          if(((xx-x)/rx)**2+((yy-y)/ry)**2>1)continue
          const at=yy*W+xx;if(zbuf[at]<d-3)continue
          const col=fb[at];fb[at]=pack((col&255)*.66,((col>>>8)&255)*.66,((col>>>16)&255)*.7)
        }
      }
      if(j.jamRadius)drawJammingRange(j)
    }
  }
  function hardwareAt(j,key,x,f,z,yaw,m,pitch=0){
    const a=axes(j),size=j===jets[0]?jetSize():modelScale(j,jetSize())
    const at={x:j.x+(x*a.rx+f*a.fx+z*a.ux)*size,y:j.y+(x*a.ry+f*a.fy+z*a.uy)*size,z:j.z+(x*a.rz+f*a.fz+z*a.uz)*size}
    const b=axes({yaw:(j.yaw||0)+yaw,roll:j.roll,pitch:(j.pitch||0)+pitch})
    const view={x:cam.x,y:cam.y,z:cam.alt,cos:vCos,sin:vSin,q:vQ,scale:vS,tan:vTan,cx:vCx,cy:vCy}
    const mesh=combatMeshes['@'+key]??=buildVoxelMesh(hardware(key))
    combatFaces+=drawVoxelMesh(mesh,at,[[b.rx,b.ry,b.rz],[-b.fx,-b.fy,-b.fz],[b.ux,b.uy,b.uz]],size*m,view,fb,zbuf,W,H,[-sunX,-sunY,1.1],p.timeOfDay==='night')
  }
  function drawUnitProp(j) {
    const id=j.model||j.kind
    let mesh=combatMesh(id)
    if(j.type==='boss'&&structures[id]&&j.hp<j.maxHp*.6){
      const stage=j.hp<j.maxHp*.28?2:1
      mesh=combatMeshes[id+'breach'+stage]??=buildVoxelMesh(breach(structures[id],stage))
    }
    if(j.tier&&structures[id]){
      const wound=j.hp<j.maxHp*.33?2:j.hp<j.maxHp*.66?1:0
      const badge=combatFlight?.pilot?.rank>=2?1:0
      const key=[id,j.tier,wound,badge].join('-')
      mesh=combatMeshes[key]??=buildVoxelMesh(assemble(id,structures[id],j.tier,wound,badge,true))
    }
    if(!mesh||j.dead)return
    const ax=axes({...j,yaw:j.yaw||0,pitch:j.pitch||0,roll:j.roll||0})
    const basis=[[ax.rx,ax.ry,ax.rz],[-ax.fx,-ax.fy,-ax.fz],[ax.ux,ax.uy,ax.uz]]
    if(j.tier&&j.built!=null)basis[2]=basis[2].map(v=>v*clamp((combatFlight.elapsed-j.built)*.55,.08,1))
    const size=modelScale(j,jetSize())
    const view={x:cam.x,y:cam.y,z:cam.alt,cos:vCos,sin:vSin,q:vQ,scale:vS,tan:vTan,cx:vCx,cy:vCy},light=[-sunX,-sunY,1.1]
    combatFaces+=drawVoxelMesh(mesh,j,basis,size,view,fb,zbuf,W,H,light,p.timeOfDay==='night')
    if(combatFlight?.fieldSize&&!j.decor&&Math.hypot(j.x-jets[0].x,j.y-jets[0].y)<900){
      const t=combatFlight.elapsed
      if(j.type==='harbor')for(const side of [-1,1]){
        hardwareAt(j,side<0?'repairVan':'truck',side*15,side*(t*8%75-37),6.3,side<0?Math.PI:0,.82)
      }
      if(j.type==='sensorBlue'&&j.tier===2)hardwareAt(j,'array',0,0,22,t*1.8,1)
      if(j.marine&&!['sub','blueSub'].includes(id)){
        const len=hull(j)[0]/size
        if(id==='carrier'||j.type==='boss'){
          for(const side of [-1,1])for(const row of [-1,1])hardwareAt(j,'deckJet',side*10,row*13,13,.2*side,.83)
        }else for(const side of [-1,1])hardwareAt(j,'mount',0,side*len*.58,10,Math.sin(t*.65)*1.45+(side<0?Math.PI:0),.88)
      }
    }
    if(id==='heli'){
      const a=time*14,c=Math.cos(a),s=Math.sin(a)
      const [right,back,up]=basis
      const rotor=[right.map((v,k)=>c*v+s*back[k]),back.map((v,k)=>c*v-s*right[k]),up]
      const hub={x:j.x+ax.fx*size,y:j.y+ax.fy*size,z:j.z+ax.fz*size}
      combatFaces+=drawVoxelMesh(combatMeshes[id+'Rotor'],hub,rotor,size,view,fb,zbuf,W,H,light,p.timeOfDay==='night')
    }
  }
  function drawBulletTracer(e,x,y,depth,scale,dot){
    // A frame-to-frame segment nearly disappears when travelling along the camera axis.
    // Give perspective tracers a stable world-space tail and a small minimum screen length.
    const speed=Math.hypot(e.vx,e.vy,e.vz)||1,length=e.enemy?24:36
    let tx=x,ty=y,tailDepth=depth
    if(project(e.x-e.vx/speed*length,e.y-e.vy/speed*length,e.z-e.vz/speed*length)){tx=prX;ty=prY;tailDepth=prV}
    let dx=tx-x,dy=ty-y,distance=Math.hypot(dx,dy)
    if(distance<.1){dx=x-vCx;dy=y-vCy;distance=Math.hypot(dx,dy);if(distance<.1){dx=0;dy=1;distance=1}}
    const visibleLength=clamp(distance,6,34),steps=Math.ceil(visibleLength)
    dx=dx/distance*visibleLength;dy=dy/distance*visibleLength
    const rim=e.enemy?pack(76,24,25):pack(135,64,22)
    const glow=e.enemy?pack(211,45,38):e.hot?pack(255,111,17):pack(226,146,38)
    const body=e.enemy?pack(255,83,64):pack(255,220,91)
    const core=e.enemy?pack(255,229,202):pack(255,255,225)
    const radius=e.enemy?Math.max(2,Math.min(4,Math.round(2+scale))):Math.max(1,Math.min(2,Math.round(scale)))
    for(let i=steps;i>=0;i--){
      const t=i/steps,z=depth+(tailDepth-depth)*t,px=x+dx*t,py=y+dy*t
      if(t>.8&&i%3===0)continue
      dot(px,py,z,glow,t<.48?1:0)
      dot(px,py,z-.1,t<.55?body:glow)
      if(t<.65)dot(px,py,z-.2,core)
    }
    dot(x,y,depth,rim,radius+1);dot(x,y,depth-.1,body,radius)
    dot(x,y,depth-.2,core,Math.max(0,radius-1))
  }
  function drawCombatEffects() {
    if (!combatActors.length && !combatEffects.length && !combatFlight && burst<=.02) return
    const dot = (x, y, depth, color, radius = 0) => {
      for (let oy = -radius; oy <= radius; oy++) for (let ox = -radius; ox <= radius; ox++) {
        if (radius > 1 && ox * ox + oy * oy > radius * radius) continue
        const xx = (x + ox) | 0, yy = (y + oy) | 0
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
        const at = yy * W + xx
        if (zbuf[at] >= depth - 2) fb[at] = color
      }
    }
    function plot(x,y,z,col,size,cap=6,bias=0){
      if(project(x,y,z)&&prX>=-cap&&prX<W+cap&&prY>=-cap&&prY<H+cap)
        dot(prX,prY,prV-bias,col,Math.min(cap,Math.max(0,Math.round(size*prM))))
    }
    if(combatFlight?.fieldSize){
      const t=combatFlight.elapsed,cold=pack(97,252,235),white=pack(229,249,255),gold=pack(255,179,47),fire=pack(255,94,22),iron=pack(46,64,78)
      const place=(j,sc)=>{
        const a=axes(j)
        return (x,f,z,col,r=1,b=2)=>plot(j.x+(x*a.rx+f*a.fx+z*a.ux)*sc,j.y+(x*a.ry+f*a.fy+z*a.uy)*sc,j.z+(x*a.rz+f*a.fz+z*a.uz)*sc,col,r,4,b)
      }
      if(vK<.75){
        const j=jets[0],mark=place(j,jetSize()),level=combatFlight.pilot?.level||0
        for(const s of [-1,1]){
          hardwareAt(j,'flap',s*11,-9,1,0,.85,clamp(j.roll*s*1.5,-.85,.85))
          if(combatFlight.docked||j.z<40)hardwareAt(j,'landing',s*4,-4,-1,0,1)
          if(level>=5)for(let k=0;k<9;k++)mark(s*(3+k),8-k*1.55,3,level>=30?gold:cold,.8)
          if(combatFlight.docked||j.z<40)for(let k=0;k<6;k++)mark(4*s,-4,-k,k<4?white:iron,1.4)
          if(combatFlight.firing&&Math.floor(t*24)%3===1)for(let k=0;k<9;k++)mark(3*s,17+k,1,k<3?white:gold,1.7-k*.15)
        }
      }
      for(const a of combatActors){
        if(a.masked||a.dead||Math.hypot(a.x-jets[0].x,a.y-jets[0].y)>930)continue
        const draw=place(a,modelScale(a,jetSize()))
        if(a.type==='harbor'||a.model==='strip'){
          const home=a.type==='harbor'
          for(const s of [-1,1])for(let i=-9;i<=9;i++)
            draw(s*(home?34:7),i*5,home?6:4,(i+Math.floor(t*6))%5?home?cold:fire:white,1.1)
        }
        if(a.tier&&a.built!=null&&t-a.built<2){
          const z=(t-a.built)*14
          for(let i=-18;i<=18;i+=2)for(const s of [-1,1]){
            draw(i,18*s,z,cold,1.1);draw(18*s,i,z,white,1)
          }
        }
        if(a.hostile&&!a.marine&&!a.ground&&a.type!=='boss'&&a.id!=null){
          const col=[fire,gold,white,pack(211,93,224),pack(255,133,42),pack(237,255,117)][combatFlight.commander||0]
          const digits=[31599,11415,29671,29647,23497,31183,31215,29257,31727,31695]
          const stencil=digits[Math.abs(a.id)%10]
          for(let i=0;i<15;i++){
            const x=i%3,y=Math.floor(i/3)
            if(stencil&(1<<(14-i)))draw(-11+x,-2-y,2.5,white,.53,6)
            if(!x)draw(7+y,-4-Math.abs(2-y),2.6,col,.75,6)
          }
          draw(9,-5,3,fire,1,6)
        }
        if(a.type==='boss'&&a.hp<a.maxHp*.6){
          for(let k=0;k<40;k++){
            const u=t*2+k*.157
            draw(Math.cos(u)*8,Math.sin(u)*8,22,k%4===0?gold:iron,2)
            draw(Math.cos(u)*4,Math.sin(u)*4,23,k%3?fire:white,1.2)
          }
        }
        if(a.ruin&&a.at!=null){
          const age=t-a.at
          for(let k=0;k<58;k++){
            const u=k*2.399,v=Math.sqrt(k)*3.4
            plot(a.x+v*Math.cos(u),a.y+v*Math.sin(u),a.oil?.8:a.z+.4,k%7===0?iron:pack(30,39,46),k%7?2.4:3.4)
            const m=age-.018*k
            if(m>0&&m<1.6)plot(a.x+m*v*Math.cos(u),a.y+m*v*Math.sin(u),a.z+Math.max(0,44*m-30*m*m),m<.55?k%2?gold:fire:iron,1.9)
          }
        }
      }
    }
    if(burst>.02&&vK<.82){
      const j=jets[0],ax=axes(j),scale=jetSize()
      // Condensation cone, a receding pressure ring and paired ion trails.
      const elapsed=.5-dashLeft
      for(let k=0;k<144;k++){
        const a=k*Math.PI/72
        for(let l=0;l<3;l++){
          const r=l===2?20+elapsed*173:(l?35:27)*burst
          const x=Math.cos(a)*r,y=(l===2?elapsed*256:r*.77+4)+Math.sin(a)*r*.2,z=Math.sin(a)*r*.53
          if(l===2&&k%3===0||l===1&&k%5===0)continue
          plot(j.x+x*ax.rx-y*ax.fx+z*ax.ux,j.y+x*ax.ry-y*ax.fy+z*ax.uy,j.z+x*ax.rz-y*ax.fz+z*ax.uz,l===0?pack(235,255,255):pack(140,227,254),l===2?1:1.6,2)
        }
      }
      for(const side of [-1,1])for(let k=0;k<50;k++){
        const x=side*(5+k*.1)*scale,y=(19+k*4.8*burst)*scale
        plot(j.x+x*ax.rx-y*ax.fx,j.y+x*ax.ry-y*ax.fy,j.z+x*ax.rz-y*ax.fz,k<7?pack(237,255,254):pack(67,214,254),scale*(3.6-k*.063),4,2)
      }
    }
    if(combatFlight?.activeId!=null&&vK<.82){
      const j=jets[0],id=combatFlight.activeId,scale=jetSize(),ax=axes(j)
      drawUnitProp({...j,x:j.x+ax.ux*scale*2,y:j.y+ax.uy*scale*2,z:j.z+ax.uz*scale*2,model:'special'+id,unitScale:scale})
      specialFX(id,combatFlight.skillProgress,j,ax,scale,time,plot)
    }
    // During the takeoff roll the twin exhausts brighten as engine speed builds.
    for(const a of combatActors){
      if(!a.takeoff||a.takeoff.time<=0||a.dead||a.type==='heli')continue
      const ax=axes(a),sc=jetSize()*(a.scale||1)
      const len=Math.min(12,Math.ceil(a.takeoff.time*5))
      const rear=['fighter','striker','tank','fast','hunter'].includes(a.type)?18:12
      for(const side of [-1,1])for(let i=0;i<len;i++){
        const x=side*3.6*sc,y=-(rear+i)*sc
        if(project(a.x+ax.rx*x+ax.fx*y,a.y+ax.ry*x+ax.fy*y,a.z+ax.fz*y))
          dot(prX,prY,prV-.5,i<3?pack(255,250,189):i<6?pack(255,164,54):pack(239,87,33),i<4?1:0)
      }
    }
    if(combatFlight?.fieldSize){
      const h=combatFlight.hazard
      const circle=(p,r,color,z)=>{
        for(let i=0;i<76;i++){const t=i*.08268;if(i%4<3)plot(p.x+Math.sin(t)*r,p.y+Math.cos(t)*r,z,color,1.1,2,10)}
      }
      if(h)circle(h,h.radius+9,pack(255,78,45),h.z+8)
      if(combatFlight.repairSite&&!combatFlight.repairSite.dead)circle(combatFlight.repairSite,combatFlight.repairRadius,pack(85,255,174),9)
      for(const a of combatActors)if(a.progress!==undefined)circle(a,260,a.contested?pack(255,182,69):a.control<0?pack(255,99,70):a.control>0?pack(66,235,203):pack(255,202,80),7)
    }
    for (const e of combatEffects) {
      if(e.kind==='embers'){
        for(let i=0;i<28;i++){const t=i*2.399+time,r=Math.sqrt(i)*11;plot(e.x+Math.cos(t)*r,e.y+Math.sin(t)*r,e.z+Math.sin(t)*9,i%3?pack(249,92,26):pack(255,202,82),1+e.life*.42,3)}
        continue
      }
      if(e.kind==='payload'||e.kind==='artillery'){
        const u=1-e.life/e.maxLife,x=e.x+u*(e.end.x-e.x),y=e.y+u*(e.end.y-e.y),z=e.z+(e.end.z-e.z)*u*u
        drawUnitProp({x,y,z,yaw:e.yaw,pitch:-Math.atan(6*u),model:'missile',unitScale:.33})
        for(let i=1;i<7;i++)plot(x,y,z+i*1.4,i<4?pack(255,192,61):pack(183,173,152),1-i*.11,3)
        for(let i=0;i<24;i++){
          const r=8+14*(1-u),a=i*Math.PI/12
          plot(e.end.x+Math.cos(a)*r,e.end.y+Math.sin(a)*r,e.end.z+1,pack(255,177,61),.84,2,2)
        }
        continue
      }
      if(e.kind==='blast'||e.kind==='flare'){
        drawParticles(e,plot,groundAt,Math.max(24,tips[combatFlight?.plane||0][0]+4)*jetSize())
        continue
      }
      if(e.kind==='laser'||e.kind==='laser-warn'){
        const dx=e.end.x-e.x,dy=e.end.y-e.y,dz=e.end.z-e.z
        const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/2))
        const warning=e.kind==='laser-warn'
        const glow=e.orbital?pack(76,239,255):warning?pack(255,125,63):e.enemy?pack(255,62,98):pack(255,198,68)
        const core=warning?glow:e.enemy?pack(255,222,231):pack(255,250,218)
        let previous=null
        for(let i=0;i<=steps;i++){
          const t=i/steps
          if(!project(e.x+dx*t,e.y+dy*t,e.z+dz*t)){previous=null;continue}
          const next={x:prX,y:prY,z:prV}
          if(!warning||Math.floor((i+time*30)/6)%2===0){
            const from=previous??next
            if(Math.max(from.x,next.x)>=-4&&Math.min(from.x,next.x)<W+4&&Math.max(from.y,next.y)>=-4&&Math.min(from.y,next.y)<H+4){
              const pixels=Math.min(32,Math.max(1,Math.ceil(Math.hypot(next.x-from.x,next.y-from.y))))
              const radius=e.orbital?3:warning?0:Math.max(1,Math.min(4,Math.round(prM)))
              for(let k=1;k<=pixels;k++){
                const u=k/pixels,x=from.x+(next.x-from.x)*u,y=from.y+(next.y-from.y)*u,depth=from.z+(next.z-from.z)*u
                dot(x,y,depth,glow,radius)
                if(!warning)dot(x,y,depth-.1,core,Math.max(0,radius-2))
              }
            }
          }
          previous=next
        }
        if(!warning)for(let i=0;i<8;i++){
          const k=(i*.618+time*6)%1
          plot(e.end.x+Math.cos(i*3.8)*k*10,e.end.y+Math.sin(i*3.8)*k*10,e.end.z+k*7,k>.5?glow:core,1-k,3,4)
        }
        continue
      }
      if(e.kind==='danger'){
        const u=e.life/e.maxLife,r=e.size
        for(let i=0;i<120;i++){
          const a=i*Math.PI/60,s=Math.sin(a),c=Math.cos(a)
          if(i%10<8)plot(e.x+c*r,e.y+s*r,e.z+1,pack(255,82,43),.84,2,3)
          if(i%30<12){
            const b=a+(1-u)*3.19,d=r*(.17+.75*u)
            plot(e.x+Math.cos(b)*d,e.y+Math.sin(b)*d,e.z+2,pack(255,217,90),1,2,3)
          }
          if(i%30===0)for(let j=0;j<10;j++)plot(e.x+c*j,e.y+s*j,e.z+1,pack(255,237,162),.82,2,4)
        }
        continue
      }
      if(e.kind==='repair'){
        const age=1-e.life/e.maxLife,radius=e.size*(.18+age*.82)
        for(let i=0;i<96;i++){
          const angle=i*Math.PI/48,x=e.x+Math.cos(angle)*radius,y=e.y+Math.sin(angle)*radius
          const height=Math.max(e.z,groundAt(x,y)+3)
          plot(x,y,height,pack(104,235,169),.9,2)
          if(i%12===0&&project(x,y,height+age*16))for(let k=-2;k<=2;k++){
            dot(prX+k,prY,prV,pack(172,255,189));dot(prX,prY+k,prV,pack(172,255,189))
          }
        }
        continue
      }
      if (!project(e.x, e.y, e.z)) continue
      const x = prX, y = prY, d = prV, scale = prM
      if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue
      if(e.kind==='bullet'){
        if(combatFlight?.fieldSize){
          const j=jets[0],dx=j.x-e.x,dy=j.y-e.y,dz=j.z-e.z
          const tau=clamp((dx*e.vx+dy*e.vy+dz*e.vz)/Math.max(1,e.vx**2+e.vy**2+e.vz**2),0,.65)
          const urgent=e.enemy&&Math.hypot(dx-e.vx*tau,dy-e.vy*tau,dz-e.vz*tau)<70
          if(urgent){dot(x,y,d,pack(252,69,32),2);dot(x,y,d-.1,pack(255,245,177),1);continue}
          if(combatEffects.length>45||e.baseShot){dot(x,y,d,e.enemy?pack(255,145,78):pack(110,212,223),e.enemy?1:0);continue}
        }
        drawBulletTracer(e,x,y,d,scale,dot)
        if(scale>1.15)drawUnitProp(e)
        if(e.maxLife-e.life<.052&&Number.isFinite(e.vx)){
          const dt=Math.max(0,e.maxLife-e.life)
          for(let i=-3;i<=3;i++)
            plot(e.x-e.vx*dt+i,e.y-e.vy*dt,e.z-e.vz*dt+Math.sin(i*8)*1.4,i===0?pack(255,255,224):pack(255,187,50),1.55-Math.abs(i)*.48,3,2)
        }
      }else if(e.kind==='missile'||e.kind==='drone'){
        const speed=Math.hypot(e.vx,e.vy,e.vz)||1
        if(e.kind==='missile'){
          for(const [a,b,c,l] of e.trail||[]){
            const t=l-e.life
            if(t>.63)continue
            plot(a+t*t*9,b,c+t*4,t<.16?pack(250,234,196):t<.32?pack(196,204,202):pack(139,159,171),(.95+4*t)*(1-t),4)
          }
        }
        for(let i=0;i<12;i++){
          const u=((e.kind==='missile'?7:4)+i*.94)/speed
          plot(e.x-e.vx*u,e.y-e.vy*u,e.z-e.vz*u,i<3?pack(255,255,210):i<7?pack(255,179,47):pack(230,81,28),1.65-i*.13,3)
        }
        drawUnitProp(e)
      } else if(['ghost','pulse','phase'].includes(e.kind)){
        const u=1-e.life/e.maxLife
        const radius=Math.min(W,Math.max(2,e.size*scale*u))
        for(let i=0;i<90;i++){
          let a=i*Math.PI/45
          dot(x+Math.sin(a)*radius,y+Math.cos(a)*radius*.52,d-4,e.kind==='ghost'?pack(163,110,252):pack(69,246,236),1)
        }
      }
    }
    for(const site of combatActors){
      if(site.type==='harbor'){
        for(const lane of [-52,52])for(const side of [-12,12])for(let n=0;n<16;n++){
          const d=12*n-90,x=lane+side,c=Math.cos(site.yaw),sn=Math.sin(site.yaw)
          plot(site.x+c*x+sn*d,site.y+sn*x-c*d,site.z+11,n===Math.floor(time*9)%16?pack(255,252,180):pack(79,245,241),1.6,4,2)
        }
        if(site.hp<site.maxHp*.6)for(let j=0;j<20;j++){
          const d=(time*17+j*4)%76
          plot(site.x+Math.sin(j*7)*8+d*.35,site.y+j%5,site.z+30+d,d<11?pack(255,140,53):pack(39,50,62),3+d*.09,4,2)
        }
      }
      if(site.decor||site.type==='boss'||site.type==='hq'||site.model==='strip'){
        const sc=site.unitScale??sizes[site.model]??1
        if(project(site.x,site.y,site.z)&&prX>-160*sc*prM&&prX<W+160*sc*prM&&prY>-160*sc*prM&&prY<H+160*sc*prM)
          fieldEffects(site,sc,site.effectTime??time,plot,groundAt)
      }
      if(site.type!=='boss'&&!site.dead&&!site.ground&&!site.marine&&!site.masked&&site.hp>0&&site.hp<site.maxHp*.38){
        for(let i=0;i<11;i++){
          const t=(time*1.25+i/11)%1,d=9+t*Math.min(59,site.speed||35)
          plot(site.x-Math.sin(site.yaw)*d+t*4,site.y+Math.cos(site.yaw)*d,site.z+15*t*t,
               t<.14?pack(253,139,39):t<.55?pack(57,56,64):pack(115,116,121),1.1+t*2.3,5)
        }
      }
      if(site.ruin)for(let j=0;j<22;j++){
        let t=(time*.45+j*.618)%1
        if(project(site.x+Math.sin(j*34)*4+t*12,site.y+Math.sin(12*j)*6,site.z+5+t*59)){
          dot(prX,prY,prV-7,t<.13?pack(255,186,47):t<.28?pack(241,68,16):t<.58?pack(44,41,51):pack(81,81,92),Math.min(10,Math.max(1,Math.round((2+t*6)*prM))))
        }
      }
      if(site.model==='boss3')for(let j=0;j<160;j++){
        let a=j*Math.PI/80,r=85+Math.sin(j*3+time*2)*4,x=site.x+Math.cos(a)*r,y=site.y+Math.sin(a)*r
        if(project(x,y,groundAt(x,y)+2))dot(prX,prY,prV-2,j%4?pack(255,91,21):pack(255,187,44),Math.min(9,Math.ceil(prM*5)))
      }
      if(site.stun>0&&project(site.x,site.y,site.z+15))for(let j=0;j<15;j++)dot(prX+j-7,prY+Math.sin(j+time*19)*3,prV-25,pack(86,231,255),1)
    }
    for (const j of combatActors) {
      if (!project(j.x, j.y, j.z+(j.height??0)*.45)) continue
      const width=j.type==='boss'?j.hitRadius*1.55:j.marine?hull(j)[1]*1.5:j.ground?(j.hitRadius??18):18*jetSize()*(j.scale||1)
      const x = prX | 0, y = prY | 0, depth = prV, radius = Math.max(6, Math.min(j.type==='boss'?86:44, Math.round(width*prM)))
      if(j.dead||j.masked||j.decor||(j.type==="facility"&&!j.focus&&!j.manualLock&&j.hp===j.maxHp))continue
      if(j.manualLock){
        const r=radius+6
        for(let i=0;i<72;i++){
          if(i%18>12)continue
          const a=i*Math.PI/36+time*1.8
          dot(x+r*Math.cos(a),y+r*Math.sin(a),0,pack(255,224,91))
        }
        for(const side of [-1,1])for(let n=0;n<6;n++)dot(x+side*(r+n),y,0,pack(255,245,165))
      }
      const col = j.manualLock?pack(255,238,90):j.focus?pack(72,255,212):j.hostile ? j.elite ? pack(255,201,89) : pack(255,111,79) : pack(103,232,227)
      if(j.focus||j.priority)for(let i=-5;i<=5;i++){
        dot(x+i,y-radius-9-Math.abs(i),depth-4,pack(255,240,151),1)
        dot(x+i,y-radius-9-Math.abs(i),depth-5,pack(240,95,22))
      }
      // Four small brackets identify hostile planes without hiding their silhouettes.
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let i = 0; i < 3; i++) {
        dot(x + sx * radius, y + sy * (radius - i), depth - 3, col)
        dot(x + sx * (radius - i), y + sy * radius, depth - 3, col)
      }
      if(j.maxHp && j.hp<j.maxHp)for(let i=-radius;i<=radius;i++)dot(x+i,y-radius-4,depth-3,i<-radius+2*radius*j.hp/j.maxHp?col:pack(56,67,76))
    }
    if(combatFlight&&(combatFlight.shield||combatFlight.armor||combatFlight.cloaked)){
      const j=jets[0]
      if(project(j.x,j.y,j.z)){
        const x=prX,y=prY,d=prV,r=Math.min(86,Math.max(10,Math.max(24,tips[combatFlight.plane||0][0]+4)*jetSize()*prM))
        for(const side of [-1,1]){
          if(combatFlight.armor)for(const end of [-1,1])for(let i=0;i<=r*.38;i++)
            dot(x+side*(r*.95-i*.45),y+end*(r*.34+i),d-8,pack(255,204,98),1)
          if(combatFlight.cloaked)for(let k=0;k<3;k++)for(let i=0;i<r*.36;i++)
            dot(x+side*(r*.67+i*.38+k*3),y+i+k*5+Math.sin(time*5)*3,d-8,pack(184,159,245))
        }
        if(combatFlight.shield)for(let k=0;k<12;k++){
          const a=(k+time*.38)*Math.PI/6,b=a+.48
          for(let i=0;i<=r*.5;i++){
            const t=2*i/r
            dot(x+r*((1-t)*Math.cos(a)+t*Math.cos(b)),y+r*.86*((1-t)*Math.sin(a)+t*Math.sin(b)),d-6,
              i===0||k===Math.floor(time*6)%12?pack(210,255,255):pack(81,211,249),i===0?1:0)
          }
        }
      }
    }
  }
  function drawOffscreenIndicators() {
    combatMarkers=0
    if(!combatActors.length)return
    const dot=(x,y,color,r=0)=>{for(let oy=-r;oy<=r;oy++)for(let ox=-r;ox<=r;ox++){if(r>1&&ox*ox+oy*oy>r*r)continue;const xx=(x+ox)|0,yy=(y+oy)|0;if(xx<1||yy<1||xx>=W-1||yy>=H-1)continue;fb[yy*W+xx]=color}}
    const lead=jets[0],marks=[]
    for(const a of combatActors){
      if(!a.hostile||a.dead||a.masked||a.type==='facility'&&!a.focus)continue
      const bearing=Math.atan2(a.x-lead.x,-(a.y-lead.y)),rel=wrapAngle(bearing+vYaw)
      let rx=Math.sin(rel),ry=-Math.cos(rel)
      if(project(a.x,a.y,a.z)){
        const rc=Math.cos(vRoll),rs=Math.sin(vRoll),dx=prX-W/2,dy=prY-pivotY
        const x=vRoll?W/2+rc*dx+rs*dy:prX,y=vRoll?pivotY-rs*dx+rc*dy:prY
        if(x>18&&y>18&&x<W-18&&y<H-18)continue
        rx=x-W/2;ry=y-H/2
      }
      const edge=Math.max(Math.abs(rx)/Math.max(1,W/2-20),Math.abs(ry)/Math.max(1,H/2-20),.001)
      marks.push({a,x:clamp(Math.round(W/2+rx/edge),20,W-20),y:clamp(Math.round(H/2+ry/edge),20,H-20),dir:Math.atan2(ry,rx),behind:Math.abs(rel)>Math.PI*.72})
    }
    // Spread neighbouring arrows along their edge so clustered distant targets remain countable.
    const placed=[]
    for(const m of marks){
      const vertical=m.x<=21||m.x>=W-21,origin=vertical?m.y:m.x
      for(let i=0;i<30;i++){
        const shift=i===0?0:Math.ceil(i/2)*12*(i%2?1:-1),v=clamp(origin+shift,20,(vertical?H:W)-20)
        const x=vertical?m.x:v,y=vertical?v:m.y
        if(!placed.some(p=>Math.hypot(p.x-x,p.y-y)<11)){m.x=x;m.y=y;break}
      }
      placed.push(m)
    }
    combatMarkers=marks.length
    for(const m of marks){
      const col=m.behind?pack(190,162,235):m.a.elite?pack(255,207,95):pack(255,103,72),dark=pack(18,35,47)
      // Connected chevrons with a dark outline remain readable over bright clouds.
      const dx=Math.cos(m.dir),dy=Math.sin(m.dir),pixels=[]
      for(let i=0;i<9;i++)pixels.push([m.x-dx*i,m.y-dy*i])
      for(let i=0;i<6;i++)for(const side of [-1,1])pixels.push([m.x-dx*i-dy*i*.8*side,m.y-dy*i+dx*i*.8*side])
      for(const [x,y]of pixels)dot(x,y,dark,1)
      for(const [x,y]of pixels)dot(x,y,col)
      if(m.a.ground)for(let x=-2;x<=2;x++)dot(m.x-dx*13+x,m.y-dy*13, col)
      else if(m.a.type==='drone')dot(m.x-dx*13,m.y-dy*13,col,1)
    }
  }
  function render(landscapeOnly=false) {
    if (W === 0) return bytes
    updateView()
    frameH = H
    flameOut.count = 0
    // in the cockpit the view rolls with the jet, so the world goes onto the square sheet first
    const rolled = vK > 0 || vRoll !== 0
    const w0 = W
    const h0 = H
    const f0 = fb
    const c0 = colY
    const m0 = jetMask
    const z0 = zbuf
    const b0 = backdrop
    const y0 = vCy
    if (rolled) {
      W = sheetSide
      H = sheetSide
      fb = sheet
      colY = sheetColY
      jetMask = sheetMask
      zbuf = sheetZ
      backdrop = sheetBackdrop
      const half = sheetSide >> 1
      vCx = half
      vCy = half + (y0 - pivotY)
      // only the part of the sheet the turned frame can see is drawn
      const c = Math.abs(Math.cos(vRoll))
      const s = Math.abs(Math.sin(vRoll))
      colLo = Math.max(0, half - Math.ceil(c * (w0 / 2) + s * Math.max(pivotY, h0 - pivotY)) - 2)
      colHi = Math.min(sheetSide, half + Math.ceil(c * (w0 / 2) + s * Math.max(pivotY, h0 - pivotY)) + 2)
      rowLo = Math.max(0, half - Math.ceil(c * pivotY + s * (w0 / 2)) - 2)
      rowHi = Math.min(sheetSide, half + Math.ceil(c * (h0 - pivotY) + s * (w0 / 2)) + 2)
    } else {
      colLo = 0
      colHi = W
      rowLo = 0
      rowHi = H
    }
    drawWorld()
    drawSky()
    if(landscapeOnly&&!rolled)return bytes
    if(!combatFlight?.fieldSize)drawTrails()
    drawSmoke()
    // far jets first
    combatFaces=0
    for(const j of combatActors)drawUnitGrounding(j)
    const visibleJets = combatActors.length ? jets.concat(combatActors) : jets
    const order = visibleJets.map((j, i) => ({ i, d: (j.x - cam.x) * vSin + (j.y - cam.y) * vCos }))
    order.sort((a, b) => a.d - b.d)
    for (const e of order) {const j=visibleJets[e.i];if(j.model||UNIT_MODELS[j.type])drawUnitProp(j.model?j:{...j,model:j.type});else drawJet(j,e.i)}
    drawCombatEffects()
    if (rolled) {
      W = w0
      H = h0
      fb = f0
      colY = c0
      jetMask = m0
      zbuf = z0
      backdrop = b0
      vCx = W >> 1
      vCy = y0
      turnSheet()
      // the smooth flames were placed on the sheet: turn them with it
      const half = sheetSide >> 1
      const rc = Math.cos(vRoll)
      const rs = Math.sin(vRoll)
      for (let i = 0; i < flameOut.count; i++) {
        for (let n = 0; n < 3; n++) {
          const o = i * FLAME_F + n * 2
          const dx = flameData[o] - half
          const dy = flameData[o + 1] - half
          flameData[o] = (W >> 1) + rc * dx + rs * dy
          flameData[o + 1] = pivotY - rs * dx + rc * dy
        }
      }
      drawCockpitView()
    }
    drawOffscreenIndicators()
    return bytes
  }
  return {
    prepareField,clearFields,setRegion,
    get terrainStep(){return 1<<cellShift},
    setCombat(actors, effects) { combatActors = actors; combatEffects = effects },
    dash, setCombatFlight:applyFlight,
    setWeather(value) { weatherCover=value?.clouds||0 },
    setViewportScale(value) { viewportScale = clamp(value,.5,1) },
    get combatUnits(){return combatActors},
    get combatIndicators() { return combatMarkers },
    get combatGeometry() { return {faces:combatFaces} },
    screenPoint(a){
      if(!project(a.x,a.y,a.z+(a.height||0)*.4))return null
      const rc=Math.cos(vRoll),rs=Math.sin(vRoll),dx=prX-W/2,dy=prY-pivotY
      const x=vRoll?W/2+rc*dx+rs*dy:prX,y=vRoll?pivotY-rs*dx+rc*dy:prY
      if(!(x>=0&&x<W&&y>=0&&y<H))return null
      return {x,y,radius:prM*(a.hitRadius||17)}
    },
    aimDistance(a,cursor){
      if(!project(a.x,a.y,a.z+(a.height||0)*.4))return Infinity
      return Math.hypot(cursor.x-prX,cursor.y-prY)
    },
    aimPoint(x,y){
      const j=jets[0]
      const bearing=vC+vK<.5&&project(j.x,j.y,j.z)&&Math.hypot(x-prX,y-prY)>5?Math.atan2(x-prX,prY-y)-vYaw:j.yaw
      return {x,y,bearing}
    },
    get hullRows(){return fitted},
    get modelScale(){return jetSize()},
    crashAt(point){
      const j=jets[0]
      Object.assign(j,point,{vx:0,vy:0})
      speedNow=dashLeft=burst=0
    },
    clearWreck(){
      const j=jets[0]
      j.z=altGoal=levelFlight()?cruise:Math.max(230,j.z+80)
      j.trailLen=0
    },
    get telemetry() {
      const j = jets[0]
      return { x: j.x, y: j.y, z: j.z, yaw: j.yaw, pitch: j.pitch, roll: j.roll,
        levelFlight:levelFlight(),speed: speedNow, energy, boost, dashLeft,dashCD,headingCamera:vYaw,turn: j.yawRate / Math.max(.1, p.agility), time }
    },
    flightSave(){return {jet:{...jets[0]},cam:{...cam},follow:{...follow},time,energy,speedNow,boost,dashLeft,dashCD,burst}},
    flightLoad(d){
      Object.assign(jets[0],d.jet);Object.assign(cam,d.cam);Object.assign(follow,d.follow)
      ;({time,energy,speedNow,boost,dashLeft,dashCD,burst}=d);syncWingmen()
    },
    groundAt,
    blocksHull(x,y){const i=terrainIndex(x,y);return matMap[i]>=4||heightMap[i]>0},
    isLand(x,y) { return matMap[terrainIndex(x,y)]>=4 },
    restart(start) { resetFlight(start); syncWingmen() },
    setParams,
    resize,
    pointerMove,
    pointerLeave,
    press,
    release,
    replayIntro,
    toggleView,
    setKeys,
    step,
    render,
    get width() { return W },
    get height() { return H },
    /** the smooth flames to lay over this frame (none while the flames are drawn in pixels) */
    get flames() { return flameOut },
    /** the view the camera is in, or heading for */
    get view() { return viewTarget === 2 ? 'cockpit' : viewTarget === 1 ? 'chase' : 'top' },
  }
}
