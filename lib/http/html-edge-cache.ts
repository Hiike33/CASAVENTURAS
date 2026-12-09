// Final HTML is stored with the Workers Cache API (caches.default).
//
// OpenNext's incremental cache (R2 + optional regional cache) stores the
// ISR payload and still runs this Worker on every request. A Cache-Control
// header on the Worker response is not enough: Cloudflare does not put that
// response in its HTTP cache. caches.default does.
//
// The cache key includes the Worker version id, so a deploy stops reading
// the previous version's entries. Entries also expire with s-maxage=3600,
// the same window as ISR. Redirects, errors, APIs, preview-checkout, and
// any response that sets a cookie other than NEXT_LOCALE are not stored.
// The locale cookie is removed before put and added again on the way out,
// so the cached response itself does not set a cookie.

import { HTML_CACHE_CONTROL } from './html-cache-control.ts'
import {
  applyLocaleRedirectHeaders,
  cookiesAllowSharedCache,
  isBookingLivePath,
  isHtmlPagePath,
  isPreviewCheckout,
  isUnprefixedLocaleRedirect,
  localeCookie,
  localeForPath,
  mightLocaleRedirect,
  setCookieValues,
} from './locale-cache.ts'

export const EDGE_CACHE_HEADER = 'x-cv-cache'
export const DEPLOY_ID_META = 'cv-deploy-id'

export type EdgeCacheStore = {
  match(request: Request): Promise<Response | undefined>
  put(request: Request, response: Response): Promise<void>
}

export type DeployEnv = {
  CF_VERSION_METADATA?: { id?: string }
}

type Origin = (request: Request, env: DeployEnv, ctx: ExecutionWait) => Promise<Response>

type ExecutionWait = {
  waitUntil?(promise: Promise<unknown>): void
}

export function deployVersion(env: DeployEnv): string {
  const id = env.CF_VERSION_METADATA?.id
  return id && id.length > 0 ? id : 'missing-deploy-id'
}

export function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

export function injectDeployId(html: string, version: string): string {
  if (!html || html.includes(`name="${DEPLOY_ID_META}"`)) return html
  const meta = `<meta name="${DEPLOY_ID_META}" content="${escapeAttr(version)}">`
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, match => `${match}${meta}`)
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, match => `${match}<head>${meta}</head>`)
  return html
}

export function htmlCacheKey(request: Request, version: string): Request {
  const url = new URL(request.url)
  url.searchParams.set('__cv', version)
  url.searchParams.set('__cvm', request.method.toUpperCase())
  return new Request(url.toString(), { method: 'GET' })
}

export function canReadHtmlCache(request: Request): boolean {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false
  if (request.headers.has('range')) return false
  if (request.headers.get('rsc') === '1') return false
  if (request.headers.get('next-router-prefetch') === '1') return false
  const url = new URL(request.url)
  if (url.searchParams.has('_rsc')) return false
  if (!isHtmlPagePath(url.pathname)) return false
  if (mightLocaleRedirect(request)) return false
  const accept = request.headers.get('accept')
  if (accept && !accept.includes('text/html') && !accept.includes('*/*')) return false
  return true
}

export function shouldStoreHtml(request: Request, response: Response): boolean {
  if (!canReadHtmlCache(request)) return false
  if (response.status !== 200) return false
  const type = response.headers.get('content-type') ?? ''
  if (!type.includes('text/html')) return false
  return cookiesAllowSharedCache(response.headers)
}

function withStatus(response: Response, headers: Headers, body: BodyInit | null): Response {
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function bypass(response: Response, headers: Headers): Response {
  headers.set(EDGE_CACHE_HEADER, 'BYPASS')
  return withStatus(response, headers, response.body)
}

function asHit(request: Request, hit: Response): Response {
  const headers = new Headers(hit.headers)
  headers.set(EDGE_CACHE_HEADER, 'HIT')
  if (setCookieValues(headers).length === 0) {
    const locale = localeForPath(new URL(request.url).pathname)
    if (locale) headers.append('set-cookie', localeCookie(locale))
  }
  return withStatus(hit, headers, request.method === 'HEAD' ? null : hit.body)
}

function workerCache(): EdgeCacheStore | null {
  const cache = (globalThis as { caches?: { default?: EdgeCacheStore } }).caches?.default
  if (!cache || typeof cache.match !== 'function' || typeof cache.put !== 'function') return null
  return cache
}

export async function serveWithHtmlEdgeCache(
  request: Request,
  env: DeployEnv,
  ctx: ExecutionWait,
  origin: Origin,
  cache: EdgeCacheStore | null = workerCache(),
): Promise<Response> {
  const version = deployVersion(env)
  if (cache && canReadHtmlCache(request)) {
    try {
      const hit = await cache.match(htmlCacheKey(request, version))
      if (hit) return asHit(request, hit)
    } catch {
      // A cache read failure still has to render the page.
    }
  }

  const response = await origin(request, env, ctx)
  const headers = new Headers(response.headers)
  const path = new URL(request.url).pathname

  if (isUnprefixedLocaleRedirect(request, response)) {
    applyLocaleRedirectHeaders(headers)
    return bypass(response, headers)
  }

  if (isPreviewCheckout(path) || isBookingLivePath(path)) {
    headers.set('Cache-Control', 'private, no-store')
    return bypass(response, headers)
  }

  // A response that sets something other than NEXT_LOCALE is personalized.
  // Do not advertise it as shared, and do not store it.
  if (response.status === 200 && isHtmlPagePath(path) && !cookiesAllowSharedCache(response.headers)) {
    headers.set('Cache-Control', 'private, no-store')
    return bypass(response, headers)
  }

  if (!shouldStoreHtml(request, response) || !cache) {
    return bypass(response, headers)
  }

  const html = injectDeployId(await response.text(), version)
  headers.set('Cache-Control', HTML_CACHE_CONTROL)
  headers.set(EDGE_CACHE_HEADER, 'MISS')
  const cacheHeaders = new Headers(headers)
  cacheHeaders.delete('set-cookie')
  cacheHeaders.delete('x-middleware-set-cookie')
  const stored = new Response(html, { status: response.status, statusText: response.statusText, headers: cacheHeaders })
  try {
    await cache.put(htmlCacheKey(request, version), stored.clone())
  } catch {
    // Serving the fresh page matters more than a failed write.
  }
  return new Response(html, { status: response.status, statusText: response.statusText, headers })
}
