import { execFileSync } from 'node:child_process'
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, relative, isAbsolute } from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url)),out=resolve(root,'dist','github-pages')
const rel=relative(root,out)
if(isAbsolute(rel)||rel.startsWith('..')||rel.replaceAll('\\','/')!=='dist/github-pages')throw new Error('Unexpected Pages output path')
// Publish the same Chrome-rendered guide that was tested with the offline release.
if(process.env.GITHUB_ACTIONS==='true'){
  const {version}=JSON.parse(await readFile(resolve(root,'package.json'),'utf8'))
  const guide=await readFile(resolve(root,'海岛飞行队·素材库.html'),'utf8')
  if(!guide.includes("const version='"+version+"'"))throw Error('Rebuild the guide with npm run build:guide and commit it with the release.')
}else{
  execFileSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'),['-X','utf8',resolve(root,'tools/guide/build.py')],{cwd:root,stdio:'inherit'})
}
await rm(out,{recursive:true,force:true})
await mkdir(out,{recursive:true})
const files=['海岛飞行队·素材库.html','index.html','privacy.html','models.html','style.css','flight-ui.css','src','assets','models','reference','README.md','制作说明.md','肉鸽玩法说明.md']
for(const name of files)await cp(resolve(root,name),resolve(out,name),{recursive:true})
await writeFile(resolve(out,'.nojekyll'),'')
console.log(`GitHub Pages site ready: ${out}`)
