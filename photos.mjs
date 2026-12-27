// Decorate only the image already loaded by the browser. No second fetch,
// upload, or change to the shop's URL, pixels or sharing data.
export function installPhotos() {
  const masks = new Map()
  const tones = new Map()
  const colors = [
    [/рожев|пудр|pink|rose|blush/iu, 340],
    [/червон|вишн|бордо|red|cherry/iu, 354],
    [/помаранч|персик|orange|peach/iu, 25],
    [/золот|жовт|gold|yellow/iu, 45],
    [/коричн|беж|кавов|brown|beige|maple/iu, 32],
    [/зелен|оливк|м’ят|м'ят|green|sage|mint/iu, 145],
    [/блакит|синій|синя|синє|blue|navy/iu, 213],
    [/фіолет|бузков|лаванд|purple|lilac|violet/iu, 270],
    [/сірий|сріб|білий|чорн|black|white|silv|gr[ae]y/iu, 230]
  ]
  function fallback(color, title) {
    for (const text of [color, title]) {
      const match = colors.find(([pattern]) => pattern.test(text))
      if (match) return match[1]
    }
    let hash = 0
    for (const letter of title) hash = (hash * 31 + letter.codePointAt(0)) >>> 0
    return [20, 38, 145, 210, 267, 332][hash % 6]
  }
  function readPixels(img, size) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d', {willReadFrequently: true})
    ctx.drawImage(img, 0, 0, size, size)
    return [ctx, ctx.getImageData(0, 0, size, size)]
  }
  // Only the eight bundled, square catalogue shots have a known white matte.
  // A cached CSS alpha mask preserves their highlights and original colors.
  function sampleMask(img) {
    const [ctx, pixels] = readPixels(img, 288)
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) {
      const lowest = Math.min(data[i], data[i+1], data[i+2])
      data[i+3] = Math.min(data[i+3], (255 - lowest) * 22)
      data[i] = data[i+1] = data[i+2] = 0
    }
    ctx.putImageData(pixels, 0, 0)
    return 'url("' + ctx.canvas.toDataURL() + '")'
  }
  function imageHue(img) {
    if (!img.crossOrigin && !img.src.startsWith('data:') && new URL(img.src).origin !== location.origin) return null
    const [, {data}] = readPixels(img, 28)
    const hues = new Float32Array(24)
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i+1], b = data[i+2]
      const high = Math.max(r,g,b), spread = high - Math.min(r,g,b)
      if (data[i+3] < 160 || spread < 14 || high < 38) continue
      const hue = high === r ? (g-b)/spread : high === g ? 2+(b-r)/spread : 4+(r-g)/spread
      hues[(Math.round(hue * 4) + 24) % 24] += spread
    }
    const peak = Math.max(...hues)
    return peak ? hues.indexOf(peak) * 15 : null
  }
  function decorate(img) {
    if (img.tagName !== 'IMG' || !img.parentElement?.classList.contains('visual')) return
    const box = img.parentElement
    const {sample, color = ''} = box.dataset
    if (sample && img.naturalWidth) {
      try {
        if (!masks.has(sample)) masks.set(sample, sampleMask(img))
        img.style.setProperty('--photo-mask', masks.get(sample))
      } catch { /* Privacy protection can disable canvas reads. */ }
      return
    }
    const url = img.currentSrc || img.src
    if (img.naturalWidth && !tones.has(url)) {
      if (tones.size >= 120) tones.delete(tones.keys().next().value)
      try { tones.set(url, imageHue(img)) }
      catch { tones.set(url, null) }
    }
    const hue = tones.get(url) ?? fallback(color, img.alt)
    box.style.setProperty('--photo-tone', 'hsl(' + hue + ' 46% 94%)')
  }
  document.addEventListener('load', e => decorate(e.target), true)
  document.addEventListener('error', e => decorate(e.target), true)
  document.querySelectorAll('.visual img').forEach(img => { if (img.complete) decorate(img) })
}
