/**
 * Public price labels and the TouristTrip Offer.
 * A suppressed tour keeps its numeric `price` for checkout math and hides it here.
 */

import type { Tour } from '../types/cms.ts'
import { PRICE_MAX_AGE_MS, seeLivePrices } from './see-live-prices.ts'

export function displayedAmount(
  tour: Pick<Tour, 'price'> & { priceSuppressed?: boolean },
  locale: string,
): string {
  if (tour.priceSuppressed) return seeLivePrices(locale)
  return `$${tour.price}`
}

/** Hide a localized "From $X" line. Fresh prices keep the existing template. */
export function formatFromPrice(
  template: string,
  tour: Pick<Tour, 'price'> & { priceSuppressed?: boolean },
  locale: string,
): string {
  if (tour.priceSuppressed) return seeLivePrices(locale)
  return template.replace('{price}', String(tour.price))
}

export type TourOffer = {
  '@type': 'Offer'
  price?: number
  priceCurrency: 'USD'
  priceValidUntil: string
  availability: string
  url: string
}

/**
 * Date the quoted amount stays valid. A KV document is valid for the same
 * 7 days the public price treats as fresh. A hidden price has no timestamp,
 * so the window starts at `now`.
 */
export function priceValidUntil(updatedAt: string | undefined, now: Date): string {
  const parsed = updatedAt ? Date.parse(updatedAt) : Number.NaN
  const start = Number.isFinite(parsed) ? parsed : now.getTime()
  return new Date(start + PRICE_MAX_AGE_MS).toISOString().slice(0, 10)
}

/** Offer carries the amount the caller resolved. schemaOffer drops `price` when that amount is hidden. */
export function tourOffer(
  tour: Pick<Tour, 'slug' | 'price'>,
  pageUrl: string,
  validUntil: string,
): TourOffer {
  return {
    '@type': 'Offer',
    price: tour.price,
    priceCurrency: 'USD',
    priceValidUntil: validUntil,
    availability: 'https://schema.org/InStock',
    url: pageUrl,
  }
}
