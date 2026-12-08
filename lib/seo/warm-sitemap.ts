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
