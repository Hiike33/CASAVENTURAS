/**
 * Read the hourly price document during a render.
 *
 * On the Worker (including ISR revalidation) OpenNext stores the request
 * `env` on globalThis[Symbol.for("__cloudflare-context__")]. That binding
 * is BOKUN_PRICES. The build has no binding: `scripts/prefetch-kv-prices.ts`
 * writes lib/bokun/build-kv-prices.json before `next build`, and the
 * prerender reads that file so the cached HTML already contains the price.
 *
 * A present binding always wins, including when both keys are empty. The
 * baked file is not a fourth price source and is not the snapshot.
 */

import bakedPrices from './build-kv-prices.json' with { type: 'json' }
import { readHourlyPricePayload, readLastKnownPricePayload, type KvBinding } from './hourly-price-store.ts'
import { parseHourlyPricePayload, type HourlyPricePayload } from './hourly-prices.ts'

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

export function sourcesFromBaked(raw: { hourly?: unknown; lastKnown?: unknown } | null | undefined): PriceSources {
  return {
    hourly: parseHourlyPricePayload(raw?.hourly ?? null),
    lastKnown: parseHourlyPricePayload(raw?.lastKnown ?? null),
  }
}

/** Prefer a KV read that produced a document. Otherwise the public API copy. */
export function coalesceBuildPrices(
  primary: { hourly?: unknown; lastKnown?: unknown } | null,
  fallback: { hourly?: unknown; lastKnown?: unknown } | null,
): PriceSources {
  const first = sourcesFromBaked(primary)
  if (first.hourly || first.lastKnown) return first
  return sourcesFromBaked(fallback)
}

const BAKED = sourcesFromBaked(bakedPrices)

export async function getRequestPriceSources(): Promise<PriceSources> {
  const kv = bindingFromContext()
  if (kv) {
    const [hourly, lastKnown] = await Promise.all([
      readHourlyPricePayload(kv),
      readLastKnownPricePayload(kv),
    ])
    return { hourly, lastKnown }
  }
  return BAKED
}

export async function getRequestHourlyPrices(): Promise<HourlyPricePayload | null> {
  return (await getRequestPriceSources()).hourly
}
