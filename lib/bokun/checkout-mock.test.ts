import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeDevMockTotal, type PromoSimulator } from './checkout-mock.ts'

// Stub simulator — tests inject their own to avoid coupling to the real catalog.
function neverValid(): { valid: false } {
  return { valid: false }
}

// ─── D-040 · clientPreview echo (post-D-039 path) ─────────────────────────
//
// When the client sends a preview total (via D-039 clientPreview field),
// the mock must echo it back so the client-side checkPriceMismatch doesn't
// fire a faux-positif on legitimate dev-mock submits.

test('computeDevMockTotal: clientPreview present → echoes its total (catamaran $2000)', () => {
  // Catamaran 2pax preview = $2000 (flat per-booking).
  // Pre-D-040, mock returned 2 × $100 = $200 → mismatch $1800.
  assert.equal(
    computeDevMockTotal(
      { passengers: [{}, {}], clientPreview: { total: 2000 } },
      neverValid as PromoSimulator,
    ),
    2000,
  )
})

test('computeDevMockTotal: clientPreview present → echoes its total (el-yunque $178)', () => {
  // El Yunque 2pax @ $89/pers = $178 preview. Mock pre-D-040 would have
  // returned $200 (close but not equal → mismatch $22 still flagged).
  assert.equal(
    computeDevMockTotal(
      { passengers: [{}, {}], clientPreview: { total: 178 } },
      neverValid as PromoSimulator,
    ),
    178,
  )
})

test('computeDevMockTotal: clientPreview $0 legitimate is NOT treated as missing', () => {
  // Edge case mirroring D-038 resolveRate concern: `??` would silently
  // fall back to the legacy path for $0. `!== undefined` preserves $0.
  assert.equal(
    computeDevMockTotal(
      { passengers: [{}], clientPreview: { total: 0 } },
      neverValid as PromoSimulator,
    ),
    0,
  )
})

test('computeDevMockTotal: clientPreview takes precedence over promo (no double-discount)', () => {
  // Critical: clientPreview.total is `effectiveTotal` (already post-promo
  // client-side). Re-applying the promo here would double-discount.
  // The injected simulator is "valid with $50 discount" but must be IGNORED
  // because clientPreview is set.
  assert.equal(
    computeDevMockTotal(
      {
        passengers: [{}, {}],
        promoCode: 'SUMMER10',
        clientPreview: { total: 180 },
      },
      () => ({ valid: true, discount: 50 }),
    ),
    180,
    'clientPreview wins; promo is NOT re-applied (would have been 180 - 50 = 130 if double-discounted)',
  )
})

// ─── Legacy back-compat path (no clientPreview) ───────────────────────────
//
// Callers that don't send preview (manual curl, test fixtures) still hit
// the original pax × $100 + promo logic.

test('computeDevMockTotal: no clientPreview, no promo → pax × $100 legacy', () => {
  assert.equal(
    computeDevMockTotal(
      { passengers: [{}, {}, {}] },
      neverValid as PromoSimulator,
    ),
    300,
  )
})

test('computeDevMockTotal: no clientPreview, valid promo → discount applied to subtotal', () => {
  // 2pax × $100 = $200 subtotal, $50 off → $150.
  assert.equal(
    computeDevMockTotal(
      { passengers: [{}, {}], promoCode: 'SUMMER10' },
      () => ({ valid: true, discount: 50 }),
    ),
    150,
  )
})

test('computeDevMockTotal: no clientPreview, invalid promo → subtotal unchanged', () => {
  assert.equal(
    computeDevMockTotal(
      { passengers: [{}, {}], promoCode: 'BADCODE' },
      neverValid as PromoSimulator,
    ),
    200,
  )
})

test('computeDevMockTotal: no clientPreview, promo discount > subtotal → clamped to 0', () => {
  // Defensive: a malformed catalog entry could yield discount > subtotal.
  // `Math.max(0, ...)` prevents negative totals.
  assert.equal(
    computeDevMockTotal(
      { passengers: [{}] },
      () => ({ valid: true, discount: 999 }),
    ),
    100,
    'no promo, no clamping needed',
  )
  assert.equal(
    computeDevMockTotal(
      { passengers: [{}], promoCode: 'BIGOFF' },
      () => ({ valid: true, discount: 999 }),
    ),
    0,
    'discount $999 on $100 subtotal clamps to 0, not negative',
  )
})

test('computeDevMockTotal: pure — same input → same output', () => {
  const args: Parameters<typeof computeDevMockTotal> = [
    { passengers: [{}, {}], clientPreview: { total: 2000 } },
    neverValid as PromoSimulator,
  ]
  assert.equal(computeDevMockTotal(...args), computeDevMockTotal(...args))
})
