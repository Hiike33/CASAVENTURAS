/**
 * Pure helpers for the checkout total computation. Lives apart from the
 * `useCheckoutTotal` React hook so the math is testable under
 * `node --test` without dragging in React/RTL.
 *
 * Two business modes are encoded :
 *
 * 1. Per-person (default) : the displayed total = sum over pricing
 *    categories of (qty * unit price). Falls back to tour.price when
 *    a category isn't in the priceByCategory map (snapshot drift, new
 *    category not yet propagated, etc.). When ctx hasn't loaded yet we
 *    show tour.price * max(1, totalGuests) as a sane placeholder.
 *
 * 2. Per-booking (private charters like the catamaran) : ONE flat fee
 *    regardless of guest count. priceByCategory is intentionally empty
 *    for these rates ; a naïve sum would over-bill the customer.
 *    `tour.pricedPerPerson === false` short-circuits to tour.price.
 *
 * Extracted from components/CheckoutPanel.tsx during Phase 2B-2.
 */

import type { CheckoutContext } from '@/app/api/bokun/checkout-context/route'
import type { Tour } from '@/lib/types/cms'

/**
 * Sum of guest counts across all pricing categories.
 * Defensive: drops non-finite or negative values.
 */
export function computeTotalGuests(qty: Record<number, number>): number {
  let n = 0
  for (const v of Object.values(qty)) {
    if (Number.isFinite(v) && v > 0) n += v
  }
  return n
}

/**
 * Resolution of a per-category unit price (D-038).
 *
 * `isFallback` lets the React caller emit an observability log when the
 * map didn't yield a rate — signal of either snapshot/runtime drift (the
 * usual case, transient) or a Bokun-side category added without matching
 * pricePerCategoryUnit (silent overbilling risk, rare but real).
 *
 * Callers should NOT change UX behaviour based on this flag — the contract
 * of `lib/bokun/checkout-prices.ts::resolveCheckoutPriceMap` (l.43-44)
 * documents the fallback as intentional ("caller should fall back to
 * tour.price"). Use the flag for telemetry only; if user protection
 * against silent overbilling becomes a requirement, redesign UX in a
 * separate ticket (block submit + show '—').
 */
export type RateResolution = { rate: number; isFallback: boolean }

/**
 * Look up a unit price for `categoryId` in `priceByCategory`, falling
 * back to `tourPrice` when absent. Centralizes the `?? tourPrice` pattern
 * that was duplicated across rateFor (use-checkout-total.ts) and
 * computeTotal (this file).
 *
 * Uses `=== undefined` instead of `??` so that a legitimate $0 entry
 * (e.g. Bokun infant rate) is NOT treated as missing — that would have
 * silently re-routed to tour.price (adult), the exact bug S4 fixes.
 */
export function resolveRate(
  priceByCategory: ReadonlyMap<number, number>,
  categoryId: number,
  tourPrice: number,
): RateResolution {
  const found = priceByCategory.get(categoryId)
  if (found !== undefined) return { rate: found, isFallback: false }
  return { rate: tourPrice, isFallback: true }
}

/**
 * Per-category upper bound for the QtyStepper, computed so the SUM of
 * all categories never exceeds `tour.maxOccupancy` (D-034).
 *
 * Why per-category and not just per-stepper: tours like El Yunque expose
 * two categories (Adult + Child) but share a single boat capacity (13
 * humans). A naïve `max = maxOccupancy` on each stepper would let the
 * user pick 13 Adults + 13 Children = 26 — same class of bug as the
 * catamaran 2026-05-21 overcharge.
 *
 * Formula: maxOccupancy - (totalGuests - currentValue)
 *   = "what THIS category can still add without breaking the shared cap"
 *
 * The currentValue is subtracted so the category sees its own slot as
 * "free": at totalGuests=cap and currentValue=N, the math gives N — the
 * stepper shows max=current → `+` disabled, `-` still works.
 *
 * Defaults & clamps:
 *   - maxOccupancy undefined/NaN/Infinity → fallback 13 (matches the
 *     ?? 13 used by BookingSidebar:161 and HomeBookingForm:203).
 *   - Negative result (pathological: totalGuests > cap via DevTools)
 *     → clamped to 0 so `+` stays disabled and only `-` works.
 */
export function computeCategoryMax(
  maxOccupancy: number | undefined,
  totalGuests: number,
  currentValue: number,
): number {
  const cap =
    maxOccupancy !== undefined &&
    Number.isFinite(maxOccupancy) &&
    maxOccupancy >= 0
      ? maxOccupancy
      : 13
  const remaining = cap - (totalGuests - currentValue)
  return Math.max(0, remaining)
}

export function computeTotal(
  ctx: CheckoutContext | null,
  qty: Record<number, number>,
  tour: Tour,
  priceByCategory: ReadonlyMap<number, number>,
): number {
  // Per-booking tours (private catamaran) : flat fee, ignore qty.
  if (tour.pricedPerPerson === false) return tour.price

  // Pre-context fallback : show a plausible price using the snapshot
  // value while the /checkout-context fetch is in flight.
  if (!ctx) {
    const guests = Math.max(1, computeTotalGuests(qty))
    return tour.price * guests
  }

  // Per-person : sum over pricing categories with priceByCategory
  // taking precedence (live or snapshot) and tour.price as ultimate
  // fallback for any category id not yet in the map. SSOT for the
  // fallback decision is `resolveRate` (D-038) — no observability log
  // here because this is a pure function; logging happens at the
  // React caller (rateFor in use-checkout-total.ts).
  return ctx.pricingCategories.reduce((sum, c) => {
    const units = qty[c.id] ?? 0
    const { rate } = resolveRate(priceByCategory, c.id, tour.price)
    return sum + units * rate
  }, 0)
}
