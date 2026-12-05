import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { enrichToursWithSnapshot, type BokunSnapshotMap } from '../../bokun/snapshot.ts'
import { withResolvedSeoPrice } from '../../bokun/display-price.ts'
import { generalFaqs as generalFaqsEn, tourFaqs as tourFaqsEn } from './faqs.en.ts'
import { generalFaqs as generalFaqsEs, tourFaqs as tourFaqsEs } from './faqs.es.ts'
import { generalFaqs as generalFaqsFr, tourFaqs as tourFaqsFr } from './faqs.fr.ts'
import { tours as toursEn } from './tours.en.ts'
import { tours as toursEs } from './tours.es.ts'
import { tours as toursFr } from './tours.fr.ts'
import bokunSnapshot from './bokun-snapshot.json' with { type: 'json' }

// Duration checks below use the EN tour and FAQ lists under these names.
const tours = toursEn
const tourFaqs = tourFaqsEn

const here = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(here, '../../..')
const snapshot = bokunSnapshot as BokunSnapshotMap

const enrichedOf = (list: typeof toursEn, slug: string) => {
  const t = enrichToursWithSnapshot(list, snapshot).find(x => x.slug === slug)
  if (!t) throw new Error(`tour not found: ${slug}`)
  return t
}

const PICKUP = {
  en: { faqs: generalFaqsEn, question: 'Do you include hotel pickup?', unit: '/person' },
  es: { faqs: generalFaqsEs, question: '¿Incluyen recogida en el hotel?', unit: '/persona' },
  fr: { faqs: generalFaqsFr, question: "Proposez-vous une prise en charge à l'hôtel ?", unit: ' par personne' },
} as const

const CAT_UNIT = { en: 'per boat', es: 'por barco', fr: 'par bateau' } as const
const CAT_FAQS = { en: tourFaqsEn, es: tourFaqsEs, fr: tourFaqsFr } as const
const RAW = { en: toursEn, es: toursEs, fr: toursFr } as const

// ─── Functional: rendered FAQ strings use the snapshot price ───

for (const locale of ['en', 'es', 'fr'] as const) {
  test(`${locale} pickup FAQ uses the snapshot El Yunque price, per person`, () => {
    const snap = enrichedOf(RAW[locale], 'el-yunque')
    const raw = RAW[locale].find(t => t.slug === 'el-yunque')
    assert.notEqual(snap.pricedPerPerson, false)
    const faq = PICKUP[locale].faqs.find(f => f.question === PICKUP[locale].question)
    assert.ok(faq, 'pickup FAQ must exist')
    assert.match(faq.answer, new RegExp(`\\$${snap.price}${PICKUP[locale].unit}`))
    if (raw && raw.price !== snap.price) {
      assert.doesNotMatch(faq.answer, new RegExp(`\\$${raw.price}\\b`))
    }
  })

  test(`${locale} catamaran FAQ uses the snapshot flat price, per boat`, () => {
    const snap = enrichedOf(RAW[locale], 'catamaran')
    const raw = RAW[locale].find(t => t.slug === 'catamaran')
    assert.equal(snap.pricedPerPerson, false)
    const faq = CAT_FAQS[locale].catamaran.find(f => f.id === 'cat-inclusions')
    assert.ok(faq, 'catamaran price FAQ must exist')
    assert.match(faq.question, new RegExp(`\\$${snap.price} ${CAT_UNIT[locale]}`))
    assert.doesNotMatch(faq.question, /per person|por persona|par personne/)
    if (raw && raw.price !== snap.price) {
      assert.doesNotMatch(faq.question, new RegExp(`\\$${raw.price}\\b`))
    }
  })
}

// ─── Source: no hardcoded $89 or $249 in FAQ copy or meta descriptions ───

const CONTENT_FILES = [
  'faqs.en.ts',
  'faqs.es.ts',
  'faqs.fr.ts',
  'tours.en.ts',
  'tours.es.ts',
  'tours.fr.ts',
]

test('FAQ and tour content files have no hardcoded $89 or $249 literal', () => {
  for (const file of CONTENT_FILES) {
    const src = readFileSync(resolve(here, file), 'utf-8')
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    assert.doesNotMatch(
      code,
      /\$(89|249)\b/,
      `${file} must not hardcode $89 or $249; read the snapshot price`,
    )
  }
})

test('El Yunque meta descriptions resolve {price} from the snapshot, not $89', () => {
  for (const locale of ['en', 'es'] as const) {
    const snap = enrichedOf(RAW[locale], 'el-yunque')
    const resolved = withResolvedSeoPrice(snap)
    assert.match(resolved.seoDescription ?? '', new RegExp(`\\$${snap.price}\\b`))
    assert.doesNotMatch(resolved.seoDescription ?? '', /\$(89|249)\b/)
    assert.match(RAW[locale].find(t => t.slug === 'el-yunque')?.seoDescription ?? '', /\{price\}/)
  }
  const fr = RAW.fr.find(t => t.slug === 'el-yunque')
  assert.doesNotMatch(fr?.seoDescription ?? '', /\$(89|249)\b/)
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
