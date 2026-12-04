/**
 * Shared retail-price rule for the committed snapshot and the hourly KV payload.
 *
 * Mode detection matches enrichToursWithSnapshot:
 *   - pricedPerPerson=true  → first pricePerCategoryUnit amount (the adult/default category)
 *   - otherwise             → pricePerBooking amount, and pricedPerPerson=false
 *
 * Amounts that are missing, non-finite, or ≤ 0 are rejected. Callers keep the
 * previous price instead of displaying a zero or a made-up number.
 */

import type { BokunRatePrice } from './snapshot.ts'

export type RetailPrice = {
  price: number
  pricedPerPerson: boolean
  currency: string
}

function usableAmount(amount: unknown): amount is number {
  return typeof amount === 'number' && Number.isFinite(amount) && amount > 0
}

export function retailPriceFromRate(rate: BokunRatePrice | undefined): RetailPrice | null {
  if (!rate) return null
  if (rate.pricedPerPerson && rate.pricePerCategoryUnit && rate.pricePerCategoryUnit.length > 0) {
    const unit = rate.pricePerCategoryUnit[0]
    if (!usableAmount(unit?.amount) || typeof unit.currency !== 'string' || unit.currency.length === 0) {
      return null
    }
    return { price: unit.amount, pricedPerPerson: true, currency: unit.currency }
  }
  const booking = rate.pricePerBooking
  if (!booking || !usableAmount(booking.amount) || typeof booking.currency !== 'string' || booking.currency.length === 0) {
    return null
  }
  return { price: booking.amount, pricedPerPerson: false, currency: booking.currency }
}
