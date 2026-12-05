/**
 * Cache-wrapped fetch of the retail price the page shows. Server-side only
 * (uses next/cache).
 *
 * Architecture:
 *   • extractRetailPrice (lib/bokun/hourly-prices.ts) picks the first
 *     available date and, when present, El Yunque rate 918982 / adult
 *     category 725662. It does not take the cheapest category.
 *   • getLiveStartingPrice fetches activity.json and the 60-day
 *     availability window with the channel UUID, then that helper, inside
 *     `unstable_cache` for 60s deduplication.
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
import { extractRetailPrice } from './hourly-prices.ts'
import { serializeErr } from '../security/log-sanitize.ts'

// Same window as the hourly cron and the snapshot script, so the first
// available date is the same slot those jobs price.
const WINDOW_DAYS = 60
const CACHE_TTL_SECONDS = 60
const FETCH_TIMEOUT_MS = 8_000

function channelQuery(): string {
  const channel = process.env.BOKUN_CHANNEL_UUID || process.env.NEXT_PUBLIC_BOKUN_CHANNEL_UUID
  if (!channel) return ''
  return `&bookingChannelUUID=${encodeURIComponent(channel)}`
}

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
      const activityRes = await bokunFetch(`/activity.json/${productId}`, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      })
      if (!activityRes.ok) {
        console.error('[live-price] bokun returned non-ok', {
          productId,
          status: activityRes.status,
        })
        return null
      }
      const activity = (await activityRes.json()) as unknown
      const path = `/activity.json/${productId}/availabilities?start=${todayIso()}&end=${futureIso(WINDOW_DAYS)}${channelQuery()}`
      const res = await bokunFetch(path, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
      if (!res.ok) {
        console.error('[live-price] bokun returned non-ok', {
          productId,
          status: res.status,
        })
        return null
      }
      const slots = (await res.json()) as unknown
      return extractRetailPrice(activity, slots)?.price ?? null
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
