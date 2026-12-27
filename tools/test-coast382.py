from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
import json
release=json.loads((root/"package.json").read_text(encoding="utf8"))["version"].removesuffix(".0")
url=(root/('海岛飞行队-原版模型优化'+release+'.html')).as_uri()+'?inspect'
import sys,threading,http.server
if '--source' in sys.argv:
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args): pass
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:'+str(server.server_port)+'/?inspect'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for w,h,mobile in [(1180,730,False),(740,340,True)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(18000);p.clock.install();p.goto(url)
  p.wait_for_function('!!window.flightLab')
  p.clock.pause_at(p.evaluate('Date.now()+2000'))
  def tap(sel):
   if mobile:p.locator(sel).tap()
   else:p.locator(sel).click()
  def shot(name):p.screenshot(path=str(root/f'artifacts/{name}382-{w}.png'))
  def check(expr):assert p.evaluate(expr),(expr,errors)
  tap('#home-launch')
  run=p.clock.run_for;run(600)
  shot('hud')
  check("[...document.querySelectorAll('#post-hud > *')].every(el=>el.scrollWidth<=el.clientWidth+2)")
  check('document.getElementById("post-hud").getBoundingClientRect().right < document.getElementById("hangar-toggle").getBoundingClientRect().left || document.getElementById("post-hud").getBoundingClientRect().top >= document.getElementById("hangar-toggle").getBoundingClientRect().bottom')
  tap('#open-map');tap('#order-follow')
  check("flightLab.combat.state.orders.air.id==='follow'")
  tap('#chart');tap('#order-zone')
  check("flightLab.combat.state.orders.air.id==='zone'")
  shot('map');tap('#nav-store')
  count=0
  for key in ('unit','tech','navy','air'):
   tap('#tab-'+key)
   for i in range(p.locator('#build-list button').count()):
    tap('[data-page="'+str(i*3)+'"]')
    count+=p.locator('#shelves canvas').count()
    check('Array.from(document.querySelectorAll("#shelves canvas")).every(x=>x.dataset.faces>0)')
    check('document.querySelector(".post-sheet").scrollWidth<=document.querySelector(".post-sheet").clientWidth+1')
    if i==1:shot(key)
  assert count==25,count
  tap('#tab-aid');shot('aid');check('document.querySelector("#buy-barrage").disabled')
  tap('#tab-unit');tap('#buy-depot');tap('#post-close');run(140)
  check('flightLab.combat.state.repairSite.type==="depot"')
  tap('#land');run(200);check('flightLab.combat.state.docked && flightLab.scene.telemetry.speed===0')
  tap('#land');run(200);check('!flightLab.combat.state.docked')
  p.evaluate('flightLab.combat.awardXP(40)')
  shot('perk');tap('#upgrade-skip');check('flightLab.combat.state.coins===65')
  tap('#open-store');tap('#retire-depot');tap('#retire-depot')
  check('flightLab.combat.state.powerUsed===0')
  tap('#post-close')
  p.evaluate('''()=>{const c=flightLab.combat; c.awardXP(c.state.xpNext)}''')
  tap('.upgrade-card:enabled >> nth=0')
  check('flightLab.combat.state.report.perks>0')
  p.evaluate('''()=>{const c=flightLab.combat
    c.targets.splice(1);for(let i=0;i<110;i++)c.step(.05)
    c.damage(999)
  }''')
  run(160);check('!document.getElementById("result-screen").hidden')
  tap('#breakdown summary');shot('results')
  tap('#restart');run(160)
  check('flightLab.combat.state.coins===150 && flightLab.combat.state.report.perks===0')
  p.evaluate('''()=>{const {combat:c,scene}=flightLab,q=c.state.posts.find(a=>a.type==='port')
    window.foe=c.targets.find(a=>a.type==='fighter');c.targets.splice(1);scene.restart({x:q.x,y:q.y+42,yaw:0})
    for(let j=0;j<26;j++)c.step(.05)
  }''')
  run(120)
  print(p.locator('#capture-status').inner_text(),p.locator('#unit-labels').inner_text(),errors,flush=True)
  shot('capture')
  check("flightLab.combat.state.capturing?.type==='port' && !document.getElementById('capture-status').hidden")
  check("document.getElementById('unit-labels').innerText.includes(flightLab.combat.state.capturing.name)")
  p.evaluate('''()=>{const c=flightLab.combat,q=c.state.capturing
    Object.assign(foe,{x:q.x+85,y:q.y-40,z:105,yaw:0,shot:9,raid:false,takeoff:0,masked:false,regional:true})
    c.targets.push(foe);window.before=q.control
  }''')
  run(140)
  shot('contest')
  print(p.locator('#capture-status').inner_text(),p.locator('#unit-labels').inner_text(),errors,flush=True)
  check("flightLab.combat.state.capturing.contested && flightLab.combat.state.capturing.control===before && document.getElementById('capture-status').innerText.includes('争夺中')")
  check("document.getElementById('unit-labels').innerText.includes(foe.name)")
  p.evaluate('''()=>{const c=flightLab.combat;c.targets.splice(1);for(let i=0;i<44;i++)c.step(.05)}''')
  run(240);shot('port')
  check("!!flightLab.combat.state.held.port && flightLab.combat.defenders.some(a=>a.factory==='port')")
  tap('#open-map');shot('territory');tap('#post-close')
  print(w,count,errors,flush=True)
  assert not errors,errors
  p.close()
 b.close()
