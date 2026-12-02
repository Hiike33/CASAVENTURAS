import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  countSelectedGuests,
  shouldValidatePromo,
  classifyPromoTransportError,
} from './promo-guard.ts'

describe('countSelectedGuests', () => {
  it('sums positive per-category quantities', () => {
    assert.equal(countSelectedGuests({ 725662: 2, 801219: 1 }), 3)
  })
  it('is 0 when every category is 0 (the empty-passenger state)', () => {
    assert.equal(countSelectedGuests({ 664160: 0 }), 0)
    assert.equal(countSelectedGuests({}), 0)
  })
  it('ignores negative / bogus values defensively', () => {
    assert.equal(countSelectedGuests({ 1: -3, 2: 2 }), 2)
  })
})

describe('shouldValidatePromo', () => {
  const base = { hasContext: true, startTimeId: 1850341, rateId: 918982 }

  it('fires for a per-person tour with guests selected (El Yunque)', () => {
    assert.equal(
      shouldValidatePromo({ ...base, total: 178, qty: { 725662: 2 } }),
      true,
    )
  })

  // The catamaran bug: flat-priced private charter keeps total > 0 even at
  // 0 guests, so the old `total <= 0` guard let an empty passenger list
  // reach Bokun (→ 400 → "Could not verify the code").
  it('does NOT fire for a flat-priced tour at 0 guests (catamaran repro)', () => {
    assert.equal(
      shouldValidatePromo({ ...base, total: 2000, qty: { 664160: 0 } }),
      false,
    )
    assert.equal(
      shouldValidatePromo({ ...base, total: 2000, qty: {} }),
      false,
    )
  })

  it('does not fire without context / slot / rate / total', () => {
    assert.equal(shouldValidatePromo({ ...base, hasContext: false, total: 2000, qty: { 664160: 1 } }), false)
    assert.equal(shouldValidatePromo({ ...base, startTimeId: 0, total: 2000, qty: { 664160: 1 } }), false)
    assert.equal(shouldValidatePromo({ ...base, rateId: 0, total: 2000, qty: { 664160: 1 } }), false)
    assert.equal(shouldValidatePromo({ ...base, total: 0, qty: { 664160: 1 } }), false)
  })

  it('fires for a flat-priced tour once ≥1 guest is chosen', () => {
    assert.equal(
      shouldValidatePromo({ ...base, total: 2000, qty: { 664160: 1 } }),
      true,
    )
  })
})

describe('classifyPromoTransportError', () => {
  it('maps 429 to a dedicated rate_limited reason', () => {
    assert.equal(classifyPromoTransportError(429), 'rate_limited')
  })
  it('maps everything else to network', () => {
    assert.equal(classifyPromoTransportError(502), 'network')
    assert.equal(classifyPromoTransportError(500), 'network')
    assert.equal(classifyPromoTransportError(undefined), 'network')
  })
})
