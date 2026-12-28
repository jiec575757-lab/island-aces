from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 errors=[]
 def page():
  p=b.new_page(viewport={'width':1280,'height':840})
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(13000)
  return p
 p=page()
 p.goto((root/'海岛飞行队·素材库.html').as_uri())
 p.wait_for_selector('#list.catalog button')
 print(p.locator('#count').inner_text(),flush=True)
 print(p.evaluate('''()=>Object.fromEntries([...new Set(cards.map(c=>c.group))].map(g=>[g,cards.filter(c=>c.group===g).length]))'''))
 p.screenshot(path=str(root/'artifacts/guide40.png'))
 assert p.evaluate("cards.every(c=>!c.pic||pics[c.pic])")
 assert p.evaluate("cards.filter(c=>c.pic.endsWith('-iso')).every(c=>['iso','top','side'].every(v=>pics[c.pic.slice(0,-3)+v]))")
 for label,n in [('建筑升级',18),('敌军指挥官',6),('敌军工业',6)]:
  p.locator('nav').get_by_text(label,exact=True).click()
  assert p.locator('article').count()==n
  p.evaluate('window.scrollTo(0,0)')
  p.wait_for_timeout(180)
  p.screenshot(path=str(root/('artifacts/'+label+'40.png')))
  p.locator('nav').get_by_text('总览',exact=True).click()
 p.locator('#list button').filter(has_text='战场支援').first.click()
 assert p.locator('article').count()==3
 p.locator('#X01 .pic').click()
 p.get_by_text('俯视',exact=True).click()
 assert p.evaluate("document.querySelector('dialog img').naturalWidth>0")
 p.locator('#close').click()
 p.locator('input').fill('金币到账')
 p.locator('#S27 .primary').click()
 p.wait_for_function("soundContext && soundContext.currentTime>.4")
 p.locator('#archive').click()
 p.wait_for_function("!live")
 p.locator('#live').click()
 p.wait_for_function("live")
 p.locator('input').fill('N16')
 assert p.locator('article').count()==1
 p.locator('nav').get_by_text('基地防御',exact=True).click()
 p.locator('#N06').scroll_into_view_if_needed()
 p.screenshot(path=str(root/'artifacts/fleet40.png'))
 p.set_viewport_size({'width':390,'height':844})
 p.locator('nav').get_by_text('总览',exact=True).click()
 assert p.evaluate('document.documentElement.scrollWidth<=390')
 assert not errors,errors
 print('V4 guide OK')
