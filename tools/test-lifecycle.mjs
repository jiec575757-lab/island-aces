import assert from 'node:assert/strict'
import {createFlightLifecycle} from '../src/flight-lifecycle.js'
class Surface extends EventTarget{hidden=false;fire(name){this.dispatchEvent(new Event(name))}}
const doc=new Surface(),win=new Surface();let suspends=0,returns=0,simulation=0
const life=createFlightLifecycle({doc,win,onSuspend(){suspends++},onReturn(){returns++}})
const frame=()=>{if(!life.blocked)simulation++}
frame();doc.hidden=true;doc.fire('visibilitychange');for(let n=0;n<300;n++)frame();assert.equal(simulation,1);assert.equal(suspends,1)
doc.hidden=false;doc.fire('visibilitychange');frame();assert.equal(simulation,2)
win.fire('blur');frame();assert.equal(simulation,2);win.fire('focus');frame();assert.equal(simulation,3)
let hide,show;const host={onHide(fn){hide=fn},onShow(fn){show=fn},offHide(fn){assert.equal(fn,hide)},offShow(fn){assert.equal(fn,show)}}
life.attachHost(host);hide();frame();assert.equal(simulation,3);show();frame();assert.equal(simulation,4)
win.fire('pagehide');frame();assert.equal(simulation,4);win.fire('pageshow');frame();assert.equal(simulation,5)
assert.ok(returns>=4);life.dispose();win.fire('blur');assert.equal(life.blocked,false)
console.log('PASS: DOM hidden/focus, page freeze/restore and TapTap host background all stop simulation; listeners dispose cleanly.')
