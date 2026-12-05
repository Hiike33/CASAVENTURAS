/**
 * Public price labels and the TouristTrip Offer.
 * A suppressed tour keeps its numeric `price` for checkout math and hides it here.
 */

import type { Tour } from '../types/cms.ts'
import { seeLivePrices } from './see-live-prices.ts'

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
  availability: string
  url: string
}

/** Omit `price` when the display amount is suppressed. The Offer node stays. */
export function tourOffer(
  tour: Pick<Tour, 'slug' | 'price'> & { priceSuppressed?: boolean },
  pageUrl: string,
): TourOffer {
  const offer: TourOffer = {
    '@type': 'Offer',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
    url: pageUrl,
  }
  if (!tour.priceSuppressed) offer.price = tour.price
  return offer
}
