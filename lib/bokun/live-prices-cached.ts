/**
 * Cache-wrapped fetch of the lowest "starting from" price for a Bokun
 * product. Server-side only (uses next/cache).
 *
 * Architecture:
 *   • computeMinStartingPrice (lib/bokun/live-prices.ts) is the pure
 *     helper — fully unit-tested, framework-free.
 *   • getLiveStartingPrice (this file) wraps a Bokun fetch + the pure
 *     helper inside `unstable_cache` for 60s deduplication. TTL choice :
 *     short enough that Bokun price changes propagate quickly without
 *     redeploy, long enough that 1000 visitors/min cost ~1 Bokun call.
 *   • Cache tag 'bokun-prices' lets us add `revalidateTag('bokun-prices')`
 *     later (when/if Bokun adds product webhooks) for instant invalidation.
 *
 * Failure mode is silent-to-user but LOUD-to-ops : on any error (network,
 * malformed response, missing creds, no bookable slots) returns null so the
 * caller (LocalAdapter.getTours / getTour) keeps the snapshot price, AND
 * emits a structured console.error so Cloudflare Worker observability sees
 * the failure. A transient Bokun blip cached as null for 60s would silently
 * downgrade every visitor to snapshot price without this log.
 *
 * Note: HTTP-non-ok (res.ok === false) is also logged because it usually
 * indicates a real upstream problem (auth rotated, Bokun outage, product
 * deleted). Empty-slots is NOT logged — it just means no bookable date.
 */

import { unstable_cache } from 'next/cache'
import { bokunFetch } from './client.ts'
import { computeMinStartingPrice } from './live-prices.ts'
import type { BokunAvailability } from './types.ts'
import { serializeErr } from '../security/log-sanitize.ts'

const WINDOW_DAYS = 30
const CACHE_TTL_SECONDS = 60
const FETCH_TIMEOUT_MS = 5_000

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function futureIso(days: number, from: Date = new Date()): string {
  return new Date(from.getTime() + days * 86400e3).toISOString().slice(0, 10)
}

export const getLiveStartingPrice = unstable_cache(
  async (productId: number): Promise<number | null> => {
    if (!Number.isInteger(productId) || productId <= 0) return null
    try {
      const path = `/activity.json/${productId}/availabilities?start=${todayIso()}&end=${futureIso(WINDOW_DAYS)}`
      const res = await bokunFetch(path, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
      if (!res.ok) {
        console.error('[live-price] bokun returned non-ok', {
          productId,
          status: res.status,
        })
        return null
      }
      const slots = (await res.json()) as unknown
      return computeMinStartingPrice(slots as BokunAvailability[])
    } catch (err) {
      console.error('[live-price] getLiveStartingPrice failed', {
        productId,
        err: serializeErr(err),
      })
      return null
    }
  },
  ['bokun-live-starting-price'],
  { revalidate: CACHE_TTL_SECONDS, tags: ['bokun-prices'] },
)
