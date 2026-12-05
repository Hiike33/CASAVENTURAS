import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  HEARD_VIA,
  VISIT_SOURCE_COOKIE,
  VISIT_SOURCE_MAX_AGE_SEC,
  appendBookingSourceNote,
  bookingSourceFromSignals,
  canonicalHeardVia,
  captureVisitSource,
  classifyVisit,
  clearStoredVisitCookie,
  formatBookingSourceNote,
  readVisitSource,
} from './booking-source.ts'

const here = dirname(fileURLToPath(import.meta.url))
const project = resolve(here, '..')
const NOW = new Date('2026-12-05T15:00:00.000Z')
const DAY_MS = 24 * 60 * 60 * 1000

type MemoryStorage = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
  clear(): void
}

function makeMemoryStorage(opts?: { throwOnSet?: boolean }): MemoryStorage {
  const store = new Map<string, string>()
  return {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => {
      if (opts?.throwOnSet) throw new Error('quota')
      store.set(key, value)
    },
    removeItem: key => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
  }
}

type DocStub = {
  referrer: string
  writes: string[]
  cookie: string
}

function createDocument(referrer: string): DocStub {
  const jar = new Map<string, string>()
  const writes: string[] = []
  return {
    referrer,
    writes,
    get cookie() {
      return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ')
    },
    set cookie(value: string) {
      writes.push(value)
      const pair = value.split(';')[0] ?? ''
      const eq = pair.indexOf('=')
      if (eq < 0) return
      const name = pair.slice(0, eq).trim()
      const raw = pair.slice(eq + 1)
      const maxAge = /(?:^|;)\s*Max-Age=(-?\d+)/i.exec(value)
      if (maxAge && Number(maxAge[1]) <= 0) jar.delete(name)
      else jar.set(name, raw)
    },
  }
}

type Env = {
  local: MemoryStorage
  session: MemoryStorage
  doc: DocStub
  location: { href: string; protocol: string }
}

const g = globalThis as unknown as {
  window?: unknown
  document?: DocStub
  navigator?: { doNotTrack?: string | null; globalPrivacyControl?: boolean }
}

function setGlobal(name: 'window' | 'document' | 'navigator', value: unknown): void {
  Object.defineProperty(globalThis, name, {
    value,
    configurable: true,
    writable: true,
  })
}

function install(opts: {
  href: string
  referrer?: string
  consent?: 'granted-v2' | 'granted' | 'denied'
  dnt?: string | null
  gpc?: boolean
  throwOnSessionSet?: boolean
}): Env {
  const local = makeMemoryStorage()
  const session = makeMemoryStorage({ throwOnSet: opts.throwOnSessionSet })
  if (opts.consent) local.setItem('cv-analytics-consent', opts.consent)
  const location = {
    href: opts.href,
    protocol: opts.href.startsWith('https:') ? 'https:' : 'http:',
  }
  const doc = createDocument(opts.referrer ?? '')
  setGlobal('window', { localStorage: local, sessionStorage: session, location })
  setGlobal('document', doc)
  setGlobal('navigator', {
    doNotTrack: opts.dnt ?? null,
    globalPrivacyControl: opts.gpc === true,
  })
  return { local, session, doc, location }
}

function longLived(writes: string[]): string | undefined {
  return writes.find(write => write.includes(`Max-Age=${VISIT_SOURCE_MAX_AGE_SEC}`))
}

beforeEach(() => {
  setGlobal('window', undefined)
  setGlobal('document', undefined)
  setGlobal('navigator', undefined)
})

afterEach(() => {
  setGlobal('window', undefined)
  setGlobal('document', undefined)
  setGlobal('navigator', undefined)
})

// ─── Classifier ────────────────────────────────────────────────────────────

const AI_REFERRERS: Array<[string, string]> = [
  ['https://chatgpt.com/share/1', 'chatgpt.com'],
  ['https://www.chatgpt.com/', 'chatgpt.com'],
  ['https://chat.openai.com/c/abc', 'chat.openai.com'],
  ['https://www.perplexity.ai/search', 'perplexity.ai'],
  ['https://gemini.google.com/app', 'gemini.google.com'],
  ['https://copilot.microsoft.com/', 'copilot.microsoft.com'],
  ['https://claude.ai/chat', 'claude.ai'],
  ['https://chat.deepseek.com/', 'chat.deepseek.com'],
  ['https://grok.com/', 'grok.com'],
  ['https://www.meta.ai/', 'meta.ai'],
]

for (const [referrer, domain] of AI_REFERRERS) {
  test(`classify: referrer ${domain} is AI and keeps that domain`, () => {
    const out = classifyVisit({ referrer })
    assert.equal(out?.traffic_class, 'AI')
    assert.equal(out?.ai_source, domain)
  })
}

test('classify: utm_source, utm_medium, and utm_campaign can mark AI', () => {
  assert.deepEqual(classifyVisit({ utm_source: 'chatgpt' }), {
    traffic_class: 'AI',
    ai_source: 'chatgpt',
  })
  assert.deepEqual(classifyVisit({ utm_medium: 'Perplexity' }), {
    traffic_class: 'AI',
    ai_source: 'perplexity',
  })
  assert.deepEqual(classifyVisit({ utm_campaign: 'summer-grok' }), {
    traffic_class: 'AI',
    ai_source: 'grok',
  })
  assert.deepEqual(classifyVisit({ utm_source: 'https://claude.ai/new' }), {
    traffic_class: 'AI',
    ai_source: 'claude.ai',
  })
})

test('classify: AI wins over gclid and cpc', () => {
  const out = classifyVisit({
    referrer: 'https://chatgpt.com/share/1',
    gclid: 'abc',
    utm_medium: 'cpc',
    utm_source: 'google',
  })
  assert.equal(out?.traffic_class, 'AI')
  assert.equal(out?.ai_source, 'chatgpt.com')
})

test('classify: a Google search that mentions chatgpt stays Google organic', () => {
  const out = classifyVisit({
    referrer: 'https://www.google.com/search?q=chatgpt+puerto+rico',
  })
  assert.equal(out?.traffic_class, 'Google organic')
  assert.equal(out?.ai_source, undefined)
})

test('classify: gclid or a cpc/ppc marker is Google Ads', () => {
  assert.equal(classifyVisit({ gclid: 'abc123' })?.traffic_class, 'Google Ads')
  assert.equal(
    classifyVisit({ utm_source: 'google', utm_medium: 'cpc' })?.traffic_class,
    'Google Ads',
  )
  assert.equal(classifyVisit({ utm_source: 'cpc' })?.traffic_class, 'Google Ads')
  assert.equal(classifyVisit({ utm_medium: 'PPC' })?.traffic_class, 'Google Ads')
  assert.equal(classifyVisit({ gclid: '   ', referrer: '' })?.traffic_class, 'Direct')
})

test('classify: cpc is Google Ads before Bing or Social', () => {
  assert.equal(
    classifyVisit({ referrer: 'https://www.bing.com/search?q=yunque', utm_medium: 'cpc' })
      ?.traffic_class,
    'Google Ads',
  )
  assert.equal(
    classifyVisit({ utm_source: 'instagram', utm_medium: 'cpc' })?.traffic_class,
    'Google Ads',
  )
})

test('classify: Google search hosts and google/organic utm are Google organic', () => {
  assert.equal(
    classifyVisit({ referrer: 'https://www.google.fr/search?q=yunque' })?.traffic_class,
    'Google organic',
  )
  assert.equal(
    classifyVisit({ referrer: 'https://www.google.co.uk/' })?.traffic_class,
    'Google organic',
  )
  assert.equal(
    classifyVisit({ referrer: 'https://www.google.com.pr/search' })?.traffic_class,
    'Google organic',
  )
  assert.equal(
    classifyVisit({ utm_source: 'google', utm_medium: 'organic' })?.traffic_class,
    'Google organic',
  )
  assert.equal(classifyVisit({ utm_source: 'Google' })?.traffic_class, 'Google organic')
  assert.equal(
    classifyVisit({ referrer: 'https://maps.google.com/maps' })?.traffic_class,
    'Other',
  )
})

test('classify: Bing referrer or utm_source=bing', () => {
  assert.equal(
    classifyVisit({ referrer: 'https://www.bing.com/search?q=salsa' })?.traffic_class,
    'Bing',
  )
  assert.equal(classifyVisit({ utm_source: 'bing' })?.traffic_class, 'Bing')
})

test('classify: social referrers and social utm', () => {
  assert.equal(
    classifyVisit({ referrer: 'https://l.facebook.com/l.php?u=https%3A%2F%2Fcasaventuras.com' })
      ?.traffic_class,
    'Social',
  )
  assert.equal(
    classifyVisit({ referrer: 'https://www.instagram.com/p/abc' })?.traffic_class,
    'Social',
  )
  assert.equal(classifyVisit({ referrer: 'https://t.co/abc' })?.traffic_class, 'Social')
  assert.equal(classifyVisit({ utm_source: 'instagram' })?.traffic_class, 'Social')
  assert.equal(
    classifyVisit({ utm_source: 'newsletter', utm_medium: 'social' })?.traffic_class,
    'Social',
  )
})

test('classify: empty and same-site referrers are Direct', () => {
  assert.equal(classifyVisit({})?.traffic_class, 'Direct')
  assert.equal(classifyVisit({ referrer: '' })?.traffic_class, 'Direct')
  assert.equal(
    classifyVisit({ referrer: 'https://www.casaventuras.com/fr/tours/el-yunque' })?.traffic_class,
    'Direct',
  )
})

test('classify: unmatched referrers are Other', () => {
  assert.equal(
    classifyVisit({ referrer: 'https://www.tripadvisor.com/Attraction' })?.traffic_class,
    'Other',
  )
  assert.equal(classifyVisit({ referrer: 'https://www.viator.com/tours' })?.traffic_class, 'Other')
  assert.equal(classifyVisit({ referrer: 'https://duckduckgo.com/' })?.traffic_class, 'Other')
  assert.equal(
    classifyVisit({ utm_source: 'newsletter', utm_medium: 'email' })?.traffic_class,
    'Other',
  )
})

test('classify: null input is not a visit', () => {
  assert.equal(classifyVisit(null), null)
  assert.equal(classifyVisit(undefined), null)
})

// ─── Note ──────────────────────────────────────────────────────────────────

test('formatBookingSourceNote: AI example line', () => {
  const note = formatBookingSourceNote({
    trafficClass: 'AI',
    aiSource: 'chatgpt.com',
    landingPage: '/el-yunque-tour-for-cruise-passengers',
    heardVia: 'ChatGPT',
  })
  assert.equal(
    note,
    'Source: AI \u2013 chatgpt.com | Landing: /el-yunque-tour-for-cruise-passengers | Heard via: ChatGPT',
  )
})

test('formatBookingSourceNote: omits a blank heard-via and rejects values outside the list', () => {
  assert.equal(
    formatBookingSourceNote({ trafficClass: 'Direct', landingPage: '/en' }),
    'Source: Direct | Landing: /en',
  )
  assert.equal(canonicalHeardVia(''), undefined)
  assert.equal(canonicalHeardVia('Ami / famille'), undefined)
  assert.equal(
    formatBookingSourceNote({
      trafficClass: 'Social',
      landingPage: '/fr',
      heardVia: '<script>',
    }),
    'Source: Social | Landing: /fr',
  )
})

test('appendBookingSourceNote: keeps the existing note and does not repeat the source line', () => {
  const line = 'Source: Direct | Landing: /en'
  assert.equal(
    appendBookingSourceNote(`Window seat\n${line}`, {
      trafficClass: 'Direct',
      landingPage: '/en',
    }),
    `Window seat\n${line}`,
  )
  assert.equal(
    appendBookingSourceNote('Anniversary', {
      trafficClass: 'Bing',
      landingPage: '/en/tours/salsa',
      heardVia: 'Friend/family',
    }),
    'Anniversary\nSource: Bing | Landing: /en/tours/salsa | Heard via: Friend/family',
  )
})

test('bookingSourceFromSignals: heard-via without a visit, and drops an unknown answer', () => {
  assert.deepEqual(bookingSourceFromSignals(null, 'ChatGPT'), { heardVia: 'ChatGPT' })
  assert.equal(bookingSourceFromSignals(null, ''), undefined)
  assert.deepEqual(
    bookingSourceFromSignals(
      { referrer: 'https://chatgpt.com/', landing_page: '/en/tours/el-yunque' },
      'not-a-choice',
    ),
    {
      trafficClass: 'AI',
      aiSource: 'chatgpt.com',
      landingPage: '/en/tours/el-yunque',
    },
  )
})

// ─── Capture ───────────────────────────────────────────────────────────────

const LANDING =
  'https://casaventuras.com/en/tours/el-yunque?utm_source=chatgpt&utm_medium=referral&utm_campaign=summer&utm_term=ignored&gclid=abc'

test('captureVisitSource: no-op without window', () => {
  assert.doesNotThrow(() => captureVisitSource())
  assert.equal(readVisitSource(), null)
})

test('captureVisitSource: granted consent stores a 30-day host-only cookie and session', () => {
  const env = install({
    href: LANDING,
    referrer: 'https://www.chatgpt.com/share/abc',
    consent: 'granted-v2',
  })
  captureVisitSource(NOW)
  const stored = readVisitSource(NOW)
  assert.equal(stored?.referrer, 'https://www.chatgpt.com/share/abc')
  assert.equal(stored?.utm_source, 'chatgpt')
  assert.equal(stored?.utm_medium, 'referral')
  assert.equal(stored?.utm_campaign, 'summer')
  assert.equal(stored?.gclid, 'abc')
  assert.equal((stored as { utm_term?: string }).utm_term, undefined)
  assert.equal(stored?.landing_page, '/en/tours/el-yunque')
  assert.equal(stored?.date, NOW.toISOString())

  const write = longLived(env.doc.writes)
  assert.ok(write, 'expected a 30-day cookie write')
  assert.match(write, new RegExp(`^${VISIT_SOURCE_COOKIE}=`))
  assert.match(write, /Path=\//)
  assert.match(write, /SameSite=Lax/)
  assert.match(write, /Secure/)
  assert.doesNotMatch(write, /Domain=/)
  assert.equal(VISIT_SOURCE_MAX_AGE_SEC, 30 * DAY_MS / 1000)
  assert.equal(env.session.getItem(VISIT_SOURCE_COOKIE) !== null, true)
})

test('captureVisitSource: http does not mark the cookie Secure', () => {
  const env = install({
    href: 'http://localhost:3000/en',
    referrer: '',
    consent: 'granted-v2',
  })
  captureVisitSource(NOW)
  const write = longLived(env.doc.writes)
  assert.ok(write)
  assert.doesNotMatch(write, /Secure/)
})

test('captureVisitSource: legacy analytics accept still allows the cookie', () => {
  const env = install({
    href: 'https://casaventuras.com/en',
    referrer: 'https://www.google.com/search?q=el+yunque',
    consent: 'granted',
  })
  captureVisitSource(NOW)
  assert.ok(longLived(env.doc.writes))
  assert.equal(readVisitSource(NOW)?.landing_page, '/en')
  assert.equal(classifyVisit(readVisitSource(NOW) ?? {})?.traffic_class, 'Google organic')
})

test('captureVisitSource: pending consent uses sessionStorage and does not keep a cookie', () => {
  const env = install({
    href: LANDING,
    referrer: 'https://chatgpt.com/',
  })
  env.doc.cookie = `${VISIT_SOURCE_COOKIE}=stale; Path=/; Max-Age=999`
  captureVisitSource(NOW)
  assert.equal(longLived(env.doc.writes), undefined)
  assert.equal(env.doc.cookie.includes(VISIT_SOURCE_COOKIE), false)
  const stored = readVisitSource(NOW)
  assert.equal(stored?.utm_source, 'chatgpt')
  assert.equal(stored?.landing_page, '/en/tours/el-yunque')
  assert.equal(classifyVisit(stored)?.traffic_class, 'AI')
})

test('captureVisitSource: denied and DNT/GPC do not set the cookie', () => {
  const denied = install({
    href: 'https://casaventuras.com/en',
    referrer: '',
    consent: 'denied',
  })
  captureVisitSource(NOW)
  assert.equal(longLived(denied.doc.writes), undefined)
  assert.equal(readVisitSource(NOW)?.landing_page, '/en')

  const dnt = install({
    href: 'https://casaventuras.com/fr',
    referrer: 'https://www.bing.com/',
    consent: 'granted-v2',
    dnt: '1',
  })
  captureVisitSource(NOW)
  assert.equal(longLived(dnt.doc.writes), undefined)
  assert.equal(readVisitSource(NOW)?.landing_page, '/fr')

  const gpc = install({
    href: 'https://casaventuras.com/es',
    referrer: '',
    consent: 'granted-v2',
    gpc: true,
  })
  captureVisitSource(NOW)
  assert.equal(longLived(gpc.doc.writes), undefined)
})

test('captureVisitSource: a later page in the same visit does not replace the first page', () => {
  const env = install({
    href: LANDING,
    referrer: 'https://chatgpt.com/share/1',
    consent: 'granted-v2',
  })
  captureVisitSource(NOW)
  env.location.href = 'https://casaventuras.com/en/checkout'
  env.doc.referrer = 'https://casaventuras.com/en/tours/el-yunque'
  captureVisitSource(NOW)
  const stored = readVisitSource(NOW)
  assert.equal(stored?.referrer, 'https://chatgpt.com/share/1')
  assert.equal(stored?.landing_page, '/en/tours/el-yunque')
  assert.equal(stored?.gclid, 'abc')
  assert.equal(classifyVisit(stored)?.traffic_class, 'AI')
})

test('captureVisitSource: accepting consent promotes the session record without recapturing', () => {
  const env = install({
    href: LANDING,
    referrer: 'https://chatgpt.com/share/1',
  })
  captureVisitSource(NOW)
  env.local.setItem('cv-analytics-consent', 'granted-v2')
  env.location.href = 'https://casaventuras.com/en/other'
  env.doc.referrer = 'https://example.com/'
  captureVisitSource(NOW)
  const stored = readVisitSource(NOW)
  assert.equal(stored?.referrer, 'https://chatgpt.com/share/1')
  assert.equal(stored?.landing_page, '/en/tours/el-yunque')
  assert.ok(longLived(env.doc.writes))
})

test('captureVisitSource: a new visit replaces the stored source', () => {
  const env = install({
    href: LANDING,
    referrer: 'https://chatgpt.com/',
    consent: 'granted-v2',
  })
  captureVisitSource(NOW)
  env.session.clear()
  env.location.href = 'https://casaventuras.com/fr'
  env.doc.referrer = 'https://www.bing.com/search?q=salsa'
  captureVisitSource(NOW)
  const stored = readVisitSource(NOW)
  assert.equal(stored?.referrer, 'https://www.bing.com/search?q=salsa')
  assert.equal(stored?.landing_page, '/fr')
  assert.equal(classifyVisit(stored)?.traffic_class, 'Bing')
})

test('captureVisitSource: the 30-day cookie is readable after the session is gone', () => {
  const env = install({
    href: 'https://casaventuras.com/en/tours/salsa',
    referrer: 'https://www.google.com/search?q=salsa',
    consent: 'granted-v2',
  })
  captureVisitSource(NOW)
  env.session.clear()
  assert.equal(readVisitSource(NOW)?.landing_page, '/en/tours/salsa')
})

test('readVisitSource: ignores the cookie unless analytics consent is granted', () => {
  const env = install({
    href: 'https://casaventuras.com/en',
    referrer: '',
    consent: 'granted-v2',
  })
  captureVisitSource(NOW)
  env.session.clear()
  env.local.removeItem('cv-analytics-consent')
  assert.equal(readVisitSource(NOW), null)
})

test('captureVisitSource: drops a cookie once consent is denied and keeps the session', () => {
  const env = install({
    href: 'https://casaventuras.com/en',
    referrer: 'https://claude.ai/',
    consent: 'granted-v2',
  })
  captureVisitSource(NOW)
  assert.ok(longLived(env.doc.writes))
  env.local.setItem('cv-analytics-consent', 'denied')
  clearStoredVisitCookie()
  assert.equal(env.doc.cookie.includes(`${VISIT_SOURCE_COOKIE}=`), false)
  assert.equal(readVisitSource(NOW)?.referrer, 'https://claude.ai/')
})

test('captureVisitSource: a record older than 30 days is recaptured', () => {
  const env = install({
    href: 'https://casaventuras.com/en',
    referrer: 'https://old.example/',
    consent: 'granted-v2',
  })
  const old = new Date(NOW.getTime() - 31 * DAY_MS)
  captureVisitSource(old)
  assert.equal(readVisitSource(NOW), null)
  env.location.href = 'https://casaventuras.com/es'
  env.doc.referrer = ''
  captureVisitSource(NOW)
  assert.equal(readVisitSource(NOW)?.landing_page, '/es')
  assert.equal(readVisitSource(NOW)?.date, NOW.toISOString())
})

test('captureVisitSource: swallows storage failures and still writes the cookie when granted', () => {
  const env = install({
    href: 'https://casaventuras.com/en',
    referrer: '',
    consent: 'granted-v2',
    throwOnSessionSet: true,
  })
  assert.doesNotThrow(() => captureVisitSource(NOW))
  assert.ok(longLived(env.doc.writes))
  assert.equal(readVisitSource(NOW)?.landing_page, '/en')
})

test('captureVisitSource: direct visit with no campaign params is still stored', () => {
  install({
    href: 'https://casaventuras.com/en',
    referrer: '',
    consent: 'granted-v2',
  })
  captureVisitSource(NOW)
  const stored = readVisitSource(NOW)
  assert.equal(stored?.referrer, '')
  assert.equal(stored?.utm_source, undefined)
  assert.equal(stored?.landing_page, '/en')
  assert.equal(classifyVisit(stored)?.traffic_class, 'Direct')
})

// ─── i18n + checkout wiring ────────────────────────────────────────────────

test('heard-via options exist in EN, ES, and FR and the select is optional', () => {
  const bundles = ['en', 'es', 'fr'].map(locale => {
    const messages = JSON.parse(readFileSync(resolve(project, 'messages', `${locale}.json`), 'utf8'))
    return messages.CheckoutPanel as {
      heardVia: string
      heardViaPlaceholder: string
      heardViaOptions: Record<string, string>
    }
  })
  const [en, es, fr] = bundles
  assert.match(en.heardVia, /How did you hear about us\?/)
  assert.match(en.heardVia, /optional/i)
  assert.notEqual(es.heardVia, en.heardVia)
  assert.notEqual(fr.heardVia, en.heardVia)
  assert.notEqual(es.heardViaOptions.other_ai, en.heardViaOptions.other_ai)
  assert.notEqual(fr.heardViaOptions.friend, en.heardViaOptions.friend)
  assert.notEqual(es.heardViaOptions.google_search, en.heardViaOptions.google_search)
  for (const bundle of bundles) {
    assert.ok(bundle.heardViaPlaceholder.length > 0)
    for (const option of HEARD_VIA) {
      assert.ok(bundle.heardViaOptions[option.id]?.length > 0, option.id)
    }
  }
  assert.equal(en.heardViaOptions.chatgpt, 'ChatGPT')
  assert.equal(en.heardViaOptions.hotel, 'Hotel/concierge')
  assert.equal(en.heardViaOptions.friend, 'Friend/family')

  const panel = readFileSync(resolve(project, 'components', 'CheckoutPanel.tsx'), 'utf8')
  const heardAt = panel.indexOf('id="cp-heard-via"')
  assert.ok(heardAt > 0)
  const selectStart = panel.lastIndexOf('<select', heardAt)
  const selectEnd = panel.indexOf('</select>', heardAt)
  const select = panel.slice(selectStart, selectEnd)
  assert.equal(select.includes('required'), false)
  assert.match(panel, /trafficClass: bookingSource\?\.trafficClass/)
  assert.match(panel, /aiSource: bookingSource\?\.aiSource/)
  assert.match(panel, /heardVia: bookingSource\?\.heardVia/)
})
