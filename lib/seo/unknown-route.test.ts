import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { articles as articlesEs } from '../cms/data/articles.es.ts'
import { tours as toursEn } from '../cms/data/tours.en.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function source(path: string): string {
  return readFileSync(resolve(root, path), 'utf8')
}

test('/person, /persona, and /personne 301 to /', () => {
  const config = source('next.config.js')
  for (const path of ['/person', '/persona', '/personne']) {
    assert.match(
      config,
      new RegExp(`source: '${path}', destination: '/', statusCode: 301`),
      path,
    )
    assert.doesNotMatch(config, new RegExp(`source: '${path}', destination: '/tours'`), path)
  }
  assert.match(config, /return \[\.\.\.toursRedirects, \.\.\.legacyRedirects\]/)
})

test('/es/guides/does-not-exist and /de call notFound() instead of rendering', () => {
  const guides = source('app/[locale]/guides/[slug]/page.tsx')
  assert.match(guides, /if \(!article\) notFound\(\)/)
  assert.equal(articlesEs.some(article => article.slug === 'does-not-exist'), false)

  const preview = source('app/[locale]/preview-checkout/[slug]/page.tsx')
  assert.match(preview, /if \(!tour\) notFound\(\)/)
  assert.equal(toursEn.some(tour => tour.slug === 'does-not-exist'), false)

  const layout = source('app/[locale]/layout.tsx')
  assert.match(layout, /if \(!hasLocale\(routing\.locales, locale\)\) notFound\(\)/)
  const routing = source('i18n/routing.ts')
  assert.match(routing, /locales:\s*\['en',\s*'es',\s*'fr'\]/)
  assert.doesNotMatch(routing, /'de'/)
})

test('/es/guides/does-not-exist and /de return 404, not 500', async (t) => {
  const origin = process.env.LOCALE_404_ORIGIN
  if (!origin) {
    t.skip('set LOCALE_404_ORIGIN to the preview worker')
    return
  }
  for (const path of ['/es/guides/does-not-exist', '/de']) {
    const response = await fetch(new URL(path, origin), { redirect: 'manual' })
    assert.notEqual(response.status, 500, path)
    assert.equal(response.status, 404, path)
  }
})
