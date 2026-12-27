import {readFileSync,writeFileSync, mkdirSync,existsSync,readdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(resolve(dirname(fileURLToPath(import.meta.url)),'..'))
const read = name=>readFileSync(name,'utf8')
const inline = name=>read(name).replace(/^export (?=(?:async )?(?:function|const) )/gm,'').replace(/^import .* from ['"].*['"];?\s*$/gm,'')
const asset = path=>'data:image/'+(path.endsWith('.webp')?'webp':path.endsWith('.png')?'png':'jpeg')+';base64,'+readFileSync(path).toString('base64')
const photos = Object.fromEntries(readdirSync('public/products').filter(p=>/\.(?:png|jpg)$/.test(p)).map(p=>[p,asset('public/products/'+p)]))
const common = inline('common.mjs')+'\n'+inline('parse.mjs')
const js = [common,inline('examples.mjs').split('const images =')[0],inline('browser-import.mjs'),inline('share.mjs'),inline('photos.mjs'),inline('customize.mjs'),inline('app.js')].join('\n')
const source = read('index.html')
  .replace(/<link rel="stylesheet" href="\.\/(\w+\.css)(?:\?v=\d+)?">/g,(_,file)=>
    '<style>'+read(file).replace(/\.\/(public\/\w+\.webp)/g,(_,path)=>asset(path))+'</style>')
  .replace(/<script type="module" src="\.\/app\.js(?:\?v=\d+)?"><\/script>/,()=>'<script>'+("(()=>{'use strict';\nconst images="+JSON.stringify(photos)+";\n"+js+"\n})()").replace(/<\/script/ig,'<\\/script')+'</script>')
mkdirSync('outputs',{recursive:true})
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
writeFileSync('dist/.openai/hosting.json',existsSync('.openai/hosting.json')?read('.openai/hosting.json'):'{}')
writeFileSync('outputs/Wishly.html',source)
writeFileSync('dist/server/index.js',[common, inline('remote.mjs'), 'const page = '+JSON.stringify(source.replace('<html lang="uk">','<html lang="uk" data-import-mode="server">'))+';',read('worker/index.js')].join('\n'))
console.log('Built Wishly standalone HTML and worker.')
