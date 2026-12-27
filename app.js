import {examples, images} from "./examples.mjs"
import {shopURL, publicProduct, hostOf, guessTitle} from "./common.mjs"
import {normalizePrice} from "./parse.mjs?v=2"
import {readDirect, previewByURL} from "./browser-import.mjs?v=2"
import {encodeShare,decodeShare,shareAddress,normalizeCover} from "./share.mjs?v=5"
import {openCoverEditor} from "./customize.mjs?v=5"
import {installPhotos} from "./photos.mjs?v=5"

const $=id=>document.getElementById(id)
const paths={
  coins:'M3 6a9 3.6 0 1 0 18 0 9 3.6 0 1 0-18 0Zm0 0v12a9 3.6 0 0 0 18 0V6m-18 6a9 3.6 0 0 0 18 0',
  spark:'M12 2C13 9 15 11 22 12 15 13 13 15 12 22 11 15 9 13 2 12 9 11 11 9 12 2Z',
  palette:'M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4.4 4H15a2 2 0 0 0-1.6 3.2c1 1.4.1 2.8-1.4 2.8ZM6.7 11h.35M9 6.8h.35m4.7-.5h.35m3.1 3.4h.35',
  link:'M9 15l6-6M10 6l2.3-2.3a5.65 5.65 0 0 1 8 8L18 14M6 10l-2.3 2.3a5.65 5.65 0 1 0 8 8L14 18',
  bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z',
  external:'M7 17 19 5M8 5h11v11',
  plus:'M12 5v14M5 12h14',x:'M6 6l12 12M6 18 18 6',
  heart:'M20.7 5.8C18.5 3.3 14.5 3.5 12 6.7 9.5 3.5 5.5 3.3 3.3 5.8.3 9.4 2.3 14 6.2 17.3c1.6 1.4 3.7 3 5.8 4.2 2.1-1.2 4.2-2.8 5.8-4.2 3.9-3.3 5.9-7.9 2.9-11.5Z',
  layers:'m12 3 10 5.2-10 5.2L2 8.2 12 3Zm-10 9.5 10 5.1 10-5.1M2 17l10 5 10-5',
  pen:'M4 15.5 16.3 3.2a2.4 2.4 0 0 1 3.4 0l1.1 1.1a2.4 2.4 0 0 1 0 3.4L8.5 20l-6 1.5L4 15.5ZM14.6 5l4.5 4.5',
  down:'m6 9 6 6 6-6',check:'m5 12 4.5 4.5L19 7',done:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7.5 12l3 3 6-6',
  share:'M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm13.5-7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm0 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM7.6 10.6l8.2-4.3M7.6 13.4l8.2 4.3',
  grid:'M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm11 0h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Zm11 0h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z',
  sort:'M7 4v16m-4-4 4 4 4-4M17 20V4m-4 4 4-4 4 4',
  rows:'M8.5 5H21M8.5 12H21M8.5 19H21M3 5h.8M3 12h.8M3 19h.8',
  search:'M18.5 10.5a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM16.4 16.4 22 22',
  store:'M4 11v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M2 8l2.5-5h15L22 8a3.34 3.34 0 0 1-6.67 0 3.33 3.33 0 0 1-6.66 0A3.34 3.34 0 0 1 2 8ZM9 21v-7h6v7',
  more:'M5 12h.01M12 12h.01M19 12h.01',
  remove:'M3 6h18M9 6V3h6v3M5 6l1.3 14a1 1 0 0 0 1 1h9.4a1 1 0 0 0 1-1L19 6M10 10v7m4-7v7',
  gift:'M3 8h18v5H3zM5 13v8h14v-8M12 8v13M12 8C12 2 6 1 6 5q0 3 6 3c0-6 6-7 6-3q0 3-6 3Z',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  refresh:'M20 4v6h-6M4 20v-6h6M20 10A8.2 8.2 0 0 0 5 7M4 14a8.2 8.2 0 0 0 15 3',
  eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 5 0 0 1 16 0v2',
  save:'M4 4h13l3 3v13H4zM8 4v6h7V4M8 20v-7h8v7',
  settings:'M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm4 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'
}
const icon=(name,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(name==='more'?3.6:1.85)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const uid=()=>globalThis.crypto.randomUUID?.() || (Date.now().toString(36)+Math.random().toString(36).slice(2))
const storage='wishly.uk.v1'
const settings={list:'home',lists:[{id:'home',name:'Мій вішліст',items:examples.map(p=>({...p}))}],name:'',view:'grid',sort:'new',allow:false}
const options={new:'Спочатку нові',old:'Спочатку давніші',low:'Спочатку дешевші',high:'Спочатку дорожчі',az:'За назвою'}
const currencies={UAH:'₴',USD:'$',EUR:'€',PLN:'zł',GBP:'£',CAD:'CA$',JPY:'¥',CZK:'Kč'}
let state,saveFailed=false
try{state=JSON.parse(localStorage.getItem(storage))}catch{saveFailed=true}
if(!state?.lists?.length || !state.lists.some(l=>l.id===state.list))state=settings
let visitor=null
const list=()=>visitor||state.lists.find(l=>l.id===state.list)
const find=id=>list().items.find(p=>p.id===id)
let filter='all',anchor,notice,job,draft,undoAction
let budget=null,arriving='',pulsing=''
const link=$('link'),dialog=$('dialog'),panel=$('panel'),menu=$('menu'),query=$('query')
const browserOnly=document.documentElement.dataset.importMode!=='server'
function toast(msg,undo){
  clearTimeout(notice);undoAction=undo
  $('toast').innerHTML=esc(msg)+(undo?'<button data-act="undo">Скасувати</button>':'')
  $('toast').hidden=false
  notice=setTimeout(()=>{$('toast').hidden=true;undoAction=null},undo?6500:3700)
}
function persist(){
  try{localStorage.setItem(storage,JSON.stringify(state));saveFailed=false}
  catch {saveFailed=true;toast('Браузер не зберіг зміни. Вони доступні лише в цій вкладці.')}
}
function cost(p) {
  if(p.price===''||p.price==null)return ''
  return new Intl.NumberFormat('uk-UA',{maximumFractionDigits:2,useGrouping:'always'}).format(Number(p.price))+' '+(currencies[p.currency]||p.currency||'')
}
const price=p=>'<span class="money '+(cost(p)?'':'no-price')+'">'+esc(cost(p)||'Без ціни')+'</span>'
function visual(p) {
  const sample=p.image?.startsWith('sample:')?p.image.slice(7):''
  const url=sample && Object.hasOwn(images,sample)?images[sample]:shopURL(p.image)
  return '<div class="visual" data-sample="'+esc(sample)+'" data-color="'+esc(p.color)+'"><span class="nophoto" '+(url?'hidden':'')+'>'+icon('gift')+'</span>'+(url?'<img src="'+esc(url)+'" alt="'+esc(p.title)+'" referrerpolicy="no-referrer" decoding="async">':'')+'</div>'
}
document.addEventListener('error',e=>{
  if(e.target.tagName==='IMG' && e.target.closest('.visual')){
    e.target.hidden=true;e.target.previousElementSibling.hidden=false
    if(e.target.closest('.editor-intro') && $('image-hint'))$('image-hint').textContent='Фото не відкривається. Можна змінити його нижче.'
  }
},true)
function variantLabels(item) {
  return [
    item.size && 'Розмір: '+item.size,
    item.color && 'Колір: '+item.color
  ].filter(Boolean)
}
function variantHTML(item) {
  const labels=variantLabels(item)
  if(!labels.length)return ''
  return '<div class="variants">'+labels.map(label=>'<span>'+esc(label)+'</span>').join('')+'</div>'
}
function cardHTML(p) {
  const heart=visitor
    ? (p.fav?'<span class="heart pink" role="img" aria-label="Дуже хочу">'+icon('heart')+'</span>':'')
    : '<button class="heart'+(p.id===pulsing?' pulse':'')+'" data-act="fav" aria-label="'+(p.fav?'Прибрати з обраного':'В обране')+' — '+esc(p.title)+'" aria-pressed="'+!!p.fav+'">'+icon('heart')+'</button>'
  const more=visitor
    ? '<a class="btn card-more" target="_blank" rel="noopener noreferrer" href="'+esc(shopURL(p.url))+'" aria-label="Відкрити в магазині — '+esc(p.title)+'">'+icon('external')+'</a>'
    : '<button data-act="more" class="card-more" aria-expanded="false" aria-label="Дії з товаром '+esc(p.title)+'">'+icon('more')+'</button>'
  return '<article class="card'+(p.id===arriving?' arrive':'')+'" data-id="'+esc(p.id)+'">'+visual(p)+
  heart+
  (p.done?'<span class="badge-done">Здійснено</span>':'')+
  '<div class="card-info"><h3><button data-act="info" title="'+esc(p.title)+'">'+esc(p.title)+'</button></h3>'+
  '<div class="domain">'+icon('store')+'<span>'+esc(hostOf(p.url))+'</span></div>'+variantHTML(p)+'<div class="amounts">'+price(p)+
  more+'</div></div></article>'
}
function sorted(items){
  const compare=(a,b)=>{
    if(state.sort==='az')return a.title.localeCompare(b.title,'uk')
    if(['high','low'].includes(state.sort)){
      if(!a.price||!b.price)return Number(!a.price)-Number(!b.price)
      return a.currency.localeCompare(b.currency) || (state.sort==='high'?-1:1)*(a.price-b.price)
    }
    return (state.sort==='old'?1:-1)*(a.created-b.created)
  }
  return [...items].sort(compare)
}
const listPlurals=new Intl.PluralRules('uk-UA')
function summary(items) {
  const n=items.length, f=items.filter(i=>i.fav).length
  const noun=listPlurals.select(n)==='many'?'бажань':'бажання'
  const adj={one:'особливе',few:'особливі',many:'особливих'}[listPlurals.select(f)]
  return n+' '+noun+(f?'  ·  '+f+' '+adj:'')
}
function occasionLabel(cover) {
  const date=cover.date?new Intl.DateTimeFormat('uk-UA',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(cover.date)):''
  return [cover.occasion,date].filter(Boolean).join(' · ')
}
function displayCover(current) {
  const cover=normalizeCover(current.cover)
  document.documentElement.dataset.theme=cover.theme||'lavender'
  const portrait=$('portrait')
  portrait.hidden=!cover.avatar
  if(cover.avatar && portrait.src!==cover.avatar)portrait.src=cover.avatar
  if(!cover.avatar)portrait.removeAttribute?.('src')
  const by=visitor?.owner||''
  const occasion=occasionLabel(cover)
  $('guest-owner').textContent=by
  $('event').textContent=occasion||(!visitor?summary(current.items):by?'':'Список бажань')
  $('dedication').textContent=cover.message||''
  $('dedication').hidden=!cover.message
  if(visitor)$('guest-hint').textContent=summary(current.items)
  $('title').classList.toggle('long',current.name.length>22)
}
function setBudget(limit,currency='UAH'){
  budget=limit>0&&Number.isFinite(limit)?{limit,currency}:null
  closeMenu();render()
  $('budget').focus({preventScroll:true})
}
function budgetMenu(el){
  if(anchor===el)return closeMenu()
  const codes=[...new Set(list().items.filter(p=>p.price).map(p=>p.currency||'UAH'))]
  if(!codes.length)codes.push('UAH')
  const chosen=budget?.currency||codes[0]
  const options=codes.map(c=>'<option value="'+esc(c)+'" '+(chosen===c?'selected':'')+'>'+esc(currencies[c]||c)+'</option>').join('')
  openMenu(el,'<form id="budget-form"><strong>Бюджет на подарунок</strong>'+
    '<div id="budget-choices"></div><div class="limit-fields">'+
    '<input type="number" id="limit" min="0.01" max="999999999" step="0.01" required inputmode="decimal" placeholder="Своя сума" aria-label="Максимальна ціна" value="'+(budget?.limit||'')+'">'+
    '<select aria-label="Валюта бюджету" id="unit">'+options+'</select></div>'+
    '<p>Показуємо лише товари з ціною у вибраній валюті.</p>'+
    '<div class="actions">'+action('clear-budget','Скинути','secondary')+'<button class="primary">Застосувати</button></div></form>')
  function choices(){
    const currency=$('unit').value
    const presets={UAH:[1000,3000,5000,10000],JPY:[3000,10000,20000,40000],CZK:[500,1500,3000,5000],PLN:[100,250,500,1000]}[currency]||[25,50,100,250]
    $('budget-choices').innerHTML=presets.map(n=>menuButton('budget-limit','До '+cost({price:n,currency}),'',n,'',budget?.currency===currency&&budget.limit===n?'chosen':'')).join('')
  }
  $('unit').onchange=choices
  choices()
  positionMenu(el)
}
function alignTab(){
  const tabs=$('filters'),selected=tabs.querySelector?.('[aria-pressed=true]')
  if(!selected)return
  tabs.style.setProperty('--left',selected.offsetLeft+'px')
  tabs.style.setProperty('--width',selected.offsetWidth+'px')
}
function render(){
  const {items,name}=list()
  document.title=name+(visitor?.owner?' · '+visitor.owner:'')+' — Wishly'
  $('title').textContent=name
  displayCover(list())
  if(!visitor)document.querySelector('.avatar').textContent=Array.from(state.name.trim())[0]?.toLocaleUpperCase('uk')||'Я'
  const tabs=[['all','Усі бажання',''],['fav',visitor?'Дуже хочу':'Обране','heart']]
  if(!visitor)tabs.push(['done','Здійснені','done'])
  $('filters').innerHTML=tabs.map(([id,label,symbol])=>
  '<button data-act="filter" data-val="'+id+'" aria-pressed="'+(filter===id)+'">'+(symbol?icon(symbol,18):'')+label+(id==='all'&&!visitor?'<span class="count">'+items.length+'</span>':'')+'</button>').join('')
  $('sort-label').textContent=options[state.sort]
  const budgetLabel=budget?'До '+cost({price:budget.limit,currency:budget.currency}):'Бюджет'
  $('budget-label').textContent=budgetLabel
  $('budget').setAttribute('aria-label',budget?'Бюджет · '+budgetLabel:'Бюджет')
  $('budget').classList.toggle('on',!!budget)
  $('budget').hidden=!budget&&!items.some(i=>i.price)
  alignTab()
  const term=query.value.trim().toLocaleLowerCase('uk')
  const filtered=sorted(items.filter(i=>(filter==='all'||i[filter])&&
    (!budget||i.price&&(i.currency||'UAH')===budget.currency&&Number(i.price)<=budget.limit)&&
    [i.title,i.size,i.color,i.note,hostOf(i.url)].join(' ').toLocaleLowerCase('uk').includes(term)))
  $('collection').className=state.view
  $('collection').innerHTML=filtered.map(cardHTML).join('')
  arriving=pulsing=''
  document.querySelectorAll('.views button').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.act===state.view))
  $('samples').hidden=!!visitor||!filtered.some(p=>p.demo)
  $('empty').hidden=!!filtered.length
  if(!filtered.length){
    const [symbol,head,text,act,label]=budget?['coins','У межах бюджету нічого не знайдено','Зміни суму або переглянь усі ціни.','clear-budget','Скинути бюджет']:
      term?['search','Нічого не знайдено','Спробуй іншу назву або магазин.','reset-search','Очистити пошук']:
      filter==='fav'?['heart','В обраному поки порожньо',visitor?'Переглянь інші ідеї для подарунка.':'Натисни на сердечко біля бажаного подарунка.','all','Усі бажання']:
      filter==='done'?['done','Тут будуть здійснені бажання','Відкрий картку й познач подарунок як отриманий.','all','Усі бажання']:
      ['gift','Додай перше бажання','Скопіюй посилання на товар з магазину й встав його в поле вище.','focus','Додати бажання']
    $('empty').innerHTML=icon(symbol)+'<h2>'+head+'</h2><p>'+text+'</p><button class="secondary" data-act="'+act+'">'+label+'</button>'
  }
}
function update(){render();if(!visitor)persist()}
function changeTab(id='all'){
  budget=null;filter=id;query.value='';$('searchbox').hidden=true;$('search-toggle').classList.remove('on')
}
function clearInput(){link.value='';$('link-error').textContent='';document.querySelector('.clear').hidden=true}
function closeMenu(){
  if(anchor)anchor.setAttribute('aria-expanded','false')
  anchor=null;menu.hidden=true
}
function menuButton(action,label,symbol='',value='',extra='',cls=''){
  return '<button data-act="'+action+'" class="'+cls+'" data-val="'+esc(value)+'">'+(symbol?icon(symbol,18):'')+'<span>'+esc(label)+'</span>'+extra+'</button>'
}
function openMenu(el,html){
  if(el===anchor)return closeMenu()
  closeMenu();anchor=el;el.setAttribute('aria-expanded','true')
  menu.innerHTML=html;menu.hidden=false
  positionMenu(el)
}
function positionMenu(el){
  const r=el.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight
  menu.style.left=Math.min(innerWidth-w-10,Math.max(10,r.right-w))+'px'
  menu.style.top=(innerHeight-r.bottom>h+12?r.bottom+7:Math.max(8,r.top-h-6))+'px'
}
function stopJob(){job?.abort();job=null}
function openPanel(title,html,autofocus){
  closeMenu()
  panel.innerHTML='<div class="dialog-top"><h2 id="dialog-name">'+esc(title)+'</h2><button class="close" data-act="close" aria-label="Закрити">'+icon('x')+'</button></div>'+html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  if(autofocus)$(autofocus)?.focus()
}
function close(){stopJob();dialog.close()}
const action=(act,label,cls='secondary',sym='',val='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" data-val="'+esc(val)+'">'+(sym?icon(sym,18):'')+esc(label)+'</button>'
function confirmAction(title,text,act,label,val=''){
  openPanel(title,'<p class="dialog-info">'+esc(text)+'</p><div class="actions">'+action('close','Скасувати')+action(act,label,'danger','',val)+'</div>')
}
function field(label,id,value='',max=160,extra=''){
  return '<label class="field">'+label+'<input autocomplete="off" id="'+id+'" maxlength="'+max+'" value="'+esc(value)+'" '+extra+'></label>'
}
function nameForm(create){
  openPanel(create?'Новий вішліст':'Назва вішліста','<form id="nameform" data-create="'+create+'">'+field('Назва','newname',create?'':list().name,44,'required placeholder="Наприклад, На день народження"')+
    '<div class="actions">'+action('close','Скасувати')+'<button class="primary">'+(create?'Створити':'Зберегти')+'</button></div></form>'+
    (!create && state.lists.length>1?'<div class="center" style="margin-top:18px">'+action('delete-list','Видалити вішліст','red','remove')+'</div>':''),'newname')
  $('newname').select()
}
function settingsForm(){
  openPanel('Параметри','<form id="settings">'+field('Твоє ім’я','person',state.name,45,'placeholder="Необов’язково"')+
  '<label class="check"><input id="permit" type="checkbox" '+(state.allow?'checked':'')+'>Дозволити імпорт через Microlink</label><p class="hint">Якщо магазин не надає всі дані напряму, Wishly може передати адресу публічної сторінки товару сервісу Microlink. Нотатки та списки залишаються у браузері.</p>'+
  '<p class="bubble">Бажання збережено в цьому браузері. Після очищення даних сайту вони можуть зникнути.</p>'+
  '<div class="actions">'+action('close','Скасувати')+'<button class="primary">Зберегти</button></div></form>')
}
function info(p,duplicate=false){
  openPanel(duplicate?'Уже у вішлісті':'Бажання','<div class="dialog-info">'+visual(p)+'<h2>'+esc(p.title)+'</h2><div class="domain">'+icon('store')+esc(hostOf(p.url))+'</div>'+price(p)+
  variantHTML(p)+(p.note?'<p class="note">'+esc(p.note)+'</p>':'')+(p.description?'<details><summary>Опис товару</summary><p>'+esc(p.description)+'</p></details>':'')+
  (p.demo?'<p class="hint" style="margin-top:12px">Це приклад. Актуальну ціну перевіряй у магазині.</p>':'')+
  '<div class="actions"><a target="_blank" rel="noopener noreferrer" href="'+esc(shopURL(p.url))+'" class="btn primary single">'+icon('store',19)+'Відкрити магазин</a>'+
  (visitor?'':action('edit','Редагувати','secondary','pen',p.id)+action('done',p.done?'Повернути':'Здійснено','secondary',p.done?'refresh':'done',p.id))+'</div></div>')
}
const siteBase='https://yeah-or.github.io/wishly/'
const bookmarksKey='wishly.friends.v1'
// Public labels only group versions of a bookmark. They never grant edit access.
function publicListKey(){
  const storageKey='wishly.link.v1.'+state.list
  try{
    const saved=localStorage.getItem(storageKey)
    if(saved&&/^[a-z0-9]{16}$/.test(saved))return saved
  }catch{}
  const key=uid().replaceAll('-','').slice(0,16)
  try{localStorage.setItem(storageKey,key)}catch{}
  return key
}
function wishHash(raw){
  try{
    const address=new URL(raw.trim(),siteBase)
    if((address.origin+address.pathname===siteBase || address.origin+address.pathname===window.location?.origin+window.location?.pathname)
      && address.hash.startsWith('#w/'))return address.hash
  }catch{}
  return ''
}
function bookmarks(){
  try{
    const entries=JSON.parse(localStorage.getItem(bookmarksKey))
    if(Array.isArray(entries))return entries.filter(b=>typeof b?.hash==='string'&&b.hash.startsWith('#w/')&&typeof b.name==='string')
  }catch{}
  return []
}
function saveBookmarks(entries){
  try{
    localStorage.setItem(bookmarksKey,JSON.stringify(entries))
    $('friends-button').hidden=!entries.length
    return true
  }
  catch{toast('Браузер не зберіг закладку. Перевір вільне місце або скопіюй адресу.');return false}
}
function sameBookmark(b){
  return b.hash===visitor.hash || (visitor.publicKey && b.publicKey===visitor.publicKey)
}
function bookmarkButton(){
  const entry=bookmarks().find(sameBookmark)
  const saved=entry?.hash===visitor.hash
  $('guest-actions').innerHTML=action('bookmark',saved?'Збережено у друзях':entry?'Оновити у друзях':'Зберегти у друзях',saved?'secondary':'primary',saved?'check':'bookmark')
}
function toggleBookmark(){
  if(!visitor?.hash)return
  const entries=bookmarks(),remaining=entries.filter(b=>!sameBookmark(b))
  const adding=!entries.some(b=>b.hash===visitor.hash)
  if(adding)remaining.unshift({hash:visitor.hash,publicKey:visitor.publicKey,name:visitor.name,owner:visitor.owner,count:visitor.items.length})
  if(!saveBookmarks(remaining))return
  bookmarkButton()
  toast(adding?'Збережено в розділі «Вішлісти друзів»':'Прибрано зі збережених')
}
function friends(){
  const entries=bookmarks()
  const rows=entries.map((b,i)=>'<div class="friend">'+
    '<button data-act="visit" data-val="'+i+'">'+icon('bookmark')+'<span>'+esc(b.owner||b.name)+
    '<small>'+esc((b.owner?b.name+' · ':'')+'Бажань — '+b.count)+'</small></span></button>'+
    '<button data-act="forget" data-val="'+i+'" aria-label="Прибрати зі збережених — '+esc(b.name)+'">'+icon('x',18)+'</button></div>').join('')
  openPanel('Вішлісти друзів','<p class="hint">Відкрий посилання друга й натисни «Зберегти у друзях». Закладки залишаться в цьому браузері.</p>'+
    '<form id="visitform">'+field('Посилання на вішліст','friend-url','',61000,'placeholder="https://yeah-or.github.io/wishly/#w/…" required inputmode="url"')+
    '<p role="alert" id="friend-error" class="red"></p><button class="primary">Відкрити</button></form>'+rows)
}
let routeNumber=0,ownerPreferences
async function route(){
  const step=++routeNumber,hash=window.location?.hash
  if(!hash && !visitor){render();return}
  stopJob()
  if(dialog.open)close()
  closeMenu();changeTab();clearInput()
  $('toast').hidden=true;undoAction=null
  menu.innerHTML='';panel.innerHTML=''
  window.scrollTo?.(0,0)
  if(!hash){
    visitor=null
    Object.assign(state,ownerPreferences)
    document.documentElement.dataset.mode='owner'
    $('wishes').hidden=false
    render()
    return
  }
  if(!visitor)ownerPreferences={view:state.view,sort:state.sort}
  visitor={items:[]}
  state.sort='new'
  document.documentElement.dataset.mode='guest'
  $('wishes').hidden=true
  $('collection').innerHTML=''
  displayCover({name:'',items:[]})
  $('title').textContent='Відкриваємо список…'
  document.title='Вішліст — Wishly'
  $('guest-hint').textContent=''
  $('guest-actions').innerHTML=''
  try{
    const decoded=await decodeShare(hash)
    if(step!==routeNumber)return
    visitor={...decoded,hash}
    bookmarkButton()
    $('wishes').hidden=false
    render()
  }catch(error){
    if(step!==routeNumber)return
    $('title').textContent='Не вдалося відкрити вішліст'
    $('guest-hint').textContent=error.code==='unsupported'?'Відкрий посилання в оновленому браузері.':'Можливо, посилання скопійовано не повністю. Попроси надіслати його ще раз.'
    $('guest-actions').innerHTML=action('home','До свого вішліста','primary','layers')
  }
}
function visit(hash){
  if(dialog.open)close()
  if(hash)window.location.hash=hash
  else{
    const url=new URL(window.location.href)
    url.hash=''
    window.history.pushState(null,'',url.href)
    route()
  }
}
function share(){
  const products=list().items.filter(p=>!p.done).sort((a,b)=>b.created-a.created)
  if(!products.length)return openPanel('Поділитися вішлістом','<p class="hint">Додай хоча б одне нездійснене бажання, щоб поділитися списком.</p><div class="actions">'+action('focus','Додати бажання','primary','plus')+'</div>')
  const name=list().name,publicKey=publicListKey(),cover=normalizeCover(list().cover)
  const message=(owner,items)=>[name+(owner?' · '+owner:''),occasionLabel(cover),cover.message].filter(Boolean).join('\n')+'\n\n'+sorted(items).map(p=>[
    (p.fav?'♡ ':'')+p.title+(cost(p)?' — '+cost(p):''),
    ...variantLabels(p),p.note,shareAddress(p.url)
  ].filter(Boolean).join('\n')).join('\n\n')
  openPanel('Поділитися вішлістом','<p class="hint">За посиланням усі зможуть переглянути «'+esc(name)+'». Здійснені бажання та інші списки приховано.</p>'+
    (products.some(p=>p.demo)?'<p class="bubble">У добірці є приклади товарів. '+action('clear-demo','Прибрати приклади','textlink')+'</p>':'')+
    field('Твоє ім’я для друзів','share-owner',state.name,45,'placeholder="Необов’язково"')+
    (cover.avatar?'<label class="check"><input type="checkbox" id="share-avatar" checked>Додати фото профілю до посилання</label>':'')+
    (cover.message?'<p class="hint share-note">Друзі побачать твоє повідомлення на обкладинці.</p>':'')+
    (products.some(p=>p.note)?'<label class="check"><input type="checkbox" id="share-notes" checked>Показати нотатки до подарунків</label>':'')+
    '<div class="link-box"><div id="share-status" role="status" class="hint"></div><div id="link-ready" hidden>'+
    '<input id="share-url" aria-label="Посилання на вішліст" readonly>'+
    '<div class="actions">'+action('copy-link','Копіювати посилання','primary','copy')+
    (navigator.share?action('send-link','Надіслати','secondary','share'):'')+'</div>'+
    '<a class="btn preview-link" id="preview-link" target="_blank" rel="noopener noreferrer">'+icon('eye',18)+'Як бачать друзі</a></div></div>'+
    '<p class="hint">Це копія списку на момент створення посилання. Після змін надішли нове посилання.</p>'+
    '<details><summary>Поділитися текстом</summary><textarea class="sharetext" id="sharetext" aria-label="Повідомлення для друзів">'+esc(message(state.name,products))+'</textarea>'+
    '<div class="actions">'+action('copy','Копіювати текст','secondary','copy')+(navigator.share?action('send','Надіслати','secondary','share'):'')+'</div></details><p id="copy-message" class="hint"></p>')
  const ownerInput=$('share-owner'),notes=$('share-notes'),ready=$('link-ready'),status=$('share-status')
  let revision=0
  async function prepare(){
    const current=++revision
    const owner=ownerInput.value.trim()
    const items=notes&&!notes.checked?products.map(p=>({...p,note:''})):products
    $('sharetext').value=message(owner,items)
    ready.hidden=true
    $('share-url').value=''
    status.textContent='Готуємо посилання…'
    try{
      const withPhoto=cover.avatar && $('share-avatar').checked
      const hash=await encodeShare({name,owner,items,publicKey,cover:{...cover,avatar:withPhoto?cover.avatar:''}})
      if(current!==revision||!dialog.open||ownerInput!==$('share-owner'))return
      $('share-url').value=siteBase+hash
      $('preview-link').href=window.location.hostname==='127.0.0.1'?window.location.origin+window.location.pathname+hash:siteBase+hash
      ready.hidden=false
      status.textContent=hash.length>2000?'Довге посилання може обрізатися в месенджері. '+(withPhoto?'Щоб скоротити його, вимкни фото профілю.':'Перевір його після надсилання.'):''
    }catch(error){
      if(current!==revision)return
      status.textContent=error.code==='too-large'?'Список завеликий для посилання. Поділися текстом або розділи бажання на кілька списків.':
        error.code==='unsafe-url'?'Перевір посилання на товари. У вішлісті є приватна або недійсна адреса.':'Не вдалося створити посилання. Перевір дані товарів або поділися текстом.'
    }
  }
  $('share-url').onclick=()=>{$('share-url').select()}
  ownerInput.oninput=prepare
  if(cover.avatar)$('share-avatar').onchange=prepare
  if(notes)notes.onchange=prepare
  return prepare()
}
async function copyShare(system,asLink=false){
  const target=$(asLink?'share-url':'sharetext')
  if(!target.value)return
  try{
    if(system){await navigator.share(asLink?{url:target.value}:{text:target.value});return}
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(target.value)
    else {target.select();if(!document.execCommand('copy'))throw new Error('copy')}
    if(!dialog.open||target!==$(asLink?'share-url':'sharetext'))return
    const copied=asLink?'Посилання скопійовано':'Список скопійовано'
    const button=panel.querySelector(asLink?'[data-act="copy-link"]':'[data-act="copy"]')
    const original=button.innerHTML
    button.innerHTML=icon('check',19)+(asLink?'Скопійовано':'Текст скопійовано')
    button.classList.add('copied')
    button.disabled=true
    $('copy-message').textContent=copied
    setTimeout(()=>{
      button.innerHTML=original
      button.classList.remove('copied')
      button.disabled=false
      if(panel.contains(button))$('copy-message').textContent=''
    },1400)
  }catch(err){
    if(err.name==='AbortError')return
    target.focus();target.select()
    $('copy-message').textContent='Скопіюй виділений текст через меню браузера.'
  }
}
function editor(item,message=''){
  stopJob()
  draft={...item}
  const current=draft.currency || 'UAH'
  const curList=[...new Set([...Object.keys(currencies),'CHF','AUD','TRY','CNY','RON','SEK','DKK','NOK',current])]
  const opts=curList.map(c=>'<option '+(c===current?'selected':'')+' value="'+esc(c)+'">'+esc(c)+'</option>').join('')
  const selectors=state.lists.map(l=>'<option value="'+esc(l.id)+'" '+(l.id===state.list?'selected':'')+'>'+esc(l.name)+'</option>').join('')
  const sample=draft.image?.startsWith('sample:')
  openPanel(item.id?'Редагувати бажання':'Нове бажання',
  '<form id="editor"><div class="editor-intro"><div id="preview">'+visual(draft)+'</div><div><strong id="host">'+esc(hostOf(draft.url))+'</strong>'+
  '<p id="image-hint">'+(draft.image?'':'Можна додати фото за посиланням.')+'</p>'+
  action('refresh','Зчитати ще раз','textlink','refresh')+'</div></div>'+
  (message?'<p class="warning">'+esc(message)+'</p>':'')+
  field('Назва товару','product',draft.title||'',180,'placeholder="Назва товару" required')+
  '<div class="pair">'+field('Ціна','amount',draft.price||'',20,'placeholder="Не вказано" inputmode="decimal"')+
  '<label class="field currency">Валюта<select id="currency">'+opts+'</select></label></div>'+
  '<div class="pair variant-fields">'+
  field('Розмір','size',draft.size,48,'placeholder="M, EU 42…" aria-describedby="variant-help"')+
  field('Колір','color',draft.color,80,'placeholder="Графітовий" aria-describedby="variant-help"')+'</div>'+
  '<p id="variant-help">Необов’язково. Вкажи те, що важливо для вибору подарунка.</p>'+
  (state.lists.length>1?'<label class="field">Вішліст<select id="destination">'+selectors+'</select></label>':'')+
  '<label class="field">Нотатка<textarea id="note" maxlength="500" rows="2" placeholder="Інші побажання до подарунка">'+esc(draft.note||'')+'</textarea></label>'+
  '<details id="address" '+(!draft.image?'open':'')+'><summary>Посилання на товар, фото й опис</summary>'+
  field('Сторінка товару','source',draft.url,3000,'inputmode="url" required')+
  field('Фото товару','photo',sample?'':draft.image,3000,'inputmode="url" placeholder="'+(sample?'Залиш порожнім, щоб зберегти фото':'https://…')+'"')+
  '<label class="field">Опис<textarea id="desc" maxlength="1200" rows="3">'+esc(draft.description||'')+'</textarea></label></details>'+
  '<label class="check"><input id="favorite" type="checkbox" '+(item.fav?'checked':'')+'> Додати в обране</label>'+
  '<p role="alert" class="red" id="formerror"></p><div class="actions">'+action('close','Скасувати')+'<button class="primary">'+(draft.id?'Зберегти':'До вішліста')+'</button></div></form>',
  !item.title?'product':'')
  $('photo').onchange=()=>{
    const image=shopURL($('photo').value)||(sample?draft.image:'')
    $('preview').innerHTML=visual({image,title:$('product').value})
    $('image-hint').textContent=image?'':'Можна додати фото за посиланням.'
  }
  $('source').oninput=()=>{$('host').textContent=hostOf(shopURL($('source').value))}
}
function readEditor(){
  return {...draft,url:shopURL($('source').value),title:$('product').value.trim(),
    size:$('size').value.trim(),color:$('color').value.trim(),
    image:shopURL($('photo').value)||(!($('photo').value.trim()) && draft.image?.startsWith('sample:')?draft.image:''),
    description:$('desc').value.trim(),note:$('note').value.trim(),price:normalizePrice($('amount').value),currency:$('currency').value,fav:$('favorite').checked}
}
function issue(id,msg){
  if($(id).closest('details'))$('address').open=true
  $(id).focus()
  $('formerror').textContent=msg
}
function saveProduct(){
  const item=readEditor()
  if(!item.title)return issue('product','Вкажи назву товару.')
  if(!item.url)return issue('source','Перевір посилання на публічну сторінку товару.')
  if($('photo').value.trim()&&!item.image)return issue('photo','Перевір посилання на фото.')
  if($('amount').value.trim() && (!item.price || !/^[0-9 ,.'’\u00a0\u202f]+$/.test($('amount').value.trim())))return issue('amount','Введи ціну числом, наприклад 1 299,99.')
  const destination=$('destination')?.value || state.list
  const target=state.lists.find(l=>l.id===destination)
  const dup=target.items.find(p=>p.url===item.url && p.id!==item.id && !p.demo)
  if(dup)return issue('source','Цей товар уже є у вибраному вішлісті.')
  const editing=!!item.id
  if(editing)list().items=list().items.filter(p=>p.id!==item.id)
  // Sample cards are onboarding only. Never mix them silently with real wishes.
  if(!draft.demo)target.items=target.items.filter(p=>!p.demo)
  else target.items=target.items.filter(p=>p.url!==item.url || !p.demo)
  target.items.unshift({...item,id:item.id||uid(),created:item.created||Date.now(),demo:false,done:!!item.done})
  if(!editing)arriving=target.items[0].id
  state.list=target.id
  close();changeTab();clearInput();update()
  if(!saveFailed)toast(editing?'Зміни збережено':'Бажання додано')
}
function pickFields(first,extra){
  const result={}
  for(const key of ['title','price','currency','image','description','store'])result[key]=first?.[key]||extra?.[key]||''
  return result
}
function makeDraft(base,found,note=''){
  const p={...base,...pickFields(found,base)}
  if(!p.title)p.title=guessTitle(base.url)
  if(!p.currency)p.currency='UAH'
  if(!note && !found.title && !found.image && !found.price)note='Магазин не надав даних. Перевір назву з адреси та доповни картку.'
  else if(!note && (!p.image || !p.price || !found.title))note='Частину даних не знайдено. Перевір картку перед збереженням.'
  else if(!note && !found.currency && found.price)note='Магазин не вказав валюту. Перевір обрану валюту.'
  editor(p,note)
}
let awaiting
function offerLookup(base,partial) {
  stopJob();awaiting={base,partial}
  openPanel('Заповнити за посиланням?',
    '<div class="editor-intro">'+icon('link',25)+'<strong>'+esc(hostOf(base.url))+'</strong></div>'+
    '<p>Магазин не віддав усі дані напряму. Для автозаповнення Wishly може передати публічну адресу товару сервісу <a href="https://microlink.io/" target="_blank" rel="noopener noreferrer">Microlink</a>.</p>'+
    '<label class="check"><input type="checkbox" id="remember" checked> Запам’ятати дозвіл для наступних товарів</label>'+
    '<div class="actions">'+action('manual','Заповнити самому')+action('allow','Знайти дані','primary')+'</div>')
}
async function lookup(base,viaService=false,partial={}){
  stopJob()
  const url=publicProduct(base.url)
  if(!url)return editor(base,'Схоже, це приватна адреса. Для автоматичного імпорту потрібна публічна сторінка товару.')
  const controller=new AbortController()
  job=controller;awaiting={base,partial}
  const timeout=setTimeout(()=>controller.abort(),viaService?15500:browserOnly?4200:11200)
  openPanel('Шукаємо товар','<span class="spinner"></span><p class="center"><b>'+esc(hostOf(url))+'</b></p><p class="hint center">'+(viaService?'Читаємо дані через Microlink…':'Перевіряємо назву, фото та ціну…')+'</p><div class="actions">'+action('manual','Заповнити самостійно')+'</div>')
  let found={},error=''
  try{
    found=viaService?await previewByURL(url,controller.signal):await readDirect(url,browserOnly,controller.signal)
    if(found.image)found.image=shopURL(found.image)
  }catch(e){error=e.message}
  finally{clearTimeout(timeout)}
  if(job!==controller || !dialog.open)return
  job=null
  if(!viaService && (!found.title || !found.price || !found.image)){
    if(state.allow)return lookup(base,true,found)
    return offerLookup(base,found)
  }
  const combined=pickFields(partial,found)
  if(!combined.title && !combined.image && !combined.price){
    const cache=examples.find(e=>e.url===base.url)
    if(cache)return editor({...base,...pickFields(cache,base)},'Магазин не відповів. Використано збережений приклад. Перевір актуальну ціну.')
  }
  const reason=error==='limit'?'Вичерпано ліміт сервісу. Доповни картку вручну або спробуй пізніше.':error?'Не вдалося прочитати сторінку. Перевір назву й доповни картку вручну.':''
  makeDraft(base,combined,reason)
}
function startAdd(){
  if(visitor)return
  const hash=wishHash(link.value)
  if(hash)return visit(hash)
  const url=shopURL(link.value)
  if(!url){
    link.focus()
    $('link-error').textContent=link.value.trim()?'Встав коректне посилання на сторінку товару.':'Спочатку встав посилання на товар.'
    return
  }
  $('link-error').textContent=''
  const existing=list().items.find(p=>p.url===url)
  if(existing && !existing.demo)return info(existing,true)
  lookup({url})
}
let pasteScheduled=false
link.addEventListener('paste',()=>{pasteScheduled=true;setTimeout(()=>{
  if(pasteScheduled && !dialog.open && (wishHash(link.value)||shopURL(link.value)))startAdd()
  pasteScheduled=false
},0)})
link.oninput=()=>{$('link-error').textContent='';document.querySelector('.clear').hidden=!link.value}
query.oninput=()=>render()
dialog.addEventListener('cancel',stopJob)
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}})
document.addEventListener('submit',e=>{
  e.preventDefault()
  if(e.target.id==='budget-form')return setBudget(Number($('limit').value),$('unit').value)
  if(visitor)return
  switch(e.target.id){
    case 'visitform':{
      const hash=wishHash($('friend-url').value)
      if(hash)visit(hash)
      else $('friend-error').textContent='Встав повне посилання на вішліст Wishly.'
      break
    }
    case 'add':pasteScheduled=false;startAdd();break
    case 'editor':saveProduct();break
    case 'nameform':{
      const name=$('newname').value.trim()
      if(!name)return $('newname').focus()
      if(e.target.dataset.create==='true'){
        const id=uid()
        state.lists.push({id,name,items:[]});state.list=id;changeTab();clearInput()
      }else list().name=name
      close();update();break
    }
    case 'settings':{
      state.allow=$('permit').checked;state.name=$('person').value.trim();close();update();break
    }
  }
})
function removeItems(test,msg){
  const target=list(),removed=target.items.filter(test)
  target.items=target.items.filter(p=>!test(p))
  close();update()
  if(!saveFailed)toast(msg,()=>{
    if(state.lists.includes(target))target.items.push(...removed.filter(p=>!target.items.some(x=>x.url===p.url)))
    update()
  })
}
function toggleItem(p,type){
  p[type]=!p[type]
  if(p.demo)p.demo=false
  if(type==='fav')pulsing=p.id
  close();update()
  if(type==='fav')document.querySelector('.pulse')?.focus({preventScroll:true})
  if(type==='done'&&p.done)celebrate()
  if(type==='done'&&!saveFailed)toast(p.done?'Бажання здійснено!':'Бажання повернуто',()=>{p.done=!p.done;update()})
}
function celebrate(){
  if(!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches)return
  const burst=document.createElement('div')
  burst.setAttribute('aria-hidden','true')
  burst.className='celebrate'
  burst.innerHTML='<svg width="106" height="70" viewBox="0 0 106 70" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round">'+
    '<path d="M51 32C43 4 2-1 11 21Q17 34 51 32Q38 36 19 59"/>'+
    '<path d="M55 32C63 4 104-1 95 21Q89 34 55 32Q68 36 87 59"/>'+
    '<rect x="46" y="25" width="14" height="15" rx="4" fill="currentColor" stroke="none"/></svg>'
  for(let i=0;i<28;i++){
    const bit=document.createElement('i')
    const theta=Math.PI*2*i/28, radius=60+Math.random()*115
    bit.style.cssText='--dx:'+Math.cos(theta)*radius+'px;--dy:'+(Math.sin(theta)*radius-20)+'px;--delay:'+Math.random()*120+'ms'
    burst.append(bit)
  }
  document.body.append(burst)
  setTimeout(()=>burst.remove(),1150)
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]')
  if(!el){if(!menu.contains(e.target))closeMenu();return}
  const act=el.dataset.act, val=el.dataset.val, id=val||el.closest('.card')?.dataset.id
  if(visitor){
    if(act==='home')return visit('')
    if(!visitor.hash||!['bookmark','info','close','sort','set-sort','rows','grid','search','reset-search','all','filter','budget','budget-limit','clear-budget'].includes(act))return
  }
  const p=find(id)
  if(!['lists','sort','more','profile','budget'].includes(act))closeMenu()
  switch(act){
    case 'home':changeTab();state.list=state.lists[0].id;clearInput();update();window.scrollTo(0,0);break
    case 'reset-link':clearInput();link.focus();break
    case 'close':close();break
    case 'undo':$('toast').hidden=true;undoAction?.();undoAction=null;break
    case 'lists':openMenu(el,state.lists.map(l=>menuButton('switch',l.name,'layers',l.id,'<small>'+l.items.length+'</small>',state.list===l.id?'chosen':'')).join('')+'<hr>'+menuButton('new-list','Новий вішліст','plus')+menuButton('friends','Вішлісти друзів','bookmark'));break
    case 'bookmark':toggleBookmark();break
    case 'friends':friends();break
    case 'visit':{
      const entry=bookmarks()[Number(val)]
      if(entry)visit(entry.hash)
      break
    }
    case 'forget':if(saveBookmarks(bookmarks().filter((_,i)=>i!==Number(val))))friends();break
    case 'switch':state.list=id;changeTab();clearInput();update();break
    case 'new-list':nameForm(true);break
    case 'rename':nameForm(false);break
    case 'design':openCoverEditor({list:list(),openPanel,close,esc,icon,onSave:values=>{
      Object.assign(list(),values)
      update()
      if(!saveFailed)toast('Оформлення збережено')
    }});break
    case 'delete-list':confirmAction('Видалити вішліст?','«'+list().name+'» і всі його бажання буде видалено.','confirm-list','Видалити',list().id);break
    case 'confirm-list':
      if(state.lists.length>1){state.lists=state.lists.filter(l=>l.id!==id);state.list=state.lists[0].id;changeTab();clearInput();close();update()}
      break
    case 'clear-demo':removeItems(p=>!!p.demo,'Приклади прибрано');break
    case 'profile':openMenu(el,menuButton('settings','Параметри','settings')+menuButton('new-list','Новий вішліст','plus')+
      (list().items.some(p=>p.demo)?menuButton('clear-demo','Прибрати приклади','remove'):'')+
      '<hr>'+menuButton('share','Поділитися списком','share'));break
    case 'settings':settingsForm();break
    case 'share':share();break
    case 'copy-link':copyShare(false,true);break
    case 'send-link':copyShare(true,true);break
    case 'copy':copyShare(false);break
    case 'send':copyShare(true);break
    case 'search':{
      const visible=$('searchbox').hidden;$('searchbox').hidden=!visible
      $('search-toggle').classList.toggle('on',visible)
      if(visible)query.focus();else{query.value='';render()}
      break
    }
    case 'reset-search':query.value='';query.focus();render();break
    case 'budget':budgetMenu(el);break
    case 'budget-limit':setBudget(Number(val),$('unit').value);break
    case 'clear-budget':setBudget(0);break
    case 'filter':filter=val;render();document.querySelector('[data-act="filter"][aria-pressed=true]')?.focus({preventScroll:true});break
    case 'all':changeTab();render();break
    case 'focus':close();link.focus();break
    case 'rows':case 'grid':state.view=act;update();break
    case 'sort':openMenu(el,Object.entries(options).map(([key,title])=>menuButton('set-sort',title,'',key,key===state.sort?icon('check',17):'',key===state.sort?'chosen':'')).join(''));break
    case 'set-sort':state.sort=val;update();break
    case 'fav':if(p)toggleItem(p,'fav');break
    case 'done':if(p)toggleItem(p,'done');break
    case 'info':if(p)info(p);break
    case 'more':
      if(p)openMenu(el,menuButton('info','Переглянути','eye',id)+menuButton('edit','Редагувати','pen',id)+menuButton('done',p.done?'Повернути у список':'Здійснено',p.done?'refresh':'done',id)+'<hr>'+menuButton('delete','Видалити','remove',id,'','red'))
      break
    case 'delete':if(p)confirmAction('Видалити бажання?',p.title,'confirm-delete','Видалити',id);break
    case 'confirm-delete':removeItems(item=>item.id===id,'Бажання видалено');break
    case 'edit':if(p)editor(p);break
    case 'refresh':{
      const base=readEditor()
      if(!base.url)return issue('source','Перевір адресу товару.')
      lookup(base);break
    }
    case 'manual':stopJob();makeDraft(awaiting.base,awaiting.partial,'Перевір назву та заповни дані, яких бракує.');break
    case 'allow':
      if($('remember').checked){state.allow=true;persist()}
      lookup(awaiting.base,true,awaiting.partial);break
  }
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!dialog.open){
    if(anchor){anchor.focus();closeMenu()}
    else if(!$('searchbox').hidden)$('search-toggle').click()
  }
})
window.addEventListener('resize',()=>{closeMenu();alignTab()})
document.fonts?.ready.then(alignTab)
window.addEventListener('scroll',closeMenu)
window.addEventListener('hashchange',route)
window.addEventListener('storage',event=>{
  if(event.key===bookmarksKey){
    $('friends-button').hidden=!bookmarks().length
    if(visitor?.hash)bookmarkButton()
  }
})
$('friends-button').hidden=!bookmarks().length
installPhotos()
route()
if(saveFailed&&!visitor)toast('Цей браузер може не зберегти зміни. Відкрий Wishly в окремій вкладці.')
