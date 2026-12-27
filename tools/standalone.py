"""Package the offline game with its sample bank, modules and pixel fonts."""
from pathlib import Path
import subprocess, sys
import base64
import json
import re

root = Path(__file__).resolve().parents[1]
def read(path):
    return (root / path).read_text(encoding="utf-8")
def data(path, mime):
    return f"data:{mime};base64," + base64.b64encode((root / path).read_bytes()).decode()
def js(obj):
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")

subprocess.run([sys.executable, '-X', 'utf8', str(root/'tools/guide/build.py')], check=True)
page = re.sub(r'  <link rel="preload".*\n', '', read("index.html"))
for name in ("style.css", "flight-ui.css"):
    css = re.sub(r'url\("(assets/fonts/[^?"]+)[^"]*"\)', lambda m: 'url("'+data(m[1],"font/woff2")+'")',read(name))
    page = re.sub('<link rel="stylesheet" href="'+re.escape(name)+'[^>]*>',lambda _: '<style>'+css+'</style>',page)
page = re.sub(r'<div class="panel-links">.*?</div>', '<div class="panel-links"><a href="海岛飞行队·素材库.html" target="_blank" rel="noopener">全图鉴与原版对照 ↗</a><a id="guide" target="_blank">增益与操作说明 ↗</a></div>',page)
files = {f.name:read(f) for f in (root / 'src').glob('*.js') if f.name not in ('model-viewer.js','unit-gallery.js')}
sounds = {f.stem:data(f,'audio/wav') for f in (root/'assets/sound').glob('*.wav')}
assert len(sounds)==7
key = "new URL('../assets/sound/'+key+'.wav',import.meta.url)"
assert key in files['flight-audio.js']
files['flight-audio.js'] = 'const samplesById='+js(sounds)+'\n'+files['flight-audio.js'].replace(key,'samplesById[key]')
guide = '\n\n'.join(read(f) for f in ['README.md','肉鸽玩法说明.md','制作说明.md',*sorted((root/'assets/fonts').glob('*.txt'))])
script = ('<script>\n(()=>{\nconst files='+js(files)+';\nconst guide='+js(guide)+';\nconst privacy='+js(read('privacy.html'))+r"""
const urls = new Map()
function moduleURL(name){
  if(urls.has(name))return urls.get(name)
  const code=files[name].replace(/(['"])\.\/([\w-]+\.js)(?:\?[^'"]*)?\1/g,(_,q,file)=>q+moduleURL(file)+q)
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  urls.set(name,url)
  return url
}
document.querySelector('#guide').href=URL.createObjectURL(new Blob([guide],{type:'text/plain;charset=utf-8'}))
document.querySelector('a[href="privacy.html"]').href=URL.createObjectURL(new Blob([privacy],{type:'text/html;charset=utf-8'}))
import(moduleURL('app.js'))
})()
</script>""")
page,n=re.subn(r'<script type="module" src="src/app.js[^>]*></script>',lambda _:script,page)
assert n==1
version=json.loads(read("package.json"))["version"].removesuffix(".0")
dest=root/f'海岛飞行队-原版模型优化{version}.html' 
dest.write_text(page,encoding='utf8')
print(dest.name,dest.stat().st_size)

