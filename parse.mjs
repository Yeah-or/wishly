// No DOM or external requests. The same parser runs in a browser and on the server.
function entities(value) {
  const map = { amp:'&', quot:'"', apos:"'", lt:'<', gt:'>', nbsp:' ', thinsp:' ', ensp:' ', emsp:' ',
    ndash:'–', mdash:'—', hellip:'…', laquo:'«', raquo:'»', rsquo:'’', ldquo:'“', rdquo:'”', euro:'€', pound:'£', dollar:'$', yen:'¥' }
  return String(value ?? '').replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (part, key) => {
    if (key[0] !== '#') return map[key.toLowerCase()] ?? part
    const code = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1))
    return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : ' '
  })
}
function plain(value, limit = 240) {
  if (Array.isArray(value)) value = value[0]
  if (value && typeof value === 'object') value = value['@value']
  return typeof value === 'string' ? entities(value.slice(0, 6000)).replace(/<[^<>]{1,1000}>/g,' ').replace(/[\s\u200B-\u200F\uFEFF]+/g,' ').trim().slice(0, limit) : ''
}

export function normalizePrice(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  const input = entities(String(value).slice(0, 120)).replace(/[\u200B-\u200F]/g,'').trim()
  if (/[-−]\s*\d/.test(input) || /\d\s*%/.test(input)) return ''
  const match = input.match(/\d[\d\s.,'’]*/)
  if (!match) return ''
  let digits = match[0].replace(/[\s'’]/g, '').replace(/[.,]+$/, '')
  const last = Math.max(digits.lastIndexOf('.'), digits.lastIndexOf(','))
  const decimal = last >= 0 && digits.length - last <= 3
  const whole = decimal ? digits.slice(0, last) : digits
  if (!/^\d+$/.test(whole) && !/^\d{1,3}(?:[.,]\d{3})+$/.test(whole)) return ''
  digits = whole.replace(/[.,]/g,'') + (decimal ? '.' + digits.slice(last + 1) : '')
  return Number.isFinite(+digits) && +digits <= 1e12 ? String(+digits) : ''
}

export function normalizeCurrency(value) {
  if (typeof value !== 'string') return ''
  const s = entities(value.slice(0, 120)).toUpperCase().trim()
  if (s === 'ГРН' || /₴|ГРН|ГРИВ[НЕ]/.test(s)) return 'UAH'
  if (/ЗЛОТ|ZŁ/.test(s)) return 'PLN'
  if (/ЄВРО|ЕВРО|€/.test(s)) return 'EUR'
  if (/ДОЛАР|ДОЛЛАР|US\$/.test(s)) return 'USD'
  if (/РУБ|₽/.test(s)) return 'RUB'
  if (s === 'CAD' || /CA?\$/.test(s)) return 'CAD'
  if (/A(U)?\$/.test(s)) return 'AUD'
  if (/^[A-Z]{3}$/.test(s)) return s
  const code = s.match(/(?:^|[^A-Z])(UAH|USD|EUR|GBP|PLN|CAD|AUD|CHF|SEK|NOK|DKK|JPY|CNY|CZK|RON|HUF|TRY|AED|ILS|INR|KRW|HKD|NZD|RUB|BRL|MXN|KZT)(?![A-Z])/)
  return code?.[1] || ({ '$':'USD', '£':'GBP', '¥':'JPY', '₺':'TRY', '₹':'INR','₩':'KRW','₪':'ILS' })[s.match(/[$£¥₺₹₩₪]/)?.[0]] || ''
}

function attributes(raw) {
  const attrs = Object.create(null)
  for (const m of raw.matchAll(/(?:^|\s)([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4]
  return attrs
}

function metadata(html) {
  const fields = new Map(), graph = []
  const set = (name, val) => { if (val && !fields.has(name)) fields.set(name, val) }
  const tags = /<!--|<([a-z][a-z0-9:-]*)\b/gi
  let m
  while ((m = tags.exec(html))) {
    if (!m[1]) {
      const end = html.indexOf('-->', tags.lastIndex)
      if (end === -1) break
      tags.lastIndex = end + 3
      continue
    }
    const tag = m[1].toLowerCase()
    const end = html.indexOf('>', tags.lastIndex)
    if (end === -1) break
    const raw = html.slice(tags.lastIndex, Math.min(end, tags.lastIndex + 8192))
    tags.lastIndex = end + 1
    if (tag === 'script' || tag === 'style') {
      const close = tag === 'script' ? /<\/script\s*>/gi : /<\/style\s*>/gi
      close.lastIndex = end + 1
      const stop = close.exec(html)
      if (!stop) break
      tags.lastIndex = close.lastIndex
      if (tag === 'script' && /application\/ld\+json/i.test(raw) && graph.length < 128) {
        const data = html.slice(end + 1, stop.index).trim().replace(/^<!--|-->$|;$/g, '')
        try { graph.push(JSON.parse(data)) } catch { /* Ignore invalid page-provided data. */ }
      }
      continue
    }
    if (tag === 'title' || tag === 'h1') {
      const block = html.slice(end + 1, end + 1601).split(/<\/(?:title|h1)\s*>/i)[0]
      set(tag, plain(block))
    }
    if (!/^(meta|link|img)$/.test(tag) && !/itemprop|price/i.test(raw)) continue
    const a = attributes(raw)
    const content = a.content || a.value || a['data-price'] || a.href || a['data-src'] || a.src
    if (tag === 'meta') set((a.property || a.name || '').toLowerCase(), a.content)
    if (a.rel?.toLowerCase() === 'image_src') set('image_src', a.href)
    if (a.itemprop || /(?:^|[\s_-])(?:product[-_]price(?:__big)?|current[-_]price|price__value|price[-_]current)(?:$|\s)/i.test(a.class || '')) {
      const body = content || plain(html.slice(end + 1, end + 401).split(/<\//)[0])
      if (a.itemprop) set('item:' + a.itemprop.toLowerCase(), body)
      else if (normalizePrice(body)) set('visiblePrice', body)
    }
  }
  return { get: (...keys) => keys.map(k => fields.get(k)).find(Boolean) || '', graph }
}

function records(value) { return Array.isArray(value) ? value.slice(0, 256) : value == null ? [] : [value] }
function absolute(value, base) {
  if (typeof value === 'string' && value.trim() && value.length <= 4096) {
    try {
      const u = new URL(entities(value), base)
      if (/^https?:$/.test(u.protocol) && !u.username && !u.password) return u.href
    } catch { /* The next source may have a usable URL. */ }
  }
  return ''
}

export function parseProduct(html, url) {
  let host = ''
  try { host = new URL(url).hostname.replace(/^www\./i, '') } catch { /* allow incomplete sources */ }
  const { get, graph } = metadata(String(html || '').slice(0, 4_000_000))
  const challenge = /^(?:just a moment|403\b|404\b|access denied|attention required|security check|verification required|robot check|captcha|forbidden|are you (?:a )?(?:human|robot)|verify (?:that )?you|please wait|request (?:blocked|rejected)|доступ (?:заборонено|обмежено)|перевірка безпеки|сторінку не знайдено|перевірте, що ви|одну мить)/i
  if (['title','h1','og:title'].some(k => challenge.test(plain(get(k))))) {
    return { title:'', price:'', currency:'', image:'', description:'', store:host }
  }

  const nodes = graph.flatMap(records).flatMap(n => [n, ...records(n?.['@graph'])]).filter(n => n && typeof n === 'object')
  const refs = new Map(nodes.filter(n => n['@id']).map(n => [n['@id'], n]))
  const resolve = n => refs.get(n?.['@id'] || n) || n || {}
  const typed = (n, type) => records(n?.['@type']).some(t => typeof t === 'string' && type.test(t))
  const target = absolute(url, url).split('#')[0]
  const matches = n => {
    const link = n?.url || n?.['@id']
    return Boolean(target && typeof link === 'string' && !link.startsWith('#') && absolute(link, url).split('#')[0] === target)
  }
  const products = [...nodes.flatMap(n => records(n.mainEntity).map(resolve)), ...nodes].filter(n => typed(n, /(?:^|\/)(?:Product|ProductGroup|IndividualProduct)$/i))
  const parent = products.find(matches) || products[0] || {}
  const variants = records(parent.hasVariant).map(resolve)
  const variantsOffer = variants.find(matches) || variants[0]
  const item = variantsOffer ? { ...parent, ...variantsOffer } : parent
  const offers = records(item.offers).map(resolve)
  const offer = offers.find(matches) || offers.find(o => /InStock$/i.test(o?.availability || '')) || offers[0] || {}
  const spec = resolve(records(offer.priceSpecification)[0])
  const dataPrice = offer.price ?? offer.lowPrice ?? spec.price ?? item.price
  const sale = get('product:sale_price:amount','og:sale_price:amount','product:price:amount','og:price:amount','product:price','og:price','price','item:price','item:lowprice')
  const twitter = [1,2].find(i => /price|ціна|цена/i.test(get('twitter:label' + i)))
  const rawPrice = [dataPrice, sale, get('visiblePrice'), get('twitter:data' + twitter)].find(v => normalizePrice(v)) ?? ''
  const currency = [offer.priceCurrency, spec.priceCurrency, item.priceCurrency, get('product:sale_price:currency','og:sale_price:currency','product:price:currency','og:price:currency','pricecurrency','item:pricecurrency','currency'), rawPrice].map(normalizeCurrency).find(Boolean) || ''
  const images = [...records(item.image), get('og:image:secure_url'), get('og:image'), get('og:image:url'),get('twitter:image','twitter:image:src'),get('item:image','image_src')]
  let image = ''
  for (const v of images) {
    const src = resolve(v)
    image = absolute(src.contentUrl || src.url || src['@id'] || src, url)
    if (image) break
  }
  const title = plain(item.name) || plain(get('og:title','twitter:title','h1','item:name','title'))
  const textOffer = rawPrice === '' ? labeledPrice(
    String(html || '').slice(0, 1_000_000).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/ig,' ').replace(/<[^<>]{1,3500}>/g,' ').replace(/&nbsp;|&#160;/gi,' '),title) : {}
  const description = plain(item.description, 1200) || plain(get('og:description','description','twitter:description','item:description'), 1200)
  const store = plain(get('og:site_name','application-name'), 100) || host
  return { title, price:normalizePrice(rawPrice) || textOffer.price || '', currency:currency || textOffer.currency || '', image, description, store }
}

// Some storefronts show a price beside the buy button without publishing offer metadata.
// Restrict free-text matching to explicit price labels, and exclude former/list prices.
export function labeledPrice(text, heading = '') {
  const line = String(text || '').slice(0, 100000).replace(/[\u00a0\u202f\s]+/g,' ')
  const offset = heading ? line.indexOf(heading) : -1
  const region = offset === -1 ? line : line.slice(offset + heading.length, offset + heading.length + 4600)
  const label = /(?:ціна|цена|price|вартість)\s*[:–-]?\s*((?:USD|EUR|UAH|[€£$₴])?\s*\d[\d.,'’ ]{0,18}\s*(?:грн\.?|₴|USD|EUR|UAH|PLN|ZŁ|[€£$])?)/giu
  for (const m of region.matchAll(label)) {
    if (/(?:стара|старая|попередня|звичайна|звичайна роздрібна|регулярна|початкова|old|original|regular|previous|list|was|shipping|unit|per|retail)\s*$/iu.test(region.slice(Math.max(0,m.index-40),m.index)))continue
    const price=normalizePrice(m[1]), currency=normalizeCurrency(m[1])
    if (+price>0 && currency) return {price,currency}
  }
  return {price:'',currency:''}
}
