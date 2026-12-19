()=>{
 const {scene:s,params,weather}=gallery
 const c=document.createElement('canvas'),w=c.width=480,h=c.height=288,ctx=c.getContext('2d')
 s.resize(w,h)
 const overlay=document.getElementById('weather')
 overlay.width=w;overlay.height=h
 s.setKeys(0,0,false,0);s.pointerLeave()
 window.sampleScene=key=>{
   const mount=key.startsWith('mounted-')||key==='stockJet'
   const top=mount||['damageJet','equipped','jam','repair','top','wingmen','shield','armor','cloaked','flare'].includes(key)
   const view=top?'top':key==='cockpit'?'cockpit':'chase'
   const timeOfDay=['night','sunset'].includes(key)?key:'day'
   const mode=['cloudy','rain','storm','fog'].includes(key)?key:'clear'
   const options={...params,jetScale:mount||key==='damageJet'||key==='equipped'?1.9:params.jetScale,view,flameStyle:'pixel',intro:false,wingmen:key==='wingmen'?2:0,timeOfDay,followPointer:false,clouds:['jam','repair'].includes(key)?0:.45}
   if(!key.startsWith('mounted-')){
   s.setCombat([],[]);s.setCombatFlight(null);s.setParams(options);s.restart()
   s.setViewportScale(key==='jam'?.29:key==='repair'?.65:1)
   weather.setMode(mode);weather.step(1.6);weather.render()
   for(let i=0;i<125;i++)s.step(.02)
   }
   if(mount)s.setCombatFlight({speed:1,agility:1.65,loadout:key==='stockJet'?{}:{[key.slice(8)]:1}})
   if(key==='damageJet'||key==='equipped'){
     s.setCombatFlight({speed:1,agility:1.65,loadout:{missile:1,secondary:1,armor:1,wingman:1},parts:key==='damageJet'?{right:6}:{}})
     for(let i=0;i<45;i++)s.step(.02)
   }
   const p=s.telemetry,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw)
   const pt=(u,d,z=0)=>({x:p.x+cs*u+sn*d,y:p.y+sn*u-cs*d,z:p.z+z})
   const effects=[],actors=[]
   function unit(type,u,d,z=0,elite=false,enemy=true){
     const j={...pt(u,d,z),yaw:p.yaw+Math.PI,model:type,type,hostile:enemy,elite,scale:1,hp:2,maxHp:3}
     actors.push(j);return j
   }
   if(key==='bullet'||key==='missile'){
      for(let i=0;i<3;i++)for(const side of [-1,1]){
        let d=50+i*42,r=side*(21+i*21),t=pt(r,d-10,5)
        effects.push({...pt(r,d,5),kind:key,enemy:side===1,px:t.x,py:t.y,pz:t.z,vx:sn*400,vy:-cs*400,vz:10,yaw:p.yaw,life:2,maxLife:2})
      }
   }else if(['laser','enemyLaser','warning'].includes(key)){
      effects.push({...pt(-46,41,0),end:pt(110,370,35),kind:key==='warning'?'laser-warn':'laser',enemy:key!=='laser',life:.1,maxLife:.18})
   }else if(key==='blast'){
      for(let i=0;i<3;i++)effects.push({...pt((i-1)*36,90,5),kind:'blast',size:11,life:[.9,.65,.28][i],maxLife:1})
   }else if(key==='flare')effects.push({...pt(0,0),kind:'flare',size:90,life:.64,maxLife:1})
   else if(['shield','armor','cloaked'].includes(key)){
      s.setCombatFlight({[key]:true,agility:1,speed:1})
      unit('fighter',47,171)
   }else if(key==='repair'||key==='jam'){
      const j=unit(key==='jam'?'jammer':'base',-54,40,0,true)
      search:for(let r=30;r<200;r+=5)for(let a=0;a<6.28;a+=.25){
        const pos=pt(Math.cos(a)*r,Math.sin(a)*r)
        if(s.groundAt(pos.x,pos.y)>=5){Object.assign(j,pos);break search}
      }
      Object.assign(j,{ground:true,height:31,z:s.groundAt(j.x,j.y)+2,jamRadius:key==='jam'?330:0})
      if(key==='repair')effects.push({...j,z:j.z+5,kind:'repair',size:165,life:.32,maxLife:.85})
   }else if(key==='markers'){
      unit('fighter',-39,92);unit('tank',43,101,4,true);unit('ally',26,38,1,false,false)
      unit('fighter',180,12);unit('hunter',-180,23,0,true);unit('fighter',6,-270)
   }
   s.setCombat(actors,effects)
   ctx.putImageData(new ImageData(s.render(),w,h),0,0)
   ctx.drawImage(overlay,0,0);return c.toDataURL()
 }
}
