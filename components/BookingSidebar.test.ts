// Static i18n guard for components/BookingSidebar.tsx.
//
// Before P2-7a, BookingSidebar held 20 hardcoded English strings spread
// across the main component + 3 in-file sub-components (SidebarSlotLine,
// SidebarSlotPicker, AvailabilityLine). It was the last booking surface
// bypassing next-intl on the 3 tour pages (el-yunque, catamaran, salsa).
// The fix wires useTranslations('BookingSidebar') against a new namespace
// with 20 keys (12 simple + 4 interpolations + 2 ICU plurals + 2 inherited
// from HomeBookingForm for cross-component visual consistency).
//
// Guards below ensure:
//   1. No regression — the 20 hardcoded EN strings must be gone.
//   2. useTranslations('BookingSidebar') is wired.
//   3. The namespace exists in all 3 locales with all 20 keys non-empty.
//   4. ICU plurals correctly formatted (spotsShort, spotsAvailable).
//   5. Interpolation placeholders present (amount, tour, hours).
//   6. Sentinels: real client email + P0-3 maxOccupancy cap preserved.
//   7. FR + ES are real translations of sample strings (not copy-paste).
//   8. Cross-component consistency: 10 strings shared with HomeBookingForm
//      have identical values in FR/ES (single source of truth de facto).
//
// Surface impact: BookingSidebar renders on 3 tour pages × 3 locales = 9
// frontend surfaces. Math layer (getBookingTotal, computeTotal) is NEVER
// touched — this fix is strings only.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(resolve(here, 'BookingSidebar.tsx'), 'utf-8')
const project = resolve(here, '..')

const REQUIRED_KEYS = [
  'startingFrom',
  'preferredDate',
  'guests',
  'total',
  'pickDateToContinue',
  'soldOutPickAnother',
  'confirmBookingAmount',
  'bookByEmailAmount',
  'mailtoSubject',
  'freeCancellationHours',
  'freeCancellationDefault',
  'pickupTime',
  'soldOutShort',
  'pickDateSeeAvail',
  'checking',
  'soldOutDate',
  'noAvailability',
  'availabilityError',
  'spotsShort',
  'spotsAvailable',
] as const

const HARDCODED_FORBIDDEN: ReadonlyArray<{ snippet: string; reason: string }> = [
  { snippet: "'Could not check availability'", reason: 'availabilityError → t("availabilityError")' },
  { snippet: '>Starting from<', reason: 'startingFrom → {t("startingFrom")}' },
  { snippet: '>Preferred date<', reason: 'preferredDate → {t("preferredDate")}' },
  { snippet: '>Guests<', reason: 'guests → {t("guests")}' },
  { snippet: '>Total<', reason: 'total → {t("total")}' },
  { snippet: "'Sold out — pick another date'", reason: 'soldOutPickAnother → t("soldOutPickAnother")' },
  { snippet: "'Pick a date to continue'", reason: 'pickDateToContinue → t("pickDateToContinue")' },
  { snippet: '`Confirm booking — $${total}`', reason: 'confirmBookingAmount → t("confirmBookingAmount", {amount: total})' },
  { snippet: 'Book by email — $', reason: 'bookByEmailAmount → t("bookByEmailAmount", {amount: total})' },
  { snippet: '`Free cancellation up to ${tour.bokunSnapshot.cancellationHours}h · Instant confirmation`', reason: 'freeCancellationHours → t("freeCancellationHours", {hours})' },
  { snippet: "'Free cancellation up to 24h · Instant confirmation'", reason: 'freeCancellationDefault → t("freeCancellationDefault")' },
  { snippet: 'aria-label="Pickup time"', reason: 'pickupTime aria → aria-label={t("pickupTime")}' },
  { snippet: '>\n        Pickup time\n', reason: 'pickupTime header → {t("pickupTime")}' },
  { snippet: "'Sold out'", reason: 'soldOutShort → t("soldOutShort")' },
  { snippet: '>Pick a date to see availability.<', reason: 'pickDateSeeAvail → {t("pickDateSeeAvail")}' },
  { snippet: '>Checking availability…<', reason: 'checking → {t("checking")}' },
  { snippet: '>Sold out on this date<', reason: 'soldOutDate → {t("soldOutDate")}' },
  { snippet: '>No availability on this date<', reason: 'noAvailability → {t("noAvailability")}' },
  { snippet: "? 'spot' : 'spots'", reason: 'spotsShort plural → t("spotsShort", {count})' },
  { snippet: "Booking%20request%20", reason: 'mailtoSubject → encodeURIComponent(t("mailtoSubject", {tour}))' },
]

test('BookingSidebar.tsx: zero hardcoded EN UI strings (anti-regression)', () => {
  for (const { snippet, reason } of HARDCODED_FORBIDDEN) {
    assert.equal(
      source.includes(snippet),
      false,
      `Hardcoded "${snippet}" still present — ${reason}`,
    )
  }
})

test('BookingSidebar.tsx: useTranslations imported and namespace wired', () => {
  assert.match(
    source,
    /useTranslations/,
    'useTranslations must be imported from next-intl',
  )
  assert.match(
    source,
    /useTranslations\(\s*['"]BookingSidebar['"]\s*\)/,
    'must call useTranslations("BookingSidebar") to bind the namespace',
  )
})

test('BookingSidebar.tsx: type alias T for sub-component prop passing', () => {
  // Pattern Casa Venturas (cf. PricingCategoryRow + CheckoutPanel): sub-
  // components receive `t: T` where T is derived from useTranslations.
  // This keeps the sub-component types coupled to the namespace contract.
  assert.match(
    source,
    /ReturnType<typeof useTranslations<['"]BookingSidebar['"]>>/,
    'type alias `T = ReturnType<typeof useTranslations<"BookingSidebar">>` must exist',
  )
})

test('messages/{en,es,fr}.json: BookingSidebar namespace exists with all 20 keys', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const messages = JSON.parse(
      readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf-8'),
    ) as Record<string, Record<string, string>>
    const ns = messages.BookingSidebar
    assert.ok(ns, `BookingSidebar namespace missing in messages/${locale}.json`)
    for (const key of REQUIRED_KEYS) {
      assert.ok(
        typeof ns[key] === 'string' && ns[key].length > 0,
        `messages/${locale}.json BookingSidebar.${key} must be a non-empty string`,
      )
    }
  }
})

test('messages: ICU plurals correctly formatted (spotsShort + spotsAvailable)', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const ns = JSON.parse(
      readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf-8'),
    ).BookingSidebar as Record<string, string>
    assert.match(
      ns.spotsShort,
      /\{count, plural,/,
      `messages/${locale}.json BookingSidebar.spotsShort must be ICU plural format`,
    )
    assert.match(
      ns.spotsAvailable,
      /\{count, plural,/,
      `messages/${locale}.json BookingSidebar.spotsAvailable must be ICU plural format`,
    )
  }
})

test('messages: interpolation placeholders present in templated keys', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const ns = JSON.parse(
      readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf-8'),
    ).BookingSidebar as Record<string, string>
    assert.match(ns.confirmBookingAmount, /\{amount\}/, `BookingSidebar.confirmBookingAmount must contain {amount} (${locale})`)
    assert.match(ns.bookByEmailAmount, /\{amount\}/, `BookingSidebar.bookByEmailAmount must contain {amount} (${locale})`)
    assert.match(ns.mailtoSubject, /\{tour\}/, `BookingSidebar.mailtoSubject must contain {tour} (${locale})`)
    assert.match(ns.freeCancellationHours, /\{hours\}/, `BookingSidebar.freeCancellationHours must contain {hours} (${locale})`)
  }
})

test('BookingSidebar.tsx: sentinel — real client email preserved (DO NOT CHANGE per CLAUDE.md)', () => {
  assert.match(
    source,
    /micasaventuras@gmail\.com/,
    'real client email micasaventuras@gmail.com must remain in BookingSidebar source',
  )
})

test('BookingSidebar.tsx: sentinel — tour.maxOccupancy cap wired to input max (P0-3 catamaran fix)', () => {
  // Post-refactor (anti-overbook), the static `tour.maxOccupancy ?? 13` pattern
  // was lifted into the pure helper `computeMaxGuests` (lib/bokun/slot-availability.ts)
  // which composes it with the dynamic slot.availabilityCount cap. The
  // P0-3 protection (catamaran $2000 overcharge prevention) still holds
  // because computeMaxGuests internally falls back to 13 when tourMax is
  // missing/invalid AND takes Math.min with the slot capacity.
  // This sentinel asserts the call site is present so removing the helper
  // wiring would fail loudly.
  assert.match(
    source,
    /computeMaxGuests\(tour\.maxOccupancy/,
    'P0-3 fix : computeMaxGuests(tour.maxOccupancy, …) must remain wired to the guests <input max=…> — guards both catamaran overcharge AND overbook regression',
  )
})

test('messages: FR + ES sample strings differ from EN (real translations)', () => {
  const load = (loc: string) =>
    JSON.parse(readFileSync(resolve(project, 'messages', `${loc}.json`), 'utf-8'))
      .BookingSidebar as Record<string, string>
  const en = load('en')
  const fr = load('fr')
  const es = load('es')

  const SAMPLES = ['startingFrom', 'preferredDate', 'confirmBookingAmount', 'pickupTime', 'freeCancellationDefault'] as const
  for (const key of SAMPLES) {
    assert.notEqual(fr[key], en[key], `FR BookingSidebar.${key} must differ from EN`)
    assert.notEqual(es[key], en[key], `ES BookingSidebar.${key} must differ from EN`)
  }
})

test('BookingSidebar.tsx: AvailabilityLine hides places count for private-charter tours (charter-aware)', () => {
  // The booking sidebar banner already announces "$X flat for 1 to N guests"
  // when tour.pricedPerPerson === false (catamaran charter). Rendering
  // "12 places disponibles" below the banner is sematically wrong : a
  // private charter is 1 unit (the whole boat), not N individual seats.
  //
  // Fix : AvailabilityLine receives pricedPerPerson and skips t('spotsAvailable')
  // when === false. Layout preserved via empty placeholder (min-h matches).
  //
  // Sentinel scope : extract the AvailabilityLine helper body via regex
  // so we don't false-positive on the banner's own `pricedPerPerson === false`
  // check (already present in the main render at line ~226).
  //
  // AvailabilityLine is the last function in the file; capturing to EOF
  // avoids the false-positive where `^\}` stops at the destructuring `}`
  // (column 0 in `}: {` pattern).
  const fnMatch = source.match(/function AvailabilityLine\([\s\S]+$/)
  assert.ok(fnMatch, 'AvailabilityLine helper must exist (regex match failed)')
  const body = fnMatch[0]
  assert.match(
    body,
    /pricedPerPerson/,
    'AvailabilityLine must accept pricedPerPerson prop to know when the tour is a private charter',
  )
  assert.match(
    body,
    /pricedPerPerson\s*===\s*false/,
    'AvailabilityLine must check `pricedPerPerson === false` (strict equality, not falsy) so undefined tours default to the per-person rendering',
  )
})

test('HomeBookingForm.tsx: HomeAvailabilityLine hides places count for private-charter tours (charter-aware)', () => {
  // Symmetric to BookingSidebar.AvailabilityLine. The home page booking
  // form shows the same contradiction for the catamaran option, so the
  // same conditional must exist in HomeAvailabilityLine for cross-surface
  // UX consistency.
  const homeSource = readFileSync(resolve(project, 'components', 'HomeBookingForm.tsx'), 'utf-8')
  // HomeAvailabilityLine is the last function in HomeBookingForm.tsx;
  // capture to EOF to avoid the destructuring `}` false-positive.
  const fnMatch = homeSource.match(/function HomeAvailabilityLine\([\s\S]+$/)
  assert.ok(fnMatch, 'HomeAvailabilityLine helper must exist (regex match failed)')
  const body = fnMatch[0]
  assert.match(
    body,
    /pricedPerPerson/,
    'HomeAvailabilityLine must accept pricedPerPerson prop (symmetric to BookingSidebar.AvailabilityLine)',
  )
  assert.match(
    body,
    /pricedPerPerson\s*===\s*false/,
    'HomeAvailabilityLine must check `pricedPerPerson === false` (strict equality) so undefined tours default to the per-person rendering',
  )
})

test('messages: cross-component consistency — shared strings match HomeBookingForm values in FR/ES', () => {
  // 10 strings are semantically identical to HomeBookingForm. We copy the
  // values to keep BookingSidebar self-contained (no import dependency)
  // AND consistent (visitors expect "Choisissez une date pour continuer"
  // to read the same on home and tour pages). Guard against drift.
  const SHARED: Record<string, string> = {
    pickDateToContinue: 'pickDate',
    pickDateSeeAvail: 'pickDateSeeAvail',
    checking: 'checking',
    soldOutDate: 'soldOutDate',
    noAvailability: 'noAvailability',
    availabilityError: 'availabilityError',
    pickupTime: 'pickupTime',
    soldOutShort: 'soldOutShort',
    spotsShort: 'spotsShort',
    spotsAvailable: 'spotsAvailable',
  }
  for (const locale of ['fr', 'es'] as const) {
    const messages = JSON.parse(
      readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf-8'),
    ) as Record<string, Record<string, string>>
    const bs = messages.BookingSidebar
    const hbf = messages.HomeBookingForm
    for (const [bsKey, hbfKey] of Object.entries(SHARED)) {
      assert.equal(
        bs[bsKey],
        hbf[hbfKey],
        `messages/${locale}.json BookingSidebar.${bsKey} must match HomeBookingForm.${hbfKey} (cross-component consistency)`,
      )
    }
  }
})
