/**
 * One public price for the card, the booking total, and the Offer.
 *
 * Hourly KV wins, then last-known of any age. Those are the same documents
 * the nav and tour cards read. When neither has this tour, the booking
 * total stays hidden and Offer.price is omitted. The snapshot amount on
 * the tour is not a public price.
 */

import type { Tour } from '../types/cms.ts'
import {
  applyPublicPrices,
  resolveDisplayAmount,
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

/**
 * Offer.price is the amount the card shows. Hourly KV, then last-known with
 * no expiry. When the card hides the price, `price` is omitted. The snapshot
 * number on the tour is never published.
 */
export function schemaOffer(
  tour: Pick<Tour, 'slug' | 'price'> & { priceSuppressed?: boolean; pricedPerPerson?: boolean },
  pageUrl: string,
  sources: PriceSourceInput,
  now: Date = new Date(),
): TourOffer {
  const priced = quoteTour(tour, sources, now)
  const live = priced.priceSuppressed !== true
  const resolved = live
    ? resolveDisplayAmount(tour.slug, sources?.hourly ?? null, {}, undefined, {
        lastKnown: sources?.lastKnown ?? null,
        now,
      })
    : null
  const offer = tourOffer(
    { slug: tour.slug, price: priced.price },
    pageUrl,
    priceValidUntil(resolved?.updatedAt, now),
  )
  if (!live) delete offer.price
  return offer
}
