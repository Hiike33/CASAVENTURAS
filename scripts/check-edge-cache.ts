#!/usr/bin/env node
// After deploy: language, El Yunque price vs KV, the Worker version id in
// the HTML, uncached 404s, and uncached booking/preview routes. A cache HIT
// is required only on https://casaventuras.com, and that follow-up is retried.
// A failure exits 1 and asks the deploy workflow to roll back.

import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { GUIDE_PATH, HIT_FOLLOW_UP_ATTEMPTS, HIT_RETRY_PAUSE_MS, LANGUAGE_PATHS, LIVE_PATHS, languageFailures, localeRedirectFailures, originRequiresHtmlCacheHit, parseWranglerVersionId, prefixedLanguageFailures, priceFailures, sleep, uncachedFailures, versionFailures, type CacheSample } from '../lib/seo/edge-cache-check.ts'
import { SITEMAP_CHECK_ORIGINS } from '../lib/seo/warm-sitemap.ts'

function originsFromEnv(): string[] {
  const raw = process.env.SITEMAP_CHECK_ORIGINS
  if (!raw) return [...SITEMAP_CHECK_ORIGINS]
  return raw.split(',').map(origin => origin.trim()).filter(Boolean)
}

function setRollback(rollback: boolean): void {
  const file = process.env.GITHUB_OUTPUT
  if (!file) return
  appendFileSync(file, `rollback=${rollback ? 'true' : 'false'}\n`)
}

function currentDeployId(): string {
  const fromEnv = process.env.CV_DEPLOY_ID?.trim()
  if (fromEnv) return fromEnv
  const text = execFileSync('npx', ['wrangler', 'deployments', 'status'], {
    encoding: 'utf8',
    timeout: 30_000,
  })
  const id = parseWranglerVersionId(text)
  if (!id) throw new Error('could not read the current deploy id')
  return id
}

async function once(url: string, cookie: string | null, redirect: 'follow' | 'manual'): Promise<CacheSample> {
  const headers: Record<string, string> = { accept: 'text/html' }
  if (cookie) headers.cookie = cookie
  const response = await fetch(url, { headers, redirect, signal: AbortSignal.timeout(20_000) })
  const html = redirect === 'follow' ? await response.text() : ''
  const finalPath = new URL(response.url || url).pathname
  return {
    status: response.status,
    cache: response.headers.get('x-cv-cache'),
    cacheControl: response.headers.get('cache-control'),
    vary: response.headers.get('vary'),
    location: response.headers.get('location'),
    finalPath,
    html,
  }
}

async function probe(
  url: string,
  cookie: string | null,
  redirect: 'follow' | 'manual',
  requireHit: boolean,
): Promise<CacheSample[]> {
  const samples = [await once(url, cookie, redirect)]
  const attempts = requireHit && redirect === 'follow' ? HIT_FOLLOW_UP_ATTEMPTS : 1
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await sleep(HIT_RETRY_PAUSE_MS)
    samples.push(await once(url, cookie, redirect))
    const last = samples[samples.length - 1]
    if (requireHit && last.status === 200 && last.cache === 'HIT') break
  }
  return samples
}

function kvPrice(data: { prices?: { tours?: Record<string, { price?: number }> } | null }): number | null {
  const price = data.prices?.tours?.['el-yunque']?.price
  return typeof price === 'number' && Number.isFinite(price) ? price : null
}

async function checkOrigin(origin: string, deployId: string): Promise<string[]> {
  const problems: string[] = []
  const requireHit = originRequiresHtmlCacheHit(origin)
  for (const path of LANGUAGE_PATHS) {
    const bare = await probe(new URL(path, origin).href, null, 'follow', requireHit)
    problems.push(...languageFailures({ path, cookie: null, samples: bare, requireHit }))
    for (const cookie of ['es', 'fr'] as const) {
      const redirect = await probe(new URL(path, origin).href, `NEXT_LOCALE=${cookie}`, 'manual', false)
      problems.push(...localeRedirectFailures(`${origin}${path} NEXT_LOCALE=${cookie}`, redirect))
      const landed = await probe(new URL(path, origin).href, `NEXT_LOCALE=${cookie}`, 'follow', requireHit)
      problems.push(...languageFailures({ path, cookie, samples: landed, requireHit }))
    }
  }

  for (const locale of ['es', 'fr'] as const) {
    for (const path of LANGUAGE_PATHS) {
      const prefixed = path === '/' ? `/${locale}` : `/${locale}${path}`
      for (const cookie of [null, 'NEXT_LOCALE=en', 'NEXT_LOCALE=es', 'NEXT_LOCALE=fr'] as const) {
        const samples = await probe(new URL(prefixed, origin).href, cookie, 'follow', requireHit)
        problems.push(
          ...prefixedLanguageFailures({ path: prefixed, expected: locale, samples, requireHit }).map(line => `${cookie ?? 'no-cookie'} ${line}`),
        )
      }
    }
  }

  const priceSamples = await probe(new URL('/tours/el-yunque', origin).href, null, 'follow', requireHit)
  let live: number | null = null
  const priceApi = await probe(new URL('/api/bokun/hourly-prices', origin).href, null, 'follow', false)
  problems.push(...uncachedFailures(`${origin}/api/bokun/hourly-prices`, priceApi, 200))
  try {
    const response = await fetch(new URL('/api/bokun/hourly-prices', origin), {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(20_000),
    })
    live = kvPrice((await response.json()) as { prices?: { tours?: Record<string, { price?: number }> } | null })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    problems.push(`${origin} KV read failed: ${message}`)
  }
  problems.push(...priceFailures(priceSamples.map(sample => sample.html), live).map(line => `${origin} ${line}`))
  problems.push(...versionFailures(priceSamples.map(sample => sample.html), deployId).map(line => `${origin} ${line}`))

  const missing = await probe(new URL('/es/guides/does-not-exist', origin).href, null, 'manual', false)
  problems.push(...uncachedFailures(`${origin}/es/guides/does-not-exist`, missing, 404))

  for (const path of LIVE_PATHS) {
    if (path === '/api/bokun/hourly-prices') continue
    const samples = await probe(new URL(path, origin).href, null, 'manual', false)
    const expected = path.startsWith('/api/') ? 200 : 200
    problems.push(...uncachedFailures(`${origin}${path}`, samples, expected))
  }

  for (const line of problems) console.error(line)
  return problems
}

const origins = originsFromEnv()

Promise.resolve()
  .then(async () => {
    const deployId = currentDeployId()
    console.log(`edge cache check deploy ${deployId}`)
    const groups = await Promise.all(origins.map(origin => checkOrigin(origin, deployId)))
    const problems = groups.flat()
    if (problems.length === 0) {
      console.log('edge cache check passed')
      return
    }
    console.error(`edge cache check failed: ${problems.length}`)
    setRollback(true)
    process.exit(1)
  })
  .catch(error => {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`edge cache check error: ${message}`)
    setRollback(true)
    process.exit(1)
  })
