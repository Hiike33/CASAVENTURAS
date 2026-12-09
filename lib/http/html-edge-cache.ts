// Final HTML is stored with the Workers Cache API (caches.default).
//
// OpenNext's incremental cache (R2 + optional regional cache) stores the
// ISR payload and still runs this Worker on every request. A Cache-Control
// header on the Worker response is not enough: Cloudflare does not put that
// response in its HTTP cache. caches.default does.
//
// The cache key includes the Worker version id and a short hash of the
// current KV price document, read once per request. A deploy or a Bókun
// price change then misses immediately instead of waiting out s-maxage=3600.
// Redirects, errors, APIs, preview-checkout, and any response that sets a
// cookie other than NEXT_LOCALE are not stored. The locale cookie is removed
// before put and added again on the way out. cache.put is handed to
// ctx.waitUntil so a miss is not blocked on the write.

import { HOURLY_PRICE_KEY, LAST_KNOWN_PRICE_KEY } from '../bokun/hourly-prices.ts'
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

export type PriceKv = {
  get(key: string): Promise<string | null>
}

export type DeployEnv = {
  CF_VERSION_METADATA?: { id?: string }
  BOKUN_PRICES?: PriceKv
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

/** FNV-1a, 8 hex chars. Stable in Workers and in node:test. */
export function shortPriceHash(value: string): string {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/**
 * One KV read of the hourly document and the last-known copy.
 * Both raw strings are hashed so a price change misses on the next request.
 */
export async function priceCacheToken(kv: PriceKv | undefined): Promise<string> {
  if (!kv) return 'none'
  try {
    const [hourly, lastKnown] = await Promise.all([
      kv.get(HOURLY_PRICE_KEY),
      kv.get(LAST_KNOWN_PRICE_KEY),
    ])
    return shortPriceHash(`${hourly ?? ''}\n${lastKnown ?? ''}`)
  } catch {
    return 'none'
  }
}

export function htmlCacheKey(request: Request, version: string, priceToken: string): Request {
  const url = new URL(request.url)
  url.searchParams.set('__cv', version)
  url.searchParams.set('__cvp', priceToken)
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
  const readable = Boolean(cache) && canReadHtmlCache(request)
  const priceToken = readable ? await priceCacheToken(env.BOKUN_PRICES) : 'none'
  const key = htmlCacheKey(request, version, priceToken)
  if (readable && cache) {
    try {
      const hit = await cache.match(key)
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
  const write = cache.put(key, stored.clone()).then(
    () => undefined,
    () => undefined,
  )
  if (typeof ctx.waitUntil === 'function') ctx.waitUntil(write)
  return new Response(html, { status: response.status, statusText: response.statusText, headers })
}
