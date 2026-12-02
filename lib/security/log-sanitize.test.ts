import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  truncateDetail,
  serializeErr,
  DETAIL_MAX_LEN,
} from './log-sanitize.ts'

// ─── truncateDetail (D-045 PII defense-in-depth) ──────────────────────────

test('truncateDetail: default max = 200 chars (DETAIL_MAX_LEN constant)', () => {
  assert.equal(DETAIL_MAX_LEN, 200)
})

test('truncateDetail: string shorter than max → returned unchanged', () => {
  assert.equal(truncateDetail('short error'), 'short error')
  assert.equal(truncateDetail(''), '')
})

test('truncateDetail: string at exact max → returned unchanged (boundary)', () => {
  const s = 'a'.repeat(200)
  assert.equal(truncateDetail(s), s)
  assert.equal(truncateDetail(s).length, 200)
})

test('truncateDetail: string longer than max → sliced to first max chars', () => {
  const s = 'a'.repeat(300)
  const out = truncateDetail(s)
  assert.equal(out.length, 200)
  assert.equal(out, 'a'.repeat(200))
})

test('truncateDetail: PII volumetric reduction — long echo capped at 200 chars', () => {
  // Documented LIMIT: truncateDetail provides VOLUMETRIC reduction, NOT
  // absolute PII prevention. If PII appears early in the upstream echo
  // (e.g. JSON.stringify field order puts email near the start), truncate
  // does NOT prevent leak. The guarantee is that exposure is BOUNDED to
  // <= 200 chars total — limits leak surface vs unbounded raw detail.
  //
  // For absolute safety, Stan would need to choose "parse + whitelist" OR
  // "supprimer detail entirely" — see D-045 AskUserQuestion. Stan chose
  // slice(200) as the diag/safety trade-off.
  const evilEcho = JSON.stringify({
    error: 'Workflow failed at node N',
    upstreamStackOrLogPrefix: 'a'.repeat(400),
    received: {
      contact: { firstName: 'PII_LATE', email: 'pii_late@test.com' },
    },
  })
  assert.ok(evilEcho.length > 400, 'sanity check: evil echo is > 400 chars')

  const truncated = truncateDetail(evilEcho)
  assert.equal(truncated.length, 200, 'invariant: length capped at 200')
  assert.ok(
    truncated.length < evilEcho.length,
    'invariant: original length strictly reduced',
  )
  // PII placed AFTER the long prefix sits at offset > 200 → truncated out.
  assert.ok(
    !truncated.includes('pii_late@test.com'),
    'PII at offset > 200 must NOT survive truncation (the volumetric guarantee)',
  )
  assert.ok(
    !truncated.includes('PII_LATE'),
    'PII firstName at offset > 200 must NOT survive truncation',
  )
})

test('truncateDetail: custom max param overrides default', () => {
  assert.equal(truncateDetail('a'.repeat(100), 50).length, 50)
  assert.equal(truncateDetail('a'.repeat(20), 500), 'a'.repeat(20))
})

test('truncateDetail: non-string input coerced safely (defensive)', () => {
  // Callers pass `await res.text().catch(() => '')` — usually string but
  // defensive against unexpected types.
  assert.equal(truncateDetail(null), '')
  assert.equal(truncateDetail(undefined), '')
  assert.equal(truncateDetail(42), '42')
  assert.equal(truncateDetail({ foo: 'bar' }), '[object Object]')
})

// ─── serializeErr (D-045 ternary safety net cohérent D-044/D-046) ─────────

test('serializeErr: Error instance → { name, message }', () => {
  const err = new TypeError('network down')
  assert.deepEqual(serializeErr(err), { name: 'TypeError', message: 'network down' })
})

test('serializeErr: subclass Error preserves err.name', () => {
  class CustomError extends Error {
    constructor(msg: string) {
      super(msg)
      this.name = 'CustomError'
    }
  }
  assert.deepEqual(serializeErr(new CustomError('boom')), {
    name: 'CustomError',
    message: 'boom',
  })
})

test('serializeErr: string throw (non-Error) → { name: Unknown, message: <str> }', () => {
  // Catches non-Error throws (legacy code does `throw 'msg'`).
  assert.deepEqual(serializeErr('a string was thrown'), {
    name: 'Unknown',
    message: 'a string was thrown',
  })
})

test('serializeErr: number/object throw → { name: Unknown, message: stringified }', () => {
  assert.deepEqual(serializeErr(42), { name: 'Unknown', message: '42' })
  assert.deepEqual(serializeErr({ foo: 'bar' }), {
    name: 'Unknown',
    message: '[object Object]',
  })
})

test('serializeErr: null/undefined → { name: Unknown, message: unknown }', () => {
  assert.deepEqual(serializeErr(null), { name: 'Unknown', message: 'unknown' })
  assert.deepEqual(serializeErr(undefined), { name: 'Unknown', message: 'unknown' })
})

test('serializeErr: PII INVARIANT — stack trace NOT exposed even if err.stack contains it', () => {
  // Some env stash sensitive state in err.stack (unlikely but defensive).
  // serializeErr returns only {name, message}, NOT stack — invariant testable.
  const err = new Error('safe message')
  ;(err as Error & { stack?: string }).stack = 'STACK_WITH_SENSITIVE_FILE_PATH_OR_TOKEN'
  const out = serializeErr(err)
  assert.deepEqual(out, { name: 'Error', message: 'safe message' })
  assert.ok(!('stack' in out), 'stack must NEVER appear in serialized output')
  assert.ok(!JSON.stringify(out).includes('SENSITIVE'), 'sensitive stack content absent')
})
