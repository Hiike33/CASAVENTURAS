// Sentinels for the Salsa 18+ age gate (Puerto Rico Alcohol Beverages Act
// + dram-shop liability). The Terms §6 (lib/cms/data/legal.en.ts:202)
// declares "Salsa Rooftop is 18+ (alcohol is served)" — these tests guard
// the UI enforcement of that promise across the 3 forms that can initiate
// a Salsa booking.
//
// Why 3 forms : HomeBookingForm (home page selector → CheckoutPanel or
// Bokun widget), BookingSidebar (tour page sidebar → CheckoutPanel or
// Bokun widget), CheckoutPanel (the custom Stripe checkout flow). The
// checkbox in BookingSidebar/HomeBookingForm gates BEFORE the click that
// opens Bokun's native widget (CLIENT_CHECKOUT_MODE='disabled' default,
// out of our control once opened).
//
// Pattern : conditional `tour.slug === 'salsa'` (Option A from audit) —
// keeps the fix scope minimal vs Option B (refactor CMS `tour.minAge`).
// data-test="age-gate-18plus" is the load-bearing locator the sentinels
// regex against — removing it would silently strip the legal guard.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const project = resolve(here, '..')

function loadSource(rel: string): string {
  return readFileSync(resolve(project, rel), 'utf-8')
}

const FORMS = [
  { file: 'components/CheckoutPanel.tsx', label: 'CheckoutPanel (custom Stripe checkout)' },
  { file: 'components/BookingSidebar.tsx', label: 'BookingSidebar (tour page sidebar)' },
  { file: 'components/HomeBookingForm.tsx', label: 'HomeBookingForm (home page selector)' },
] as const

for (const form of FORMS) {
  test(`${form.label}: contains age-gate-18plus data-test marker`, () => {
    const src = loadSource(form.file)
    assert.match(
      src,
      /data-test=["']age-gate-18plus["']/,
      `${form.file} must render checkbox with data-test="age-gate-18plus" — Salsa 18+ enforcement`,
    )
  })

  test(`${form.label}: gates conditional on tour.slug === 'salsa'`, () => {
    const src = loadSource(form.file)
    // Either direct slug check OR derived flag like requiresAgeGate is acceptable,
    // but the literal 'salsa' string must appear in the source tied to the gate.
    assert.match(
      src,
      /slug\s*===\s*['"]salsa['"]/,
      `${form.file} must check tour.slug === 'salsa' for conditional rendering`,
    )
  })

  test(`${form.label}: uses alcoholAgeGate18Plus i18n key`, () => {
    const src = loadSource(form.file)
    assert.match(
      src,
      /alcoholAgeGate18Plus/,
      `${form.file} must reference Common.alcoholAgeGate18Plus i18n key for the checkbox label`,
    )
  })
}

test('messages/{en,fr,es}.json: alcoholAgeGate18Plus exists and is non-empty in all locales', () => {
  for (const loc of ['en', 'fr', 'es'] as const) {
    const messages = JSON.parse(
      readFileSync(resolve(project, 'messages', `${loc}.json`), 'utf-8'),
    ) as Record<string, Record<string, string>>
    const val = messages.Common?.alcoholAgeGate18Plus
    assert.ok(
      typeof val === 'string' && val.trim().length > 0,
      `messages/${loc}.json must have Common.alcoholAgeGate18Plus non-empty`,
    )
    assert.match(
      val ?? '',
      /18/,
      `messages/${loc}.json Common.alcoholAgeGate18Plus must mention "18" (the legal threshold)`,
    )
  }
})

test('messages: alcoholAgeGate18Plus is translated (FR + ES differ from EN)', () => {
  const load = (loc: string) =>
    (JSON.parse(readFileSync(resolve(project, 'messages', `${loc}.json`), 'utf-8'))
      .Common.alcoholAgeGate18Plus as string)
  assert.notEqual(load('fr'), load('en'), 'FR age gate must differ from EN (real translation)')
  assert.notEqual(load('es'), load('en'), 'ES age gate must differ from EN (real translation)')
  assert.notEqual(load('fr'), load('es'), 'FR and ES age gate must differ from each other')
})
