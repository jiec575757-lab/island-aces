"""Extract current art from Island Aces' own renderer (Python + Playwright)."""
from pathlib import Path
import base64, json, threading, functools, http.server
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent
ROOT=D.parents[1]
P=ROOT
OUT=ROOT/'artifacts/guide/samples'
OUT.mkdir(exist_ok=True,parents=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
http.server.ThreadingHTTPServer.request_queue_size=128
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
def put(key,uri):
    (OUT/(key+'.png')).write_bytes(base64.b64decode(uri.split(',')[1]))
def check(result):
    if not result: raise RuntimeError('Empty render')
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(viewport={'width':1100,'height':680})
    errors=[]
    p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
    p.on('requestfailed',lambda r:print(r.url[:120],r.failure,flush=True))
    p.set_default_timeout(42000)
    p.goto(url+'models.html',wait_until='networkidle')
    for view in ('iso','top','side'):
        p.locator('[data-unit-view='+view+']').click()
        pics=p.evaluate("Object.fromEntries([...document.querySelectorAll('[data-unit]')].map(c=>[c.dataset.unit,c.toDataURL()]))")
        gear=p.evaluate("Object.fromEntries([...document.querySelectorAll('[data-gear]')].map(c=>[c.dataset.gear,c.toDataURL()]))")
        assert pics and gear
        for id_,uri in gear.items():put('gear-'+id_+'-'+view,uri)
        for id_,uri in pics.items():put(id_+'-'+view,uri)
    put('player',p.locator('#model').evaluate("c=>c.toDataURL()"))
    # Bind existing game objects only within the test page.
    js=(P/'src/app.js').read_text(encoding='utf8')
    p.route('**/src/app.js*',lambda r:r.fulfill(content_type='text/javascript',body=js+'\nwindow.gallery={scene,params,combat,weather,setCombat,drawRadar,updateCombatHud,setPaused,renderUpgrade,setViewLabel};'))
    p.goto(url+'index.html?flight',wait_until='networkidle')
    p.evaluate('document.fonts.ready')
    p.wait_for_function("window.gallery && document.getElementById('world').width>0")
    meta=p.evaluate("""async()=>{const {headquarters,difficulties,fleet,offensive,mobilization}=await import("./src/siege.js"); const {ENEMIES,ENEMY_LIMITS,SPAWN_UNLOCKS}=await import('./src/combat.js')
      const {UPGRADES,deriveStats,PLAYER_MAX_HP}=await import('./src/upgrades.js')
      const {UNIT_MODELS}=await import('./src/unit-models.js')
      const {UPGRADE_PARTS,upgradeVoxels}=await import('./src/upgrade-models.js')
      const gearInfo=Object.fromEntries(UPGRADES.map(({id})=>[id,{name:UPGRADE_PARTS[id],count:upgradeVoxels(id).length}]))
      const modelCounts=Object.fromEntries(Object.entries(UNIT_MODELS).map(([k,v])=>[k,v.length]))
      const ranks=Object.fromEntries(UPGRADES.map(({id})=>[id,[0,1,2,5].map(n=>deriveStats({[id]:n}))]))
      return {difficulties:Object.fromEntries(Object.entries(difficulties).map(([k,v])=>[k,{...v,...mobilization[k]}])),fleet,offensive,ENEMIES:{...ENEMIES,hq:{...headquarters,hp:difficulties.easy.hp}},ENEMY_LIMITS,SPAWN_UNLOCKS,UPGRADES,modelCounts,ranks,PLAYER_MAX_HP,gearInfo}}""")
    assert set(gear)==set(meta['gearInfo'])

    def shot(key): p.screenshot(path=str(OUT/(key+'.png')),animations='disabled')
    p.evaluate("document.querySelector('#boot')?.remove()")
    shot('free')
    p.evaluate("gallery.setCombat(true)")
    p.wait_for_function("gallery.scene.telemetry.time>2.1")
    shot('battle')
    p.locator('#open-map').click()
    shot('map30')
    p.locator('#nav-store').click()
    shot('shop30')
    p.locator('#layout-open').click()
    p.locator('[data-buy=flak]').click()
    p.locator('#grid40').evaluate('el=>{const r=el.getBoundingClientRect();el.dispatchEvent(new PointerEvent("pointermove",{clientX:r.left+r.width*.2,clientY:r.top+r.height*.5}))}')
    shot('plan40')
    p.locator('#close40').click()
    p.locator('#tab-aid').click()
    shot('aid36')
    p.locator('#post-close').click()
    p.evaluate("gallery.setPaused(true)")
    shot('pause')
    p.evaluate("gallery.setPaused(false);document.getElementById('settings-toggle').click()")
    shot('settings')
    p.evaluate("document.getElementById('settings-close').click();gallery.combat.awardXP(40)")
    shot('choice')
    for i in range(0,len(meta['UPGRADES']),3):
        p.evaluate("""us=>{const c=gallery.combat, old=Object.getOwnPropertyDescriptor(c,'state'),s=c.state
         Object.defineProperty(c,'state',{configurable:true,get:()=>({...s,choices:us.map(u=>({...u,rank:1}))})})
         gallery.renderUpgrade();Object.defineProperty(c,'state',old);document.activeElement.blur()}""",meta['UPGRADES'][i:i+3])
        for idx,u in enumerate(meta['UPGRADES'][i:i+3]):
            model=p.locator('.upgrade-card').nth(idx).locator('canvas')
            assert model.get_attribute('data-part')==u['id'] and int(model.get_attribute('data-faces'))>0
            p.locator('.upgrade-card').nth(idx).screenshot(path=str(OUT/('card-'+u['id']+'.png')),animations='disabled')
    p.evaluate("""()=>{gallery.renderUpgrade();document.querySelector('.upgrade-card:enabled,#upgrade-skip').click()
       for(let i=0;i<48;i++)gallery.combat.step(.05)
       gallery.updateCombatHud();document.querySelector('#passive-panel').open=true}""")
    shot('passives')
    p.evaluate("""()=>{const {combat:c}=gallery; c.stop();c.start(); c.targets.splice(0);for(let i=0;i<110;i++)c.step(.05);c.damage(999)}""")
    p.wait_for_selector('#result-screen:not([hidden])')
    shot('result')
    # Preview the existing platform-only controls without contacting the ad service.
    p.evaluate("document.querySelector('#ad-revive').hidden=false;document.querySelector('#ad-revive-note').hidden=false")
    shot('revival')
    p.evaluate("document.querySelector('#result-screen').hidden=true")
    p.evaluate("""()=>{document.querySelector('#privacy-screen').hidden=false}""")
    shot('privacy')
    p.evaluate("document.querySelector('#privacy-screen').hidden=true;document.querySelector('#passive-panel').open=false;gallery.setCombat(false);gallery.setCombat(true);gallery.setPaused(false)")
    p.wait_for_function('gallery.combat.state.elapsed>1.15')
    p.evaluate("gallery.setPaused(true);document.querySelector('#pause-screen').hidden=true;gallery.updateCombatHud();gallery.drawRadar()")
    shot('baseHUD')
    p.evaluate("""()=>{const {combat:c,scene:s}=gallery,p=s.telemetry,angle=p.yaw-1.3
        c.effects.push({kind:'missile',homing:true,playerTarget:true,enemy:true,x:p.x+Math.sin(angle)*125,y:p.y-Math.cos(angle)*125,z:p.z,speed:160,vx:-160*Math.sin(angle),vy:160*Math.cos(angle),vz:0,life:4,maxLife:4})
        c.step(.02);gallery.updateCombatHud();gallery.drawRadar()}""")
    shot('warningHUD')
    p.evaluate('gallery.combat.stop()')
    p.evaluate((D/'scenes.js').read_text(encoding='utf8'))
    for key in 'chase top cockpit sunset night wingmen cloudy rain storm fog bullet missile laser enemyLaser warning flare blast shield armor cloaked repair jam markers damageJet equipped water soil wake deflect smokeTrail bombMark runwayLights turbines caldera arcRing'.split():
        put(key,p.evaluate('key=>window.sampleScene(key)',key))
    for key in ['stockJet']+['mounted-'+k for k in gear]:
        put(key,p.evaluate('key=>window.sampleScene(key)',key))
    meta['campaign']=p.evaluate((D/'campaign.js').read_text(encoding='utf8'))
    for card in meta['campaign']:
        if 'views' in card:
            for view,png in card.pop('views').items():put(card['pic']+'-'+view,png)
            card['pic']+='-iso'
        if 'png' in card:put(card['pic'],card.pop('png'))
    (OUT.parent/'stats.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf8')
    p.goto(url+'index.html',wait_until='networkidle')
    p.evaluate("document.querySelector('#boot')?.remove()")
    shot('home29')
    p.locator('#career-open').click()
    shot('campaign40')
    p.locator('#back40').click()
    p.locator('#home-research').click()
    shot('lab29')
    p.close()
    p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    p.goto(url+'index.html?flight',wait_until='networkidle')
    p.evaluate("document.querySelector('#boot')?.remove();document.querySelector('#combat-toggle').click()")
    p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
    p.on('requestfailed',lambda r:print(r.url[:120],r.failure,flush=True))
    p.wait_for_timeout(1900)
    shot('phone')
    print('Captured',len(list(OUT.glob('*.png'))),'images',errors)
    assert not errors
    b.close()
server.shutdown()

