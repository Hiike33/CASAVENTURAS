import { test } from 'node:test'
import assert from 'node:assert/strict'
import { privacy, terms, cookies } from '../lib/cms/data/legal.en.ts'
import { articles } from '../lib/cms/data/articles.en.ts'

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
