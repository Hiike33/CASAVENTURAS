import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { en } from './geo-pages.en.ts'
import { es } from './geo-pages.es.ts'
import { fr } from './geo-pages.fr.ts'
import { tourFaqs as tourFaqsEn } from './faqs.en.ts'
import { tourFaqs as tourFaqsEs } from './faqs.es.ts'
import { tourFaqs as tourFaqsFr } from './faqs.fr.ts'
import { GEO_LASTMOD, GEO_SLUGS } from '../../geo/paths.ts'
import { buildGeoFaqPage } from '../../geo/faq-jsonld.ts'
import { resolveGeoTokens, withGeoVars } from '../../geo/tokens.ts'

const here = dirname(fileURLToPath(import.meta.url))
const project = resolve(here, '../../..')
const bundles = { en, es, fr } as const
const LOCALES = ['en', 'es', 'fr'] as const

const snapshotJson = JSON.parse(readFileSync(resolve(here, 'bokun-snapshot.json'), 'utf8')) as {
  'el-yunque': { ratePrices: Array<{ pricePerCategoryUnit: Array<{ amount: number }> }> }
}
const price = snapshotJson['el-yunque'].ratePrices[0].pricePerCategoryUnit[0].amount
const vars = { price, email: 'guest@example.com', phone: '+1 000 000 0000' }

const HARD_PRICE = /\$\d+/

function read(path: string) {
  return readFileSync(resolve(project, path), 'utf8')
}

test('geo pages: snapshot El Yunque price is a positive number used only as a fixture', () => {
  assert.equal(typeof price, 'number')
  assert.ok(price > 0)
})

test('geo pages: five slugs, three locales, fifteen localized URLs', () => {
  assert.deepEqual(GEO_SLUGS, [
    'el-yunque-tour-for-cruise-passengers',
    'el-yunque-tour-with-hotel-pickup-san-juan',
    'el-yunque-tour-for-kids-and-non-swimmers',
    'el-yunque-tour-comparison',
    'partners',
  ])
  const urls = LOCALES.flatMap(locale =>
    GEO_SLUGS.map(slug =>
      locale === 'en'
        ? `https://casaventuras.com/${slug}`
        : `https://casaventuras.com/${locale}/${slug}`,
    ),
  )
  assert.equal(urls.length, 15)
  assert.equal(new Set(urls).size, 15)
})

test('geo pages: meta title and description stay within 160 characters', () => {
  for (const locale of LOCALES) {
    for (const page of bundles[locale].pages) {
      const resolved = resolveGeoTokens(page.meta, vars)
      assert.ok(page.title.length > 0, `${locale} ${page.slug} missing title`)
      assert.ok(page.meta.length <= 160, `${locale} ${page.slug} meta is ${page.meta.length} chars`)
      assert.ok(
        resolved.length <= 160,
        `${locale} ${page.slug} resolved meta is ${resolved.length} chars: ${resolved}`,
      )
      assert.equal(resolved.includes('{price}'), false, `${locale} ${page.slug} meta left a price token`)
    }
  }
})

test('geo pages: FAQPage JSON-LD is built from every page FAQ', () => {
  const builder = read('lib/geo/faq-jsonld.ts')
  assert.match(builder, /'@type': 'FAQPage'/)
  const landing = read('components/GeoLanding.tsx')
  assert.match(landing, /buildGeoFaqPage/)
  assert.match(landing, /application\/ld\+json/)
  assert.match(landing, /<Breadcrumb/)
  for (const locale of LOCALES) {
    for (const page of bundles[locale].pages) {
      const filled = withGeoVars(page, vars)
      const ld = buildGeoFaqPage({
        pageUrl: `https://casaventuras.com/${page.slug}`,
        locale,
        faqs: filled.faqs,
      })
      assert.equal(ld['@type'], 'FAQPage')
      assert.equal(ld.mainEntity.length, page.faqs.length)
      assert.ok(page.faqs.length >= 3, `${page.slug} needs a visible FAQ`)
      for (const entity of ld.mainEntity) {
        assert.equal(entity['@type'], 'Question')
        assert.equal(entity.acceptedAnswer['@type'], 'Answer')
        assert.ok(entity.name.length > 0)
        assert.ok(entity.acceptedAnswer.text.length > 0)
        assert.equal(entity.acceptedAnswer.text.includes('{price}'), false)
        assert.equal(entity.acceptedAnswer.text.includes('{email}'), false)
      }
    }
  }
})

test('geo pages: no hardcoded dollar amount in copy, landing, or routes', () => {
  const files = [
    'lib/cms/data/geo-pages.en.ts',
    'lib/cms/data/geo-pages.es.ts',
    'lib/cms/data/geo-pages.fr.ts',
    'lib/geo/tokens.ts',
    'lib/geo/faq-jsonld.ts',
    'components/GeoLanding.tsx',
    'components/Footer.tsx',
    'app/sitemap.ts',
    'app/[locale]/partners/page.tsx',
    'app/[locale]/el-yunque-tour-for-cruise-passengers/page.tsx',
    'app/[locale]/el-yunque-tour-with-hotel-pickup-san-juan/page.tsx',
    'app/[locale]/el-yunque-tour-for-kids-and-non-swimmers/page.tsx',
    'app/[locale]/el-yunque-tour-comparison/page.tsx',
  ]
  for (const file of files) {
    const src = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    assert.doesNotMatch(src, HARD_PRICE, `${file} hardcodes a dollar amount`)
  }
  const landing = read('components/GeoLanding.tsx')
  assert.match(landing, /getTour\(\s*'el-yunque'/)
  assert.match(landing, /siteConfig\.phone/)
  assert.match(landing, /siteConfig\.whatsapp/)
  assert.match(landing, /href="\/tours\/el-yunque"/)
  assert.match(landing, /elie@casaventuras\.com/)
  assert.doesNotMatch(landing, /micasaventuras@gmail\.com/)
  assert.doesNotMatch(landing, /787/)
})

test('geo pages: price-bearing copy uses the {price} token', () => {
  for (const locale of LOCALES) {
    const pages = Object.fromEntries(bundles[locale].pages.map(page => [page.slug, page]))
    assert.match(pages['el-yunque-tour-for-cruise-passengers'].meta, /\{price\}/)
    assert.match(pages['el-yunque-tour-with-hotel-pickup-san-juan'].meta, /\{price\}/)
    const cruisePrice = pages['el-yunque-tour-for-cruise-passengers'].faqs.find(faq => faq.id === 'cruise-price')
    const hotelPrice = pages['el-yunque-tour-with-hotel-pickup-san-juan'].faqs.find(faq => faq.id === 'hotel-price')
    assert.match(cruisePrice?.answer ?? '', /\{price\}/)
    assert.match(hotelPrice?.answer ?? '', /\{price\}/)
    const table = pages['el-yunque-tour-comparison'].sections.find(section => section.kind === 'table')
    assert.ok(table && table.kind === 'table')
    const priceRow = table.rows.find(row => row.some(cell => cell.includes('{price}')))
    assert.ok(priceRow, `${locale} comparison table is missing the {price} token`)
    const resolved = resolveGeoTokens(priceRow[1], vars)
    assert.match(resolved, new RegExp(`\\$${price}\\b`))
    assert.equal(resolved.includes('{price}'), false)
  }
})

test('geo pages: partners use elie@ and WhatsApp stays on siteConfig', () => {
  for (const file of ['geo-pages.en.ts', 'geo-pages.es.ts', 'geo-pages.fr.ts']) {
    const src = readFileSync(resolve(here, file), 'utf8')
    assert.doesNotMatch(src, /787/)
    assert.doesNotMatch(src, /micasaventuras@gmail\.com/)
    assert.match(src, /elie@casaventuras\.com/)
  }
  for (const locale of LOCALES) {
    const partners = bundles[locale].pages.find(page => page.slug === 'partners')
    assert.ok(partners)
    assert.match(partners.intro, /elie@casaventuras\.com/)
    assert.equal(partners.cta, 'partner')
    const others = bundles[locale].pages.filter(page => page.slug !== 'partners')
    for (const page of others) {
      assert.equal(JSON.stringify(page).includes('elie@casaventuras.com'), false)
    }
  }
})

test('geo pages: cruise page names a cruise pickup spot and never a meeting point', () => {
  const forbidden = {
    en: /meeting point/i,
    es: /punto de encuentro/i,
    fr: /point de rendez-vous/i,
  }
  const label = {
    en: 'Cruise pickup spot',
    es: 'Punto de recogida del crucero',
    fr: 'Point de prise en charge croisière',
  }
  for (const locale of LOCALES) {
    const cruise = bundles[locale].pages.find(page => page.slug === 'el-yunque-tour-for-cruise-passengers')
    assert.ok(cruise)
    const copy = JSON.stringify(cruise)
    assert.doesNotMatch(copy, forbidden[locale], `${locale} cruise page still says meeting point`)
    assert.match(copy, new RegExp(label[locale].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.match(copy, /Walgreens/)
    assert.match(copy, /100 Calle Brumbaugh/)
    assert.match(copy, /Pier 3/)
  }
})

test('geo pages: door-to-door wording on the hotel pickup page', () => {
  const phrase = {
    en: /door-to-door/,
    es: /recogida puerta a puerta/,
    fr: /prise en charge à votre porte/,
  }
  for (const locale of LOCALES) {
    const hotel = bundles[locale].pages.find(page => page.slug === 'el-yunque-tour-with-hotel-pickup-san-juan')
    assert.ok(hotel)
    assert.match(`${hotel.title} ${hotel.meta} ${hotel.h1} ${hotel.intro}`, phrase[locale])
    const cruise = bundles[locale].pages.find(page => page.slug === 'el-yunque-tour-for-cruise-passengers')
    assert.ok(cruise)
    assert.doesNotMatch(`${cruise.h1} ${cruise.intro}`, /door-to-door|recogida puerta a puerta|prise en charge à votre porte/)
  }
})

test('geo pages: hotel Recreation.gov answer matches the existing El Yunque FAQ', () => {
  const expected = {
    en: tourFaqsEn['el-yunque'].find(faq => faq.id === 'ey-reservation-gov')?.answer,
    es: tourFaqsEs['el-yunque'].find(faq => faq.id === 'ey-reservation-gov')?.answer,
    fr: tourFaqsFr['el-yunque'].find(faq => faq.id === 'ey-reservation-gov')?.answer,
  }
  for (const locale of LOCALES) {
    const hotel = bundles[locale].pages.find(page => page.slug === 'el-yunque-tour-with-hotel-pickup-san-juan')
    const answer = hotel?.faqs.find(faq => faq.id === 'hotel-recreation')?.answer
    assert.ok(expected[locale])
    assert.equal(answer, expected[locale])
  }
})

test('geo pages: locale bundles share slugs, FAQ ids, and section shape', () => {
  for (const locale of LOCALES) {
    assert.deepEqual(bundles[locale].pages.map(page => page.slug), [...GEO_SLUGS])
    for (const page of bundles[locale].pages) {
      assert.ok(page.h1.length > 0)
      assert.ok(page.intro.length > 20, `${locale} ${page.slug} intro is not answer-first`)
      assert.ok(page.sections.length > 0)
    }
  }
  for (const slug of GEO_SLUGS) {
    const ids = LOCALES.map(locale =>
      bundles[locale].pages.find(page => page.slug === slug)?.faqs.map(faq => faq.id).join('|'),
    )
    assert.equal(ids[1], ids[0], `ES FAQ ids drifted on ${slug}`)
    assert.equal(ids[2], ids[0], `FR FAQ ids drifted on ${slug}`)
    const kinds = LOCALES.map(locale =>
      bundles[locale].pages.find(page => page.slug === slug)?.sections.map(section => section.kind).join('|'),
    )
    assert.equal(kinds[1], kinds[0], `ES sections drifted on ${slug}`)
    assert.equal(kinds[2], kinds[0], `FR sections drifted on ${slug}`)
  }
})

test('sitemap: geo URLs use the confirmed lastmod, once per locale', () => {
  assert.match(GEO_LASTMOD, /^\d{4}-\d{2}-\d{2}$/)
  const today = new Date().toISOString().split('T')[0]
  assert.ok(GEO_LASTMOD <= today, `${GEO_LASTMOD} is in the future`)
  assert.equal(GEO_LASTMOD, '2026-12-05')
  const sitemap = read('app/sitemap.ts')
  assert.match(sitemap, /GEO_SLUGS/)
  assert.match(sitemap, /new Date\(GEO_LASTMOD\)/)
  assert.match(sitemap, /routing\.locales\.flatMap/)
  for (const slug of GEO_SLUGS) {
    assert.match(read('lib/geo/paths.ts'), new RegExp(slug))
  }
})

test('footer: Plan your trip links the five geo pages', () => {
  const footer = read('components/Footer.tsx')
  assert.match(footer, /planYourTrip/)
  assert.match(footer, /planCruise[\s\S]{0,120}GEO_SLUGS\[0\]/)
  assert.match(footer, /planPickup[\s\S]{0,120}GEO_SLUGS\[1\]/)
  assert.match(footer, /planFamilies[\s\S]{0,120}GEO_SLUGS\[2\]/)
  assert.match(footer, /planCompare[\s\S]{0,120}GEO_SLUGS\[3\]/)
  assert.match(footer, /planPartners[\s\S]{0,120}GEO_SLUGS\[4\]/)
  for (const locale of LOCALES) {
    const messages = JSON.parse(read(`messages/${locale}.json`))
    for (const key of ['planYourTrip', 'planCruise', 'planPickup', 'planFamilies', 'planCompare', 'planPartners']) {
      assert.equal(typeof messages.Footer[key], 'string')
      assert.ok(messages.Footer[key].length > 0, `${locale} Footer.${key} is empty`)
    }
  }
  const enMessages = JSON.parse(read('messages/en.json'))
  const esMessages = JSON.parse(read('messages/es.json'))
  const frMessages = JSON.parse(read('messages/fr.json'))
  assert.equal(enMessages.Footer.planYourTrip, 'Plan your trip')
  assert.notEqual(esMessages.Footer.planYourTrip, enMessages.Footer.planYourTrip)
  assert.notEqual(frMessages.Footer.planYourTrip, enMessages.Footer.planYourTrip)
})

test('cruise and El Yunque pages link the same-language passport guide', () => {
  const expected = {
    en: {
      heading: 'What to bring',
      href: '/guides/puerto-rico-tour-passport-requirements',
      label: 'Do I need a passport? See our guide',
    },
    es: {
      heading: 'Qué llevar',
      href: '/es/guides/puerto-rico-tour-passport-requirements',
      label: '¿Necesita un pasaporte? Vea nuestra guía',
    },
    fr: {
      heading: 'Quoi apporter',
      href: '/fr/guides/puerto-rico-tour-passport-requirements',
      label: "Avez-vous besoin d'un passeport ? Consultez notre guide",
    },
  }
  for (const locale of LOCALES) {
    const want = expected[locale]
    const cruise = bundles[locale].pages.find(page => page.slug === 'el-yunque-tour-for-cruise-passengers')
    assert.ok(cruise)
    const bring = cruise.sections.find(section => section.kind === 'prose' && section.heading === want.heading)
    assert.ok(bring && bring.kind === 'prose')
    assert.deepEqual(bring.link, { href: want.href, label: want.label })
    for (const page of bundles[locale].pages) {
      for (const section of page.sections) {
        if (page.slug === cruise.slug && section.kind === 'prose' && section.heading === want.heading) continue
        assert.equal('link' in section && section.link != null, false, `${locale} ${page.slug} should not link the passport guide`)
      }
    }
    assert.equal(want.href.includes('/es/'), locale === 'es')
    assert.equal(want.href.includes('/fr/'), locale === 'fr')
    assert.equal(want.href.startsWith('/en/'), false)
  }

  const landing = read('components/GeoLanding.tsx')
  assert.match(landing, /section\.link\.href/)
  assert.match(landing, /section\.link\.label/)

  const tour = read('app/[locale]/tours/el-yunque/page.tsx')
  assert.match(
    tour,
    /whatToBringHeader\}<\/h3>[\s\S]*?tour\.whatToBring\?\.map[\s\S]*?<\/ul>\s*<p[\s\S]*?href=\{t\.passportHref\}[\s\S]*?\{t\.passportGuide\}/,
  )
  for (const locale of LOCALES) {
    assert.match(tour, new RegExp(expected[locale].href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.match(tour, new RegExp(expected[locale].label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  }
  for (const slug of ['catamaran', 'salsa']) {
    assert.doesNotMatch(read(`app/[locale]/tours/${slug}/page.tsx`), /puerto-rico-tour-passport-requirements/)
  }
})

test('geo routes: each slug has a page that mounts the landing', () => {
  for (const slug of GEO_SLUGS) {
    const src = read(`app/[locale]/${slug}/page.tsx`)
    assert.match(src, new RegExp(`createGeoLanding\\('${slug}'\\)`))
  }
})
