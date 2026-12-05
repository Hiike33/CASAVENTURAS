// IndexNow ping after a Cloudflare deploy. The key file in public/ is the
// verification document at https://casaventuras.com/<key>.txt. Failures here
// are logged and never fail the deploy.

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const INDEXNOW_HOST = 'casaventuras.com'
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
export const SITEMAP_URLS = [
  'https://casaventuras.com/sitemap.xml',
  'https://casaventuras.elie-belkheir.workers.dev/sitemap.xml',
] as const

export const INDEXNOW_KEY_FILE = /^[0-9a-f]{32}\.txt$/
const URLS_PER_REQUEST = 10_000
const DEFAULT_PUBLIC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../public')

export function extractLocs(xml: string): string[] {
  const locs: string[] = []
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(xml)) !== null) {
    locs.push(decodeXml(match[1]))
  }
  return locs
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

export async function collectPageUrls(
  fetchText: FetchText,
  sitemapUrls: readonly string[] = SITEMAP_URLS,
): Promise<string[]> {
  let lastError: unknown
  for (const sitemapUrl of sitemapUrls) {
    try {
      const xml = await fetchText(sitemapUrl)
      const pages = isSitemapIndex(xml)
        ? (await Promise.all(extractLocs(xml).map(async child => urlsForHost(extractLocs(await fetchText(child)))))).flat()
        : urlsForHost(extractLocs(xml))
      const urls = urlsForHost(pages)
      if (urls.length === 0) {
        throw new Error(`sitemap ${sitemapUrl} contained no ${INDEXNOW_HOST} URLs`)
      }
      return urls
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error ? lastError : new Error('sitemap fetch failed')
}

export async function postIndexNow(
  post: (body: string) => Promise<{ status: number }>,
  key: string,
  urlList: readonly string[],
  log: (message: string) => void,
): Promise<void> {
  if (urlList.length === 0) {
    log(`IndexNow: no ${INDEXNOW_HOST} URLs in the sitemap; skipping POST`)
    return
  }
  for (let offset = 0; offset < urlList.length; offset += URLS_PER_REQUEST) {
    const body = JSON.stringify(buildIndexNowPayload(key, urlList.slice(offset, offset + URLS_PER_REQUEST)))
    const response = await post(body)
    log(`IndexNow HTTP status: ${response.status}`)
  }
}

export async function runIndexNow(options?: {
  publicDir?: string
  log?: (message: string) => void
  fetchText?: FetchText
  post?: (body: string) => Promise<{ status: number }>
}): Promise<number> {
  const log = options?.log ?? (message => console.log(message))
  try {
    const key = readIndexNowKey(options?.publicDir)
    const urls = await collectPageUrls(options?.fetchText ?? fetchSitemap)
    log(`IndexNow: submitting ${urls.length} URL${urls.length === 1 ? '' : 's'}`)
    await postIndexNow(options?.post ?? postSitemap, key, urls, log)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    log(`IndexNow error: ${message}`)
  }
  return 0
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
