// Visit source for the booking note and the GA4 purchase event.
//
// Captured once, on the first page view of a visit: referrer, utm_source /
// utm_medium / utm_campaign, gclid (needed to classify Google Ads after the
// landing URL is gone), landing path, and the capture date.
//
// Storage follows the existing analytics consent helper:
//   • granted (granted-v2, or the legacy analytics-only "granted") →
//     first-party cookie, 30 days, host-only
//   • anything else, including Decline and DNT/GPC → sessionStorage for
//     this visit only, and any previous cookie is removed
//
// UTM / gclid parsing reuses readUrlAttribution() in lib/utm.ts.

import { hasOptOutSignal, readConsent, STORAGE_KEY } from './analytics/consent.ts'
import { readUrlAttribution } from './utm.ts'

export const VISIT_SOURCE_COOKIE = 'cv_visit_source'
export const VISIT_SOURCE_MAX_AGE_SEC = 30 * 24 * 60 * 60

const SESSION_KEY = 'cv_visit_source'
const TTL_MS = VISIT_SOURCE_MAX_AGE_SEC * 1000

const AI_RE = /chatgpt|openai|perplexity|gemini|copilot|claude|deepseek|grok|meta\.ai/i

const SOCIAL_ROOTS = [
  'facebook.com',
  'fb.com',
  'fb.me',
  'instagram.com',
  'twitter.com',
  'x.com',
  't.co',
  'tiktok.com',
  'linkedin.com',
  'lnkd.in',
  'pinterest.com',
  'pin.it',
  'youtube.com',
  'youtu.be',
  'snapchat.com',
  'reddit.com',
  'whatsapp.com',
  'wa.me',
  'threads.net',
]

const SOCIAL_SOURCES = new Set([
  'facebook',
  'fb',
  'instagram',
  'ig',
  'twitter',
  'x',
  'tiktok',
  'linkedin',
  'pinterest',
  'youtube',
  'snapchat',
  'reddit',
  'whatsapp',
  'threads',
  'social',
  'meta',
])

export const HEARD_VIA = [
  { id: 'chatgpt', value: 'ChatGPT' },
  { id: 'gemini', value: 'Gemini' },
  { id: 'perplexity', value: 'Perplexity' },
  { id: 'copilot', value: 'Copilot' },
  { id: 'other_ai', value: 'Other AI' },
  { id: 'google_search', value: 'Google search' },
  { id: 'google_maps', value: 'Google Maps' },
  { id: 'tripadvisor', value: 'TripAdvisor' },
  { id: 'viator', value: 'Viator' },
  { id: 'instagram', value: 'Instagram' },
  { id: 'hotel', value: 'Hotel/concierge' },
  { id: 'friend', value: 'Friend/family' },
  { id: 'other', value: 'Other' },
] as const

export type HeardVia = (typeof HEARD_VIA)[number]['value']

export type TrafficClass =
  | 'AI'
  | 'Google Ads'
  | 'Google organic'
  | 'Bing'
  | 'Social'
  | 'Direct'
  | 'Other'

const TRAFFIC_CLASSES = new Set<TrafficClass>([
  'AI',
  'Google Ads',
  'Google organic',
  'Bing',
  'Social',
  'Direct',
  'Other',
])

export type VisitSource = {
  referrer: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  gclid?: string
  landing_page: string
  date: string
}

export type ClassifiedVisit = {
  traffic_class: TrafficClass
  ai_source?: string
}

export type BookingSourcePayload = {
  trafficClass?: TrafficClass
  aiSource?: string
  landingPage?: string
  heardVia?: string
}

export type VisitSignals = {
  referrer?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  gclid?: string
  landing_page?: string
}

function analyticsConsentGranted(): boolean {
  if (typeof window === 'undefined') return false
  if (hasOptOutSignal()) return false
  if (readConsent() === 'granted') return true
  // Legacy Accept stored "granted" and unlocked analytics_storage only.
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'granted'
  } catch {
    return false
  }
}

function hostname(raw: string | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`
    return new URL(withScheme).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return ''
  }
}

function hostIs(host: string, root: string): boolean {
  return host === root || host.endsWith(`.${root}`)
}

function isGoogleSearchHost(host: string): boolean {
  return /^google\.(com\.[a-z]{2}|co\.[a-z]{2}|com|[a-z]{2})$/i.test(host)
}

function indicatesCpc(value: string | undefined): boolean {
  if (!value) return false
  return /cpc|ppc/i.test(value)
}

function isGoogleOrganic(source: string | undefined, medium: string | undefined): boolean {
  if (!source || !/^google$/i.test(source)) return false
  if (!medium) return true
  return /organic/i.test(medium)
}

function isSocial(host: string, source: string | undefined, medium: string | undefined): boolean {
  if (host && SOCIAL_ROOTS.some(root => hostIs(host, root))) return true
  if (source && SOCIAL_SOURCES.has(source.toLowerCase())) return true
  if (medium && /^(social|social-media|social_media)$/i.test(medium)) return true
  return false
}

function isSelfHost(host: string): boolean {
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === 'casaventuras.com' ||
    host.endsWith('.casaventuras.com')
  )
}

/**
 * Domain that matched the AI list. Referrer match uses the hostname only,
 * so a Google search for "chatgpt" stays Google organic. UTM match uses
 * utm_source, utm_medium, and utm_campaign.
 */
function aiSourceOf(referrer: string, utms: Array<string | undefined>): string | undefined {
  const host = hostname(referrer)
  if (host && AI_RE.test(host)) return host
  for (const value of utms) {
    if (!value || !AI_RE.test(value)) continue
    const asHost = hostname(value)
    if (asHost && asHost.includes('.') && AI_RE.test(asHost)) return asHost
    const match = value.match(AI_RE)
    if (match) return match[0].toLowerCase()
  }
  return undefined
}

export function classifyVisit(input: VisitSignals | null | undefined): ClassifiedVisit | null {
  if (!input) return null
  const referrer = input.referrer?.trim() ?? ''
  const source = input.utm_source?.trim() || undefined
  const medium = input.utm_medium?.trim() || undefined
  const campaign = input.utm_campaign?.trim() || undefined
  const gclid = input.gclid?.trim() || undefined
  const host = hostname(referrer)

  const ai = aiSourceOf(referrer, [source, medium, campaign])
  if (ai) return { traffic_class: 'AI', ai_source: ai }

  if (gclid || indicatesCpc(source) || indicatesCpc(medium)) {
    return { traffic_class: 'Google Ads' }
  }

  if ((host && isGoogleSearchHost(host)) || isGoogleOrganic(source, medium)) {
    return { traffic_class: 'Google organic' }
  }

  if ((host && hostIs(host, 'bing.com')) || (source && /^bing$/i.test(source))) {
    return { traffic_class: 'Bing' }
  }

  if (isSocial(host, source, medium)) return { traffic_class: 'Social' }

  const tagged = Boolean(source || medium || campaign || gclid)
  if (!tagged && (!host || isSelfHost(host))) return { traffic_class: 'Direct' }

  return { traffic_class: 'Other' }
}

function canonicalClass(raw: string | undefined): TrafficClass | undefined {
  if (!raw) return undefined
  return TRAFFIC_CLASSES.has(raw as TrafficClass) ? (raw as TrafficClass) : undefined
}

export function canonicalHeardVia(raw: string | undefined): HeardVia | undefined {
  const trimmed = raw?.trim()
  if (!trimmed) return undefined
  return HEARD_VIA.find(option => option.value === trimmed)?.value
}

function sanitizeAi(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const value = raw.trim().toLowerCase()
  if (!value || value.length > 253) return undefined
  if (!/^[a-z0-9.-]+$/.test(value)) return undefined
  if (!AI_RE.test(value)) return undefined
  return value
}

function sanitizeLanding(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const value = raw.trim()
  if (!value.startsWith('/') || value.length > 300) return undefined
  if (value.includes('..') || /\s/.test(value)) return undefined
  if (!/^\/[A-Za-z0-9\-._~/%]*$/.test(value)) return undefined
  return value
}

export function formatBookingSourceNote(input?: BookingSourcePayload | null): string {
  if (!input) return ''
  const parts: string[] = []
  const trafficClass = canonicalClass(input.trafficClass)
  if (trafficClass) {
    const ai = trafficClass === 'AI' ? sanitizeAi(input.aiSource) : undefined
    parts.push(ai ? `Source: AI \u2013 ${ai}` : `Source: ${trafficClass}`)
  }
  const landing = sanitizeLanding(input.landingPage)
  if (landing) parts.push(`Landing: ${landing}`)
  const heard = canonicalHeardVia(input.heardVia)
  if (heard) parts.push(`Heard via: ${heard}`)
  return parts.join(' | ')
}

/** Keep the guest's existing note, then add the source line once. */
export function appendBookingSourceNote(
  existing: string | undefined,
  source?: BookingSourcePayload | null,
): string {
  const sourceNote = formatBookingSourceNote(source)
  if (!sourceNote) return existing ?? ''
  const base = existing?.trim() ?? ''
  if (!base) return sourceNote
  if (base.endsWith(sourceNote)) return base
  return `${base}\n${sourceNote}`
}

export function bookingSourceFromSignals(
  visit: VisitSignals | null | undefined,
  heardVia?: string,
): BookingSourcePayload | undefined {
  const classified = visit ? classifyVisit(visit) : null
  const heard = canonicalHeardVia(heardVia)
  const landing = sanitizeLanding(visit?.landing_page)
  if (!classified && !heard) return undefined
  return {
    ...(classified ? { trafficClass: classified.traffic_class } : {}),
    ...(classified?.ai_source ? { aiSource: classified.ai_source } : {}),
    ...(classified && landing ? { landingPage: landing } : {}),
    ...(heard ? { heardVia: heard } : {}),
  }
}

function parseStored(raw: string | null, now: Date): VisitSource | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<VisitSource>
    if (typeof value.landing_page !== 'string' || typeof value.date !== 'string') return null
    const captured = Date.parse(value.date)
    if (Number.isNaN(captured)) return null
    if (now.getTime() - captured > TTL_MS) return null
    if (captured - now.getTime() > 60_000) return null
    return {
      referrer: typeof value.referrer === 'string' ? value.referrer : '',
      landing_page: value.landing_page,
      date: value.date,
      ...(typeof value.utm_source === 'string' && value.utm_source
        ? { utm_source: value.utm_source }
        : {}),
      ...(typeof value.utm_medium === 'string' && value.utm_medium
        ? { utm_medium: value.utm_medium }
        : {}),
      ...(typeof value.utm_campaign === 'string' && value.utm_campaign
        ? { utm_campaign: value.utm_campaign }
        : {}),
      ...(typeof value.gclid === 'string' && value.gclid ? { gclid: value.gclid } : {}),
    }
  } catch {
    return null
  }
}

function readCookieRaw(): string | null {
  if (typeof document === 'undefined') return null
  try {
    if (typeof document.cookie !== 'string' || !document.cookie) return null
    const parts = document.cookie.split(';')
    for (const part of parts) {
      const eq = part.indexOf('=')
      if (eq < 0) continue
      if (part.slice(0, eq).trim() !== VISIT_SOURCE_COOKIE) continue
      const raw = part.slice(eq + 1).trim()
      try {
        return decodeURIComponent(raw)
      } catch {
        return raw
      }
    }
    return null
  } catch {
    return null
  }
}

function writeCookie(value: string): void {
  if (typeof document === 'undefined') return
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie =
      `${VISIT_SOURCE_COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${VISIT_SOURCE_MAX_AGE_SEC}; SameSite=Lax${secure}`
  } catch {
    /* document.cookie unavailable */
  }
}

export function clearStoredVisitCookie(): void {
  if (typeof document === 'undefined') return
  try {
    document.cookie = `${VISIT_SOURCE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
  } catch {
    /* document.cookie unavailable */
  }
}

function sessionGet(): string | null {
  try {
    return window.sessionStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }
}

function sessionSet(value: string): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, value)
  } catch {
    /* quota or blocked */
  }
}

function collect(now: Date): VisitSource | null {
  try {
    const href = window.location.href
    const tracked = readUrlAttribution(href)
    const referrer =
      typeof document !== 'undefined' && typeof document.referrer === 'string'
        ? document.referrer.slice(0, 512)
        : ''
    const visit: VisitSource = {
      referrer,
      landing_page: new URL(href).pathname,
      date: now.toISOString(),
    }
    if (tracked.utm_source) visit.utm_source = tracked.utm_source
    if (tracked.utm_medium) visit.utm_medium = tracked.utm_medium
    if (tracked.utm_campaign) visit.utm_campaign = tracked.utm_campaign
    if (tracked.gclid) visit.gclid = tracked.gclid
    return visit
  } catch {
    return null
  }
}

/**
 * Record the first page of this visit. Later page views in the same
 * session keep that record. A new session captures again and, when
 * analytics consent is granted, replaces the 30-day cookie.
 */
export function captureVisitSource(now = new Date()): void {
  if (typeof window === 'undefined') return
  const granted = analyticsConsentGranted()
  if (!granted) clearStoredVisitCookie()

  const session = parseStored(sessionGet(), now)
  if (session) {
    if (granted && !parseStored(readCookieRaw(), now)) writeCookie(JSON.stringify(session))
    return
  }

  const fresh = collect(now)
  if (!fresh) return
  const json = JSON.stringify(fresh)
  sessionSet(json)
  if (granted) writeCookie(json)
}

export function readVisitSource(now = new Date()): VisitSource | null {
  if (typeof window === 'undefined') return null
  const session = parseStored(sessionGet(), now)
  if (session) return session
  if (!analyticsConsentGranted()) return null
  return parseStored(readCookieRaw(), now)
}
