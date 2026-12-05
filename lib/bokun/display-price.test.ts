import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveDisplayPrice, applyLivePrices, withResolvedSeoPrice } from './display-price.ts'
import type { Tour } from '../types/cms.ts'

// ─── Fixtures ─────────────────────────────────────────────────────────────
// Minimal Tour shape — only the fields applyLivePrices reads are populated.
function tour(overrides: Partial<Tour> = {}): Tour {
  return {
    slug: 'el-yunque',
    name: 'El Yunque',
    price: 77, // snapshot value (≤6h stale)
    bokunProductId: 448405,
    ...overrides,
  } as Tour
}

// ─── resolveDisplayPrice ────────────────────────────────────────────────────

test('resolveDisplayPrice — live wins when a valid positive number', () => {
  // Parity contract: home form must show the SAME number the checkout charges.
  assert.equal(resolveDisplayPrice(80, 77), 80)
})

test('resolveDisplayPrice — null live falls back to snapshot', () => {
  assert.equal(resolveDisplayPrice(null, 77), 77)
})

test('resolveDisplayPrice — undefined live falls back to snapshot', () => {
  assert.equal(resolveDisplayPrice(undefined, 77), 77)
})

test('resolveDisplayPrice — zero live falls back to snapshot (0 is not a real price)', () => {
  assert.equal(resolveDisplayPrice(0, 77), 77)
})

test('resolveDisplayPrice — negative live falls back to snapshot', () => {
  assert.equal(resolveDisplayPrice(-5, 77), 77)
})

test('resolveDisplayPrice — NaN / Infinity live falls back to snapshot', () => {
  assert.equal(resolveDisplayPrice(Number.NaN, 77), 77)
  assert.equal(resolveDisplayPrice(Number.POSITIVE_INFINITY, 77), 77)
})

// ─── applyLivePrices ────────────────────────────────────────────────────────

test('applyLivePrices — overrides snapshot price with live when present', () => {
  const [t] = applyLivePrices([tour()], new Map([[448405, 80]]))
  assert.equal(t.price, 80)
})

test('applyLivePrices — keeps snapshot price when no live entry for the product', () => {
  const [t] = applyLivePrices([tour()], new Map())
  assert.equal(t.price, 77)
})

test('applyLivePrices — keeps snapshot when live entry is null (upstream failure)', () => {
  const [t] = applyLivePrices([tour()], new Map([[448405, null]]))
  assert.equal(t.price, 77)
})

test('applyLivePrices — passes through non-Bokun tours untouched (same reference)', () => {
  const noProduct = tour({ bokunProductId: undefined })
  const [t] = applyLivePrices([noProduct], new Map([[448405, 80]]))
  assert.equal(t, noProduct) // identity preserved — no needless clone
})

test('applyLivePrices — unchanged price keeps the same object reference', () => {
  const same = tour()
  const [t] = applyLivePrices([same], new Map([[448405, 77]])) // live == snapshot
  assert.equal(t, same)
})

test('applyLivePrices — does not mutate the input tours', () => {
  const input = tour()
  applyLivePrices([input], new Map([[448405, 80]]))
  assert.equal(input.price, 77) // original untouched
})

test('applyLivePrices — per-booking (flat) tour: overrides the flat amount only', () => {
  // Catamaran: pricedPerPerson=false, snapshot flat 2000. Live starting price
  // for a per-booking tour is the pricePerBooking amount — override price,
  // never touch pricedPerPerson (which stays snapshot-derived).
  const cat = tour({ slug: 'catamaran', bokunProductId: 1134501, price: 2000, pricedPerPerson: false })
  const [t] = applyLivePrices([cat], new Map([[1134501, 2100]]))
  assert.equal(t.price, 2100)
  assert.equal(t.pricedPerPerson, false)
})

test('withResolvedSeoPrice keeps a dollar sign written before {price}', () => {
  const out = withResolvedSeoPrice({
    price: 77,
    seoDescription: 'From ${price}.',
  })
  assert.equal(out.seoDescription, 'From $77.')
})

test('applyLivePrices — mixed fleet resolves each tour independently', () => {
  const ey = tour({ slug: 'el-yunque', bokunProductId: 448405, price: 77 })
  const salsa = tour({ slug: 'salsa', bokunProductId: 680641, price: 22 })
  const out = applyLivePrices([ey, salsa], new Map([[448405, 80]])) // salsa has no live entry
  assert.equal(out[0].price, 80) // live
  assert.equal(out[1].price, 22) // snapshot fallback
})
