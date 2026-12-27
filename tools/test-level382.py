from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w,h,touch in [(1180,730,False),(740,340,True)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch)
  errors=[]
  p.on("pageerror",lambda e:errors.append(str(e)))
  p.clock.install()
  p.goto((root/'海岛飞行队-原版模型优化3.8.2.html').as_uri()+'?inspect')
  p.wait_for_function('!!window.flightLab')
  p.clock.pause_at(p.evaluate('Date.now()+2000'))
  p.locator('#home-launch').click()
  run=p.clock.run_for
  def pos():
   return p.evaluate("()=>{const s=flightLab.scene,t=s.telemetry;return [t.x,t.y,t.z,t.yaw,t.speed,s.view,s.screenPoint(t)?.x]}")
  def snap(key):p.screenshot(path=str(root/f'artifacts/{key}382-{w}.png'))
  run(240)

  a=pos()
  assert a[2]==110 and a[4]>75 and a[5]=='top',a
  def axis(direction):
   if touch:
    item=p.locator('#flight-stick');r=item.bounding_box()
    x,y=dict(up=(.5,.1),down=(.5,.9),right=(.9,.5))[direction]
    item.dispatch_event('pointerdown',dict(pointerId=39,pointerType='touch',clientX=r['x']+r['width']*x,clientY=r['y']+r['height']*y,button=0))
    run(350)
    item.dispatch_event('pointerup',dict(pointerId=39,pointerType='touch'))
   else:
    key=dict(up='w',down='ArrowDown',right='d')[direction]
    p.keyboard.down(key);run(350);p.keyboard.up(key)
   return pos()
  for direction in ['up','down']:
   pt=axis(direction)
   assert pt[2]==110 and pt[4]>75 and abs(pt[3]-a[3])<.03,(a,pt)
  d=axis('right')
  assert d[2]==110 and d[3]>a[3]+.12 and d[4]>55,(a,d)
  run(230)
  assert pos()[4]>60 and '定高' in p.locator('#height').text_content()
  snap('flight')
  for view in ['chase','cockpit','top']:
   if touch:p.locator('#view-toggle').tap()
   else:p.keyboard.press('Space')
   run(160);pt=pos()
   assert pt[5]==view,(pt,errors)
   if view=='top':
    assert pt[2]==110 and axis('up')[2]==110 and axis('down')[2]==110
   else:
    pt2=axis('down')
    assert abs(pt2[2]-pt[2])>1 and '高度' in p.locator('#height').text_content(),(pt,pt2)
  print(w,'original steering, altitude lock and 3 views OK',a,d,pos(),errors,flush=True)
  assert not errors
  p.close()
 b.close()
