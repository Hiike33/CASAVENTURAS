import { extractLocs, isSitemapIndex } from '../indexnow.ts'

export type WarmResult = { url: string; status: number | 'error'; detail?: string }

function unique(urls: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const url of urls) {
    if (seen.has(url)) continue
    seen.add(url)
    out.push(url)
  }
  return out
}

export async function pageUrlsFromSitemap(
  fetchText: (url: string) => Promise<string>,
  sitemapUrl: string,
): Promise<string[]> {
  const xml = await fetchText(sitemapUrl)
  if (!isSitemapIndex(xml)) return unique(extractLocs(xml))
  const children = extractLocs(xml)
  const pages = (await Promise.all(children.map(async child => extractLocs(await fetchText(child))))).flat()
  return unique(pages)
}

// One GET per sitemap URL. A failed request is recorded and does not throw,
// so a post-deploy warm step can keep going.
export async function warmSitemap(options: {
  sitemapUrl: string
  fetchText: (url: string) => Promise<string>
  fetchPage: (url: string) => Promise<number>
  log?: (message: string) => void
}): Promise<WarmResult[]> {
  const log = options.log ?? (() => {})
  let urls: string[]
  try {
    urls = await pageUrlsFromSitemap(options.fetchText, options.sitemapUrl)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    log(`warm sitemap failed: ${detail}`)
    return [{ url: options.sitemapUrl, status: 'error', detail }]
  }
  const results: WarmResult[] = []
  for (const url of urls) {
    try {
      const status = await options.fetchPage(url)
      log(`${status} ${url}`)
      results.push({ url, status })
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      log(`warm failed ${url}: ${detail}`)
      results.push({ url, status: 'error', detail })
    }
  }
  return results
}

// Unprefixed English URLs redirect (307) when NEXT_LOCALE is es or fr.
// Callers follow redirects and pass the landing status. Anything other
// than 200 fails the deploy, including a redirect that lands on a 404.
export const SITEMAP_CHECK_COOKIES: ReadonlyArray<string | null> = [
  null,
  'NEXT_LOCALE=es',
  'NEXT_LOCALE=fr',
]

// The worker origin and the public site. Sitemap locs are absolute
// casaventuras.com URLs, so each pass rewrites the host onto the origin
// whose sitemap was just fetched.
export const SITEMAP_CHECK_ORIGINS = [
  'https://casaventuras.elie-belkheir.workers.dev',
  'https://casaventuras.com',
] as const

export function rewriteUrlToOrigin(url: string, origin: string): string {
  const target = new URL(origin)
  const parsed = new URL(url)
  parsed.protocol = target.protocol
  parsed.hostname = target.hostname
  parsed.port = target.port
  return parsed.toString()
}

export type SitemapCheckFailure = {
  url: string
  cookie: string | null
  status: number | 'error'
  detail?: string
}

export async function checkSitemapStatuses(options: {
  sitemapUrl: string
  fetchText: (url: string) => Promise<string>
  fetchPage: (url: string, cookie: string | null) => Promise<number>
  cookies?: ReadonlyArray<string | null>
  rewriteOrigin?: string
  log?: (message: string) => void
}): Promise<{ ok: boolean; failures: SitemapCheckFailure[] }> {
  const log = options.log ?? (() => {})
  const cookies = options.cookies ?? SITEMAP_CHECK_COOKIES
  let urls: string[]
  try {
    urls = await pageUrlsFromSitemap(options.fetchText, options.sitemapUrl)
    if (options.rewriteOrigin) {
      urls = urls.map(url => rewriteUrlToOrigin(url, options.rewriteOrigin as string))
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    log(`sitemap check failed: ${detail}`)
    return {
      ok: false,
      failures: [{ url: options.sitemapUrl, cookie: null, status: 'error', detail }],
    }
  }
  const failures: SitemapCheckFailure[] = []
  for (const cookie of cookies) {
    for (const url of urls) {
      try {
        const status = await options.fetchPage(url, cookie)
        log(`${status} ${cookie ?? 'no-cookie'} ${url}`)
        if (status !== 200) failures.push({ url, cookie, status })
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error)
        log(`check failed ${cookie ?? 'no-cookie'} ${url}: ${detail}`)
        failures.push({ url, cookie, status: 'error', detail })
      }
    }
  }
  return { ok: failures.length === 0, failures }
}
