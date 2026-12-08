import { test } from 'node:test'
import assert from 'node:assert/strict'
import { schemaOffer, quotedBookingTotal } from './quoted-price.ts'
import { priceValidUntil } from './public-price.ts'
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

test('Offer price is the hourly amount, with the snapshot as fallback', () => {
  const tour = elYunque(77)
  const fallback = schemaOffer(tour, PAGE, null, NOW)
  assert.equal(fallback.price, 77)
  assert.equal(fallback.priceCurrency, 'USD')
  assert.equal(fallback.priceValidUntil, priceValidUntil(undefined, NOW))
  assert.equal(fallback.url, PAGE)

  const live = schemaOffer(tour, 'https://casaventuras.com/es/tours/el-yunque', { hourly: hourly(85) }, NOW)
  assert.equal(live.price, 85)
  assert.equal(live.priceValidUntil, '2026-12-15')
  assert.equal(live.url, 'https://casaventuras.com/es/tours/el-yunque')
})
