import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import { __test, bokunFetch } from './client.ts'

// ─── Test helpers for bokunFetch observability (D-046) ────────────────────
const env = process.env as Record<string, string | undefined>
const ORIGINAL_FETCH = globalThis.fetch

function setupBokunEnv() {
  env.BOKUN_ACCESS_KEY = 'TEST_KEY'
  env.BOKUN_SECRET_KEY = 'TEST_SECRET'
}
function cleanupBokunEnv() {
  delete env.BOKUN_ACCESS_KEY
  delete env.BOKUN_SECRET_KEY
  globalThis.fetch = ORIGINAL_FETCH
}

test('bokunDate formats UTC as "yyyy-MM-dd HH:mm:ss"', () => {
  const d = new Date(Date.UTC(2026, 0, 15, 12, 30, 45))
  assert.equal(__test.bokunDate(d), '2026-01-15 12:30:45')
})

test('bokunDate pads single-digit month/day/hour/min/sec', () => {
  const d = new Date(Date.UTC(2026, 2, 5, 3, 9, 7))
  assert.equal(__test.bokunDate(d), '2026-03-05 03:09:07')
})

test('signRequest matches known HMAC-SHA1 vector (openssl-computed)', () => {
  // Spec: HMAC-SHA1("TEST_SECRET", date + accessKey + method + path) base64
  // Pre-computed via:
  //   echo -n "2026-01-01 00:00:00TEST_ACCESSGET/booking.json/product/123" \
  //     | openssl dgst -sha1 -hmac "TEST_SECRET" -binary | base64
  const expected = 'aRoiRVDtAkTf/w2fAoSzSwGpHl4='
  const actual = __test.signRequest(
    'GET',
    '/booking.json/product/123',
    '2026-01-01 00:00:00',
    'TEST_ACCESS',
    'TEST_SECRET',
  )
  assert.equal(actual, expected)
})

test('signRequest is deterministic for same inputs', () => {
  const sig1 = __test.signRequest('GET', '/x', '2026-01-01 00:00:00', 'k', 's')
  const sig2 = __test.signRequest('GET', '/x', '2026-01-01 00:00:00', 'k', 's')
  assert.equal(sig1, sig2)
})

test('signRequest differs when any input differs', () => {
  const base = __test.signRequest('GET', '/x', '2026-01-01 00:00:00', 'k', 's')
  assert.notEqual(__test.signRequest('POST', '/x', '2026-01-01 00:00:00', 'k', 's'), base)
  assert.notEqual(__test.signRequest('GET', '/y', '2026-01-01 00:00:00', 'k', 's'), base)
  assert.notEqual(__test.signRequest('GET', '/x', '2026-01-01 00:00:01', 'k', 's'), base)
  assert.notEqual(__test.signRequest('GET', '/x', '2026-01-01 00:00:00', 'k2', 's'), base)
  assert.notEqual(__test.signRequest('GET', '/x', '2026-01-01 00:00:00', 'k', 's2'), base)
})

test('signRequest handles query string in path', () => {
  // Query params are part of the signed path (Bókun spec)
  const withQuery = __test.signRequest(
    'GET',
    '/booking.json/product/123/availabilities?start=2026-05-15&end=2026-05-15',
    '2026-01-01 00:00:00',
    'k',
    's',
  )
  const withoutQuery = __test.signRequest(
    'GET',
    '/booking.json/product/123/availabilities',
    '2026-01-01 00:00:00',
    'k',
    's',
  )
  assert.notEqual(withQuery, withoutQuery)
})

// ─── D-046 · bokunFetch observability (network errors + non-ok responses) ─
//
// The singleton wraps fetch in try/catch and logs to Cloudflare Worker logs
// before returning the Response or rethrowing. Pattern aligned with
// D-038/D-039/D-041/D-042 (prefix `[scope/file] message` + structured payload).
//
// Critical invariants tested:
//   - Success 2xx → silent (no log noise on happy path)
//   - Non-ok 4xx/5xx → logs with method+path+status (callers may add their
//     own log with richer context; prefix [bokun/client] distinct for grep)
//   - Network throw → logs err.name+message (no raw err that may contain
//     sensitive runtime data) + rethrows so callers catch normally
//   - PII/PCI sanitization: NEVER log init.body (contains email, phone,
//     paymentToken for POST submit)
//   - BokunConfigError early throw NOT logged (config bug, not runtime)

test('bokunFetch: success 2xx → silent (no console.error)', async () => {
  setupBokunEnv()
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ ok: true }), { status: 200 })) as typeof fetch
  const errSpy = mock.method(console, 'error', () => {})
  try {
    const res = await bokunFetch('/test.json')
    assert.equal(res.status, 200)
    assert.equal(errSpy.mock.calls.length, 0, 'happy path must not pollute logs')
  } finally {
    errSpy.mock.restore()
    cleanupBokunEnv()
  }
})

test('bokunFetch: non-ok 503 → logs [bokun/client] non-ok response with method/path/status', async () => {
  setupBokunEnv()
  globalThis.fetch = (async () =>
    new Response('upstream down', { status: 503 })) as typeof fetch
  const errSpy = mock.method(console, 'error', () => {})
  try {
    const res = await bokunFetch('/activity.json/123')
    // Response forwarded to caller unchanged (additive observability only)
    assert.equal(res.status, 503)
    assert.equal(errSpy.mock.calls.length, 1)
    const [msg, payload] = errSpy.mock.calls[0].arguments as [string, Record<string, unknown>]
    assert.equal(msg, '[bokun/client] non-ok response')
    assert.equal(payload.method, 'GET')
    assert.equal(payload.path, '/activity.json/123')
    assert.equal(payload.status, 503)
  } finally {
    errSpy.mock.restore()
    cleanupBokunEnv()
  }
})

test('bokunFetch: network throw → logs [bokun/client] fetch threw with err.name/message AND rethrows', async () => {
  setupBokunEnv()
  globalThis.fetch = (async () => {
    throw new TypeError('network down')
  }) as typeof fetch
  const errSpy = mock.method(console, 'error', () => {})
  try {
    await assert.rejects(
      () => bokunFetch('/activity.json/123', { method: 'POST' }),
      TypeError,
      'error must be rethrown so callers catch normally',
    )
    assert.equal(errSpy.mock.calls.length, 1)
    const [msg, payload] = errSpy.mock.calls[0].arguments as [
      string,
      { method: string; path: string; err: { name: string; message: string } },
    ]
    assert.equal(msg, '[bokun/client] fetch threw')
    assert.equal(payload.method, 'POST')
    assert.equal(payload.path, '/activity.json/123')
    assert.equal(payload.err.name, 'TypeError')
    assert.equal(payload.err.message, 'network down')
  } finally {
    errSpy.mock.restore()
    cleanupBokunEnv()
  }
})

test('bokunFetch: init.body NEVER leaks to logs (PII/PCI sanitization)', async () => {
  // /checkout/submit POST body contains email + phone + paymentToken.token.
  // Logging the body would leak PII (RGPD) + PCI (Stripe token). Hard invariant.
  setupBokunEnv()
  globalThis.fetch = (async () => new Response('', { status: 502 })) as typeof fetch
  const errSpy = mock.method(console, 'error', () => {})
  try {
    await bokunFetch('/cart.json/sess123/activity', {
      method: 'POST',
      body: JSON.stringify({
        mainContactDetails: { email: 'leak@test.com', firstName: 'Pii' },
        paymentToken: { token: 'tok_secret_pci_xyz' },
      }),
    })
    assert.equal(errSpy.mock.calls.length, 1)
    const [, payload] = errSpy.mock.calls[0].arguments as [string, Record<string, unknown>]
    const json = JSON.stringify(payload)
    assert.ok(!json.includes('leak@test.com'), 'email MUST NOT appear in log')
    assert.ok(!json.includes('tok_secret_pci_xyz'), 'paymentToken MUST NOT appear in log')
    assert.ok(!('body' in payload), '"body" field MUST be absent from log payload')
    assert.ok(!('headers' in payload), '"headers" field MUST be absent (HMAC signature is sensitive)')
  } finally {
    errSpy.mock.restore()
    cleanupBokunEnv()
  }
})

test('bokunFetch: BokunConfigError early throw is NOT logged (config bug, not runtime)', async () => {
  // No env set → BokunConfigError throws BEFORE fetch attempted. Config bugs
  // surface at deployment (env var missing on Cloudflare), not in runtime
  // logs. Logging them every request would spam ops.
  delete env.BOKUN_ACCESS_KEY
  delete env.BOKUN_SECRET_KEY
  const errSpy = mock.method(console, 'error', () => {})
  try {
    await assert.rejects(() => bokunFetch('/x'), /BOKUN_ACCESS_KEY/)
    assert.equal(
      errSpy.mock.calls.length,
      0,
      'config error early throw must bypass the observability log',
    )
  } finally {
    errSpy.mock.restore()
  }
})
