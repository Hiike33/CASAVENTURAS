// Guards public/llms.txt (D-061) and the middleware exclusion that lets
// Next serve it as a static file instead of a localized HTML 404.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const llms = readFileSync(resolve(root, 'public/llms.txt'))
const text = llms.toString('utf8')
const middleware = readFileSync(resolve(root, 'middleware.ts'), 'utf8')

test('llms.txt is valid UTF-8 and keeps the checked facts', () => {
  assert.equal(Buffer.from(text, 'utf8').equals(llms), true)
  assert.equal(text.includes('\uFFFD'), false)
  assert.ok(text.includes('4\u20135 hours'))
  assert.ok(text.includes('Espa\u00f1ol'))
  assert.match(text, /1 hour beginner salsa class/)
  assert.match(text, /5\.0\/5 on Tripadvisor \(1,458 reviews\); 4\.8\/5 on Viator \(3,081 reviews\)/)
  assert.match(text, /certified by the Puerto Rico Tourism Company/)
  assert.match(text, /1118 Calle Piccioni, San Juan, PR 00907/)
  assert.match(text, /Customers do not go to this address/)
  assert.match(text, /Founded: 2021/)
  assert.match(text, /\$2,000 per booking/)
  assert.match(text, /Live price is on the tour page/)
  assert.doesNotMatch(text, /\$22\b/)
  assert.doesNotMatch(text, /3,000\+/)
  assert.doesNotMatch(text, /4\.9\/5 on Viator/)
  assert.doesNotMatch(text, /2\u20133 hour/)
  assert.doesNotMatch(text, /tourist ground transportation/)
  assert.match(text, /Pickup: door-to-door at your hotel, Airbnb or rental anywhere in San Juan, plus Carolina, Río Grande and Luquillo — no meeting point \(cruise passengers: port pickup\)\./)
  assert.doesNotMatch(text, /pickup point/i)
  assert.equal(
    /piña|piña colada|pina colada|alcohol|\brum\b|cocktail|\bsip\b|\bdrinks?\b/i.test(text),
    false,
  )
})

test('middleware matcher skips /llms.txt the same way as robots.txt', () => {
  const matcher = middleware.slice(middleware.indexOf('matcher:'))
  assert.match(matcher, /llms\\\\\.txt/)
  assert.match(matcher, /robots\\\\\.txt/)
})
