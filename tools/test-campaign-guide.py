from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="chrome",headless=True)
 p=b.new_page()
 p.set_default_timeout(7000)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.add_init_script("""const old=OscillatorNode.prototype.start;window.tones=[];
 OscillatorNode.prototype.start=function(...args){window.tones.push(this.frequency.value);return old.apply(this,args)}""")
 p.goto((root/'海岛飞行队·素材库.html').as_uri()+'#current')
 for name,n in [('武器进化',9),('可驾驶战机',8),('总基地设施',11),('首领',8),('作战地图',8)]:
  p.locator("nav").get_by_text(name,exact=True).click()
  assert p.locator('.pic').count()==n
  assert p.evaluate("""async()=>{const all=[...document.querySelectorAll('.pic img')];await Promise.all(all.map(i=>i.decode()));return all.every(i=>i.naturalWidth>300)}""")
  p.locator('.pic').first.click()
  if name!='作战地图':
   for label in ('斜视','俯视','侧视'):
    p.locator("dialog").get_by_text(label,exact=True).click()
    assert p.locator('dialog img').evaluate('async i=>{await i.decode();return i.naturalWidth}')==336
  p.locator('#close').click()
  print(name,n,'OK')
 p.locator('nav').get_by_text('声音',exact=True).click()
 for i in range(1,9):
  p.evaluate("tones=[]")
  p.locator('#J0'+str(i)+' .primary').click()
  p.wait_for_function("tones.length>=5 && soundContext.state==='running'")
  p.locator('#J0'+str(i)).get_by_text("停止",exact=True).click()
 print('8 Web Audio cues started',errors)
 assert not errors
 b.close()
