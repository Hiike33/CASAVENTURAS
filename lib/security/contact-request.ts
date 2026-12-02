/**
 * Validation & sanitization helpers for the /api/contact POST body.
 *
 * Strategy : layered defense.
 *   1. Body-size cap     (route-level, before JSON.parse)
 *   2. Shape validation  (validateContactRequestBody)
 *   3. Header sanitization for fields that flow into the Resend email
 *      envelope (`reply_to`, `subject`) — prevents RFC 5322 header injection
 *      via \r\n, even though Resend likely sanitizes too (defense in depth).
 *
 * The route stays free of business logic about what counts as a valid email
 * or which characters break a header — that knowledge lives here, testable
 * in isolation without spinning up Next.js runtime.
 */

export const MAX_BODY_BYTES = 10 * 1024 // 10 KB — generous for ~500-word messages
export const MAX_NAME_LEN = 100
export const MAX_EMAIL_LEN = 254 // RFC 5321 limit
export const MAX_MESSAGE_LEN = 5_000
const MAX_TOUR_LEN = 50
export const MAX_SUBJECT_PART_LEN = 100

export type ContactRequestBody = {
  firstName: string
  lastName?: string
  email: string
  tour?: string
  message: string
  /**
   * GDPR Art 7 explicit consent — must be literal `true`. Defense in depth
   * against DevTools tampering of the client checkbox. Audit /audit-privacy-policy
   * 2026-05-29 Fix #5.
   */
  privacyConsent: boolean
  /** Honeypot field — must stay empty for real submissions. See lib/security/honeypot.ts. */
  website?: string
}

// RFC 5322 simplified — accepts common local-part chars, requires a dot in
// the domain. Crucially rejects control chars and header separators (\r, \n,
// `,`, `;`, `<`, `>`, space, tab) so a passing email is safe to inline into
// a header without further escaping.
const EMAIL_RE = /^[A-Za-z0-9._%+\-!#$%&'*/=?^`{|}~]+@[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/

export function isValidEmail(email: string): boolean {
  if (typeof email !== 'string') return false
  if (email.length === 0 || email.length > MAX_EMAIL_LEN) return false
  // Belt-and-braces : the regex already rejects control chars, but an
  // explicit check makes the intent unmistakable to future readers.
  if (/[\r\n\t<>,;]/.test(email)) return false
  return EMAIL_RE.test(email)
}

/**
 * Returns null on success, or a short human-readable error string on failure.
 * Mirrors the style of `validatePromoRequestBody` (lib/bokun/promo-request.ts).
 * The honeypot field is tolerated in the shape — the route checks honeypot
 * BEFORE validation so a bot reaches silent-drop, not a 400.
 */
export function validateContactRequestBody(b: unknown): string | null {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return 'body must be a JSON object'
  const x = b as Partial<ContactRequestBody> & Record<string, unknown>

  if (typeof x.firstName !== 'string' || x.firstName.trim().length === 0) {
    return 'firstName required'
  }
  if (x.firstName.length > MAX_NAME_LEN) return 'firstName too long'

  if (x.lastName !== undefined) {
    if (typeof x.lastName !== 'string') return 'lastName invalid'
    if (x.lastName.length > MAX_NAME_LEN) return 'lastName invalid'
  }

  if (typeof x.email !== 'string' || !isValidEmail(x.email)) {
    return 'email required (valid format)'
  }
  // Length check is also in isValidEmail; keep explicit message for clarity.
  if (x.email.length > MAX_EMAIL_LEN) return 'email too long'

  if (typeof x.message !== 'string' || x.message.trim().length === 0) {
    return 'message required'
  }
  if (x.message.length > MAX_MESSAGE_LEN) return 'message too long'

  if (x.tour !== undefined) {
    if (typeof x.tour !== 'string') return 'tour invalid'
    if (x.tour.length > MAX_TOUR_LEN) return 'tour too long'
  }

  // GDPR Art 7 — explicit affirmative consent must be literal true (boolean,
  // not truthy string). Defense in depth : the client checkbox cannot be
  // bypassed via DevTools editing of the request body.
  if (x.privacyConsent !== true) {
    return 'privacyConsent required (must be literal true, GDPR Art 7)'
  }

  return null
}

/**
 * Defense in depth before inlining into a header value. The validator above
 * already rejects emails with control chars / separators, so this throw is
 * an assertion failure (a bug) rather than user-facing error. The route
 * never reaches here without prior validation.
 */
export function sanitizeEmailForHeader(email: string): string {
  if (/[\r\n\t<>,;]/.test(email)) {
    throw new Error('email contains characters unsafe for header injection')
  }
  return email.trim()
}

/**
 * For free-form fields (firstName, lastName) that flow into the email
 * Subject header: strip CR/LF (header smuggling) and cap length so the
 * subject line stays reasonable even if a caller bypasses validation.
 */
export function sanitizeSubjectPart(s: string): string {
  return s.replace(/[\r\n]/g, ' ').slice(0, MAX_SUBJECT_PART_LEN).trim()
}
