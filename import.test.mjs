import test from 'node:test'
import assert from 'node:assert/strict'
import {readPage} from './remote.mjs'
import {shopURL,publicProduct,guessTitle} from './common.mjs'
import {parsePreview,previewAddress,previewByURL,readDirect} from './browser-import.mjs'
import {isPublicIPv4} from './ip.mjs'
const url='https://shop.ua/ua/coffee-mug-rose?size=L'
const example={'@type':'Product',name:'Рожева чашка',image:'/files/cup.jpg',description:'Кераміка',offers:{price:'1 059,99',priceCurrency:'UAH'}}
const markup='<script type="application/ld+json">'+JSON.stringify(example)+'</script>'
const response=html=>new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}})
const product={title:'Рожева чашка',price:'1059.99',currency:'UAH',description:'Кераміка',image:'https://shop.ua/files/cup.jpg',store:'shop.ua'}
test('Clean tracking and fragments, retain actual size and color',()=>{
  assert.equal(shopURL(' shop.ua/ua/coffee-mug-rose?size=L&utm_source=newsletter#rose '),url+'#rose')
  assert.equal(publicProduct(url+'#rose'),url)
  assert.equal(guessTitle(url),'Coffee mug rose')
  assert.equal(guessTitle('https://shop.ua/product/1234'),'')
  for (const invalid of ['not a URL', 'https://127.0.0.1','http://localhost:4000','http://[::1]','javascript:alert(1)','https://user:secret@shop.ua','http://10.0.0.1/','https://foo.internal/path','https://shop.ua/account/1234','https://shop.ua/?token=secret'])assert.equal(publicProduct(invalid),'',invalid)
})
test('Local direct retrieval rejects private and special address ranges',()=>{
  for(const addr of ['127.0.0.1','169.254.169.254','192.168.0.2','10.1.2.3','172.31.0.1','0.0.0.0','100.64.0.2','ff02::1','192.0.2.22'])assert.equal(isPublicIPv4(addr),false,addr)
  assert.equal(isPublicIPv4('8.8.4.4'),true)
})
test('Server handles a redirect, fetches metadata without sending cookies or credentials',async()=>{
  let calls=0
  assert.deepEqual(await readPage(url,async(address,opts)=>{
    calls++
    assert.equal(opts.redirect,'manual')
    assert.ok(!opts.headers.Cookie)
    if(calls===1)return Response.redirect('https://shop.ua/p/mug')
    assert.equal(address,'https://shop.ua/p/mug')
    return response(markup)
  }),product)
  assert.equal(calls,2)
})
test('Redirect validation, non-HTML and store refusal',async()=>{
  await assert.rejects(readPage(url,async()=>Response.redirect('http://127.1/')),/url/)
  await assert.rejects(readPage(url,async()=>new Response('pdf',{headers:{'Content-Type':'application/pdf'}})),/store/)
  await assert.rejects(readPage(url,async()=>new Response('access denied',{status:403})),/store/)
  await assert.rejects(readPage(url,async()=>Response.redirect(url)),/redirect/)
})
test('Read a preview containing structured product, prioritizing offer over generic metadata',()=>{
  assert.deepEqual(parsePreview({structured:[JSON.stringify(example)],title:'Shop',amount:'88',image:{url:'https://shop.ua/logo.png'}},url),product)
  assert.deepEqual(parsePreview({title:'Just a moment...'},url),{})
  assert.deepEqual(parsePreview({title:'Чашка',image:{url:'https://cdn.shop.ua/cup.jpg'},amountText:'1 200 грн',description:'Мала чашка'},url),
    {...product,title:'Чашка',price:'1200',description:'Мала чашка',image:'https://cdn.shop.ua/cup.jpg'})
})
test('Browser CORS, same-origin endpoint, optional metadata service and throttling responses',async t=>{
  const fake=t.mock.method(globalThis,'fetch',async()=>response(markup))
  assert.deepEqual(await readDirect(url,true),product)
  assert.equal(fake.mock.calls[0].arguments[1].credentials,'omit')
  fake.mock.mockImplementation(async()=>Response.json(product))
  assert.deepEqual(await readDirect(url,false),product)
  assert.equal(fake.mock.calls[1].arguments[0],'/api/product')
  fake.mock.mockImplementation(async()=>Response.json({status:'success',data:{structured:[example]}}))
  assert.deepEqual(await previewByURL(url),product)
  assert.equal(new URL(previewAddress(url)).searchParams.get('url'),url)
  assert.equal(fake.mock.calls[2].arguments[1].credentials,'omit')
  fake.mock.mockImplementation(async()=>new Response('',{status:429}))
  await assert.rejects(previewByURL(url),/limit/)
})
test('Read current labeled prices when structured metadata is missing and ignore former prices',()=>{
  const heading='Portable speaker (Код товару: 12345)'
  const preview=parsePreview({heading,pageText:heading+' В наявності. Стара ціна 0 грн Ціна 8 999 грн Гарантія 24 місяці'},url)
  assert.equal(preview.title,'Portable speaker')
  assert.equal(preview.price,'8999')
  assert.equal(preview.currency,'UAH')
  assert.equal(parsePreview({heading,pageText:heading+' Стара ціна 7 499 грн'},url).price,'')
  assert.equal(parsePreview({heading,pageText:heading+' Original price $120 Price $79.90'},url).price,'79.9')
  assert.equal(parsePreview({heading,pageText:heading+' Безкоштовна доставка від 500 грн'},url).price,'')
})
