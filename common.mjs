// Only ordinary public store URLs. Fragments and marketing parameters are unnecessary for metadata.
export function shopURL(input) {
  let value = String(input || '').trim()
  if (!value || value.length > 3000 || /[\u0000-\u001f\u007f\\]/.test(value)) return ''
  if (!/^https?:\/\//i.test(value)) value = 'https://' + value
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase().replace(/\.$/,'')
    if (url.port || url.username || url.password || !/^https?:$/.test(url.protocol)) return ''
    if (!/^(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z][a-z0-9-]{1,62}$/.test(host)) return ''
    if (/(^|\.)(localhost|local|home|lan|example|onion|internal|invalid|test|arpa|localdomain|nip\.io|sslip\.io|lvh\.me|metadata\.google\.internal)$/.test(host)) return ''
    url.hostname = host
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$|msclkid$|yclid$|_ga$|igshid$|srsltid$)/i.test(key)) url.searchParams.delete(key)
    }
    return url.href
  } catch { return '' }
}
export function publicProduct(input) {
  const address = shopURL(input)
  if (!address) return ''
  const url = new URL(address)
  url.hash = ''
  if (/(?:^|\/)(?:checkout|cart|login|account|profile|myaccount|order|orders|oauth|password|reset|private)(?:\/|$)/i.test(url.pathname)) return ''
  if ([...url.searchParams.keys()].some(k => /auth|email|secret|signature|passwor|session|token|access.key|^key$|^code$|^sig$/i.test(k))) return ''
  return url.href
}
export function hostOf(input) {
  try { return new URL(input).hostname.replace(/^www\./,'') } catch { return '' }
}
export function guessTitle(address) {
  try {
    const pieces = new URL(address).pathname.split('/').filter(Boolean).reverse()
    for (const slug of pieces) {
      const words = decodeURIComponent(slug).replace(/\.(?:html?|aspx?|php)$/i,'').replace(/^(?:p|sku)?\d{4,}[-_]?/i,'').replace(/[-_]+/g,' ').trim()
      if (words.length < 4 || !/\p{L}{2}/u.test(words) || /^(product|goods|products|shop|store|item|catalog|catalogue|sku|index|detail|category|tovar|товар|detailview|p\d+)$/i.test(words)) continue
      return (words[0].toLocaleUpperCase('uk') + words.substring(1)).slice(0,160)
    }
  } catch {}
  return ''
}
