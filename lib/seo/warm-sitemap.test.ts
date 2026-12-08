import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pageUrlsFromSitemap, warmSitemap } from './warm-sitemap.ts'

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
