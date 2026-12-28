import {planes,regions} from './campaign.js'
import {skills} from './specials.js'
import {labs,costs,limit,bonuses} from './career.js'
import {drawHero,drawStudy,drawUpgrade} from './upgrade-preview.js?v=4.0.0'
const $=id=>document.getElementById(id)
export function command({account,bay,fly,settings,launch}){
 const home=$('home'),lab=$('research'),root=$('flight')
 const value=(def,level)=>Number((def.base+def.step*level).toFixed(2))+def.unit
 let selected='',drawn=0
 function refresh(){
   const plane=planes[bay.plane],skill=skills[plane.id],mods=bonuses(account.ranks)
   $('home-wins').textContent='已胜 '+bay.wins+' / 8'
   $('credits').textContent=account.points
   $('lab-count').textContent=account.used+' / '+limit+'　›'
   $('save-notice').textContent=account.saved?'●　进度保存在本机':'存储不可用，本次研发无法持久保存'
   $('mission').textContent=regions[bay.map].name+'　/　'+$('difficulty').selectedOptions[0].text+'　/　'+(bay.kit?'试装 · '+bay.kit.name:bay.trial?'自由选图':'战役出击')
   $('spec').innerHTML='<b>'+plane.code+'　'+plane.name+'</b><small>'+plane.role+'　 /　 '+Math.round(plane.hp*mods.hull)+' HP　 /　 '+(60+mods.ammo)+' 发</small>'
   $('special-name').textContent='Lv.3　Q　'+skill.name+'　·　'+Number((skill.cd*mods.charge).toFixed(2))+' 秒冷却'
   $('special-tip').textContent=skill.detail
   if(bay.pilot().alt&&bay.pilot().level>=10){
     $('special-name').textContent='Lv.3　Q　折跃屏障'
     $('special-tip').textContent='短暂免伤，压制周围 210 米内敌军。'
   }
   drawStudy($('special-view'),skill.model,skill.model)
   drawHero($('featured'),plane.id)
   if(!lab.hidden)paintLab()
 }
 function paintLab(){
   const used=account.used,ranks=account.ranks
   $('lab-budget').textContent='已研发　'+used+' / '+limit+' 级'
   const grid=$('lab-cards')
   grid.replaceChildren()
   for(const def of labs){
     const n=ranks[def.key],cap=n===3,cost=costs[n]
     const tile=document.createElement('article')
     tile.innerHTML='<div class="lab-head"><canvas width="92" height="62"></canvas><div><strong>'+def.name+'</strong><div class="ranks">'+[0,1,2].map(i=>'<i class="'+(i<n?'lit':'')+'"></i>').join('')+'</div></div></div>'+
       '<div class="values">'+value(def,n)+(cap?'　满级':'　→　<b>'+value(def,n+1)+'</b>')+'</div><p>'+def.info+'</p><div class="purchase"><button class="less">−</button><button class="add">'+(cap?'已满级':used>=limit?'总等级已满':account.points<cost?'还差 '+(cost-account.points)+' 点':'研发　◆ '+cost)+'</button></div>'
     drawUpgrade(tile.querySelector('canvas'),def.icon)
     for(const by of [-1,1]){
       const btn=tile.querySelector(by<0?'.less':'.add')
       btn.id='lab-'+def.key+(by<0?'-refund':'')
       btn.disabled=by<0?!n:cap||used>=limit||account.points<cost
       btn.title=by<0?'退还 '+(costs[n-1]||0)+' 点':cap?'满级':'消耗 '+cost+' 点'
       btn.setAttribute('aria-label',def.name+' '+btn.title)
       btn.onclick=()=>{
         if(!account.change(def.key,by))return
         $('lab-notice').textContent=def.name+'　'+value(def,n+by)+'　·　'+(by>0?'已使用 '+cost:'已退回 '+costs[n-1])+' 研发点'
         const y=home.scrollTop
         refresh();home.scrollTop=y
         $(btn.id).focus({preventScroll:true})
       }
     }
     grid.append(tile)
   }
 }
 function panel(research){
   lab.hidden=!research;$('lobby').hidden=research
   $('lab-notice').textContent=''
   home.scrollTop=0;refresh()
 }
 function show(research=false){
   root.classList.add('at-home');home.hidden=false;panel(research)
 }
 function hide(){home.hidden=true;root.classList.remove('at-home')}
 function next(step){bay.cyclePlane(step);refresh()}
 $('lab-back').onclick=()=>panel(false)
 $('wallet').onclick=() =>panel(lab.hidden)
 $('home-research').onclick=()=>panel(true)
 $('home-hangar').onclick=()=>bay.open()
 $('home-launch').onclick=launch
 $('home-free').onclick=fly
 $('home-settings').onclick=settings
 $('previous').onclick=()=>next(-1)
 $('following').onclick=()=>next(1)
 function animate(now){
   if(now-drawn<80||!lab.hidden)return
   drawn=now;drawHero($('featured'),bay.plane,211+14*Math.sin(now*.00046))
 }
 function key(e){
   if(e.target.closest('button')&&['Space','Enter'].includes(e.code))return
   if(e.repeat)return
   if(!lab.hidden){if(e.code==='Escape')panel(false);return}
   if(e.code==='KeyC'||e.code==='Enter')launch()
   if(e.code==='KeyG')bay.open()
   if(e.code==='ArrowLeft'||e.code==='ArrowRight')next(e.code==='ArrowLeft'?-1:1)
 }
 return {get visible(){return !home.hidden},show,hide,refresh,key,animate}
}
