// Static a11y + i18n guard for components/checkout/QtyStepper.tsx.
//
// QtyStepper renders bare − / + glyphs with NO visible text, so the
// aria-label is the ONLY semantic info reaching screen readers. Prior
// to P2-7d this label was hardcoded to "Decrease"/"Increase" (EN) on a
// trilingual site (FR/ES/EN). The fix: caller-supplied props with
// English defaults for back-compat. Tests below guard against:
//   1. Regression: no hardcoded literal aria-label strings in the
//      component itself (caller must pass them via props).
//   2. Tri-locale messages have qtyDecrease + qtyIncrease keys.
//   3. FR + ES translations differ from EN (real translations, not
//      copy-paste).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const qtyStepperSource = readFileSync(resolve(here, 'QtyStepper.tsx'), 'utf-8')
const project = resolve(here, '..', '..')

test('QtyStepper.tsx: zero hardcoded aria-label="Decrease|Increase" literal', () => {
  // Anti-regression: caller must supply via props. The defaults stay
  // inside the function signature (parameter defaults), not in JSX literals.
  const literals = qtyStepperSource.match(/aria-label=["'](Decrease|Increase)["']/g)
  assert.equal(
    literals,
    null,
    'aria-label must come from a prop (decreaseLabel/increaseLabel), ' +
      'not a hardcoded string literal in JSX.',
  )
})

test('QtyStepper.tsx: accepts decreaseLabel + increaseLabel props', () => {
  // The two new props must be declared in the component signature so
  // TypeScript surfaces "did you forget to pass aria-labels?" errors
  // at the call site if a future caller omits them.
  assert.match(
    qtyStepperSource,
    /decreaseLabel/,
    'decreaseLabel prop must exist in QtyStepper signature',
  )
  assert.match(
    qtyStepperSource,
    /increaseLabel/,
    'increaseLabel prop must exist in QtyStepper signature',
  )
})

// ─── D-034 — upper-bound guard via `max` prop ────────────────────────────

test('QtyStepper.tsx: accepts optional `max` prop (D-034 upper bound)', () => {
  // The fix for B2 (audit 2026-05-27) requires QtyStepper to disable the
  // `+` button when value reaches a per-stepper cap. The `max` prop is
  // optional (back-compat) but must exist in the signature.
  assert.match(
    qtyStepperSource,
    /max\?:\s*number/,
    '`max?: number` must exist in QtyStepper signature',
  )
})

test('QtyStepper.tsx: + button is disabled when value >= max', () => {
  // Anti-regression: the disable condition must compare value against
  // max with `>=` (not `>`), otherwise value=max stays clickable.
  // Match either explicit `value >= max` or a derived boolean.
  const hasIncrementGuard =
    /disabled=\{[^}]*value\s*>=\s*max[^}]*\}/.test(qtyStepperSource) ||
    /value\s*>=\s*max/.test(qtyStepperSource)
  assert.ok(
    hasIncrementGuard,
    'The + button must check `value >= max` to disable when cap reached.',
  )
})

test('QtyStepper.tsx: max=undefined leaves + always enabled (back-compat)', () => {
  // Existing callers that omit max must keep working. The condition must
  // guard against undefined explicitly so `value >= undefined` (which is
  // always false in JS but reads as ambiguous) doesn't surprise.
  assert.match(
    qtyStepperSource,
    /max\s*!==\s*undefined/,
    'Must explicitly guard `max !== undefined` for back-compat with callers not passing max.',
  )
})

test('messages/{en,es,fr}.json: each has qtyDecrease + qtyIncrease in CheckoutPanel', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const messages = JSON.parse(
      readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf-8'),
    ) as Record<string, Record<string, string>>
    const panel = messages.CheckoutPanel
    assert.ok(panel, `CheckoutPanel namespace missing in messages/${locale}.json`)
    assert.ok(
      typeof panel.qtyDecrease === 'string' && panel.qtyDecrease.length > 0,
      `qtyDecrease missing in messages/${locale}.json CheckoutPanel namespace`,
    )
    assert.ok(
      typeof panel.qtyIncrease === 'string' && panel.qtyIncrease.length > 0,
      `qtyIncrease missing in messages/${locale}.json CheckoutPanel namespace`,
    )
  }
})

test('messages: FR + ES qty labels are translated (differ from EN)', () => {
  const load = (loc: string) =>
    JSON.parse(readFileSync(resolve(project, 'messages', `${loc}.json`), 'utf-8'))
      .CheckoutPanel as Record<string, string>
  const en = load('en')
  const fr = load('fr')
  const es = load('es')

  assert.notEqual(
    fr.qtyDecrease,
    en.qtyDecrease,
    'FR qtyDecrease must differ from EN (real translation)',
  )
  assert.notEqual(
    fr.qtyIncrease,
    en.qtyIncrease,
    'FR qtyIncrease must differ from EN',
  )
  assert.notEqual(
    es.qtyDecrease,
    en.qtyDecrease,
    'ES qtyDecrease must differ from EN',
  )
  assert.notEqual(
    es.qtyIncrease,
    en.qtyIncrease,
    'ES qtyIncrease must differ from EN',
  )
})
