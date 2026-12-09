/**
 * One public price for the card, the booking total, and the Offer.
 *
 * Hourly KV wins, then a last-known document inside 7 days. Those are the
 * same documents the nav and tour cards read. When neither is fresh the
 * booking total stays hidden and Offer.price is omitted. The snapshot
 * amount on the tour is not a public price.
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
 * Offer.price is the amount the card shows. Fresh hourly KV, then last-known
 * inside 7 days. When the card hides the price, `price` is omitted. The
 * snapshot number on the tour is never published.
 */
export function schemaOffer(
  tour: Pick<Tour, 'slug' | 'price'> & { priceSuppressed?: boolean; pricedPerPerson?: boolean },
  pageUrl: string,
  sources: PriceSourceInput,
  now: Date = new Date(),
): TourOffer {
  const priced = quoteTour(tour, sources, now)
  const live = priced.priceSuppressed !== true
  const offer = tourOffer(
    { slug: tour.slug, price: priced.price },
    pageUrl,
    priceValidUntil(live ? winningUpdatedAt(sources, now) : undefined, now),
  )
  if (!live) delete offer.price
  return offer
}
