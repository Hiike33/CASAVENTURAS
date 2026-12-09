#!/usr/bin/env node
// Every six hours, read the server HTML of the three English tour pages
// and the live KV price. Fail this run when the price is missing, the
// card and Offer.price disagree, the hourly document is older than
// 24 hours, or the page price has differed from the live KV amount for
// more than 2 hours. This does not deploy and does not roll back.

import { auditPriceWatch, type KvPriceDoc } from '../lib/seo/tour-price-check.ts'

const ORIGIN = process.env.PRICE_WATCH_ORIGIN ?? 'https://casaventuras.com'
const PATHS = ['/tours/el-yunque', '/tours/catamaran', '/tours/salsa']

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { accept: 'text/html' },
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`GET ${url} returned HTTP ${response.status}`)
  return response.text()
}

async function readHourly(): Promise<KvPriceDoc> {
  try {
    const response = await fetch(new URL('/api/bokun/hourly-prices', ORIGIN), {
      headers: { accept: 'application/json' },
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) return null
    const data = (await response.json()) as { prices?: KvPriceDoc }
    return data.prices ?? null
  } catch {
    return null
  }
}

async function main(): Promise<void> {
  const pages = []
  for (const path of PATHS) {
    pages.push({ path, html: await fetchText(new URL(path, ORIGIN).href) })
  }
  const problems = auditPriceWatch({ now: new Date(), hourly: await readHourly(), pages })
  if (problems.length === 0) {
    console.log('price watch passed')
    return
  }
  for (const problem of problems) console.error(problem)
  process.exit(1)
}

main().catch(error => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(message)
  process.exit(1)
})
