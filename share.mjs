import {shopURL, publicProduct} from './common.mjs'
import {examples} from './examples.mjs'

// #w/<optional public key>/1z… contains deflated JSON. 1u… is plain UTF-8 JSON.
// A link is a public snapshot. Never serialize a whole list or item.
const shareMaxHash = 60000
const shareMaxBytes = 256 * 1024

function shareError(code = 'invalid') {
  const message = {
    invalid: 'Invalid Wishly link or wishlist data.',
    empty: 'There are no unfulfilled wishes to share.',
    'too-large': 'The wishlist is too large for a link.',
    'unsafe-url': 'Only public product and image URLs can be shared.',
    unsupported: 'This browser cannot decompress Wishly links.'
  }
  throw Object.assign(new Error(message[code]), {code})
}

function shareText(value, max, required = false) {
  if (typeof value !== 'string' || value.length > max ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(value) ||
      (required && !value.trim())) shareError()
  return value.trim()
}

export function shareAddress(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return ''
  const address = publicProduct(shopURL(value))
  if (!address || address.length > 3000) return ''
  const url = new URL(address)
  // Also check escaped path segments, signed CDN URLs and nested redirect links.
  try {
    const path = decodeURIComponent(url.pathname)
    if (/(?:^|\/)(?:checkout|cart|login|account|profile|myaccount|orders?|oauth|password|reset|private|tokens?|sessions?|auth|secret|api[_-]?key)(?:[\/;=]|$)/i.test(path)) return ''
    for (const [key, val] of url.searchParams) {
      if (/api[_-]?key|accesskey|credential|jwt|bearer|^sid$|^pwd$|^password$|^x-amz-|^x-goog-/i.test(key) ||
          /(?:https?:\/\/|(?:token|secret|session|password|signature|api[_-]?key)=)/i.test(val)) return ''
    }
  } catch { return '' }
  return address
}

// Version 1 row order: title, URL or sample key, image, price, currency,
// size, color, note, favorite. Only known sample keys may select local assets.
function shareRow(row) {
  if (!Array.isArray(row) || row.length !== 9) shareError()
  const [title, source, image, price, currency, size, color, note, fav] = row
  if (typeof price !== 'string' || !/^(?:\d{1,13}(?:\.\d{1,2})?)?$/.test(price) || +price > 1e12 ||
      typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency) || typeof fav !== 'boolean') shareError()
  const example = examples.find(item => item.image === source)
  const url = shareAddress(example ? example.url : source)
  const photo = example ? example.image : shareAddress(image)
  if (!url || (example && image !== '') || (!example && image !== '' && !photo)) shareError('unsafe-url')
  return {
    title: shareText(title, 240, true), url, image: photo, price, currency,
    size: shareText(size, 48), color: shareText(color, 80), note: shareText(note, 500), fav
  }
}

function sharePack(item) {
  const url = shareAddress(item.url)
  const sample = examples.find(p => p.url === url && p.image === item.image)
  // Ignore an unshareable optional photo without losing the gift itself.
  const source = sample ? sample.image : url
  const photo = sample ? '' : shareAddress(item.image)
  const price = typeof item.price === 'number' ? String(item.price) : item.price ?? ''
  const row = [item.title, source, photo, price, item.currency ?? 'UAH',
    item.size ?? '', item.color ?? '', item.note ?? '', item.fav ?? false]
  shareRow(row)
  return row
}

async function shareTransform(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const chunks = []
  let size = 0
  for (;;) {
    const {value, done} = await reader.read()
    if (done) break
    size += value.length
    if (size > shareMaxBytes) {
      await reader.cancel().catch(() => {})
      shareError('too-large')
    }
    chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

function shareBase64(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function encodeShare(list) {
  if (!Array.isArray(list?.items)) shareError()
  const name = shareText(list.name, 44, true)
  const owner = shareText(list.owner ?? '', 45)
  const rows = []
  for (const item of list.items) {
    if (!item || typeof item !== 'object') shareError()
    if (item.done) continue
    if (rows.length >= 100) shareError('too-large')
    rows.push(sharePack(item))
  }
  if (!rows.length) shareError('empty')
  const raw = new TextEncoder().encode(JSON.stringify([name, owner, rows]))
  if (raw.length > shareMaxBytes) shareError('too-large')
  const compressed = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function'
    ? await shareTransform(raw, new CompressionStream('deflate')) : null
  const useDeflate = compressed && compressed.length < raw.length
  const key = list.publicKey ?? ''
  if (typeof key !== 'string' || (key && !/^[A-Za-z0-9_-]{16}$/.test(key))) shareError()
  const hash = '#w/' + (key ? key + '/' : '') + (useDeflate ? '1z' : '1u') + shareBase64(useDeflate ? compressed : raw)
  if (hash.length > shareMaxHash) shareError('too-large')
  return hash
}

export async function decodeShare(hash) {
  if (typeof hash !== 'string') shareError()
  if (hash.length > shareMaxHash) shareError('too-large')
  const match = /^#w\/(?:([A-Za-z0-9_-]{16})\/)?1([zu])([A-Za-z0-9_-]+)$/.exec(hash)
  if (!match) shareError()
  const [, publicKey, format, data] = match
  let payload
  try {
    let bytes = Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
    if (shareBase64(bytes) !== data) shareError()
    if (format === 'z') {
      if (typeof DecompressionStream !== 'function') shareError('unsupported')
      bytes = await shareTransform(bytes, new DecompressionStream('deflate'))
    }
    payload = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes))
  } catch (error) {
    if (error.code === 'too-large' || error.code === 'unsupported') throw error
    shareError()
  }
  if (!Array.isArray(payload) || payload.length !== 3) shareError()
  const [name, owner, rows] = payload
  if (!Array.isArray(rows) || !rows.length) shareError()
  if (rows.length > 100) shareError('too-large')
  return {
    ...(publicKey ? {publicKey} : {}),
    name: shareText(name, 44, true), owner: shareText(owner, 45),
    items: rows.map((row, index) => ({
      ...shareRow(row), id: 'guest-' + index, created: rows.length - index, done: false
    }))
  }
}
