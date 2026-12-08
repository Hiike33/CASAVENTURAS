/**
 * One public price for the card, the booking total, and the Offer.
 *
 * Hourly KV wins, then a last-known document inside 7 days. Those are the
 * same documents the nav and tour cards read. When neither is fresh the
 * booking total stays hidden (the snapshot amount is not the live rate).
 * The Offer still falls back to the snapshot amount already on the tour.
 */

import type { Tour } from '../types/cms.ts'
import {
  applyPublicPrices,
  pricePayloadIsFresh,
  type HourlyPricePayload,
} from './hourly-prices.ts'
import { priceValidUntil, tourOffer, type TourOffer } from './public-price.ts'
import { getBookingTotal } from './snapshot.ts'

export type PriceSourceInput = {
  hourly?: HourlyPricePayload | null
  lastKnown?: HourlyPricePayload | null
} | null | undefined

type Quotable = {
  slug: string
  price: number
  pricedPerPerson?: boolean
  priceSuppressed?: boolean
}

export function quoteTour<T extends Quotable>(
  tour: T,
  sources: PriceSourceInput,
  now: Date = new Date(),
): T {
  const [priced] = applyPublicPrices([tour], sources?.hourly ?? null, sources?.lastKnown ?? null, now)
  return priced
}

/** Null while the live price is hidden, so the widget cannot show snapshot × guests. */
export function quotedBookingTotal(
  tour: Tour,
  guests: number,
  sources: PriceSourceInput,
  now: Date = new Date(),
): number | null {
  const priced = quoteTour(tour, sources, now)
  if (priced.priceSuppressed) return null
  return getBookingTotal(priced, guests)
}

function winningUpdatedAt(sources: PriceSourceInput, now: Date): string | undefined {
  if (pricePayloadIsFresh(sources?.hourly, now)) return sources?.hourly?.updatedAt
  if (pricePayloadIsFresh(sources?.lastKnown, now)) return sources?.lastKnown?.updatedAt
  return undefined
}

/**
 * Offer price follows the card: fresh KV, then the snapshot amount on the
 * tour. `price` is never omitted.
 */
export function schemaOffer(
  tour: Pick<Tour, 'slug' | 'price'> & { priceSuppressed?: boolean; pricedPerPerson?: boolean },
  pageUrl: string,
  sources: PriceSourceInput,
  now: Date = new Date(),
): TourOffer {
  const priced = quoteTour(tour, sources, now)
  const live = priced.priceSuppressed !== true
  return tourOffer(
    { slug: tour.slug, price: live ? priced.price : tour.price },
    pageUrl,
    priceValidUntil(live ? winningUpdatedAt(sources, now) : undefined, now),
  )
}
