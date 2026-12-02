/**
 * Pure helpers for the Plan B server-side anti-overbook pre-check.
 * Isolated here so node:test can exercise them without spinning up the
 * Bokun client or Next.js runtime.
 *
 * Why a pre-check at submit time :
 *   Commits fd1d72d + 9a1abcc cap the guests input dynamically (per-slot
 *   availabilityCount) at DISPLAY time — which closes the "user requests
 *   more than the slot ever had" path. But the displayed state goes stale
 *   the moment the user leaves the slot picker and starts filling the
 *   CheckoutPanel form (~2-3 min). During that window, a parallel booking
 *   in another tab / device / by someone else can consume the inventory.
 *   This module enables the submit route to re-check the slot one last
 *   time, just before forwarding to Bokun.
 *
 * Coverage : reduces multi-tab race window from "minutes" (form-filling
 *   time) to "milliseconds" (pre-check → submit, both server-side).
 *   The residual ms-scale window can only be closed by Bokun atomic
 *   booking primitives (idempotency keys, server-side cart locks) — out
 *   of scope here and deferred.
 *
 * Edge case — private charter (catamaran) :
 *   For tours with pricedPerPerson=false (1 booking = 1 unit = the boat),
 *   availabilityCount=1 means the boat is available regardless of the
 *   passenger count. Naively checking `availabilityCount >= passengers.length`
 *   would incorrectly block a 4-person catamaran charter when 1 unit is
 *   free. computeRequiredUnits detects this via the rate's
 *   pricePerBooking field (vs pricePerCategoryUnit) and returns 1.
 */

import type { BokunAvailability } from './types.ts'
import type { CheckoutSubmitRequest } from './checkout-payload.ts'

/**
 * Pick the slot whose Bokun-issued startTimeId matches the one the client
 * is about to submit against. Returns undefined when no slot in the
 * availability response matches — caller should fail-open (Bokun read
 * likely stale or wrong day, don't block the user).
 */
export function matchSlotForSubmit(
  availabilities: ReadonlyArray<BokunAvailability>,
  startTimeId: number | undefined,
): BokunAvailability | undefined {
  if (!startTimeId || !Number.isFinite(startTimeId)) return undefined
  return availabilities.find(a => a.startTimeId === startTimeId)
}

/**
 * Compute how many inventory units the submit will consume against the
 * slot's availabilityCount.
 *
 * - Per-person tours (el-yunque, salsa) : 1 unit per passenger → return
 *   passengers.length.
 * - Private-charter tours (catamaran) : 1 unit per booking, regardless
 *   of passenger count → return 1.
 *
 * The mode is detected via the slot's pricesByRate entry matching
 * payload.rateId: presence of `pricePerBooking` (vs `pricePerCategoryUnit`)
 * signals flat-fee private-charter pricing.
 *
 * Defensive defaults :
 *   - Empty passengers list → 1 (Bokun also rejects 0 passengers via
 *     the existing validate() check, this is belt + suspenders)
 *   - No matching rate / no pricesByRate → treat as per-person and use
 *     passengers.length (the historically-correct default for all tours
 *     except catamaran; safer to over-check than to under-check)
 */
export function computeRequiredUnits(
  payload: Pick<CheckoutSubmitRequest, 'rateId' | 'passengers'>,
  slot: Pick<BokunAvailability, 'pricesByRate'>,
): number {
  const passengerCount = Math.max(1, payload.passengers?.length ?? 0)
  const rate = slot.pricesByRate?.find(r => r.activityRateId === payload.rateId)
  if (rate?.pricePerBooking && !rate.pricePerCategoryUnit?.length) {
    // Flat-fee booking : 1 unit = the entire booking (e.g. private charter).
    return 1
  }
  return passengerCount
}
