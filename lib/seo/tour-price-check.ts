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
  if (card.kind === 'missing') return card.detail
  if (offer.kind === 'missing') return offer.detail
  if (card.kind === 'hidden' && offer.kind === 'hidden') return null
  if (card.kind === 'amount' && offer.kind === 'amount' && card.value === offer.value) return null
  const shown = card.kind === 'hidden' ? 'hidden' : String(card.value)
  const published = offer.kind === 'hidden' ? 'omitted' : String(offer.value)
  return `Offer.price ${published} != card ${shown}`
}
