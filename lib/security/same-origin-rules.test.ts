/**
 * Tests for isOriginAllowed (D-037 — pure rules for CSRF allowlist).
 *
 * Threat model: public no-auth site, browser-borne cross-origin POST.
 * Browsers always send `Origin` on cross-origin POST since 2019, so
 * `null` (header absent) implies non-browser caller — outside the model.
 *
 * Pattern aligned with D-035 (classifyCheckoutContextError) — pure
 * runtime-testable helper, no Next.js dependency.
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isOriginAllowed, defaultAllowlist } from './same-origin-rules.ts'

describe('isOriginAllowed — CSRF allowlist rules (D-037)', () => {
  it('allows the canonical production origin', () => {
    assert.equal(isOriginAllowed('https://casaventuras.com'), true)
  })

  it('allows the www variant', () => {
    assert.equal(isOriginAllowed('https://www.casaventuras.com'), true)
  })

  it('rejects an evil domain', () => {
    assert.equal(isOriginAllowed('https://evil.com'), false)
  })

  it('rejects look-alike suffix (casaventuras.com.evil.com)', () => {
    // The exact-string match on URL.origin defeats naive suffix attacks
    // like "https://casaventuras.com.evil.com" which would have matched
    // a naïve `origin.endsWith('casaventuras.com')` check.
    assert.equal(isOriginAllowed('https://casaventuras.com.evil.com'), false)
  })

  it('rejects look-alike prefix (fake-casaventuras.com)', () => {
    assert.equal(isOriginAllowed('https://fake-casaventuras.com'), false)
  })

  it('rejects malformed origin (not a URL)', () => {
    assert.equal(isOriginAllowed('not a valid url'), false)
    assert.equal(isOriginAllowed(''), false)
  })

  it('allows null origin (safe fallback — threat model is browser-borne)', () => {
    // Origin absent = non-browser caller (curl, monitoring, server-to-server).
    // Outside the CSRF threat model. Failing closed breaks internal tools
    // for zero security gain. See module-level comment for rationale.
    assert.equal(isOriginAllowed(null), true)
  })

  it('honours a custom allowlist passed as 2nd argument', () => {
    assert.equal(
      isOriginAllowed('https://staging.example.com', [
        'https://staging.example.com',
      ]),
      true,
    )
  })

  it('rejects when origin not in custom allowlist (override is exclusive)', () => {
    // Even the canonical production domain is rejected if the caller's
    // custom allowlist doesn't include it.
    assert.equal(
      isOriginAllowed('https://casaventuras.com', ['https://other.com']),
      false,
    )
  })

  it('rejects ANY .pages.dev subdomain (security review 2026-05-27)', () => {
    // Cloudflare Pages is a public service — anyone can register
    // `evil-csrf.pages.dev` and would bypass a `*.pages.dev` wildcard.
    // This project deploys on Workers (cf wrangler.jsonc), so no
    // legitimate preview origin lives on pages.dev. ALL pages.dev origins
    // must reject. If a preview origin becomes necessary later (e.g.
    // `preview.casaventuras.com`), add it explicitly — never shared-TLD wildcard.
    assert.equal(isOriginAllowed('https://feature.casaventuras.pages.dev'), false)
    assert.equal(isOriginAllowed('https://abc-def-123.pages.dev'), false)
    assert.equal(isOriginAllowed('https://evil-csrf.pages.dev'), false)
    assert.equal(isOriginAllowed('https://pages.dev'), false)
  })

  it('rejects ANY .workers.dev subdomain (same rationale as pages.dev)', () => {
    // Cloudflare Workers is also public — same attack vector via workers.dev.
    // Preview deploys (if any) come via casaventuras.com subdomain, not
    // the public Cloudflare TLD.
    assert.equal(isOriginAllowed('https://evil.workers.dev'), false)
    assert.equal(isOriginAllowed('https://casaventuras.workers.dev'), false)
  })
})

describe('defaultAllowlist — environment-aware', () => {
  // NODE_ENV is typed `readonly` by Next.js. Cast to a mutable record for
  // these scoped overrides; restored in `finally` to leave the global state
  // untouched between tests.
  const env = process.env as Record<string, string | undefined>

  it('returns production-only allowlist in production', () => {
    const original = env.NODE_ENV
    env.NODE_ENV = 'production'
    try {
      const list = defaultAllowlist()
      assert.equal(list.includes('https://casaventuras.com'), true)
      assert.equal(list.includes('https://www.casaventuras.com'), true)
      assert.equal(list.includes('http://localhost:3737'), false)
      assert.equal(list.includes('http://localhost:3000'), false)
    } finally {
      env.NODE_ENV = original
    }
  })

  it('includes localhost in development', () => {
    const original = env.NODE_ENV
    env.NODE_ENV = 'development'
    try {
      const list = defaultAllowlist()
      assert.equal(list.includes('http://localhost:3737'), true)
      assert.equal(list.includes('http://localhost:3000'), true)
    } finally {
      env.NODE_ENV = original
    }
  })
})
