#!/usr/bin/env node
// After deploy, every sitemap URL must land on HTTP 200. Each origin is
// checked with no cookie, with NEXT_LOCALE=es, and with NEXT_LOCALE=fr.
// Redirects are followed. A non-200 landing status fails the deploy.
// Locs in the sitemap are absolute casaventuras.com URLs; each pass
// rewrites them onto the origin whose sitemap was fetched.
// Tour pages are fetched once more: Offer.price must equal the stat-row
// price. A mismatch fails this same deploy.

import {
  checkSitemapStatuses,
  SITEMAP_CHECK_COOKIES,
  SITEMAP_CHECK_ORIGINS,
} from '../lib/seo/warm-sitemap.ts'
import { appendFileSync } from 'node:fs'
import {
  auditDeployedTourPages,
  KV_PRICE_MISSING_MESSAGE,
  type KvPriceDoc,
} from '../lib/seo/tour-price-check.ts'
import {
  HIT_FOLLOW_UP_ATTEMPTS,
  HIT_RETRY_PAUSE_MS,
  followUpHitFailure,
  originRequiresHtmlCacheHit,
  sleep,
} from '../lib/seo/edge-cache-check.ts'

function originsFromEnv(): string[] {
  const raw = process.env.SITEMAP_CHECK_ORIGINS
  if (!raw) return [...SITEMAP_CHECK_ORIGINS]
  return raw.split(',').map(origin => origin.trim()).filter(Boolean)
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`GET ${url} returned HTTP ${response.status}`)
  return response.text()
}

async function fetchPage(url: string, cookie: string | null): Promise<number> {
  const headers: Record<string, string> = { accept: 'text/html' }
  if (cookie) headers.cookie = cookie
  const requireHit = originRequiresHtmlCacheHit(url)
  const prime = await fetch(url, {
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  })
  let status = prime.status
  const followUps: { status: number; cache: string | null }[] = []
  const attempts = requireHit ? HIT_FOLLOW_UP_ATTEMPTS : 1
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await sleep(HIT_RETRY_PAUSE_MS)
    const response = await fetch(url, {
      headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
    })
    status = response.status
    followUps.push({ status, cache: response.headers.get('x-cv-cache') })
    if (requireHit && status === 200 && response.headers.get('x-cv-cache') === 'HIT') break
  }
  const problem = followUpHitFailure(requireHit, followUps)
  if (problem) throw new Error(`${url} ${problem}`)
  return status
}

const origins = originsFromEnv()

const TOUR_PATHS = (['el-yunque', 'catamaran', 'salsa'] as const).flatMap(slug => [
  `/tours/${slug}`,
  `/es/tours/${slug}`,
  `/fr/tours/${slug}`,
])

function setRollback(rollback: boolean): void {
  const file = process.env.GITHUB_OUTPUT
  if (!file) return
  appendFileSync(file, `rollback=${rollback ? 'true' : 'false'}\n`)
}

function asDoc(value: unknown): KvPriceDoc {
  if (!value || typeof value !== 'object') return null
  return value as KvPriceDoc
}

async function readKv(origin: string): Promise<{ hourly: KvPriceDoc; lastKnown: KvPriceDoc }> {
  try {
    const response = await fetch(new URL('/api/bokun/hourly-prices', origin), {
      headers: { accept: 'application/json' },
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) return { hourly: null, lastKnown: null }
    const data = (await response.json()) as { prices?: unknown; lastKnown?: unknown }
    return { hourly: asDoc(data.prices), lastKnown: asDoc(data.lastKnown) }
  } catch {
    return { hourly: null, lastKnown: null }
  }
}

async function checkTourPrices(origin: string): Promise<{ rollback: string[]; kvMissing: boolean }> {
  const kv = await readKv(origin)
  const pages = []
  for (const path of TOUR_PATHS) {
    const url = new URL(path, origin).href
    pages.push({ path, html: await fetchText(url) })
  }
  const audit = auditDeployedTourPages(pages, kv)
  for (const failure of audit.rollback) console.error(`price ${origin} ${failure}`)
  if (audit.rollback.length === 0 && !audit.kvMissing) {
    for (const path of TOUR_PATHS) console.log(`price ok ${origin}${path}`)
  }
  return audit
}

Promise.all(
  origins.map(async origin => {
    console.log(`sitemap check ${origin}`)
    const status = await checkSitemapStatuses({
      sitemapUrl: new URL('/sitemap.xml', origin).href,
      rewriteOrigin: origin,
      fetchText,
      fetchPage,
      cookies: SITEMAP_CHECK_COOKIES,
      log: message => console.log(message),
    })
    const prices = await checkTourPrices(origin)
    return { status, prices }
  }),
)
  .then(results => {
    const failures = results.flatMap(result => result.status.failures)
    const rollback = results.flatMap(result => result.prices.rollback)
    const kvMissing = results.some(result => result.prices.kvMissing)
    if (failures.length === 0 && rollback.length === 0 && !kvMissing) {
      console.log('sitemap check passed')
      process.exit(0)
    }
    if (failures.length > 0 || rollback.length > 0) {
      if (failures.length > 0) {
        console.error(`sitemap check failed: ${failures.length} URL(s)`)
        for (const failure of failures) {
          const cookie = failure.cookie ?? 'no-cookie'
          const detail = failure.detail ? ` ${failure.detail}` : ''
          console.error(`${failure.status} ${cookie} ${failure.url}${detail}`)
        }
      }
      if (rollback.length > 0) console.error(`offer price check failed: ${rollback.length}`)
      setRollback(true)
      process.exit(1)
    }
    console.error(KV_PRICE_MISSING_MESSAGE)
    setRollback(false)
    process.exit(1)
  })
  .catch(error => {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`sitemap check error: ${message}`)
    process.exit(1)
  })
