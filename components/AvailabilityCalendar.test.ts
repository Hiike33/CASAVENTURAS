// Static i18n guard for components/AvailabilityCalendar.tsx.
//
// Before P2-7b, AvailabilityCalendar held 8 hardcoded English strings
// (button placeholder, dialog aria-label, 2 month-nav aria-labels, 2
// composed cell-state suffixes, loading + error messages) even though
// the component already received `locale` via useLocale() for Intl
// date formatting. The fix wires useTranslations('AvailabilityCalendar')
// against a new namespace with the same 8 keys in EN/ES/FR.
//
// Guards below ensure:
//   1. No regression — the 8 hardcoded EN strings must be gone.
//   2. useTranslations('AvailabilityCalendar') is wired.
//   3. The namespace exists in all 3 locales with all 8 keys non-empty.
//   4. FR + ES are real translations of triggerPlaceholder + loadingAvailability
//      (differ from EN, not copy-paste).
//
// Surface impact: rendered on 4 surfaces × 3 locales = 12 frontend
// surfaces (BookingSidebar on 3 tour pages + HomeBookingForm on home).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(resolve(here, 'AvailabilityCalendar.tsx'), 'utf-8')
const project = resolve(here, '..')

const REQUIRED_KEYS = [
  'errorLoadFailed',
  'triggerPlaceholder',
  'dialogLabel',
  'prevMonth',
  'nextMonth',
  'cellAvailable',
  'cellSelected',
  'loadingAvailability',
] as const

const HARDCODED_FORBIDDEN: ReadonlyArray<{ snippet: string; reason: string }> = [
  { snippet: "'Pick a date'", reason: 'triggerPlaceholder must come from t("triggerPlaceholder")' },
  { snippet: '"Pick a date"', reason: 'triggerPlaceholder must come from t("triggerPlaceholder")' },
  { snippet: '"Availability calendar"', reason: 'dialogLabel must come from t("dialogLabel")' },
  { snippet: '"Previous month"', reason: 'prevMonth aria-label must come from t("prevMonth")' },
  { snippet: '"Next month"', reason: 'nextMonth aria-label must come from t("nextMonth")' },
  { snippet: "'Could not load availability'", reason: 'errorLoadFailed must come from t("errorLoadFailed")' },
  { snippet: 'Loading availability', reason: 'loadingAvailability must come from t("loadingAvailability")' },
  { snippet: ", 'available'", reason: 'cellAvailable suffix must come from t("cellAvailable")' },
  { snippet: ", 'selected'", reason: 'cellSelected suffix must come from t("cellSelected")' },
  { snippet: ', available', reason: 'cellAvailable suffix must come from t("cellAvailable")' },
  { snippet: ', selected', reason: 'cellSelected suffix must come from t("cellSelected")' },
]

test('AvailabilityCalendar.tsx: zero hardcoded EN UI strings', () => {
  for (const { snippet, reason } of HARDCODED_FORBIDDEN) {
    assert.equal(
      source.includes(snippet),
      false,
      `Hardcoded "${snippet}" still present — ${reason}`,
    )
  }
})

test('AvailabilityCalendar.tsx: useTranslations imported and namespace wired', () => {
  assert.match(
    source,
    /useTranslations/,
    'useTranslations must be imported from next-intl',
  )
  assert.match(
    source,
    /useTranslations\(\s*['"]AvailabilityCalendar['"]\s*\)/,
    'must call useTranslations("AvailabilityCalendar") to bind the namespace',
  )
})

test('messages/{en,es,fr}.json: AvailabilityCalendar namespace exists with all required keys', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const messages = JSON.parse(
      readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf-8'),
    ) as Record<string, Record<string, string>>
    const ns = messages.AvailabilityCalendar
    assert.ok(ns, `AvailabilityCalendar namespace missing in messages/${locale}.json`)
    for (const key of REQUIRED_KEYS) {
      assert.ok(
        typeof ns[key] === 'string' && ns[key].length > 0,
        `messages/${locale}.json AvailabilityCalendar.${key} must be a non-empty string`,
      )
    }
  }
})

test('messages: FR + ES triggerPlaceholder + loadingAvailability are real translations', () => {
  const load = (loc: string) =>
    JSON.parse(readFileSync(resolve(project, 'messages', `${loc}.json`), 'utf-8'))
      .AvailabilityCalendar as Record<string, string>
  const en = load('en')
  const fr = load('fr')
  const es = load('es')

  assert.notEqual(fr.triggerPlaceholder, en.triggerPlaceholder, 'FR triggerPlaceholder must differ from EN')
  assert.notEqual(es.triggerPlaceholder, en.triggerPlaceholder, 'ES triggerPlaceholder must differ from EN')
  assert.notEqual(fr.loadingAvailability, en.loadingAvailability, 'FR loadingAvailability must differ from EN')
  assert.notEqual(es.loadingAvailability, en.loadingAvailability, 'ES loadingAvailability must differ from EN')
})
