import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  checkSitemapStatuses,
  pageUrlsFromSitemap,
  rewriteUrlToOrigin,
  SITEMAP_CHECK_ORIGINS,
  warmSitemap,
} from './warm-sitemap.ts'

const SITEMAP = `<?xml version="1.0"?>
<urlset>
  <url><loc>https://casaventuras.com/</loc></url>
  <url><loc>https://casaventuras.com/tours/el-yunque</loc></url>
  <url><loc>https://casaventuras.com/guides/a&amp;b</loc></url>
  <url><loc>https://casaventuras.com/</loc></url>
</urlset>`

test('page URLs are every unique sitemap loc', async () => {
  const urls = await pageUrlsFromSitemap(async () => SITEMAP, 'https://casaventuras.com/sitemap.xml')
  assert.deepEqual(urls, [
    'https://casaventuras.com/',
    'https://casaventuras.com/tours/el-yunque',
    'https://casaventuras.com/guides/a&b',
  ])
})

test('a failed warm request is recorded and does not throw', async () => {
  const results = await warmSitemap({
    sitemapUrl: 'https://casaventuras.com/sitemap.xml',
    fetchText: async () => SITEMAP,
    fetchPage: async url => {
      if (url.endsWith('/tours/el-yunque')) throw new Error('timeout')
      return 200
    },
  })
  assert.equal(results.length, 3)
  assert.equal(results[0].status, 200)
  assert.equal(results[1].status, 'error')
  assert.match(results[1].detail ?? '', /timeout/)
  assert.equal(results[2].status, 200)
})

test('sitemap check fails unless every URL is 200 for each cookie', async () => {
  const seen: Array<{ url: string; cookie: string | null }> = []
  const result = await checkSitemapStatuses({
    sitemapUrl: 'https://casaventuras.com/sitemap.xml',
    fetchText: async () => SITEMAP,
    cookies: [null, 'NEXT_LOCALE=es'],
    fetchPage: async (url, cookie) => {
      seen.push({ url, cookie })
      if (cookie === 'NEXT_LOCALE=es' && url.endsWith('/tours/el-yunque')) return 404
      return 200
    },
  })
  assert.equal(result.ok, false)
  assert.equal(result.failures.length, 1)
  assert.equal(result.failures[0].status, 404)
  assert.equal(result.failures[0].cookie, 'NEXT_LOCALE=es')
  assert.equal(seen.length, 6)
  assert.equal(seen[0].cookie, null)
  assert.equal(seen[3].cookie, 'NEXT_LOCALE=es')
})

test('sitemap check rewrites locs onto each origin', async () => {
  assert.deepEqual(SITEMAP_CHECK_ORIGINS, [
    'https://casaventuras.elie-belkheir.workers.dev',
    'https://casaventuras.com',
  ])
  assert.equal(
    rewriteUrlToOrigin('https://casaventuras.com/es', 'https://casaventuras.elie-belkheir.workers.dev'),
    'https://casaventuras.elie-belkheir.workers.dev/es',
  )
  const seen: string[] = []
  const result = await checkSitemapStatuses({
    sitemapUrl: 'https://casaventuras.elie-belkheir.workers.dev/sitemap.xml',
    rewriteOrigin: 'https://casaventuras.elie-belkheir.workers.dev',
    fetchText: async () => SITEMAP,
    cookies: [null],
    fetchPage: async url => {
      seen.push(url)
      return 200
    },
  })
  assert.equal(result.ok, true)
  assert.deepEqual(seen, [
    'https://casaventuras.elie-belkheir.workers.dev/',
    'https://casaventuras.elie-belkheir.workers.dev/tours/el-yunque',
    'https://casaventuras.elie-belkheir.workers.dev/guides/a&b',
  ])
})

test('sitemap check passes when every landing status is 200', async () => {
  const result = await checkSitemapStatuses({
    sitemapUrl: 'https://casaventuras.com/sitemap.xml',
    fetchText: async () => SITEMAP,
    cookies: [null, 'NEXT_LOCALE=fr'],
    fetchPage: async () => 200,
  })
  assert.equal(result.ok, true)
  assert.deepEqual(result.failures, [])
})

test('sitemap check records a thrown fetch and a sitemap error', async () => {
  const thrown = await checkSitemapStatuses({
    sitemapUrl: 'https://casaventuras.com/sitemap.xml',
    fetchText: async () => SITEMAP,
    cookies: [null],
    fetchPage: async () => {
      throw new Error('timeout')
    },
  })
  assert.equal(thrown.ok, false)
  assert.equal(thrown.failures[0].status, 'error')
  assert.match(thrown.failures[0].detail ?? '', /timeout/)

  const down = await checkSitemapStatuses({
    sitemapUrl: 'https://casaventuras.com/sitemap.xml',
    fetchText: async () => {
      throw new Error('down')
    },
    fetchPage: async () => 200,
  })
  assert.equal(down.ok, false)
  assert.equal(down.failures.length, 1)
  assert.equal(down.failures[0].status, 'error')
})

test('a sitemap fetch failure is one error result', async () => {
  const results = await warmSitemap({
    sitemapUrl: 'https://casaventuras.com/sitemap.xml',
    fetchText: async () => {
      throw new Error('down')
    },
    fetchPage: async () => 200,
  })
  assert.equal(results.length, 1)
  assert.equal(results[0].status, 'error')
})
