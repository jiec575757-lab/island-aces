from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
game=next(root.glob('*2.8.html')).as_uri()+'?inspect'
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w,h,mobile in [(1280,800,False),(740,320,True)]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile)
  p.set_default_timeout(12000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.clock.install()
  p.goto(game)
  p.wait_for_function("!!window.flightLab")
  p.clock.pause_at(p.evaluate("Date.now()+2000"))
  p.clock.run_for(1500)
  assert not p.locator('#drill').count()
  p.locator('#settings-toggle').click()
  assert p.locator('#difficulty').input_value()=='easy'
  p.locator('#settings-close').click()
  p.locator('#combat-toggle').click()
  p.clock.run_for(1050)
  assert p.locator('#contact').is_visible()
  assert '总基地' in p.inner_text('#contact-name')
  assert int(p.locator('#contact-model').get_attribute('data-faces'))>0
  assert p.evaluate("flightLab.combat.targets.filter(a=>a.takeoff).length")==2
  assert 'HEAT' not in p.inner_text('#systems')
  assert p.locator('#pixel-hud').get_attribute('data-heat') is not None
  assert p.locator('#pixel-hud').get_attribute('data-tracking') is not None
  p.screenshot(path=str(root/f'artifacts/airfield-{w}.png'))
  p.clock.run_for(2750)
  assert '巡逻战机' in p.inner_text('#contact-name')
  assert '×2' in p.inner_text('#contact-name')
  assert p.evaluate("!flightLab.paused&&flightLab.combat.state.elapsed>3.5")
  p.screenshot(path=str(root/f'artifacts/contact-{w}.png'))
  p.keyboard.press('p')
  time=p.evaluate('flightLab.combat.state.countdown')
  p.clock.run_for(350)
  assert p.evaluate('flightLab.combat.state.countdown')==time
  p.keyboard.press('p')
  p.evaluate("""()=>{const c=flightLab.combat,t=c.targets.find(a=>a.type==='hq')
    c.effects.unshift({target:t,kind:'bullet',enemy:false,x:t.x,y:t.y,z:t.z+24,vx:0,vy:0,vz:0,damage:t.maxHp,life:2})
    c.step(.02)}""")
  p.clock.run_for(80)
  assert p.locator('#finale').is_visible()
  p.locator('#finale').click()
  assert '胜利' in p.inner_text('#result-screen h1')
  assert p.locator('#ad-revive').is_hidden()
  p.screenshot(path=str(root/f'artifacts/victory-{w}.png'))
  p.locator('#free-flight').click()
  p.locator('#settings-toggle').click()
  p.select_option('#difficulty',value='hard')
  p.locator('#settings-close').click()
  p.locator('#combat-toggle').click()
  assert p.evaluate("flightLab.combat.state.baseHp")==2400
  print(w,'runway, notices, heat and tracking, pause, victory, difficulty OK',errors)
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
