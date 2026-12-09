import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coalesceBuildPrices, sourcesFromBaked } from './request-hourly-prices.ts'

const live = {
  v: 1,
  updatedAt: '2026-12-09T00:00:15.724Z',
  tours: {
    'el-yunque': { price: 85, pricedPerPerson: true, currency: 'USD', productId: 448405 },
  },
}

test('a build reads hourly KV before the public copy and never invents a price', () => {
  const chosen = coalesceBuildPrices(
    { hourly: live, lastKnown: live },
    { hourly: { ...live, tours: { 'el-yunque': { ...live.tours['el-yunque'], price: 77 } } }, lastKnown: null },
  )
  assert.equal(chosen.hourly?.tours['el-yunque'].price, 85)
  assert.equal(chosen.lastKnown?.tours['el-yunque'].price, 85)

  const fallback = coalesceBuildPrices({ hourly: null, lastKnown: null }, { hourly: live, lastKnown: null })
  assert.equal(fallback.hourly?.tours['el-yunque'].price, 85)
  assert.equal(fallback.lastKnown, null)

  const empty = coalesceBuildPrices(null, { hourly: { v: 1, updatedAt: 'x', tours: {} }, lastKnown: null })
  assert.equal(empty.hourly, null)
  assert.equal(empty.lastKnown, null)
  assert.equal(sourcesFromBaked({ hourly: null, lastKnown: null }).hourly, null)
})
