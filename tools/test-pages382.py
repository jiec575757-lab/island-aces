from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,threading,http.server,functools
root=Path(__file__).resolve().parents[1]
if len(sys.argv)>1:
 url=sys.argv[1]
else:
 site=root/'dist/github-pages'
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args): pass
 http.server.ThreadingHTTPServer.request_queue_size=128
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(site)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 p=b.new_page(viewport={'width':1180,'height':730})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('requestfailed',lambda r:errors.append(r.url[:120]))
 p.set_default_timeout(60000)
 p.clock.install()
 p.goto(url+'?inspect&v=3.8.2',wait_until='domcontentloaded')
 print('Title',p.title(),flush=True)
 assert '3.8.2' in p.title()
 p.wait_for_function('!!window.flightLab')
 p.clock.pause_at(p.evaluate('Date.now()+2000'))
 p.locator('#home-launch').click()
 run=p.clock.run_for
 labels=lambda: p.locator('#unit-labels').inner_text()
 run(200)
 def fly(where):
  p.evaluate("""where=>{
    const {combat:c,scene}=flightLab,s=c.state,q=where==='port'?s.posts.find(a=>a.type==='port'):s.home
    const remote=where==='off'
    scene.restart({x:remote?4096:q.x+55,y:remote?4096:q.y+102,yaw:0})
   }""",where)
  run(96)
 fly('home')
 print('Base',labels(),flush=True)
 assert '我方前线基地' in labels()
 p.screenshot(path=str(root/'artifacts/pages382.png'))
 # Advance real render frames while keeping the base inside the camera.
 for _ in range(7):
  run(360)
  fly('home')
 assert '我方前线基地' not in labels()
 fly('off')
 run(1140)
 fly('home')
 assert '我方前线基地' in labels()
 fly('port')
 assert '海军港口' in labels()
 assert '海军港口' in p.locator('#capture-status').inner_text()
 print('Reentry & neutral',labels(),'errors',errors,flush=True)
 assert not errors
 b.close()
