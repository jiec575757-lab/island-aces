import assert from 'node:assert/strict'
import {createRewardedAds} from '../src/rewarded-ads.js'
import {createCombat} from '../src/combat.js'

function fixture(options={}){
  const instances=[]
  const host={createRewardedVideoAd(){
    const ad={close:null,error:null,destroyed:false,loads:0,shows:0,
      onClose(fn){this.close=fn},onError(fn){this.error=fn},
      async load(){this.loads++;if(options.loadFails)throw Error('load failed')},
      async show(){this.shows++;if(options.showFails||options.retry&&this.shows===1)throw Error('not ready')},
      destroy(){this.destroyed=true}}
    instances.push(ad);return ad
  }}
  const ads=createRewardedAds({getHost:()=>host,adUnitId:'test-only',timeoutMs:70,loadTimeoutMs:40})
  return {ads,instances}
}
const flush=()=>new Promise(resolve=>setTimeout(resolve,0))
{
  const ads=createRewardedAds({getHost:()=>undefined,adUnitId:'test-only'})
  assert.equal(ads.available,false);assert.equal(await ads.show(),'unavailable')
}
{
  const f=fixture();assert.ok(f.ads.prepare());await flush()
  const watching=f.ads.show(),ad=f.instances[0];await flush()
  assert.equal(await f.ads.show(),'busy');assert.equal(f.instances.length,1)
  ad.close({isEnded:true});ad.close({isEnded:true})
  assert.equal(await watching,'completed');assert.ok(ad.destroyed)
  const next=f.ads.show();await flush();ad.close({isEnded:true})
  assert.equal(f.ads.busy,true,'Old SDK callbacks cannot settle a later view')
  f.instances[1].close({isEnded:false});assert.equal(await next,'cancelled')
}
for(const payload of [undefined,{},null,{isEnded:1},{isEnded:false}]){
  const f=fixture(),watching=f.ads.show();await flush();f.instances[0].close(payload)
  assert.equal(await watching,'cancelled','Only explicit completed playback earns a reward')
}
{
  const f=fixture({retry:true}),watching=f.ads.show();await flush()
  assert.equal(f.instances[0].shows,2);assert.equal(f.instances[0].loads,1)
  f.instances[0].close({isEnded:true});assert.equal(await watching,'completed')
}
for(const options of [{showFails:true},{showFails:true,loadFails:true}]){
  const f=fixture(options);assert.equal(await f.ads.show(),'failed');assert.ok(f.instances[0].destroyed)
}
{
  const f=fixture(),watching=f.ads.show();await flush();f.instances[0].error({errCode:1001})
  assert.equal(await watching,'failed')
}
{
  const f=fixture(),watching=f.ads.show();await flush();f.ads.cancel();assert.equal(await watching,'cancelled')
  const again=f.ads.show();await flush();assert.equal(await again,'timeout')
}
{
  const p={x:0,y:0,z:110,yaw:0,pitch:0,roll:0,speed:0}
  const combat=createCombat({get telemetry(){return {...p}},groundAt(){return 0},restart(){},setCombat(){},release(){}},()=>{},()=>0,{autoFire:false})
  combat.start();const run=combat.runId
  for(const a of combat.targets)Object.assign(a,{speed:0,shot:999,sam:999})
  for(let i=0;i<100;i++)combat.step(.02)
  combat.awardXP(combat.state.xpNext);combat.chooseUpgrade(combat.state.choices[0].id)
  const before=combat.state
  combat.damage(9999);assert.equal(combat.state.over,true)
  combat.effects.push({enemy:true,kind:'bullet',life:1})
  assert.equal(combat.revive(run+1),false);assert.equal(combat.revive(run),true)
  const after=combat.state
  assert.equal(after.hp,50);assert.equal(after.ammo,60);assert.equal(after.over,false);assert.equal(after.revived,true)
  for(const key of ['level','xp','score','elapsed','kills'])assert.equal(after[key],before[key])
  assert.deepEqual(after.ranks,before.ranks);assert.ok(after.grace>=3);assert.equal(combat.effects.some(e=>e.enemy),false)
  assert.equal(combat.damage(9999),false)
  for(let i=0;i<155;i++)combat.step(.02)
  combat.damage(9999);assert.equal(combat.revive(run),false)
  combat.start();assert.equal(combat.revive(run),false);assert.equal(combat.state.revived,false)
}
console.log('PASS rewarded completion, cancellation, SDK errors, one retry, timeouts, stale callbacks, one revival per run and preserved progress')
