/**
 * Client-side counterpart of the server enrichment in
 * lib/cms/live-price-enrichment.ts.
 *
 * Client components read tours via toursForHourly(), which applies the same
 * KV quote as the server. These helpers are not on that path. They fold an
 * optional per-product map onto a tour list, and a missing live number keeps
 * the number already on the tour.
 *
 * Pure + framework-free so lib/bokun/display-price.test.ts runs under
 * `node --test` without a DOM or next runtime.
 */

import type { Tour } from '../types/cms.ts'
import { seeLivePrices } from './see-live-prices.ts'

/**
 * Drop a stale "From $X" (and the localized equivalents already in the CMS
 * meta strings) and leave the see-live-prices phrase in its place.
 */
export function hideStalePriceInMeta(seo: string, locale: string): string {
  const phrase = seeLivePrices(locale)
  return seo
    .replace(/\bFrom\s+\$\{price\}\.?/g, phrase)
    .replace(/\bDesde\s+\$\{price\}\.?/g, phrase)
    .replace(/\bDesde\s+\{price\}(?:\s+por persona)?\.?/g, phrase)
    .replace(/\bDès\s+\$\{price\}\.?/g, phrase)
    .replace(/\{price\}\s*\$\/personne/g, phrase)
    .replace(/\{price\}\/person/g, phrase)
    .replace(/\$\{price\}/g, phrase)
    .replaceAll('{price}', phrase)
}

/**
 * seoDescription may contain the token `{price}`. Swap it for the price
 * already resolved on the tour. A suppressed price hides the amount.
 * The CMS copy never stores a fixed dollar amount.
 */
export function withResolvedSeoPrice<
  T extends Pick<Tour, 'price' | 'seoDescription'> & { priceSuppressed?: boolean },
>(tour: T, locale = 'en'): T {
  const seo = tour.seoDescription
  if (!seo || !seo.includes('{price}')) return tour
  if (tour.priceSuppressed) {
    return { ...tour, seoDescription: hideStalePriceInMeta(seo, locale) }
  }
  return { ...tour, seoDescription: seo.replaceAll('{price}', String(tour.price)) }
}

/**
 * Pick a positive live amount. 0, negative, NaN, and Infinity are ignored,
 * and the number already on the tour is kept.
 */
export function resolveDisplayPrice(
  live: number | null | undefined,
  snapshot: number,
): number {
  return typeof live === 'number' && Number.isFinite(live) && live > 0 ? live : snapshot
}

/**
 * Fold a productId→live-price map onto a list of snapshot-enriched tours.
 *
 * - Non-Bokun tours (no bokunProductId) pass through untouched.
 * - Tours with no live entry, or a null/invalid one, keep their snapshot price.
 * - Only `price` is overridden; `pricedPerPerson` (and everything else) stays
 *   snapshot-derived, so per-booking charters are never re-multiplied.
 *
 * Returns a new array; unchanged tours keep their object identity (so React
 * memoization and `===` checks stay cheap) and inputs are never mutated.
 */
export function applyLivePrices<
  T extends Pick<Tour, 'price' | 'bokunProductId'> & { priceSuppressed?: boolean },
>(
  tours: ReadonlyArray<T>,
  liveByProduct: ReadonlyMap<number, number | null>,
): T[] {
  return tours.map(t => {
    if (!t.bokunProductId) return t
    const live = liveByProduct.get(t.bokunProductId)
    const price = resolveDisplayPrice(live, t.price)
    const liveWon = typeof live === 'number' && Number.isFinite(live) && live > 0
    if (!liveWon) return t
    if (price === t.price && !t.priceSuppressed) return t
    return { ...t, price, priceSuppressed: false }
  })
}
