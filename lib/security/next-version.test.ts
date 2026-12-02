import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Security gate: next must be >= 15.5.18 to fix the HIGH-severity advisories:
//   GHSA-8h8q-6873-q5fj  DoS / Server Components
//   GHSA-mg66-mrh9-m8jx  DoS / Cache Components exhaustion
//   GHSA-c4j6-fc7j-m34r  SSRF / WebSocket upgrades
//   GHSA-492v-c6pp-mqqv  Middleware bypass / dynamic route injection
//   GHSA-267c-6grr-h53f  Middleware bypass / segment-prefetch
//   GHSA-26hh-7cqf-hhc6  Middleware bypass / incomplete fix follow-up
//   GHSA-36qx-fr4f-26g5  Middleware bypass / Pages Router i18n
// 15.5.18 is the official backport tag (npm dist-tags.backport).
const NEXT_MINIMUM = [15, 5, 18]

test('next: installed version >= 15.5.18 (security backport baseline)', () => {
  const raw = readFileSync('./node_modules/next/package.json', 'utf-8')
  const { version } = JSON.parse(raw) as { version: string }
  const [maj, min, pat] = version.split('.').map(Number)
  const [rMaj, rMin, rPat] = NEXT_MINIMUM
  const ok =
    maj > rMaj ||
    (maj === rMaj && min > rMin) ||
    (maj === rMaj && min === rMin && pat >= rPat)
  assert.ok(ok, `next@${version} is below the 15.5.18 security baseline — run: npm install next@15.5.18`)
})
