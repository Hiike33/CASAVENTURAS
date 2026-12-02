/**
 * Shared in-memory rate limiter for public POST endpoints.
 *
 * Previously defined inline in `lib/bokun/promo-request.ts:42-69`; extracted
 * here so `/api/contact` can reuse the exact same singleton without coupling
 * security concerns to Bokun. `lib/bokun/promo-request.ts` re-exports these
 * symbols for back-compat with existing imports/tests.
 *
 * Limitations (known, intentional):
 *   - In-memory: each Next.js / Cloudflare Worker isolate has its own Map,
 *     so the effective limit is RATE_LIMIT_MAX × isolate_count. Acceptable
 *     for a small marketing site; future scale would need DO / KV / Redis.
 *
 * clientIp() priority (D-033, 2026-05-27):
 *   1. cf-connecting-ip — Cloudflare-set, trustworthy (TCP peer).
 *   2. x-real-ip — set by reverse proxies that strip XFF.
 *   3. x-forwarded-for LAST token — closest hop to the edge. The leftmost
 *      is attacker-controlled (the client puts whatever value they want,
 *      Cloudflare appends but does not replace), so the last token is the
 *      only XFF value that can be trusted without stronger headers.
 *   4. 'unknown' — local dev without proxy.
 */

import type { NextRequest } from 'next/server'

export const RATE_LIMIT_MAX = 5
export const RATE_LIMIT_WINDOW_MS = 60_000

// Promo validation is a *read* fired live on every checkout input change
// (debounced typing, guest/date edits, retries). The default 5/min is meant
// for costly mutations (submit, contact) and is far too low here — a user
// interacting normally exhausts it and the UI shows a misleading
// "Could not verify the code" (429 collapsed to the generic error). Promo
// therefore gets its own, roomier ceiling on a dedicated bucket so it never
// starves — nor is starved by — the submit/contact quota.
export const PROMO_RATE_LIMIT_MAX = 30

const rateLimiter = new Map<string, number[]>()

/**
 * Sliding-window limiter. `opts.bucket` namespaces the counter (default:
 * shared) so distinct endpoints don't drain each other; `opts.max` overrides
 * the ceiling (default: RATE_LIMIT_MAX). `now` stays positional for existing
 * callers/tests.
 */
export function rateLimitHit(
  ip: string,
  now: number = Date.now(),
  opts: { max?: number; bucket?: string } = {},
): boolean {
  const max = opts.max ?? RATE_LIMIT_MAX
  const key = opts.bucket ? `${opts.bucket}:${ip}` : ip
  const windowStart = now - RATE_LIMIT_WINDOW_MS
  const hits = (rateLimiter.get(key) ?? []).filter(t => t > windowStart)
  if (hits.length >= max) {
    rateLimiter.set(key, hits)
    return true
  }
  hits.push(now)
  rateLimiter.set(key, hits)
  return false
}

/** Test-only: reset the limiter between cases. */
export function clearRateLimiter(): void {
  rateLimiter.clear()
}

/** Test-only: seed the limiter (for window-expiration tests). */
export function seedRateLimiter(ip: string, timestamps: number[]): void {
  rateLimiter.set(ip, timestamps)
}

/**
 * Extract a best-effort client IP from request headers, with Cloudflare-
 * aware priority (D-033). Returns 'unknown' when no header is present.
 *
 * Priority: cf-connecting-ip > x-real-ip > x-forwarded-for[last]. The
 * leftmost x-forwarded-for value is attacker-controlled behind Cloudflare
 * (CF appends, does not replace), so we read the LAST token — closest hop
 * to the trusted edge. See lib/security/rate-limit.test.ts for the full
 * threat model and regression coverage.
 */
export function clientIp(req: NextRequest): string {
  const cf = req.headers.get('cf-connecting-ip')
  if (cf) return cf.trim()
  const real = req.headers.get('x-real-ip')
  if (real) return real.trim()
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) {
    const tokens = fwd.split(',').map(s => s.trim()).filter(Boolean)
    if (tokens.length > 0) return tokens[tokens.length - 1]!
  }
  return 'unknown'
}
