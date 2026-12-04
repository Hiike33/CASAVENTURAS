import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { attributionNote, captureAttribution, getAttribution } from './utm.ts'

type MinimalStorage = {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
  removeItem(k: string): void
}

function makeMemoryStorage(opts?: { throwOnSet?: boolean }): MinimalStorage {
  const store = new Map<string, string>()
  return {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => {
      if (opts?.throwOnSet) throw new Error('quota')
      store.set(k, v)
    },
    removeItem: k => {
      store.delete(k)
    },
  }
}

type WindowStub = {
  localStorage: MinimalStorage
  location: { href: string }
}
type NavigatorStub = {
  globalPrivacyControl?: boolean
  doNotTrack?: string | null
}

const g = globalThis as unknown as {
  window?: WindowStub
  navigator?: NavigatorStub
}

function setNavigator(stub: NavigatorStub | undefined): void {
  Object.defineProperty(globalThis, 'navigator', {
    value: stub,
    configurable: true,
    writable: true,
  })
}

function install(href: string, storage: MinimalStorage): void {
  g.window = { localStorage: storage, location: { href } }
  setNavigator({})
}

beforeEach(() => {
  g.window = undefined
  setNavigator(undefined)
})

afterEach(() => {
  g.window = undefined
  setNavigator(undefined)
})

const LANDING =
  'https://casaventuras.com/en/tours/el-yunque?utm_source=google&utm_medium=cpc&utm_campaign=rainforest&utm_term=yunque&utm_content=ad1&gclid=abc123'

test('captureAttribution: no-op without window (SSR)', () => {
  assert.doesNotThrow(() => captureAttribution())
  assert.deepEqual(getAttribution(), {})
})

test('captureAttribution: stores UTM, gclid, landing path, and timestamp', () => {
  const storage = makeMemoryStorage()
  install(LANDING, storage)
  captureAttribution()
  const stored = getAttribution()
  assert.equal(stored.utm_source, 'google')
  assert.equal(stored.utm_medium, 'cpc')
  assert.equal(stored.utm_campaign, 'rainforest')
  assert.equal(stored.utm_term, 'yunque')
  assert.equal(stored.utm_content, 'ad1')
  assert.equal(stored.gclid, 'abc123')
  assert.equal(stored.landing_page, '/en/tours/el-yunque')
  assert.equal(typeof stored.captured_at, 'number')
})

test('captureAttribution: does not write when the URL has no attribution params', () => {
  const storage = makeMemoryStorage()
  install('https://casaventuras.com/en', storage)
  storage.setItem(
    'cv_attribution',
    JSON.stringify({ utm_source: 'keep', captured_at: Date.now() }),
  )
  captureAttribution()
  assert.equal(getAttribution().utm_source, 'keep')
})

test('captureAttribution: stores nothing and drops a previous capture when consent is denied', () => {
  const storage = makeMemoryStorage()
  install(LANDING, storage)
  storage.setItem('cv-analytics-consent', 'denied')
  storage.setItem(
    'cv_attribution',
    JSON.stringify({ utm_source: 'old', gclid: 'old', captured_at: Date.now() }),
  )
  captureAttribution()
  assert.equal(storage.getItem('cv_attribution'), null)
  assert.equal(attributionNote(), '')
})

test('captureAttribution: stores nothing when Do Not Track is set', () => {
  const storage = makeMemoryStorage()
  install(LANDING, storage)
  storage.setItem('cv-analytics-consent', 'granted')
  setNavigator({ doNotTrack: '1' })
  captureAttribution()
  assert.equal(storage.getItem('cv_attribution'), null)
})

test('captureAttribution: stores nothing when Global Privacy Control is set', () => {
  const storage = makeMemoryStorage()
  install(LANDING, storage)
  setNavigator({ globalPrivacyControl: true })
  captureAttribution()
  assert.equal(storage.getItem('cv_attribution'), null)
  assert.deepEqual(getAttribution(), {})
})

test('captureAttribution: a legacy analytics-only accept is not a refusal', () => {
  const storage = makeMemoryStorage()
  install(LANDING, storage)
  storage.setItem('cv-analytics-consent', 'granted')
  captureAttribution()
  assert.equal(getAttribution().utm_source, 'google')
})

test('captureAttribution: granted-v2 still stores', () => {
  const storage = makeMemoryStorage()
  install(LANDING, storage)
  storage.setItem('cv-analytics-consent', 'granted-v2')
  captureAttribution()
  assert.equal(getAttribution().gclid, 'abc123')
})

test('captureAttribution: stores while consent is still pending', () => {
  const storage = makeMemoryStorage()
  install(LANDING, storage)
  captureAttribution()
  assert.equal(getAttribution().utm_source, 'google')
})

test('captureAttribution: swallows localStorage failures', () => {
  const storage = makeMemoryStorage({ throwOnSet: true })
  install(LANDING, storage)
  assert.doesNotThrow(() => captureAttribution())
  assert.deepEqual(getAttribution(), {})
})

test('getAttribution: returns {} when the capture is older than 30 days', () => {
  const storage = makeMemoryStorage()
  install('https://casaventuras.com/en', storage)
  storage.setItem(
    'cv_attribution',
    JSON.stringify({
      utm_source: 'google',
      captured_at: Date.now() - 31 * 24 * 60 * 60 * 1000,
    }),
  )
  assert.deepEqual(getAttribution(), {})
})

test('getAttribution: returns {} for malformed JSON', () => {
  const storage = makeMemoryStorage()
  install('https://casaventuras.com/en', storage)
  storage.setItem('cv_attribution', '{')
  assert.deepEqual(getAttribution(), {})
})

test('getAttribution: drops a stored capture once the visitor has refused', () => {
  const storage = makeMemoryStorage()
  install('https://casaventuras.com/en', storage)
  storage.setItem(
    'cv_attribution',
    JSON.stringify({ utm_source: 'google', gclid: 'abc', captured_at: Date.now() }),
  )
  storage.setItem('cv-analytics-consent', 'denied')
  assert.deepEqual(getAttribution(), {})
  assert.equal(storage.getItem('cv_attribution'), null)
})

test('attributionNote: formats source, medium, campaign, and a gclid flag', () => {
  const storage = makeMemoryStorage()
  install(LANDING, storage)
  captureAttribution()
  assert.equal(attributionNote(), 'src=google med=cpc cmp=rainforest gclid=yes')
})

test('attributionNote: empty without utm_source and gclid', () => {
  const storage = makeMemoryStorage()
  install('https://casaventuras.com/en?utm_medium=cpc', storage)
  captureAttribution()
  assert.equal(attributionNote(), '')
})

test('attributionNote: gclid alone is enough', () => {
  const storage = makeMemoryStorage()
  install('https://casaventuras.com/fr?gclid=click', storage)
  captureAttribution()
  assert.equal(attributionNote(), 'gclid=yes')
})
