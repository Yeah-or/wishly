import {publicProduct, shopURL} from "./common.mjs"
import {parseProduct} from "./parse.mjs"
// Shared by the local server and the private Worker.
export async function readPage(start, fetchPage = fetch) {
  let url = publicProduct(start)
  if (!url) throw new Error('url')
  const guard = AbortSignal.timeout(9700)
  for (let i=0; i<5; i++) {
    const result = await fetchPage(url, {redirect:'manual',signal:guard,
      headers:{Accept:'text/html,application/xhtml+xml;q=0.9','Accept-Language':'uk-UA,uk;q=0.9,en;q=0.6','User-Agent':'Wishly/1.0 (product preview)'}})
    if ([301,302,303,307,308].includes(result.status)) {
      const location = result.headers.get('location')
      await result.body?.cancel()
      if (!location) throw new Error('redirect')
      url = publicProduct(new URL(location,url).href)
      if (!url) throw new Error('url')
      continue
    }
    const type = result.headers.get('content-type') || 'text/html'
    if (!result.ok || !/text\/html|application\/xhtml\+xml/i.test(type) || !result.body) {
      await result.body?.cancel()
      throw new Error('store')
    }
    const reader = result.body.getReader()
    const limit = 2800000
    let html = '', size=0
    const decoder = new TextDecoder(/(?:windows-|cp)1251/i.test(type) ? 'windows-1251' : 'utf-8')
    for (;;) {
      const {value,done} = await reader.read()
      if (done) break
      html += decoder.decode(value.subarray(0,limit-size),{stream:true})
      size += value.length
      if (size>=limit) { await reader.cancel(); break }
    }
    const product = parseProduct(html + decoder.decode(),url)
    product.image = shopURL(product.image)
    return product
  }
  throw new Error('redirect')
}
