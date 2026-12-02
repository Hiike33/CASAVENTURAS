import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { PricingCategory } from '../../app/api/bokun/checkout-context/route.ts'
import { seedQty } from './seed-qty.ts'

// Helper: produce the typical Bokun pricing category list (Adult + Child)
// observed on el-yunque (bokun-snapshot.json: id 725662 Adult default,
// 801219 Child non-default).
function cats(): PricingCategory[] {
  return [
    { id: 725662, title: 'Adult', ticketCategory: 'ADULT', defaultCategory: true, minAge: 18, maxAge: 70 },
    { id: 801219, title: 'Child', ticketCategory: 'CHILD', defaultCategory: false, minAge: 4, maxAge: 17 },
  ]
}

// ─── default seed behaviour (back-compat) ─────────────────────────────────

test('seedQty: no initialGuests → default 2 in defaultCategory, 0 elsewhere', () => {
  const result = seedQty(cats())
  assert.equal(result[725662], 2, 'Adult (defaultCategory) seeded at 2')
  assert.equal(result[801219], 0, 'Child seeded at 0')
})

test('seedQty: explicit undefined → same as omitted (back-compat)', () => {
  const result = seedQty(cats(), undefined)
  assert.equal(result[725662], 2)
  assert.equal(result[801219], 0)
})

// ─── upstream-aware seed (the actual fix) ─────────────────────────────────

test('seedQty: initialGuests=4 → 4 in defaultCategory, 0 elsewhere', () => {
  const result = seedQty(cats(), 4)
  assert.equal(result[725662], 4, 'Adult should receive the propagated guest count')
  assert.equal(result[801219], 0, 'Child stays at 0 — user redistributes via QtyStepper')
})

test('seedQty: initialGuests=12 (catamaran max) → 12 in defaultCategory', () => {
  const result = seedQty(cats(), 12)
  assert.equal(result[725662], 12)
})

test('seedQty: initialGuests=1 → 1 in defaultCategory (lowest valid)', () => {
  const result = seedQty(cats(), 1)
  assert.equal(result[725662], 1)
})

// ─── defensive against invalid initialGuests ──────────────────────────────

test('seedQty: initialGuests=0 → fallback 2', () => {
  const result = seedQty(cats(), 0)
  assert.equal(result[725662], 2)
})

test('seedQty: initialGuests negative → fallback 2', () => {
  const result = seedQty(cats(), -5)
  assert.equal(result[725662], 2)
})

test('seedQty: initialGuests NaN → fallback 2', () => {
  const result = seedQty(cats(), NaN)
  assert.equal(result[725662], 2)
})

test('seedQty: initialGuests Infinity → fallback 2', () => {
  const result = seedQty(cats(), Infinity)
  assert.equal(result[725662], 2)
})

test('seedQty: initialGuests decimal → floored', () => {
  const result = seedQty(cats(), 3.7)
  assert.equal(result[725662], 3, 'half-passengers are not a thing — floor defensively')
})

// ─── pricing category shape edge cases ────────────────────────────────────

test('seedQty: empty categories → empty seed map', () => {
  assert.deepEqual(seedQty([], 4), {})
})

test('seedQty: no defaultCategory flagged anywhere → all zeros', () => {
  const oddCats: PricingCategory[] = [
    { id: 1, title: 'Adult', ticketCategory: 'ADULT', defaultCategory: false },
    { id: 2, title: 'Child', ticketCategory: 'CHILD', defaultCategory: false },
  ]
  const result = seedQty(oddCats, 4)
  assert.equal(result[1], 0)
  assert.equal(result[2], 0)
})

test('seedQty: multiple defaultCategory true → all get initialGuests (Bokun should not do this, but defensive)', () => {
  const multiDefault: PricingCategory[] = [
    { id: 1, title: 'Adult', ticketCategory: 'ADULT', defaultCategory: true },
    { id: 2, title: 'Senior', ticketCategory: 'SENIOR', defaultCategory: true },
  ]
  const result = seedQty(multiDefault, 4)
  assert.equal(result[1], 4)
  assert.equal(result[2], 4)
})

test('seedQty: defaultCategory undefined treated as false (no seed)', () => {
  const undefDefault: PricingCategory[] = [
    { id: 1, title: 'Adult', ticketCategory: 'ADULT' }, // no defaultCategory field
  ]
  const result = seedQty(undefDefault, 4)
  assert.equal(result[1], 0)
})
