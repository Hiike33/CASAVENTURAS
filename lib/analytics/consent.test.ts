import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  hasOptOutSignal,
  parseConsentValue,
  readConsent,
  writeConsent,
  STORAGE_KEY,
  GRANTED_V2,
} from './consent.ts'

// ─── parseConsentValue (pure) ─────────────────────────────────────────────

test('parseConsentValue: returns valid states unchanged', () => {
  assert.equal(parseConsentValue('pending'), 'pending')
  assert.equal(parseConsentValue('granted'), 'granted')
  assert.equal(parseConsentValue('denied'), 'denied')
})

test('parseConsentValue: maps unknown strings to pending', () => {
  assert.equal(parseConsentValue('GRANTED'), 'pending') // case-sensitive
  assert.equal(parseConsentValue('yes'), 'pending')
  assert.equal(parseConsentValue(''), 'pending')
})

test('parseConsentValue: maps non-strings to pending', () => {
  assert.equal(parseConsentValue(null), 'pending')
  assert.equal(parseConsentValue(undefined), 'pending')
  assert.equal(parseConsentValue(1), 'pending')
  assert.equal(parseConsentValue({}), 'pending')
})

// ─── localStorage shim — install a minimal stub on globalThis so
//    readConsent/writeConsent can exercise the window.localStorage path
//    inside `node --test` (no DOM otherwise). The shim is duck-typed via
//    `as unknown` casts because the real Storage interface has more
//    surface (length, key, etc.) than this test exercises.
// ─────────────────────────────────────────────────────────────────────────

type MinimalStorage = {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
  removeItem(k: string): void
  clear(): void
}

function makeMemoryStorage(): MinimalStorage {
  const store = new Map<string, string>()
  return {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v)
    },
    removeItem: k => {
      store.delete(k)
    },
    clear: () => {
      store.clear()
    },
  }
}

type WindowStub = { localStorage: MinimalStorage }
type NavigatorStub = {
  globalPrivacyControl?: boolean
  doNotTrack?: string | null
}
const g = globalThis as unknown as { window?: WindowStub; navigator?: NavigatorStub }

/**
 * Install a navigator stub on globalThis. Node 21+ exposes
 * globalThis.navigator as a getter-only property, so direct assignment
 * throws TypeError — Object.defineProperty bypasses that.
 */
function setNavigator(stub: NavigatorStub | undefined): void {
  Object.defineProperty(globalThis, 'navigator', {
    value: stub,
    configurable: true,
    writable: true,
  })
}

beforeEach(() => {
  g.window = { localStorage: makeMemoryStorage() }
  // Default navigator stub : neither DNT nor GPC active. Individual tests
  // mutate the fields (allowed because the object itself is plain) to
  // exercise the opt-out paths.
  setNavigator({ doNotTrack: null })
})

// ─── readConsent ─────────────────────────────────────────────────────────

test('readConsent: returns pending when storage empty', () => {
  assert.equal(readConsent(), 'pending')
})

test('readConsent: returns granted after writeConsent("granted")', () => {
  writeConsent('granted')
  assert.equal(readConsent(), 'granted')
})

test('readConsent: returns denied after writeConsent("denied")', () => {
  writeConsent('denied')
  assert.equal(readConsent(), 'denied')
})

test('readConsent: ignores stored "pending" (treats as undecided)', () => {
  // Direct write bypassing writeConsent — emulate a corrupted entry
  g.window!.localStorage.setItem(STORAGE_KEY, 'pending')
  assert.equal(readConsent(), 'pending')
})

test('readConsent: ignores garbage values, returns pending', () => {
  g.window!.localStorage.setItem(STORAGE_KEY, 'maybe')
  assert.equal(readConsent(), 'pending')
})

test('readConsent: returns pending when window is undefined (SSR)', () => {
  g.window = undefined
  assert.equal(readConsent(), 'pending')
})

// ─── writeConsent ────────────────────────────────────────────────────────

test('writeConsent: writes granted-v2 so a legacy analytics-only accept is not reused', () => {
  writeConsent('granted')
  assert.equal(g.window!.localStorage.getItem(STORAGE_KEY), GRANTED_V2)
})

test('writeConsent: writes denied unchanged', () => {
  writeConsent('denied')
  assert.equal(g.window!.localStorage.getItem(STORAGE_KEY), 'denied')
})

test('readConsent: legacy granted stays pending so the banner asks again', () => {
  g.window!.localStorage.setItem(STORAGE_KEY, 'granted')
  assert.equal(readConsent(), 'pending')
})

test('readConsent: granted-v2 is the current accept', () => {
  g.window!.localStorage.setItem(STORAGE_KEY, GRANTED_V2)
  assert.equal(readConsent(), 'granted')
})

test('writeConsent: no-op when window is undefined (SSR)', () => {
  g.window = undefined
  // Should not throw — the call site should be safe in any context
  assert.doesNotThrow(() => writeConsent('granted'))
})

test('writeConsent: silent when localStorage throws', () => {
  g.window = {
    localStorage: {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded')
      },
      removeItem: () => undefined,
      clear: () => undefined,
    },
  }
  // Must not throw to the caller — banner button handler needs to be safe
  assert.doesNotThrow(() => writeConsent('denied'))
})

// ─── hasOptOutSignal — DNT + GPC honoring (FTC §5 + CCPA §1798.135(b)) ───
// Sephora 2022 CCPA settlement ($1.2M, Cal AG) — declaring DNT/GPC honored
// without enforcing = FTC §5 deceptive practice. legal.en.ts:98 declares
// DNT honored; cookies.en.ts:340 declares GPC honored. These tests guard
// the implementation that fulfills those promises.

test('hasOptOutSignal: returns false when navigator undefined (SSR)', () => {
  setNavigator(undefined)
  assert.equal(hasOptOutSignal(), false)
})

test('hasOptOutSignal: returns true when GPC enabled', () => {
  g.navigator!.globalPrivacyControl = true
  assert.equal(hasOptOutSignal(), true)
})

test('hasOptOutSignal: returns true when DNT=1', () => {
  g.navigator!.doNotTrack = '1'
  assert.equal(hasOptOutSignal(), true)
})

test('hasOptOutSignal: returns false when neither signal active', () => {
  // beforeEach already sets neither — explicit assertion of the baseline
  assert.equal(hasOptOutSignal(), false)
})

test('readConsent: returns denied when GPC active (overrides stored granted)', () => {
  writeConsent('granted')
  g.navigator!.globalPrivacyControl = true
  // GPC is a CCPA-recognized opt-out signal — a previous Accept click does
  // not survive a later GPC activation. Cal Civ Code §1798.135(b).
  assert.equal(readConsent(), 'denied')
})

test('readConsent: returns denied when DNT=1 (overrides stored granted)', () => {
  writeConsent('granted')
  g.navigator!.doNotTrack = '1'
  // Privacy policy line 98 promises "We honor Do Not Track browser signals"
  // — this guard prevents silent regression that re-opens FTC §5 exposure.
  assert.equal(readConsent(), 'denied')
})
