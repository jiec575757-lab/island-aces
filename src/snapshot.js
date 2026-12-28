// Preserve shared targets, orders, wing slots and in-flight shots. No terrain buffers or DOM nodes.
export function encode(value){
 const seen=new Map(),nodes=[]
 function pack(v){
   if(!v||typeof v!=='object')return typeof v==='number'&&!Number.isFinite(v)?null:v
   if(seen.has(v))return {r:seen.get(v)}
   const index=nodes.length
   const obj=Array.isArray(v)||ArrayBuffer.isView(v)?[]:{}
   seen.set(v,index);nodes.push(obj)
   for(const k of Object.keys(v))obj[k]=pack(v[k])
   return {r:index}
 }
 pack(value);return JSON.stringify({version:4,nodes})
}
export function decode(text){
 const {version,nodes}=JSON.parse(text)
 if(version!==4||!Array.isArray(nodes))throw Error('无法读取此存档')
 for(const obj of nodes)for(const [key,value] of Object.entries(obj)){
   if(['__proto__','constructor','prototype'].includes(key))throw Error('存档异常')
   if(value&&typeof value==='object')obj[key]=nodes[value.r]
 }
 return nodes[0]
}
export function reconnect(d,pairs){
 const seen=new Set(),refs=new Map(pairs)
 function patch(v){
   if(!v||typeof v!=='object')return v
   const dest=refs.get(v)||v
   if(!seen.has(v)){
     seen.add(v)
     for(const k in v)dest[k]=patch(v[k])
   }
   return dest
 }
 patch(d)
}