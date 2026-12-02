/**
 * CSRF defense wrapper for POST API routes (D-037).
 *
 * Thin layer over `same-origin-rules.ts`: reads the `Origin` header,
 * defers the allowlist decision to the pure helper, builds the 403
 * NextResponse on reject. NextResponse import is isolated here so the
 * pure rules can be unit-tested under `node --test` (which doesn't
 * resolve `next/server`).
 *
 * Caller pattern — insert at the TOP of POST handlers, BEFORE the
 * rate-limit guard so cross-origin attackers don't consume the
 * rate-limit quota:
 *
 *   export async function POST(req: NextRequest) {
 *     const csrfDeny = assertSameOrigin(req)
 *     if (csrfDeny) return csrfDeny
 *     // ... rest of the ladder (rate-limit, body parse, validation)
 *   }
 *
 * Threat model: public no-auth site, principal CSRF impact is resource
 * burn (rate-limit, Bokun quota, Resend cost).
 *
 * See `same-origin-rules.ts` for the decision logic and `same-origin-rules.test.ts`
 * for the threat-model coverage.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { isOriginAllowed } from './same-origin-rules.ts'

/**
 * Verify the request's `Origin` header is allowed.
 *
 * Returns:
 *   - `null` if allowed (Origin matches allowlist OR Origin absent) → caller continues
 *   - `NextResponse` 403 if Origin present and not in allowlist → caller returns this immediately
 *
 * Logs every reject via console.error with the offending origin so Cloudflare
 * Workers observability surfaces CSRF attempts (cf. logging style of D-033).
 */
export function assertSameOrigin(
  req: NextRequest,
  allowlist?: string[],
): NextResponse | null {
  const origin = req.headers.get('origin')
  if (isOriginAllowed(origin, allowlist)) return null

  console.error('[same-origin] cross-origin POST refused', { origin })
  return NextResponse.json(
    { ok: false, error: 'Cross-origin request refused (origin not allowed)' },
    { status: 403 },
  )
}
