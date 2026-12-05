/**
 * Workers KV read/write for the hourly price document.
 * The binding is named BOKUN_PRICES. A missing binding, empty key, invalid
 * JSON, or a thrown get() all return null so callers keep the snapshot file.
 */

import {
  HOURLY_PRICE_KEY,
  LAST_KNOWN_PRICE_KEY,
  parseHourlyPricePayload,
  type HourlyPricePayload,
} from './hourly-prices.ts'
import { serializeErr } from '../security/log-sanitize.ts'

export interface KvPutOptions {
  expirationTtl?: number
  expiration?: number
}

export interface KvBinding {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: KvPutOptions): Promise<void>
}

async function readPriceKey(kv: KvBinding | undefined, key: string): Promise<HourlyPricePayload | null> {
  if (!kv) return null
  try {
    const raw = await kv.get(key)
    if (!raw) return null
    return parseHourlyPricePayload(raw)
  } catch (err) {
    console.error('[hourly-price] KV read failed', { key, err: serializeErr(err) })
    return null
  }
}

export async function readHourlyPricePayload(kv: KvBinding | undefined): Promise<HourlyPricePayload | null> {
  return readPriceKey(kv, HOURLY_PRICE_KEY)
}

export async function readLastKnownPricePayload(kv: KvBinding | undefined): Promise<HourlyPricePayload | null> {
  return readPriceKey(kv, LAST_KNOWN_PRICE_KEY)
}

export async function writeHourlyPricePayload(kv: KvBinding, payload: HourlyPricePayload): Promise<void> {
  await kv.put(HOURLY_PRICE_KEY, JSON.stringify(payload))
}

/** Same document as the hourly key, including updatedAt. No KV expiry. */
export async function writeLastKnownPricePayload(kv: KvBinding, payload: HourlyPricePayload): Promise<void> {
  await kv.put(LAST_KNOWN_PRICE_KEY, JSON.stringify(payload))
}
