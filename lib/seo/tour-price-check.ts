/**
 * Post-deploy guard: the TouristTrip Offer.price on a tour page must be the
 * same amount as the price in that page's stat row. A hidden card ("See live
 * prices" and the ES/FR lines) matches an Offer that omits `price`. A number
 * on the card that is not the Offer price fails the deploy.
 */

import { SEE_LIVE_PRICES } from '../bokun/see-live-prices.ts'

const STAT =
  /<p class="text-\[22px\] font-light text-\[#111\] tracking-tight leading-tight">([^<]*)<\/p><p class="text-\[9\.5px\][^"]*">([^<]*)<\/p>/

const PRICE_LABELS = new Set([
  'Per person',
  'Per booking',
  'Por persona',
  'Por reserva',
  'Par personne',
  'Par réservation',
])

const HIDDEN = new Set<string>(Object.values(SEE_LIVE_PRICES))

export function isTourPricePath(pathname: string): boolean {
  return /^\/(?:es\/|fr\/)?tours\/(?:el-yunque|catamaran|salsa)$/.test(pathname)
}

type CardPrice = { kind: 'amount'; value: number } | { kind: 'hidden' } | { kind: 'missing'; detail: string }
type OfferPrice = { kind: 'amount'; value: number } | { kind: 'hidden' } | { kind: 'missing'; detail: string }

function cardPrice(html: string): CardPrice {
  const match = STAT.exec(html)
  if (!match) return { kind: 'missing', detail: 'tour price stat not found' }
  const text = match[1].trim()
  const label = match[2].trim()
  if (!PRICE_LABELS.has(label)) return { kind: 'missing', detail: `unexpected stat label ${label}` }
  if (HIDDEN.has(text)) return { kind: 'hidden' }
  const amount = text.match(/^\$(\d+(?:\.\d+)?)$/)
  if (!amount) return { kind: 'missing', detail: `unreadable card price ${text}` }
  return { kind: 'amount', value: Number(amount[1]) }
}

function offerPrice(html: string): OfferPrice {
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
  for (const match of html.matchAll(re)) {
    let data: unknown
    try {
      data = JSON.parse(match[1])
    } catch {
      continue
    }
    if (!data || typeof data !== 'object') continue
    const node = data as { '@type'?: string | string[]; offers?: { price?: unknown } }
    const type = node['@type']
    const trip = type === 'TouristTrip' || (Array.isArray(type) && type.includes('TouristTrip'))
    if (!trip || !node.offers) continue
    if (!('price' in node.offers)) return { kind: 'hidden' }
    if (typeof node.offers.price === 'number' && Number.isFinite(node.offers.price)) {
      return { kind: 'amount', value: node.offers.price }
    }
    return { kind: 'missing', detail: 'Offer.price is not a number' }
  }
  return { kind: 'missing', detail: 'TouristTrip Offer not found' }
}

/** Null when the card and Offer.price agree. Otherwise the mismatch text. */
export function compareOfferToCard(html: string): string | null {
  const card = cardPrice(html)
  const offer = offerPrice(html)
  return compareShownPrices(card, offer)
}

/** Null when the card and Offer.price both equal the live KV amount. */
export function pagePriceEqualsKv(html: string, kvPrice: number): string | null {
  const card = cardPrice(html)
  const offer = offerPrice(html)
  const mismatch = compareShownPrices(card, offer)
  if (mismatch) return mismatch
  if (card.kind !== 'amount' || card.value !== kvPrice) return `card ${priceLabel(card)} != KV ${kvPrice}`
  if (offer.kind !== 'amount' || offer.value !== kvPrice) return `Offer.price ${priceLabel(offer)} != KV ${kvPrice}`
  return null
}

function compareShownPrices(card: CardPrice, offer: OfferPrice): string | null {
  if (card.kind === 'missing') return card.detail
  if (offer.kind === 'missing') return offer.detail
  if (card.kind === 'hidden' && offer.kind === 'hidden') return null
  if (card.kind === 'amount' && offer.kind === 'amount' && card.value === offer.value) return null
  const shown = card.kind === 'hidden' ? 'hidden' : String(card.value)
  const published = offer.kind === 'hidden' ? 'omitted' : String(offer.value)
  return `Offer.price ${published} != card ${shown}`
}

/** Printed when the deploy has no live price and no last-known price. The worker stays up. */
export const KV_PRICE_MISSING_MESSAGE = 'KV price missing: check bokun-hourly-prices / BOKUN_PRICES binding'

/** El Yunque's old committed snapshot amount. A live price must not be this. */
export const EL_YUNQUE_SNAPSHOT_PRICE = 77

export const PRICE_WATCH_STALE_MS = 24 * 60 * 60 * 1000

/** ISR is 3600s. A page may lag KV for one cycle. Longer than two hours means it is not revalidating. */
export const PAGE_KV_LAG_MS = 2 * 60 * 60 * 1000

const TOUR_SLUGS = ['el-yunque', 'catamaran', 'salsa'] as const

export type KvPriceDoc = {
  updatedAt?: string
  tours?: Record<string, { price?: number; since?: string }>
} | null

export type DeployPriceAudit = {
  /** Failures that roll the worker back. */
  rollback: string[]
  /** Both KV documents are empty and no page shows a price. Do not roll back. */
  kvMissing: boolean
}

function priceLabel(price: CardPrice | OfferPrice): string {
  if (price.kind === 'amount') return String(price.value)
  if (price.kind === 'hidden') return 'hidden'
  return 'missing'
}

function docHasPrice(doc: KvPriceDoc): boolean {
  const tours = doc?.tours
  if (!tours) return false
  return Object.values(tours).some(entry => typeof entry?.price === 'number' && Number.isFinite(entry.price) && entry.price > 0)
}

function docHasSlug(doc: KvPriceDoc, slug: string): boolean {
  const price = doc?.tours?.[slug]?.price
  return typeof price === 'number' && Number.isFinite(price) && price > 0
}

function parseTourPath(path: string): { locale: 'en' | 'es' | 'fr'; slug: string } | null {
  const match = path.match(/^\/(?:(es|fr)\/)?tours\/(el-yunque|catamaran|salsa)$/)
  if (!match) return null
  return { locale: (match[1] as 'es' | 'fr' | undefined) ?? 'en', slug: match[2] }
}

/**
 * Post-deploy rules for the 9 tour pages. A card/Offer mismatch, the El
 * Yunque snapshot amount, a locale drift, or a hidden card while KV has a
 * price all roll back. Empty KV and no shown price does not.
 */
export function auditDeployedTourPages(
  pages: ReadonlyArray<{ path: string; html: string }>,
  kv: { hourly: KvPriceDoc; lastKnown: KvPriceDoc },
): DeployPriceAudit {
  const rollback: string[] = []
  const parsed = pages.map(page => {
    const id = parseTourPath(page.path)
    return {
      path: page.path,
      locale: id?.locale,
      slug: id?.slug,
      card: cardPrice(page.html),
      offer: offerPrice(page.html),
      html: page.html,
    }
  })

  for (const page of parsed) {
    const mismatch = compareShownPrices(page.card, page.offer)
    if (mismatch) rollback.push(`${page.path}: ${mismatch}`)
    if (
      page.slug === 'el-yunque' &&
      ((page.card.kind === 'amount' && page.card.value === EL_YUNQUE_SNAPSHOT_PRICE) ||
        (page.offer.kind === 'amount' && page.offer.value === EL_YUNQUE_SNAPSHOT_PRICE))
    ) {
      rollback.push(`${page.path}: snapshot price ${EL_YUNQUE_SNAPSHOT_PRICE}`)
    }
  }

  for (const slug of TOUR_SLUGS) {
    const en = parsed.find(page => page.slug === slug && page.locale === 'en')
    for (const locale of ['es', 'fr'] as const) {
      const other = parsed.find(page => page.slug === slug && page.locale === locale)
      if (!en || !other) {
        rollback.push(`missing ${locale} /tours/${slug}`)
        continue
      }
      if (priceLabel(en.card) !== priceLabel(other.card) || priceLabel(en.offer) !== priceLabel(other.offer)) {
        rollback.push(`${locale.toUpperCase()} /tours/${slug} ${priceLabel(other.card)} != EN ${priceLabel(en.card)}`)
      }
    }
  }

  const kvEmpty = !docHasPrice(kv.hourly) && !docHasPrice(kv.lastKnown)
  const anyAmount = parsed.some(page => page.card.kind === 'amount' || page.offer.kind === 'amount')
  if (kvEmpty && !anyAmount && rollback.length === 0) {
    return { rollback: [], kvMissing: true }
  }

  if (!kvEmpty) {
    for (const page of parsed) {
      if (!page.slug || (!docHasSlug(kv.hourly, page.slug) && !docHasSlug(kv.lastKnown, page.slug))) continue
      if (page.card.kind === 'hidden' && page.offer.kind === 'hidden') {
        rollback.push(`${page.path}: card price missing`)
      }
    }
  }

  return { rollback, kvMissing: false }
}

function watchOfferLabel(price: OfferPrice): string {
  if (price.kind === 'amount') return String(price.value)
  if (price.kind === 'hidden') return 'omitted'
  return 'missing'
}

function liveUnit(doc: KvPriceDoc, slug: string): number | null {
  const price = doc?.tours?.[slug]?.price
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return null
  return price
}

/** How long the current KV amount has been the live price. A missing `since` uses the document time. */
function livePriceAgeMs(doc: KvPriceDoc, slug: string, now: Date): number {
  const since = doc?.tours?.[slug]?.since
  const raw = typeof since === 'string' && since.length > 0 ? since : doc?.updatedAt
  const ts = raw ? Date.parse(raw) : Number.NaN
  if (!Number.isFinite(ts)) return Number.POSITIVE_INFINITY
  return now.getTime() - ts
}

/**
 * Six-hour watch. No deploy and no rollback. Each string is one failure.
 * "KV price missing", "KV price stale: last update <date>",
 * "Offer.price 77 ≠ card 85", and
 * "Page price 85 ≠ KV live price 90: page not revalidating" are logged as-is.
 * The last one waits until the KV amount has been unchanged for more than 2 hours.
 */
export function auditPriceWatch(input: {
  now: Date
  hourly: KvPriceDoc
  pages: ReadonlyArray<{ path: string; html: string }>
}): string[] {
  const problems: string[] = []
  const live = docHasPrice(input.hourly)
  if (!live) {
    problems.push('KV price missing')
  } else {
    const updatedAt = input.hourly?.updatedAt
    const ts = updatedAt ? Date.parse(updatedAt) : Number.NaN
    if (!Number.isFinite(ts) || input.now.getTime() - ts > PRICE_WATCH_STALE_MS) {
      problems.push(`KV price stale: last update ${updatedAt ?? 'unknown'}`)
    }
  }

  for (const page of input.pages) {
    const card = cardPrice(page.html)
    const offer = offerPrice(page.html)
    if (card.kind === 'hidden' && offer.kind === 'hidden') {
      if (live) problems.push(`${page.path}: card price missing`)
    } else if (!(card.kind === 'amount' && offer.kind === 'amount' && card.value === offer.value)) {
      const shown = card.kind === 'amount' ? String(card.value) : card.kind === 'hidden' ? 'hidden' : 'missing'
      problems.push(`Offer.price ${watchOfferLabel(offer)} ≠ card ${shown}`)
    }

    const slug = parseTourPath(page.path)?.slug
    const kvPrice = slug ? liveUnit(input.hourly, slug) : null
    if (kvPrice == null || slug == null) continue
    if (livePriceAgeMs(input.hourly, slug, input.now) <= PAGE_KV_LAG_MS) continue
    const shown = new Set<number>()
    if (card.kind === 'amount') shown.add(card.value)
    if (offer.kind === 'amount') shown.add(offer.value)
    for (const pagePrice of shown) {
      if (pagePrice === kvPrice) continue
      problems.push(`Page price ${pagePrice} ≠ KV live price ${kvPrice}: page not revalidating`)
    }
  }
  return problems
}
