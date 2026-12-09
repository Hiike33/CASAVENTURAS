// Post-deploy checks for the Workers HTML cache. A failure rolls the worker
// back through the same sitemap-check step. Cacheable 200s must observe a
// cache HIT, but only on https://casaventuras.com: the Cache API is a no-op
// on *.workers.dev. caches.default is per data center, so a HIT is retried.

import { pagePriceEqualsKv } from './tour-price-check.ts'
import { DEPLOY_ID_META } from '../http/html-edge-cache.ts'

export const GUIDE_PATH = '/guides/when-is-the-best-time-to-visit-el-yunque'

/** Follow-up requests that may land in the colo that stored the page. */
export const HIT_FOLLOW_UP_ATTEMPTS = 3

export const HIT_RETRY_PAUSE_MS = 200

/** True only for the custom domain. workers.dev does not store Cache API entries. */
export function originRequiresHtmlCacheHit(urlOrOrigin: string): boolean {
  try {
    return new URL(urlOrOrigin).hostname === 'casaventuras.com'
  } catch {
    return false
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Fail only when a HIT was required and none of the follow-ups was a HIT.
 * Non-200 follow-ups are ignored: a 404 must never be required to hit.
 */
export function followUpHitFailure(
  requireHit: boolean,
  samples: readonly { status: number; cache: string | null }[],
): string | null {
  if (!requireHit) return null
  const live = samples.filter(sample => sample.status === 200)
  if (live.length === 0) return null
  if (live.some(sample => sample.cache === 'HIT')) return null
  const shown = live.map(sample => sample.cache ?? 'none').join(', ')
  return `no cache HIT in ${live.length} follow-up(s) (${shown})`
}

export const LANGUAGE_PATHS = ['/', '/tours/el-yunque', GUIDE_PATH] as const

export const LIVE_PATHS = [
  '/api/bokun/availability?productId=448405&start=2026-05-15&end=2026-05-15',
  '/api/bokun/hourly-prices',
  '/api/bokun/starting-price?productId=448405',
  '/preview-checkout/el-yunque',
] as const

export type CacheSample = {
  status: number
  cache: string | null
  cacheControl: string | null
  vary: string | null
  location: string | null
  finalPath: string
  html: string
}

export function htmlLang(html: string): string | null {
  const match = html.match(/<html[^>]*\slang="([^"]+)"/i)
  return match?.[1] ?? null
}

export function deployIdFromHtml(html: string): string | null {
  const match = html.match(new RegExp(`<meta name="${DEPLOY_ID_META}" content="([^"]*)"`))
  return match?.[1] ?? null
}

export function parseWranglerVersionId(text: string): string | null {
  const match = text.match(/Version ID:\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i)
  return match?.[1] ?? null
}

export function secondRequestMustHit(status: number, cache: string | null): string | null {
  if (status !== 200) return null
  if (cache === 'HIT') return null
  return `second request was not a cache HIT (${cache ?? 'none'})`
}

export function localeLandingPath(locale: 'es' | 'fr', path: string): string {
  if (path === '/') return `/${locale}`
  return `/${locale}${path}`
}

function varyHas(vary: string | null, name: string): boolean {
  return (vary ?? '')
    .split(',')
    .map(part => part.trim().toLowerCase())
    .includes(name.toLowerCase())
}

export function localeRedirectFailures(label: string, samples: readonly CacheSample[]): string[] {
  const problems: string[] = []
  for (const [index, sample] of samples.entries()) {
    const where = `${label} request ${index + 1}`
    if (sample.status < 300 || sample.status >= 400) problems.push(`${where} status ${sample.status}`)
    if (sample.cache === 'HIT') problems.push(`${where} was a cache HIT`)
    if (sample.cacheControl !== 'private, no-store') problems.push(`${where} cache-control ${sample.cacheControl ?? 'none'}`)
    if (!varyHas(sample.vary, 'cookie')) problems.push(`${where} vary ${sample.vary ?? 'none'}`)
  }
  return problems
}

export function languageFailures(input: {
  path: string
  cookie: null | 'es' | 'fr'
  samples: readonly CacheSample[]
  requireHit?: boolean
}): string[] {
  const problems: string[] = []
  const expectedLang = input.cookie ?? 'en'
  const expectedPath = input.cookie ? localeLandingPath(input.cookie, input.path) : input.path
  for (const [index, sample] of input.samples.entries()) {
    const where = `${input.path} ${input.cookie ?? 'no-cookie'} request ${index + 1}`
    if (sample.status !== 200) problems.push(`${where} status ${sample.status}`)
    if (sample.finalPath !== expectedPath) problems.push(`${where} landed on ${sample.finalPath}`)
    const lang = htmlLang(sample.html)
    if (lang !== expectedLang) problems.push(`${where} lang=${lang ?? 'missing'}`)
  }
  const hit = followUpHitFailure(input.requireHit !== false, input.samples.slice(1))
  if (hit) problems.push(`${input.path} ${input.cookie ?? 'no-cookie'} ${hit}`)
  return problems
}

export function prefixedLanguageFailures(input: {
  path: string
  expected: 'es' | 'fr'
  samples: readonly CacheSample[]
  requireHit?: boolean
}): string[] {
  const problems: string[] = []
  for (const [index, sample] of input.samples.entries()) {
    const where = `${input.path} request ${index + 1}`
    if (sample.status !== 200) problems.push(`${where} status ${sample.status}`)
    if (sample.finalPath !== input.path) problems.push(`${where} landed on ${sample.finalPath}`)
    const lang = htmlLang(sample.html)
    if (lang !== input.expected) problems.push(`${where} lang=${lang ?? 'missing'}`)
  }
  const hit = followUpHitFailure(input.requireHit !== false, input.samples.slice(1))
  if (hit) problems.push(`${input.path} ${hit}`)
  return problems
}

export function priceFailures(htmls: readonly string[], kvPrice: number | null): string[] {
  if (kvPrice == null) return ['KV price missing for el-yunque']
  return htmls.flatMap((html, index) => {
    const mismatch = pagePriceEqualsKv(html, kvPrice)
    return mismatch ? [`/tours/el-yunque request ${index + 1}: ${mismatch}`] : []
  })
}

export function versionFailures(htmls: readonly string[], deployId: string): string[] {
  if (!deployId) return ['current deploy id is missing']
  return htmls.flatMap((html, index) => {
    const found = deployIdFromHtml(html)
    if (found === deployId) return []
    return [`deploy id request ${index + 1}: HTML ${found ?? 'missing'} != ${deployId}`]
  })
}

export function uncachedFailures(
  label: string,
  samples: readonly CacheSample[],
  expectedStatus: number,
): string[] {
  const problems: string[] = []
  for (const [index, sample] of samples.entries()) {
    const where = `${label} request ${index + 1}`
    if (sample.status !== expectedStatus) problems.push(`${where} status ${sample.status}`)
    if (sample.cache === 'HIT') problems.push(`${where} was a cache HIT`)
  }
  return problems
}
