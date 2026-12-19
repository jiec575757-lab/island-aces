// Local capture tool, excluded from the release build. No camera/microphone access.
export function installGameplayRecorder({root,audio,start,combat,params}){
 const record=document.createElement('button');record.textContent='录制 24 秒玩法';record.className='ui';record.style.cssText='position:absolute;top:12px;left:40%;z-index:1000';root.append(record)
 record.onclick=async()=>{
  record.remove();await document.fonts.ready;await audio.unlock();start()
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false
  const stream=canvas.captureStream(30),sound=audio.captureStream();if(sound)for(const track of sound.getAudioTracks())stream.addTrack(track)
  const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6500000}),chunks=[]
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  const box=root.getBoundingClientRect(),sx=1280/box.width,sy=720/box.height
  const text=(value,x,y,size=16,color='#f2e7c8')=>{c.font=`${size}px "Island Pixel",monospace`;c.fillStyle='#102638';c.fillText(value,x+2,y+2);c.fillStyle=color;c.fillText(value,x,y)}
  const overlay=()=>{
   const upgrade=document.getElementById('upgrade-screen');if(upgrade.hidden)return
   c.fillStyle='rgba(11,31,49,.85)';c.fillRect(0,0,1280,720);text(document.getElementById('upgrade-title').textContent,420,155,24)
   document.querySelectorAll('.upgrade-card').forEach((card,i)=>{const x=205+i*295;c.fillStyle='#163547';c.fillRect(x,210,280,290);c.strokeStyle='#dbb873';c.strokeRect(x,210,280,290);text(card.querySelector('strong').textContent,x+18,260,20);text(card.querySelector('em').textContent,x+18,295,15,'#8ddbc7');const desc=card.querySelector('p').textContent;for(let j=0;j<desc.length;j+=14)text(desc.slice(j,j+14),x+18,335+Math.floor(j/14)*25,15)})
  }
  let active=true
  const frame=()=>{if(!active)return;c.fillStyle='#184779';c.fillRect(0,0,1280,720)
   for(const id of ['world','flame','weather','pixel-hud','radar']){const layer=document.getElementById(id);if(layer.closest('[hidden]'))continue;const b=layer.getBoundingClientRect();c.drawImage(layer,(b.x-box.x)*sx,(b.y-box.y)*sy,b.width*sx,b.height*sy)}
   text(document.getElementById('weather-label').textContent,193,88,12);text(document.getElementById('radar-label').textContent,38,250,11)
   const names=['退出空战',params.view==='chase'?'追尾':params.view==='cockpit'?'驾驶舱':'俯视','设置','暂停'];names.forEach((v,i)=>{const x=914+i*76;c.fillStyle=i?'#15384b':'#ef772b';c.fillRect(x,20,70,34);text(v,x+8,42,13)})
   const message=document.getElementById('message');if(message.classList.contains('visible')){c.fillStyle='rgba(18,44,61,.8)';c.fillRect(420,147,440,37);text(message.textContent,437,171,14)}overlay();requestAnimationFrame(frame)
  }
  recorder.onstop=()=>{active=false;stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:mime}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='island-aces-gameplay.webm';link.textContent='保存实机视频';link.className='ui';link.style.cssText='position:absolute;inset:20px auto auto 42%;z-index:1001;background:#123b54;padding:18px';root.append(link);document.title='玩法录制完成 · 海岛飞行队'}
  frame();recorder.start();setTimeout(()=>recorder.stop(),24000)
 }
}
