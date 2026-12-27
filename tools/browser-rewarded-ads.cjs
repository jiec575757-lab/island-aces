const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require(process.env.ISLAND_PLAYWRIGHT||require('node:os').homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const base=process.env.ISLAND_URL||'http://127.0.0.1:4293/',out=path.join(__dirname,'..','artifacts'),errors=[],results=[]
let browser
async function die(page){
  const status=await page.evaluate(()=>{
    const c=flightLab.combat,p=flightLab.scene.telemetry
    for(let i=0;i<110;i++){
      c.targets.forEach(a=>Object.assign(a,{takeoff:null,x:p.x+500,y:p.y+500,speed:0,shot:999,sam:999}))
      c.effects.length=0;c.step(.05)
    }
    const damaged=c.damage(99999)
    const {active,over,grace,invulnerable,selecting,hp}=c.state
    return {damaged,active,over,grace,invulnerable,selecting,hp}
  })
  assert.equal(status.over,true,JSON.stringify(status))
  assert.equal(await page.locator('#result-screen').isVisible(),true)
}
;(async()=>{
  fs.mkdirSync(out,{recursive:true})
  browser=await chromium.launch({headless:true,executablePath:process.env.ISLAND_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
  for(const size of [{width:1280,height:800,mobile:false},{width:844,height:390,mobile:true},{width:740,height:320,mobile:true},{width:667,height:375,mobile:true}]){
    const page=await browser.newPage({viewport:{width:size.width,height:size.height},isMobile:size.mobile,hasTouch:size.mobile})
    page.on('pageerror',e=>errors.push(e.message))
    // The mock is injected by this test only. Production never receives this ID or SDK.
    await page.route('**/src/taptap-ad-config.js*',route=>route.fulfill({contentType:'text/javascript',body:"export const TAPTAP_APP_ID=1077670; export const REWARDED_AD_UNIT_ID='test-only-browser';"}))
    await page.addInitScript(()=>{
      const hides=[],shows=[],ads=[]
      window.__adTest={ads,hide(){hides.forEach(fn=>fn())},show(){shows.forEach(fn=>fn())}}
      window.tap={onHide(fn){hides.push(fn)},onShow(fn){shows.push(fn)},createRewardedVideoAd({adUnitId}){
        if(adUnitId!=='test-only-browser')throw Error('Unexpected test ad unit')
        const ad={loads:0,shows:0,close:null,error:null,destroyed:false,
          onClose(fn){this.close=fn},onError(fn){this.error=fn},
          async load(){this.loads++},async show(){this.shows++},destroy(){this.destroyed=true}}
        ads.push(ad);return ad
      }}
    })
    await page.clock.install();await page.goto(base+'?inspect&flight',{waitUntil:'networkidle'});await page.clock.runFor(900)
    await page.locator('#combat-toggle').click()
    await page.evaluate(()=>flightLab.combat.awardXP(flightLab.combat.state.xpNext));await page.locator('.upgrade-card:not([data-upgrade=regen])').first().click()
    await die(page)
    assert.equal(await page.locator('#ad-revive').isVisible(),true)
    const layout=await page.locator('#result-screen .dialog').evaluate(el=>{
      const r=el.getBoundingClientRect(),controls=[...el.querySelectorAll('button')]
      return {font:getComputedStyle(el).fontFamily,inside:r.top>=0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,buttons:controls.every(b=>{const q=b.getBoundingClientRect();return q.top>=r.top&&q.bottom<=r.bottom&&q.right<=r.right&&q.left>=r.left}),scroll:el.scrollHeight<=el.clientHeight+1}
    })
    await page.screenshot({path:path.join(out,`rewarded-death-${size.width}x${size.height}.png`)})
    assert.match(layout.font,/Island Pixel/);assert.equal(layout.inside,true,JSON.stringify({size,layout}));assert.equal(layout.buttons,true,JSON.stringify({size,layout}));assert.equal(layout.scroll,true,JSON.stringify({size,layout}))
    const before=await page.evaluate(()=>({run:flightLab.combat.runId,...flightLab.combat.state}))
    await page.evaluate(()=>{document.querySelector('#ad-revive').click();document.querySelector('#ad-revive').click();document.querySelector('#restart').click()})
    assert.equal(await page.locator('#restart').isDisabled(),true)
    await page.waitForFunction(()=>__adTest.ads[0].shows===1)
    assert.equal(await page.evaluate(()=>flightLab.combat.runId),before.run)
    await page.evaluate(()=>__adTest.ads[0].close({isEnded:false}))
    await page.waitForFunction(()=>!document.querySelector('#ad-revive').disabled)
    assert.equal(await page.evaluate(()=>flightLab.combat.state.over),true)
    assert.match(await page.locator('#ad-revive-note').textContent(),/完整观看/)
    await page.locator('#ad-revive').click();await page.waitForFunction(()=>__adTest.ads[1].shows===1)
    await page.evaluate(()=>__adTest.ads[1].error({errCode:1001}))
    await page.waitForFunction(()=>!document.querySelector('#ad-revive').disabled)
    assert.equal(await page.evaluate(()=>flightLab.combat.state.over),true)
    assert.match(await page.locator('#ad-revive-note').textContent(),/暂不可用/)
    await page.locator('#ad-revive').click();await page.waitForFunction(()=>__adTest.ads[2].shows===1)
    await page.evaluate(()=>__adTest.hide());await page.clock.runFor(1000)
    assert.equal(await page.evaluate(()=>flightLab.combat.state.elapsed),before.elapsed)
    assert.equal(await page.evaluate(()=>flightLab.audio.state.running),false)
    await page.evaluate(()=>__adTest.ads[2].close({isEnded:true}))
    await page.waitForFunction(()=>!flightLab.combat.state.over)
    assert.equal(await page.evaluate(()=>flightLab.paused),true)
    const revived=await page.evaluate(()=>flightLab.combat.state)
    assert.equal(revived.hp,50);assert.equal(revived.revived,true);assert.ok(revived.grace>=3)
    for(const key of ['level','xp','kills','score','elapsed'])assert.equal(revived[key],before[key],key)
    assert.deepEqual(revived.ranks,before.ranks)
    assert.equal(await page.locator('#result-screen').isVisible(),false)
    await page.evaluate(()=>__adTest.show());assert.equal(await page.evaluate(()=>flightLab.paused),false)
    await page.waitForFunction(()=>flightLab.audio.state.context==='running')
    await page.clock.runFor(30);assert.equal(await page.evaluate(()=>flightLab.audio.state.running),true)
    await page.evaluate(()=>__adTest.ads[0].close({isEnded:true}));assert.equal(await page.evaluate(()=>flightLab.combat.state.hp),50)
    await die(page);assert.equal(await page.locator('#ad-revive').isVisible(),false)
    await page.locator('#restart').click();assert.equal(await page.evaluate(()=>flightLab.combat.state.revived),false)
    await die(page);assert.equal(await page.locator('#ad-revive').isVisible(),true)
    await page.locator('#ad-revive').click();await page.waitForFunction(()=>__adTest.ads.at(-1).shows===1)
    // Also exercise the host-show callback arriving before the ad-close callback.
    await page.evaluate(()=>{__adTest.hide();__adTest.show();__adTest.ads.at(-1).close({isEnded:true})})
    await page.waitForFunction(()=>!flightLab.combat.state.over&&!flightLab.paused)
    assert.equal(await page.evaluate(()=>flightLab.combat.state.hp),50)
    results.push({size:`${size.width}x${size.height}`,layout,passed:true});await page.close()
  }
  const plain=await browser.newPage()
  plain.on('pageerror',e=>errors.push(e.message));await plain.clock.install();await plain.goto(base+'?inspect&flight',{waitUntil:'networkidle'});await plain.clock.runFor(900)
  await plain.locator('#combat-toggle').click();await die(plain)
  assert.equal(await plain.locator('#ad-revive').isVisible(),false);assert.equal(await plain.locator('#restart').isEnabled(),true)
  await plain.locator('#restart').click();assert.equal(await plain.evaluate(()=>flightLab.combat.state.over),false)
  await plain.close();assert.deepEqual(errors,[])
  const report={version:'1.9.0',date:new Date().toISOString(),passed:true,method:'Browser integration with test-only injected TapTap mock; this does not prove real-device ad playback or inventory.',checks:['Four desktop and landscape phone layouts retain pixel fonts and all result controls fit','Voluntary viewing, single request on duplicate clicks, no restart while ad is pending','Cancelled and failed ads preserve death state and permit retry or free restart','Only completed playback revives once per run, restoring 50 HP, ammunition and protection while keeping progression','Host hide/show in either callback order pauses gameplay and audio and resumes in foreground','Stale callbacks ignored; next death has no ad option; new run resets allowance','Ordinary browser has no ad option and free restart remains available'],results,errors}
  fs.writeFileSync(path.join(out,'rewarded-browser-validation.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close()
})().catch(async e=>{console.error(e);await browser?.close();process.exitCode=1})
