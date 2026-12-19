// The score, engine and effects are synthesized locally with Web Audio.
export function createFlightAudio(){
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
  let enabled=read('island-aces-sfx',true),music=read('island-aces-music',true),volume=read('island-aces-volume',.35)
  let ctx,master,musicBus,sfxBus,engine,noiseBuffer,unlocked=false,running=true,nextNote=0,beat=0,notes=0,effects=0,engineRpm=0
  const lastEffect=new Map()
  const effectIntervals={shot:.069,'wing-shot':.13,'enemy-shot':.12,impact:.12,explosion:.18,kill:.13,'missile-launch':.18,'laser-warning':.18,shield:.1}
  const save=()=>{try{localStorage.setItem('island-aces-sfx',JSON.stringify(enabled));localStorage.setItem('island-aces-music',JSON.stringify(music));localStorage.setItem('island-aces-volume',JSON.stringify(volume))}catch{}}
  const mix=()=>{if(!ctx)return;master.gain.setTargetAtTime(volume,ctx.currentTime,.06);musicBus.gain.setTargetAtTime(music&&running?.2:0,ctx.currentTime,.08);sfxBus.gain.setTargetAtTime(enabled&&running?.55:0,ctx.currentTime,.06)}
  function tone(freq,time,duration,gain,type='triangle',bus=musicBus,end=freq){
    const oscillator=ctx.createOscillator(),envelope=ctx.createGain()
    oscillator.type=type;oscillator.frequency.setValueAtTime(Math.max(10,freq),time);oscillator.frequency.exponentialRampToValueAtTime(Math.max(10,end),time+duration)
    envelope.gain.setValueAtTime(.0001,time);envelope.gain.exponentialRampToValueAtTime(gain,time+(bus===musicBus?.012:.004))
    if(bus===sfxBus)envelope.gain.exponentialRampToValueAtTime(gain*.22,time+duration*.35)
    envelope.gain.exponentialRampToValueAtTime(.0001,time+duration)
    oscillator.connect(envelope).connect(bus);oscillator.start(time);oscillator.stop(time+duration+.025)
    oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect()}
  }
  function noise(time,duration,gain,cutoff,highpass=45){
    const source=ctx.createBufferSource(),envelope=ctx.createGain()
    source.buffer=noiseBuffer
    const low=filter(source,'lowpass',cutoff,.6),high=filter(low,'highpass',highpass,.7)
    low.frequency.exponentialRampToValueAtTime(Math.max(highpass,cutoff*.52),time+duration)
    envelope.gain.setValueAtTime(.0001,time);envelope.gain.exponentialRampToValueAtTime(gain,time+.009)
    envelope.gain.exponentialRampToValueAtTime(gain*.28,time+duration*.35);envelope.gain.exponentialRampToValueAtTime(.0001,time+duration)
    high.connect(envelope).connect(sfxBus)
    source.start(time,Math.random()*Math.max(0,noiseBuffer.duration-duration-.03));source.stop(time+duration+.025)
    source.onended=()=>{source.disconnect();low.disconnect();high.disconnect();envelope.disconnect()}
  }
  function filter(input,type,frequency,q){
    const node=ctx.createBiquadFilter();node.type=type;node.frequency.value=frequency;node.Q.value=q;input.connect(node);return node
  }
  function makeNoiseBuffer(){
    const length=ctx.sampleRate*2;noiseBuffer=ctx.createBuffer(1,length,ctx.sampleRate)
    const data=noiseBuffer.getChannelData(0);let last=0
    for(let i=0;i<length;i++){const white=Math.random()*2-1;last=last*.72+white*.28;data[i]=last}
  }
  function createEngine(){
    const blend=ctx.createGain(),output=ctx.createGain()
    const body=filter(blend,'lowpass',400,.7)
    body.connect(output).connect(sfxBus);output.gain.value=0
    const voices=[['sine',.1,1],['triangle',.048,2.02],['triangle',.021,3.04]].map(([type,level,multiple])=>{
      const oscillator=ctx.createOscillator(),gain=ctx.createGain()
      oscillator.type=type;oscillator.frequency.value=52*multiple;gain.gain.value=level
      oscillator.connect(gain).connect(blend);oscillator.start();return {oscillator,multiple}
    })
    const rumble=ctx.createBufferSource();rumble.buffer=noiseBuffer;rumble.loop=true
    const intake=filter(rumble,'bandpass',190,.7),intakeLevel=ctx.createGain(),pulse=ctx.createGain()
    intakeLevel.gain.value=.16;pulse.gain.value=.85
    intake.connect(intakeLevel).connect(pulse).connect(blend);rumble.start()
    const lfo=ctx.createOscillator(),depth=ctx.createGain()
    lfo.frequency.value=12;depth.gain.value=.22;lfo.connect(depth).connect(pulse.gain);lfo.start()
    return {voices,body,output,intake,intakeLevel,lfo}
  }
  async function unlock(){
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false
        ctx=new Audio();master=ctx.createGain();musicBus=ctx.createGain();sfxBus=ctx.createGain()
        const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-12;compressor.ratio.value=4;compressor.release.value=.18
        musicBus.connect(compressor);sfxBus.connect(compressor);compressor.connect(master).connect(ctx.destination)
        master.gain.value=volume;musicBus.gain.value=music&&running?.2:0;sfxBus.gain.value=enabled&&running?.55:0
        makeNoiseBuffer();engine=createEngine()
      }
      if(ctx.state!=='running')await ctx.resume()
      if(!unlocked){unlocked=true;nextNote=ctx.currentTime+.05}
      mix();return true
    }catch{return false}
  }
  function step({boost=0,speed=92,combat=false,paused=false}={}){
    running=!paused;mix();if(!ctx||!unlocked)return
    const now=ctx.currentTime,load=Math.max(0,Math.min(1,(speed-50)/180)),rpm=43+load*14+boost*9
    engineRpm=rpm
    for(const voice of engine.voices)voice.oscillator.frequency.setTargetAtTime(rpm*voice.multiple,now,.17)
    engine.body.frequency.setTargetAtTime(365+load*130+boost*100,now,.19)
    engine.intake.frequency.setTargetAtTime(165+load*58+boost*60,now,.19)
    engine.intakeLevel.gain.setTargetAtTime(.19+load*.12+boost*.38,now,.16)
    engine.lfo.frequency.setTargetAtTime(10+load*4+boost*3,now,.17)
    engine.output.gain.setTargetAtTime(running?.57+load*.14+boost*.16:0,now,.15)
    if(!running||!music){nextNote=now+.1;return}
    if(nextNote<now-.4)nextNote=now+.05
    const melody=[0,7,12,7,3,10,14,10,5,12,17,12,3,10,15,10],tempo=combat?.19:.26
    while(nextNote<now+.12){
      const bar=Math.floor(beat/16)%4,root=[45,48,41,43][bar],midi=root+12+melody[beat%16],frequency=440*2**((midi-69)/12)
      tone(frequency,nextNote,tempo*.85,.12,'triangle');if(beat%4===0)tone(440*2**((root-69)/12),nextNote,tempo*3,.16,'triangle')
      if(combat&&beat%2===0)tone(90,nextNote,.1,.1,'sine',musicBus,35)
      notes++;beat++;nextNote+=tempo
    }
  }
  function play(kind,details={}){
    if(!ctx||!unlocked||!enabled||!running)return
    const now=ctx.currentTime
    const level=details.level??1
    if(level<=0||now-(lastEffect.get(kind)??-Infinity)<(effectIntervals[kind]??0))return
    lastEffect.set(kind,now)
    const note=(frequency,end,duration,gain,type='triangle',delay=0)=>tone(frequency,now+delay,duration,gain*level,type,sfxBus,end)
    const burst=(duration,gain,cutoff,highpass,delay=0)=>noise(now+delay,duration,gain*level,cutoff,highpass)
    switch(kind){
      case 'shot':
      case 'wing-shot':
        note(160,62,.13,.34);note(700,220,.028,.052,'square');burst(.105,.27,1450,85);break
      case 'enemy-shot':
        note(127,61,.16,.16);burst(.135,.17,975,90);break
      case 'impact':
        note(216,89,.1,.11);note(430,170,.07,.065,'sine');burst(.095,.14,1700,145);break
      case 'hit':
        note(136,49,.26,.27);note(58,31,.35,.24,'sine');burst(.23,.33,1100,60);break
      case 'kill':
      case 'explosion':
        note(108,37,.57,.29);note(55,27,.54,.25,'sine');burst(.46,.39,620,48);burst(.26,.21,2350,135,.027)
        if(kind==='kill')note(244,370,.2,.072,'sine',.07)
        break
      case 'roll':
        note(170,88,.28,.12);burst(.37,.26,2000,125);break
      case 'upgrade':
        note(136,88,.23,.18);note(294,330,.26,.14,'sine',.02);note(392,440,.31,.13,'sine',.1);note(523,587,.38,.1,'triangle',.17);break
      case 'missile-launch':
        note(152,64,.39,.22);note(215,400,.4,.068,'sine');burst(.44,.28,1450,90);break
      case 'drone-launch':
        note(96,180,.29,.13);note(185,368,.32,.072,'triangle',.04);burst(.29,.18,950,105);break
      case 'laser':
        note(720,185,.19,.15);note(133,48,.27,.22,'sine');burst(.18,.17,2700,245);break
      case 'laser-warning':
        note(152,281,.68,.095,'sine')
        for(let i=0;i<3;i++)note(480,315,.11,.105,'triangle',i*.175)
        break
      case 'thunder':
        note(68,28,1.63,.21);note(41,20,1.46,.16,'sine',.055);burst(1.52,.39,300,35);break
      case 'flare':
        note(280,76,.34,.15);burst(.32,.31,2100,160);break
      case 'support':
        note(119,64,.26,.14);note(325,480,.31,.079,'triangle',.06);burst(.19,.17,780,70);break
      case 'shield':
        note(150,85,.29,.16,'sine');note(430,228,.32,.1,'triangle');burst(.18,.13,1280,230);break
      case 'cloak':
        note(216,72,.42,.15,'sine');note(410,154,.37,.11);burst(.28,.13,1050,110);break
      case 'jam':
        note(190,89,.34,.15);note(223,105,.28,.1,'triangle',.035);burst(.22,.23,1100,175);break
      case 'recover':
        note(175,290,.24,.15);note(310,460,.28,.085,'sine',.1);break
      default:return
    }
    effects++
  }
  function suspend(){running=false;mix();if(ctx?.state==='running')ctx.suspend().catch(()=>{})}
  function captureStream(){if(!ctx)return null;const destination=ctx.createMediaStreamDestination();master.connect(destination);return destination.stream}
  return{unlock,suspend,captureStream,step,play,configure(options){if('sfx'in options)enabled=!!options.sfx;if('music'in options)music=!!options.music;if('volume'in options)volume=Math.max(0,Math.min(1,options.volume));save();mix()},get state(){return{sfx:enabled,music,volume,unlocked,context:ctx?.state||'locked',notes,effects,running,engine:!!engine,engineLayers:engine?.voices.length||0,engineFundamental:engineRpm}}}
}
