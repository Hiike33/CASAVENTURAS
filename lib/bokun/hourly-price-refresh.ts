/**
 * Fetch current retail prices from Bókun and write the hourly KV document.
 * Runs from the Worker cron (workers/index.ts). No git commit.
 *
 * A slug that fails keeps its previous KV entry. If every slug fails, the
 * document is left untouched. Prices come only from Bókun's rate payload;
 * a missing or non-positive amount is a failure, not a guessed price.
 */

import crypto from 'node:crypto'
import {
  extractRetailPrice,
  mergeHourlyPrices,
  type HourlyPriceEntry,
  type PriceCatalogItem,
} from './hourly-prices.ts'
import {
  readHourlyPricePayload,
  writeHourlyPricePayload,
  writeLastKnownPricePayload,
  type KvBinding,
} from './hourly-price-store.ts'
import {
  recordHourlyPriceFailure,
  resetHourlyPriceFailures,
  type PriceMail,
} from './hourly-price-alert.ts'
import { serializeErr } from '../security/log-sanitize.ts'

const DEFAULT_HOST = 'https://api.bokun.is'
const WINDOW_DAYS = 60
const FETCH_TIMEOUT_MS = 8_000

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>

export type RefreshResult = {
  written: boolean
  updated: string[]
  kept: string[]
  failed: string[]
}

export type RefreshInput = {
  kv: KvBinding | undefined
  accessKey: string | undefined
  secretKey: string | undefined
  channelUuid?: string
  apiHost?: string
  catalog: ReadonlyArray<PriceCatalogItem>
  now?: Date
  fetchImpl?: FetchLike
  resendApiKey?: string
  resendFrom?: string
  mailFetch?: FetchLike
}

export function bokunDate(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return (
    `${now.getUTCFullYear()}-${p(now.getUTCMonth() + 1)}-${p(now.getUTCDate())} ` +
    `${p(now.getUTCHours())}:${p(now.getUTCMinutes())}:${p(now.getUTCSeconds())}`
  )
}

export function signBokunGet(path: string, date: string, accessKey: string, secretKey: string): string {
  const stringToSign = `${date}${accessKey}GET${path}`
  return crypto.createHmac('sha1', secretKey).update(stringToSign).digest('base64')
}

function ymd(date: Date): string {
  return date.toISOString().slice(0, 10)
}

async function bokunGet(
  path: string,
  creds: { host: string; accessKey: string; secretKey: string },
  fetchImpl: FetchLike,
  now: Date,
): Promise<unknown | null> {
  const date = bokunDate(now)
  const res = await fetchImpl(`${creds.host}${path}`, {
    method: 'GET',
    headers: {
      'X-Bokun-AccessKey': creds.accessKey,
      'X-Bokun-Date': date,
      'X-Bokun-Signature': signBokunGet(path, date, creds.accessKey, creds.secretKey),
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!res.ok) {
    console.error('[hourly-price] bokun non-ok', { path: path.split('?')[0], status: res.status })
    return null
  }
  return res.json()
}

async function fetchEntry(
  item: PriceCatalogItem,
  creds: { host: string; accessKey: string; secretKey: string; channelUuid?: string },
  fetchImpl: FetchLike,
  now: Date,
): Promise<HourlyPriceEntry | null> {
  try {
    const activity = await bokunGet(`/activity.json/${item.productId}`, creds, fetchImpl, now)
    if (!activity) return null
    const start = ymd(now)
    const end = ymd(new Date(now.getTime() + WINDOW_DAYS * 86_400_000))
    const channel = creds.channelUuid
      ? `&bookingChannelUUID=${encodeURIComponent(creds.channelUuid)}`
      : ''
    const slots = await bokunGet(
      `/activity.json/${item.productId}/availabilities?start=${start}&end=${end}${channel}`,
      creds,
      fetchImpl,
      now,
    )
    const retail = extractRetailPrice(activity, slots)
    if (!retail) return null
    return { ...retail, productId: item.productId }
  } catch (err) {
    console.error('[hourly-price] fetch failed', { slug: item.slug, err: serializeErr(err) })
    return null
  }
}

function mailFrom(input: RefreshInput): PriceMail {
  return {
    apiKey: input.resendApiKey,
    from: input.resendFrom,
    fetchImpl: input.mailFetch,
  }
}

async function noteFailure(input: RefreshInput): Promise<void> {
  if (!input.kv) return
  try {
    await recordHourlyPriceFailure(input.kv, mailFrom(input))
  } catch (err) {
    console.error('[hourly-price] failure streak update failed', { err: serializeErr(err) })
  }
}

export async function refreshBokunHourlyPrices(input: RefreshInput): Promise<RefreshResult> {
  const empty: RefreshResult = { written: false, updated: [], kept: [], failed: [] }
  if (!input.kv || !input.accessKey || !input.secretKey) {
    console.error('[hourly-price] refresh skipped', {
      kv: Boolean(input.kv),
      accessKey: Boolean(input.accessKey),
      secretKey: Boolean(input.secretKey),
    })
    await noteFailure(input)
    return empty
  }
  const catalog = input.catalog.filter(
    item => typeof item.productId === 'number' && Number.isInteger(item.productId) && item.productId > 0 && item.slug,
  )
  if (catalog.length === 0) {
    console.error('[hourly-price] refresh skipped, empty catalog')
    await noteFailure(input)
    return empty
  }

  const now = input.now ?? new Date()
  const fetchImpl = input.fetchImpl ?? fetch
  const host = (input.apiHost ?? DEFAULT_HOST).replace(/\/$/, '')
  const creds = {
    host,
    accessKey: input.accessKey,
    secretKey: input.secretKey,
    channelUuid: input.channelUuid,
  }
  const previous = await readHourlyPricePayload(input.kv)
  const updates: Record<string, HourlyPriceEntry | null> = {}
  await Promise.all(
    catalog.map(async item => {
      updates[item.slug] = await fetchEntry(item, creds, fetchImpl, now)
    }),
  )
  const merged = mergeHourlyPrices(previous, updates, now.toISOString())
  const updated = catalog.filter(item => updates[item.slug]).map(item => item.slug)
  const failed = catalog.filter(item => !updates[item.slug]).map(item => item.slug)
  const kept = failed.filter(slug => Boolean(previous?.tours[slug]))
  if (!merged) {
    await noteFailure(input)
    return { written: false, updated, kept, failed }
  }
  await writeHourlyPricePayload(input.kv, merged)
  try {
    await writeLastKnownPricePayload(input.kv, merged)
  } catch (err) {
    console.error('[hourly-price] last-known write failed', { err: serializeErr(err) })
  }
  try {
    await resetHourlyPriceFailures(input.kv)
  } catch (err) {
    console.error('[hourly-price] failure streak reset failed', { err: serializeErr(err) })
  }
  return { written: true, updated, kept, failed }
}
