import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generalFaqs, tourFaqs } from './faqs.en.ts'
import { tourFaqs as tourFaqsEs } from './faqs.es.ts'
import { tourFaqs as tourFaqsFr } from './faqs.fr.ts'
import { tours } from './tours.en.ts'
import { tours as toursEs } from './tours.es.ts'
import { tours as toursFr } from './tours.fr.ts'

const here = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(here, '../../..')

const priceOf = (slug: string): number => {
  const t = tours.find(x => x.slug === slug)
  if (!t) throw new Error(`tour not found: ${slug}`)
  return t.price
}

// ─── Functional (regression): rendered strings still contain current prices ───

test('generalFaqs pickup answer contains current el-yunque price from tours.ts', () => {
  const price = priceOf('el-yunque')
  const faq = generalFaqs.find(f => f.question === 'Do you include hotel pickup?')
  assert.ok(faq, 'pickup FAQ must exist')
  assert.match(faq.answer, new RegExp(`\\$${price}/person`))
})

test('tourFaqs.catamaran price question contains current catamaran price from tours.ts', () => {
  const price = priceOf('catamaran')
  const faq = tourFaqs['catamaran'].find(f => /per person price\?/.test(f.question))
  assert.ok(faq, 'catamaran price FAQ must exist')
  assert.match(faq.question, new RegExp(`\\$${price} per person`))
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

// Same rule as components/SchemaOrg.tsx toISO8601Duration: the ISO
// duration is the upper bound of every hour number in the CMS string.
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
