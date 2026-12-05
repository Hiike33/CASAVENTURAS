/**
 * Copy shown when the only price source left is older than 7 days.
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

/** A stored price is fresh through the end of the 7th day. Older than that is hidden. */
export const PRICE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export function isPriceTimestampFresh(updatedAt: string, now: Date, maxAgeMs = PRICE_MAX_AGE_MS): boolean {
  const ts = Date.parse(updatedAt)
  if (!Number.isFinite(ts)) return false
  return now.getTime() - ts <= maxAgeMs
}
