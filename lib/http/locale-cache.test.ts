import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  LOCALE_REDIRECT_CACHE_CONTROL,
  applyLocaleRedirectHeaders,
  isUnprefixedLocaleRedirect,
  mightLocaleRedirect,
  preferredSiteLocale,
} from './locale-cache.ts'

function request(path: string, headers: Record<string, string> = {}): Request {
  return new Request(`https://casaventuras.com${path}`, { headers })
}

test('Accept-Language negotiation matches the live redirects', () => {
  assert.equal(preferredSiteLocale(null), null)
  assert.equal(preferredSiteLocale('de'), null)
  assert.equal(preferredSiteLocale('en-US,en;q=0.9,fr;q=0.8'), 'en')
  assert.equal(preferredSiteLocale('es-MX,es;q=0.9,en;q=0.8'), 'es')
  assert.equal(preferredSiteLocale('fr-FR,fr;q=0.9,en;q=0.8'), 'fr')
  assert.equal(mightLocaleRedirect(request('/', { 'accept-language': 'es' })), true)
  assert.equal(mightLocaleRedirect(request('/tours/el-yunque', { 'accept-language': 'es-MX,es;q=0.9' })), true)
  assert.equal(mightLocaleRedirect(request('/', { 'accept-language': 'de' })), false)
  assert.equal(mightLocaleRedirect(request('/', { 'accept-language': 'en-US,en;q=0.9,fr;q=0.8' })), false)
  assert.equal(
    mightLocaleRedirect(request('/', { cookie: 'NEXT_LOCALE=en', 'accept-language': 'es' })),
    false,
  )
  assert.equal(
    mightLocaleRedirect(request('/', { cookie: 'NEXT_LOCALE=es', 'accept-language': 'en' })),
    true,
  )
  assert.equal(mightLocaleRedirect(request('/es', { cookie: 'NEXT_LOCALE=fr' })), false)
  assert.equal(mightLocaleRedirect(request('/es/tours/el-yunque', { 'accept-language': 'fr' })), false)
})

test('a cookie redirect is private and varies on Cookie', () => {
  const req = request('/tours/el-yunque', { cookie: 'NEXT_LOCALE=es' })
  const res = new Response(null, {
    status: 307,
    headers: { location: '/es/tours/el-yunque', 'cache-control': 'public, s-maxage=3600' },
  })
  assert.equal(isUnprefixedLocaleRedirect(req, res), true)
  const headers = new Headers(res.headers)
  applyLocaleRedirectHeaders(headers)
  assert.equal(headers.get('cache-control'), LOCALE_REDIRECT_CACHE_CONTROL)
  assert.equal(LOCALE_REDIRECT_CACHE_CONTROL, 'private, no-store')
  assert.match(headers.get('vary') ?? '', /Cookie/)
  assert.equal(isUnprefixedLocaleRedirect(request('/es', { cookie: 'NEXT_LOCALE=fr' }), res), false)
})
