/**
 * Read the hourly price document during a Worker request.
 *
 * OpenNext stores the request's `env` on globalThis[Symbol.for("__cloudflare-context__")]
 * inside the fetch handler. Reading that symbol avoids getCloudflareContext(),
 * which would boot Wrangler's platform proxy during `next build` and fail while
 * the KV namespace id is still the deploy placeholder.
 *
 * Outside a Worker request (build, `next dev`, tests) this returns null and
 * callers keep the snapshot file.
 */

import { readHourlyPricePayload, readLastKnownPricePayload, type KvBinding } from './hourly-price-store.ts'
import type { HourlyPricePayload } from './hourly-prices.ts'

export type PriceSources = {
  hourly: HourlyPricePayload | null
  lastKnown: HourlyPricePayload | null
}

const CLOUDFLARE_CONTEXT = Symbol.for('__cloudflare-context__')

function bindingFromContext(): KvBinding | undefined {
  const store = (globalThis as Record<symbol, { env?: Record<string, unknown> } | undefined>)[CLOUDFLARE_CONTEXT]
  const kv = store?.env?.BOKUN_PRICES
  if (!kv || typeof kv !== 'object') return undefined
  if (typeof (kv as { get?: unknown }).get !== 'function') return undefined
  return kv as KvBinding
}

export async function getRequestPriceSources(): Promise<PriceSources> {
  const kv = bindingFromContext()
  const [hourly, lastKnown] = await Promise.all([
    readHourlyPricePayload(kv),
    readLastKnownPricePayload(kv),
  ])
  return { hourly, lastKnown }
}

export async function getRequestHourlyPrices(): Promise<HourlyPricePayload | null> {
  return (await getRequestPriceSources()).hourly
}
