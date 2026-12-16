import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { BokunAvailability } from './types.ts'
import {
  computeMaxGuests,
  computeMinGuests,
  isSlotAvailable,
} from './slot-availability.ts'

// ─── computeMaxGuests ──────────────────────────────────────────────────────

test('computeMaxGuests: tour cap only when no slot', () => {
  assert.equal(computeMaxGuests(13, undefined), 13)
})

test('computeMaxGuests: dynamic slot cap when slot has fewer places', () => {
  assert.equal(computeMaxGuests(13, 5), 5)
})

test('computeMaxGuests: tour cap when slot has more places', () => {
  // A tour whose own cap is 13 still stops at 13. This is not the El Yunque CMS cap.
  assert.equal(computeMaxGuests(13, 20), 13)
})

test('computeMaxGuests: El Yunque cap 14 and Bokun day 13 → 13', () => {
  assert.equal(computeMaxGuests(14, 13), 13)
})

test('computeMaxGuests: El Yunque cap 14 and Bokun day 14 → 14', () => {
  assert.equal(computeMaxGuests(14, 14), 14)
})

test('computeMaxGuests: El Yunque cap 14 and Bokun day 20 → 14', () => {
  assert.equal(computeMaxGuests(14, 20), 14)
})

test('computeMaxGuests: catamaran 12 — slot 12 → 12 (no degradation)', () => {
  assert.equal(computeMaxGuests(12, 12), 12)
})

test('computeMaxGuests: fallback 13 when tour cap missing', () => {
  assert.equal(computeMaxGuests(undefined, undefined), 13)
})

test('computeMaxGuests: fallback 13 when tour cap invalid', () => {
  assert.equal(computeMaxGuests(0, undefined), 13)
  assert.equal(computeMaxGuests(-5, undefined), 13)
  assert.equal(computeMaxGuests(NaN, undefined), 13)
  assert.equal(computeMaxGuests(Infinity, undefined), 13)
})

test('computeMaxGuests: handles slot 0 (sold out / no remaining)', () => {
  assert.equal(computeMaxGuests(13, 0), 0)
})

test('computeMaxGuests: floors decimals (Bokun should always send int but defensive)', () => {
  assert.equal(computeMaxGuests(13, 4.7), 4)
})

// ─── computeMinGuests ──────────────────────────────────────────────────────

test('computeMinGuests: defaults to 1 when undefined', () => {
  assert.equal(computeMinGuests(undefined), 1)
})

test('computeMinGuests: defaults to 1 when invalid', () => {
  assert.equal(computeMinGuests(0), 1)
  assert.equal(computeMinGuests(-1), 1)
  assert.equal(computeMinGuests(NaN), 1)
})

test('computeMinGuests: respects positive minimum', () => {
  assert.equal(computeMinGuests(4), 4)
})

test('computeMinGuests: floors decimals defensively', () => {
  assert.equal(computeMinGuests(2.9), 2)
})

// ─── isSlotAvailable ───────────────────────────────────────────────────────

function makeSlot(overrides: Partial<BokunAvailability> = {}): BokunAvailability {
  return {
    id: overrides.id ?? 'slot_test',
    activityId: 448405,
    date: 0,
    availabilityCount: 10,
    soldOut: false,
    ...overrides,
  }
}

test('isSlotAvailable: soldOut → not available regardless of count', () => {
  assert.equal(isSlotAvailable(makeSlot({ soldOut: true, availabilityCount: 13 }), 1), false)
})

test('isSlotAvailable: 0 places → not available', () => {
  assert.equal(isSlotAvailable(makeSlot({ availabilityCount: 0 }), 1), false)
})

test('isSlotAvailable: undefined count → not available (defensive)', () => {
  assert.equal(isSlotAvailable(makeSlot({ availabilityCount: undefined as unknown as number }), 1), false)
})

test('isSlotAvailable: capacity < requested → not available', () => {
  assert.equal(isSlotAvailable(makeSlot({ availabilityCount: 3 }), 5), false)
})

test('isSlotAvailable: capacity >= requested → available', () => {
  assert.equal(isSlotAvailable(makeSlot({ availabilityCount: 10 }), 4), true)
})

test('isSlotAvailable: at exact capacity → available (boundary)', () => {
  assert.equal(isSlotAvailable(makeSlot({ availabilityCount: 4 }), 4), true)
})

test('isSlotAvailable: requested < minParticipants → not available', () => {
  assert.equal(isSlotAvailable(makeSlot({ availabilityCount: 10, minParticipants: 4 }), 2), false)
})

test('isSlotAvailable: requested >= minParticipants → available', () => {
  assert.equal(isSlotAvailable(makeSlot({ availabilityCount: 10, minParticipants: 4 }), 4), true)
})

test('isSlotAvailable: no minParticipants field → defaults to min 1', () => {
  assert.equal(isSlotAvailable(makeSlot({ availabilityCount: 10 }), 1), true)
})
