// Test the view model with a small in-memory DOM adapter. No browser or network is needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {webcrypto} from 'node:crypto'
import * as links from './common.mjs'
import * as prices from './parse.mjs'
import * as samples from './examples.mjs'
const code=readFileSync(new URL('./app.js',import.meta.url),'utf8').replace(/^import .+$/gm,'')
function app(previous,service={}){
  const elements=new Map()
  const handlers={}
  const get=id=>{
    if(!elements.has(id))elements.set(id,{id,value:'',dataset:{},hidden:false,checked:false,
      focus(){},select(){},showModal(){this.open=true},close(){this.open=false},
      addEventListener(){},classList:{remove(){},toggle(){}},setAttribute(){}})
    return elements.get(id)
  }
  const document={documentElement:get('html'),getElementById:get,querySelector:get,querySelectorAll:()=>[],addEventListener:(k,f)=>{handlers[k]=f}}
  const view=runInNewContext(code+'\n;({state,list,lookup,render,saveProduct,startAdd,share,sorted,changeTab,cardHTML})',{
    ...samples,...links,...prices,...service,crypto:webcrypto,document,
    window:{addEventListener(){}},navigator:{},AbortController,setTimeout(){},clearTimeout(){},
    localStorage:{getItem(){return previous},setItem(_,data){previous=data}}
  })
  return {...view,get,snapshot:()=>previous,handlers}
}
const item={title:'Лампа',description:'Світло',image:'https://img.shop.ua/item.jpg',price:'485',currency:'UAH'}
const url='https://shop.ua/item'
test('New visitors see removable examples with readable titles',()=>{
  const view=app()
  assert.equal(view.list().items.length,8)
  assert.match(view.get('collection').innerHTML,/Apple AirPods Max/)
  assert.doesNotMatch(view.get('collection').innerHTML,/undefined/)
})
test('Import, correct price, save, restore and detect duplicate links',async()=>{
  const view=app(null,{readDirect:async()=>item})
  await view.lookup({url})
  assert.match(view.get('panel').innerHTML,/Лампа/)
  assert.match(view.get('panel').innerHTML,/item.jpg/)
  for(const [id,value] of Object.entries({source:url,product:item.title,amount:'1 250,90',currency:'UAH',photo:item.image,note:'білий'}))view.get(id).value=value
  view.get('favorite').checked=true
  view.saveProduct()
  const restored=app(view.snapshot())
  const wishes=restored.list().items
  assert.equal(wishes.length,1)
  assert.equal(wishes[0].price,'1250.9')
  assert.equal(wishes[0].fav,true)
  restored.get('link').value=url+'?utm_source=demo'
  restored.startAdd()
  assert.match(restored.get('panel').innerHTML,/Уже у вішлісті/)
  restored.share()
  assert.match(restored.get('panel').innerHTML,/білий/)
  wishes[0].done=true
  restored.share()
  assert.doesNotMatch(restored.get('panel').innerHTML,/білий/)
})
test('Blocked store asks permission before external retrieval and preserves manual entry',async()=>{
  let count=0
  const view=app(null,{readDirect:async()=>{throw Error('CORS')},previewByURL:async()=>{count++;return item}})
  await view.lookup({url})
  assert.match(view.get('panel').innerHTML,/Microlink/)
  assert.equal(count,0)
  view.state.allow=true
  await view.lookup({url})
  assert.equal(count,1)
  assert.match(view.get('panel').innerHTML,/Лампа/)
})
test('Card contents are escaped and the filter ignores case',()=>{
  const v=app()
  const html=v.cardHTML({...item,url,title:'<b>gift</b>',image:'javascript:alert(1)'})
  assert.doesNotMatch(html,/<b>|javascript:/)
  assert.match(html,/&lt;b&gt;/)
  v.get('query').value='INSTAX'
  v.render()
  assert.match(v.get('collection').innerHTML,/Instax/)
  assert.doesNotMatch(v.get('collection').innerHTML,/AirPods/)
})
