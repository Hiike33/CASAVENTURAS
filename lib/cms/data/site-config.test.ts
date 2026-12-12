import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { siteConfig as en } from './site-config.en.ts'
import { siteConfig as es } from './site-config.es.ts'
import { siteConfig as fr } from './site-config.fr.ts'
import { tours as toursEn } from './tours.en.ts'
import { tours as toursEs } from './tours.es.ts'
import { tours as toursFr } from './tours.fr.ts'
import { generalFaqs as faqsEn } from './faqs.en.ts'
import { generalFaqs as faqsEs } from './faqs.es.ts'
import { generalFaqs as faqsFr } from './faqs.fr.ts'

// Office facts confirmed by Elie Belkheir. The street is the office only.
// Coordinates are the OpenStreetMap Nominatim hit for the building
// "1118, Calle Piccioni", cited 2026-12-04. Do not substitute either.

const OFFICE = {
  streetAddress: '1118 Calle Piccioni',
  postalCode: '00907',
  addressLocality: 'San Juan',
  addressRegion: 'PR',
  addressCountry: 'US',
} as const

const OFFICE_GEO = {
  latitude: 18.4549408,
  longitude: -66.0741193,
} as const

const CERTIFIER = 'Puerto Rico Tourism Company'

const here = dirname(fileURLToPath(import.meta.url))
const footerSource = readFileSync(resolve(here, '../../../components/Footer.tsx'), 'utf-8')
const messagesDir = resolve(here, '../../../messages')

function assertOfficeFacts(config: typeof en, label: string) {
  assert.deepEqual(config.registeredAddress, OFFICE, `${label} office address`)
  assert.deepEqual(config.geo, OFFICE_GEO, `${label} office coordinates`)
  assert.equal(config.viator?.rating, 4.8, `${label} Viator rating`)
  assert.deepEqual(Object.keys(config.viator ?? {}).sort(), ['rating'], `${label} Viator has no review count`)
  assert.equal(config.certification?.recognizedBy, CERTIFIER, `${label} certifier`)
  assert.deepEqual(
    Object.keys(config.certification ?? {}).sort(),
    ['recognizedBy'],
    `${label} certification has no license number`,
  )
  assert.equal(
    config.social.viator,
    'https://www.viator.com/tours/San-Juan/Rainforest-Waterfall-experience-Heart-of-El-Yunque/d903-275911P1',
    `${label} Viator sameAs`,
  )
  assert.equal(config.social.instagram, 'https://www.instagram.com/casa_venturas/', `${label} Instagram sameAs`)
  assert.equal(config.social.youtube, 'https://www.youtube.com/@casa_venturas', `${label} YouTube channel`)
  assert.equal(config.social.youtube.includes('watch?v='), false, `${label} YouTube is not a video URL`)
  assert.equal(config.social.getYourGuide, undefined, `${label} has no extra social placeholder`)
  assert.equal(config.social.facebook, undefined, `${label} has no Facebook placeholder`)
  assert.equal(config.social.wikidata, undefined, `${label} has no Wikidata placeholder`)
  assert.equal('foundingDate' in config, false, `${label} founding stays unset`)
  assert.doesNotMatch(config.location, /Piccioni|1118/, `${label} public location is not the office street`)
}

test('public hours close at 6:00 PM AST in EN, ES, and FR', () => {
  assert.equal(en.hours, 'Mon–Sun · 7:00 AM – 6:00 PM AST')
  assert.equal(es.hours, 'Lun–Dom · 7:00 AM – 6:00 PM AST')
  assert.equal(fr.hours, en.hours)
  assert.doesNotMatch(en.hours, /8:00 PM/)
  assert.doesNotMatch(es.hours, /8:00 PM/)
})

test('EN, ES, and FR site config publish the same office facts', () => {
  assertOfficeFacts(en, 'en')
  assertOfficeFacts(es, 'es')
  assertOfficeFacts(fr, 'fr')
  assert.equal(fr, en, 'FR re-exports the EN config')
})

test('office street is not a tour meeting point or pickup address', () => {
  for (const [label, tours] of [['en', toursEn], ['es', toursEs], ['fr', toursFr]] as const) {
    for (const tour of tours) {
      const blob = [tour.address, tour.pickup, tour.heroTag, tour.description].filter(Boolean).join(' ')
      assert.doesNotMatch(blob, /Piccioni|1118 Calle/, `${label} ${tour.slug} must not send guests to the office`)
    }
  }
  const salsa = toursEn.find(tour => tour.slug === 'salsa')
  assert.ok(salsa?.geo)
  assert.deepEqual(salsa.geo, { latitude: 18.4527, longitude: -66.0723 })
  assert.notDeepEqual(salsa.geo, en.geo, 'salsa rooftop pin stays distinct from the office')
})

test('footer publishes the Viator rating and certification, not the office street', () => {
  assert.match(footerSource, /t\('viatorRating', \{ rating: siteConfig\.viator\.rating\.toFixed\(1\) \}\)/)
  assert.match(footerSource, /t\('certifiedBy', \{ name: siteConfig\.certification\.recognizedBy \}\)/)
  assert.doesNotMatch(footerSource, /streetAddress|Calle Piccioni|1118/)
})

test('Organization sameAs reads the two supplied profiles and no others are set', () => {
  const schema = readFileSync(resolve(here, '../../../lib/schema/organization.ts'), 'utf-8')
  const orgStart = schema.indexOf('function buildOrganization')
  assert.ok(orgStart !== -1, 'buildOrganization lives in lib/schema/organization.ts')
  const org = schema.slice(orgStart)
  assert.match(org, /siteConfig\.social\.viator/)
  assert.match(org, /siteConfig\.social\.instagram/)
  for (const config of [en, es, fr]) {
    const sameAs = [
      config.tripAdvisor.url,
      config.social.youtube,
      config.social.viator,
      config.social.getYourGuide,
      config.social.opencorporates,
      config.social.instagram,
      config.social.facebook,
      config.social.wikidata,
    ].filter((url): url is string => Boolean(url))
    assert.deepEqual(sameAs, [
      config.tripAdvisor.url,
      config.social.youtube,
      'https://www.viator.com/tours/San-Juan/Rainforest-Waterfall-experience-Heart-of-El-Yunque/d903-275911P1',
      'https://opencorporates.com/companies/pr/460115-1511',
      'https://www.instagram.com/casa_venturas/',
    ])
  }
})

test('contact page has no #10 of and shows the Viator proof used on cruise and partners', () => {
  const page = readFileSync(resolve(here, '../../../app/[locale]/contact/page.tsx'), 'utf-8')
  assert.doesNotMatch(page, /#10 of/)
  assert.doesNotMatch(page, /rankings\[0\]/)
  assert.match(page, /faq\.id !== 'gen-tripadvisor'/)
  assert.match(page, /t\('viatorProof'\)/)
  const expected = {
    en: '4.8 on Viator · 3,081 reviews',
    es: '4.8 en Viator · 3,081 reseñas',
    fr: '4.8 sur Viator · 3 081 avis',
  } as const
  for (const locale of ['en', 'es', 'fr'] as const) {
    const messages = JSON.parse(readFileSync(resolve(messagesDir, `${locale}.json`), 'utf-8'))
    assert.equal(messages.ContactPage.viatorProof, expected[locale])
    assert.doesNotMatch(JSON.stringify(messages.ContactPage), /#10 of/)
  }
  for (const faqs of [faqsEn, faqsEs, faqsFr]) {
    const shown = faqs.filter(faq => faq.id !== 'gen-tripadvisor')
    assert.equal(shown.some(faq => faq.answer.includes('#10 of')), false)
    assert.equal(faqs.some(faq => faq.id === 'gen-tripadvisor'), true)
  }
})

test('footer copy keeps the certifier name in config and does not invent a count', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const messages = JSON.parse(readFileSync(resolve(messagesDir, `${locale}.json`), 'utf-8'))
    assert.match(messages.Footer.certifiedBy, /\{name\}/)
    assert.doesNotMatch(messages.Footer.certifiedBy, /Puerto Rico Tourism|licen[cs]/i)
    assert.match(messages.Footer.viatorRating, /\{rating\}/)
    assert.doesNotMatch(messages.Footer.viatorRating, /3,000|4\.8/)
  }
})
