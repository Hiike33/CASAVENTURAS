/**
 * Tests for clientIp() priority resolution.
 *
 * Behind Cloudflare (the production deployment target), the trustworthy
 * IP signal is `cf-connecting-ip` — Cloudflare sets it from the actual
 * TCP peer. `x-forwarded-for` is appended to by Cloudflare (not replaced),
 * so its *leftmost* value is whatever the client put there — attacker-
 * controlled. The *last* token is the closest hop to the edge, which is
 * the only XFF value that can be trusted in absence of stronger headers.
 *
 * D-033 (2026-05-27) — switched clientIp from XFF-leftmost to a priority
 * ladder: cf-connecting-ip > x-real-ip > x-forwarded-for[last]. See
 * audit report 2026-05-27 finding Sec2.
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { NextRequest } from 'next/server'
import {
  clientIp,
  rateLimitHit,
  clearRateLimiter,
  RATE_LIMIT_MAX,
  PROMO_RATE_LIMIT_MAX,
} from './rate-limit.ts'

// Minimal NextRequest mock: clientIp only touches req.headers.get.
function mockReq(headers: Record<string, string>): NextRequest {
  return {
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null,
    },
  } as unknown as NextRequest
}

describe('clientIp — Cloudflare-aware priority resolution (D-033)', () => {
  it('prefers cf-connecting-ip when present (Cloudflare trustworthy header)', () => {
    const req = mockReq({
      'cf-connecting-ip': '203.0.113.1',
      'x-real-ip': '198.51.100.2',
      'x-forwarded-for': '1.2.3.4, 5.6.7.8',
    })
    assert.equal(clientIp(req), '203.0.113.1')
  })

  it('falls back to x-real-ip when cf-connecting-ip is absent', () => {
    const req = mockReq({
      'x-real-ip': '198.51.100.2',
      'x-forwarded-for': '1.2.3.4, 5.6.7.8',
    })
    assert.equal(clientIp(req), '198.51.100.2')
  })

  it('falls back to x-forwarded-for LAST token (closest to edge) when other headers absent', () => {
    // XFF is appended by Cloudflare; the leftmost is attacker-controlled
    // (the client can put whatever), the last is the trusted edge hop.
    const req = mockReq({
      'x-forwarded-for': '1.2.3.4, 5.6.7.8, 9.10.11.12',
    })
    assert.equal(clientIp(req), '9.10.11.12')
  })

  it('handles single-value x-forwarded-for correctly', () => {
    const req = mockReq({ 'x-forwarded-for': '203.0.113.50' })
    assert.equal(clientIp(req), '203.0.113.50')
  })

  it('trims whitespace around x-forwarded-for tokens', () => {
    const req = mockReq({ 'x-forwarded-for': '1.2.3.4 ,  5.6.7.8  ' })
    assert.equal(clientIp(req), '5.6.7.8')
  })

  it("returns 'unknown' when no ip headers are present", () => {
    const req = mockReq({})
    assert.equal(clientIp(req), 'unknown')
  })

  it('does NOT trust x-forwarded-for leftmost (regression — pre-D-033 vulnerability)', () => {
    // This is the canonical attack scenario the fix prevents.
    // Attacker sets XFF: <victim-ip>, real Cloudflare appends real-ip.
    // Pre-fix code returned <victim-ip> (leftmost). Post-fix returns
    // the real edge IP (last) or cf-connecting-ip when available.
    const req = mockReq({
      'cf-connecting-ip': '198.51.100.99', // real client
      'x-forwarded-for': '1.1.1.1, 198.51.100.99', // attacker tried to spoof 1.1.1.1
    })
    assert.equal(clientIp(req), '198.51.100.99')
    assert.notEqual(clientIp(req), '1.1.1.1')
  })

  it('cf-connecting-ip wins even when XFF leftmost is spoofed', () => {
    // Defense in depth: even if XFF parsing has a bug, cf-connecting-ip
    // is checked first.
    const req = mockReq({
      'cf-connecting-ip': '203.0.113.7',
      'x-forwarded-for': '8.8.8.8',
    })
    assert.equal(clientIp(req), '203.0.113.7')
  })
})

describe('rateLimitHit — per-bucket + custom max (promo isolation)', () => {
  it('promo bucket gets its own higher ceiling, not the default 5', () => {
    clearRateLimiter()
    const ip = '203.0.113.20'
    const t0 = 1_000_000
    // PROMO_RATE_LIMIT_MAX must be strictly higher than the default so a
    // live-validating field survives normal typing/retrying.
    assert.ok(PROMO_RATE_LIMIT_MAX > RATE_LIMIT_MAX)
    for (let i = 0; i < PROMO_RATE_LIMIT_MAX; i++) {
      assert.equal(
        rateLimitHit(ip, t0 + i, { max: PROMO_RATE_LIMIT_MAX, bucket: 'promo' }),
        false,
        `promo hit ${i + 1} should pass`,
      )
    }
    assert.equal(
      rateLimitHit(ip, t0 + PROMO_RATE_LIMIT_MAX, { max: PROMO_RATE_LIMIT_MAX, bucket: 'promo' }),
      true,
      `promo hit ${PROMO_RATE_LIMIT_MAX + 1} should block`,
    )
  })

  it('promo bucket does NOT consume the default (submit/contact) quota', () => {
    clearRateLimiter()
    const ip = '203.0.113.21'
    const t0 = 2_000_000
    // Exhaust the promo bucket entirely.
    for (let i = 0; i < PROMO_RATE_LIMIT_MAX + 5; i++) {
      rateLimitHit(ip, t0 + i, { max: PROMO_RATE_LIMIT_MAX, bucket: 'promo' })
    }
    // The default bucket for the same IP is still fresh: submit/contact
    // must not be locked out just because the user tried a few promo codes.
    assert.equal(rateLimitHit(ip, t0 + 100), false, 'default bucket untouched by promo hits')
  })

  it('default bucket still enforces RATE_LIMIT_MAX (regression)', () => {
    clearRateLimiter()
    const ip = '203.0.113.22'
    const t0 = 3_000_000
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      assert.equal(rateLimitHit(ip, t0 + i), false)
    }
    assert.equal(rateLimitHit(ip, t0 + RATE_LIMIT_MAX), true, 'default still blocks at 5')
  })
})
