import { test } from 'node:test'
import assert from 'node:assert/strict'
import { privacy, terms, cookies } from '../lib/cms/data/legal.en.ts'
import { articles } from '../lib/cms/data/articles.en.ts'
import { buildSitemap, hreflangLinks } from './sitemap.ts'

// These tests verify the source data consumed by app/sitemap.ts.
// sitemap.ts cannot be imported directly in node --test because it references
// Next.js path aliases (@/lib/tours, @/i18n/routing) that require the Next.js
// resolver. Testing the data layer achieves the same regression coverage.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

test('sitemap: legal page lastUpdated are ISO date strings', () => {
  assert.match(privacy.lastUpdated, ISO_DATE, 'privacy.lastUpdated not ISO')
  assert.match(terms.lastUpdated, ISO_DATE, 'terms.lastUpdated not ISO')
  assert.match(cookies.lastUpdated, ISO_DATE, 'cookies.lastUpdated not ISO')
})

test('sitemap: legal page dates are not in the future', () => {
  // Dates must not be in the future, and must not be generated with
  // new Date() on every request. A real revision may be dated the day
  // it ships, so privacy and cookies may equal today. Terms were not
  // revised in this change and stay strictly in the past. The pinned
  // assertions below stop the date from silently becoming "whatever
  // today is" without a review.
  const today = new Date().toISOString().split('T')[0]
  assert.ok(privacy.lastUpdated <= today, `privacy.lastUpdated ${privacy.lastUpdated} is in the future`)
  assert.ok(terms.lastUpdated < today, `terms.lastUpdated ${terms.lastUpdated} >= today`)
  assert.ok(cookies.lastUpdated <= today, `cookies.lastUpdated ${cookies.lastUpdated} is in the future`)
})

test('sitemap: cookies lastUpdated matches legal.en.ts value', () => {
  assert.equal(cookies.lastUpdated, '2026-12-04')
})

test('sitemap: privacy lastUpdated matches legal.en.ts value', () => {
  assert.equal(privacy.lastUpdated, '2026-12-04')
})

test('sitemap: articles all have historical lastUpdated dates', () => {
  const today = new Date().toISOString().split('T')[0]
  for (const article of articles) {
    assert.match(article.lastUpdated, ISO_DATE, `"${article.slug}" lastUpdated not ISO`)
    assert.ok(article.lastUpdated < today, `"${article.slug}" lastUpdated ${article.lastUpdated} >= today`)
  }
})

test('sitemap: legal pages have distinct dates (not all identical)', () => {
  const dates = new Set([privacy.lastUpdated, terms.lastUpdated, cookies.lastUpdated])
  assert.ok(dates.size > 1, 'all legal pages share the same lastUpdated — suspicious')
})

const LOCALE_HOME = {
  'x-default': 'https://casaventuras.com',
  en: 'https://casaventuras.com',
  es: 'https://casaventuras.com/es',
  fr: 'https://casaventuras.com/fr',
} as const

function languageMap(path: string): Record<string, string> {
  return Object.fromEntries(hreflangLinks(path).map(link => [link.hreflang, link.href]))
}

test('sitemap: locale homepages have no trailing slash and match head hreflang', () => {
  const entries = buildSitemap()
  const urls = entries.map(entry => entry.url)

  assert.equal(urls.includes('https://casaventuras.com/es'), true)
  assert.equal(urls.includes('https://casaventuras.com/fr'), true)
  assert.equal(urls.includes('https://casaventuras.com/es/'), false)
  assert.equal(urls.includes('https://casaventuras.com/fr/'), false)
  assert.equal(urls.includes('https://casaventuras.com/'), false)

  for (const entry of entries) {
    assert.equal(entry.url.endsWith('/es/'), false, entry.url)
    assert.equal(entry.url.endsWith('/fr/'), false, entry.url)
    const languages = entry.alternates?.languages ?? {}
    for (const href of Object.values(languages)) {
      assert.equal(typeof href, 'string')
      const url = String(href)
      assert.equal(url.endsWith('/es/'), false, url)
      assert.equal(url.endsWith('/fr/'), false, url)
      assert.equal(url === 'https://casaventuras.com/es/' || url === 'https://casaventuras.com/fr/', false, url)
    }
  }

  const home = entries.find(entry => entry.url === 'https://casaventuras.com')
  assert.ok(home, 'missing EN homepage loc')
  assert.deepEqual(home.alternates?.languages, LOCALE_HOME)

  const contact = entries.find(entry => entry.url === 'https://casaventuras.com/contact')
  assert.ok(contact, 'missing EN contact loc')
  assert.deepEqual(contact.alternates?.languages, {
    'x-default': 'https://casaventuras.com/contact',
    en: 'https://casaventuras.com/contact',
    es: 'https://casaventuras.com/es/contact',
    fr: 'https://casaventuras.com/fr/contact',
  })

  const esHome = entries.find(entry => entry.url === 'https://casaventuras.com/es')
  assert.deepEqual(esHome?.alternates?.languages, LOCALE_HOME)
  const frHome = entries.find(entry => entry.url === 'https://casaventuras.com/fr')
  assert.deepEqual(frHome?.alternates?.languages, LOCALE_HOME)
})

test('sitemap: each hreflang set has one url per language and no duplicate languages', () => {
  const expected = ['en', 'es', 'fr', 'x-default']
  const entries = buildSitemap()
  assert.ok(entries.length > 0)

  for (const entry of entries) {
    const languages = entry.alternates?.languages ?? {}
    const keys = Object.keys(languages)
    assert.equal(new Set(keys).size, keys.length, `duplicate hreflang on ${entry.url}`)
    assert.deepEqual([...keys].sort(), [...expected].sort(), entry.url)
  }

  for (const path of ['/', '/contact', '/tours/el-yunque', '/guides']) {
    const links = hreflangLinks(path)
    const langs = links.map(link => link.hreflang)
    assert.equal(new Set(langs).size, langs.length, `duplicate hreflang for ${path}`)
    assert.deepEqual([...langs].sort(), [...expected].sort())
    assert.deepEqual(languageMap(path), Object.fromEntries(links.map(link => [link.hreflang, link.href])))
    for (const link of links) {
      assert.equal(link.href.endsWith('/es/'), false, link.href)
      assert.equal(link.href.endsWith('/fr/'), false, link.href)
    }
  }
})

// Hits production. Skipped unless SITEMAP_LIVE=1 so `npm test` stays offline.
test('sitemap: every generated URL returns 200 with no redirect', {
  skip: process.env.SITEMAP_LIVE === '1' ? false : 'set SITEMAP_LIVE=1 to fetch casaventuras.com',
}, async () => {
  const urls = new Set<string>()
  for (const entry of buildSitemap()) {
    urls.add(entry.url)
    const languages = entry.alternates?.languages ?? {}
    for (const href of Object.values(languages)) urls.add(String(href))
  }

  const failures: string[] = []
  const pending = [...urls]
  const workers = Array.from({ length: Math.min(8, pending.length) }, async () => {
    while (pending.length > 0) {
      const url = pending.pop()
      if (!url) return
      try {
        const res = await fetch(url, {
          method: 'GET',
          redirect: 'manual',
          headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html' },
          signal: AbortSignal.timeout(20000),
        })
        await res.body?.cancel()
        if (res.status >= 300 && res.status < 400) {
          failures.push(`${res.status} ${url} -> ${res.headers.get('location') ?? ''}`)
        } else if (res.status !== 200) {
          failures.push(`${res.status} ${url}`)
        }
      } catch (error) {
        failures.push(`ERR ${url} ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  })
  await Promise.all(workers)
  assert.deepEqual(failures, [], `sitemap URLs that do not return 200 directly:\n${failures.join('\n')}`)
})
