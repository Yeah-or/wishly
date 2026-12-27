// Test the view model with a small in-memory DOM adapter. No browser or network is needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {webcrypto} from 'node:crypto'
import * as links from './common.mjs'
import * as prices from './parse.mjs'
import * as samples from './examples.mjs'
import {encodeShare,decodeShare,shareAddress,normalizeCover} from './share.mjs'
const code=readFileSync(new URL('./app.js',import.meta.url),'utf8').replace(/^import .+$/gm,'')
function app(previous,service={}){
  const elements=new Map()
  const handlers={}
  const store=previous instanceof Map?previous:new Map([['wishly.uk.v1',previous??null]])
  const location=new URL('https://yeah-or.github.io/wishly/?v=4')
  const window={location,history:{pushState(_,__,href){location.href=href}},addEventListener(){},scrollTo(){}}
  const get=id=>{
    if(!elements.has(id))elements.set(id,{id,value:'',dataset:{},hidden:false,checked:id==='share-notes',
      focus(){},select(){},showModal(){this.open=true},close(){this.open=false},
      addEventListener(){},classList:{remove(){},toggle(){}},setAttribute(){}})
    return elements.get(id)
  }
  const document={documentElement:get('html'),getElementById:get,querySelector:get,querySelectorAll:()=>[],addEventListener:(k,f)=>{handlers[k]=f}}
  const view=runInNewContext(code+'\n;({state,list,lookup,render,editor,info,saveProduct,startAdd,share,sorted,changeTab,cardHTML,route})',{
    ...samples,...links,...prices,encodeShare,decodeShare,shareAddress,normalizeCover,installPhotos(){},URL,...service,crypto:webcrypto,document,
    window,navigator:{},AbortController,setTimeout(){},clearTimeout(){},
    localStorage:{getItem(key){return store.get(key)??null},setItem(key,data){store.set(key,data)}}
  })
  function click(act,val=''){
    const target={dataset:{act,val},closest:selector=>selector==='[data-act]'?target:null}
    handlers.click({target})
  }
  function submit(id){handlers.submit({target:get(id),preventDefault(){}})}
  async function navigate(hash){location.hash=hash;await view.route()}
  return {...view,get,click,submit,navigate,location,store,handlers,snapshot:()=>store.get('wishly.uk.v1')}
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

function saveVariant(view,product,size,color){
  view.editor(product)
  for (const [id,value] of Object.entries({source:product.url,product:product.title,size,color,note:'Подарунок'})) {
    view.get(id).value=value
  }
  view.saveProduct()
  return app(view.snapshot())
}
function sharedText(view){
  view.share()
  return view.get('panel').innerHTML.match(/<textarea[^>]*id="sharetext"[^>]*>([\s\S]*?)<\/textarea>/)[1]
}
test('Size and color survive reload, appear in the card, details and message, and are searchable',()=>{
  const view=saveVariant(app(),{url,title:'Кросівки'},'  EU 42.5  ','  Морська хвиля  ')
  const [wish]=view.list().items
  assert.equal(wish.size,'EU 42.5')
  assert.equal(wish.color,'Морська хвиля')
  view.info(wish)
  for(const html of [view.get('collection').innerHTML,view.get('panel').innerHTML]){
    assert.match(html,/EU 42\.5/)
    assert.match(html,/Морська хвиля/)
  }
  const text=sharedText(view)
  assert.match(text,/Розмір: EU 42\.5/)
  assert.match(text,/Колір: Морська хвиля/)
  assert.match(text,/Подарунок/)
  for(const term of ['eu 42.5','МОРСЬКА ХВИЛЯ']){
    view.get('query').value=term
    view.render()
    assert.match(view.get('collection').innerHTML,/Кросівки/)
  }
})
test('A legacy wish can be edited with either field alone and both fields can be cleared',()=>{
  const original=app()
  const legacy={url,title:'Сорочка',id:'old'}
  original.list().items=[legacy]
  assert.doesNotMatch(sharedText(original),/Розмір:|Колір:|undefined/)
  const sized=saveVariant(original,legacy,'XL','  ')
  assert.match(sharedText(sized),/Розмір: XL/)
  assert.doesNotMatch(sharedText(sized),/Колір:/)
  sized.editor(sized.list().items[0])
  assert.match(sized.get('panel').innerHTML,/id="size"[^>]*value="XL"/)
  const colored=saveVariant(sized,sized.list().items[0],'','Бузковий')
  assert.match(sharedText(colored),/Колір: Бузковий/)
  assert.doesNotMatch(sharedText(colored),/Розмір:|XL/)
  colored.editor(colored.list().items[0])
  assert.match(colored.get('panel').innerHTML,/id="color"[^>]*value="Бузковий"/)
  const cleared=saveVariant(colored,colored.list().items[0],'','')
  assert.equal(cleared.list().items.length,1)
  assert.equal(cleared.list().items[0].id,legacy.id)
  assert.doesNotMatch(sharedText(cleared),/Розмір:|Колір:|Бузковий|XL/)
})
test('Variant text is safely escaped in the card, details, inputs and share textarea',()=>{
  const view=saveVariant(app(),{url,title:'Футболка'},'"><b>XS</b>','</textarea><b>pink</b>')
  const [wish]=view.list().items
  const html=[view.cardHTML(wish)]
  view.info(wish)
  html.push(view.get('panel').innerHTML)
  view.editor(wish)
  html.push(view.get('panel').innerHTML,sharedText(view))
  for(const fragment of html){
    assert.doesNotMatch(fragment,/<b>/)
    assert.match(fragment,/&lt;b&gt;XS/)
    assert.match(fragment,/&lt;b&gt;pink/)
  }
})

const personal=JSON.stringify({
  list:'private',name:'Local owner',sort:'old',view:'rows',allow:false,
  lists:[
    {id:'other',name:'Other list',items:[{...item,id:'other-wish',title:'Unshared gift',url:'https://shop.ua/other'}]},
    {id:'private',name:'My private wishlist',items:[
      {...item,id:'mine',url,title:'Local gift',note:'Secret note',size:'42',color:'Green'},
      {...item,id:'done',url:'https://shop.ua/done',title:'Already received',done:true}
    ]}
  ]
})
const friend={name:'Birthday',owner:'Friend',items:[
  {...item,url,title:'Guest gift',size:'M',color:'Blue',note:'Gift note',fav:true}
]}

test('Only the current list is shared and owner and notes can be adjusted for this link',async()=>{
  const view=app(personal)
  view.get('share-owner').value=view.state.name
  await view.share()
  assert.match(view.get('panel').innerHTML,/id="share-owner"[^>]*value="Local owner"/)
  assert.match(view.get('panel').innerHTML,/id="share-notes" checked/)
  const first=view.get('share-url').value
  assert.match(first,/^https:\/\/yeah-or\.github\.io\/wishly\/#w\//)
  assert.equal(view.get('preview-link').href,first)
  assert.equal(view.get('link-ready').hidden,false)
  const original=await decodeShare(new URL(first).hash)
  assert.equal(original.owner,'Local owner')
  assert.equal(original.items[0].note,'Secret note')
  assert.equal(original.items.length,1)
  view.get('share-owner').value='  Nickname  '
  const renaming=view.get('share-owner').oninput()
  view.get('share-notes').checked=false
  await Promise.all([renaming,view.get('share-notes').onchange()])
  const next=view.get('share-url').value
  assert.notEqual(next,first)
  assert.equal(view.get('preview-link').href,next)
  const shared=await decodeShare(new URL(next).hash)
  assert.equal(shared.name,'My private wishlist')
  assert.equal(shared.owner,'Nickname')
  assert.equal(shared.items.length,1)
  assert.equal(shared.items[0].title,'Local gift')
  assert.equal(shared.items[0].note,'')
  assert.equal(shared.items[0].size,'42')
  assert.equal(shared.items[0].color,'Green')
  assert.doesNotMatch(JSON.stringify(shared)+view.get('sharetext').value,/Local owner|Secret note|Other list|Unshared gift|Already received/)
  assert.equal(view.state.name,'Local owner')
  assert.equal(view.list().items[0].note,'Secret note')
  assert.equal(view.snapshot(),personal)
})

test('Guest cards and details are read-only and returning home restores the selected local list',async()=>{
  const view=app(personal)
  await view.navigate(await encodeShare(friend))
  assert.equal(view.get('html').dataset.mode,'guest')
  assert.equal(view.get('guest-owner').textContent,'Friend')
  assert.equal(view.get('title').textContent,'Birthday')
  assert.doesNotMatch(view.get('filters').innerHTML,/data-val="done"/)
  const card=view.get('collection').innerHTML
  assert.match(card,/Guest gift/)
  assert.match(card,/Blue/)
  assert.match(card,/Розмір: M/)
  assert.match(card,/href="https:\/\/shop\.ua\/item"/)
  assert.match(card,/rel="noopener noreferrer"/)
  const id=view.list().items[0].id
  view.click('info',id)
  const details=view.get('panel').innerHTML
  assert.match(details,/Gift note/)
  assert.doesNotMatch(card+details,/data-act="(?:fav|more|edit|delete|done)"|Local gift|Secret note|Local owner/)
  view.click('close')
  for(const act of ['edit','fav','done','confirm-delete','share','settings'])view.click(act,id)
  view.get('person').value='Forged name'
  view.submit('settings')
  assert.equal(view.get('dialog').open,false)
  assert.equal(view.list().items.length,1)
  assert.equal(view.list().items[0].fav,true)
  assert.equal(view.list().items[0].done,false)
  assert.equal(view.state.name,'Local owner')
  view.click('grid')
  view.click('set-sort','az')
  assert.equal(view.snapshot(),personal)
  view.click('home')
  assert.equal(view.location.hash,'')
  assert.equal(view.get('html').dataset.mode,'owner')
  assert.equal(view.get('title').textContent,'My private wishlist')
  assert.equal(view.state.view,'rows')
  assert.equal(view.state.sort,'old')
  assert.match(view.get('collection').innerHTML,/Local gift/)
  assert.doesNotMatch(view.get('collection').innerHTML,/Guest gift/)
  assert.equal(view.snapshot(),personal)
})

test('Friends can be bookmarked locally, reopened after a reload, and removed',async()=>{
  const hash=await encodeShare(friend)
  const view=app(personal)
  await view.navigate(hash)
  view.click('bookmark')
  assert.match(view.get('guest-actions').innerHTML,/Збережено у друзях/)
  assert.equal(view.snapshot(),personal)
  const restored=app(view.store)
  restored.click('friends')
  assert.match(restored.get('panel').innerHTML,/Friend/)
  assert.match(restored.get('panel').innerHTML,/Birthday/)
  restored.click('visit','0')
  assert.equal(restored.location.hash,hash)
  await restored.route()
  assert.equal(restored.list().owner,'Friend')
  assert.match(restored.get('collection').innerHTML,/Guest gift/)
  restored.click('home')
  restored.click('friends')
  restored.click('forget','0')
  assert.doesNotMatch(restored.get('panel').innerHTML,/Friend|Birthday/)
  assert.deepEqual(JSON.parse(restored.store.get('wishly.friends.v1')),[])
  assert.equal(restored.snapshot(),personal)
})

test('Independent lists have distinct public keys and bookmarks are only replaced on request',async()=>{
  const sender=app(personal),other=app(personal),recipient=app()
  await sender.share()
  await other.share()
  const before=new URL(sender.get('share-url').value).hash
  const otherHash=new URL(other.get('share-url').value).hash
  assert.notEqual(before,otherHash)
  const reopened=app(sender.store)
  await reopened.share()
  assert.equal(new URL(reopened.get('share-url').value).hash,before)
  reopened.list().items[0].color='Gold'
  await reopened.share()
  const after=new URL(reopened.get('share-url').value).hash
  assert.notEqual(before,after)
  assert.equal((await decodeShare(after)).publicKey,(await decodeShare(before)).publicKey)
  await recipient.navigate(before)
  recipient.click('bookmark')
  await recipient.navigate(after)
  assert.match(recipient.get('guest-actions').innerHTML,/Оновити у друзях/)
  const saved=()=>JSON.parse(recipient.store.get('wishly.friends.v1')).map(b=>b.hash)
  assert.deepEqual(saved(),[before])
  recipient.click('bookmark')
  assert.deepEqual(saved(),[after])
  await recipient.navigate(otherHash)
  recipient.click('bookmark')
  assert.deepEqual(saved(),[otherHash,after])
})

test('Private store URLs are omitted from text and block link sharing',async()=>{
  const view=app(personal)
  view.list().items[0].url='https://shop.ua/gift?session=private-value'
  await view.share()
  assert.equal(view.get('link-ready').hidden,true)
  assert.doesNotMatch(view.get('sharetext').value,/private-value/)
  assert.match(view.get('share-status').textContent,/приватна/)
})

test('Malformed and stale links cannot reveal local wishes or replace the current route',async()=>{
  const view=app(personal)
  const opening=view.navigate(await encodeShare(friend))
  await view.navigate('#w/invalid')
  await opening
  assert.equal(view.get('html').dataset.mode,'guest')
  assert.equal(view.get('wishes').hidden,true)
  assert.equal(view.get('collection').innerHTML,'')
  assert.match(view.get('title').textContent,/Не вдалося/)
  assert.match(view.get('guest-actions').innerHTML,/data-act="home"/)
  assert.doesNotMatch(view.get('guest-actions').innerHTML,/bookmark/)
  await view.navigate('')
  assert.equal(view.get('wishes').hidden,false)
  assert.equal(view.get('title').textContent,'My private wishlist')
  assert.equal(view.snapshot(),personal)
})

test('Wishly links open from the friends form or product field without importing a product',async()=>{
  let imports=0
  const view=app(personal,{readDirect:async()=>{imports++;return item}})
  const hash=await encodeShare(friend)
  view.click('friends')
  view.get('friend-url').value='https://unrelated.com/wishly/'+hash
  view.submit('visitform')
  assert.equal(view.location.hash,'')
  assert.match(view.get('friend-error').textContent,/Wishly/)
  const publicLink='https://yeah-or.github.io/wishly/'+hash
  view.get('friend-url').value=publicLink
  view.submit('visitform')
  assert.equal(view.location.hash,hash)
  await view.route()
  assert.equal(view.list().name,'Birthday')
  view.click('home')
  view.get('link').value=publicLink
  view.submit('add')
  assert.equal(view.location.hash,hash)
  await view.route()
  assert.equal(view.list().owner,'Friend')
  assert.equal(imports,0)
  assert.equal(view.snapshot(),personal)
})

test('A personalized list keeps its own cover across sharing, navigation and legacy links',async()=>{
  const v=app(personal)
  const cover={theme:'midnight',occasion:'День народження',date:'2027-05-12',message:'До зустрічі!'}
  v.list().cover=cover
  v.render()
  assert.equal(v.get('html').dataset.theme,'midnight')
  assert.match(v.get('event').textContent,/День народження · 12 травня/)
  await v.share()
  assert.match(v.get('sharetext').value,/До зустрічі!/)
  const old=await encodeShare(friend)
  const birthday=new URL(v.get('share-url').value).hash
  const guest=app()
  await guest.navigate(birthday)
  assert.equal(guest.get('html').dataset.theme,'midnight')
  assert.equal(guest.get('dedication').textContent,cover.message)
  assert.match(guest.get('guest-hint').textContent,/1 бажання/)
  await guest.navigate(old)
  assert.equal(guest.get('html').dataset.theme,'lavender')
  assert.equal(guest.get('dedication').textContent,'')
  await v.navigate(old)
  v.click('home')
  assert.equal(v.get('html').dataset.theme,'midnight')
  v.click('switch','other')
  assert.equal(v.get('html').dataset.theme,'lavender')
})

test('Budget respects currency, favorites and search and never changes the shared contents',async()=>{
  const v=app()
  v.list().items=[
    {...item,url,id:'a',title:'Лампа',fav:true,price:'1000'},
    {...item,url:url+'2',id:'b',title:'Інша річ',price:'1000.1'},
    {...item,url:url+'3',id:'c',title:'Крісло',currency:'EUR',price:'20'},
    {...item,url:url+'4',id:'d',title:'Книга',price:''}
  ]
  v.get('unit').value='UAH'
  v.click('budget-limit','1000')
  assert.match(v.get('collection').innerHTML,/Лампа/)
  assert.doesNotMatch(v.get('collection').innerHTML,/Інша річ|Крісло|Книга/)
  v.click('filter','fav')
  assert.match(v.get('collection').innerHTML,/Лампа/)
  v.get('query').value='інша'
  v.render()
  assert.match(v.get('empty').innerHTML,/Скинути бюджет/)
  await v.share()
  const hash=new URL(v.get('share-url').value).hash
  const guest=app()
  await guest.navigate(hash)
  assert.equal(guest.list().items.length,4)
  guest.get('limit').value='20'
  guest.get('unit').value='EUR'
  guest.submit('budget-form')
  assert.match(guest.get('collection').innerHTML,/Крісло/)
  assert.doesNotMatch(guest.get('collection').innerHTML,/Лампа|Інша річ|Книга/)
  guest.click('clear-budget')
  assert.match(guest.get('collection').innerHTML,/Лампа/)
  assert.equal(guest.get('samples').hidden,true)
  assert.equal(guest.snapshot(),null)
})
