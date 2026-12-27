import {parseProduct, normalizePrice, normalizeCurrency, labeledPrice} from "./parse.mjs?v=2"
import {shopURL} from "./common.mjs"
// File version can use normal browser CORS first and an optional Microlink preview.
export function previewAddress(url) {
  const query = new URLSearchParams({
    url,
    'data.structured.selectorAll':'script[type="application/ld+json"]',
    'data.structured.attr':'text',
    'data.amount.selector':'meta[property="product:price:amount"],meta[property="og:price:amount"],[itemprop="price"][content]',
    'data.amount.attr':'content',
    'data.amountText.selector':'[itemprop="price"],[data-product-price],.product-price__big,.product-price__current,.price-new,.product__price,.product-price',
    'data.amountText.attr':'text',
    'data.currency.selector':'meta[property="product:price:currency"],meta[property="og:price:currency"],[itemprop="priceCurrency"][content]',
    'data.currency.attr':'content',
    'data.offerText.selector':'#block_price,.prod_price,.product-prices,.price-box,.product__prices,.product-price-block,.productPrice,.price-current,.price__current,.product-summary,.price_color',
    'data.offerText.attr':'text',
    'data.pageText.selector':'body',
    'data.pageText.attr':'text',
    'data.heading.selector':'h1',
    'data.heading.attr':'text'
  })
  return 'https://api.microlink.io/?'+query
}
export function parsePreview(data,url) {
  const blocks=(Array.isArray(data.structured)?data.structured:[data.structured]).slice(0,24)
  const html=blocks.filter(Boolean).map(x=>'<script type="application/ld+json">'+(typeof x==='string'?x:JSON.stringify(x))+'<'+ '/script>').join('')
  const product = parseProduct(html.slice(0,2000000),url)
  const use=v=>typeof v==='string'?v.trim():''
  const heading=use(data.heading)
  const title=String(product.title || heading || use(data.title)).replace(/\s*\((?:Код товар[ау]|Артикул|SKU)\s*:\s*[^)]{1,50}\)\s*$/iu,'').slice(0,180)
  if (/access denied|cloudflare|captcha|just a moment|attention required|security check|robot check|are you (?:a )?human|доступ заборонено|^403\b|^404\b|page not found|сторінку не знайдено/i.test(title)) return {}
  const offer = labeledPrice(data.pageText,heading)
  const box = labeledPrice(data.offerText || data.amountText)
  const amount = [data.amount, box.price, offer.price, data.amountText, data.offerText].find(v=>+normalizePrice(v)>0) || ''
  const currency = normalizeCurrency(data.currency) || normalizeCurrency(amount) || box.currency || offer.currency
  return {title, image:shopURL(product.image || data.image?.url || use(data.image)),
    price:product.price || normalizePrice(amount), currency:product.currency || currency,
    description:String(product.description || use(data.description)).slice(0,800), store:use(data.publisher) || product.store}
}
export async function previewByURL(url,signal) {
  const r=await fetch(previewAddress(url),{credentials:'omit',referrerPolicy:'no-referrer',signal})
  if(!r.ok) throw new Error(r.status===429?'limit':'preview')
  const result=await r.json()
  if(result.status!=='success' || !result.data) throw new Error('preview')
  return parsePreview(result.data,url)
}
export async function readDirect(url,standalone,signal) {
  if(standalone) {
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal,redirect:'error'})
    if(!response.ok || !response.body || !/html/i.test(response.headers.get('content-type')||'')) throw new Error('cors')
    let html=''
    const reader=response.body.getReader(), decoder=new TextDecoder()
    try {
      while(html.length<2500000){
        const chunk=await reader.read()
        if(chunk.done)break
        html+=decoder.decode(chunk.value,{stream:true})
      }
    } finally {reader.cancel().catch(()=>{})}
    return parseProduct(html,url)
  }
  const response=await fetch('/api/product',{method:'POST',headers:{'Content-Type':'application/json','X-Wishly':'1'},body:JSON.stringify({url}),signal})
  if(!response.ok) throw new Error('import')
  return response.json()
}
