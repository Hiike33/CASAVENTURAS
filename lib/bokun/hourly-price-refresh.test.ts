import { test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { refreshBokunHourlyPrices, signBokunGet, bokunDate } from './hourly-price-refresh.ts'
import { HOURLY_PRICE_KEY, type HourlyPricePayload } from './hourly-prices.ts'
import type { KvBinding } from './hourly-price-store.ts'

const NOW = new Date('2026-12-05T03:00:00.000Z')

function memoryKv(initial?: string): KvBinding & { stored: string | null } {
  const values = new Map<string, string>()
  if (initial != null) values.set(HOURLY_PRICE_KEY, initial)
  return {
    get stored() {
      return values.get(HOURLY_PRICE_KEY) ?? null
    },
    set stored(value: string | null) {
      if (value == null) values.delete(HOURLY_PRICE_KEY)
      else values.set(HOURLY_PRICE_KEY, value)
    },
    async get(key: string) {
      return values.get(key) ?? null
    },
    async put(key, value) {
      values.set(key, value)
    },
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function activity(id: number, pricedPerPerson: boolean) {
  return { rates: [{ id, pricedPerPerson }] }
}

function perPersonSlot(rateId: number, amount: number) {
  return {
    soldOut: false,
    pricesByRate: [
      {
        activityRateId: rateId,
        pricePerCategoryUnit: [{ id: 1, amount: { amount, currency: 'USD' } }],
      },
    ],
  }
}

function perBookingSlot(rateId: number, amount: number) {
  return {
    soldOut: false,
    pricesByRate: [{ activityRateId: rateId, pricePerBooking: { amount, currency: 'USD' } }],
  }
}

test('refresh writes per-person and per-booking prices and signs the channel request', async () => {
  const kv = memoryKv()
  const calls: Array<{ url: string; signature: string; date: string }> = []
  const result = await refreshBokunHourlyPrices({
    kv,
    accessKey: 'key',
    secretKey: 'secret',
    channelUuid: 'channel-1',
    apiHost: 'https://bokun.test',
    now: NOW,
    catalog: [
      { slug: 'el-yunque', productId: 448405 },
      { slug: 'catamaran', productId: 1134501 },
    ],
    fetchImpl: async (url, init) => {
      const headers = init.headers as Record<string, string>
      calls.push({ url, signature: headers['X-Bokun-Signature'], date: headers['X-Bokun-Date'] })
      if (url.includes('/448405/availabilities')) return jsonResponse([perPersonSlot(11, 91)])
      if (url.endsWith('/activity.json/448405')) return jsonResponse(activity(11, true))
      if (url.includes('/1134501/availabilities')) return jsonResponse([perBookingSlot(22, 2000)])
      if (url.endsWith('/activity.json/1134501')) return jsonResponse(activity(22, false))
      return jsonResponse({}, 404)
    },
  })

  assert.equal(result.written, true)
  assert.deepEqual(result.updated.sort(), ['catamaran', 'el-yunque'])
  const doc = JSON.parse(kv.stored ?? '{}') as HourlyPricePayload
  assert.equal(doc.tours['el-yunque'].price, 91)
  assert.equal(doc.tours['el-yunque'].pricedPerPerson, true)
  assert.equal(doc.tours.catamaran.price, 2000)
  assert.equal(doc.tours.catamaran.pricedPerPerson, false)
  assert.equal(doc.updatedAt, NOW.toISOString())

  const avail = calls.find(call => call.url.includes('availabilities'))
  assert.ok(avail)
  assert.match(avail.url, /bookingChannelUUID=channel-1/)
  const path = new URL(avail.url).pathname + new URL(avail.url).search
  const expected = crypto
    .createHmac('sha1', 'secret')
    .update(`${bokunDate(NOW)}keyGET${path}`)
    .digest('base64')
  assert.equal(avail.signature, expected)
  assert.equal(avail.signature, signBokunGet(path, avail.date, 'key', 'secret'))
})

test('refresh keeps the previous price when one tour fails and does not invent a replacement', async () => {
  const previous: HourlyPricePayload = {
    v: 1,
    updatedAt: '2026-12-05T02:00:00.000Z',
    tours: {
      'el-yunque': { price: 88, pricedPerPerson: true, currency: 'USD', productId: 448405 },
      catamaran: { price: 2000, pricedPerPerson: false, currency: 'USD', productId: 1134501 },
    },
  }
  const kv = memoryKv(JSON.stringify(previous))
  const result = await refreshBokunHourlyPrices({
    kv,
    accessKey: 'key',
    secretKey: 'secret',
    now: NOW,
    catalog: [
      { slug: 'el-yunque', productId: 448405 },
      { slug: 'catamaran', productId: 1134501 },
    ],
    fetchImpl: async url => {
      if (url.endsWith('/activity.json/448405')) return jsonResponse(activity(11, true))
      if (url.includes('/448405/availabilities')) return jsonResponse([perPersonSlot(11, 93)])
      return jsonResponse({ message: 'nope' }, 500)
    },
  })
  assert.equal(result.written, true)
  assert.deepEqual(result.failed, ['catamaran'])
  assert.deepEqual(result.kept, ['catamaran'])
  const doc = JSON.parse(kv.stored ?? '{}') as HourlyPricePayload
  assert.equal(doc.tours['el-yunque'].price, 93)
  assert.equal(doc.tours.catamaran.price, 2000)
  assert.equal(doc.tours.catamaran.pricedPerPerson, false)
})

test('refresh does not write when every fetch fails or credentials are missing', async () => {
  const previous = JSON.stringify({
    v: 1,
    updatedAt: '2026-12-05T02:00:00.000Z',
    tours: {
      salsa: { price: 22, pricedPerPerson: true, currency: 'USD', productId: 680641 },
    },
  })
  const kv = memoryKv(previous)
  const failed = await refreshBokunHourlyPrices({
    kv,
    accessKey: 'key',
    secretKey: 'secret',
    now: NOW,
    catalog: [{ slug: 'salsa', productId: 680641 }],
    fetchImpl: async () => jsonResponse({}, 503),
  })
  assert.equal(failed.written, false)
  assert.equal(kv.stored, previous)

  const skipped = await refreshBokunHourlyPrices({
    kv,
    accessKey: undefined,
    secretKey: 'secret',
    catalog: [{ slug: 'salsa', productId: 680641 }],
    fetchImpl: async () => {
      throw new Error('should not fetch')
    },
  })
  assert.equal(skipped.written, false)
  assert.equal(kv.stored, previous)
  assert.equal(HOURLY_PRICE_KEY, 'bokun-hourly-prices')
})

test('refresh treats a zero amount as a failed slug', async () => {
  const kv = memoryKv()
  const result = await refreshBokunHourlyPrices({
    kv,
    accessKey: 'key',
    secretKey: 'secret',
    now: NOW,
    catalog: [{ slug: 'salsa', productId: 680641 }],
    fetchImpl: async url => {
      if (url.includes('availabilities')) return jsonResponse([perPersonSlot(3, 0)])
      return jsonResponse(activity(3, true))
    },
  })
  assert.equal(result.written, false)
  assert.equal(kv.stored, null)
})
