// Static guard for components/Hero.tsx — i18n compliance.
//
// Hero.tsx renders the home page H1 + sub-titles + CTA. Before this
// guard, those strings were hardcoded EN, which Google can treat as
// thin-content cross-locale (same H1 on /es and /fr as /). The fix
// routes every visible string through next-intl's `useTranslations`
// hook against a "Hero" namespace, mirroring the pattern already used
// by Nav.tsx, HomeBookingForm.tsx, and ChatWidget.tsx.
//
// This file uses the same static-guard pattern as Nav.test.ts and
// SchemaOrg.test.ts: read the source as text and regex-assert structural
// properties — fast, no JSX runtime needed, and the failure messages
// point at the exact regex that broke so the diff is obvious.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(resolve(here, 'Hero.tsx'), 'utf-8')
const messagesDir = resolve(here, '..', 'messages')
const messages = {
  en: JSON.parse(readFileSync(resolve(messagesDir, 'en.json'), 'utf-8')),
  es: JSON.parse(readFileSync(resolve(messagesDir, 'es.json'), 'utf-8')),
  fr: JSON.parse(readFileSync(resolve(messagesDir, 'fr.json'), 'utf-8')),
} as const

// ─── source-level guards ─────────────────────────────────────────────

test('Hero.tsx imports useTranslations from next-intl', () => {
  assert.match(
    source,
    /import\s+\{[^}]*useTranslations[^}]*\}\s+from\s+['"]next-intl['"]/,
    'Hero.tsx must import useTranslations from next-intl',
  )
})

test('Hero.tsx binds t = useTranslations("Hero")', () => {
  assert.match(
    source,
    /useTranslations\(\s*['"]Hero['"]\s*\)/,
    "Hero.tsx must bind useTranslations('Hero')",
  )
})

test('Hero.tsx contains no hardcoded "Puerto Rico Experiences" literal', () => {
  // The brand suffix used to live as a hardcoded EN literal next to the
  // siteConfig.name. Now it must come from messages.Hero.h1Suffix.
  assert.doesNotMatch(
    source,
    /Puerto Rico Experiences/,
    'literal "Puerto Rico Experiences" must move to messages.Hero.h1Suffix',
  )
})

test('Hero.tsx contains no hardcoded "Small-group Puerto Rico" subtitle', () => {
  assert.doesNotMatch(
    source,
    /Small-group Puerto Rico/,
    'subtitle must move to messages.Hero.subtitle',
  )
})

test('Hero.tsx contains no hardcoded "Find your experience" CTA', () => {
  assert.doesNotMatch(
    source,
    /Find your experience/,
    'CTA must move to messages.Hero.cta',
  )
})

test('Hero.tsx contains no hardcoded " reviews · " literal between count and rating', () => {
  // The literal " reviews · " was the EN-only join between the count and
  // the star rating. Translations: "reseñas" (ES), "avis" (FR).
  assert.doesNotMatch(
    source,
    /\s+reviews\s+·\s+/,
    'reviews label must move to messages.Hero.reviewsLabel',
  )
})

// ─── messages parity & content ───────────────────────────────────────

const HERO_KEYS = ['estLabel', 'h1Suffix', 'subtitle', 'tagline', 'cta', 'reviewsLabel'] as const

test('messages/{en,es,fr}.json all have a Hero namespace', () => {
  for (const loc of ['en', 'es', 'fr'] as const) {
    assert.ok(
      messages[loc].Hero && typeof messages[loc].Hero === 'object',
      `messages/${loc}.json must define a "Hero" namespace`,
    )
  }
})

test('Hero namespace has identical key set across en/es/fr', () => {
  for (const loc of ['en', 'es', 'fr'] as const) {
    for (const k of HERO_KEYS) {
      assert.ok(
        typeof messages[loc].Hero[k] === 'string' && messages[loc].Hero[k].length > 0,
        `messages/${loc}.json Hero.${k} must be a non-empty string`,
      )
    }
  }
})

test('Hero ES + FR values differ from EN (catches forgotten translations)', () => {
  // h1Suffix, subtitle, tagline, cta, reviewsLabel must be translated.
  // estLabel ("Est. 2021") is a brand convention — universally readable
  // across locales — so we skip the differ check on it.
  const TRANSLATE = ['h1Suffix', 'subtitle', 'tagline', 'cta', 'reviewsLabel'] as const
  for (const loc of ['es', 'fr'] as const) {
    for (const k of TRANSLATE) {
      assert.notEqual(
        messages[loc].Hero[k],
        messages.en.Hero[k],
        `messages/${loc}.json Hero.${k} is still EN`,
      )
    }
  }
})

test('Hero estLabel is Est. 2021 in en, es, and fr', () => {
  for (const loc of ['en', 'es', 'fr'] as const) {
    assert.equal(
      messages[loc].Hero.estLabel,
      'Est. 2021',
      `messages/${loc}.json Hero.estLabel must be the founding year`,
    )
  }
})

test('home intro eyebrow uses 2021 in en, es, and fr', () => {
  const page = readFileSync(resolve(here, '..', 'app', '[locale]', 'page.tsx'), 'utf-8')
  assert.match(page, /eyebrow:\s*'Puerto Rico, since 2021'/)
  assert.match(page, /eyebrow:\s*'Puerto Rico, desde 2021'/)
  assert.match(page, /eyebrow:\s*'Porto Rico, depuis 2021'/)
  assert.doesNotMatch(page, /2018/, 'home copy must not keep the old founding year')
})

test('Hero FR values contain no em-dashes (contract §2.1)', () => {
  for (const k of HERO_KEYS) {
    const v = messages.fr.Hero[k]
    assert.ok(
      !v.includes('—'),
      `em-dash found in messages/fr.json Hero.${k}: "${v}"`,
    )
  }
})
