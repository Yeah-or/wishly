// Optional local service: direct store imports without a third-party preview API.
import http from 'node:http'
import https from 'node:https'
import {lookup} from 'node:dns'
import {Readable} from 'node:stream'
import {readFileSync} from 'node:fs'
import {readPage} from './remote.mjs'
import {isPublicIPv4} from './ip.mjs'
import {spawn} from 'node:child_process'
const html = readFileSync(new URL('./outputs/Wishly.html',import.meta.url),'utf8').replace('<html lang="uk">','<html lang="uk" data-import-mode="server">')
const port = Number(process.env.PORT || 4718)
const origin = 'http://127.0.0.1:'+port
function publicLookup(host,opts,cb) {
  lookup(host,{family:4,all:true},(err,addresses)=>{
    if(err || !addresses.length || addresses.some(a=>!isPublicIPv4(a.address))) return cb(err || new Error('not public'))
    if (opts.all) cb(null,addresses)
    else cb(null,addresses[0].address,4)
  })
}
function getShop(url,options) {
  return new Promise((resolve,reject)=>{
    const client=url.startsWith('https:')?https:http
    client.get(url,{agent:false,lookup:publicLookup,signal:options.signal,headers:{...options.headers,'Accept-Encoding':'identity'}}, res=>{
      const status=res.statusCode
      const stream=[204,205,304].includes(status)?null:Readable.toWeb(res)
      if(!stream) res.resume()
      resolve(new Response(stream,{status,headers:res.headers}))
    }).on('error',reject)
  })
}
http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  if(req.headers.host!=='127.0.0.1:'+port) return res.writeHead(403).end()
  if (req.method==='GET' && req.url==='/') return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html)
  if(req.method!=='POST' || req.url!=='/api/product') return res.writeHead(404).end()
  if(req.headers.origin!==origin || req.headers['x-wishly']!=='1' || req.headers['content-type']!=='application/json') return res.writeHead(403).end()
  res.setHeader('Content-Type','application/json')
  try {
    let body=''
    for await(const chunk of req.setEncoding('utf8')) {
      body+=chunk
      if(body.length>6000) return res.writeHead(413).end()
    }
    res.end(JSON.stringify(await readPage(JSON.parse(body).url,getShop)))
  } catch { res.writeHead(422).end('{"error":"unavailable"}') }
}).listen(port,'127.0.0.1',()=>{
  console.log('Wishly '+origin)
  if(process.argv.includes('--open') && process.platform==='darwin') spawn('open',[origin])
})
