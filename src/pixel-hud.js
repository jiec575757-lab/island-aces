// Render the same status panel on screen and in the recording canvas.
export function createPixelHud(canvas){
 const ctx=canvas.getContext('2d'),font=getComputedStyle(canvas).fontFamily
 let last=''
 function text(label,x,y,color='#e9f7ff',size=13,align='left'){
   ctx.textAlign=align;ctx.font=size+'px '+font;ctx.fillStyle=color;ctx.fillText(label,x,y)
 }
 function bar(x,y,width,height,fraction,color){
   ctx.fillStyle='#31495c';ctx.fillRect(x,y,width,height)
   ctx.fillStyle=color;ctx.fillRect(x,y,Math.round(Math.max(0,Math.min(fraction,1))*width),height)
 }
 return s=>{
   const hp=Math.ceil(s.hp),max=s.maxHp||100,ammo=Math.floor(s.ammo),xp=Math.floor(s.xp)
   const speed=Math.round(s.speed),heat=Math.floor(s.heat||0),tracking=s.tracking||0,shield=Math.ceil(s.shield||0)
   const alert=s.threat?'MSL':s.locked?'LOCK':s.detected?'SCAN':''
   const altitude=Math.round(s.altitude||0)
   const sig=[altitude,hp,max,shield,ammo,s.stats.ammoMax,s.level,xp,s.xpNext,speed,heat,s.hot,tracking,alert].join('/')
   if(sig===last)return
   last=sig
   ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,212,112)
   ctx.fillStyle='#071e32ed';ctx.fillRect(0,0,212,112)
   const cyan='#85ebf1',gold='#ffcb73',muted='#afd0df',health=hp/max>.55?'#63e4b1':hp/max>.25?gold:'#ff7759'
   text('生命',10,17,muted,12);text(hp+' / '+max,47,17,health,13)
   if(shield)text('盾+'+shield,141,17,cyan,11,'right')
   text('高 '+altitude+'m',202,17,gold,11,'right')
   bar(10,24,192,9,s.hp/max,health)
   ctx.fillStyle='#081b2d88'
   for(let n=1;n<10;n++)ctx.fillRect(10+Math.round(19.2*n),24,1,9)
   text('速度',10,51,muted,12);text(speed,77,52,cyan,17,'right');text('m/s',81,51,cyan,10)
   text('弹药',112,51,muted,12);text(ammo+'/'+s.stats.ammoMax,202,52,ammo<10?gold:'#fff',13,'right')
   text('炮温',10,71,muted,12);text(heat+'%',96,71,s.hot?'#ff8654':'#fff',12,'right')
   text('追踪',112,71,muted,12);text((alert?alert+' ':'')+tracking,202,71,alert?'#ff8654':'#fff',12,'right')
   bar(10,76,86,3,heat/100,heat>75?'#ff835c':cyan)
   text('Lv.'+s.level+'  经验',10,95,gold,12);text(xp+' / '+s.xpNext,202,95,gold,12,'right')
   bar(10,101,192,4,xp/s.xpNext,gold)
   Object.assign(canvas.dataset,{altitude,heat,tracking,alert,hp,maxHp:max,ammo,level:s.level,xp,speed})
   canvas.setAttribute('aria-label','血量 '+hp+'/'+max+'，速度 '+speed+' 米每秒，高度 '+altitude+' 米，弹药 '+ammo+'/'+s.stats.ammoMax+'，等级 '+s.level+'，炮温 '+heat+'%，追踪 '+tracking)
 }
}
