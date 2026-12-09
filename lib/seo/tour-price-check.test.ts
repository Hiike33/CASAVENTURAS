import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareOfferToCard, isTourPricePath } from './tour-price-check.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function stat(amount: string, label: string): string {
  return `<div class="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#e8e8e8]"><div class="bg-[#f5f5f5] text-center py-6 px-4"><p class="text-[22px] font-light text-[#111] tracking-tight leading-tight">${amount}</p><p class="text-[9.5px] font-medium tracking-[0.14em] uppercase text-[#248D6C] mt-1">${label}</p></div></div>`
}

function offer(price?: number): string {
  const body = price === undefined
    ? '{"@context":"https://schema.org","@type":["TouristTrip","Product"],"offers":{"@type":"Offer","priceCurrency":"USD","availability":"https://schema.org/InStock","url":"https://casaventuras.com/tours/el-yunque"}}'
    : `{"@context":"https://schema.org","@type":["TouristTrip","Product"],"offers":{"@type":"Offer","price":${price},"priceCurrency":"USD","availability":"https://schema.org/InStock","url":"https://casaventuras.com/tours/el-yunque"}}`
  return `<script type="application/ld+json">${body}</script>`
}

test('tour price paths are the three tours in each locale', () => {
  assert.equal(isTourPricePath('/tours/el-yunque'), true)
  assert.equal(isTourPricePath('/es/tours/salsa'), true)
  assert.equal(isTourPricePath('/fr/tours/catamaran'), true)
  assert.equal(isTourPricePath('/tours/el-yunque/'), false)
  assert.equal(isTourPricePath('/guides/el-yunque'), false)
})

test('a hidden card matches an Offer that omits price', () => {
  assert.equal(compareOfferToCard(stat('See live prices', 'Per person') + offer()), null)
  assert.equal(compareOfferToCard(stat('Ver precios en vivo', 'Por persona') + offer()), null)
  assert.equal(compareOfferToCard(stat('Voir les prix en direct', 'Par personne') + offer()), null)
  assert.equal(compareOfferToCard(stat('See live prices', 'Per booking') + offer()), null)
})

test('the same dollar amount on the card and the Offer passes', () => {
  assert.equal(compareOfferToCard(stat('$85', 'Per person') + offer(85)), null)
  assert.equal(compareOfferToCard(stat('$2000', 'Par réservation') + offer(2000)), null)
})

test('a snapshot Offer price fails when the card shows another amount or hides it', () => {
  assert.equal(
    compareOfferToCard(stat('See live prices', 'Per person') + offer(77)),
    'Offer.price 77 != card hidden',
  )
  assert.equal(
    compareOfferToCard(stat('$85', 'Per person') + offer(77)),
    'Offer.price 77 != card 85',
  )
  assert.equal(
    compareOfferToCard(stat('$85', 'Por persona') + offer()),
    'Offer.price omitted != card 85',
  )
})

test('a tour page without a stat or an Offer fails closed', () => {
  assert.match(compareOfferToCard(offer(85)) ?? '', /tour price stat not found/)
  assert.match(compareOfferToCard(stat('$85', 'Per person')) ?? '', /TouristTrip Offer not found/)
})

test('the sitemap check compares Offer.price and a failure still rolls the worker back', () => {
  const script = readFileSync(resolve(root, 'scripts/check-sitemap.ts'), 'utf8')
  const workflow = readFileSync(resolve(root, '.github/workflows/deploy-cloudflare.yml'), 'utf8')
  assert.match(script, /compareOfferToCard/)
  assert.match(script, /isTourPricePath/)
  const checkAt = workflow.indexOf('- name: Fail deploy if a sitemap URL is not 200')
  const rollbackAt = workflow.indexOf('- name: Roll back the worker if a sitemap URL is not 200')
  const checkStep = workflow.slice(checkAt, rollbackAt)
  assert.match(checkStep, /id:\s*sitemap-check/)
  assert.match(checkStep, /scripts\/check-sitemap\.ts/)
  assert.doesNotMatch(checkStep, /continue-on-error/)
  const rollbackEnd = workflow.indexOf('\n      - name:', rollbackAt + 1)
  const rollbackStep = workflow.slice(rollbackAt, rollbackEnd === -1 ? undefined : rollbackEnd)
  assert.match(rollbackStep, /steps\.sitemap-check\.outcome == 'failure'/)
})
