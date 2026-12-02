// Static i18n guard for components/ChatWidget.tsx.
//
// Before P2-7e, ChatWidget held two inline Record<Locale, ...> dicts
// (INITIAL_BY_LOCALE + HEADER_BY_LOCALE — 6 strings × 3 locales) that
// bypassed next-intl entirely. Every other shipped component routes
// through useTranslations('Namespace') (ContactForm, CheckoutPanel,
// Footer, Nav, HomeBookingForm, ...). The fix migrates ChatWidget to
// the same pattern under a new namespace "ChatWidget".
//
// Guards below ensure:
//   1. No regression — the two inline dicts must be gone.
//   2. useTranslations('ChatWidget') is wired.
//   3. The "ChatWidget" namespace exists in all 3 locales with all 6
//      keys non-empty.
//   4. Greeting "Hola!" is preserved in EN/ES/FR (brand signature D-016).
//   5. FR + ES are real translations of badge/typing (differ from EN).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const widgetSource = readFileSync(resolve(here, 'ChatWidget.tsx'), 'utf-8')
const project = resolve(here, '..')

const REQUIRED_KEYS = ['initial', 'badge', 'instant', 'pickTopic', 'backToMenu', 'typing'] as const

test('ChatWidget.tsx: inline INITIAL_BY_LOCALE dict removed', () => {
  assert.equal(
    widgetSource.includes('INITIAL_BY_LOCALE'),
    false,
    'INITIAL_BY_LOCALE inline dict must be removed — use useTranslations("ChatWidget") instead',
  )
})

test('ChatWidget.tsx: inline HEADER_BY_LOCALE dict removed', () => {
  assert.equal(
    widgetSource.includes('HEADER_BY_LOCALE'),
    false,
    'HEADER_BY_LOCALE inline dict must be removed — use useTranslations("ChatWidget") instead',
  )
})

test('ChatWidget.tsx: useTranslations imported and namespace wired', () => {
  assert.match(
    widgetSource,
    /useTranslations/,
    'useTranslations must be imported from next-intl',
  )
  assert.match(
    widgetSource,
    /useTranslations\(\s*['"]ChatWidget['"]\s*\)/,
    'must call useTranslations("ChatWidget") to bind the namespace',
  )
})

test('messages/{en,es,fr}.json: ChatWidget namespace exists with all required keys', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const messages = JSON.parse(
      readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf-8'),
    ) as Record<string, Record<string, string>>
    const ns = messages.ChatWidget
    assert.ok(ns, `ChatWidget namespace missing in messages/${locale}.json`)
    for (const key of REQUIRED_KEYS) {
      assert.ok(
        typeof ns[key] === 'string' && ns[key].length > 0,
        `messages/${locale}.json ChatWidget.${key} must be a non-empty string`,
      )
    }
  }
})

test('messages: "Hola!" greeting preserved in all 3 locales (brand signature D-016)', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const messages = JSON.parse(
      readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf-8'),
    ) as Record<string, Record<string, string>>
    const initial = messages.ChatWidget?.initial ?? ''
    assert.match(
      initial,
      /Hola/i,
      `messages/${locale}.json ChatWidget.initial must contain "Hola" (D-016 brand voice)`,
    )
  }
})

test('messages: FR + ES badge/typing differ from EN (real translations)', () => {
  const load = (loc: string) =>
    JSON.parse(readFileSync(resolve(project, 'messages', `${loc}.json`), 'utf-8'))
      .ChatWidget as Record<string, string>
  const en = load('en')
  const fr = load('fr')
  const es = load('es')

  assert.notEqual(fr.badge, en.badge, 'FR badge must differ from EN (real translation)')
  assert.notEqual(es.badge, en.badge, 'ES badge must differ from EN (real translation)')
  assert.notEqual(fr.typing, en.typing, 'FR typing must differ from EN')
  assert.notEqual(es.typing, en.typing, 'ES typing must differ from EN')
})
