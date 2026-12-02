/**
 * Pure helper extracted from useCheckoutContext (lib/checkout/use-checkout-context.ts).
 * Computes the initial guest quantity map per Bokun pricing category.
 *
 * Why a pure helper :
 *   - node:test exercises it without spinning up React/Next.js runtime
 *   - Both fix iterations (default seed=2 historically, then upstream-aware
 *     seed via initialGuests) live in one place — no drift between hook
 *     code and tests.
 *
 * Behaviour :
 *   - The category flagged `defaultCategory: true` by Bokun (typically
 *     "Adult") receives `initialGuests` (falling back to 2 when the
 *     upstream caller didn't pass one — preserves historical UX).
 *   - All other categories (Child, Infant, Senior, …) seed at 0 so the
 *     QtyStepper UI shows a clean baseline that the user explicitly
 *     redistributes if needed.
 *   - Defensive on initialGuests: NaN, 0, negative, non-finite → fall
 *     back to 2. Decimals are floored (Bokun never charges half-pax).
 *
 * Upstream wiring :
 *   - BookingSidebar passes `initialGuests={Number(guests) || 2}` when
 *     opening CheckoutPanel — propagates the sidebar's guest count so
 *     the user doesn't have to re-type at checkout.
 *   - HomeBookingForm does the same when in inline checkout mode.
 *   - Omitting the prop preserves the legacy "2 adults" default
 *     (back-compat with any consumer that doesn't pass it yet).
 */

import type { PricingCategory } from '@/app/api/bokun/checkout-context/route'

const FALLBACK_INITIAL_GUESTS = 2

export function seedQty(
  pricingCategories: ReadonlyArray<PricingCategory>,
  initialGuests?: number,
): Record<number, number> {
  const initial =
    typeof initialGuests === 'number' &&
    Number.isFinite(initialGuests) &&
    initialGuests > 0
      ? Math.floor(initialGuests)
      : FALLBACK_INITIAL_GUESTS
  const seed: Record<number, number> = {}
  for (const c of pricingCategories) {
    seed[c.id] = c.defaultCategory ? initial : 0
  }
  return seed
}
