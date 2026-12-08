#!/usr/bin/env node
// After deploy, every sitemap URL must land on HTTP 200. Run once with no
// cookie, once with NEXT_LOCALE=es, and once with NEXT_LOCALE=fr.
// Redirects are followed. A non-200 landing status fails the deploy.

import { checkSitemapStatuses, SITEMAP_CHECK_COOKIES } from '../lib/seo/warm-sitemap.ts'

const origin = process.env.WARM_ORIGIN ?? 'https://casaventuras.elie-belkheir.workers.dev'
const sitemapUrl = new URL('/sitemap.xml', origin).href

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

checkSitemapStatuses({
  sitemapUrl,
  fetchText,
  fetchPage,
  cookies: SITEMAP_CHECK_COOKIES,
  log: message => console.log(message),
})
  .then(result => {
    if (result.ok) {
      console.log('sitemap check passed')
      process.exit(0)
    }
    console.error(`sitemap check failed: ${result.failures.length} URL(s)`)
    for (const failure of result.failures) {
      const cookie = failure.cookie ?? 'no-cookie'
      const detail = failure.detail ? ` ${failure.detail}` : ''
      console.error(`${failure.status} ${cookie} ${failure.url}${detail}`)
    }
    process.exit(1)
  })
  .catch(error => {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`sitemap check error: ${message}`)
    process.exit(1)
  })
