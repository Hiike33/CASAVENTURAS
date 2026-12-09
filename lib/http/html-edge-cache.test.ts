import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  deployVersion,
  htmlCacheKey,
  injectDeployId,
  serveWithHtmlEdgeCache,
  type EdgeCacheStore,
} from './html-edge-cache.ts'
import { HTML_CACHE_CONTROL } from './html-cache-control.ts'

const VERSION = '11111111-1111-1111-1111-111111111111'

function memoryCache(): EdgeCacheStore & { stored: Map<string, Response> } {
  const stored = new Map<string, Response>()
  return {
    stored,
    async match(request) {
      const hit = stored.get(request.url)
      return hit ? hit.clone() : undefined
    },
    async put(request, response) {
      stored.set(request.url, response.clone())
    },
  }
}

function page(lang: string, body = 'page'): Response {
  return new Response(`<html lang="${lang}"><head><title>t</title></head><body>${body}</body></html>`, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'set-cookie': `NEXT_LOCALE=${lang}; Path=/; Secure; SameSite=lax`,
      'x-middleware-set-cookie': `NEXT_LOCALE=${lang}; Path=/`,
    },
  })
}

test('the second GET is a cache HIT and the stored response sets no cookie', async () => {
  const cache = memoryCache()
  let calls = 0
  const origin = async () => {
    calls += 1
    await new Promise(resolve => setTimeout(resolve, 30))
    return page('en', 'home')
  }
  const env = { CF_VERSION_METADATA: { id: VERSION } }
  const first = await serveWithHtmlEdgeCache(new Request('https://casaventuras.com/'), env, {}, origin, cache)
  const second = await serveWithHtmlEdgeCache(new Request('https://casaventuras.com/'), env, {}, origin, cache)
  assert.equal(calls, 1)
  assert.equal(first.headers.get('x-cv-cache'), 'MISS')
  assert.equal(second.headers.get('x-cv-cache'), 'HIT')
  assert.equal(first.headers.get('cache-control'), HTML_CACHE_CONTROL)
  assert.match(await first.text(), new RegExp(`name="cv-deploy-id" content="${VERSION}"`))
  assert.match(await second.text(), /lang="en"/)
  const stored = [...cache.stored.values()][0]
  assert.ok(stored)
  assert.equal(stored.headers.get('set-cookie'), null)
  assert.equal(stored.headers.get('x-middleware-set-cookie'), null)
  assert.match(second.headers.get('set-cookie') ?? '', /NEXT_LOCALE=en/)
})

test('a locale redirect is not stored and is private', async () => {
  const cache = memoryCache()
  const origin = async () =>
    new Response(null, {
      status: 307,
      headers: { location: '/es/tours/el-yunque', 'cache-control': 'public, s-maxage=3600' },
    })
  const headers = { cookie: 'NEXT_LOCALE=es', accept: 'text/html' }
  const url = 'https://casaventuras.com/tours/el-yunque'
  const first = await serveWithHtmlEdgeCache(new Request(url, { headers }), {}, {}, origin, cache)
  const second = await serveWithHtmlEdgeCache(new Request(url, { headers }), {}, {}, origin, cache)
  assert.equal(first.status, 307)
  assert.equal(first.headers.get('cache-control'), 'private, no-store')
  assert.match(first.headers.get('vary') ?? '', /Cookie/)
  assert.equal(first.headers.get('x-cv-cache'), 'BYPASS')
  assert.equal(second.headers.get('x-cv-cache'), 'BYPASS')
  assert.equal(cache.stored.size, 0)
})

test('Accept-Language es does not receive a cached English page', async () => {
  const cache = memoryCache()
  const seen: string[] = []
  const origin = async (request: Request) => {
    seen.push(request.headers.get('accept-language') ?? '')
    const lang = request.headers.get('accept-language')?.startsWith('es') ? 'es' : 'en'
    if (lang === 'es') {
      return new Response(null, { status: 307, headers: { location: '/es' } })
    }
    return page('en', 'english')
  }
  const env = { CF_VERSION_METADATA: { id: VERSION } }
  await serveWithHtmlEdgeCache(new Request('https://casaventuras.com/'), env, {}, origin, cache)
  const redirected = await serveWithHtmlEdgeCache(
    new Request('https://casaventuras.com/', { headers: { 'accept-language': 'es' } }),
    env,
    {},
    origin,
    cache,
  )
  assert.equal(redirected.status, 307)
  assert.equal(redirected.headers.get('cache-control'), 'private, no-store')
  assert.equal(seen.length, 2)
})

test('404, preview-checkout, APIs, and foreign cookies are not hits', async () => {
  const cache = memoryCache()
  const origin = async (request: Request) => {
    const path = new URL(request.url).pathname
    if (path.startsWith('/api')) return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } })
    if (path.includes('does-not-exist')) {
      return new Response(page('es').body, { status: 404, headers: { 'content-type': 'text/html' } })
    }
    if (path.includes('preview-checkout')) return page('en', 'preview')
    return new Response(page('en').body, {
      status: 200,
      headers: { 'content-type': 'text/html', 'set-cookie': 'session=secret; Path=/' },
    })
  }
  const env = { CF_VERSION_METADATA: { id: VERSION } }
  const paths = [
    '/es/guides/does-not-exist',
    '/preview-checkout/el-yunque',
    '/api/bokun/hourly-prices',
    '/api/bokun/availability',
    '/tours/salsa',
  ]
  for (const path of paths) {
    const first = await serveWithHtmlEdgeCache(new Request(`https://casaventuras.com${path}`), env, {}, origin, cache)
    const second = await serveWithHtmlEdgeCache(new Request(`https://casaventuras.com${path}`), env, {}, origin, cache)
    assert.notEqual(first.headers.get('x-cv-cache'), 'HIT', path)
    assert.notEqual(second.headers.get('x-cv-cache'), 'HIT', path)
  }
  assert.equal(cache.stored.size, 0)
  const preview = await serveWithHtmlEdgeCache(
    new Request('https://casaventuras.com/fr/preview-checkout/el-yunque'),
    env,
    {},
    origin,
    cache,
  )
  assert.equal(preview.headers.get('cache-control'), 'private, no-store')
})

test('a new deploy id does not read the previous cache entry', async () => {
  const cache = memoryCache()
  const origin = async () => page('fr', 'tour')
  const url = 'https://casaventuras.com/fr/tours/el-yunque'
  await serveWithHtmlEdgeCache(new Request(url), { CF_VERSION_METADATA: { id: VERSION } }, {}, origin, cache)
  const next = await serveWithHtmlEdgeCache(
    new Request(url),
    { CF_VERSION_METADATA: { id: '22222222-2222-2222-2222-222222222222' } },
    {},
    origin,
    cache,
  )
  assert.equal(next.headers.get('x-cv-cache'), 'MISS')
  assert.match(await next.text(), /22222222-2222-2222-2222-222222222222/)
})

test('HEAD hits on the second request and does not replace the GET body', async () => {
  const cache = memoryCache()
  const origin = async () => page('en', 'guide-body')
  const env = { CF_VERSION_METADATA: { id: VERSION } }
  const url = 'https://casaventuras.com/guides/when-is-the-best-time-to-visit-el-yunque'
  const get = await serveWithHtmlEdgeCache(new Request(url), env, {}, origin, cache)
  const head1 = await serveWithHtmlEdgeCache(new Request(url, { method: 'HEAD' }), env, {}, origin, cache)
  const head2 = await serveWithHtmlEdgeCache(new Request(url, { method: 'HEAD' }), env, {}, origin, cache)
  assert.equal(head1.headers.get('x-cv-cache'), 'MISS')
  assert.equal(head2.headers.get('x-cv-cache'), 'HIT')
  assert.equal(await head2.text(), '')
  const again = await serveWithHtmlEdgeCache(new Request(url), env, {}, origin, cache)
  assert.equal(again.headers.get('x-cv-cache'), 'HIT')
  assert.match(await again.text(), /guide-body/)
  assert.match(await get.text(), /guide-body/)
})

test('deploy id injection and the cache key include the version', () => {
  assert.equal(deployVersion({}), 'missing-deploy-id')
  assert.equal(deployVersion({ CF_VERSION_METADATA: { id: VERSION } }), VERSION)
  const html = injectDeployId('<html><head><title>t</title></head></html>', VERSION)
  assert.match(html, new RegExp(`<head><meta name="cv-deploy-id" content="${VERSION}">`))
  assert.equal(injectDeployId(html, VERSION), html)
  const key = htmlCacheKey(new Request('https://casaventuras.com/es'), VERSION, 'none')
  assert.match(key.url, /__cv=11111111-1111-1111-1111-111111111111/)
  assert.match(key.url, /__cvp=none/)
  assert.match(key.url, /__cvm=GET/)
})

test('same deploy id and a different KV price document is a MISS', async () => {
  const cache = memoryCache()
  const docs = {
    hourly: '{"tours":{"el-yunque":{"price":85}}}',
    last: '{"tours":{"el-yunque":{"price":85}}}',
  }
  let reads = 0
  const kv = {
    async get(key: string) {
      reads += 1
      if (key === 'bokun-hourly-prices') return docs.hourly
      if (key === 'bokun-last-known-prices') return docs.last
      return null
    },
  }
  const env = { CF_VERSION_METADATA: { id: VERSION }, BOKUN_PRICES: kv }
  const origin = async () => page('en', 'price')
  const url = 'https://casaventuras.com/tours/el-yunque'
  const first = await serveWithHtmlEdgeCache(new Request(url), env, {}, origin, cache)
  assert.equal(first.headers.get('x-cv-cache'), 'MISS')
  assert.equal(reads, 2)
  const second = await serveWithHtmlEdgeCache(new Request(url), env, {}, origin, cache)
  assert.equal(second.headers.get('x-cv-cache'), 'HIT')
  const before = htmlCacheKey(new Request(url), VERSION, 'ignored')
  docs.hourly = '{"tours":{"el-yunque":{"price":90}}}'
  const third = await serveWithHtmlEdgeCache(new Request(url), env, {}, origin, cache)
  assert.equal(third.headers.get('x-cv-cache'), 'MISS')
  const storedKeys = [...cache.stored.keys()]
  assert.equal(storedKeys.length, 2)
  assert.notEqual(storedKeys[0], storedKeys[1])
  assert.equal(before.url.includes('__cv='), true)
})

test('cache.put is handed to waitUntil and does not block the response', async () => {
  let released = false
  const cache: EdgeCacheStore = {
    async match() {
      return undefined
    },
    put() {
      return new Promise(resolve => {
        setTimeout(() => {
          released = true
          resolve()
        }, 250)
      })
    },
  }
  let pending: Promise<unknown> | null = null
  const started = Date.now()
  const response = await serveWithHtmlEdgeCache(
    new Request('https://casaventuras.com/'),
    { CF_VERSION_METADATA: { id: VERSION } },
    { waitUntil(promise) { pending = promise } },
    async () => page('en'),
    cache,
  )
  assert.equal(response.headers.get('x-cv-cache'), 'MISS')
  assert.ok(Date.now() - started < 120)
  assert.equal(released, false)
  assert.ok(pending)
  await pending
  assert.equal(released, true)
})
