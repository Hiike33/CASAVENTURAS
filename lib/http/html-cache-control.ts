export const HTML_CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400'

export function shouldCacheHtml(request: Request, response: Response): boolean {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false
  const path = new URL(request.url).pathname
  if (path.startsWith('/api') || path.startsWith('/_next')) return false
  if (response.status !== 200) return false
  const type = response.headers.get('content-type') ?? ''
  return type.includes('text/html')
}

export function withHtmlCacheControl(request: Request, response: Response): Response {
  if (!shouldCacheHtml(request, response)) return response
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', HTML_CACHE_CONTROL)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
