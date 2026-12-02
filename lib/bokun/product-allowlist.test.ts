import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildProductAllowlist, isAllowedProductId } from './product-allowlist.ts'
// The test file is only ever run by `node --test`, which supports the JSON
// import attribute — so we can read the REAL snapshot here to assert anti-drift
// without forcing the attribute into any webpack-compiled module.
import realSnapshot from '../cms/data/bokun-snapshot.json' with { type: 'json' }

// Fixture mirroring the snapshot shape (slug → entry). Real product IDs:
// El Yunque 448405, Catamaran 1134501, Salsa 680641.
const SHAPE = {
  'el-yunque': { productId: 448405 },
  catamaran: { productId: 1134501 },
  salsa: { productId: 680641 },
}

test('buildProductAllowlist — extracts every productId from the snapshot entries', () => {
  const set = buildProductAllowlist(SHAPE)
  assert.equal(set.size, 3)
  assert.ok(set.has(448405) && set.has(1134501) && set.has(680641))
})

test('buildProductAllowlist — skips missing / zero / negative / non-integer ids', () => {
  const set = buildProductAllowlist({
    a: {},
    b: { productId: 0 },
    c: { productId: -5 },
    d: { productId: 1.5 },
    e: { productId: 123 },
  })
  assert.deepEqual([...set], [123])
})

test('isAllowedProductId — allows real products', () => {
  const set = buildProductAllowlist(SHAPE)
  assert.equal(isAllowedProductId(set, 448405), true)
  assert.equal(isAllowedProductId(set, 1134501), true)
  assert.equal(isAllowedProductId(set, 680641), true)
})

test('isAllowedProductId — rejects enumerated / unknown / off-by-one ids (amplification guard)', () => {
  const set = buildProductAllowlist(SHAPE)
  assert.equal(isAllowedProductId(set, 999999999), false)
  assert.equal(isAllowedProductId(set, 448406), false) // off-by-one from a real id
  assert.equal(isAllowedProductId(set, 1), false)
})

test('isAllowedProductId — rejects non-positive / non-finite ids', () => {
  const set = buildProductAllowlist(SHAPE)
  assert.equal(isAllowedProductId(set, 0), false)
  assert.equal(isAllowedProductId(set, -448405), false)
  assert.equal(isAllowedProductId(set, Number.NaN), false)
  assert.equal(isAllowedProductId(set, Number.POSITIVE_INFINITY), false)
})

test('anti-drift — the committed snapshot yields exactly the three real products', () => {
  const set = buildProductAllowlist(realSnapshot as Record<string, { productId?: number }>)
  assert.deepEqual([...set].sort((a, b) => a - b), [448405, 680641, 1134501])
})
