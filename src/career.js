// Account-wide research. Store total earnings so reallocating cannot mint points.
export const limit=10,costs=[60,110,180]
export const labs=[
 ['ammo','扩容弹仓','发',60,6,'开局与补给均装满弹仓。','rapid'],
 ['supply','自动补弹','发/秒',3,.12,'提高每秒自然补弹。','missile'],
 ['hull','机体强化','%',100,4,'按所选机型增加生命上限。','armor'],
 ['cool','循环散热','%',100,4,'强化自然散热与过热恢复。','laser'],
 ['power','改良弹芯','%',100,2,'提高主机炮基础伤害。','damage'],
 ['charge','技能充能','%',100,-3,'缩短主动技能冷却时间。','radar']
].map(([key,name,unit,base,step,info,icon])=>({key,name,unit,base,step,info,icon}))
export const initialCredits=100
export function levels(raw={}){
 const ranks={}
 let left=limit
 for(const {key} of labs){
   const n=raw?.[key]
   ranks[key]=Number.isInteger(n)?Math.min(left,3,Math.max(0,n)):0
   left-=ranks[key]
 }
 return ranks
}
export function bonuses(raw={}){
 const r=levels(raw)
 return {ammo:6*r.ammo,supply:.12*r.supply,hull:1+.04*r.hull,cool:1+.04*r.cool,power:1+.02*r.power,charge:1-.03*r.charge}
}
export function rewards(s){
 const progress=Math.max(0,Math.min(1,s.coreProgress||0))
 const merit=Math.min(18,2*s.kills)+Math.floor(25*progress)+Math.min(12,Math.floor(s.elapsed/10)*2)
 const earned=merit+(s.won?32:0)
 return Math.floor(earned*({normal:1.18,hard:1.35}[s.difficultyId]||1))
}
export function career(storage){
 const key='island-aces-research-1'
 let bank=initialCredits,ranks=levels(),available=true
 const spent=()=>Object.values(ranks).reduce((sum,n)=>sum+costs.slice(0,n).reduce((a,b)=>a+b,0),0)
 const used=()=>Object.values(ranks).reduce((a,b)=>a+b,0)
 const balance=()=>bank-spent()
 try{
   storage??=globalThis.localStorage
   const saved=JSON.parse(storage.getItem(key))
   if(saved&&Number.isSafeInteger(saved.bank)&&saved.bank>=initialCredits){
     bank=saved.bank;ranks=levels(saved.ranks)
     if(balance()<0)ranks=levels()
   }
 }catch{available=false}
 function save(){try{storage.setItem(key,JSON.stringify({bank,ranks}));available=true}catch{available=false}}
 function change(id,by){
   const n=ranks[id]
   if(!Number.isInteger(n)||![1,-1].includes(by))return false
   if(by===1?(n>=3||used()>=limit||balance()<costs[n]):!n)return false
   ranks[id]+=by;save();return true
 }
 let run=-1,paid=0
 function settle(id,state){
   if(!state.over||id<run)return 0
   if(id!==run){run=id;paid=0}
   const delta=Math.max(0,rewards(state)-paid)
   paid+=delta;bank+=delta;save()
   return delta
 }
 return {change,settle,get paid(){return paid},get ranks(){return {...ranks}},get points(){return balance()},get used(){return used()},get saved(){return available}}
}
