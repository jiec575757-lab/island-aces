from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
base=next(Path('.').glob('*2.8.html')).resolve().as_uri() if 'offline' in sys.argv else 'http://127.0.0.1:4293/'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w,h,touch in [(1240,760,False),(740,340,True)]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=touch,has_touch=touch,device_scale_factor=.75)
  p.set_default_timeout(12000)
  errs=[]
  def error(e):
   if not errs:print(e.stack,flush=True)
   errs.append(str(e))
  p.on("pageerror",error)
  p.goto(base+'?inspect')
  p.wait_for_function('!!window.flightLab')
  def pic(a):
   p.screenshot(path=f'artifacts/{a}{w}.png')
   assert not errs
  def click(x):p.locator(x).first.click()
  click('#hangar-toggle')
  pic('bay')
  click('[data-index="5"]')
  click('#brief-go')
  click('[data-index="1"]')
  pic('maps')
  click('[data-panel="2"]')
  click('#trial-kit')
  pic('combos')
  click('#brief-go')
  p.wait_for_timeout(410)
  print(w,p.inner_text('#orders'),p.evaluate('[flightLab.combat.state.hp,flightLab.combat.state.region,flightLab.combat.installations.length]'),flush=True)
  assert 'vulcan' in p.evaluate('flightLab.combat.state.evolved')
  pic('ice')
  p.evaluate("""()=>{while(flightLab.combat.state.selecting)document.querySelector('.upgrade-card').click();document.querySelector('#hangar-toggle').click()}""")
  pic('tactics')
  assert p.evaluate("Array.from(document.querySelectorAll('.slot')).every(b=>b.scrollHeight<=b.clientHeight+2)")
  click('[data-target=ammo]')
  click('#brief-go')
  assert p.evaluate("flightLab.combat.state.target==='ammo'")
  p.evaluate("""()=>{const c=flightLab.combat; c.targets[0].hp=710;c.step(.02)}""")
  p.wait_for_timeout(320)
  pic('boss')
  p.evaluate("""()=>{const c=flightLab.combat,a=c.installations[0];while(c.state.selecting)c.chooseUpgrade(c.state.choices[0].id);c.effects.splice(0);c.effects.push({target:a,kind:'bullet',enemy:false,x:a.x,y:a.y,z:a.z+27,vx:0,vy:0,vz:0,damage:9999,life:2});c.step(.02)}""")
  print(p.evaluate("(()=>{const s=flightLab.combat.state;return [s.won,s.over,s.selecting,s.baseHp,document.querySelector('#finale').hidden]})()"),flush=True)
  p.wait_for_timeout(460)
  pic('cinema')
  p.wait_for_selector('#result-screen:not([hidden])')
  assert '胜利' in p.inner_text('#result-screen h1')
  click('#free-flight')
  click('#combat-toggle')
  assert p.evaluate('flightLab.combat.state.maxHp')==160
  print('victory, map, restart ok',w,errs,flush=True)
  p.close()
 b.close()
