/**
 * Copy shown when hourly KV and last-known are both missing for a tour.
 * ES and FR are used on surfaces that are already localized.
 */

export const SEE_LIVE_PRICES = {
  en: 'See live prices',
  es: 'Ver precios en vivo',
  fr: 'Voir les prix en direct',
} as const

export type PriceLocale = keyof typeof SEE_LIVE_PRICES

export function seeLivePrices(locale: string | undefined): string {
  if (locale === 'es' || locale === 'fr') return SEE_LIVE_PRICES[locale]
  return SEE_LIVE_PRICES.en
}

/** How long a quoted Offer stays valid after the KV document's updatedAt. */
export const PRICE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000
