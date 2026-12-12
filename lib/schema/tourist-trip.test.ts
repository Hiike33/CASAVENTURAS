import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tours as toursEn } from '../cms/data/tours.en.ts'
import { tours as toursEs } from '../cms/data/tours.es.ts'
import { tours as toursFr } from '../cms/data/tours.fr.ts'
import { siteConfig } from '../cms/data/site-config.en.ts'
import { priceValidUntil, tourOffer } from '../bokun/public-price.ts'
import { buildTouristTrip } from './tourist-trip.ts'
import { ORG_ID } from './organization.ts'

const FORBIDDEN = ['inLanguage', 'availableLanguage', 'maximumAttendeeCapacity', 'duration'] as const

const LOCALES = [
  ['en', toursEn],
  ['es', toursEs],
  ['fr', toursFr],
] as const

const DURATION_NAME = {
  en: 'Duration',
  es: 'Duración',
  fr: 'Durée',
} as const

const GROUP_NAME = {
  en: 'Maximum group size',
  es: 'Tamaño máximo del grupo',
  fr: 'Taille maximale du groupe',
} as const

const LANGUAGE_NAME = {
  en: 'Tour languages',
  es: 'Idiomas del tour',
  fr: 'Langues du tour',
} as const

const LANGUAGE_VALUE = {
  en: 'English, Spanish',
  es: 'Inglés, español',
  fr: 'Anglais, espagnol',
} as const

const EL_YUNQUE_DURATION = {
  en: '4\u20135 hours',
  es: '4\u20135 horas',
  fr: '4-5 heures',
} as const

type TripNode = ReturnType<typeof buildTouristTrip>

function prop(node: TripNode, name: string) {
  const found = node.additionalProperty.filter(entry => entry.name === name)
  assert.equal(found.length, 1, `expected one PropertyValue named ${name}`)
  return found[0]
}

const VIATOR_TITLE = 'Small-Group El Yunque Tour with Pickup: Waterfalls & Waterslides'

test('El Yunque alternateName is the English Viator title in every locale', () => {
  for (const [locale, list] of LOCALES) {
    const ey = list.find(tour => tour.slug === 'el-yunque')
    assert.ok(ey, locale)
    const node = buildTouristTrip(ey, locale)
    assert.equal(node.alternateName, VIATOR_TITLE, locale)
    assert.equal(node.name, ey.name, `${locale} page title stays the CMS name`)
  }
})

test('TouristTrip node omits inLanguage, availableLanguage, maximumAttendeeCapacity, and duration', () => {
  for (const [locale, list] of LOCALES) {
    for (const tour of list) {
      const node = buildTouristTrip(tour, locale)
      for (const key of FORBIDDEN) {
        assert.equal(
          Object.hasOwn(node, key),
          false,
          `${locale} ${tour.slug} TouristTrip must not contain ${key}`,
        )
      }
      assert.deepEqual(node['@type'], ['TouristTrip', 'Product'])
      assert.deepEqual(node.provider, { '@type': 'TravelAgency', '@id': ORG_ID })
    }
  }
})

test('duration, group size, and tour languages stay as localized PropertyValues', () => {
  for (const [locale, list] of LOCALES) {
    for (const tour of list) {
      const node = buildTouristTrip(tour, locale)
      const duration = prop(node, DURATION_NAME[locale])
      const languages = prop(node, LANGUAGE_NAME[locale])
      assert.equal(languages.value, LANGUAGE_VALUE[locale])
      assert.equal(prop(node, 'Pickup').value, tour.pickup)
      assert.equal(
        node.additionalProperty.filter(entry => entry.name === 'Highlight').length,
        tour.highlights.length,
      )

      if (tour.slug === 'el-yunque') {
        assert.equal(tour.duration, '4\u20135h')
        assert.equal(duration.value, EL_YUNQUE_DURATION[locale])
      } else {
        assert.notEqual(tour.duration, '4\u20135h')
        assert.equal(duration.value, tour.duration)
      }

      const group = node.additionalProperty.find(entry => entry.name === GROUP_NAME[locale])
      const digits = tour.groupSize.match(/\d+/)
      if (tour.slug === 'salsa') {
        assert.equal(digits, null, `${locale} salsa group size has no digit to copy`)
        assert.equal(group, undefined, `${locale} salsa must not invent a maximum group size`)
      } else {
        assert.ok(digits, `${locale} ${tour.slug} group size`)
        assert.equal(group?.value, Number(digits[0]))
      }
    }
  }
})

test('French PropertyValues do not use an em dash', () => {
  for (const tour of toursFr) {
    const node = buildTouristTrip(tour, 'fr')
    for (const entry of node.additionalProperty) {
      assert.equal(String(entry.name).includes('\u2014'), false, entry.name)
      assert.equal(String(entry.value).includes('\u2014'), false, String(entry.value))
    }
  }
  const ey = toursFr.find(t => t.slug === 'el-yunque')
  assert.ok(ey)
  const value = String(prop(buildTouristTrip(ey, 'fr'), 'Durée').value)
  assert.equal(value, '4-5 heures')
  assert.equal(value.includes('\u2014'), false)
  assert.equal(value.includes('\u2013'), false)
})

test('Offer price follows the live quote and the url follows the locale', () => {
  const ey = toursEn.find(t => t.slug === 'el-yunque')
  const cata = toursEn.find(t => t.slug === 'catamaran')
  assert.ok(ey && cata)
  const now = new Date('2026-12-08T22:00:15.943Z')
  const until = priceValidUntil(now.toISOString(), now)
  const pageUrl = `${siteConfig.url}/tours/catamaran`
  const live = { ...cata, price: 2000, pricedPerPerson: false as const }
  const sources = {
    hourly: {
      v: 1 as const,
      updatedAt: now.toISOString(),
      tours: {
        catamaran: { price: 2100, pricedPerPerson: false, currency: 'USD', productId: 1134501 },
      },
    },
  }
  const priced = buildTouristTrip(live, 'en', { now, sources })
  assert.equal(priced.offers.price, 2100)
  assert.equal(priced.offers.priceValidUntil, until)
  assert.deepEqual(priced.offers, tourOffer({ ...live, price: 2100 }, pageUrl, until))
  const shell = buildTouristTrip(live, 'en', { now })
  assert.equal('price' in shell.offers, false)
  assert.notEqual(shell.offers.price, live.price)
  const hidden = { ...ey, priceSuppressed: true }
  assert.equal('price' in buildTouristTrip(hidden, 'en', { now }).offers, false)
  assert.equal(buildTouristTrip(ey, 'en', { now }).offers.url, `${siteConfig.url}/tours/el-yunque`)
  assert.equal(buildTouristTrip(ey, 'es', { now }).offers.url, `${siteConfig.url}/es/tours/el-yunque`)
  assert.equal(buildTouristTrip(ey, 'fr', { now }).offers.url, `${siteConfig.url}/fr/tours/el-yunque`)
  assert.equal(buildTouristTrip(ey, 'en', { now }).url, `${siteConfig.url}/tours/el-yunque`)
})
