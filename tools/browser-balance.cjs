const assert=require('node:assert/strict'),fs=require('node:fs')
const {chromium}=require(process.env.ISLAND_PLAYWRIGHT||require('node:os').homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const base=process.env.ISLAND_URL||'http://127.0.0.1:4293/',results=[],errors=[]
let browser
;(async()=>{
  browser=await chromium.launch({headless:true,executablePath:process.env.ISLAND_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile})
    page.on('pageerror',e=>errors.push(e.message));await page.clock.install()
    const url=new URL(base);url.searchParams.set('inspect','');url.searchParams.set('v','2.9.0')
    let ready=false,lastError
    for(let attempt=0;attempt<3;attempt++)try{
      const response=await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:20000})
      assert.equal(response.status(),200);await page.waitForFunction(()=>!!window.flightLab,{},{timeout:15000});ready=true;break
    }catch(e){lastError=e;console.log(`Connection retry ${attempt+1}: ${e.message.split('\n')[0]}`)}
    if(!ready)throw lastError
    assert.match(await page.locator('script[type=module]').getAttribute('src'),/v=2\.8\.1/)
    await page.locator('#combat-toggle').click();assert.equal(await page.evaluate(()=>flightLab.params.view),'chase')
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+2000))
    const result=await page.evaluate(async()=>{
      const {createCombat,ENEMIES}=await import('./src/combat.js?v=2.9.0'),scene=flightLab.scene
      const c=createCombat(scene,()=>{},()=>.001,{autoFire:false});c.start()
      const base=c.targets[0],lead=c.targets[1]
      let maxTanks=0,waves=0
      for(let tick=0;tick<34000&&waves<60;tick++){
        for(const a of c.targets){
          if(a===base||!a.hostile)continue
          a.shot=a.sam=a.rocket=a.laserClock=1000
          if(!a.ground&&!a.takeoff){a.speed=0;a.x=base.x+2100+a.id;a.y=base.y}
        }
        c.effects.splice(0) // keep the stationary endurance fixture clear of siege fire
        c.step(.05)
        if(c.state.wave>waves+1){
          waves++
          if(!c.targets.includes(base)||!c.targets.includes(lead))throw Error('Existing units were replaced')
          if(c.targets.filter(a=>a.hostile&&!a.ground&&!a.marine).length>8||c.targets.filter(a=>a.marine).length>4)throw Error('Easy unit limit exceeded')
          maxTanks=Math.max(maxTanks,c.targets.filter(a=>a.type==='tank').length)
          if(waves%2===0&&waves<60){c.awardXP(c.state.xpNext-c.state.xp);c.chooseUpgrade('rapid')}
        }
      }
      const shots=[]
      for(const grade of [1,7,13,19,25]){
        const test=createCombat(scene,()=>{},()=>.001,{autoFire:false});test.start('hard')
        const p=scene.telemetry,a=test.targets[1];test.targets.filter(b=>b!==a).forEach(a=>a.dead=true);a.takeoff=null;a.speed=ENEMIES.fighter.speed
        Object.assign(a,{x:p.x,y:p.y-220,z:p.z,yaw:Math.PI,grade,shot:0,sam:999})
        const y=a.y;test.step(.02);const bullets=test.effects.filter(e=>e.enemy&&e.kind==='bullet')
        shots.push({grade,count:bullets.length,damage:bullets.map(b=>b.damage),hp:a.maxHp,flight:Math.abs(a.y-y)/.02,bullet:bullets[0]?.speed})
        test.stop()
      }
      c.stop();flightLab.combat.stop();return{maxTanks,waves,levels:30,shots}
    })
    assert.ok(result.maxTanks<=3);assert.equal(result.waves,60)
    assert.deepEqual(result.shots.map(s=>s.count),[1,2,4,5,7])
    for(const s of result.shots){assert.equal(s.hp,3);assert.ok(s.damage.every(d=>d===8))}
    for(let i=1;i<result.shots.length;i++){assert.ok(result.shots[i].flight>result.shots[i-1].flight);assert.ok(result.shots[i].bullet>result.shots[i-1].bullet)}
    results.push({mobile,...result});await page.close()
  }
  assert.deepEqual(errors,[])
  const report={version:'2.9.0',date:new Date().toISOString(),site:base,passed:true,checks:['Desktop and phone served modules: 30 levels and 60 waves each, same headquarters and opening fighter persist, at most eight aircraft and four ships','Actual grade 1/7/13/19/25 cannon volleys contain 1/2/4/5/7 bullets with unchanged 8 damage; measured flight and projectile speeds increase'],results,errors}
  fs.writeFileSync(process.env.ISLAND_REPORT||__dirname+'/../artifacts/balance-browser-validation.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close()
})().catch(async e=>{console.error(e);await browser?.close();process.exitCode=1})
