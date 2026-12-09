import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sitemap from '../app/sitemap.ts'
import {
  buildIndexNowPayload,
  collectPageUrls,
  extractLocs,
  INDEXNOW_ENDPOINT,
  INDEXNOW_KV_KEY,
  INDEXNOW_KV_NAMESPACE_ID,
  isFirstRunIndexNowUrl,
  parseLastmodMap,
  contentHash,
  isPriceContentUrl,
  readIndexNowKey,
  readContentHashFromKv,
  readLastmodFromKv,
  runIndexNow,
  selectContentHashUrls,
  selectIndexNowUrls,
  unionIndexNowUrls,
  urlsForHost,
  writeContentHashToKv,
  writeLastmodToKv,
  INDEXNOW_HASH_KV_KEY,
  type ContentHashMap,
  type LastmodMap,
} from './indexnow.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = resolve(root, 'public')

test('IndexNow key file exists, is named with the 32-hex key, and its body matches', () => {
  const names = readdirSync(publicDir).filter(name => /^[0-9a-f]{32}\.txt$/.test(name))
  assert.equal(names.length, 1)
  const filename = names[0]
  const key = filename.slice(0, -4)
  assert.match(key, /^[0-9a-f]{32}$/)
  assert.equal(filename, `${key}.txt`)
  const bytes = readFileSync(join(publicDir, filename))
  assert.equal(bytes.length, 32)
  assert.equal(bytes.toString('utf8'), key)
  assert.equal(readIndexNowKey(publicDir), key)
})

test('middleware serves the IndexNow key file as a static .txt, not a localized page', () => {
  const middleware = readFileSync(resolve(root, 'middleware.ts'), 'utf8')
  const matcher = middleware.slice(middleware.indexOf('matcher:'))
  assert.match(matcher, /llms\\\\\.txt/)
  assert.match(matcher, /ico\|txt/)
})

test('sitemap locs become the IndexNow urlList for casaventuras.com', () => {
  const xml = [
    '<urlset>',
    '<url><loc>https://casaventuras.com/</loc></url>',
    '<url><loc>https://casaventuras.com/tours/el-yunque</loc></url>',
    '<url><loc>https://casaventuras.com/</loc></url>',
    '<url><loc>https://casaventuras.com/guides/a&amp;b</loc></url>',
    '<url><loc>http://casaventuras.com/insecure</loc></url>',
    '<url><loc>https://example.com/elsewhere</loc></url>',
    '<url><loc>not a url</loc></url>',
    '</urlset>',
  ].join('')
  assert.deepEqual(urlsForHost(extractLocs(xml)), [
    'https://casaventuras.com/',
    'https://casaventuras.com/tours/el-yunque',
    'https://casaventuras.com/guides/a&b',
  ])
})

test('a sitemap index is expanded and an empty first sitemap falls through', async () => {
  const urls = await collectPageUrls(async url => {
    if (url === 'https://casaventuras.com/sitemap.xml') {
      throw new Error('The operation was aborted due to timeout')
    }
    if (url.endsWith('/sitemap.xml')) {
      return '<sitemapindex><sitemap><loc>https://casaventuras.com/sitemap/0.xml</loc></sitemap></sitemapindex>'
    }
    return '<urlset><url><loc>https://casaventuras.com/es/contact</loc></url></urlset>'
  })
  assert.deepEqual(urls, ['https://casaventuras.com/es/contact'])
})

test('IndexNow payload uses the host, key, keyLocation, and sitemap URLs', () => {
  const key = '0123456789abcdef0123456789abcdef'
  assert.deepEqual(buildIndexNowPayload(key, ['https://casaventuras.com/']), {
    host: 'casaventuras.com',
    key,
    keyLocation: `https://casaventuras.com/${key}.txt`,
    urlList: ['https://casaventuras.com/'],
  })
  assert.equal(INDEXNOW_ENDPOINT, 'https://api.indexnow.org/indexnow')
})

test('a non-200 IndexNow response is logged and does not fail', async () => {
  const lines: string[] = []
  let posted = ''
  const code = await runIndexNow({
    publicDir,
    log: message => lines.push(message),
    fetchText: async () => '<urlset><url><loc>https://casaventuras.com/</loc></url></urlset>',
    post: async body => {
      posted = body
      return { status: 422 }
    },
  })
  assert.equal(code, 0)
  const payload = JSON.parse(posted) as { host: string, key: string, keyLocation: string, urlList: string[] }
  assert.equal(payload.host, 'casaventuras.com')
  assert.equal(payload.keyLocation, `https://casaventuras.com/${payload.key}.txt`)
  assert.deepEqual(payload.urlList, ['https://casaventuras.com/'])
  assert.match(lines.join('\n'), /IndexNow HTTP status: 422/)
})

test('a timeout or thrown error is logged and does not fail', async () => {
  const timeoutLines: string[] = []
  const timeoutCode = await runIndexNow({
    publicDir,
    log: message => timeoutLines.push(message),
    fetchText: async () => {
      throw new Error('The operation was aborted due to timeout')
    },
  })
  assert.equal(timeoutCode, 0)
  assert.match(timeoutLines.join('\n'), /IndexNow error: The operation was aborted due to timeout/)

  const thrownLines: string[] = []
  const thrownCode = await runIndexNow({
    publicDir,
    log: message => thrownLines.push(message),
    fetchText: async () => '<urlset><url><loc>https://casaventuras.com/</loc></url></urlset>',
    post: async () => {
      throw new Error('socket hang up')
    },
  })
  assert.equal(thrownCode, 0)
  assert.match(thrownLines.join('\n'), /IndexNow error: socket hang up/)
})

test('the deploy workflow pings IndexNow after a successful Cloudflare deploy', () => {
  const workflow = readFileSync(resolve(root, '.github/workflows/deploy-cloudflare.yml'), 'utf8')
  const deployAt = workflow.indexOf('npx wrangler deploy')
  const stepAt = workflow.indexOf('Submit sitemap to IndexNow')
  assert.ok(deployAt > 0)
  assert.ok(stepAt > deployAt)
  const step = workflow.slice(stepAt, workflow.indexOf('run: node scripts/indexnow-notify.ts') + 40)
  assert.match(step, /continue-on-error:\s*true/)
  assert.match(workflow, /https:\/\/api\.indexnow\.org\/indexnow/)
  const script = readFileSync(resolve(root, 'scripts/indexnow-notify.ts'), 'utf8')
  assert.match(script, /process\.exit\(0\)/)
  assert.match(script, /runIndexNow/)
  assert.match(script, /readLastmodFromKv/)
  assert.match(script, /writeLastmodToKv/)
  assert.match(script, /readContentHashFromKv/)
  assert.match(script, /writeContentHashToKv/)
  const checkAt = workflow.indexOf('id: sitemap-check')
  const rollbackAt = workflow.indexOf('Roll back the worker')
  assert.ok(checkAt > deployAt)
  assert.ok(stepAt > checkAt)
  assert.ok(rollbackAt > checkAt)
  assert.ok(stepAt > rollbackAt)
  assert.doesNotMatch(step, /if:\s*(always|failure)\(\)/)
})

function sitemapLastmods(): LastmodMap {
  const map: LastmodMap = {}
  for (const entry of sitemap()) {
    const modified = entry.lastModified
    const day = modified instanceof Date ? modified.toISOString().slice(0, 10) : String(modified).slice(0, 10)
    map[entry.url] = day
  }
  return map
}

test('the first run submits the 45 guides, 9 tour pages, and 3 homepages', () => {
  const urls = selectIndexNowUrls(sitemapLastmods(), null)
  const pathOf = (url: string) => new URL(url).pathname
  const guides = urls.filter(url => /\/guides\/[^/]+$/.test(pathOf(url)))
  const tours = urls.filter(url => /\/tours\/[^/]+$/.test(pathOf(url)))
  const homes = urls.filter(url => {
    const path = pathOf(url)
    return path === '/' || path === '/es' || path === '/fr'
  })
  assert.equal(guides.length, 45)
  assert.equal(tours.length, 9)
  assert.equal(homes.length, 3)
  assert.equal(urls.length, 57)
  assert.equal(urls.every(isFirstRunIndexNowUrl), true)
  assert.equal(urls.some(url => pathOf(url) === '/contact' || pathOf(url).endsWith('/contact')), false)
  assert.equal(urls.some(url => pathOf(url) === '/guides' || pathOf(url) === '/es/guides'), false)
  assert.equal(urls.some(url => pathOf(url) === '/partners'), false)
})

test('a stored lastmod map submits only URLs whose day changed', () => {
  const current = sitemapLastmods()
  assert.deepEqual(selectIndexNowUrls(current, { ...current }), [])
  const previous = { ...current }
  const changed = 'https://casaventuras.com/guides/things-to-do-in-puerto-rico'
  previous[changed] = '2026-05-30'
  assert.deepEqual(selectIndexNowUrls(current, previous), [changed])
  const added = 'https://casaventuras.com/guides/new-guide'
  assert.deepEqual(selectIndexNowUrls({ ...current, [added]: '2026-12-08' }, current), [added])
})

test('a bare origin loc is submitted without a trailing slash', async () => {
  let posted = ''
  await runIndexNow({
    publicDir,
    log: () => {},
    fetchText: async () => '<urlset><url><loc>https://casaventuras.com</loc><lastmod>2026-12-08</lastmod></url></urlset>',
    post: async body => {
      posted = body
      return { status: 200 }
    },
  })
  const payload = JSON.parse(posted) as { urlList: string[] }
  assert.deepEqual(payload.urlList, ['https://casaventuras.com'])
})

test('IndexNow stores the lastmod map only after a 2xx', async () => {
  const xml = [
    '<urlset>',
    '<url><loc>https://casaventuras.com/guides/a</loc><lastmod>2026-12-08T00:00:00.000Z</lastmod></url>',
    '<url><loc>https://casaventuras.com/contact</loc><lastmod>2026-12-08</lastmod></url>',
    '</urlset>',
  ].join('')
  const saved: LastmodMap[] = []
  const lines: string[] = []
  const ok = await runIndexNow({
    publicDir,
    log: message => lines.push(message),
    fetchText: async () => xml,
    loadPrevious: async () => ({
      'https://casaventuras.com/guides/a': '2026-05-23',
      'https://casaventuras.com/contact': '2026-12-08',
    }),
    savePrevious: async map => {
      saved.push(map)
    },
    post: async () => ({ status: 200 }),
  })
  assert.equal(ok, 0)
  assert.equal(saved.length, 1)
  assert.deepEqual(saved[0], {
    'https://casaventuras.com/guides/a': '2026-12-08',
    'https://casaventuras.com/contact': '2026-12-08',
  })
  assert.match(lines.join('\n'), /IndexNow: 1 from lastmod, 0 from content hash, submitting 1/)
  assert.match(lines.join('\n'), /IndexNow HTTP status: 200/)

  const rejected: LastmodMap[] = []
  const rejectedLines: string[] = []
  await runIndexNow({
    publicDir,
    log: message => rejectedLines.push(message),
    fetchText: async () => xml,
    loadPrevious: async () => ({
      'https://casaventuras.com/guides/a': '2026-05-23',
      'https://casaventuras.com/contact': '2026-12-08',
    }),
    savePrevious: async map => {
      rejected.push(map)
    },
    post: async () => ({ status: 422 }),
  })
  assert.equal(rejected.length, 0)
  assert.match(rejectedLines.join('\n'), /maps kept/)
})

test('a KV read or write failure is logged and does not fail the deploy', async () => {
  const lines: string[] = []
  let posted = ''
  const code = await runIndexNow({
    publicDir,
    log: message => lines.push(message),
    fetchText: async () => [
      '<urlset>',
      '<url><loc>https://casaventuras.com/contact</loc><lastmod>2026-12-08</lastmod></url>',
      '<url><loc>https://casaventuras.com</loc><lastmod>2026-12-08</lastmod></url>',
      '</urlset>',
    ].join(''),
    loadPrevious: async () => {
      throw new Error('KV read HTTP 403')
    },
    savePrevious: async () => {
      throw new Error('KV write HTTP 403')
    },
    post: async body => {
      posted = body
      return { status: 200 }
    },
  })
  assert.equal(code, 0)
  const payload = JSON.parse(posted) as { urlList: string[] }
  assert.deepEqual(payload.urlList, ['https://casaventuras.com'])
  const text = lines.join('\n')
  assert.match(text, /could not read lastmod map: KV read HTTP 403/)
  assert.match(text, /IndexNow HTTP status: 200/)
  assert.match(text, /could not store lastmod map: KV write HTTP 403/)
})

test('KV lastmod read and write use the price namespace and a distinct key', async () => {
  const wrangler = readFileSync(resolve(root, 'wrangler.jsonc'), 'utf8')
  assert.match(wrangler, new RegExp(`"id":\\s*"${INDEXNOW_KV_NAMESPACE_ID}"`))
  assert.equal(INDEXNOW_KV_KEY, 'indexnow-lastmod')
  assert.equal(parseLastmodMap('{"https://casaventuras.com":"2026-12-08"}')?.['https://casaventuras.com'], '2026-12-08')
  assert.equal(parseLastmodMap('{"https://casaventuras.com":"nope"}'), null)
  assert.equal(parseLastmodMap('[]'), null)

  const env = { CLOUDFLARE_API_TOKEN: 'token', CLOUDFLARE_ACCOUNT_ID: 'account' }
  const calls: Array<{ url: string; method: string; body?: string }> = []
  const kvFetch = async (url: string, init?: RequestInit) => {
    calls.push({ url, method: init?.method ?? 'GET', body: typeof init?.body === 'string' ? init.body : undefined })
    if ((init?.method ?? 'GET') === 'GET') {
      return { status: 404, text: async () => '' }
    }
    return { status: 200, text: async () => '{"success":true}' }
  }
  assert.equal(await readLastmodFromKv({ env, fetch: kvFetch }), null)
  await writeLastmodToKv({ 'https://casaventuras.com/guides/a': '2026-12-08' }, { env, fetch: kvFetch })
  assert.match(calls[0].url, new RegExp(`/storage/kv/namespaces/${INDEXNOW_KV_NAMESPACE_ID}/values/${INDEXNOW_KV_KEY}$`))
  assert.equal(calls[1].method, 'PUT')
  assert.equal(calls[1].body, '{"https://casaventuras.com/guides/a":"2026-12-08"}')
  assert.equal(await readLastmodFromKv({ env: {}, fetch: kvFetch }), null)
  const hash = '0123456789abcdef'
  assert.equal(await readContentHashFromKv({ env, fetch: kvFetch }), null)
  await writeContentHashToKv({ 'https://casaventuras.com/tours/el-yunque': hash }, { env, fetch: kvFetch })
  assert.match(calls[2].url, new RegExp(`/values/${INDEXNOW_HASH_KV_KEY}$`))
  assert.equal(calls[3].method, 'PUT')
  assert.equal(calls[3].body, `{"https://casaventuras.com/tours/el-yunque":"${hash}"}`)
  assert.equal(INDEXNOW_HASH_KV_KEY, 'indexnow-content-hash')
  assert.notEqual(INDEXNOW_HASH_KV_KEY, INDEXNOW_KV_KEY)
})

function pageHtml(price: string, deployId: string): string {
  return [
    '<html><head>',
    `<meta name="cv-deploy-id" content="${deployId}">`,
    `<script nonce="n-${deployId}" src="/_next/static/${deployId.slice(0, 8)}/_buildManifest.js"></script>`,
    '</head><body>',
    `<p>${price}</p>`,
    `<script type="application/ld+json">{"@type":"Offer","price":${price.replace('$', '')},"buildId":"${deployId.slice(0, 8)}"}</script>`,
    `<span>${deployId}</span>`,
    '<time>2026-12-09T00:00:15.724Z</time>',
    '</body></html>',
  ].join('')
}

test('a new deploy id does not change the content hash, and a price does', () => {
  const first = contentHash(pageHtml('$85', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'))
  const redeploy = contentHash(pageHtml('$85', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'))
  const repriced = contentHash(pageHtml('$90', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'))
  assert.equal(first, redeploy)
  assert.notEqual(first, repriced)
})

test('same content with a new deploy id is not submitted; a price change is', async () => {
  const home = 'https://casaventuras.com'
  const tour = 'https://casaventuras.com/tours/el-yunque'
  const xml = [
    '<urlset>',
    `<url><loc>${home}</loc><lastmod>2026-12-08</lastmod></url>`,
    `<url><loc>${tour}</loc><lastmod>2026-12-08</lastmod></url>`,
    '</urlset>',
  ].join('')
  const previousLastmod = { [home]: '2026-12-08', [tour]: '2026-12-08' }
  const stable = pageHtml('$85', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
  const previousHashes = { [home]: contentHash(stable), [tour]: contentHash(stable) }
  const saved: ContentHashMap[] = []
  const quiet: string[] = []
  let posted = ''
  const unchanged = await runIndexNow({
    publicDir,
    log: message => quiet.push(message),
    fetchText: async url => (url.includes('sitemap') ? xml : pageHtml('$85', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
    loadPrevious: async () => previousLastmod,
    loadHashes: async () => previousHashes,
    saveHashes: async map => {
      saved.push(map)
    },
    post: async body => {
      posted = body
      return { status: 200 }
    },
  })
  assert.equal(unchanged, 0)
  assert.equal(posted, '')
  assert.match(quiet.join('\n'), /0 from lastmod, 0 from content hash, submitting 0/)
  assert.equal(saved.length, 1)
  assert.equal(saved[0][tour], previousHashes[tour])

  posted = ''
  const priced: string[] = []
  const changed = await runIndexNow({
    publicDir,
    log: message => priced.push(message),
    fetchText: async url => (url.includes('sitemap') ? xml : pageHtml('$90', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
    loadPrevious: async () => previousLastmod,
    loadHashes: async () => previousHashes,
    post: async body => {
      posted = body
      return { status: 200 }
    },
  })
  assert.equal(changed, 0)
  const payload = JSON.parse(posted) as { urlList: string[] }
  assert.deepEqual(payload.urlList, [home, tour])
  assert.match(priced.join('\n'), /0 from lastmod, 2 from content hash, submitting 2/)
  assert.match(priced.join('\n'), /IndexNow HTTP status: 200/)
})

test('the first content-hash run submits the 9 tour pages and 3 homepages', async () => {
  const current = sitemapLastmods()
  const selected = selectContentHashUrls(
    Object.fromEntries(Object.keys(current).map(url => [url, '0123456789abcdef'])),
    null,
  )
  const pathOf = (url: string) => new URL(url).pathname
  const tours = selected.filter(url => /\/tours\/[^/]+$/.test(pathOf(url)))
  const homes = selected.filter(url => {
    const path = pathOf(url)
    return path === '/' || path === '/es' || path === '/fr'
  })
  assert.equal(tours.length, 9)
  assert.equal(homes.length, 3)
  assert.equal(selected.length, 12)
  assert.equal(selected.every(isPriceContentUrl), true)
  assert.equal(selected.some(url => pathOf(url).includes('/guides/')), false)
  assert.deepEqual(unionIndexNowUrls(selectIndexNowUrls(current, current), selected), selected)

  const xml = `<urlset>${Object.entries(current)
    .map(([url, day]) => `<url><loc>${url}</loc><lastmod>${day}</lastmod></url>`)
    .join('')}</urlset>`
  let posted = ''
  const stored: ContentHashMap[] = []
  const lines: string[] = []
  await runIndexNow({
    publicDir,
    log: message => lines.push(message),
    fetchText: async url => (url.includes('sitemap') ? xml : pageHtml('$85', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
    loadPrevious: async () => current,
    loadHashes: async () => null,
    saveHashes: async map => {
      stored.push(map)
    },
    post: async body => {
      posted = body
      return { status: 200 }
    },
  })
  const payload = JSON.parse(posted) as { urlList: string[] }
  assert.deepEqual(payload.urlList, selected)
  assert.equal(stored.length, 1)
  assert.equal(Object.keys(stored[0]).length, Object.keys(current).length)
  assert.match(lines.join('\n'), /0 from lastmod, 12 from content hash, submitting 12/)

  const rejected: ContentHashMap[] = []
  await runIndexNow({
    publicDir,
    log: () => {},
    fetchText: async url => (url.includes('sitemap') ? xml : pageHtml('$85', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
    loadPrevious: async () => current,
    loadHashes: async () => null,
    saveHashes: async map => {
      rejected.push(map)
    },
    post: async () => ({ status: 422 }),
  })
  assert.equal(rejected.length, 0)
})
