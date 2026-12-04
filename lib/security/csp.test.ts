import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { CSP_DIRECTIVES, CSP_VALUE } from './csp.ts'

describe('CSP_DIRECTIVES — script-src', () => {
  it("authorizes 'self' + 'unsafe-inline' (required by Next.js runtime scripts)", () => {
    assert.ok(CSP_DIRECTIVES['script-src']?.includes("'self'"))
    assert.ok(CSP_DIRECTIVES['script-src']?.includes("'unsafe-inline'"))
  })

  it('authorizes Stripe.js + Bokun widget (payment + booking dependencies)', () => {
    assert.ok(CSP_DIRECTIVES['script-src']?.includes('https://js.stripe.com'))
    assert.ok(CSP_DIRECTIVES['script-src']?.includes('https://widgets.bokun.io'))
    assert.ok(CSP_DIRECTIVES['script-src']?.includes('https://static.bokun.io'))
  })

  it('authorizes Cloudflare Web Analytics beacon (static.cloudflareinsights.com)', () => {
    // Regression test for W1: without this, beacon.min.js is blocked and
    // zero analytics reaches the Cloudflare dashboard. Evidence:
    // Playwright console 2026-04-24 captured the violation.
    assert.ok(
      CSP_DIRECTIVES['script-src']?.includes('https://static.cloudflareinsights.com'),
      'script-src must allow https://static.cloudflareinsights.com for CF Web Analytics beacon',
    )
  })

  it('authorizes Google Analytics 4 (gtag.js loader + analytics.js)', () => {
    // Without these, gtag.js fails to load → 0 GA hits and a console
    // error per page. Consent Mode v2 (default analytics_storage=denied)
    // still requires the script to load to send cookieless pings.
    assert.ok(
      CSP_DIRECTIVES['script-src']?.includes('https://www.googletagmanager.com'),
      'script-src must allow https://www.googletagmanager.com for gtag.js',
    )
    assert.ok(
      CSP_DIRECTIVES['script-src']?.includes('https://www.google-analytics.com'),
      'script-src must allow https://www.google-analytics.com for analytics.js',
    )
  })
})

describe('CSP_DIRECTIVES — Google Ads origins', () => {
  // One assertion per origin added from
  // developers.google.com/tag-platform/security/guides/csp.
  // img-src already allows https: and is left unchanged.
  it('script-src allows https://www.googleadservices.com', () => {
    assert.ok(CSP_DIRECTIVES['script-src']?.includes('https://www.googleadservices.com'))
  })

  it('script-src allows https://www.google.com', () => {
    assert.ok(CSP_DIRECTIVES['script-src']?.includes('https://www.google.com'))
  })

  it('connect-src allows https://www.googletagmanager.com', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://www.googletagmanager.com'))
  })

  it('connect-src allows https://www.googleadservices.com', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://www.googleadservices.com'))
  })

  it('connect-src allows https://googleads.g.doubleclick.net', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://googleads.g.doubleclick.net'))
  })

  it('connect-src allows https://pagead2.googlesyndication.com', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://pagead2.googlesyndication.com'))
  })

  it('connect-src allows https://www.google.com', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://www.google.com'))
  })

  it('connect-src allows https://ad.doubleclick.net', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://ad.doubleclick.net'))
  })

  it('frame-src allows https://www.googletagmanager.com', () => {
    assert.ok(CSP_DIRECTIVES['frame-src']?.includes('https://www.googletagmanager.com'))
  })

  // GA4 table, same guide. One assertion per origin. *.analytics.google.com
  // is the regional collect host (region1.analytics.google.com/g/collect)
  // blocked in production once ad_storage is granted.
  it('connect-src allows https://*.analytics.google.com', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://*.analytics.google.com'))
  })

  it('connect-src allows https://*.g.doubleclick.net', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://*.g.doubleclick.net'))
  })

  it('connect-src allows https://*.google.com', () => {
    assert.ok(CSP_DIRECTIVES['connect-src']?.includes('https://*.google.com'))
  })

  it('script-src allows https://googleads.g.doubleclick.net', () => {
    assert.ok(CSP_DIRECTIVES['script-src']?.includes('https://googleads.g.doubleclick.net'))
  })
})

describe('CSP_DIRECTIVES — connect-src', () => {
  it('authorizes Google Analytics event hits', () => {
    // gtag sends measurement hits to www.google-analytics.com (legacy
    // /collect) and analytics.google.com (GA4 measurement). Without
    // them, hits are blocked → empty reports despite the script loading.
    assert.ok(
      CSP_DIRECTIVES['connect-src']?.includes('https://www.google-analytics.com'),
      'connect-src must allow https://www.google-analytics.com for hit collection',
    )
    assert.ok(
      CSP_DIRECTIVES['connect-src']?.includes('https://analytics.google.com'),
      'connect-src must allow https://analytics.google.com for GA4 measurement endpoint',
    )
  })

  it('authorizes GA4 regional endpoints via wildcard (region1, region2, ...)', () => {
    // GA4 sends measurement hits to region-specific subdomains like
    // region1.google-analytics.com for IP anonymisation. Without the
    // wildcard, all GA4 hits are CSP-blocked in the browser → zero
    // conversion tracking despite gtag.js loading correctly.
    // Verified live 2026-04-26 via Playwright console capture on
    // https://casaventuras.com/fr (real prod traffic):
    //   "Refused to connect because it violates CSP:
    //    region1.google-analytics.com/g/collect?..."
    assert.ok(
      CSP_DIRECTIVES['connect-src']?.includes('https://*.google-analytics.com'),
      'connect-src must include wildcard for GA4 regional endpoints',
    )
  })
})

describe('CSP_DIRECTIVES — locked-down directives (security invariants)', () => {
  it("object-src 'none' (blocks Flash/plugins/PDFs)", () => {
    assert.deepEqual(CSP_DIRECTIVES['object-src'], ["'none'"])
  })

  it("frame-ancestors 'none' (blocks all click-jacking)", () => {
    assert.deepEqual(CSP_DIRECTIVES['frame-ancestors'], ["'none'"])
  })

  it("base-uri 'self' (blocks <base> injection)", () => {
    assert.deepEqual(CSP_DIRECTIVES['base-uri'], ["'self'"])
  })

  it("form-action 'self' (blocks form hijacking)", () => {
    assert.deepEqual(CSP_DIRECTIVES['form-action'], ["'self'"])
  })
})

describe('CSP_DIRECTIVES — reporting pipeline (D-020bis)', () => {
  it('declares report-uri pointing to /api/csp-report', () => {
    assert.deepEqual(CSP_DIRECTIVES['report-uri'], ['/api/csp-report'])
  })

  it('declares report-to group csp-endpoint (Reporting API)', () => {
    assert.deepEqual(CSP_DIRECTIVES['report-to'], ['csp-endpoint'])
  })
})

describe('CSP_VALUE — serialized header', () => {
  it('is a single string with directives joined by "; "', () => {
    assert.equal(typeof CSP_VALUE, 'string')
    assert.ok(CSP_VALUE.includes('; '))
  })

  it('starts with default-src (conventional ordering)', () => {
    assert.ok(CSP_VALUE.startsWith("default-src 'self'"))
  })

  it('contains the script-src directive with all authorized origins', () => {
    assert.match(CSP_VALUE, /script-src [^;]*'self'/)
    assert.match(CSP_VALUE, /script-src [^;]*https:\/\/static\.cloudflareinsights\.com/)
  })

  it('renders value-less directives (upgrade-insecure-requests) as bare tokens', () => {
    assert.match(CSP_VALUE, /(^|; )upgrade-insecure-requests(;|$)/)
  })

  it('does not accidentally trail a lonely "; "', () => {
    assert.ok(!CSP_VALUE.endsWith('; '))
  })
})
