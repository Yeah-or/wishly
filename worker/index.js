export default {
  async fetch(request) {
    const path = new URL(request.url).pathname
    const headers = {'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
    if (path === '/' && request.method==='GET') {
      return new Response(page,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
    }
    if(path!=='/api/product' || request.method!=='POST') return new Response('Not found',{status:404})
    if (!request.headers.get('oai-authenticated-user-id')) return new Response('Sign in',{status:401})
    if (request.headers.get('X-Wishly')!=='1' || !request.headers.get('content-type')?.startsWith('application/json')) return new Response('Bad request',{status:400})
    try {
      const body=await request.text()
      if(body.length>6000) throw new Error('length')
      const {url}=JSON.parse(body)
      if (!publicProduct(url) || new URL(url).hostname === new URL(request.url).hostname) throw new Error('url')
      return Response.json(await readPage(url),{headers})
    } catch {
      return Response.json({error:'unavailable'},{headers,status:422})
    }
  }
}
