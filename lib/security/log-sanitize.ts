/**
 * Sanitization helpers for structured console.error payloads (D-045).
 *
 * Two concerns hardcoded as pure helpers so the invariant is testable
 * (mirror D-046 `init.body NEVER leaks` pattern from bokunFetch) :
 *
 *   1. `truncateDetail(text, max=200)` — clamp upstream error bodies
 *      before logging. Upstream (Resend, Bokun) error responses may echo
 *      back our payload (email, phone, name, paymentToken in worst case).
 *      Truncating to 200 chars covers typical clean error JSON (~150 chars
 *      for Resend `{statusCode, name, message}`) without leaking a full
 *      booking JSON echo. Stan decision via AskUserQuestion : slice(200)
 *      over slice(500) for PII defense-in-depth.
 *
 *   2. `serializeErr(err)` — normalize the `err` slot in catch-handler
 *      logs to `{ name, message }`. Mirrors the ternary safety net used
 *      in D-044/D-046 catch logs : handles non-Error throws gracefully
 *      (e.g. `throw 'string'` or `throw 42`) without leaking the raw
 *      err which may carry verbose stack traces.
 *
 * Pure functions — no side effects, deterministic. Production callers
 * are the 3 route handlers harmonized by D-045 (contact, booking,
 * bokun/availability).
 */

/** Default max length for truncated upstream details — 200 chars, PII-safe. */
export const DETAIL_MAX_LEN = 200

/**
 * Truncate an upstream error body to limit potential PII exposure when
 * the response echoes back our payload. Returns the original string when
 * already within `max` chars, otherwise the first `max` chars.
 *
 * Defensive on non-string input : coerces via String() so callers can
 * pass `await res.text().catch(() => '')` results without checking type.
 */
export function truncateDetail(detail: unknown, max: number = DETAIL_MAX_LEN): string {
  const s = typeof detail === 'string' ? detail : String(detail ?? '')
  if (s.length <= max) return s
  return s.slice(0, max)
}

/**
 * Normalize a caught throw into the `{ name, message }` shape used in
 * structured logs. Handles three cases :
 *   - Error instance → `{ name: err.name, message: err.message }`
 *   - Non-Error throw (string, number, etc.) → `{ name: 'Unknown', message: String(err) }`
 *   - null/undefined → `{ name: 'Unknown', message: 'unknown' }`
 *
 * Pattern aligned with the ternary safety net in D-044 (route.ts:239)
 * and D-046 (client.ts:77).
 */
export function serializeErr(err: unknown): { name: string; message: string } {
  if (err instanceof Error) {
    return { name: err.name, message: err.message }
  }
  if (err === null || err === undefined) {
    return { name: 'Unknown', message: 'unknown' }
  }
  return { name: 'Unknown', message: String(err) }
}
