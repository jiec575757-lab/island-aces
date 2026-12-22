"""Build a portable field guide from the same game modules as the release."""
import base64, gzip, hashlib, json, re, subprocess, sys
from pathlib import Path
sys.dont_write_bytecode=True
D=Path(__file__).resolve().parent
ROOT=D.parents[1]
CACHE=ROOT/'artifacts/guide'
DEST=ROOT/'海岛飞行队·素材库.html'
def read(p): return p.read_text(encoding='utf8')
def uri(p,kind='image/png'):return 'data:'+kind+';base64,'+base64.b64encode(p.read_bytes()).decode()
def dump(o):return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
def fingerprint():
    files=[ROOT/f for f in ('package.json','index.html','models.html','style.css','flight-ui.css')]
    for path in ('src','assets/fonts','assets/sound','tools/guide'):
        files.extend(p for p in (ROOT/path).iterdir() if p.is_file())
    h=hashlib.sha256()
    for f in sorted(files):
        h.update(f.relative_to(ROOT).as_posix().encode())
        h.update(f.read_bytes())
    return h.hexdigest()
digest=fingerprint()
stamp=CACHE/'source.txt'
if '--force' not in sys.argv and DEST.exists() and stamp.exists() and read(stamp)==digest:
    print('Guide is up to date:',DEST.name)
    sys.exit(0)
if '--reuse-capture' not in sys.argv:
    subprocess.run([sys.executable,'-X','utf8',str(D/'capture.py')],check=True)
from catalog import cards,stats,add
from elements import elements
elements(add)
for entry in stats["campaign"]:add(**entry)
version=json.loads(read(ROOT/'package.json'))['version']
archive,oldpics=json.loads(gzip.decompress((D/'original.json.gz').read_bytes()))
old_by={c['code']:c for c in archive}
pics={}
for c in cards:
    name=c['pic']
    if not name:continue
    views=[name[:-3]+v for v in ('iso','top','side')] if name.endswith('-iso') else [name]
    if 'gear' in c:
        views.extend(['stockJet',c['gear'].replace('gear-','mounted-')])
        views.extend(c['gear']+'-'+v for v in ('iso','top','side'))
    if name.endswith('-iso') and not name.startswith('ref'):c['voxels']=stats['modelCounts'][name[:-4]]
    for k in views:pics[k]=uri(CACHE/'samples'/(k+'.png'))
    prev=old_by.get(c['code'],{})
    if prev.get('pic','').endswith('-iso'):
        c['changed']=any(pics[name[:-3]+v]!=oldpics[prev['pic'][:-3]+v] for v in ('iso','top','side'))
    elif name=='player':c['changed']=pics[name]!=oldpics['player']
by={c['code']:c for c in cards}
assert len(cards)==len(by)
for c in cards:
    for link in c['links']:assert link in by,(c['code'],link)
assert len(stats['ENEMIES'])==sum(c['group']=='敌人' for c in cards)
assert len(stats['UPGRADES'])==sum(c['group']=='增益' for c in cards)
assert {c['pic'][:-4] for c in cards if c['pic'].endswith('-iso') and not c['pic'].startswith('ref')}==set(stats['modelCounts'])
wav={f.stem:uri(f,'audio/wav') for f in (ROOT/'assets/sound').glob('*.wav')}
def audio(p,items):
    js=read(p)
    keys={c['source'].split(' / ')[1] for c in items if c['kind']=='事件音效'}
    assert set(re.findall("case '([^']+)'",js))==keys,'Update sound IDs in elements.py'
    js=js.replace('export function createFlightAudio','function createFlightAudio').replace("new URL('../assets/sound/'+key+'.wav',import.meta.url)","wav[key]")
    return """(()=>{const localStorage={getItem(){return null},setItem(){}};
    const window={AudioContext:function(){return soundContext}};\n"""+js+'\nreturn createFlightAudio})()'
source=read(ROOT/'src/flight-audio.js')
sampled=set(re.findall(r"'([^']+)'",re.search(r'const samples=\[(.*?)\]',source)[1]))
assert sampled<=set(wav)
cues={a:b for a,b in re.findall(r"'?([\w-]+)'?:\['([^']+)',",source)}
for c in cards:
    if c['group']=='声音':
        key=c['source'].split(' / ')[1]
        sample=cues.get(key,key)
        if sample in sampled:c.update(sample=sample,changed=True)
page=read(D/'index.template')
for token,part in {'VERSION':version,'CARDS':dump(cards),'ARCHIVE':dump(archive),'PICTURES':dump(pics),
                   'OLDPICS':dump(oldpics),'WAVS':dump(wav),'OLD':audio(D/'original-audio.js',archive),
                   'NEW':audio(ROOT/'src/flight-audio.js',cards)}.items():
    assert '/*'+token+'*/' in page,token
    page=page.replace('/*'+token+'*/',part)
assert fingerprint()==digest,'Source changed during capture. Rebuild the guide.'
tmp=DEST.with_suffix('.html.tmp')
tmp.write_text(page,encoding='utf8')
tmp.replace(DEST)
if '--reuse-capture' not in sys.argv: stamp.write_text(digest,encoding='utf8')
print(f'{DEST.name}  v{version}  {len(cards)} items, {len(pics)} pictures, {len(wav)} samples.')

