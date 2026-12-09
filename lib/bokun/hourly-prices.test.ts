import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyHourlyPrices,
  extractRetailPrice,
  isValidHourlyEntry,
  mergeHourlyPrices,
  parseHourlyPricePayload,
  priceCatalogFromSnapshot,
  resolveDisplayAmount,
  resolvePriceTokens,
  type HourlyPricePayload,
} from './hourly-prices.ts'
import { readHourlyPricePayload } from './hourly-price-store.ts'
import type { BokunSnapshotMap } from './snapshot.ts'

const saved: HourlyPricePayload = {
  v: 1,
  updatedAt: '2026-12-05T00:00:00.000Z',
  tours: {
    'el-yunque': { price: 91, pricedPerPerson: true, currency: 'USD', productId: 448405 },
    catamaran: { price: 2100, pricedPerPerson: false, currency: 'USD', productId: 1134501 },
  },
}

const snapshot: BokunSnapshotMap = {
  'el-yunque': {
    productId: 448405,
    ratePrices: [
      {
        activityRateId: 1,
        pricedPerPerson: true,
        pricePerCategoryUnit: [{ categoryId: 1, amount: 77, currency: 'USD' }],
      },
    ],
  },
  catamaran: {
    productId: 1134501,
    ratePrices: [
      {
        activityRateId: 2,
        pricedPerPerson: false,
        pricePerBooking: { amount: 2000, currency: 'USD' },
      },
    ],
  },
  salsa: {
    productId: 680641,
    ratePrices: [
      {
        activityRateId: 3,
        pricedPerPerson: true,
        pricePerCategoryUnit: [{ categoryId: 4, amount: 22, currency: 'USD' }],
      },
    ],
  },
}

function tour(slug: string, price: number, pricedPerPerson?: boolean) {
  return { slug, price, pricedPerPerson }
}

test('parseHourlyPricePayload rejects garbage, wrong version, and non-positive prices', () => {
  assert.equal(parseHourlyPricePayload('not-json'), null)
  assert.equal(parseHourlyPricePayload({ v: 2, updatedAt: 'x', tours: saved.tours }), null)
  assert.equal(parseHourlyPricePayload({ v: 1, updatedAt: '', tours: saved.tours }), null)
  const zero = {
    v: 1,
    updatedAt: '2026-12-05T00:00:00.000Z',
    tours: { salsa: { price: 0, pricedPerPerson: true, currency: 'USD', productId: 1 } },
  }
  assert.equal(parseHourlyPricePayload(zero), null)
  assert.equal(isValidHourlyEntry({ price: 10, pricedPerPerson: 'false', currency: 'USD', productId: 1 }), false)
})

test('parseHourlyPricePayload drops an invalid slug and keeps a valid one', () => {
  const parsed = parseHourlyPricePayload({
    v: 1,
    updatedAt: '2026-12-05T00:00:00.000Z',
    tours: {
      salsa: { price: 22, pricedPerPerson: true, currency: 'USD', productId: 680641 },
      bad: { price: -5, pricedPerPerson: true, currency: 'USD', productId: 1 },
    },
  })
  assert.deepEqual(Object.keys(parsed?.tours ?? {}), ['salsa'])
  assert.equal(parsed?.tours.salsa.price, 22)
})

test('applyHourlyPrices prefers KV and leaves other tours on their snapshot price', () => {
  const tours = [
    tour('el-yunque', 77, true),
    tour('catamaran', 2000, false),
    tour('salsa', 22, true),
  ]
  const out = applyHourlyPrices(tours, saved)
  assert.equal(out[0].price, 91)
  assert.equal(out[0].pricedPerPerson, true)
  assert.equal(out[1].price, 2100)
  assert.equal(out[1].pricedPerPerson, false)
  assert.equal(out[2], tours[2], 'salsa has no KV entry, so the snapshot tour is kept')
  assert.equal(applyHourlyPrices(tours, null)[0], tours[0])
})

test('applyHourlyPrices does not turn a flat charter into a per-person price', () => {
  const out = applyHourlyPrices([tour('catamaran', 2000, false)], {
    v: 1,
    updatedAt: '2026-12-05T00:00:00.000Z',
    tours: {
      catamaran: { price: 1800, pricedPerPerson: false, currency: 'USD', productId: 1134501 },
    },
  })
  assert.equal(out[0].price, 1800)
  assert.equal(out[0].pricedPerPerson, false)
})

test('mergeHourlyPrices keeps the previous slug when this hour failed', () => {
  const merged = mergeHourlyPrices(
    saved,
    {
      'el-yunque': { price: 95, pricedPerPerson: true, currency: 'USD', productId: 448405 },
      catamaran: null,
    },
    '2026-12-05T01:00:00.000Z',
  )
  assert.equal(merged?.tours['el-yunque'].price, 95)
  assert.equal(merged?.tours['el-yunque'].since, '2026-12-05T01:00:00.000Z')
  assert.equal(merged?.tours.catamaran.price, 2100)
  assert.equal(merged?.tours.catamaran.pricedPerPerson, false)
  const again = mergeHourlyPrices(
    merged,
    { 'el-yunque': { price: 95, pricedPerPerson: true, currency: 'USD', productId: 448405 } },
    '2026-12-05T02:00:00.000Z',
  )
  assert.equal(again?.tours['el-yunque'].since, '2026-12-05T01:00:00.000Z')
  assert.equal(mergeHourlyPrices(saved, { 'el-yunque': null, catamaran: null }, 't'), null)
  assert.equal(mergeHourlyPrices(null, { salsa: null }, 't'), null)
})

test('extractRetailPrice uses the per-person category amount and skips sold-out slots', () => {
  const activity = { rates: [{ id: 9, pricedPerPerson: true }] }
  const slots = [
    {
      soldOut: true,
      pricesByRate: [{ activityRateId: 9, pricePerCategoryUnit: [{ id: 1, amount: { amount: 1, currency: 'USD' } }] }],
    },
    {
      soldOut: false,
      pricesByRate: [
        {
          activityRateId: 9,
          pricePerCategoryUnit: [
            { id: 1, amount: { amount: 77, currency: 'USD' } },
            { id: 2, amount: { amount: 40, currency: 'USD' } },
          ],
        },
      ],
    },
  ]
  assert.deepEqual(extractRetailPrice(activity, slots), { price: 77, pricedPerPerson: true, currency: 'USD' })
})

test('extractRetailPrice prefers El Yunque adult rate on the first open date', () => {
  const activity = {
    rates: [{ id: 918982, pricedPerPerson: true }],
  }
  const slots = [
    {
      soldOut: true,
      pricesByRate: [
        {
          activityRateId: 918982,
          pricePerCategoryUnit: [{ id: 725662, amount: { amount: 1, currency: 'USD' } }],
        },
      ],
    },
    {
      soldOut: false,
      pricesByRate: [
        {
          activityRateId: 1,
          pricePerCategoryUnit: [{ id: 1, amount: { amount: 10, currency: 'USD' } }],
        },
        {
          activityRateId: 918982,
          pricePerCategoryUnit: [
            { id: 801219, amount: { amount: 40, currency: 'USD' } },
            { id: 725662, amount: { amount: 77, currency: 'USD' } },
          ],
        },
      ],
    },
    {
      soldOut: false,
      pricesByRate: [
        {
          activityRateId: 918982,
          pricePerCategoryUnit: [{ id: 725662, amount: { amount: 50, currency: 'USD' } }],
        },
      ],
    },
  ]
  assert.deepEqual(extractRetailPrice(activity, slots), { price: 77, pricedPerPerson: true, currency: 'USD' })
})

test('extractRetailPrice uses pricePerBooking when pricedPerPerson is false', () => {
  const activity = { rates: [{ id: 4, pricedPerPerson: false }] }
  const slots = [
    {
      soldOut: false,
      pricesByRate: [
        {
          activityRateId: 4,
          pricePerCategoryUnit: [{ id: 1, amount: { amount: 50, currency: 'USD' } }],
          pricePerBooking: { amount: 2000, currency: 'USD' },
        },
      ],
    },
  ]
  assert.deepEqual(extractRetailPrice(activity, slots), { price: 2000, pricedPerPerson: false, currency: 'USD' })
})

test('extractRetailPrice returns null instead of inventing a price', () => {
  const activity = { rates: [{ id: 4, pricedPerPerson: true }] }
  assert.equal(extractRetailPrice(activity, []), null)
  assert.equal(
    extractRetailPrice(activity, [
      {
        soldOut: false,
        pricesByRate: [{ activityRateId: 4, pricePerCategoryUnit: [{ id: 1, amount: { amount: 0, currency: 'USD' } }] }],
      },
    ]),
    null,
  )
  assert.equal(extractRetailPrice(null, []), null)
})

const NOW = new Date('2026-12-05T12:00:00.000Z')

test('resolveDisplayAmount prefers a fresh hourly price and hides snapshot-only amounts', () => {
  assert.deepEqual(resolveDisplayAmount('el-yunque', saved, snapshot, { price: 89 }, { now: NOW }), {
    price: 91,
    pricedPerPerson: true,
    updatedAt: saved.updatedAt,
  })
  assert.equal(resolveDisplayAmount('salsa', null, snapshot, { price: 65 }, { now: NOW }), null)
  assert.equal(resolveDisplayAmount('catamaran', null, snapshot, undefined, { now: NOW }), null)
  assert.equal(resolveDisplayAmount('missing', null, {}, { price: 65, pricedPerPerson: true }, { now: NOW }), null)
  assert.equal(resolveDisplayAmount('missing', null, {}, undefined, { now: NOW }), null)
})

test('resolvePriceTokens substitutes a fresh price and hides a snapshot-only token', () => {
  const text = 'From ${{price:el-yunque}} and ${{price:unknown}}.'
  assert.equal(
    resolvePriceTokens(text, saved, snapshot, { now: NOW }),
    'From $91 and See live prices.',
  )
  assert.equal(
    resolvePriceTokens('pickup ${{price:el-yunque}}/person', null, snapshot, { now: NOW }),
    'pickup See live prices/person',
  )
})

test('priceCatalogFromSnapshot skips ids that are not positive integers', () => {
  const items = priceCatalogFromSnapshot({
    ...snapshot,
    ghost: { productId: 0 },
  })
  assert.deepEqual(
    items.map(item => item.slug),
    ['el-yunque', 'catamaran', 'salsa'],
  )
})

test('readHourlyPricePayload returns null when KV throws or the document is empty', async () => {
  assert.equal(await readHourlyPricePayload(undefined), null)
  assert.equal(
    await readHourlyPricePayload({
      get: async () => null,
      put: async () => {},
    }),
    null,
  )
  assert.equal(
    await readHourlyPricePayload({
      get: async () => {
        throw new Error('kv down')
      },
      put: async () => {},
    }),
    null,
  )
  const parsed = await readHourlyPricePayload({
    get: async () => JSON.stringify(saved),
    put: async () => {},
  })
  assert.equal(parsed?.tours.catamaran.pricedPerPerson, false)
  assert.equal(parsed?.tours.catamaran.price, 2100)
})
