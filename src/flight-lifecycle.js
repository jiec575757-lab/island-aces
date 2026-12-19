// The host and DOM can report background transitions independently.
export function createFlightLifecycle({doc=globalThis.document,win=globalThis.window,onSuspend=()=>{},onReturn=()=>{}}={}){
 let away=!!doc.hidden,blurred=false
 const hide=()=>{away=true;onSuspend()}
 const show=()=>{away=!!doc.hidden;blurred=false;onReturn()}
 const blur=()=>{blurred=true;onSuspend()}
 const focus=()=>{blurred=false;onReturn()}
 const visibility=()=>doc.hidden?hide():show()
 doc.addEventListener('visibilitychange',visibility)
 win.addEventListener('pagehide',hide);win.addEventListener('pageshow',show)
 win.addEventListener('blur',blur);win.addEventListener('focus',focus)
 let host
 return{
  get blocked(){return away||blurred||!!doc.hidden},
  attachHost(tap){
   if(!tap||host===tap)return
   host=tap;tap.onHide?.(hide);tap.onShow?.(show)
  },
  dispose(){doc.removeEventListener('visibilitychange',visibility);win.removeEventListener('pagehide',hide);win.removeEventListener('pageshow',show);win.removeEventListener('blur',blur);win.removeEventListener('focus',focus);host?.offHide?.(hide);host?.offShow?.(show)}
 }
}
