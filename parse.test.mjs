import test from 'node:test'
import assert from 'node:assert/strict'
import { parseProduct, normalizePrice, normalizeCurrency } from './parse.mjs'
const page = 'https://www.example.ua/ua/item/123?color=rose'
const parse = html => parseProduct(html, page)
const ld = value => '<script type="application/ld+json">' + JSON.stringify(value) + '</script>'

test('Localized prices preserve decimals and zero, invalid fields stay empty', () => {
  for (const [value, expected] of [
    [0,'0'],[null,''], [19.9,'19.9'], ['1 999,90 грн','1999.9'], ['1&#8239;249&nbsp;₴','1249'],
    ['€ 1.234,56','1234.56'], ['1,234.00 USD','1234'], ['1’999.50 CHF','1999.5'],
    ['1 055 554.09','1055554.09'], ['від 9 999 ₴','9999'], ['-20.5',''], ['0%',''], ['—',''], ['1.2.3','']
  ]) assert.equal(normalizePrice(value),expected, String(value))
  for (const [raw,code] of [['ГРН.','UAH'],['2 999 &#8372;', 'UAH'],['50 zł','PLN'],['usd','USD'],['$149.99','USD'],['€','EUR'],[null,''],['199.00',''],['49.99 UAH','UAH']]) assert.equal(normalizeCurrency(raw),code)
})

test('JSON-LD product overrides page metadata and chooses in-stock offer', () => {
  const result = parse('<meta property="og:title" content="Site">\n' + ld([{'@type':'Organization',name:'Company'}, {
    '@type':['http://schema.org/Product','Thing'], name:'Сумка &amp; гаманець', description:'<p>Шкіра &mdash; 100%</p>',
    image:[{contentUrl:'//cdn.example.ua/bag.jpg?x=1&amp;y=2'}],
    offers:[{price:100,availability:'https://schema.org/OutOfStock'}, {price:'3 209.00',priceCurrency:'UAH', availability:'https://schema.org/InStock'}]
  }]))
  assert.deepEqual(result,{title:'Сумка & гаманець',description:'Шкіра — 100%', image:'https://cdn.example.ua/bag.jpg?x=1&y=2',price:'3209',currency:'UAH',store:'example.ua'})
})

test('Graph references, selected variant and price specification', () => {
  const result = parse(ld({'@graph':[
    {'@type':'ProductGroup','@id':'#group', name:'Camera', image:'/img/camera.jpg', hasVariant:[{'@id':'#blue'},{'@id':'#pink'}]},
    {'@id':'#blue',name:'Blue',url:'?color=blue'},
    {'@id':'#pink',name:'Pink',url:page,offers:{'@id':'#offer'}},
    {'@id':'#offer','@type':'Offer',priceSpecification:{ price: '49.99',priceCurrency:'EUR' }}
  ]}))
  assert.equal(result.title,'Pink')
  assert.equal(result.image,'https://www.example.ua/img/camera.jpg')
  assert.equal(result.price,'49.99')
  assert.equal(result.currency,'EUR')
})

test('Aggregate offer, nested main entity and malformed scripts', () => {
  const data = parse('<script type="application/ld+json">broken</script>'+ld({'@type':'WebPage', mainEntity:{'@type':'Product',name:'Watch',offers:{'@type':'AggregateOffer', lowPrice:'299',highPrice:'399',priceCurrency:'USD'}}}))
  assert.equal(data.title,'Watch')
  assert.equal(data.price,'299')
  assert.equal(data.currency,'USD')
})

test('Open Graph supports different attribute order and quoting', () => {
  const data = parse(`<!-- <meta property="og:title" content="Not the item"> -->
    <script>const bad = '<meta name="og:title" content="Fake">'</script>
    <META content='Шампунь &quot;Мрія&quot;' property=og:title>
    <meta name="og:site_name" content="Крамниця">
    <meta property="og:image" content="../shampoo.jpg">
    <meta content="1 084,50" property="product:price:amount">
    <meta property="product:price:currency" content="UAH"/>
    <meta name=description content="400&#160;мл">`)
  assert.deepEqual(data,{title:'Шампунь "Мрія"', store:'Крамниця',image:'https://www.example.ua/ua/shampoo.jpg', price:'1084.5',currency:'UAH',description:'400 мл'})
})

test('Microdata and title fallback', () => {
  const data = parse(`<title>Shop</title><h1 itemprop="name"><span>Headphones</span> Max</h1>
    <img itemprop=image data-src="/image.png">
    <span itemprop="price">14 999 ₴</span><meta content="UAH" itemprop="priceCurrency">`)
  assert.equal(data.title,'Headphones Max')
  assert.equal(data.price,'14999')
  assert.equal(data.currency,'UAH')
  assert.equal(data.image,'https://www.example.ua/image.png')
  assert.equal(parse('<title>AirPods Max</title>').title,'AirPods Max')
})

test('Invalid pictures and blocked pages never turn into fake products', () => {
  assert.equal(parse('<meta property="og:image" content="javascript:alert(1)">').image,'')
  assert.equal(parse('<meta property="og:image" content="data:image/png;base64,evil">').image,'')
  for (const html of ['','<title>Just a moment...</title><h1>Site</h1>', '<h1>Access denied</h1>', '<title>Robot Check</title>']) {
    assert.deepEqual(parse(html),{title:'',price:'',currency:'',image:'',description:'',store:'example.ua'})
  }
})
