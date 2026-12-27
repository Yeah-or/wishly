export function isPublicIPv4(ip) {
  const bytes=ip.split('.').map(Number)
  if(bytes.length!==4 || bytes.some(n=>!Number.isInteger(n) || n>255 || n<0)) return false
  const [a,b,c]=bytes
  return !(a===0 || a===10 || a===127 || a>=224 || (a===100 && b>=64 && b<=127) ||
    (a===169 && b===254) || (a===172 && b>=16 && b<=31) ||
    (a===192 && (b===168 || b===0 || (b===88 && c===99))) ||
    (a===198 && (b===18 || b===19 || (b===51 && c===100))) || (a===203 && b===0 && c===113))
}
