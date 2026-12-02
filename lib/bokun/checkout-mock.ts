/**
 * Pure helper for the dev-mock branch of /api/bokun/checkout/submit.
 *
 * Pre-D-039 the dev-mock branch always returned `passengers.length * $100`,
 * which never matched the real tour pricing (catamaran $2000 flat, salsa
 * $65, etc.). The client-side `checkPriceMismatch` therefore fired a
 * faux-positif every dev-mock submit — pollution that risked making devs
 * desensitive to real mismatch errors (D-039 issue ④).
 *
 * D-040 fix : when the client now sends `clientPreview.total` (post-D-039
 * payload field), echo it back — fulfils the original comment promise
 * "confirmation total matches what the UI showed in the preview" without
 * needing the dev-mock to know per-tour pricing.
 *
 * Legacy path preserved as a back-compat fallback for any caller that
 * doesn't include clientPreview (e.g. test fixtures, manual curl).
 *
 * Pure function — `simulatePromo` is injected so tests don't drag the
 * real catalog. Production wires `simulatePromoValidation` from
 * `lib/bokun/promo-devmock.ts`.
 */

export type DevMockPayload = {
  passengers: ReadonlyArray<unknown>
  promoCode?: string
  clientPreview?: { total: number }
}

export type PromoSimulator = (
  code: string,
  subtotal: number,
) => { valid: boolean; discount?: number }

export function computeDevMockTotal(
  payload: DevMockPayload,
  simulatePromo: PromoSimulator,
): number {
  // D-040: post-D-039, prefer the client preview total. It's already
  // promo-applied (effectiveTotal), so we MUST NOT re-discount here.
  // Use `!== undefined` (not `??`) so a legitimate $0 preview passes
  // through — mirrors the pattern from D-038 resolveRate.
  if (payload.clientPreview !== undefined) {
    return payload.clientPreview.total
  }

  // Legacy fallback for callers that don't send preview (back-compat).
  const pax = payload.passengers.length
  const subtotal = pax * 100
  if (payload.promoCode) {
    const sim = simulatePromo(payload.promoCode, subtotal)
    if (sim.valid && typeof sim.discount === 'number') {
      return Math.max(0, subtotal - sim.discount)
    }
  }
  return subtotal
}
