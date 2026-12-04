// Sentinel test for FTC §5 + CCPA GPC implementation in the GA inline init.
//
// Why a sentinel and not a behavioral test : the gtag init is a raw <Script>
// string injected in the DOM; it cannot import the consent.ts TS helper and
// must duplicate the DNT/GPC check inline. The duplication is intentional
// (helper for TS callers, inline for the raw script) but vulnerable to a
// future "DRY cleanup" that removes the inline check and silently re-opens
// the FTC §5 deceptive-practice gap (Sephora 2022 CCPA settlement, $1.2M).
//
// These regex sentinels lock the inline opt-out check in place.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(resolve(here, 'GoogleAnalytics.tsx'), 'utf-8')

test('GoogleAnalytics.tsx: inline script honors DNT signal (privacy.en.ts:98 promise)', () => {
  assert.match(
    source,
    /navigator\.doNotTrack/,
    'inline gtag init must check navigator.doNotTrack to honor "We honor Do Not Track" promise in legal.en.ts:98',
  )
})

test('GoogleAnalytics.tsx: inline script honors GPC signal (cookies.en.ts:340 + CCPA §1798.135(b))', () => {
  assert.match(
    source,
    /globalPrivacyControl/,
    'inline gtag init must check navigator.globalPrivacyControl — declared in cookies.en.ts:340 as CCPA-recognized opt-out (Sephora 2022 $1.2M settlement precedent)',
  )
})

test('GoogleAnalytics.tsx: adds Google Ads to the existing gtag, and only when the id is set', () => {
  assert.match(source, /const gadsId = process\.env\.NEXT_PUBLIC_GADS_ID/)
  assert.match(
    source,
    /gtag\('config', '\$\{measurementId\}', \{ anonymize_ip: true \}\);\n\s*\$\{gadsId \? `gtag\('config', '\$\{gadsId\}'\);` : ''\}/,
  )
  const loaders = source.match(/googletagmanager\.com\/gtag\/js/g)
  assert.equal(loaders?.length, 1, 'must not load a second gtag.js for Ads')
})

test('GoogleAnalytics.tsx: consent default still denies ads storage and analytics storage', () => {
  assert.match(source, /ad_storage:\s*'denied'/)
  assert.match(source, /ad_user_data:\s*'denied'/)
  assert.match(source, /ad_personalization:\s*'denied'/)
  assert.match(source, /analytics_storage:\s*'denied'/)
})

test('GoogleAnalytics.tsx: opt-out path forces analytics_storage denied', () => {
  // Sanity : detecting an opt-out signal must trigger the gtag denied update,
  // not merely compute the boolean. The regex matches the structural pattern
  // optOut → gtag(...denied...) within a reasonable span.
  const optOutBlock = source.match(/optOut[\s\S]{0,200}gtag\([^)]*denied/)
  assert.ok(
    optOutBlock,
    'inline script must call gtag(consent, update, { analytics_storage: denied }) when optOut is true — found no optOut→gtag-denied bridge',
  )
})
