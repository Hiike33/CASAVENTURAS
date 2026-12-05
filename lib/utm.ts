// lib/utm.ts — garde la source du visiteur (UTM + gclid) 30 jours pour la joindre à la réservation Bokun.
// Consent: nothing is stored (and any previous capture is dropped) when the
// visitor refused or a DNT/GPC opt-out signal is present. A legacy
// analytics-only accept (`granted`) reads as pending, not denied, so capture
// still runs; only `denied` and the opt-out signals block it.
import { hasOptOutSignal, readConsent } from './analytics/consent.ts'

const KEY = 'cv_attribution'
const TTL_MS = 30 * 24 * 60 * 60 * 1000
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'] as const
export type Attribution = Partial<Record<(typeof PARAMS)[number], string>> & { landing_page?: string; captured_at?: number }

function attributionBlocked(): boolean {
  return hasOptOutSignal() || readConsent() === 'denied'
}

function dropStoredAttribution(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    /* indisponible */
  }
}

/** UTM + gclid present on `href`. Landing path is set only when one of those params exists. */
export function readUrlAttribution(href: string): Attribution {
  const url = new URL(href)
  const found: Attribution = {}
  for (const p of PARAMS) {
    const v = url.searchParams.get(p)
    if (v) found[p] = v
  }
  if (Object.keys(found).length === 0) return found
  found.landing_page = url.pathname
  return found
}

export function captureAttribution() {
  if (typeof window === 'undefined') return
  if (attributionBlocked()) {
    dropStoredAttribution()
    return
  }
  const found = readUrlAttribution(window.location.href)
  if (Object.keys(found).length === 0) return
  found.captured_at = Date.now()
  try {
    window.localStorage.setItem(KEY, JSON.stringify(found))
  } catch {
    /* indisponible */
  }
}

export function getAttribution(): Attribution {
  if (typeof window === 'undefined') return {}
  if (attributionBlocked()) {
    dropStoredAttribution()
    return {}
  }
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return {}
    const a = JSON.parse(raw) as Attribution
    if (!a.captured_at || Date.now() - a.captured_at > TTL_MS) return {}
    return a
  } catch {
    return {}
  }
}

export function attributionNote(): string {
  const a = getAttribution()
  if (!a.utm_source && !a.gclid) return ''
  return [
    a.utm_source && `src=${a.utm_source}`,
    a.utm_medium && `med=${a.utm_medium}`,
    a.utm_campaign && `cmp=${a.utm_campaign}`,
    a.gclid && 'gclid=yes',
  ]
    .filter(Boolean)
    .join(' ')
}
