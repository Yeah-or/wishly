import test from 'node:test'
import assert from 'node:assert/strict'
import {deflateSync, inflateSync} from 'node:zlib'
import {examples} from './examples.mjs'
import {encodeShare, decodeShare, normalizeCover} from './share.mjs'

const url = 'https://store.com/gift?variant=18'
const image = 'https://media.store.com/product.jpg'
const gift = {
  title: 'Кросівки 👟', url, image, price: '500.25', currency: 'EUR',
  size: 'EU 42', color: 'темно-синій', note: 'Широка модель\nЗі шнурками', fav: true
}
const list = {name: 'День народження', owner: 'Мар’яна', items: [gift]}
const row = [gift.title, url, image, gift.price, gift.currency, gift.size, gift.color, gift.note, gift.fav]
const plain = obj => '#w/1u' + Buffer.from(JSON.stringify(obj)).toString('base64url')
const inspect = hash => {
  const bytes = Buffer.from(hash.slice(5), 'base64url')
  return JSON.parse((hash[4] === 'z' ? inflateSync(bytes) : bytes).toString())
}

// One-pixel grayscale JPEG without EXIF metadata.
const avatar = 'data:image/jpeg;base64,/9j/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAALCAABAAEBAREA/8QAJgABAAAAAAAAAAAAAAAAAAAAABABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAAPwA//9k='
test('a default cover preserves existing links, while optional styles travel with the list', async () => {
  const original = await encodeShare(list)
  assert.equal(await encodeShare({...list, cover: {theme: 'lavender', occasion: '   '}}), original)
  assert.equal((await decodeShare(plain([list.name, list.owner, [row]]))).cover, undefined)
  for (const theme of ['cherry', 'champagne', 'midnight', 'matcha', 'frost']) {
    const hash = await encodeShare({...list, cover: {theme}})
    assert.deepEqual(inspect(hash)[3], [theme])
    assert.deepEqual((await decodeShare(hash)).cover, {theme})
  }
  const cover = {theme: 'frost', occasion: 'Свято', date: '2028-02-29', message: 'Мої мрії 💜', avatar}
  const hash = await encodeShare({...list, publicKey: '0123456789abcdef', cover: {...cover, local: 'hidden'}})
  const decoded = await decodeShare(hash)
  assert.deepEqual(decoded.cover, cover)
  assert.equal(decoded.publicKey, '0123456789abcdef')
  assert.equal(await encodeShare(decoded), hash)
  assert.deepEqual((await decodeShare(plain([list.name, list.owner, [row], ['', '', '', 'Привіт!']]))).cover, {message: 'Привіт!'})
})

test('normalization drops invalid cover data and rejects unsafe cover payloads in incoming links', async () => {
  assert.deepEqual(normalizeCover(), {})
  assert.deepEqual(normalizeCover({occasion: '  Свято ', date: '2027-02-29', message: 'x'.repeat(161), theme: '../', avatar: image}), {occasion: 'Свято'})
  const oversized = Buffer.from(avatar.split(',')[1], 'base64')
  oversized.writeUInt16BE(73, oversized.indexOf(Buffer.from([0xff, 0xc0])) + 5)
  const badAvatars = [image, 'data:image/svg+xml;base64,PHN2Zy8+', 'data:image/jpeg;base64,ZmFrZQ==',
    avatar.slice(0, -4), avatar + 'A'.repeat(3600), 'data:image/jpeg;base64,' + oversized.toString('base64')]
  const invalid = [[], [''], ['../../asset'], ['cherry', null], ['matcha', 'a'.repeat(46)], ['', '', '2027-13-01'],
    ['', '', '2027-02-29'], ['', '', '0000-01-01'], ['', '', '', '\u202e'], ['', '', '', 'a'.repeat(161)],
    ['', '', '', '', '', 'extra'], ...badAvatars.map(value => ['', '', '', '', value])]
  for (const bad of invalid) {
    await assert.rejects(decodeShare(plain(['Gifts', '', [row], bad])), {code: 'invalid'})
  }
})

test('shares only public fields of active wishes and regenerates ids and order', async () => {
  const hash = await encodeShare({...list, id: 'local-list', settings: {allow: true}, items: [
    {...gift, id: 'secret-id', description: 'secret description', created: 1919191919, personal: 'hidden'},
    {done: true, title: 'Hidden gift', url: 'https://shop.com/account'},
    {title: 'Книга', url}
  ]})
  assert.match(hash, /^#w\/1[zu][\w-]+$/)
  assert.deepEqual(inspect(hash), [list.name, list.owner, [row, ['Книга', url, '', '', 'UAH', '', '', '', false]]])
  const result = await decodeShare(hash)
  assert.deepEqual(result, {...list, items: [
    {...gift, id: 'guest-0', done: false, created: 2},
    {id: 'guest-1', done: false, created: 1, title: 'Книга', url, image: '', size: '', color: '', note: '', fav: false, price: '', currency: 'UAH'}
  ]})
  assert.equal(await encodeShare(result), hash)
})

test('sample references use matching local assets and preserve edited prices and variants', async () => {
  const items = examples.map((p, i) => ({...p, title: 'Custom ' + i, price: '129.99', color: 'Black'}))
  const hash = await encodeShare({name: 'Gifts', items})
  assert.ok(hash.startsWith('#w/1z'))
  assert.ok(hash.length < 1000)
  assert.doesNotMatch(JSON.stringify(inspect(hash)), /https:|sample-0/)
  const decoded = await decodeShare(hash)
  assert.equal(decoded.owner, '')
  for (const [i, item] of decoded.items.entries()) {
    for (const key of ['url', 'image', 'title', 'price', 'color', 'fav']) assert.equal(item[key], items[i][key])
  }
  const mismatched = await decodeShare(await encodeShare({...list, items: [{...examples[0], url}]}))
  assert.equal(mismatched.items[0].url, url)
  assert.equal(mismatched.items[0].image, '')
})

test('strips tracking and fragments, excludes sensitive images, rejects nonpublic links both ways', async () => {
  const hash = await encodeShare({...list, items: [
    {...gift, url: url + '&utm_source=private#token=secret', image: image + '?X-Amz-Credential=account'},
    {...gift, image: image + '?fbclid=id#private'}
  ]})
  assert.doesNotMatch(JSON.stringify(inspect(hash)), /utm|token|private|secret|account|fbclid/)
  const {items} = await decodeShare(hash)
  assert.equal(items[0].url, url)
  assert.equal(items[0].image, '')
  assert.equal(items[1].image, image)
  for (const unsafe of [
    'javascript:alert(1)', 'data:image/jpeg;base64,xyz', '/relative', 'https://127.0.0.1/',
    'https://me:password@shop.com/b', 'https://shop.local/k', 'https://store.com/%61ccount',
    'https://store.com/orders/5', 'https://store.com/token/mytoken', 'https://store.com/p?api_key=secret',
    url + '&t%6Fken=private', url + '&redirect=https%3A%2F%2Fshop.com%2Fprivate', url + '&session_id=value'
  ]) {
    await assert.rejects(encodeShare({...list, items: [{...gift, url: unsafe}]}), {code: 'unsafe-url'})
    for (const index of [1, 2]) {
      const altered = [...row]
      altered[index] = unsafe
      await assert.rejects(decodeShare(plain(['Gifts', '', [altered]])), {code: 'unsafe-url'})
    }
  }
})

test('rejects broken envelopes, unknown versions, invalid UTF-8 and corrupt compressed links', async () => {
  for (const bad of [null, '', '#w/', '#w/2uAAAA', '#w/1uA', '#w/1u__8', '#w/1uAA=',
    '#w/1zAAAA', '#w/1z*', plain({items: []}), plain([' ', '', [row]]), plain(['List', {}, [row]]),
    plain(['List', '', []]), plain(['List', '', [row], {}]), plain(['List', '', [{...gift}]]),
    (await encodeShare(list)).slice(0, -4)]) {
    await assert.rejects(decodeShare(bad), {code: 'invalid'})
  }
})

test('rejects malformed fields and arbitrary local asset paths', async () => {
  for (const [index, value] of [
    [0, ''], [0, 'A'.repeat(241)], [1, 'sample:../../config'], [1, examples[0].image],
    [2, 'sample:bad.jpg'], [2, null], [3, '1e23'], [3, -1], [3, '1000000000001'], [4, 'usd'],
    [5, 'X'.repeat(49)], [6, {name: 'Blue'}], [7, 'a'.repeat(501)], [7, '\u0000'], [8, 1], [9, {}]
  ]) {
    const altered = [...row]
    altered[index] = value
    await assert.rejects(decodeShare(plain(['List', '', [altered]])))
  }
})

test('bounds item count, encoded length and inflated output', async () => {
  await assert.rejects(encodeShare({...list, items: [{...gift, done: true}]}), {code: 'empty'})
  await assert.rejects(encodeShare({...list, items: Array(101).fill(gift)}), {code: 'too-large'})
  await assert.rejects(decodeShare(plain(['List', '', Array(101).fill(row)])), {code: 'too-large'})
  await assert.rejects(decodeShare('#w/1u' + 'a'.repeat(60000)), {code: 'too-large'})
  const huge = {...gift, url: 'https://store.com/' + 'x'.repeat(2800)}
  await assert.rejects(encodeShare({...list, items: Array(100).fill(huge)}), {code: 'too-large'})
  const oversized = deflateSync('x'.repeat(1024 * 1024)).toString('base64url')
  await assert.rejects(decodeShare('#w/1z' + oversized), {code: 'too-large'})
})

test('uses a plain link when compression is unavailable', async t => {
  const compressed = await encodeShare({...list, items: examples})
  const original = globalThis.DecompressionStream
  t.after(() => { globalThis.DecompressionStream = original })
  globalThis.DecompressionStream = undefined
  const hash = await encodeShare(list)
  assert.ok(hash.startsWith('#w/1u'))
  assert.equal((await decodeShare(hash)).items[0].title, gift.title)
  await assert.rejects(decodeShare(compressed), {code: 'unsupported'})
})
