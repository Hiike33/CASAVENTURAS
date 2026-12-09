import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRICE_REVALIDATE, localeStaticParams } from './static-params.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function source(path: string): string {
  return readFileSync(resolve(root, path), 'utf8')
}

const PRICE_PAGES = [
  'app/[locale]/page.tsx',
  'app/[locale]/contact/page.tsx',
  'app/[locale]/partners/page.tsx',
  'app/[locale]/guides/[slug]/page.tsx',
  'app/[locale]/tours/el-yunque/page.tsx',
  'app/[locale]/tours/catamaran/page.tsx',
  'app/[locale]/tours/salsa/page.tsx',
  'app/[locale]/el-yunque-tour-comparison/page.tsx',
  'app/[locale]/el-yunque-tour-for-cruise-passengers/page.tsx',
  'app/[locale]/el-yunque-tour-for-kids-and-non-swimmers/page.tsx',
  'app/[locale]/el-yunque-tour-with-hotel-pickup-san-juan/page.tsx',
]

const STATIC_PAGES = [
  'app/[locale]/guides/page.tsx',
  'app/[locale]/privacy/page.tsx',
  'app/[locale]/terms/page.tsx',
  'app/[locale]/cookies/page.tsx',
  'app/[locale]/sms/page.tsx',
  'app/[locale]/footer-preview/page.tsx',
  'app/[locale]/gallery-preview/page.tsx',
]

test('locale params cover en, es, and fr', () => {
  assert.deepEqual(localeStaticParams(), [{ locale: 'en' }, { locale: 'es' }, { locale: 'fr' }])
  assert.equal(PRICE_REVALIDATE, 3600)
})

test('price pages are static ISR at 3600 seconds', () => {
  for (const path of PRICE_PAGES) {
    const text = source(path)
    assert.match(text, /generateStaticParams/, path)
    assert.match(text, /revalidate = 3600/, path)
    assert.match(text, /force-static/, path)
    assert.doesNotMatch(text, /revalidate = 60/, path)
    assert.doesNotMatch(text, /force-dynamic/, path)
  }
})

test('pages without a live price are force-static for every locale', () => {
  for (const path of STATIC_PAGES) {
    const text = source(path)
    assert.match(text, /generateStaticParams/, path)
    assert.match(text, /force-static/, path)
    assert.doesNotMatch(text, /revalidate/, path)
  }
  const guides = source('app/[locale]/guides/[slug]/page.tsx')
  assert.doesNotMatch(guides, /dynamicParams = false/)
  const layout = source('app/[locale]/layout.tsx')
  assert.match(layout, /generateStaticParams/)
  // false 404s /es and /fr on a cold R2 incremental cache (NoFallbackError).
  assert.match(layout, /dynamicParams = true/)
  assert.doesNotMatch(layout, /dynamicParams = false/)
  assert.doesNotMatch(source('app/[locale]/preview-checkout/[slug]/page.tsx'), /dynamicParams = false/)
  assert.doesNotMatch(layout, /revalidate/)
})

test('OpenNext incremental cache is R2 with a revalidation queue', () => {
  const config = source('open-next.config.ts')
  assert.match(config, /r2-incremental-cache/)
  assert.match(config, /do-queue/)
  assert.match(config, /enableCacheInterception: true/)
  const wrangler = source('wrangler.jsonc')
  assert.match(wrangler, /NEXT_INC_CACHE_R2_BUCKET/)
  assert.match(wrangler, /casaventuras-isr-cache/)
  assert.match(wrangler, /NEXT_CACHE_DO_QUEUE/)
  assert.match(wrangler, /DOQueueHandler/)
  assert.match(wrangler, /WORKER_SELF_REFERENCE/)
  const worker = source('workers/index.ts')
  assert.match(worker, /export \{ DOQueueHandler \}/)
  assert.match(worker, /serveWithHtmlEdgeCache/)
  const workflow = source('.github/workflows/deploy-cloudflare.yml')
  assert.match(workflow, /warm-sitemap\.ts/)
  assert.match(workflow, /continue-on-error: true/)
  const checkAt = workflow.indexOf('- name: Fail deploy if a sitemap URL is not 200')
  assert.ok(checkAt > 0)
  const checkStepEnd = workflow.indexOf('\n      - name:', checkAt + 1)
  const checkStep = workflow.slice(checkAt, checkStepEnd === -1 ? undefined : checkStepEnd)
  assert.match(checkStep, /check-sitemap\.ts/)
  assert.doesNotMatch(checkStep, /continue-on-error/)
})
