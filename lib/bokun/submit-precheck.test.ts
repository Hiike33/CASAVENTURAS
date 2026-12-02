import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { BokunAvailability } from './types.ts'
import type { CheckoutSubmitRequest } from './checkout-payload.ts'
import {
  computeRequiredUnits,
  matchSlotForSubmit,
} from './submit-precheck.ts'

// ─── Helpers / fixtures ─────────────────────────────────────────────────────

function slot(overrides: Partial<BokunAvailability> = {}): BokunAvailability {
  return {
    id: 'slot_test',
    activityId: 448405,
    date: 0,
    availabilityCount: 13,
    soldOut: false,
    startTimeId: 100,
    ...overrides,
  }
}

function payload(
  overrides: Partial<Pick<CheckoutSubmitRequest, 'rateId' | 'passengers'>> = {},
): Pick<CheckoutSubmitRequest, 'rateId' | 'passengers'> {
  return {
    rateId: 918982,
    passengers: [
      { pricingCategoryId: 725662, firstName: 'A', lastName: 'A' },
      { pricingCategoryId: 725662, firstName: 'B', lastName: 'B' },
    ],
    ...overrides,
  }
}

// ─── matchSlotForSubmit ─────────────────────────────────────────────────────

test('matchSlotForSubmit: finds slot by startTimeId', () => {
  const slots = [slot({ id: 'a', startTimeId: 100 }), slot({ id: 'b', startTimeId: 200 })]
  const result = matchSlotForSubmit(slots, 200)
  assert.equal(result?.id, 'b')
})

test('matchSlotForSubmit: returns undefined when no match', () => {
  const slots = [slot({ startTimeId: 100 })]
  assert.equal(matchSlotForSubmit(slots, 999), undefined)
})

test('matchSlotForSubmit: undefined startTimeId → undefined (caller fail-open)', () => {
  const slots = [slot({ startTimeId: 100 })]
  assert.equal(matchSlotForSubmit(slots, undefined), undefined)
})

test('matchSlotForSubmit: NaN startTimeId → undefined (defensive)', () => {
  const slots = [slot({ startTimeId: 100 })]
  assert.equal(matchSlotForSubmit(slots, NaN), undefined)
})

test('matchSlotForSubmit: empty availabilities → undefined', () => {
  assert.equal(matchSlotForSubmit([], 100), undefined)
})

// ─── computeRequiredUnits — per-person tours ────────────────────────────────

test('computeRequiredUnits: per-person tour with 2 passengers → 2', () => {
  const s = slot({
    pricesByRate: [
      {
        activityRateId: 918982,
        pricePerCategoryUnit: [{ id: 725662, amount: { amount: 77, currency: 'USD' } }],
      },
    ],
  })
  assert.equal(computeRequiredUnits(payload({ passengers: payload().passengers }), s), 2)
})

test('computeRequiredUnits: per-person tour with 13 passengers (el-yunque cap) → 13', () => {
  const passengers = Array.from({ length: 13 }, (_, i) => ({
    pricingCategoryId: 725662,
    firstName: String(i),
    lastName: String(i),
  }))
  const s = slot({
    pricesByRate: [
      {
        activityRateId: 918982,
        pricePerCategoryUnit: [{ id: 725662, amount: { amount: 77, currency: 'USD' } }],
      },
    ],
  })
  assert.equal(computeRequiredUnits(payload({ passengers }), s), 13)
})

// ─── computeRequiredUnits — private charter (catamaran) ──────────────────────

test('computeRequiredUnits: private charter (pricePerBooking only) with 4 passengers → 1', () => {
  const passengers = Array.from({ length: 4 }, (_, i) => ({
    pricingCategoryId: 1,
    firstName: String(i),
    lastName: String(i),
  }))
  const s = slot({
    pricesByRate: [
      {
        activityRateId: 918982,
        pricePerBooking: { amount: 2000, currency: 'USD' },
      },
    ],
  })
  assert.equal(
    computeRequiredUnits(payload({ passengers }), s),
    1,
    'private charter: 1 unit = the boat, regardless of passenger count',
  )
})

test('computeRequiredUnits: private charter with 12 passengers (max) → still 1', () => {
  const passengers = Array.from({ length: 12 }, (_, i) => ({
    pricingCategoryId: 1,
    firstName: String(i),
    lastName: String(i),
  }))
  const s = slot({
    pricesByRate: [
      {
        activityRateId: 918982,
        pricePerBooking: { amount: 2000, currency: 'USD' },
      },
    ],
  })
  assert.equal(computeRequiredUnits(payload({ passengers }), s), 1)
})

test('computeRequiredUnits: private charter with 1 passenger → still 1', () => {
  const s = slot({
    pricesByRate: [
      {
        activityRateId: 918982,
        pricePerBooking: { amount: 2000, currency: 'USD' },
      },
    ],
  })
  assert.equal(
    computeRequiredUnits(payload({ passengers: [{ pricingCategoryId: 1 }] }), s),
    1,
  )
})

// ─── computeRequiredUnits — defensive defaults ──────────────────────────────

test('computeRequiredUnits: no matching rate in pricesByRate → falls back to passengers.length', () => {
  const s = slot({
    pricesByRate: [
      {
        activityRateId: 999999, // does not match payload.rateId=918982
        pricePerBooking: { amount: 2000, currency: 'USD' },
      },
    ],
  })
  assert.equal(
    computeRequiredUnits(payload(), s),
    2,
    'no rate match → safer to over-check (per-person interpretation)',
  )
})

test('computeRequiredUnits: missing pricesByRate → falls back to passengers.length', () => {
  const s = slot({})
  assert.equal(computeRequiredUnits(payload(), s), 2)
})

test('computeRequiredUnits: rate has both pricePerBooking AND pricePerCategoryUnit → treat as per-person', () => {
  // Defensive : if Bokun returns both, the per-person breakdown is the
  // authoritative signal (would be unusual but safer to over-check).
  const s = slot({
    pricesByRate: [
      {
        activityRateId: 918982,
        pricePerBooking: { amount: 2000, currency: 'USD' },
        pricePerCategoryUnit: [{ id: 725662, amount: { amount: 77, currency: 'USD' } }],
      },
    ],
  })
  assert.equal(computeRequiredUnits(payload(), s), 2)
})

test('computeRequiredUnits: empty passengers list → 1 (belt + suspenders, validate() blocks 0)', () => {
  const s = slot({})
  assert.equal(computeRequiredUnits(payload({ passengers: [] }), s), 1)
})
