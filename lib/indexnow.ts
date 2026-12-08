// IndexNow ping after a Cloudflare deploy. The key file in public/ is the
// verification document at https://casaventuras.com/<key>.txt. Failures here
// are logged and never fail the deploy.
//
// Only URLs whose sitemap lastmod changed since the previous deploy are
// submitted. The previous url → lastmod map is stored in the existing
// BOKUN_PRICES KV namespace under INDEXNOW_KV_KEY. A missing key is the
// first run: guide articles, tour pages, and the three homepages.

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const INDEXNOW_HOST = 'casaventuras.com'
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
export const SITEMAP_URLS = [
  'https://casaventuras.com/sitemap.xml',
  'https://casaventuras.elie-belkheir.workers.dev/sitemap.xml',
] as const

// Same namespace as hourly prices (wrangler.jsonc BOKUN_PRICES). The key
// does not overlap bokun-hourly-prices or bokun-last-known-prices.
export const INDEXNOW_KV_NAMESPACE_ID = 'd2eec831c4c14b04a0b248e89fa9ac44'
export const INDEXNOW_KV_KEY = 'indexnow-lastmod'

export const INDEXNOW_KEY_FILE = /^[0-9a-f]{32}\.txt$/
const URLS_PER_REQUEST = 10_000
const DEFAULT_PUBLIC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../public')
const DAY = /^\d{4}-\d{2}-\d{2}$/

export type LastmodMap = Record<string, string>

export function extractLocs(xml: string): string[] {
  const locs: string[] = []
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(xml)) !== null) {
    locs.push(decodeXml(match[1]))
  }
  return locs
}

export function extractUrlEntries(xml: string): Array<{ loc: string; lastmod: string }> {
  const entries: Array<{ loc: string; lastmod: string }> = []
  const re = /<url\b[^>]*>([\s\S]*?)<\/url>/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(xml)) !== null) {
    const block = match[1]
    const locMatch = /<loc>\s*([^<\s]+)\s*<\/loc>/i.exec(block)
    if (!locMatch) continue
    const lastmodMatch = /<lastmod>\s*([^<\s]+)\s*<\/lastmod>/i.exec(block)
    entries.push({
      loc: decodeXml(locMatch[1]),
      lastmod: lastmodMatch ? lastmodDay(decodeXml(lastmodMatch[1])) : '',
    })
  }
  return entries
}

export function lastmodDay(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim())
  return match ? match[1] : value.trim()
}

export function isSitemapIndex(xml: string): boolean {
  return /<sitemapindex[\s>]/i.test(xml)
}

export function urlsForHost(locs: readonly string[], host = INDEXNOW_HOST): string[] {
  const seen = new Set<string>()
  const urls: string[] = []
  for (const loc of locs) {
    let parsed: URL
    try {
      parsed = new URL(loc)
    } catch {
      continue
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== host) continue
    if (seen.has(parsed.href)) continue
    seen.add(parsed.href)
    urls.push(parsed.href)
  }
  return urls
}

// Sitemap locs are submitted as written. URL.href would turn the bare
// origin into https://casaventuras.com/, and the canonical home has no slash.
export function indexNowUrl(loc: string, host = INDEXNOW_HOST): string | null {
  let parsed: URL
  try {
    parsed = new URL(loc)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== host) return null
  return loc
}

export function isFirstRunIndexNowUrl(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== INDEXNOW_HOST) return false
  const path = parsed.pathname
  if (path === '/' || path === '/es' || path === '/fr') return true
  if (/^\/(?:(?:es|fr)\/)?tours\/[^/]+$/.test(path)) return true
  if (/^\/(?:(?:es|fr)\/)?guides\/[^/]+$/.test(path)) return true
  return false
}

export function selectIndexNowUrls(current: LastmodMap, previous: LastmodMap | null): string[] {
  if (!previous || Object.keys(previous).length === 0) {
    return Object.keys(current).filter(isFirstRunIndexNowUrl).sort()
  }
  return Object.keys(current).filter(url => previous[url] !== current[url]).sort()
}

export function parseLastmodMap(text: string): LastmodMap | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const map: LastmodMap = {}
  for (const [url, day] of Object.entries(data)) {
    if (typeof day !== 'string' || !DAY.test(day)) return null
    if (!indexNowUrl(url)) return null
    map[url] = day
  }
  return map
}

export function buildIndexNowPayload(key: string, urlList: readonly string[]) {
  return {
    host: INDEXNOW_HOST,
    key,
    keyLocation: `https://${INDEXNOW_HOST}/${key}.txt`,
    urlList: [...urlList],
  }
}

export function readIndexNowKey(publicDir = DEFAULT_PUBLIC_DIR): string {
  const names = readdirSync(publicDir).filter(name => INDEXNOW_KEY_FILE.test(name))
  if (names.length !== 1) {
    throw new Error(`expected one 32-hex IndexNow key file in public/, found ${names.length}`)
  }
  const filename = names[0]
  const key = filename.slice(0, -4)
  const body = readFileSync(join(publicDir, filename), 'utf8')
  if (body !== key) {
    throw new Error('IndexNow key file contents do not match its filename')
  }
  return key
}

export type FetchText = (url: string) => Promise<string>
export type KvFetch = (url: string, init?: RequestInit) => Promise<{ status: number; text: () => Promise<string> }>

function kvValueUrl(accountId: string): string {
  return `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces/${INDEXNOW_KV_NAMESPACE_ID}/values/${INDEXNOW_KV_KEY}`
}

export async function readLastmodFromKv(options?: {
  env?: NodeJS.ProcessEnv
  fetch?: KvFetch
}): Promise<LastmodMap | null> {
  const env = options?.env ?? process.env
  const token = env.CLOUDFLARE_API_TOKEN
  const account = env.CLOUDFLARE_ACCOUNT_ID
  if (!token || !account) return null
  const fetchFn = options?.fetch ?? fetch
  const response = await fetchFn(kvValueUrl(account), {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20_000),
  })
  if (response.status === 404) return null
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`KV read HTTP ${response.status}`)
  }
  const map = parseLastmodMap(await response.text())
  if (!map) throw new Error('KV lastmod map is not url → YYYY-MM-DD')
  return map
}

export async function writeLastmodToKv(
  map: LastmodMap,
  options?: { env?: NodeJS.ProcessEnv; fetch?: KvFetch },
): Promise<void> {
  const env = options?.env ?? process.env
  const token = env.CLOUDFLARE_API_TOKEN
  const account = env.CLOUDFLARE_ACCOUNT_ID
  if (!token || !account) {
    throw new Error('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are required to store the lastmod map')
  }
  const fetchFn = options?.fetch ?? fetch
  const response = await fetchFn(kvValueUrl(account), {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'text/plain' },
    body: JSON.stringify(map),
    signal: AbortSignal.timeout(20_000),
  })
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`KV write HTTP ${response.status}`)
  }
}

export async function collectLastmodMap(
  fetchText: FetchText,
  sitemapUrls: readonly string[] = SITEMAP_URLS,
): Promise<LastmodMap> {
  let lastError: unknown
  for (const sitemapUrl of sitemapUrls) {
    try {
      const xml = await fetchText(sitemapUrl)
      const entries = isSitemapIndex(xml)
        ? (await Promise.all(extractLocs(xml).map(async child => extractUrlEntries(await fetchText(child))))).flat()
        : extractUrlEntries(xml)
      const map: LastmodMap = {}
      for (const entry of entries) {
        const url = indexNowUrl(entry.loc)
        if (!url || url in map) continue
        map[url] = entry.lastmod
      }
      if (Object.keys(map).length === 0) {
        throw new Error(`sitemap ${sitemapUrl} contained no ${INDEXNOW_HOST} URLs`)
      }
      return map
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error ? lastError : new Error('sitemap fetch failed')
}

export async function collectPageUrls(
  fetchText: FetchText,
  sitemapUrls: readonly string[] = SITEMAP_URLS,
): Promise<string[]> {
  return Object.keys(await collectLastmodMap(fetchText, sitemapUrls))
}

export async function postIndexNow(
  post: (body: string) => Promise<{ status: number }>,
  key: string,
  urlList: readonly string[],
  log: (message: string) => void,
): Promise<number[]> {
  if (urlList.length === 0) {
    log(`IndexNow: no ${INDEXNOW_HOST} URLs in the sitemap; skipping POST`)
    return []
  }
  const statuses: number[] = []
  for (let offset = 0; offset < urlList.length; offset += URLS_PER_REQUEST) {
    const body = JSON.stringify(buildIndexNowPayload(key, urlList.slice(offset, offset + URLS_PER_REQUEST)))
    const response = await post(body)
    log(`IndexNow HTTP status: ${response.status}`)
    statuses.push(response.status)
  }
  return statuses
}

export async function runIndexNow(options?: {
  publicDir?: string
  log?: (message: string) => void
  fetchText?: FetchText
  post?: (body: string) => Promise<{ status: number }>
  loadPrevious?: () => Promise<LastmodMap | null>
  savePrevious?: (map: LastmodMap) => Promise<void>
}): Promise<number> {
  const log = options?.log ?? (message => console.log(message))
  try {
    const key = readIndexNowKey(options?.publicDir)
    const current = await collectLastmodMap(options?.fetchText ?? fetchSitemap)
    let previous: LastmodMap | null = null
    if (options?.loadPrevious) {
      try {
        previous = await options.loadPrevious()
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        log(`IndexNow: could not read lastmod map: ${message}`)
        previous = null
      }
    }
    const urls = selectIndexNowUrls(current, previous)
    log(`IndexNow: submitting ${urls.length} URL${urls.length === 1 ? '' : 's'}`)
    if (urls.length === 0) {
      log('IndexNow: no changed URLs; skipping POST')
      await saveMap(options?.savePrevious, current, log)
      return 0
    }
    const statuses = await postIndexNow(options?.post ?? postSitemap, key, urls, log)
    const accepted = statuses.length > 0 && statuses.every(status => status >= 200 && status < 300)
    if (accepted) {
      await saveMap(options?.savePrevious, current, log)
    } else {
      log('IndexNow: lastmod map kept so the next deploy retries these URLs')
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    log(`IndexNow error: ${message}`)
  }
  return 0
}

async function saveMap(
  save: ((map: LastmodMap) => Promise<void>) | undefined,
  map: LastmodMap,
  log: (message: string) => void,
): Promise<void> {
  if (!save) return
  try {
    await save(map)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    log(`IndexNow: could not store lastmod map: ${message}`)
  }
}

async function fetchSitemap(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!response.ok) {
    throw new Error(`GET ${url} returned HTTP ${response.status}`)
  }
  return response.text()
}

async function postSitemap(body: string): Promise<{ status: number }> {
  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body,
    signal: AbortSignal.timeout(20_000),
  })
  return { status: response.status }
}

function decodeXml(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
}
