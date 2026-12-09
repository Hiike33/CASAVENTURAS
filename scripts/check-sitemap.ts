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
  pageUrlsFromSitemap,
  rewriteUrlToOrigin,
  SITEMAP_CHECK_COOKIES,
  SITEMAP_CHECK_ORIGINS,
} from '../lib/seo/warm-sitemap.ts'
import { compareOfferToCard, isTourPricePath } from '../lib/seo/tour-price-check.ts'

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
  const response = await fetch(url, {
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  })
  return response.status
}

const origins = originsFromEnv()

async function checkOfferPrices(origin: string): Promise<string[]> {
  const sitemapUrl = new URL('/sitemap.xml', origin).href
  const urls = (await pageUrlsFromSitemap(fetchText, sitemapUrl))
    .map(url => rewriteUrlToOrigin(url, origin))
    .filter(url => isTourPricePath(new URL(url).pathname))
  const mismatches: string[] = []
  for (const url of urls) {
    const html = await fetchText(url)
    const mismatch = compareOfferToCard(html)
    if (mismatch) {
      console.error(`price mismatch ${url}: ${mismatch}`)
      mismatches.push(`${url}: ${mismatch}`)
    } else {
      console.log(`price ok ${url}`)
    }
  }
  return mismatches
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
    const prices = await checkOfferPrices(origin)
    return { status, prices }
  }),
)
  .then(results => {
    const failures = results.flatMap(result => result.status.failures)
    const prices = results.flatMap(result => result.prices)
    if (failures.length === 0 && prices.length === 0) {
      console.log('sitemap check passed')
      process.exit(0)
    }
    if (failures.length > 0) {
      console.error(`sitemap check failed: ${failures.length} URL(s)`)
      for (const failure of failures) {
        const cookie = failure.cookie ?? 'no-cookie'
        const detail = failure.detail ? ` ${failure.detail}` : ''
        console.error(`${failure.status} ${cookie} ${failure.url}${detail}`)
      }
    }
    if (prices.length > 0) {
      console.error(`offer price check failed: ${prices.length} tour page(s)`)
    }
    process.exit(1)
  })
  .catch(error => {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`sitemap check error: ${message}`)
    process.exit(1)
  })
