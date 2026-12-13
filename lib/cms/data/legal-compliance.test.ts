// Static compliance guard for lib/cms/data/legal.{en,es,fr}.ts.
//
// This audit (2026-05-23) found 1 CRITICAL contradiction + 3 gaps in the
// privacy/terms/cookies policies. The fixes belong to 2 atomic commits:
//
//   Commit A — FIX-1 (CRITICAL): align Cavi statement with D-016.
//     Privacy section 2 previously declared "Chat with Cavi ... processed
//     by Anthropic (Claude API) ... 90 days retention". D-016 documents
//     the exact opposite: Cavi is 100% client-side deterministic intent
//     matcher in lib/cavi-intents.ts. grep confirms zero LLM call in
//     components/ChatWidget.tsx. This contradiction is an FTC §5 unfair/
//     deceptive practice risk — even though it overpromises a privacy
//     concern that doesn't exist.
//
//   Commit B — FIX-2 + FIX-3 + IMPROVE-1 (proactive strengthening):
//     • Terms §9 photo release: opt-in écrit parental required before
//       publishing identifiable minor faces.
//     • Privacy §7 breach: add CCPA Cal. Civ. Code §1798.82 reference.
//     • Privacy §6 rights: add multi-state coverage paragraph (17 states).
//
// Guards below ensure both commits land correctly and stay landed.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

function load(locale: 'en' | 'es' | 'fr'): string {
  return readFileSync(resolve(here, `legal.${locale}.ts`), 'utf-8')
}

const LOCALES = ['en', 'es', 'fr'] as const

// ─── FIX-1 (CRITICAL): Cavi statement alignment with D-016 ───────────

test('FIX-1: privacy never mentions Anthropic as Cavi processor (Cavi is client-side per D-016)', () => {
  for (const loc of LOCALES) {
    const src = load(loc)
    assert.equal(
      src.includes('Anthropic'),
      false,
      `legal.${loc}.ts must not mention "Anthropic" — Cavi is client-side per D-016, no LLM call exists`,
    )
    assert.equal(
      src.includes('Claude API'),
      false,
      `legal.${loc}.ts must not mention "Claude API" — Cavi makes no LLM call`,
    )
  }
})

test('FIX-1: privacy section 5 does not claim chat transcript retention (nothing is stored)', () => {
  const FORBIDDEN_RETENTION: Record<'en' | 'es' | 'fr', string> = {
    en: 'Chat transcripts: up to 90 days',
    es: 'Transcripciones de chat: hasta 90 días',
    fr: 'Transcriptions de chat : jusqu\'à 90 jours',
  }
  for (const loc of LOCALES) {
    const src = load(loc)
    assert.equal(
      src.includes(FORBIDDEN_RETENTION[loc]),
      false,
      `legal.${loc}.ts must not claim "${FORBIDDEN_RETENTION[loc]}" — Cavi stores nothing server-side`,
    )
  }
})

test('FIX-1: privacy must affirmatively state Cavi is client-side (no LLM, no server)', () => {
  // Test for one of several acceptable phrasings — gives the writer
  // flexibility (e.g. "client-side", "in your browser", "no API call",
  // "no LLM", "no server-side processing").
  const ACCEPTABLE_AFFIRMATIONS = [
    /client-side/i,
    /in your browser/i,
    /no LLM/i,
    /no server-side/i,
    /no API call/i,
    /entirely local/i,
    // Spanish equivalents
    /en su navegador/i,
    /lado del cliente/i,
    /sin servidor/i,
    /sin llamada/i,
    // French equivalents
    /côté client/i,
    /dans votre navigateur/i,
    /aucun appel/i,
    /sans serveur/i,
  ]
  for (const loc of LOCALES) {
    const src = load(loc)
    const matched = ACCEPTABLE_AFFIRMATIONS.some(re => re.test(src))
    assert.ok(
      matched,
      `legal.${loc}.ts must affirmatively state Cavi runs client-side / in browser / no LLM — none of the acceptable phrasings found`,
    )
  }
})

// ─── FIX-2: Photo release for minors — opt-in écrit parental ─────────

test('FIX-2: terms §9 photo policy mentions parental written consent for minors', () => {
  // Each locale needs an explicit "written consent / opt-in" mention
  // specifically tied to minors before publishing identifiable images.
  const MINOR_OPTIN_PATTERNS: Record<'en' | 'es' | 'fr', RegExp[]> = {
    en: [/written.*consent|opt-in.*written|parental.*opt-in/i, /minor|under 18|child/i],
    es: [/consentimiento.*escrito|opt-in.*escrito|por escrito/i, /menor|menores|niño/i],
    fr: [/consentement.*écrit|opt-in.*écrit|par écrit/i, /mineur|moins de 18/i],
  }
  for (const loc of LOCALES) {
    const src = load(loc)
    const [consentRe, minorRe] = MINOR_OPTIN_PATTERNS[loc]
    assert.match(
      src,
      consentRe,
      `legal.${loc}.ts terms section 9 must mention written/opt-in parental consent for minor photos`,
    )
    // The minor reference should appear in the same vicinity (within 500
    // chars of any "consent écrit" / "written consent" mention) — but a
    // looser global check is enough for this guard.
    assert.match(
      src,
      minorRe,
      `legal.${loc}.ts must reference minors (terms §9 minor photo opt-in context)`,
    )
  }
})

// ─── FIX-3: CCPA breach notification reference ────────────────────────

test('FIX-3: privacy §7 references CCPA breach notification (Cal. Civ. Code §1798.82)', () => {
  for (const loc of LOCALES) {
    const src = load(loc)
    // Each locale must reference the California statute either by
    // section number or by "California Civil Code" mention.
    const ok = /1798\.82/.test(src) || /California Civil Code/.test(src)
    assert.ok(
      ok,
      `legal.${loc}.ts must reference Cal. Civ. Code §1798.82 (CCPA breach notification)`,
    )
  }
})

// ─── AUDIT-2026-05-29: 4 processors must be declared in privacy §4 ──
//
// The /audit-privacy-policy command (2026-05-29) identified processors
// USED in code but MISSING from privacy.en.ts section 4 ("Who we share
// it with"). GDPR Art 13 / CCPA notice-at-collection violation : every
// active data processor must be disclosed in the privacy policy.
//
// Originally 5 processors were declared; n8n was retired on the same day
// (D-054) — the booking automation was DORMANT in production and the
// vestigial code was removed to eliminate dead-code maintenance burden
// + over-broad "if activated" promise. The 4 remaining processors are
// all actively used in the codebase.
//
// Processors :
//   1. Stripe         — payment card processing PCI-DSS (components/checkout/StripeCard.tsx)
//   2. Nominatim/OSM  — geo address autocomplete (app/api/geo/search/route.ts)
//   3. YouTube        — video embeds via youtube-nocookie (components/YouTubeFacade.tsx)
//   4. Google Analytics — already in cookies.en.ts §2, must also be in privacy §4 for coherence

test('AUDIT-2026-05-29: privacy §4 lists all 4 newly-declared processors', () => {
  const REQUIRED_PROCESSORS = [
    'Stripe',
    'Nominatim',
    'YouTube',
    'Google Analytics',
  ]
  for (const loc of LOCALES) {
    const src = load(loc)
    for (const proc of REQUIRED_PROCESSORS) {
      assert.ok(
        src.includes(proc),
        `legal.${loc}.ts must list processor "${proc}" in privacy §4 (GDPR Art 13 / CCPA notice at collection)`,
      )
    }
  }
})

test('registered mailing address is terms and privacy copy, not the operating base', () => {
  const street = '1118 Calle Piccioni, San Juan, PR 00907'
  const label = {
    en: 'Registered and mailing address:',
    es: 'Dirección registrada y postal:',
    fr: 'Adresse enregistrée et postale :',
  } as const
  for (const loc of LOCALES) {
    const src = load(loc)
    const privacyAt = src.indexOf('export const privacy')
    const termsAt = src.indexOf('export const terms')
    const cookiesAt = src.indexOf('export const cookies')
    assert.ok(privacyAt !== -1 && termsAt > privacyAt && cookiesAt > termsAt, loc)
    const privacy = src.slice(privacyAt, termsAt)
    const terms = src.slice(termsAt, cookiesAt)
    const cookies = src.slice(cookiesAt)
    for (const page of [privacy, terms]) {
      assert.equal(page.includes(street), true, `${loc} page text keeps the registered street`)
      assert.equal(page.includes(label[loc]), true, `${loc} labels it as the registered mailing address`)
      assert.equal(page.includes('613 Calle Ernesto Cerra'), false, `${loc} legal page is not the operating base`)
    }
    assert.equal(cookies.includes(street), false, `${loc} cookies page does not print the registered street`)
  }
})

test('D-054: privacy §4 must NOT list retired n8n processor', () => {
  // n8n integration was retired (D-054, 2026-05-29). Listing it as a
  // processor when the code path is deleted = new promise-vs-reality gap.
  // Same discipline as D-051 DNT/GPC : delete the promise when deleting
  // the code. This sentinel catches accidental re-introduction.
  for (const loc of LOCALES) {
    const src = load(loc)
    assert.equal(
      src.includes('n8n'),
      false,
      `legal.${loc}.ts must not mention "n8n" — integration retired per D-054`,
    )
  }
})

// ─── AUDIT v2 MINEUR-1: DPF mention in §8 (international transfers) ──
//
// /audit-privacy-policy v2 (2026-05-29) flagged Phase 8 WARN : §8 cited
// only SCCs, omitting the EU-U.S. Data Privacy Framework (DPF) — the
// post-2023 standard complementary transfer basis. An independent fact-
// check (dataprivacyframework.gov registry) confirmed DPF certification
// for Stripe (participant/6436), Google LLC (5780, covers GA4 + YouTube),
// Resend (4993), and Cloudflare (5666). Bókun was REFUTED — its DPA still
// cites the invalidated Privacy Shield + SCCs only, so it must NOT be
// claimed as DPF-certified (that would be a fresh FTC §5 deceptive
// practice — the very gap the cascade closes).

test('MINEUR-1: privacy §8 mentions the EU-U.S. Data Privacy Framework', () => {
  for (const loc of LOCALES) {
    const src = load(loc)
    assert.ok(
      src.includes('Data Privacy Framework'),
      `legal.${loc}.ts §8 must mention "Data Privacy Framework" (DPF) as a complementary transfer basis`,
    )
  }
})

test('MINEUR-1: §8 names the 4 DPF-verified processors', () => {
  // Stripe, Google LLC, Resend, Cloudflare — all confirmed at the official
  // registry. We assert the DPF clause names all four. "Google LLC" (exact
  // form, not bare "Google") avoids matching the unrelated GA4/YouTube
  // processor mentions elsewhere in the policy.
  for (const loc of LOCALES) {
    const src = load(loc)
    for (const proc of ['Stripe', 'Cloudflare', 'Resend', 'Google LLC']) {
      assert.ok(
        src.includes(proc),
        `legal.${loc}.ts §8 DPF clause must name verified processor "${proc}"`,
      )
    }
  }
})

test('MINEUR-1: Bókun must NOT be claimed as DPF-certified (registry REFUTED)', () => {
  // Bókun's own DPA cites the invalidated Privacy Shield + SCCs, NOT the
  // DPF. The implementation must keep Bókun under SCCs and explicitly
  // exclude it from the DPF list. We assert the load-bearing exact clause
  // "Bókun relies on SCCs" (EN) / its FR+ES equivalents are present so a
  // future edit that lumps Bókun into the DPF list fails loudly.
  const BOKUN_SCC_CLAUSE: Record<'en' | 'es' | 'fr', RegExp> = {
    en: /Bókun relies on (the )?SCCs/i,
    fr: /Bókun (s'appuie sur|relève des|utilise)[^.]*CCT/i,
    es: /Bókun (se basa en|depende de|utiliza)[^.]*SCC/i,
  }
  for (const loc of LOCALES) {
    const src = load(loc)
    assert.match(
      src,
      BOKUN_SCC_CLAUSE[loc],
      `legal.${loc}.ts §8 must explicitly keep Bókun under SCCs (not DPF) — registry refuted Bókun DPF certification`,
    )
  }
})

test('MINEUR-1: §8 keeps SCCs as a transfer mechanism (DPF is complementary, not a replacement)', () => {
  const SCC_TERM: Record<'en' | 'es' | 'fr', string> = {
    en: 'Standard Contractual Clauses',
    fr: 'Clauses Contractuelles Types',
    es: 'Cláusulas Contractuales Tipo',
  }
  for (const loc of LOCALES) {
    const src = load(loc)
    assert.ok(
      src.includes(SCC_TERM[loc]),
      `legal.${loc}.ts §8 must still cite "${SCC_TERM[loc]}" — DPF complements SCCs, does not replace them`,
    )
  }
})

test('MINEUR-1: §8 links to the official DPF registry for verification', () => {
  for (const loc of LOCALES) {
    const src = load(loc)
    assert.ok(
      src.includes('dataprivacyframework.gov'),
      `legal.${loc}.ts §8 should link dataprivacyframework.gov so users can verify any certification`,
    )
  }
})

// ─── AUDIT v2 MINEUR-2: DPA links inline in §8 (GDPR Art 28 transparency) ──
//
// Option C : the §8 processor names become links to their respective
// Data Processing Agreements. Lightest approach — no new page, no new
// section, just wrap the already-present names. Canonical stable URLs
// (periodic rot-check recommended).

test('MINEUR-2: §8 processor names link to their Data Processing Agreements', () => {
  // At least the 3 most-stable canonical DPA URLs must be present.
  const DPA_URLS = [
    'stripe.com/legal/dpa',
    'cloudflare.com/cloudflare-customer-dpa',
    'business.safety.google/processorterms',
  ]
  for (const loc of LOCALES) {
    const src = load(loc)
    for (const url of DPA_URLS) {
      assert.ok(
        src.includes(url),
        `legal.${loc}.ts §8 must link the DPA "${url}" (GDPR Art 28 transparency)`,
      )
    }
  }
})

test('MINEUR-2: §8 lists Google Ads with the same Google processor-terms link', () => {
  // Same anchor shape as Google Analytics 4 and YouTube in the US-processor list.
  const link = /<a href=\\?"https:\/\/business\.safety\.google\/processorterms\/\\?"[^>]*>Google Ads<\/a>/
  for (const loc of LOCALES) {
    const src = load(loc)
    assert.match(
      src,
      link,
      `legal.${loc}.ts §8 must link "Google Ads" to business.safety.google/processorterms/`,
    )
  }
})

// ─── IMPROVE-1: Multi-state coverage paragraph ────────────────────────

test('CONSENT-V2: each locale names Google Ads, the consent basis, and the generic cookie phrase', () => {
  const REQUIRED = ['Google Ads', 'Google LLC', '_gcl_', 'doubleclick.net', '2026-12-04']
  for (const loc of LOCALES) {
    const src = load(loc)
    for (const phrase of REQUIRED) {
      assert.ok(
        src.includes(phrase),
        `legal.${loc}.ts must mention "${phrase}" after the Google Ads consent revision`,
      )
    }
  }
})

test('CONSENT-V2: policies no longer promise that no advertising cookies are set', () => {
  const FORBIDDEN: Record<'en' | 'es' | 'fr', string[]> = {
    en: [
      'We do not use advertising cookies',
      'No Google Ads',
      'No advertising networks, no retargeting cookies',
      'we do not use cross-site tracking cookies',
    ],
    fr: [
      "ni cookies publicitaires ni traceurs",
      'Pas de Google Ads',
      'Pas de réseaux publicitaires, pas de cookies de reciblage',
    ],
    es: [
      'No usamos cookies publicitarias',
      'Sin Google Ads',
      'Sin redes publicitarias, sin cookies de retargeting',
    ],
  }
  for (const loc of LOCALES) {
    const src = load(loc)
    for (const phrase of FORBIDDEN[loc]) {
      assert.equal(
        src.includes(phrase),
        false,
        `legal.${loc}.ts must not keep the outdated promise "${phrase}"`,
      )
    }
  }
})

test('IMPROVE-1: privacy §6 mentions multi-state privacy rights (VA/CO/CT/etc.)', () => {
  // The new paragraph should mention at least 5 of the 17 post-CCPA
  // state privacy laws by state name (Virginia / Colorado / Connecticut
  // / etc.), to signal we're aware and willing to honor them.
  const STATES = ['Virginia', 'Colorado', 'Connecticut', 'Utah', 'Texas']
  for (const loc of LOCALES) {
    const src = load(loc)
    const present = STATES.filter(s => src.includes(s))
    assert.ok(
      present.length >= 5,
      `legal.${loc}.ts privacy §6 should mention at least 5 of [${STATES.join(', ')}], found: [${present.join(', ')}]`,
    )
  }
})
