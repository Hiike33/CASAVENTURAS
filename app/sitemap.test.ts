import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { privacy, terms, cookies } from '../lib/cms/data/legal.en.ts'
import { articles } from '../lib/cms/data/articles.en.ts'
import { articles as articlesEs } from '../lib/cms/data/articles.es.ts'
import { articles as articlesFr } from '../lib/cms/data/articles.fr.ts'
import sitemap from './sitemap.ts'

// Date tests check the source data consumed by app/sitemap.ts.
// The URL test calls sitemap() and fails if a locale home is emitted
// with a trailing slash (https://casaventuras.com/es/ or /fr/).

const LOCALE_HOME_WITH_SLASH = [
  'https://casaventuras.com/es/',
  'https://casaventuras.com/fr/',
] as const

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

test('sitemap: articles all have historical updatedAt dates', () => {
  // A revision may be dated the UTC day it ships, so updatedAt may equal
  // today. A later day is still a failure.
  const today = new Date().toISOString().split('T')[0]
  for (const article of articles) {
    assert.match(article.updatedAt, ISO_DATE, `"${article.slug}" updatedAt not ISO`)
    assert.ok(article.updatedAt <= today, `"${article.slug}" updatedAt ${article.updatedAt} is in the future`)
  }
})

test('sitemap: legal pages have distinct dates (not all identical)', () => {
  const dates = new Set([privacy.lastUpdated, terms.lastUpdated, cookies.lastUpdated])
  assert.ok(dates.size > 1, 'all legal pages share the same lastUpdated — suspicious')
})

function emittedUrls(entries: ReturnType<typeof sitemap>): string[] {
  return entries.flatMap(entry => {
    const languages = entry.alternates?.languages ?? {}
    const hrefs = Object.values(languages).filter((href): href is string => typeof href === 'string')
    return [entry.url, ...hrefs]
  })
}

test('sitemap: locale homes are /es and /fr, never /es/ or /fr/', () => {
  const entries = sitemap()
  const urls = emittedUrls(entries)

  for (const url of urls) {
    assert.equal(
      (LOCALE_HOME_WITH_SLASH as readonly string[]).includes(url),
      false,
      `sitemap emitted ${url}`,
    )
  }

  const homes = entries.filter(entry =>
    entry.url === 'https://casaventuras.com' ||
    entry.url === 'https://casaventuras.com/es' ||
    entry.url === 'https://casaventuras.com/fr',
  )
  assert.equal(homes.length, 3)
  for (const entry of homes) {
    assert.deepEqual(entry.alternates?.languages, {
      'x-default': 'https://casaventuras.com',
      en: 'https://casaventuras.com',
      es: 'https://casaventuras.com/es',
      fr: 'https://casaventuras.com/fr',
    })
  }

  assert.equal(urls.includes('https://casaventuras.com/es/contact'), true)
  assert.equal(urls.includes('https://casaventuras.com/fr/contact'), true)
})

test('sitemap: x-default matches the EN url, and routes without a CMS date use the deploy day', () => {
  const entries = sitemap()
  assert.equal(entries.length, 90)
  for (const entry of entries) {
    const languages = entry.alternates?.languages ?? {}
    assert.equal(languages['x-default'], languages.en, entry.url)
  }
  for (const url of [
    'https://casaventuras.com',
    'https://casaventuras.com/contact',
    'https://casaventuras.com/sms',
    'https://casaventuras.com/tours/el-yunque',
    'https://casaventuras.com/tours/catamaran',
    'https://casaventuras.com/tours/salsa',
  ]) {
    const entry = entries.find(item => item.url === url)
    assert.equal(entry?.lastModified?.toISOString().slice(0, 10), '2026-12-08', url)
  }
  const privacyEntry = entries.find(entry => entry.url === 'https://casaventuras.com/privacy')
  assert.equal(privacyEntry?.lastModified?.toISOString().slice(0, 10), privacy.lastUpdated)
})

test('sitemap: guide lastmod is that locale updatedAt, and other pages keep their dates', () => {
  const entries = sitemap()
  const day = (url: string) =>
    entries.find(entry => entry.url === url)?.lastModified?.toISOString().slice(0, 10)

  assert.equal(day('https://casaventuras.com'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/es'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/fr'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/contact'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/es/contact'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/sms'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/tours/el-yunque'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/es/tours/catamaran'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/fr/tours/salsa'), '2026-12-08')
  assert.equal(day('https://casaventuras.com/guides'), '2026-05-30')
  assert.equal(day('https://casaventuras.com/es/guides'), '2026-05-30')
  assert.equal(day('https://casaventuras.com/fr/guides'), '2026-05-30')
  assert.equal(day('https://casaventuras.com/partners'), '2026-12-05')
  assert.equal(day('https://casaventuras.com/privacy'), privacy.lastUpdated)
  assert.equal(day('https://casaventuras.com/terms'), terms.lastUpdated)
  assert.equal(day('https://casaventuras.com/cookies'), cookies.lastUpdated)

  for (const article of articles) {
    assert.equal(day(`https://casaventuras.com/guides/${article.slug}`), article.updatedAt)
  }
  for (const article of articlesEs) {
    assert.equal(day(`https://casaventuras.com/es/guides/${article.slug}`), article.updatedAt)
  }
  for (const article of articlesFr) {
    assert.equal(day(`https://casaventuras.com/fr/guides/${article.slug}`), article.updatedAt)
  }
})

test('sitemap source does not stamp lastmod with the build clock', () => {
  const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'sitemap.ts'), 'utf8')
  assert.doesNotMatch(src, /new Date\(\s*\)/)
})
