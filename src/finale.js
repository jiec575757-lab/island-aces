import {structures} from './fortress.js?v=3.8.2'
import {buildVoxelMesh} from './voxel-mesh.js?v=3.8.2'
import {drawVoxelMesh} from './voxel-renderer.js'
// Render a short independent view of the falling sections after the combat simulation stops.
export function finale(canvas,id,sound,done,phase=3){
 const model=structures[id===7?['boss7','stormSea','stormSky'][phase-1]:'boss'+id],tiles=new Map(),ctx=canvas.getContext('2d')
 const w=canvas.width,h=canvas.height,buffer=ctx.createImageData(w,h),frame=new Uint32Array(buffer.data.buffer),depth=new Float32Array(w*h)
 const S=Math.sin,C=Math.cos,rand=k=>.5+.5*S(k*913.761)
 for(const v of model){
  const key=Math.floor(v[0]/11)+','+Math.floor(v[1]/14)+','+Math.floor(v[2]/11)
  if(!tiles.has(key))tiles.set(key,[])
  tiles.get(key).push(v)
 }
 const chunks=[...tiles.values()].map((cells,i)=>{
   const pivot=cells[Math.floor(cells.length/2)]
   return {mesh:buildVoxelMesh(cells.map(([x,y,z,c])=>[x-pivot[0],y-pivot[1],z-pivot[2],c])),pivot,
     at:rand(i)*.8+.23,vx:(rand(i+2)-.5)*74,vy:(rand(i+5)-.5)*85,vz:28+rand(i+8)*62,spin:rand(i+3)*7-3.5}
 })
 let start=performance.now(),last=-1,finished=false
 const cam={x:0,y:0,z:0,cos:1,sin:0,q:0,scale:3.45,tan:.63,cx:w/2,cy:h*.54}
 function end(){if(finished)return;finished=true;canvas.hidden=true;canvas.onclick=null;done()}
 canvas.hidden=false;canvas.onclick=end
 function loop(now){
  if(finished||canvas.hidden)return
  const t=(now-start)/1000
  if(t>=2.85)return end()
  if(last<Math.floor(t*3)&&t<1.6){sound('explosion');last=Math.floor(t*3)}
  cam.cos=C(.45+t*.38);cam.sin=S(.45+t*.38);cam.scale=2.95+Math.min(t,1.35)*.49;cam.cx=w/2+S(t*101)*Math.min(1,t*3)*3
  for(let j=0;j<h;j++)frame.fill((255<<24)|((76+j*.16)<<16)|((48+j*.13)<<8)|19,j*w,(j+1)*w)
  depth.fill(Infinity)
  for(const {mesh,pivot,at,vx,vy,vz,spin} of chunks){
    const u=Math.max(0,t-at),a=u*spin,r={x:pivot[0]+vx*u,y:pivot[1]+vy*u,z:pivot[2]+vz*u-84*u*u}
    drawVoxelMesh(mesh,r,[[C(a),S(a),0],[-S(a)*C(a),C(a)*C(a),S(a)],[S(a)**2,-C(a)*S(a),C(a)]],1,cam,frame,depth,w,h,[-.45,.7,1])
  }
  ctx.putImageData(buffer,0,0)
  // Sparks inherit the momentum of separating panels.
  for(const [i,chunk] of chunks.entries()){
    const u=t-chunk.at
    if(u<0||u>.9||i%3)continue
    const [x,y,z]=chunk.pivot
    const px=cam.cx+(x+chunk.vx*u*.37)*cam.scale,py=cam.cy+(y*cam.tan-z-u*chunk.vz*.44)*cam.scale
    for(let j=0;j<7;j++){
      const a=j*2.4+i,d=u*(24+rand(i+j)*97)
      ctx.fillStyle=u<.14?'#fffbe2':u<.32?'#ffcf55':u<.54?'#ff7235':'#b95738'
      const n=1+Math.floor((1-u)*3)
      ctx.fillRect(Math.round(px+C(a)*d),Math.round(py+S(a)*d+u*u*96),n,n)
    }
  }
  for(let i=0;i<185;i++){
    const u=t-rand(i)*1.2-.1
    if(u<0||u>1.65)continue
    const puff=i<42,k=puff?16:2,r=k*(.2+rand(i+7))*Math.sin(Math.min(Math.PI,u*2))
    const x=w/2+(rand(i+13)-.5)*(135+u*160),y=h*.47+(rand(i+3)-.5)*98-u*rand(i+62)*126+(puff?0:u*u*93)
    ctx.fillStyle=u<.12?'#fff1b7':u<.35?'#ffaf39':u<.56?'#ec5527':puff?(i%2?'#343743':'#505361'):'#fc8f34'
    ctx.fillRect(x|0,y|0,Math.ceil(r*2),Math.ceil(r*1.7))
  }
  if(t>.75){ctx.strokeStyle='#ffda84';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(w/2,h*.56,(t-.75)*247,(t-.75)*124,0,0,2*Math.PI);ctx.stroke()}
  if(t>2){ctx.fillStyle='rgba(7,20,34,'+Math.min(.96,(t-2)*1.25)+')';ctx.fillRect(0,0,w,h)}
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}
