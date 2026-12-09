import { test } from 'node:test'
import assert from 'node:assert/strict'
import { schemaOffer, quotedBookingTotal, quoteTour } from './quoted-price.ts'
import { displayedAmount, priceValidUntil } from './public-price.ts'
import type { HourlyPricePayload } from './hourly-prices.ts'
import type { Tour } from '../types/cms.ts'

const NOW = new Date('2026-12-08T22:00:15.943Z')
const PAGE = 'https://casaventuras.com/tours/el-yunque'

function hourly(price: number, updatedAt = NOW.toISOString()): HourlyPricePayload {
  return {
    v: 1,
    updatedAt,
    tours: {
      'el-yunque': {
        price,
        pricedPerPerson: true,
        currency: 'USD',
        productId: 448405,
      },
    },
  }
}

function elYunque(price = 77): Tour {
  return {
    slug: 'el-yunque',
    name: 'El Yunque Vivid Day Tour',
    shortName: 'El Yunque',
    category: 'Rainforest',
    tagColor: '#72D4A0',
    thumbBg: '#111E14',
    price,
    priceNote: 'per person',
    duration: '4–5h',
    groupSize: '≤ 13',
    description: '',
    highlights: [],
    whatToBring: [],
    heroTag: '',
    photos: [],
    galleryPhotos: [],
    maxOccupancy: 13,
    pricedPerPerson: true,
    priceSuppressed: true,
  }
}

test('booking total uses the hourly price, not the snapshot times guests', () => {
  const tour = elYunque(77)
  assert.equal(quotedBookingTotal(tour, 2, null, NOW), null)
  assert.equal(quotedBookingTotal(tour, 2, { hourly: hourly(85) }, NOW), 170)
  assert.equal(quotedBookingTotal(tour, 2, { lastKnown: hourly(85) }, NOW), 170)
})

test('Offer price uses hourly, then last-known, and omits the snapshot', () => {
  const tour = elYunque(77)
  const hidden = schemaOffer(tour, PAGE, null, NOW)
  assert.equal('price' in hidden, false)
  assert.equal(hidden.priceCurrency, 'USD')
  assert.equal(hidden.priceValidUntil, priceValidUntil(undefined, NOW))
  assert.equal(hidden.url, PAGE)

  const live = schemaOffer(tour, 'https://casaventuras.com/es/tours/el-yunque', { hourly: hourly(85) }, NOW)
  assert.equal(live.price, 85)
  assert.equal(live.priceValidUntil, '2026-12-15')
  assert.equal(live.url, 'https://casaventuras.com/es/tours/el-yunque')

  const remembered = schemaOffer(tour, PAGE, { lastKnown: hourly(91) }, NOW)
  assert.equal(remembered.price, 91)

  const staleHourly = hourly(70, '2020-01-01T00:00:00.000Z')
  const hourlyWins = schemaOffer(tour, PAGE, { hourly: staleHourly, lastKnown: hourly(85) }, NOW)
  assert.equal(hourlyWins.price, 70)
  assert.notEqual(hourlyWins.price, tour.price)

  const aged = schemaOffer(tour, PAGE, { hourly: null, lastKnown: hourly(85, '2020-01-01T00:00:00.000Z') }, NOW)
  assert.equal(aged.price, 85)
  assert.equal(aged.priceValidUntil, '2020-01-08')
})

test('card price, widget starting price, and Offer.price are one quote', () => {
  const tour = elYunque(77)
  const sources = { hourly: hourly(85) }
  const priced = quoteTour(tour, sources, NOW)
  const offer = schemaOffer(tour, PAGE, sources, NOW)
  assert.equal(priced.priceSuppressed, false)
  assert.equal(displayedAmount(priced, 'en'), '$85')
  assert.equal(offer.price, 85)
  assert.equal(offer.priceCurrency, 'USD')
  assert.equal(quotedBookingTotal(tour, 2, sources, NOW), 170)
  assert.equal(priced.price, offer.price)
  assert.notEqual(offer.price, 77)

  const hidden = quoteTour(tour, null, NOW)
  assert.equal(displayedAmount(hidden, 'en'), 'See live prices')
  assert.equal(quotedBookingTotal(tour, 2, null, NOW), null)
  assert.equal('price' in schemaOffer(tour, PAGE, null, NOW), false)
})
