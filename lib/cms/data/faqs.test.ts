import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generalFaqs, tourFaqs } from './faqs.en.ts'
import { tourFaqs as tourFaqsEs } from './faqs.es.ts'
import { tourFaqs as tourFaqsFr } from './faqs.fr.ts'
import { tours as toursEn } from './tours.en.ts'
import { tours as toursEs } from './tours.es.ts'
import { tours as toursFr } from './tours.fr.ts'
import { resolvePriceTokens, type HourlyPricePayload } from '../../bokun/hourly-prices.ts'
import type { BokunSnapshotMap } from '../../bokun/snapshot.ts'
import snapshotJson from './bokun-snapshot.json' with { type: 'json' }

const tours = toursEn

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
  assert.match(faq.answer, /^Yes — door-to-door: we pick you up at the door of your hotel, Airbnb or rental\. No meeting point\./)
  assert.match(faq.answer, /\{\{price:el-yunque\}\}\/person/)
})

const NOW = new Date('2026-12-05T12:00:00.000Z')

test('pickup answer prefers the hourly price and hides a snapshot-only amount', () => {
  const faq = generalFaqs.find(f => f.question === 'Do you include hotel pickup?')
  assert.ok(faq)
  assert.match(resolvePriceTokens(faq.answer, hourly, snapshot, { now: NOW }), /\$91\/person/)
  assert.match(resolvePriceTokens(faq.answer, null, snapshot, { now: NOW }), /See live prices/)
  assert.doesNotMatch(resolvePriceTokens(faq.answer, null, snapshot, { now: NOW }), /\$77/)
})

test('tourFaqs.catamaran price question is the flat boat price, not per person', () => {
  const cases = [
    {
      faqs: tourFaqs,
      locale: 'en' as const,
      boat: /whole boat/,
      perPerson: /per person/i,
    },
    {
      faqs: tourFaqsEs,
      locale: 'es' as const,
      boat: /todo el barco/,
      perPerson: /por persona/i,
    },
    {
      faqs: tourFaqsFr,
      locale: 'fr' as const,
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
  for (const { faqs, locale, boat, perPerson } of cases) {
    const faq = faqs['catamaran'].find(f => f.id === 'cat-inclusions')
    assert.ok(faq, 'catamaran inclusions FAQ must exist')
    assert.match(faq.question, /\{\{price:catamaran\}\}/)
    assert.match(faq.question, boat)
    assert.doesNotMatch(faq.question, perPerson)
    assert.match(resolvePriceTokens(faq.question, hourlyBoat, snapshot, { now: NOW }), /\$2100/)
    const hidden = resolvePriceTokens(faq.question, null, snapshot, { now: NOW, locale })
    assert.match(hidden, /See live prices|Ver precios en vivo|Voir les prix en direct/)
    assert.doesNotMatch(hidden, /\$2000/)
    assert.doesNotMatch(hidden, perPerson)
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

// CMS hour strings stay the displayed length. This local upper-bound check
// keeps El Yunque at 4–5h (PT5H) and salsa at 1h (PT1H). TouristTrip JSON-LD
// does not emit an ISO duration property.
function upperBoundIso(duration: string): string {
  const hours = duration.match(/\d+/g)
  assert.ok(hours, `no hour number in "${duration}"`)
  return `PT${Math.max(...hours.map(Number))}H`
}

test('El Yunque duration is 4–5h in EN, ES, and FR (schema upper bound PT5H)', () => {
  for (const [locale, list] of [['en', tours], ['es', toursEs], ['fr', toursFr]] as const) {
    const ey = list.find(t => t.slug === 'el-yunque')
    assert.ok(ey, `el-yunque missing in ${locale}`)
    assert.equal(ey.duration, '4–5h', `${locale} El Yunque duration`)
    assert.equal(upperBoundIso(ey.duration), 'PT5H')
  }
})

test('salsa duration stays 1h and catamaran duration is unchanged', () => {
  const catamaran: Record<string, string> = {
    en: 'Full day',
    es: 'Día completo',
    fr: 'Journée complète',
  }
  for (const [locale, list] of [['en', tours], ['es', toursEs], ['fr', toursFr]] as const) {
    const salsa = list.find(t => t.slug === 'salsa')
    const cata = list.find(t => t.slug === 'catamaran')
    assert.ok(salsa && cata, locale)
    assert.equal(salsa.duration, '1h', `${locale} salsa duration must stay 1h`)
    assert.equal(upperBoundIso(salsa.duration), 'PT1H')
    assert.equal(cata.duration, catamaran[locale], `${locale} catamaran duration`)
  }
})

test('El Yunque FAQ duration answers are 4–5 hours in EN, ES, and FR', () => {
  const expected = {
    en: '4 to 5 hours total including hotel pickup from San Juan, the guided jungle hike with ecosystem commentary, time at the natural waterslide and the river pools, and return transport.',
    es: 'De 4 a 5 horas en total, incluyendo la recogida en su hotel de San Juan, la caminata guiada por la selva con comentario ecológico, el tiempo en el tobogán natural y las pozas del río, y el regreso en transporte.',
    fr: "4 à 5 heures au total, incluant la prise en charge à l'hôtel à San Juan, la randonnée guidée en jungle avec commentaires sur l'écosystème, le temps au toboggan naturel et aux vasques de la rivière, puis le retour en transport.",
  }
  const byLocale = { en: tourFaqs, es: tourFaqsEs, fr: tourFaqsFr }
  for (const locale of ['en', 'es', 'fr'] as const) {
    const faq = byLocale[locale]['el-yunque'].find(f => f.id === 'ey-duration')
    assert.ok(faq, `${locale} ey-duration`)
    assert.equal(faq.answer, expected[locale])
    assert.doesNotMatch(faq.answer, /\b[67]\b/)
  }
})
