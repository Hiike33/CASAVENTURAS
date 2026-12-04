import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generalFaqs, tourFaqs } from './faqs.en.ts'
import { tourFaqs as tourFaqsEs } from './faqs.es.ts'
import { tourFaqs as tourFaqsFr } from './faqs.fr.ts'
import { resolvePriceTokens, type HourlyPricePayload } from '../../bokun/hourly-prices.ts'
import type { BokunSnapshotMap } from '../../bokun/snapshot.ts'
import snapshotJson from './bokun-snapshot.json' with { type: 'json' }

const here = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(here, '../../..')
const snapshot = snapshotJson as BokunSnapshotMap

const hourly: HourlyPricePayload = {
  v: 1,
  updatedAt: '2026-12-05T00:00:00.000Z',
  tours: {
    'el-yunque': { price: 91, pricedPerPerson: true, currency: 'USD', productId: 448405 },
  },
}

// ─── Functional: price tokens resolve from KV, then the snapshot file ───

test('generalFaqs pickup answer keeps a price token instead of a hardcoded amount', () => {
  const faq = generalFaqs.find(f => f.question === 'Do you include hotel pickup?')
  assert.ok(faq, 'pickup FAQ must exist')
  assert.match(faq.answer, /\{\{price:el-yunque\}\}\/person/)
})

test('pickup answer prefers the hourly price and falls back to the snapshot', () => {
  const faq = generalFaqs.find(f => f.question === 'Do you include hotel pickup?')
  assert.ok(faq)
  assert.match(resolvePriceTokens(faq.answer, hourly, snapshot), /\$91\/person/)
  assert.match(resolvePriceTokens(faq.answer, null, snapshot), /\$77\/person/)
})

test('tourFaqs.catamaran price question is the flat boat price, not per person', () => {
  const cases = [
    {
      faqs: tourFaqs,
      boat: /whole boat/,
      perPerson: /per person/i,
    },
    {
      faqs: tourFaqsEs,
      boat: /todo el barco/,
      perPerson: /por persona/i,
    },
    {
      faqs: tourFaqsFr,
      boat: /tout le bateau/,
      perPerson: /par personne/i,
    },
  ]
  const hourlyBoat: HourlyPricePayload = {
    v: 1,
    updatedAt: '2026-12-05T00:00:00.000Z',
    tours: {
      catamaran: { price: 2100, pricedPerPerson: false, currency: 'USD', productId: 1134501 },
    },
  }
  for (const { faqs, boat, perPerson } of cases) {
    const faq = faqs['catamaran'].find(f => f.id === 'cat-inclusions')
    assert.ok(faq, 'catamaran inclusions FAQ must exist')
    assert.match(faq.question, /\{\{price:catamaran\}\}/)
    assert.match(faq.question, boat)
    assert.doesNotMatch(faq.question, perPerson)
    assert.match(resolvePriceTokens(faq.question, hourlyBoat, snapshot), /\$2100/)
    assert.match(resolvePriceTokens(faq.question, null, snapshot), /\$2000/)
    assert.doesNotMatch(resolvePriceTokens(faq.question, null, snapshot), perPerson)
  }
})

// ─── E2E (source-level regression): no hardcoded price literals ───
// These assert the refactor is in place. Fail before fix, pass after.

test('faqs.en.ts source has no hardcoded $89 or $249 string literal', () => {
  const src = readFileSync(resolve(here, 'faqs.en.ts'), 'utf-8')
  // Strip all comments to avoid false positives from doc comments
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
  assert.doesNotMatch(code, /["']\s*[^"']*\$89[^"']*\s*["']/,
    'faqs.en.ts must not contain a string literal with hardcoded $89; use template literal with priceOf(el-yunque)')
  assert.doesNotMatch(code, /["']\s*[^"']*\$249[^"']*\s*["']/,
    'faqs.en.ts must not contain a string literal with hardcoded $249; use template literal with priceOf(catamaran)')
})

test('catamaran/page.tsx metadata description uses tour.description (not hardcoded)', () => {
  const src = readFileSync(resolve(projectRoot, 'app/[locale]/tours/catamaran/page.tsx'), 'utf-8')
  // After D-018 refactor, generateMetadata is async and description sources
  // tour.description directly. Test that no string literal with $249 leaks in.
  assert.doesNotMatch(src, /description:\s*['"`][^'"`]*\$249/,
    'description must reference tour.description, not a string literal with $249')
})

test('salsa/page.tsx metadata description uses tour.description (not hardcoded)', () => {
  const src = readFileSync(resolve(projectRoot, 'app/[locale]/tours/salsa/page.tsx'), 'utf-8')
  assert.doesNotMatch(src, /description:\s*['"`][^'"`]*\$65/,
    'description must reference tour.description, not a string literal with $65')
})
