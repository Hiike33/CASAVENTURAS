/**
 * Pure helpers for the /api/bokun/promo/validate route — extracted so
 * tests can exercise them without loading Next.js runtime (NextRequest/
 * NextResponse).
 *
 *  - validatePromoRequestBody : shape & range validation
 *
 * Rate-limiter helpers (rateLimitHit / clearRateLimiter / seedRateLimiter /
 * RATE_LIMIT_MAX / RATE_LIMIT_WINDOW_MS) now live in `@/lib/security/rate-limit`
 * and are re-exported below for back-compat with existing imports/tests.
 */

export type PromoRequestBody = {
  productId: number
  startTimeId: number
  rateId: number
  date: string
  passengersByCategory: Record<number, number>
  subtotal: number
  currency?: string
  promoCode: string
}

/**
 * Validate the client body. Returns null on success, or a short error
 * message on failure (mirrors the style in checkout/submit/route.ts).
 */
export function validatePromoRequestBody(b: Partial<PromoRequestBody>): string | null {
  if (!b.productId || !Number.isFinite(b.productId)) return 'productId required'
  if (!b.startTimeId || !Number.isFinite(b.startTimeId)) return 'startTimeId required'
  if (!b.rateId || !Number.isFinite(b.rateId)) return 'rateId required'
  if (!b.date || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return 'date (yyyy-MM-dd) required'
  if (!b.passengersByCategory || typeof b.passengersByCategory !== 'object') {
    return 'passengersByCategory required'
  }
  if (!Number.isFinite(b.subtotal) || (b.subtotal as number) < 0) return 'subtotal required (>= 0)'
  if (typeof b.promoCode !== 'string' || !b.promoCode.trim()) return 'promoCode required'
  return null
}

// ─── Rate limiter — re-exported from shared security module ───────────────
// Kept here for back-compat with existing imports (route + test files).
// New code should import directly from `../security/rate-limit`.
// Relative path is intentional: node --test (used by `pnpm test`) does not
// resolve the `@/*` tsconfig alias, only Next.js webpack does.

export {
  RATE_LIMIT_MAX,
  PROMO_RATE_LIMIT_MAX,
  rateLimitHit,
  clearRateLimiter,
  seedRateLimiter,
} from '../security/rate-limit.ts'
