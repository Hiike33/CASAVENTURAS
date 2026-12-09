import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HTML_CACHE_CONTROL, withHtmlCacheControl } from './html-cache-control.ts'

function page(url: string, status = 200, type = 'text/html; charset=utf-8', method = 'GET') {
  const request = new Request(url, { method })
  const response = new Response('<html></html>', { status, headers: { 'content-type': type } })
  return withHtmlCacheControl(request, response)
}

test('HTML documents get the edge cache header', () => {
  const response = page('https://casaventuras.com/tours/el-yunque')
  assert.equal(response.headers.get('cache-control'), HTML_CACHE_CONTROL)
  assert.equal(HTML_CACHE_CONTROL, 'public, s-maxage=3600, stale-while-revalidate=86400')
})

test('API, assets, errors, preview, and foreign cookies stay untouched', () => {
  const api = page('https://casaventuras.com/api/bokun/hourly-prices', 200, 'application/json')
  assert.equal(api.headers.get('cache-control'), null)
  const asset = page('https://casaventuras.com/_next/static/chunk.js', 200, 'text/html')
  assert.equal(asset.headers.get('cache-control'), null)
  const missing = page('https://casaventuras.com/missing', 404)
  assert.equal(missing.headers.get('cache-control'), null)
  const post = page('https://casaventuras.com/contact', 200, 'text/html', 'POST')
  assert.equal(post.headers.get('cache-control'), null)
  const preview = page('https://casaventuras.com/preview-checkout/el-yunque')
  assert.equal(preview.headers.get('cache-control'), null)
  const request = new Request('https://casaventuras.com/tours/salsa')
  const session = new Response('<html></html>', {
    status: 200,
    headers: { 'content-type': 'text/html', 'set-cookie': 'session=secret; Path=/' },
  })
  assert.equal(withHtmlCacheControl(request, session).headers.get('cache-control'), null)
  const locale = new Response('<html></html>', {
    status: 200,
    headers: { 'content-type': 'text/html', 'set-cookie': 'NEXT_LOCALE=en; Path=/' },
  })
  assert.equal(withHtmlCacheControl(request, locale).headers.get('cache-control'), HTML_CACHE_CONTROL)
})
