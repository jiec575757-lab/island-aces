from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
game=next(root.glob('*2.3.html')).as_uri()+'?inspect'
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w,h,mobile in [(1280,800,False),(740,320,True)]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile)
  p.set_default_timeout(7000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.clock.install()
  p.goto(game)
  p.wait_for_function("!!window.flightLab")
  p.clock.pause_at(p.evaluate("Date.now()+2000"))
  p.clock.run_for(1800)
  assert p.evaluate('!!window.flightLab'),errors
  p.locator('#settings-toggle').click()
  p.select_option('#drill',value='escort')
  p.locator('#launch-drill').click()
  p.clock.run_for(2340)
  assert p.locator('#wing-mode').is_visible(),errors
  if mobile:p.locator('#wing-mode').tap()
  else:p.keyboard.press('v')
  p.clock.run_for(50)
  assert '防御' in p.locator('#wing-mode').inner_text()
  p.keyboard.press('v')
  p.evaluate("""()=>{const {combat:c,scene:s}=flightLab,p=s.telemetry,a=p.yaw-1.35
    c.damage(8,{x:p.x+100*Math.cos(p.yaw),y:p.y+100*Math.sin(p.yaw)})
    c.effects.push({kind:'missile',homing:true,playerTarget:true,enemy:true,x:p.x+Math.sin(a)*190,y:p.y-Math.cos(a)*190,z:p.z,speed:155,vx:-155*Math.sin(a),vy:155*Math.cos(a),vz:0,life:5,maxLife:5,damage:8})
  }""")
  p.clock.run_for(360)
  assert '导弹来袭' in p.inner_text('#warning-text'),(errors,p.evaluate('flightLab.snapshot()'))
  assert '右翼' in p.inner_text('#damage-state')
  p.screenshot(path=str(root/f'artifacts/sortie-{w}.png'))
  assert p.evaluate('flightLab.combat.state.mission.id')=='escort'
  p.keyboard.press('p')
  time=p.evaluate('flightLab.combat.state.mission.remaining')
  p.clock.run_for(520)
  assert p.evaluate('flightLab.combat.state.mission.remaining')==time
  p.keyboard.press('p')
  for v in ['raid','fleet','ace','supply','evac','battle','hunt','intercept','hold']:
   p.evaluate("v=>{flightLab.setCombat(false);flightLab.setCombat(true,v)}",v)
   p.clock.run_for(100)
   assert p.evaluate('flightLab.combat.state.mission.id')==v,(v,p.inner_text('#orders'))
  print(w,'10 mission starts, wing control, incoming missile, damage and pause OK',errors)
  p.close()
 p=b.new_page()
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'海岛飞行队·素材库.html').as_uri()+'#upgrades')
 p.locator('#live').click()
 print(p.inner_text('#count'))
 assert p.locator('.pic').count()==18
 for i in range(18):
  p.locator('.pic').nth(i).click()
  for name in ['未装配','装机效果']:
   p.get_by_role('button',name=name,exact=True).click()
   assert p.locator('dialog img').evaluate('async i=>{await i.decode();return i.naturalWidth}')==480
  p.locator('#close').click()
 b.close()
 assert not errors,errors
 print('18 pairs verified')

