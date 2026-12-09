import { test } from 'node:test'
import assert from 'node:assert/strict'
import { refreshBokunHourlyPrices } from './hourly-price-refresh.ts'
import {
  HOURLY_PRICE_KEY,
  LAST_KNOWN_PRICE_KEY,
  resolveDisplayAmount,
  resolvePriceTokens,
  type HourlyPricePayload,
} from './hourly-prices.ts'
import { FAILURE_STREAK_KEY, PRICE_ALERT_RECIPIENT } from './hourly-price-alert.ts'
import { hideStalePriceInMeta } from './display-price.ts'
import { priceValidUntil, tourOffer } from './public-price.ts'
import { SEE_LIVE_PRICES } from './see-live-prices.ts'
import type { KvBinding, KvPutOptions } from './hourly-price-store.ts'
import type { BokunSnapshotMap } from './snapshot.ts'

const NOW = new Date('2026-12-05T12:00:00.000Z')
const WEEK = 7 * 24 * 60 * 60 * 1000

type MemoryKv = KvBinding & {
  values: Map<string, string>
  puts: Array<{ key: string; options?: KvPutOptions }>
}

function memoryKv(initial?: Record<string, string>): MemoryKv {
  const values = new Map<string, string>(Object.entries(initial ?? {}))
  const puts: MemoryKv['puts'] = []
  return {
    values,
    puts,
    async get(key) {
      return values.get(key) ?? null
    },
    async put(key, value, options) {
      values.set(key, value)
      puts.push({ key, options })
    },
  }
}

function doc(updatedAt: string, tours: HourlyPricePayload['tours']): HourlyPricePayload {
  return { v: 1, updatedAt, tours }
}

function entry(price: number, productId: number, pricedPerPerson = true) {
  return { price, pricedPerPerson, currency: 'USD', productId }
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

test('a valid hourly write also stores last-known with no expiry and the same timestamp', async () => {
  const kv = memoryKv()
  const result = await refreshBokunHourlyPrices({
    kv,
    accessKey: 'key',
    secretKey: 'secret',
    now: NOW,
    catalog: [{ slug: 'el-yunque', productId: 448405 }],
    fetchImpl: async url => {
      if (url.includes('availabilities')) return jsonResponse([perPersonSlot(11, 91)])
      return jsonResponse(activity(11, true))
    },
  })
  assert.equal(result.written, true)
  const hourly = kv.values.get(HOURLY_PRICE_KEY)
  const lastKnown = kv.values.get(LAST_KNOWN_PRICE_KEY)
  assert.ok(hourly)
  assert.equal(lastKnown, hourly)
  const parsed = JSON.parse(hourly) as HourlyPricePayload
  assert.equal(parsed.updatedAt, NOW.toISOString())
  assert.equal(parsed.tours['el-yunque'].price, 91)
  const lastPut = kv.puts.find(put => put.key === LAST_KNOWN_PRICE_KEY)
  assert.ok(lastPut)
  assert.equal(lastPut.options, undefined)
  assert.equal(kv.values.get(FAILURE_STREAK_KEY), '0')
})

test('a failed or empty hourly result does not overwrite last-known', async () => {
  const previous = JSON.stringify(
    doc('2026-12-04T12:00:00.000Z', {
      'el-yunque': entry(88, 448405),
    }),
  )
  const kv = memoryKv({
    [HOURLY_PRICE_KEY]: previous,
    [LAST_KNOWN_PRICE_KEY]: previous,
  })
  const failed = await refreshBokunHourlyPrices({
    kv,
    accessKey: 'key',
    secretKey: 'secret',
    now: NOW,
    catalog: [{ slug: 'el-yunque', productId: 448405 }],
    fetchImpl: async () => jsonResponse({}, 503),
  })
  assert.equal(failed.written, false)
  assert.equal(kv.values.get(HOURLY_PRICE_KEY), previous)
  assert.equal(kv.values.get(LAST_KNOWN_PRICE_KEY), previous)

  const empty = await refreshBokunHourlyPrices({
    kv,
    accessKey: 'key',
    secretKey: 'secret',
    now: NOW,
    catalog: [{ slug: 'el-yunque', productId: 448405 }],
    fetchImpl: async url => {
      if (url.includes('availabilities')) return jsonResponse([perPersonSlot(11, 0)])
      return jsonResponse(activity(11, true))
    },
  })
  assert.equal(empty.written, false)
  assert.equal(kv.values.get(LAST_KNOWN_PRICE_KEY), previous)
})

test('read order is hourly, then last-known, then a hidden snapshot', () => {
  const hourly = doc('2026-12-05T11:00:00.000Z', {
    'el-yunque': entry(91, 448405),
  })
  const lastKnown = doc('2026-12-04T11:00:00.000Z', {
    'el-yunque': entry(80, 448405),
    salsa: entry(22, 680641),
  })
  assert.equal(
    resolveDisplayAmount('el-yunque', hourly, snapshot, { price: 89 }, { lastKnown, now: NOW })?.price,
    91,
  )
  assert.equal(
    resolveDisplayAmount('salsa', hourly, snapshot, { price: 65 }, { lastKnown, now: NOW })?.price,
    22,
  )
  assert.equal(
    resolveDisplayAmount('catamaran', hourly, snapshot, undefined, { lastKnown, now: NOW }),
    null,
  )
})

test('snapshot-only hides the price, and a last-known price older than 7 days is still shown', () => {
  const stale = doc(new Date(NOW.getTime() - WEEK - 1).toISOString(), {
    'el-yunque': entry(91, 448405),
  })
  assert.equal(resolveDisplayAmount('el-yunque', null, snapshot, { price: 89 }, { now: NOW }), null)
  assert.equal(
    resolveDisplayAmount('el-yunque', null, snapshot, { price: 89 }, { lastKnown: stale, now: NOW })?.price,
    91,
  )
  assert.equal(
    resolveDisplayAmount('el-yunque', stale, snapshot, undefined, { lastKnown: stale, now: NOW })?.price,
    91,
  )
  assert.notEqual(
    resolveDisplayAmount('el-yunque', null, snapshot, { price: 77 }, { lastKnown: stale, now: NOW })?.price,
    77,
  )

  const until = priceValidUntil(undefined, NOW)
  const offer = tourOffer(
    { slug: 'el-yunque', price: 77 },
    'https://casaventuras.com/tours/el-yunque',
    until,
  )
  assert.equal(offer.price, 77)
  assert.equal(offer.priceValidUntil, until)
  assert.equal(offer['@type'], 'Offer')

  const shown = tourOffer(
    { slug: 'el-yunque', price: 91 },
    'https://casaventuras.com/tours/el-yunque',
    until,
  )
  assert.equal(shown.price, 91)

  const metas = [
    ['en', 'El Yunque rainforest tour. From ${price}.', SEE_LIVE_PRICES.en],
    ['es', 'Tour El Yunque. Desde ${price}.', SEE_LIVE_PRICES.es],
    ['fr', 'Excursion El Yunque. Dès ${price}.', SEE_LIVE_PRICES.fr],
    ['en', 'Salsa class. {price}/person at the rooftop.', SEE_LIVE_PRICES.en],
    ['es', 'Clase de salsa. Desde {price} por persona.', SEE_LIVE_PRICES.es],
    ['fr', 'Cours de salsa. {price} $/personne avec Zoe.', SEE_LIVE_PRICES.fr],
  ] as const
  for (const [locale, seo, phrase] of metas) {
    const out = hideStalePriceInMeta(seo, locale)
    assert.equal(out.includes(phrase), true, seo)
    assert.doesNotMatch(out, /\$\d|\{price\}/)
  }

  assert.equal(
    resolvePriceTokens('included in the ${{price:el-yunque}}/person price', null, snapshot, { now: NOW }),
    `included in the ${SEE_LIVE_PRICES.en}/person price`,
  )
})

test('a last-known price inside 7 days is shown, including the exact 7-day boundary', () => {
  const fresh = doc(new Date(NOW.getTime() - WEEK).toISOString(), {
    'el-yunque': entry(91, 448405),
  })
  assert.equal(
    resolveDisplayAmount('el-yunque', null, snapshot, { price: 77 }, { lastKnown: fresh, now: NOW })?.price,
    91,
  )
  const offer = tourOffer(
    { slug: 'el-yunque', price: 91 },
    'https://casaventuras.com/tours/el-yunque',
    priceValidUntil(undefined, NOW),
  )
  assert.equal(offer.price, 91)
})

test('the outage alert fires on the third consecutive failure, not before, and a success resets the streak', async () => {
  const kv = memoryKv({
    [LAST_KNOWN_PRICE_KEY]: JSON.stringify(
      doc('2026-12-01T00:00:00.000Z', { 'el-yunque': entry(88, 448405) }),
    ),
  })
  const mails: string[] = []
  const mailFetch = async (_url: string, init: RequestInit) => {
    mails.push(String(init.body))
    return jsonResponse({ id: 'email_1' })
  }
  const base = {
    kv,
    accessKey: 'key',
    secretKey: 'secret',
    now: NOW,
    catalog: [{ slug: 'el-yunque', productId: 448405 }],
    resendApiKey: 're_test_key',
    resendFrom: 'hello@casaventuras.com',
    mailFetch,
  }
  const fail = () =>
    refreshBokunHourlyPrices({
      ...base,
      fetchImpl: async () => jsonResponse({}, 503),
    })

  await fail()
  await fail()
  assert.equal(mails.length, 0)
  assert.equal(kv.values.get(FAILURE_STREAK_KEY), '2')
  assert.equal(
    kv.values.get(LAST_KNOWN_PRICE_KEY),
    JSON.stringify(doc('2026-12-01T00:00:00.000Z', { 'el-yunque': entry(88, 448405) })),
  )

  await fail()
  assert.equal(mails.length, 1)
  assert.equal(kv.values.get(FAILURE_STREAK_KEY), '3')
  const body = JSON.parse(mails[0]) as { to: string; subject: string; text: string }
  assert.equal(body.to, PRICE_ALERT_RECIPIENT)
  assert.match(`${body.subject} ${body.text}`, /3 hours in a row/)
  assert.match(body.text, new RegExp(PRICE_ALERT_RECIPIENT.replace('.', '\\.')))

  const written = await refreshBokunHourlyPrices({
    ...base,
    fetchImpl: async url => {
      if (url.includes('availabilities')) return jsonResponse([perPersonSlot(11, 93)])
      return jsonResponse(activity(11, true))
    },
  })
  assert.equal(written.written, true)
  assert.equal(kv.values.get(FAILURE_STREAK_KEY), '0')
  assert.equal(JSON.parse(kv.values.get(LAST_KNOWN_PRICE_KEY) ?? '{}').tours['el-yunque'].price, 93)
  assert.equal(mails.length, 1)

  await fail()
  assert.equal(kv.values.get(FAILURE_STREAK_KEY), '1')
  assert.equal(mails.length, 1, 'a success resets the streak, so the next failure does not alert')
})

test('without RESEND_API_KEY the third failure is logged and no mail request is sent', async () => {
  const kv = memoryKv()
  const errors: string[] = []
  const original = console.error
  console.error = (...args: unknown[]) => {
    errors.push(args.map(String).join(' '))
  }
  try {
    const mailFetch = async () => {
      throw new Error('mail should not be called')
    }
    for (let i = 0; i < 3; i += 1) {
      await refreshBokunHourlyPrices({
        kv,
        accessKey: 'key',
        secretKey: 'secret',
        now: NOW,
        catalog: [{ slug: 'el-yunque', productId: 448405 }],
        fetchImpl: async () => jsonResponse({}, 503),
        mailFetch,
      })
    }
  } finally {
    console.error = original
  }
  assert.equal(kv.values.get(FAILURE_STREAK_KEY), '3')
  const alert = errors.find(line => line.includes('3-hour failure'))
  assert.ok(alert)
  assert.match(alert, new RegExp(PRICE_ALERT_RECIPIENT.replace('.', '\\.')))
  assert.match(alert, /RESEND_API_KEY is not configured/)
})
