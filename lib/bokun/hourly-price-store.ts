/**
 * Workers KV read/write for the hourly price document.
 * The binding is named BOKUN_PRICES. A missing binding, empty key, invalid
 * JSON, or a thrown get() all return null so callers keep the snapshot file.
 */

import { HOURLY_PRICE_KEY, parseHourlyPricePayload, type HourlyPricePayload } from './hourly-prices.ts'
import { serializeErr } from '../security/log-sanitize.ts'

export interface KvBinding {
  get(key: string): Promise<string | null>
  put(key: string, value: string): Promise<void>
}

export async function readHourlyPricePayload(kv: KvBinding | undefined): Promise<HourlyPricePayload | null> {
  if (!kv) return null
  try {
    const raw = await kv.get(HOURLY_PRICE_KEY)
    if (!raw) return null
    return parseHourlyPricePayload(raw)
  } catch (err) {
    console.error('[hourly-price] KV read failed', { err: serializeErr(err) })
    return null
  }
}

export async function writeHourlyPricePayload(kv: KvBinding, payload: HourlyPricePayload): Promise<void> {
  await kv.put(HOURLY_PRICE_KEY, JSON.stringify(payload))
}
