import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Tour } from '../../types/cms.ts'
import { tours } from './tours.en.ts'
import { tours as toursEs } from './tours.es.ts'
import { tours as toursFr } from './tours.fr.ts'
import {
  enrichToursWithSnapshot,
  formatStartTime,
  formatStartTimeRange,
  getDisplayTime,
  getDisplayDaysLabel,
} from '../../bokun/snapshot.ts'
import type { BokunSnapshotMap, BokunTourSnapshot } from '../../bokun/snapshot.ts'

// Load the real Bokun snapshot committed alongside the code. If the file is
// empty ({}) on a dev laptop without creds, these integration assertions
// skip rather than fail , the pure unit tests below still run.
const here = dirname(fileURLToPath(import.meta.url))
const snapshot = JSON.parse(readFileSync(resolve(here, 'bokun-snapshot.json'), 'utf-8')) as Record<
  string,
  { startTimes?: string[] }
>

// ─── formatStartTime ─────────────────────────────────────────────────────

test('formatStartTime: morning hours render as AM', () => {
  assert.equal(formatStartTime('08:00'), '8 AM')
  assert.equal(formatStartTime('10:00'), '10 AM')
  assert.equal(formatStartTime('00:00'), '12 AM')
})

test('formatStartTime: afternoon/evening hours render as PM', () => {
  assert.equal(formatStartTime('12:00'), '12 PM')
  assert.equal(formatStartTime('13:00'), '1 PM')
  assert.equal(formatStartTime('17:00'), '5 PM')
  assert.equal(formatStartTime('23:00'), '11 PM')
})

test('formatStartTime: non-zero minutes keep HH:mm form with AM/PM', () => {
  assert.equal(formatStartTime('08:30'), '8:30 AM')
  assert.equal(formatStartTime('14:45'), '2:45 PM')
})

test('formatStartTimeRange: empty or undefined returns undefined', () => {
  assert.equal(formatStartTimeRange(undefined), undefined)
  assert.equal(formatStartTimeRange([]), undefined)
})

test('formatStartTimeRange: single time renders as single time', () => {
  assert.equal(formatStartTimeRange(['17:00']), '5 PM')
  assert.equal(formatStartTimeRange(['10:00']), '10 AM')
})

test('formatStartTimeRange: span <=60min renders compact range', () => {
  // El Yunque real case: 4 staggered bus pickups 08:00..08:30.
  assert.equal(formatStartTimeRange(['08:00', '08:10', '08:20', '08:30']), '8–8:30 AM')
  assert.equal(formatStartTimeRange(['08:30', '08:00']), '8–8:30 AM') // sorting
  assert.equal(formatStartTimeRange(['09:00', '10:00']), '9–10 AM')
})

test('formatStartTimeRange: spread >60min renders comma list', () => {
  assert.equal(formatStartTimeRange(['09:00', '14:00']), '9 AM, 2 PM')
})

test('formatStartTime: invalid inputs return undefined', () => {
  assert.equal(formatStartTime(undefined), undefined)
  assert.equal(formatStartTime(''), undefined)
  assert.equal(formatStartTime('not a time'), undefined)
  assert.equal(formatStartTime('25:00'), undefined)
  assert.equal(formatStartTime('12:60'), undefined)
})

// ─── getDisplayTime ──────────────────────────────────────────────────────

function mkTour(slug: string, snap?: BokunTourSnapshot): Tour {
  return {
    slug,
    name: `${slug} tour`,
    shortName: slug,
    category: 'x',
    tagColor: '#000',
    thumbBg: '#111',
    price: 100,
    priceNote: 'per person',
    duration: '3h',
    groupSize: '10',
    description: 'd',
    highlights: [],
    heroTag: 'h',
    photos: [],
    bokunSnapshot: snap,
  }
}

test('getDisplayTime: returns formatted Bokun time when snapshot present', () => {
  const snap: BokunTourSnapshot = { productId: 0, startTimes: ['17:00'], fetchedAt: '2026-04-20T00:00:00Z' }
  assert.equal(getDisplayTime(mkTour('salsa', snap)), '5 PM')
})

test('getDisplayTime: returns undefined when tour has no snapshot', () => {
  assert.equal(getDisplayTime(mkTour('orphan')), undefined)
})

test('getDisplayTime: returns undefined when snapshot has no startTimes', () => {
  const snap: BokunTourSnapshot = { productId: 0, fetchedAt: '2026-04-20T00:00:00Z' }
  assert.equal(getDisplayTime(mkTour('no-times', snap)), undefined)
})

test('getDisplayTime: multi staggered times render as range', () => {
  const snap: BokunTourSnapshot = {
    productId: 0,
    startTimes: ['08:00', '08:10', '08:20'],
    fetchedAt: '2026-04-20T00:00:00Z',
  }
  assert.equal(getDisplayTime(mkTour('el-yunque', snap)), '8–8:20 AM')
})

// ─── Live snapshot integration ──────────────────────────────────────────
// Validates the snapshot actually committed alongside the code is usable
// by the display helper. Skips cleanly when the snapshot is empty (dev
// laptops without Bokun creds).

// ─── getDisplayDaysLabel ────────────────────────────────────────────────

test('getDisplayDaysLabel: 7 days returns "Daily"', () => {
  const snap: BokunTourSnapshot = {
    productId: 0,
    daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    fetchedAt: '2026-04-20T00:00:00Z',
  }
  assert.equal(getDisplayDaysLabel(mkTour('daily', snap)), 'Daily')
})

test('getDisplayDaysLabel: single day returns full name', () => {
  const snap: BokunTourSnapshot = {
    productId: 0,
    daysOfWeek: ['Fri'],
    fetchedAt: '2026-04-20T00:00:00Z',
  }
  assert.equal(getDisplayDaysLabel(mkTour('salsa', snap)), 'Friday')
})

test('getDisplayDaysLabel: subset returns canonical Mon..Sun list', () => {
  const snap: BokunTourSnapshot = {
    productId: 0,
    daysOfWeek: ['Fri', 'Mon', 'Wed'], // deliberately out of order on input
    fetchedAt: '2026-04-20T00:00:00Z',
  }
  assert.equal(getDisplayDaysLabel(mkTour('partial', snap)), 'Mon, Wed, Fri')
})

test('getDisplayDaysLabel: empty or missing returns undefined', () => {
  assert.equal(getDisplayDaysLabel(mkTour('none')), undefined)
  const snap: BokunTourSnapshot = {
    productId: 0,
    daysOfWeek: [],
    fetchedAt: '2026-04-20T00:00:00Z',
  }
  assert.equal(getDisplayDaysLabel(mkTour('empty', snap)), undefined)
})

test('every tour with a live snapshot entry renders a display time (post-enrich)', () => {
  // Same pipeline LocalAdapter uses: raw CMS tours + snapshot JSON → enriched tours.
  // Tests that end-to-end, a tour with a snapshot entry produces a display time.
  const enriched = enrichToursWithSnapshot(tours, snapshot as BokunSnapshotMap)
  for (const t of enriched) {
    if (!snapshot[t.slug]?.startTimes?.length) continue
    const dt = getDisplayTime(t)
    assert.ok(
      dt && dt.length > 0,
      `tour "${t.slug}" has a live Bokun startTime but getDisplayTime returned falsy`,
    )
  }
})


// ─── maxOccupancy invariants (P0-3 — catamaran $2000 class prevention) ────
//
// Background: a private charter (catamaran, occupancy 12) was historically
// over-billed when the UI let users pick "13 guests" while the Bokun rate
// stayed flat-fee. The fix has two layers:
//   1. Data — every tour declares its hard maxOccupancy here. The UI reads
//      tour.maxOccupancy to cap the <input max=...> attribute.
//   2. UI — BookingSidebar.tsx + HomeBookingForm.tsx cap via HTML5.
// These assertions are the data half (the only half testable under
// node --test without React renderer).

test('catamaran tour declares maxOccupancy=12 (matches 40-ft Bali boat capacity)', () => {
  for (const [locale, list] of [['en', tours], ['es', toursEs], ['fr', toursFr]] as const) {
    const catamaran = list.find(t => t.slug === 'catamaran')
    assert.ok(catamaran, `catamaran missing in tours.${locale}.ts`)
    assert.equal(
      catamaran.maxOccupancy,
      12,
      `catamaran in tours.${locale}.ts must declare maxOccupancy=12 (private charter capacity)`,
    )
  }
})

test('el-yunque tour declares maxOccupancy=14 (booking cap; advertised group stays ≤13)', () => {
  for (const [locale, list] of [['en', tours], ['es', toursEs], ['fr', toursFr]] as const) {
    const el = list.find(t => t.slug === 'el-yunque')
    assert.ok(el, `el-yunque missing in tours.${locale}.ts`)
    assert.equal(
      el.maxOccupancy,
      14,
      `el-yunque in tours.${locale}.ts must declare maxOccupancy=14`,
    )
    // Usual group copy stays ≤13. 14 is only the booking ceiling when Bokun opens the day to 14.
    assert.equal(el.groupSize, '≤ 13', `el-yunque in tours.${locale}.ts advertised group size stays ≤ 13`)
  }
})

test('catamaran flat-fee invariant: pricedPerPerson === false (defense-in-depth)', () => {
  // Without this, even a correctly-capped UI can be bypassed via devtools
  // and getBookingTotal would still multiply. Both must hold.
  for (const [locale, list] of [['en', tours], ['es', toursEs], ['fr', toursFr]] as const) {
    const catamaran = list.find(t => t.slug === 'catamaran')
    assert.equal(
      catamaran?.pricedPerPerson,
      false,
      `catamaran in tours.${locale}.ts must declare pricedPerPerson=false`,
    )
  }
})
