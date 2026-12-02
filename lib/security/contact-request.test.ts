// Tests for the /api/contact request validation + sanitization helpers.
// Mirrors the style of lib/bokun/promo-request.ts tests (node --test, no jest).
//
// Covers:
//   - validateContactRequestBody (shape & length checks)
//   - isValidEmail (RFC 5322 simplified, no header smuggling)
//   - sanitizeEmailForHeader (defense in depth against \r\n in reply_to)
//   - sanitizeSubjectPart (CR/LF stripping + length cap)
//   - rate-limit re-export sanity (the new module path resolves)

import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

import {
  validateContactRequestBody,
  isValidEmail,
  sanitizeEmailForHeader,
  sanitizeSubjectPart,
  MAX_BODY_BYTES,
  MAX_NAME_LEN,
  MAX_EMAIL_LEN,
  MAX_MESSAGE_LEN,
  MAX_SUBJECT_PART_LEN,
} from './contact-request.ts'
import {
  rateLimitHit,
  clearRateLimiter,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
} from './rate-limit.ts'

describe('validateContactRequestBody', () => {
  const validBody = {
    firstName: 'Stan',
    lastName: 'M.',
    email: 'stan@example.com',
    tour: 'el-yunque',
    message: 'Hi, can you confirm pickup from Condado?',
    privacyConsent: true,
  }

  it('returns null for a complete valid body', () => {
    assert.equal(validateContactRequestBody(validBody), null)
  })

  it('accepts a body without optional fields (lastName, tour)', () => {
    assert.equal(
      validateContactRequestBody({
        firstName: 'A',
        email: 'a@b.co',
        message: 'hi',
        privacyConsent: true,
      }),
      null,
    )
  })

  it('rejects non-object bodies', () => {
    assert.ok(validateContactRequestBody(null) !== null)
    assert.ok(validateContactRequestBody('string') !== null)
    assert.ok(validateContactRequestBody(42) !== null)
    assert.ok(validateContactRequestBody([]) !== null)
  })

  it('rejects empty / whitespace firstName', () => {
    assert.match(
      validateContactRequestBody({ ...validBody, firstName: '' }) ?? '',
      /firstName/i,
    )
    assert.match(
      validateContactRequestBody({ ...validBody, firstName: '   ' }) ?? '',
      /firstName/i,
    )
  })

  it('rejects firstName above MAX_NAME_LEN', () => {
    const tooLong = 'x'.repeat(MAX_NAME_LEN + 1)
    assert.match(
      validateContactRequestBody({ ...validBody, firstName: tooLong }) ?? '',
      /firstName/i,
    )
  })

  it('rejects malformed email', () => {
    assert.match(validateContactRequestBody({ ...validBody, email: 'not-an-email' }) ?? '', /email/i)
    assert.match(validateContactRequestBody({ ...validBody, email: '@example.com' }) ?? '', /email/i)
    assert.match(validateContactRequestBody({ ...validBody, email: 'stan@' }) ?? '', /email/i)
    assert.match(validateContactRequestBody({ ...validBody, email: '' }) ?? '', /email/i)
  })

  it('rejects email with header smuggling characters', () => {
    assert.match(
      validateContactRequestBody({ ...validBody, email: 'a@b.com\r\nBcc: evil@evil.com' }) ?? '',
      /email/i,
    )
    assert.match(
      validateContactRequestBody({ ...validBody, email: 'a@b.com\nFrom: spoof@spoof.com' }) ?? '',
      /email/i,
    )
    assert.match(
      validateContactRequestBody({ ...validBody, email: 'a@b.com,evil@evil.com' }) ?? '',
      /email/i,
    )
  })

  it('rejects email above MAX_EMAIL_LEN', () => {
    const longLocal = 'a'.repeat(MAX_EMAIL_LEN)
    assert.match(
      validateContactRequestBody({ ...validBody, email: `${longLocal}@x.co` }) ?? '',
      /email/i,
    )
  })

  it('rejects empty / whitespace message', () => {
    assert.match(validateContactRequestBody({ ...validBody, message: '' }) ?? '', /message/i)
    assert.match(validateContactRequestBody({ ...validBody, message: '   ' }) ?? '', /message/i)
  })

  it('rejects message above MAX_MESSAGE_LEN', () => {
    const tooLong = 'x'.repeat(MAX_MESSAGE_LEN + 1)
    assert.match(
      validateContactRequestBody({ ...validBody, message: tooLong }) ?? '',
      /message/i,
    )
  })

  it('rejects lastName above MAX_NAME_LEN', () => {
    const tooLong = 'x'.repeat(MAX_NAME_LEN + 1)
    assert.match(
      validateContactRequestBody({ ...validBody, lastName: tooLong }) ?? '',
      /lastName/i,
    )
  })

  it('accepts honeypot field "website" alongside valid body (validation happens after honeypot check)', () => {
    // The honeypot field is allowed in the shape — the route checks honeypot
    // BEFORE validation so a bot reaches silent-drop, not 400.
    assert.equal(
      validateContactRequestBody({ ...validBody, website: 'http://spam' }),
      null,
    )
  })

  // ─── privacyConsent (GDPR Art 7 — explicit affirmative consent) ────
  // Audit /audit-privacy-policy 2026-05-29 Fix #5. ContactForm must
  // collect explicit checkbox consent (not implicit-via-submit) for
  // EU residents. Server-side guard ensures DevTools cannot bypass
  // the client checkbox by editing the request body.

  it('rejects body missing privacyConsent (GDPR Art 7)', () => {
    const { privacyConsent: _unused, ...withoutConsent } = { ...validBody, privacyConsent: true }
    void _unused
    assert.match(
      validateContactRequestBody(withoutConsent) ?? '',
      /privacyConsent/i,
    )
  })

  it('rejects body with privacyConsent === false', () => {
    assert.match(
      validateContactRequestBody({ ...validBody, privacyConsent: false }) ?? '',
      /privacyConsent/i,
    )
  })

  it('rejects body with privacyConsent of wrong type (string "true")', () => {
    assert.match(
      validateContactRequestBody({ ...validBody, privacyConsent: 'true' }) ?? '',
      /privacyConsent/i,
    )
  })

  it('accepts body with privacyConsent === true (explicit affirmative)', () => {
    assert.equal(
      validateContactRequestBody({ ...validBody, privacyConsent: true }),
      null,
    )
  })
})

describe('isValidEmail', () => {
  const valid = [
    'a@b.co',
    'stan.m@example.com',
    'first+tag@example.co.uk',
    'name_with_underscore@sub.domain.io',
    "o'connor@example.com",
    'a@b-c.io',
    'a.b.c@x.y.com',
  ]
  const invalid = [
    '',
    'no-at-sign',
    '@nolocal.com',
    'nodomain@',
    'spaces in@local.com',
    'a@b.com\r\n',
    'a@b.com\n',
    'a@b.com\rBcc: x',
    'a@b.com,c@d.com',
    'a@b.com;c@d.com',
    'a@b.com<x>',
    'a@.com',
    'a@b',
  ]

  for (const v of valid) {
    it(`accepts ${JSON.stringify(v)}`, () => assert.equal(isValidEmail(v), true))
  }
  for (const v of invalid) {
    it(`rejects ${JSON.stringify(v)}`, () => assert.equal(isValidEmail(v), false))
  }
})

describe('sanitizeEmailForHeader', () => {
  it('returns clean email unchanged (trimmed)', () => {
    assert.equal(sanitizeEmailForHeader('stan@example.com'), 'stan@example.com')
    assert.equal(sanitizeEmailForHeader('  stan@example.com  '), 'stan@example.com')
  })

  it('throws on email containing CR/LF', () => {
    assert.throws(() => sanitizeEmailForHeader('a@b.com\r\nBcc: x'))
    assert.throws(() => sanitizeEmailForHeader('a@b.com\n'))
    assert.throws(() => sanitizeEmailForHeader('a@b.com\r'))
  })

  it('throws on email containing header-special chars', () => {
    assert.throws(() => sanitizeEmailForHeader('a@b.com,c@d.com'))
    assert.throws(() => sanitizeEmailForHeader('a@b.com;c@d.com'))
    assert.throws(() => sanitizeEmailForHeader('a@b.com<x>'))
    assert.throws(() => sanitizeEmailForHeader('a@b.com\t'))
  })
})

describe('sanitizeSubjectPart', () => {
  it('strips CR and LF', () => {
    assert.equal(sanitizeSubjectPart('Stan\r\nBcc: evil'), 'Stan  Bcc: evil')
    assert.equal(sanitizeSubjectPart('A\nB'), 'A B')
    assert.equal(sanitizeSubjectPart('A\rB'), 'A B')
  })

  it('caps length at MAX_SUBJECT_PART_LEN', () => {
    const tooLong = 'x'.repeat(MAX_SUBJECT_PART_LEN + 50)
    assert.equal(sanitizeSubjectPart(tooLong).length, MAX_SUBJECT_PART_LEN)
  })

  it('returns trimmed result', () => {
    assert.equal(sanitizeSubjectPart('  Stan  '), 'Stan')
  })

  it('handles empty / whitespace-only input', () => {
    assert.equal(sanitizeSubjectPart(''), '')
    assert.equal(sanitizeSubjectPart('   '), '')
  })
})

describe('MAX_BODY_BYTES constant', () => {
  it('is a reasonable cap (between 1KB and 64KB)', () => {
    assert.ok(MAX_BODY_BYTES >= 1024)
    assert.ok(MAX_BODY_BYTES <= 64 * 1024)
  })
})

describe('rate-limit re-export from lib/security/rate-limit', () => {
  beforeEach(() => clearRateLimiter())

  it('exposes RATE_LIMIT_MAX and RATE_LIMIT_WINDOW_MS', () => {
    assert.equal(typeof RATE_LIMIT_MAX, 'number')
    assert.equal(typeof RATE_LIMIT_WINDOW_MS, 'number')
    assert.ok(RATE_LIMIT_MAX > 0)
    assert.ok(RATE_LIMIT_WINDOW_MS > 0)
  })

  it('rateLimitHit returns false until RATE_LIMIT_MAX is reached, then true', () => {
    const ip = '203.0.113.1'
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      assert.equal(rateLimitHit(ip), false, `hit ${i + 1} should not be limited`)
    }
    assert.equal(rateLimitHit(ip), true, `hit ${RATE_LIMIT_MAX + 1} should be limited`)
  })

  it('limiter is per-IP (independent counters)', () => {
    const a = '203.0.113.1'
    const b = '203.0.113.2'
    for (let i = 0; i < RATE_LIMIT_MAX; i++) rateLimitHit(a)
    assert.equal(rateLimitHit(a), true)
    assert.equal(rateLimitHit(b), false)
  })
})
