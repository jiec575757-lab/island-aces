from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
import json
release=json.loads((root/"package.json").read_text(encoding="utf8"))["version"].removesuffix(".0")
url=(root/('海岛飞行队-原版模型优化'+release+'.html')).as_uri()+'?inspect'
import sys,threading,http.server
http.server.ThreadingHTTPServer.request_queue_size=128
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
  p.on('pageerror',lambda e:(print('ERROR',e,flush=True),errors.append(str(e))))
  p.set_default_timeout(9000);p.clock.install();p.goto(url)
  p.wait_for_function('!!window.flightLab')
  p.clock.pause_at(p.evaluate('Date.now()+2000'))
  def tap(sel):
   if mobile:p.locator(sel).tap()
   else:p.locator(sel).click()
  def shot(name):p.screenshot(path=str(root/f'artifacts/{name}40-{w}.png'))
  def check(expr):assert p.evaluate(expr),(expr,errors)
  shot('home')
  tap('#career-open');shot('career');tap('#back40')
  tap('#home-launch');shot('lesson')
  for i in range(6):tap('#next40')
  run=p.clock.run_for;run(650)
  shot('air')
  tap('#open-map');shot('map');tap('#nav-store');tap('#layout-open')
  tap('[data-buy=flak]')
  p.locator('#grid40').click(position={'x':p.locator('#grid40').bounding_box()['width']*.2,'y':p.locator('#grid40').bounding_box()['height']*.5})
  shot('layout')
  check('flightLab.combat.state.coins===70')
  tap('#info40 button:nth-last-child(3)');check('flightLab.combat.state.coins===14')
  tap('#save40');tap('#preset40');tap('#load40')
  tap('#close40');tap('#post-close');run(500)
  tap('#pause-toggle');tap('#pause-home')
  shot('continue')
  p.reload();p.wait_for_function('!!window.flightLab')
  p.evaluate("document.getElementById('boot')?.remove()")
  tap('#continue-run');run(450)
  check('flightLab.combat.state.coins===14&&flightLab.combat.defenders.some(v=>v.tier===2)')
  tap('#pause-toggle');tap('#pause-settings');tap('#key-open')
  tap('[data-remap=KeyE]');p.keyboard.press('x');tap('[data-perf="1"]');tap('#back40');tap('#settings-close');tap('#resume')
  p.keyboard.press('x');run(90);check('flightLab.scene.telemetry.dashCD>0')
  p.evaluate('''()=>{const c=flightLab.combat;c.checkpoint().S.grace=0;c.damage(500,{name:"试射",x:1,y:2})}''')
  shot('end');tap('#watch');run(200);shot('replay');tap('#back40')
  check('flightLab.bay.officer.sorties===1')
  check('JSON.parse(localStorage.getItem("island-aces-28")).badges.length===2')
  check('flightLab.bay.officer.zones.length===1')
  if not mobile:
   p.evaluate('''()=>{const {bay}=flightLab;for(let i=0;i<7;i++){
    const data={token:'demo'+i,kills:40,won:true,region:i,plane:0};bay.record(data);bay.record(data)
   }}''')
   check('flightLab.bay.officer.zones.length===8&&flightLab.bay.officer.sorties===8&&flightLab.bay.skill(0)>=15')
   tap('#result-home')
   tap('#lab-back');tap('#career-open');tap('#alt40');shot('pilot')
   check('flightLab.bay.pilot().alt')
  print(w,'ok',flush=True)
  assert not errors,errors
  p.close()
