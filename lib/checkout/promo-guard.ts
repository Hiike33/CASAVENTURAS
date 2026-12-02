/**
 * Pure guards for the promo-code live validation (extracted from
 * lib/checkout/use-promo-validation.ts so node:test can exercise them
 * without the React runtime).
 *
 * Why these exist — three prod incidents shared one misleading symptom
 * ("Could not verify the code. Try again."), none of which meant the code
 * was invalid:
 *
 *   1. Zero travellers on a flat-priced tour. Private charters (catamaran,
 *      `pricedPerPerson=false`) keep `total > 0` even at 0 guests, so the
 *      old `total <= 0` guard let the request through with an empty
 *      passenger list → Bokun cart add-activity 400 → generic "network".
 *      `shouldValidatePromo` now also requires ≥1 selected guest, mirroring
 *      the submit button's `totalGuests === 0` disable.
 *
 *   2. Rate-limit (HTTP 429). The live field re-validates on every input
 *      change; the shared 5/min limiter is easily exhausted, and every
 *      `ok:false` was collapsed to `network`. `classifyPromoTransportError`
 *      separates 429 so the UI can say "slow down" instead of blaming the
 *      code.
 */

/**
 * Sum of positive per-category quantities = travellers currently selected.
 * `qty` is seeded from and kept in sync with the Bokun pricing categories,
 * so a zero here means the passenger list sent to Bokun would be empty.
 */
export function countSelectedGuests(qty: Record<number, number>): number {
  return Object.values(qty).reduce((n, q) => (q > 0 ? n + q : n), 0)
}

/**
 * Whether a promo code should be validated against Bokun yet. Returns false
 * (→ caller stays idle, no request) when firing would hit a predictable
 * rejection:
 *   - no priced context / slot / rate  → nothing to price
 *   - total <= 0                        → per-person tours at 0 guests
 *   - zero travellers selected          → flat-priced tours keep total > 0
 *     at 0 guests; sending passengers:[] makes Bokun answer 400.
 */
export function shouldValidatePromo(args: {
  hasContext: boolean
  startTimeId: number
  rateId: number
  total: number
  qty: Record<number, number>
}): boolean {
  const { hasContext, startTimeId, rateId, total, qty } = args
  if (!hasContext || !startTimeId || !rateId || total <= 0) return false
  return countSelectedGuests(qty) > 0
}

/**
 * Map a failed promo request (server answered `ok:false`, or transport
 * threw) to a UI reason. 429 is the shared rate-limiter — distinct message
 * from a generic network blip so the user waits instead of re-hammering
 * (which only refreshes the 429).
 */
export function classifyPromoTransportError(
  httpStatus: number | undefined,
): 'rate_limited' | 'network' {
  return httpStatus === 429 ? 'rate_limited' : 'network'
}
