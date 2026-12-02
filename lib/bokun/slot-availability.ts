/**
 * Pure helpers for booking-form capacity logic. Isolated here so node:test
 * can exercise them without loading any React/DOM module, and so both
 * consumers (BookingSidebar + HomeBookingForm) share the exact same math.
 *
 * Why these helpers exist (anti-overbook):
 *   The historical UI capped the guests input via `tour.maxOccupancy`
 *   (static CMS value, e.g. 13 for el-yunque). It NEVER consulted the
 *   per-slot `availabilityCount` returned live by Bokun. Result: a user
 *   could request 13 guests for a slot with only 5 places left — request
 *   would either fail at submit (bad UX) or, worst case, overbook
 *   (catastrophic). The cap must be the MIN of both bounds.
 *
 * SSOT for "places restantes" = Bokun `BokunAvailability.availabilityCount`
 * SSOT for "tour-level absolute max" = CMS `tour.maxOccupancy` (Bokun does
 *   NOT expose a tour-level capacity; verified against snapshot.json — keys
 *   are productId, cancellationHours, startTimes, daysOfWeek, pricingCategories,
 *   ratePrices, period).
 *
 * minParticipants is a Bokun-side field on some slots (group tours that
 * won't depart below N people). Currently dormant for all CV tours but
 * supported here so that activating it server-side requires zero UI fix.
 *
 * HYP-CRITICAL (documented assumption, non-blocking):
 *   Bokun rejects `POST /checkout.json/submit` when participant count
 *   exceeds availability — industry standard for inventory platforms.
 *   This frontend cap reduces the overbook surface from "every submit"
 *   to "race condition between display and submit" only. A future
 *   server-side validation in app/api/bokun/checkout/submit/route.ts
 *   would be a Plan B mitigation (deferred until observed in prod).
 */

import type { BokunAvailability } from './types.ts'

const FALLBACK_TOUR_MAX = 13 // matches the existing ?? 13 fallback in BookingSidebar/HomeBookingForm

/**
 * Compute the effective upper bound for the guests input.
 * Returns the MIN of (tour static cap, slot dynamic capacity).
 *
 * - tour cap missing/invalid → falls back to 13 (the historical default).
 * - slot capacity undefined → Infinity (no dynamic constraint).
 * - slot capacity 0 → returns 0 (soldOut). UI must additionally disable
 *   the submit button — this helper only computes the math.
 */
export function computeMaxGuests(
  tourMax: number | undefined,
  slotAvailabilityCount: number | undefined,
): number {
  const tourCap =
    typeof tourMax === 'number' && Number.isFinite(tourMax) && tourMax > 0
      ? Math.floor(tourMax)
      : FALLBACK_TOUR_MAX
  const slotCap =
    typeof slotAvailabilityCount === 'number' &&
    Number.isFinite(slotAvailabilityCount) &&
    slotAvailabilityCount >= 0
      ? Math.floor(slotAvailabilityCount)
      : Infinity
  return Math.min(tourCap, slotCap)
}

/**
 * Compute the effective lower bound for the guests input.
 * Returns slot.minParticipants when valid (>=1), else 1.
 *
 * Dormant for current CV tours (el-yunque, catamaran, salsa all have
 * minParticipants undefined per the snapshot). Wired preventively so
 * any future Bokun-side activation propagates to the UI with no code change.
 */
export function computeMinGuests(
  slotMinParticipants: number | undefined,
): number {
  return typeof slotMinParticipants === 'number' &&
    Number.isFinite(slotMinParticipants) &&
    slotMinParticipants > 0
    ? Math.floor(slotMinParticipants)
    : 1
}

/**
 * Boolean: can `requestedGuests` book this `slot` ?
 *
 * Composite check used by the SlotPicker components to disable slots
 * that visibly cannot accommodate the user's group. Replaces the
 * historical `slot.soldOut || availabilityCount <= 0` test, which
 * was correct for "is this slot bookable at all" but did not factor
 * the requested guest count.
 */
export function isSlotAvailable(
  slot: Pick<BokunAvailability, 'availabilityCount' | 'soldOut' | 'minParticipants'>,
  requestedGuests: number,
): boolean {
  if (slot.soldOut) return false
  const count = slot.availabilityCount ?? 0
  if (count <= 0) return false
  if (count < requestedGuests) return false
  const min = slot.minParticipants ?? 1
  if (requestedGuests < min) return false
  return true
}
