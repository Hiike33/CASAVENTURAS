/**
 * Cookie consent state — pure helpers + localStorage shim.
 *
 * The site uses Google Consent Mode v2 (gtag('consent', 'default',
 * { analytics_storage: 'denied' })) so the GA tag loads but never sets
 * cookies until the user explicitly opts in via CookieConsentBanner.
 *
 * State machine :
 *   • 'pending' — first visit, no decision recorded; banner is shown
 *   • 'granted' — user clicked Accept; gtag('consent','update',granted)
 *   • 'denied'  — user clicked Decline; gtag stays denied; banner hidden
 *
 * Persistence : localStorage under STORAGE_KEY. We deliberately avoid
 * a 1st-party cookie because (a) GDPR is simpler with no cookies of
 * our own, (b) localStorage isn't sent on every request, lower overhead.
 *
 * The helpers are designed to be safe in SSR (where window is undefined):
 * read returns 'pending' on the server so the banner UI defers to the
 * client useEffect.
 */

export type ConsentState = 'pending' | 'granted' | 'denied'

export const STORAGE_KEY = 'cv-analytics-consent'

const VALID = new Set<ConsentState>(['pending', 'granted', 'denied'])

/**
 * Check browser opt-out signals : DNT (legacy) + GPC (CCPA-recognized).
 * SSR-safe — returns false when navigator is undefined.
 *
 * Precedent : Sephora 2022 CCPA settlement ($1.2M, Cal AG) — declaring
 * DNT/GPC honored without enforcing = FTC §5 deceptive practice.
 * legal.en.ts:98 promises DNT honored ; legal.en.ts:340 (cookies §6)
 * promises GPC honored as CCPA-recognized opt-out (Cal §1798.135(b)).
 */
export function hasOptOutSignal(): boolean {
  if (typeof navigator === 'undefined') return false
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean })
    .globalPrivacyControl === true
  const dnt = navigator.doNotTrack === '1'
  return gpc || dnt
}

/**
 * Read the persisted consent decision. Returns 'pending' on:
 *   • SSR (no window)
 *   • localStorage access denied (incognito strict mode, etc.)
 *   • absent or malformed value
 *
 * Opt-out signals (DNT/GPC) override any persisted decision — consent
 * can be withdrawn at any time per Cal §1798.135(b) ; a later GPC
 * activation invalidates a prior Accept click silently.
 */
export function readConsent(): ConsentState {
  if (typeof window === 'undefined') return 'pending'
  if (hasOptOutSignal()) return 'denied'
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw && VALID.has(raw as ConsentState) && raw !== 'pending') {
      return raw as ConsentState
    }
  } catch {
    // localStorage unavailable — treat as pending, ask again next visit
  }
  return 'pending'
}

/**
 * Persist a consent decision. No-op when window is unavailable or
 * localStorage throws (incognito quotas). Always callable from event
 * handlers without try/catch wrapping at the call site.
 */
export function writeConsent(state: 'granted' | 'denied'): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, state)
  } catch {
    // Silent — the banner will reappear next visit, acceptable degraded UX
  }
}

/**
 * Type-guarded parser used by tests and any defensive read path.
 * Pure, no side effects.
 */
export function parseConsentValue(raw: unknown): ConsentState {
  if (typeof raw !== 'string') return 'pending'
  return VALID.has(raw as ConsentState) ? (raw as ConsentState) : 'pending'
}
