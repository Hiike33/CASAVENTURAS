import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  auditDeployedTourPages,
  auditPriceWatch,
  compareOfferToCard,
  EL_YUNQUE_SNAPSHOT_PRICE,
  isTourPricePath,
  KV_PRICE_MISSING_MESSAGE,
  PAGE_KV_LAG_MS,
  PRICE_WATCH_STALE_MS,
} from './tour-price-check.ts'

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

function page(path: string, amount: string, price?: number): { path: string; html: string } {
  const label = path.includes('/fr/') ? 'Par personne' : path.includes('/es/') ? 'Por persona' : 'Per person'
  return { path, html: stat(amount, label) + offer(price) }
}

const KV85 = {
  hourly: { updatedAt: '2026-12-09T00:00:00.000Z', tours: { 'el-yunque': { price: 85 }, catamaran: { price: 2000 }, salsa: { price: 22 } } },
  lastKnown: null,
}

test('deploy audit rolls back on mismatch, snapshot 77, and locale drift', () => {
  const mismatch = auditDeployedTourPages([page('/tours/el-yunque', '$85', 77)], KV85)
  assert.match(mismatch.rollback.join('\n'), /Offer\.price 77 != card 85/)
  assert.match(mismatch.rollback.join('\n'), /snapshot price 77/)
  assert.equal(mismatch.kvMissing, false)

  const sameSnapshot = auditDeployedTourPages(
    [
      page('/tours/el-yunque', '$77', 77),
      page('/es/tours/el-yunque', '$77', 77),
      page('/fr/tours/el-yunque', '$77', 77),
      page('/tours/catamaran', '$2000', 2000),
      page('/es/tours/catamaran', '$2000', 2000),
      page('/fr/tours/catamaran', '$2000', 2000),
      page('/tours/salsa', '$22', 22),
      page('/es/tours/salsa', '$22', 22),
      page('/fr/tours/salsa', '$22', 22),
    ],
    KV85,
  )
  assert.equal(sameSnapshot.kvMissing, false)
  assert.ok(sameSnapshot.rollback.some(line => line.includes('snapshot price 77')))
  assert.equal(EL_YUNQUE_SNAPSHOT_PRICE, 77)

  const drift = auditDeployedTourPages(
    [
      page('/tours/el-yunque', '$85', 85),
      page('/es/tours/el-yunque', '$90', 90),
      page('/fr/tours/el-yunque', '$85', 85),
      page('/tours/catamaran', '$2000', 2000),
      page('/es/tours/catamaran', '$2000', 2000),
      page('/fr/tours/catamaran', '$2000', 2000),
      page('/tours/salsa', '$22', 22),
      page('/es/tours/salsa', '$22', 22),
      page('/fr/tours/salsa', '$22', 22),
    ],
    KV85,
  )
  assert.match(drift.rollback.join('\n'), /ES \/tours\/el-yunque 90 != EN 85/)
})

test('empty KV with no shown price does not ask for a rollback', () => {
  const hidden = (path: string) => page(path, 'See live prices')
  const audit = auditDeployedTourPages(
    [
      hidden('/tours/el-yunque'),
      { path: '/es/tours/el-yunque', html: stat('Ver precios en vivo', 'Por persona') + offer() },
      { path: '/fr/tours/el-yunque', html: stat('Voir les prix en direct', 'Par personne') + offer() },
      hidden('/tours/catamaran'),
      { path: '/es/tours/catamaran', html: stat('Ver precios en vivo', 'Por persona') + offer() },
      { path: '/fr/tours/catamaran', html: stat('Voir les prix en direct', 'Par personne') + offer() },
      hidden('/tours/salsa'),
      { path: '/es/tours/salsa', html: stat('Ver precios en vivo', 'Por persona') + offer() },
      { path: '/fr/tours/salsa', html: stat('Voir les prix en direct', 'Par personne') + offer() },
    ],
    { hourly: null, lastKnown: null },
  )
  assert.deepEqual(audit.rollback, [])
  assert.equal(audit.kvMissing, true)
  assert.equal(KV_PRICE_MISSING_MESSAGE, 'KV price missing: check bokun-hourly-prices / BOKUN_PRICES binding')
})

test('a hidden card while KV has a price rolls back', () => {
  const audit = auditDeployedTourPages([page('/tours/el-yunque', 'See live prices')], KV85)
  assert.match(audit.rollback.join('\n'), /card price missing/)
  assert.equal(audit.kvMissing, false)
})

test('the six-hour watch names a missing price, a stale KV document, and a mismatch', () => {
  const now = new Date('2026-12-09T12:00:00.000Z')
  const html = stat('$85', 'Per person') + offer(85)
  const pages = [
    { path: '/tours/el-yunque', html },
    { path: '/tours/catamaran', html: stat('$2000', 'Per booking') + offer(2000) },
    { path: '/tours/salsa', html: stat('$22', 'Per person') + offer(22) },
  ]
  assert.deepEqual(auditPriceWatch({ now, hourly: null, pages }), ['KV price missing'])

  const fresh = { updatedAt: now.toISOString(), tours: { 'el-yunque': { price: 85 } } }
  assert.deepEqual(auditPriceWatch({ now, hourly: fresh, pages: [{ path: '/tours/el-yunque', html }] }), [])

  const exact = { updatedAt: new Date(now.getTime() - PRICE_WATCH_STALE_MS).toISOString(), tours: { 'el-yunque': { price: 85 } } }
  assert.deepEqual(auditPriceWatch({ now, hourly: exact, pages: [{ path: '/tours/el-yunque', html }] }), [])

  const stale = { updatedAt: '2026-12-08T00:00:00.000Z', tours: { 'el-yunque': { price: 85 } } }
  assert.deepEqual(auditPriceWatch({ now, hourly: stale, pages: [{ path: '/tours/el-yunque', html }] }), [
    'KV price stale: last update 2026-12-08T00:00:00.000Z',
  ])

  const drifted = auditPriceWatch({
    now,
    hourly: fresh,
    pages: [{ path: '/tours/el-yunque', html: stat('$85', 'Per person') + offer(77) }],
  })
  assert.deepEqual(drifted, ['Offer.price 77 ≠ card 85'])

  const aged = {
    updatedAt: now.toISOString(),
    tours: { 'el-yunque': { price: 90, since: new Date(now.getTime() - PAGE_KV_LAG_MS).toISOString() } },
  }
  assert.deepEqual(
    auditPriceWatch({ now, hourly: aged, pages: [{ path: '/tours/el-yunque', html }] }),
    [],
  )
  const late = {
    updatedAt: now.toISOString(),
    tours: { 'el-yunque': { price: 90, since: new Date(now.getTime() - PAGE_KV_LAG_MS - 1).toISOString() } },
  }
  assert.deepEqual(auditPriceWatch({ now, hourly: late, pages: [{ path: '/tours/el-yunque', html }] }), [
    'Page price 85 ≠ KV live price 90: page not revalidating',
  ])
})

test('the sitemap check compares Offer.price and a failure still rolls the worker back', () => {
  const script = readFileSync(resolve(root, 'scripts/check-sitemap.ts'), 'utf8')
  const workflow = readFileSync(resolve(root, '.github/workflows/deploy-cloudflare.yml'), 'utf8')
  assert.match(script, /auditDeployedTourPages/)
  assert.match(script, /KV_PRICE_MISSING_MESSAGE/)
  assert.match(script, /setRollback\(false\)/)
  const checkAt = workflow.indexOf('- name: Fail deploy if a sitemap URL is not 200')
  const rollbackAt = workflow.indexOf('- name: Roll back the worker if a sitemap URL is not 200')
  const checkStep = workflow.slice(checkAt, rollbackAt)
  assert.match(checkStep, /id:\s*sitemap-check/)
  assert.match(checkStep, /scripts\/check-sitemap\.ts/)
  assert.doesNotMatch(checkStep, /continue-on-error/)
  const rollbackEnd = workflow.indexOf('\n      - name:', rollbackAt + 1)
  const rollbackStep = workflow.slice(rollbackAt, rollbackEnd === -1 ? undefined : rollbackEnd)
  assert.match(rollbackStep, /steps\.sitemap-check\.outcome == 'failure'/)
  assert.match(rollbackStep, /steps\.sitemap-check\.outputs\.rollback != 'false'/)

  const watch = readFileSync(resolve(root, '.github/workflows/price-watch.yml'), 'utf8')
  assert.match(watch, /cron: '0 \*\/6 \* \* \*'/)
  assert.match(watch, /scripts\/check-price-watch\.ts/)
  assert.doesNotMatch(watch, /wrangler rollback/)
  assert.doesNotMatch(watch, /wrangler deploy/)
})
