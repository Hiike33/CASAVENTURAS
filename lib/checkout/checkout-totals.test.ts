import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeTotal,
  computeTotalGuests,
  computeCategoryMax,
  resolveRate,
} from './checkout-totals.ts'
import type { Tour } from '../types/cms.ts'
import type { CheckoutContext, PricingCategory } from '../../app/api/bokun/checkout-context/route.ts'

// ─── Fixtures ─────────────────────────────────────────────────────────────

function tour(overrides: Partial<Tour> = {}): Tour {
  return {
    slug: 'el-yunque',
    name: 'El Yunque',
    price: 89,
    pricedPerPerson: true,
    bokunProductId: 448405,
    ...overrides,
  } as Tour
}

function category(id: number, defaultCategory = false): PricingCategory {
  return {
    id,
    title: `Cat ${id}`,
    ticketCategory: 'ADULT',
    defaultCategory,
  }
}

function ctxWith(...categories: PricingCategory[]): CheckoutContext {
  return {
    productId: 448405,
    title: 'El Yunque',
    meetingType: 'PICK_UP',
    pickupService: true,
    customPickupAllowed: false,
    startPoints: [],
    pricingCategories: categories,
    pickupPlaces: [],
    bookingQuestions: [],
    requiredCustomerFields: [],
    cancellationPolicy: { title: '24h' },
    content: {},
  } as CheckoutContext
}

// ─── computeTotalGuests ───────────────────────────────────────────────────

test('computeTotalGuests: empty {} returns 0', () => {
  assert.equal(computeTotalGuests({}), 0)
})

test('computeTotalGuests: sums positive integer counts', () => {
  assert.equal(computeTotalGuests({ 1: 2, 2: 3 }), 5)
})

test('computeTotalGuests: drops 0 / negative / NaN values defensively', () => {
  assert.equal(computeTotalGuests({ 1: 2, 2: 0, 3: -5, 4: NaN as number }), 2)
})

test('computeTotalGuests: handles a single category', () => {
  assert.equal(computeTotalGuests({ 100: 7 }), 7)
})

// ─── computeTotal — per-booking branch (private catamaran) ────────────────

test('computeTotal: per-booking tour returns tour.price flat (qty ignored)', () => {
  const t = tour({ pricedPerPerson: false, price: 249 })
  assert.equal(computeTotal(null, {}, t, new Map()), 249)
  assert.equal(
    computeTotal(ctxWith(category(1)), { 1: 5 }, t, new Map([[1, 100]])),
    249,
    'priceByCategory and qty are both ignored for per-booking',
  )
})

// ─── computeTotal — pre-context fallback ──────────────────────────────────

test('computeTotal: ctx=null with empty qty returns tour.price (1 guest implied)', () => {
  const t = tour({ price: 89 })
  assert.equal(computeTotal(null, {}, t, new Map()), 89)
})

test('computeTotal: ctx=null multiplies tour.price by total guests', () => {
  const t = tour({ price: 89 })
  assert.equal(computeTotal(null, { 1: 2, 2: 1 }, t, new Map()), 89 * 3)
})

// ─── computeTotal — per-person main path ──────────────────────────────────

test('computeTotal: sums qty × price across categories using priceByCategory', () => {
  const c = ctxWith(category(1), category(2))
  const prices = new Map([
    [1, 77], // Adult
    [2, 50], // Child
  ])
  // 2 adults @ 77 + 1 child @ 50 = 154 + 50 = 204
  assert.equal(computeTotal(c, { 1: 2, 2: 1 }, tour(), prices), 204)
})

test('computeTotal: missing category in priceByCategory falls back to tour.price', () => {
  const c = ctxWith(category(1), category(99))
  const prices = new Map([[1, 77]])
  // 1 @ 77 + 2 @ 89 (fallback) = 255
  assert.equal(computeTotal(c, { 1: 1, 99: 2 }, tour({ price: 89 }), prices), 255)
})

test('computeTotal: empty qty + ctx with categories returns 0', () => {
  const c = ctxWith(category(1), category(2))
  assert.equal(
    computeTotal(c, {}, tour(), new Map([[1, 77]])),
    0,
    'no guests booked → no charge',
  )
})

test('computeTotal: qty entries for unknown categories are ignored (only ctx categories count)', () => {
  const c = ctxWith(category(1))
  const prices = new Map([[1, 77]])
  // qty for category 999 isn't in ctx.pricingCategories → ignored
  assert.equal(computeTotal(c, { 1: 2, 999: 5 }, tour(), prices), 154)
})

test('computeTotal: zero-amount price in map (free category) is honored', () => {
  const c = ctxWith(category(1), category(2))
  const prices = new Map([
    [1, 77],
    [2, 0], // free child
  ])
  assert.equal(computeTotal(c, { 1: 1, 2: 3 }, tour(), prices), 77)
})

// ─── computeCategoryMax (D-034 — shared occupancy cap across categories) ──
//
// Formula: maxOccupancy - (totalGuests - currentValue)
// Meaning: "what this category can still add without breaking the shared cap"
// Critical for El Yunque (2 categories Adult+Child, cap 13 shared) so user
// can't book 13 Adults + 13 Children = 26 people on a 13-seat tour.

test('computeCategoryMax: maxOccupancy undefined → uses fallback 13', () => {
  // Mirrors the BookingSidebar/HomeBookingForm ?? 13 default for tours
  // without an explicit cap (e.g. salsa).
  assert.equal(computeCategoryMax(undefined, 0, 0), 13)
})

test('computeCategoryMax: catamaran-style single-category (cap 12, currentQty=0)', () => {
  // Charter private: 1 category, totalGuests = currentQty, so max = cap.
  assert.equal(computeCategoryMax(12, 0, 0), 12)
  assert.equal(computeCategoryMax(12, 5, 5), 12) // currentQty=5, totalGuests=5
  assert.equal(computeCategoryMax(12, 12, 12), 12) // at cap, can stay
})

test('computeCategoryMax: el-yunque-style 2 categories sharing cap 13', () => {
  // Scenario: Adult=8, Child=5, totalGuests=13, cap=13 (AT cap).
  // For Adult (currentQty=8) : 13 - (13 - 8) = 8 → max=current → + disabled.
  // For Child (currentQty=5) : 13 - (13 - 5) = 5 → max=current → + disabled.
  assert.equal(computeCategoryMax(13, 13, 8), 8)
  assert.equal(computeCategoryMax(13, 13, 5), 5)
})

test('computeCategoryMax: room remaining — Adult=8 + Child=2 cap 13', () => {
  // totalGuests=10, cap=13, 3 seats left.
  // Adult (qty=8) : 13 - (10 - 8) = 11 → can grow to 11.
  // Child (qty=2) : 13 - (10 - 2) = 5  → can grow to 5.
  assert.equal(computeCategoryMax(13, 10, 8), 11)
  assert.equal(computeCategoryMax(13, 10, 2), 5)
})

test('computeCategoryMax: clamps negative result to 0 (defensive)', () => {
  // Pathological case: user state somehow has totalGuests > cap (DevTools
  // bypass, stale state). max should never go negative — clamp to 0
  // so the + button stays disabled and the user can only decrement.
  assert.equal(computeCategoryMax(13, 20, 5), 0)
  assert.equal(computeCategoryMax(12, 50, 0), 0)
})

test('computeCategoryMax: handles maxOccupancy=0 (no booking allowed)', () => {
  // Defensive: tour temporarily disabled. Cap=0 → max=0 for everyone.
  assert.equal(computeCategoryMax(0, 0, 0), 0)
})

test('computeCategoryMax: non-finite maxOccupancy treated as undefined', () => {
  // Defensive against bad CMS data (NaN, Infinity).
  assert.equal(computeCategoryMax(NaN as number, 0, 0), 13)
  assert.equal(computeCategoryMax(Infinity, 0, 0), 13)
})

// ─── resolveRate (D-038 — SSOT for per-category rate lookup) ─────────────
//
// Centralizes the `priceByCategory.get(id) ?? tour.price` pattern that was
// duplicated across use-checkout-total.ts and checkout-totals.ts. Returns
// both the resolved rate AND an `isFallback` boolean so callers can emit
// observability logs when the fallback path is hit (silent overbilling
// detection — see D-038 rationale).
//
// Behaviour preserved (back-compat with the duplicated callers) :
//   - Category present in map → its value, isFallback=false
//   - Category absent / map empty → tour.price, isFallback=true
//   - Legitimate $0 entry in map → 0, isFallback=false (NOT treated as missing)

test('resolveRate: category present in map → returns its value, not fallback', () => {
  const map = new Map([[1, 50]])
  assert.deepEqual(resolveRate(map, 1, 89), { rate: 50, isFallback: false })
})

test('resolveRate: category absent from map → tour.price fallback, isFallback=true', () => {
  const map = new Map([[1, 50]])
  assert.deepEqual(resolveRate(map, 999, 89), { rate: 89, isFallback: true })
})

test('resolveRate: empty map → tour.price fallback, isFallback=true', () => {
  assert.deepEqual(resolveRate(new Map(), 1, 89), { rate: 89, isFallback: true })
})

test('resolveRate: legitimate $0 rate in map is NOT treated as missing', () => {
  // Critical: Bokun may legitimately price INFANT at $0. The check must
  // use `=== undefined` (not falsy ??), otherwise $0 would silently
  // fallback to tour.price (= adult price) — the exact bug S4 is fixing.
  const map = new Map([[1, 0]])
  assert.deepEqual(resolveRate(map, 1, 89), { rate: 0, isFallback: false })
})

test('resolveRate: rate differs from tour.price → returns map rate, not fallback', () => {
  // Child rate often lower than adult — preserve the actual map value.
  const map = new Map([[1, 77]])
  assert.deepEqual(resolveRate(map, 1, 89), { rate: 77, isFallback: false })
})

test('resolveRate: tour.price is NOT mutated when used as fallback', () => {
  // Defensive: ensure the function returns a fresh object each call,
  // doesn't mutate the input or share references between calls.
  const r1 = resolveRate(new Map(), 1, 89)
  const r2 = resolveRate(new Map(), 2, 89)
  assert.notEqual(r1, r2, 'each call returns a fresh object')
  assert.equal(r1.rate, 89)
  assert.equal(r2.rate, 89)
})

// ─── Determinism ──────────────────────────────────────────────────────────

test('pure: same inputs → same output (computeTotal)', () => {
  const c = ctxWith(category(1), category(2))
  const prices = new Map([[1, 77], [2, 50]])
  const t = tour()
  const a = computeTotal(c, { 1: 2, 2: 1 }, t, prices)
  const b = computeTotal(c, { 1: 2, 2: 1 }, t, prices)
  assert.equal(a, b)
})
