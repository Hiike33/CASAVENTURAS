/**
 * Hourly Bókun price payload stored in Workers KV.
 *
 * The cron writes one small JSON document to bokun-hourly-prices and copies it
 * to bokun-last-known-prices on every successful fetch. That copy has no KV
 * expiry. Pages, FAQ, meta, Cavi, and schema read the hourly key, then
 * last-known. The snapshot file is not a price source. Checkout does not
 * read this payload.
 */

import type { BokunRatePrice, BokunSnapshotMap } from './snapshot.ts'
import { retailPriceFromRate, type RetailPrice } from './retail-price.ts'
import { seeLivePrices } from './see-live-prices.ts'

export const HOURLY_PRICE_KEY = 'bokun-hourly-prices'
export const LAST_KNOWN_PRICE_KEY = 'bokun-last-known-prices'

export type HourlyPriceEntry = {
  price: number
  pricedPerPerson: boolean
  currency: string
  productId: number
  /**
   * When this amount became the live price. Hourly refreshes keep it while
   * the amount stays the same, so a page can be late by the ISR window
   * without looking stale forever.
   */
  since?: string
}

export type HourlyPricePayload = {
  v: 1
  updatedAt: string
  tours: Record<string, HourlyPriceEntry>
}

export type PriceCatalogItem = { slug: string; productId: number }

type RawActivity = {
  rates?: Array<{ id: number; pricedPerPerson?: boolean }>
}

type RawSlot = {
  soldOut?: boolean
  pricesByRate?: Array<{
    activityRateId: number
    pricePerBooking?: { amount?: number; currency?: string }
    pricePerCategoryUnit?: Array<{
      id?: number
      amount?: { amount?: number; currency?: string }
    }>
  }>
}

export function isValidHourlyEntry(entry: unknown): entry is HourlyPriceEntry {
  if (!entry || typeof entry !== 'object') return false
  const e = entry as Partial<HourlyPriceEntry>
  return (
    typeof e.price === 'number' &&
    Number.isFinite(e.price) &&
    e.price > 0 &&
    typeof e.pricedPerPerson === 'boolean' &&
    typeof e.currency === 'string' &&
    e.currency.length > 0 &&
    typeof e.productId === 'number' &&
    Number.isInteger(e.productId) &&
    e.productId > 0
  )
}

export function parseHourlyPricePayload(raw: unknown): HourlyPricePayload | null {
  let value = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw) as unknown
    } catch {
      return null
    }
  }
  if (!value || typeof value !== 'object') return null
  const doc = value as Partial<HourlyPricePayload>
  if (doc.v !== 1 || typeof doc.updatedAt !== 'string' || doc.updatedAt.length === 0) return null
  if (!doc.tours || typeof doc.tours !== 'object') return null
  const tours: Record<string, HourlyPriceEntry> = {}
  for (const [slug, entry] of Object.entries(doc.tours)) {
    if (isValidHourlyEntry(entry)) tours[slug] = entry
  }
  if (Object.keys(tours).length === 0) return null
  return { v: 1, updatedAt: doc.updatedAt, tours }
}

/**
 * Overlay saved prices onto tours already enriched from the snapshot file.
 * Invalid or missing slugs keep the tour object unchanged (snapshot price).
 */
export function applyHourlyPrices<T extends { slug: string; price: number; pricedPerPerson?: boolean }>(
  tours: ReadonlyArray<T>,
  payload: HourlyPricePayload | null | undefined,
): T[] {
  if (!payload) return tours as T[]
  return tours.map(tour => {
    const entry = payload.tours[tour.slug]
    if (!isValidHourlyEntry(entry)) return tour
    const currentPerPerson = tour.pricedPerPerson ?? true
    if (tour.price === entry.price && currentPerPerson === entry.pricedPerPerson) return tour
    return { ...tour, price: entry.price, pricedPerPerson: entry.pricedPerPerson }
  })
}

/**
 * Keep the previous KV entry for any slug whose fetch failed. Returns null
 * when nothing new was fetched, so a total outage does not refresh updatedAt
 * or wipe the last good prices.
 */
export function mergeHourlyPrices(
  previous: HourlyPricePayload | null,
  updates: Readonly<Record<string, HourlyPriceEntry | null>>,
  updatedAt: string,
): HourlyPricePayload | null {
  const tours: Record<string, HourlyPriceEntry> = { ...(previous?.tours ?? {}) }
  let successes = 0
  for (const [slug, entry] of Object.entries(updates)) {
    if (entry && isValidHourlyEntry(entry)) {
      const prev = previous?.tours?.[slug]
      const unchanged =
        prev != null && prev.price === entry.price && prev.pricedPerPerson === entry.pricedPerPerson
      const since = unchanged && typeof prev.since === 'string' && prev.since.length > 0 ? prev.since : updatedAt
      tours[slug] = { ...entry, since }
      successes += 1
    }
  }
  if (successes === 0) return null
  return { v: 1, updatedAt, tours }
}

export function priceCatalogFromSnapshot(snapshot: BokunSnapshotMap): PriceCatalogItem[] {
  const items: PriceCatalogItem[] = []
  for (const [slug, entry] of Object.entries(snapshot)) {
    const productId = entry?.productId
    if (typeof productId === 'number' && Number.isInteger(productId) && productId > 0) {
      items.push({ slug, productId })
    }
  }
  return items
}

// El Yunque's published rate and adult category. When a slot lists them,
// they win over a cheaper child category or a different rate. Other tours
// do not carry these ids, so they keep the first rate and first category.
const EL_YUNQUE_RATE_ID = 918982
const EL_YUNQUE_ADULT_CATEGORY_ID = 725662

/**
 * Turn one Bókun activity + availability window into the retail price.
 * Slot choice matches scripts/fetch-bokun-snapshot.ts and the hourly cron:
 * the first non-sold-out slot that carries prices, otherwise the first
 * priced slot. A later cheaper date is ignored. On that slot, El Yunque
 * uses rate 918982 and adult category 725662 when those ids are present.
 * Other products use the slot's first rate and its first category unit.
 */
export function extractRetailPrice(activity: unknown, slots: unknown): RetailPrice | null {
  if (!activity || typeof activity !== 'object' || !Array.isArray(slots)) return null
  const rates = (activity as RawActivity).rates ?? []
  const rateMeta = new Map<number, { pricedPerPerson?: boolean }>()
  for (const rate of rates) {
    if (rate && typeof rate.id === 'number') rateMeta.set(rate.id, { pricedPerPerson: rate.pricedPerPerson })
  }
  const priced = slots.filter((slot): slot is RawSlot => {
    return Boolean(slot) && typeof slot === 'object' && Array.isArray((slot as RawSlot).pricesByRate)
  })
  const sample = priced.find(slot => !slot.soldOut) ?? priced[0]
  const slotRates = sample?.pricesByRate ?? []
  const raw = slotRates.find(rate => rate.activityRateId === EL_YUNQUE_RATE_ID) ?? slotRates[0]
  if (!raw || typeof raw.activityRateId !== 'number') return null
  const units = raw.pricePerCategoryUnit ?? []
  const adult = units.find(unit => unit?.id === EL_YUNQUE_ADULT_CATEGORY_ID)
  const orderedUnits = adult ? [adult, ...units.filter(unit => unit !== adult)] : units
  const meta = rateMeta.get(raw.activityRateId)
  const rate: BokunRatePrice = {
    activityRateId: raw.activityRateId,
    pricedPerPerson: meta?.pricedPerPerson,
    pricePerCategoryUnit: orderedUnits.map(unit => ({
      categoryId: typeof unit?.id === 'number' ? unit.id : 0,
      amount: typeof unit?.amount?.amount === 'number' ? unit.amount.amount : Number.NaN,
      currency: typeof unit?.amount?.currency === 'string' ? unit.amount.currency : '',
    })),
    pricePerBooking:
      raw.pricePerBooking && typeof raw.pricePerBooking.amount === 'number'
        ? {
            amount: raw.pricePerBooking.amount,
            currency: typeof raw.pricePerBooking.currency === 'string' ? raw.pricePerBooking.currency : '',
          }
        : undefined,
  }
  return retailPriceFromRate(rate)
}

export type DisplayPriceOptions = {
  lastKnown?: HourlyPricePayload | null
  now?: Date
  locale?: string
}

export type ResolvedDisplayAmount = {
  price: number
  pricedPerPerson: boolean
  /** updatedAt of the KV document that supplied `price`. */
  updatedAt: string
}

/**
 * Read order: the hourly KV entry, then last-known of any age.
 * A missing entry is not filled from the snapshot file or the CMS number.
 */
export function resolveDisplayAmount(
  slug: string,
  hourly: HourlyPricePayload | null | undefined,
  snapshot: BokunSnapshotMap,
  cms?: { price: number; pricedPerPerson?: boolean },
  options?: DisplayPriceOptions,
): ResolvedDisplayAmount | null {
  const saved = hourly?.tours?.[slug]
  if (hourly?.updatedAt && isValidHourlyEntry(saved)) {
    return { price: saved.price, pricedPerPerson: saved.pricedPerPerson, updatedAt: hourly.updatedAt }
  }
  const lastKnown = options?.lastKnown
  const remembered = lastKnown?.tours?.[slug]
  if (lastKnown?.updatedAt && isValidHourlyEntry(remembered)) {
    return {
      price: remembered.price,
      pricedPerPerson: remembered.pricedPerPerson,
      updatedAt: lastKnown.updatedAt,
    }
  }
  // snapshot[slug] and cms are not public prices.
  void snapshot
  void cms
  return null
}

/**
 * Overlay the KV price onto tours that already carry a commerce amount.
 * Slugs with no hourly or last-known price keep that number for checkout
 * and set priceSuppressed so public surfaces hide it.
 */
export function applyPublicPrices<
  T extends { slug: string; price: number; pricedPerPerson?: boolean; priceSuppressed?: boolean },
>(
  tours: ReadonlyArray<T>,
  hourly: HourlyPricePayload | null | undefined,
  lastKnown: HourlyPricePayload | null | undefined,
  now: Date = new Date(),
): T[] {
  return tours.map(tour => {
    const resolved = resolveDisplayAmount(tour.slug, hourly, {}, undefined, { lastKnown, now })
    if (!resolved) {
      return tour.priceSuppressed ? tour : { ...tour, priceSuppressed: true }
    }
    const currentPerPerson = tour.pricedPerPerson ?? true
    if (
      tour.price === resolved.price &&
      currentPerPerson === resolved.pricedPerPerson &&
      tour.priceSuppressed !== true
    ) {
      return tour.priceSuppressed === false ? tour : { ...tour, priceSuppressed: false }
    }
    return {
      ...tour,
      price: resolved.price,
      pricedPerPerson: resolved.pricedPerPerson,
      priceSuppressed: false,
    }
  })
}

const PRICE_TOKEN = /(\$)?\{\{price:([a-z0-9-]+)\}\}/g

/**
 * Replace `{{price:slug}}` tokens from the KV read order.
 * A missing price becomes the "see live prices" phrase, and a
 * preceding $ is consumed so the sentence does not read "$See live prices".
 */
export function resolvePriceTokens(
  text: string,
  hourly: HourlyPricePayload | null | undefined,
  snapshot: BokunSnapshotMap,
  options?: DisplayPriceOptions,
): string {
  return text.replace(PRICE_TOKEN, (_full, dollar: string | undefined, slug: string) => {
    const resolved = resolveDisplayAmount(slug, hourly, snapshot, undefined, options)
    if (!resolved) return seeLivePrices(options?.locale)
    return `${dollar ?? ''}${resolved.price}`
  })
}
