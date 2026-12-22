// A real 5×7 bitmap alphabet: no webfont, antialiasing or external request.
const glyphs={
  E:['11111','10000','10000','11110','10000','10000','11111'],
  T:['11111','00100','00100','00100','00100','00100','00100'],
  R:['11110','10001','10001','11110','10100','10010','10001'],
  C:['01111','10000','10000','10000','10000','10000','01111'],
  K:['10001','10010','10100','11000','10100','10010','10001'],
  N:['10001','11001','11001','10101','10011','10011','10001'],
  F:['11111','10000','10000','11110','10000','10000','10000'],
  W:['10001','10001','10001','10101','10101','10101','01010'],
  I:['11111','00100','00100','00100','00100','00100','11111'],
  G:['01110','10001','10000','10111','10001','10001','01110'],
  '%':['11001','11010','00010','00100','01000','01011','10011'],
  '0':['01110','10001','10011','10101','11001','10001','01110'],
  '1':['00100','01100','00100','00100','00100','00100','01110'],
  '2':['01110','10001','00001','00010','00100','01000','11111'],
  '3':['11110','00001','00001','01110','00001','00001','11110'],
  '4':['00010','00110','01010','10010','11111','00010','00010'],
  '5':['11111','10000','10000','11110','00001','00001','11110'],
  '6':['01110','10000','10000','11110','10001','10001','01110'],
  '7':['11111','00001','00010','00100','01000','01000','01000'],
  '8':['01110','10001','10001','01110','10001','10001','01110'],
  '9':['01110','10001','10001','01111','00001','00001','01110'],
  H:['10001','10001','10001','11111','10001','10001','10001'],
  P:['11110','10001','10001','11110','10000','10000','10000'],
  A:['01110','10001','10001','11111','10001','10001','10001'],
  M:['10001','11011','10101','10101','10001','10001','10001'],
  O:['01110','10001','10001','10001','10001','10001','01110'],
  L:['10000','10000','10000','10000','10000','10000','11111'],
  V:['10001','10001','10001','10001','10001','01010','00100'],
  X:['10001','10001','01010','00100','01010','10001','10001'],
  S:['01111','10000','10000','01110','00001','00001','11110'],
  D:['11110','10001','10001','10001','10001','10001','11110'],
  '/':['00001','00001','00010','00100','01000','10000','10000'],
}
export function createPixelHud(canvas){
  const ctx=canvas.getContext('2d');let previous=''
  function text(value,x,y,color){
    const cells=[]
    for(const char of value){const g=glyphs[char];if(g)g.forEach((row,dy)=>[...row].forEach((v,dx)=>{if(v==='1')cells.push([x+dx,y+dy])}));x+=6}
    ctx.fillStyle='#091c2a';for(const [x,y]of cells)ctx.fillRect(x-1,y-1,3,3)
    ctx.fillStyle=color;for(const [x,y]of cells)ctx.fillRect(x,y,1,1)
  }
  return s=>{
    const heat=Math.floor(s.heat||0),tracking=s.tracking||0
    const alert=s.threat?'MSL':s.locked?'LOCK':s.detected?'SCAN':''
    const mode=s.stats.wingCount?['FOLLOW','DEF','ATK'][s.wingMode]:''
    const hp=Math.ceil(s.hp),ammo=Math.floor(s.ammo),xp=Math.floor(s.xp),speed=Math.round(s.speed||0),signature=[hp,s.maxHp,ammo,s.level,xp,s.xpNext,speed,heat,s.hot,tracking,alert,mode].join('/')
    if(signature===previous)return;previous=signature;ctx.clearRect(0,0,canvas.width,canvas.height)
    text(`HP ${hp}/${s.maxHp||100}`,2,2,hp>30?'#b8f0cf':'#ff9272');text(`AMMO ${ammo}/${s.stats.ammoMax}`,88,2,'#c1e4ed')
    text(`LV ${String(s.level).padStart(2,'0')}`,2,15,'#ffda91');text(`XP ${xp}/${s.xpNext}`,88,15,'#ffda91')
    text(`SPD ${String(speed).padStart(3,'0')}`,2,28,'#bfece7')
    text('HEAT '+(s.hot?'HOT ': '')+heat+'%',88,28,s.hot?'#ff734a':heat>70?'#ffc370':'#bfece7')
    text('TRK '+String(tracking).padStart(2,'0')+' '+alert,2,41,s.threat||s.locked?'#ff8969':tracking?'#ffd780':'#b8f0cf')
    if(mode)text('WING '+mode,88,41,'#bfece7')
    canvas.dataset.heat=heat;canvas.dataset.tracking=tracking;canvas.dataset.alert=alert
    canvas.setAttribute('aria-label',`血量 ${hp}/${s.maxHp||100}，弹药 ${ammo}/${s.stats.ammoMax}，等级 ${s.level}，经验 ${xp}/${s.xpNext}，速度 ${speed}，炮温 ${heat}%，跟踪 ${tracking}，${s.alert||"安全"}`)
    canvas.dataset.hp=hp;canvas.dataset.ammo=ammo;canvas.dataset.level=s.level;canvas.dataset.xp=xp
    canvas.dataset.speed=speed
  }
}
