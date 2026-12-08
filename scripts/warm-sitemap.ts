#!/usr/bin/env node
// After deploy, request every URL in sitemap.xml once so the edge cache is
// warm. A failed request is logged and must not fail the deploy.

import { warmSitemap } from '../lib/seo/warm-sitemap.ts'

const origin = process.env.WARM_ORIGIN ?? 'https://casaventuras.elie-belkheir.workers.dev'
const sitemapUrl = new URL('/sitemap.xml', origin).href

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`GET ${url} returned HTTP ${response.status}`)
  return response.text()
}

async function fetchPage(url: string): Promise<number> {
  const response = await fetch(url, {
    headers: { accept: 'text/html' },
    signal: AbortSignal.timeout(20_000),
  })
  return response.status
}

warmSitemap({ sitemapUrl, fetchText, fetchPage, log: message => console.log(message) })
  .then(results => {
    const failed = results.filter(item => item.status === 'error' || (typeof item.status === 'number' && item.status >= 400))
    console.log(`warm done: ${results.length} url(s), ${failed.length} failed`)
    process.exit(0)
  })
  .catch(error => {
    const message = error instanceof Error ? error.message : String(error)
    console.log(`warm error: ${message}`)
    process.exit(0)
  })
