/**
 * Client-side counterpart of the server enrichment in
 * lib/cms/live-price-enrichment.ts.
 *
 * Client components read tours via the SYNCHRONOUS accessor toursFor()
 * (lib/cms/client.ts), which applies ONLY the ≤6h-stale build-time snapshot
 * — it cannot run the async live-price enrichment that LocalAdapter.getTours
 * does server-side (that path lives in next/cache and can't ship to the
 * browser). The result was a desync: the home reservation form showed the
 * snapshot price while the checkout charged the live Bokun price.
 *
 * These pure helpers let a client component (HomeBookingForm) close that gap:
 * it fetches live "starting from" prices via /api/bokun/starting-price and
 * folds them onto the snapshot-enriched tours here. Same decision rule as the
 * server (live wins over snapshot; null → keep snapshot) so every surface —
 * home form, tour detail, checkout — shows ONE number.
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
 * Pick the price a surface should display: the live value when it is a real
 * positive number, otherwise the snapshot fallback. Mirrors the null-tolerant
 * contract of computeMinStartingPrice (lib/bokun/live-prices.ts) — 0, negative,
 * NaN and Infinity are all treated as "no live price" so a Bokun shape drift
 * can never blank out or zero a headline price.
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
