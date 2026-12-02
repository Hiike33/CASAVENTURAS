/**
 * Pure allowlist logic for the Bokun product IDs this site serves.
 *
 * Kept framework/data-free (no JSON import) so it loads under `node --test`
 * without ESM import-attribute friction — the real snapshot is bound in
 * product-allowlist.runtime.ts (webpack-only), mirroring the
 * live-prices.ts (pure) / live-prices-cached.ts (runtime) split.
 *
 * Purpose: the GET proxy routes (availability, starting-price) reject any
 * productId that isn't a real product BEFORE any signed upstream Bokun call.
 * getLiveStartingPrice / availability cache per productId, so a scripted
 * attacker enumerating arbitrary positive integers (all pass the /^\d+$/ input
 * check) would each be a cache miss → one upstream Bokun call → quota/cost
 * amplification. Bounding to the ~3 real products caps upstream fan-out; every
 * real client only ever requests those IDs (from tour.bokunProductId), so zero
 * regression.
 */

export type SnapshotLike = Record<string, { productId?: number }>

/**
 * Build the set of valid product IDs from a snapshot map (slug → entry).
 * Skips missing / non-integer / non-positive productIds defensively, so a
 * malformed snapshot can never widen the allowlist to a bogus value.
 */
export function buildProductAllowlist(snapshot: SnapshotLike): ReadonlySet<number> {
  return new Set(
    Object.values(snapshot)
      .map(entry => entry?.productId)
      .filter((id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0),
  )
}

/** True when `id` is one of the site's real Bokun products. */
export function isAllowedProductId(allowlist: ReadonlySet<number>, id: number): boolean {
  return allowlist.has(id)
}
