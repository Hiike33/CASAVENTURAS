/**
 * Tests for classifyCheckoutContextError (D-035).
 *
 * useCheckoutContext can fail in three distinct ways:
 *   1. AbortError — legitimate (unmount, productId change). Silent expected.
 *   2. Network/transport (fetch threw, TypeError) — log + surface to UI.
 *   3. Malformed response (JSON.parse threw, SyntaxError) — log + surface.
 *
 * The classifier MUST distinguish (1) from (2)/(3) so the hook can early-
 * return silent on aborts. Otherwise rapid navigation between tours
 * produces ghost error banners (issue ② raised by verification of S1 audit).
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classifyCheckoutContextError } from './checkout-context-helpers.ts'

test('classifyCheckoutContextError: real AbortError DOMException → {kind:"aborted"}', () => {
  // Modern browsers (and Node 18+) raise this exact shape on AbortController.abort().
  const err = new DOMException('The user aborted a request.', 'AbortError')
  assert.deepEqual(classifyCheckoutContextError(err), { kind: 'aborted' })
})

test('classifyCheckoutContextError: duck-typed {name:"AbortError"} → {kind:"aborted"}', () => {
  // Defensive: some polyfills / older runtimes use a plain Error with name set.
  const err = Object.assign(new Error('aborted'), { name: 'AbortError' })
  assert.deepEqual(classifyCheckoutContextError(err), { kind: 'aborted' })
})

test('classifyCheckoutContextError: TypeError fetch-failed → {kind:"network", detail}', () => {
  // Browser fetch throws TypeError on network unreachable / CORS / DNS.
  const err = new TypeError('Failed to fetch')
  assert.deepEqual(classifyCheckoutContextError(err), {
    kind: 'network',
    detail: 'Failed to fetch',
  })
})

test('classifyCheckoutContextError: SyntaxError JSON.parse → {kind:"malformed", detail}', () => {
  // res.json() throws SyntaxError on non-JSON body (5xx HTML error page, truncated).
  const err = new SyntaxError('Unexpected token < in JSON at position 0')
  assert.deepEqual(classifyCheckoutContextError(err), {
    kind: 'malformed',
    detail: 'Unexpected token < in JSON at position 0',
  })
})

test('classifyCheckoutContextError: string error → {kind:"network", detail}', () => {
  // Defensive: some libs throw strings instead of Error instances.
  assert.deepEqual(classifyCheckoutContextError('something broke'), {
    kind: 'network',
    detail: 'something broke',
  })
})

test('classifyCheckoutContextError: undefined → {kind:"network", detail:"unknown"}', () => {
  // Defensive: catch(null), catch(undefined) — never lose the surface signal.
  assert.deepEqual(classifyCheckoutContextError(undefined), {
    kind: 'network',
    detail: 'unknown',
  })
})

test('classifyCheckoutContextError: AbortError must short-circuit BEFORE any other check', () => {
  // The order matters: an AbortError that also looks like a TypeError (rare,
  // but possible via subclassing) must still classify as aborted. This
  // protects the silent-on-abort contract that issue ② of the audit
  // verification flagged as critical.
  const err = Object.assign(new TypeError('aborted'), { name: 'AbortError' })
  assert.deepEqual(classifyCheckoutContextError(err), { kind: 'aborted' })
})
