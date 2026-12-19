// TapTap H5 injects window.tap. Rewards come only from a completed SDK close event.
export function createRewardedAds({getHost=()=>globalThis.window?.tap,adUnitId,timeoutMs=180000,loadTimeoutMs=15000}={}){
  let slot=null,pending=null
  const supported=()=>!!adUnitId&&typeof getHost()?.createRewardedVideoAd==='function'
  function release(){
    const previous=slot;slot=null
    if(!previous)return
    try{previous.ad.offClose?.(previous.onClose);previous.ad.offError?.(previous.onError);previous.ad.destroy?.()}catch{}
  }
  function finish(status){
    if(!pending)return
    const request=pending;pending=null
    clearTimeout(request.timer);clearTimeout(request.loadingTimer)
    release();request.resolve(status)
  }
  function create(){
    if(slot)return slot
    const ad=getHost().createRewardedVideoAd({adUnitId})
    const entry={ad,onClose:null,onError:null,error:false}
    slot=entry
    entry.onClose=result=>{if(slot===entry&&pending)finish(result?.isEnded===true?'completed':'cancelled')}
    entry.onError=()=>{
      if(slot!==entry)return
      entry.error=true
      if(pending?.phase==='showing'||pending?.phase==='loading')finish('failed')
    }
    ad.onClose(entry.onClose);ad.onError(entry.onError)
    return entry
  }
  function prepare(){
    if(!supported()||pending)return false
    try{
      const entry=create()
      Promise.resolve(entry.ad.load()).catch(()=>{if(slot===entry)entry.error=true})
      return true
    }catch{release();return false}
  }
  function show(){
    if(pending)return Promise.resolve('busy')
    if(!supported())return Promise.resolve('unavailable')
    return new Promise(resolve=>{
      pending={resolve,phase:'starting',timer:setTimeout(()=>finish('timeout'),timeoutMs),loadingTimer:setTimeout(()=>finish('failed'),loadTimeoutMs)}
      const request=pending
      const live=()=>pending===request
      const showOnce=async entry=>{
        request.phase='starting'
        await entry.ad.show()
        if(live()){request.phase='showing';clearTimeout(request.loadingTimer)}
      }
      ;(async()=>{
        try{
          if(slot?.error)release()
          const entry=create()
          try{await showOnce(entry)}catch{
            if(!live())return
            request.phase='loading';entry.error=false
            await entry.ad.load()
            if(live())await showOnce(entry)
          }
        }catch{if(live())finish('failed')}
      })()
    })
  }
  return {prepare,show,cancel(){finish('cancelled')},get available(){return supported()},get busy(){return !!pending}}
}
