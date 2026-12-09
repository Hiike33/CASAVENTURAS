import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  GUIDE_PATH,
  followUpHitFailure,
  languageFailures,
  localeRedirectFailures,
  originRequiresHtmlCacheHit,
  parseWranglerVersionId,
  prefixedLanguageFailures,
  priceFailures,
  secondRequestMustHit,
  uncachedFailures,
  versionFailures,
  type CacheSample,
} from './edge-cache-check.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function sample(over: Partial<CacheSample> = {}): CacheSample {
  return {
    status: 200,
    cache: 'MISS',
    cacheControl: 'public, s-maxage=3600, stale-while-revalidate=86400',
    vary: null,
    location: null,
    finalPath: '/',
    html: '<html lang="en"><head><meta name="cv-deploy-id" content="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"></head></html>',
    ...over,
  }
}

function stat(amount: string): string {
  return `<p class="text-[22px] font-light text-[#111] tracking-tight leading-tight">${amount}</p><p class="text-[9.5px] font-medium tracking-[0.14em] uppercase text-[#248D6C] mt-1">Per person</p>`
}

function offer(price: number): string {
  return `<script type="application/ld+json">{"@type":"TouristTrip","offers":{"@type":"Offer","price":${price}}}</script>`
}

test('language, prefixed URLs, and the cookie redirect', () => {
  const ok = languageFailures({
    path: '/tours/el-yunque',
    cookie: 'es',
    samples: [
      sample({ cache: 'MISS', finalPath: '/es/tours/el-yunque', html: '<html lang="es"></html>' }),
      sample({ cache: 'HIT', finalPath: '/es/tours/el-yunque', html: '<html lang="es"></html>' }),
    ],
  })
  assert.deepEqual(ok, [])
  const drifted = languageFailures({
    path: GUIDE_PATH,
    cookie: null,
    samples: [
      sample({ html: '<html lang="fr"></html>', finalPath: GUIDE_PATH }),
      sample({ cache: 'HIT', html: '<html lang="en"></html>', finalPath: GUIDE_PATH }),
    ],
  })
  assert.match(drifted.join('\n'), /lang=fr/)
  const prefixed = prefixedLanguageFailures({
    path: '/fr/tours/el-yunque',
    expected: 'fr',
    samples: [
      sample({ finalPath: '/fr/tours/el-yunque', html: '<html lang="fr"></html>' }),
      sample({ cache: 'HIT', finalPath: '/fr/tours/el-yunque', html: '<html lang="fr"></html>' }),
    ],
  })
  assert.deepEqual(prefixed, [])
  const redirect = localeRedirectFailures('cookie es /', [
    sample({ status: 307, cache: 'BYPASS', cacheControl: 'private, no-store', vary: 'Cookie, Accept-Language', location: '/es' }),
    sample({ status: 307, cache: 'BYPASS', cacheControl: 'private, no-store', vary: 'Cookie', location: '/es' }),
  ])
  assert.deepEqual(redirect, [])
  const cachedRedirect = localeRedirectFailures('cookie es /', [
    sample({ status: 307, cache: 'HIT', cacheControl: 'public, s-maxage=3600', vary: null }),
  ])
  assert.match(cachedRedirect.join('\n'), /cache HIT/)
  assert.match(cachedRedirect.join('\n'), /cache-control/)
  assert.match(cachedRedirect.join('\n'), /vary/)
})

test('price, version, errors, and live routes', () => {
  const html = `<html lang="en">${stat('$85')}${offer(85)}</html>`
  assert.deepEqual(priceFailures([html, html], 85), [])
  assert.match(priceFailures([html], 90).join('\n'), /KV 90/)
  const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  assert.deepEqual(versionFailures([sample().html, sample().html], id), [])
  assert.match(versionFailures([sample().html], 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb').join('\n'), /deploy id/)
  assert.equal(secondRequestMustHit(200, 'HIT'), null)
  assert.match(secondRequestMustHit(200, 'MISS') ?? '', /not a cache HIT/)
  assert.equal(originRequiresHtmlCacheHit('https://casaventuras.com'), true)
  assert.equal(originRequiresHtmlCacheHit('https://casaventuras.elie-belkheir.workers.dev'), false)
  assert.equal(followUpHitFailure(false, [{ status: 200, cache: 'MISS' }, { status: 200, cache: 'MISS' }]), null)
  assert.equal(followUpHitFailure(true, [{ status: 200, cache: 'MISS' }, { status: 200, cache: 'HIT' }]), null)
  assert.match(followUpHitFailure(true, [{ status: 200, cache: 'MISS' }, { status: 200, cache: 'MISS' }, { status: 200, cache: 'MISS' }]) ?? '', /no cache HIT/)
  const workersDev = languageFailures({
    path: '/',
    cookie: null,
    requireHit: false,
    samples: [sample({ cache: 'MISS' }), sample({ cache: 'MISS' })],
  })
  assert.deepEqual(workersDev, [])
  const retried = prefixedLanguageFailures({
    path: '/es',
    expected: 'es',
    requireHit: true,
    samples: [
      sample({ cache: 'MISS', finalPath: '/es', html: '<html lang="es"></html>' }),
      sample({ cache: 'MISS', finalPath: '/es', html: '<html lang="es"></html>' }),
      sample({ cache: 'HIT', finalPath: '/es', html: '<html lang="es"></html>' }),
    ],
  })
  assert.deepEqual(retried, [])
  assert.deepEqual(uncachedFailures('/es/guides/does-not-exist', [sample({ status: 404, cache: 'BYPASS' }), sample({ status: 404, cache: 'MISS' })], 404), [])
  assert.match(uncachedFailures('/api/bokun/hourly-prices', [sample({ cache: 'HIT' })], 200).join('\n'), /cache HIT/)
  assert.equal(
    parseWranglerVersionId('Current Version ID: aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa\n'),
    id,
  )
})

test('the deploy step records the version and the sitemap step runs the edge checks twice', () => {
  const workflow = readFileSync(resolve(root, '.github/workflows/deploy-cloudflare.yml'), 'utf8')
  const script = readFileSync(resolve(root, 'scripts/check-sitemap.ts'), 'utf8')
  const edge = readFileSync(resolve(root, 'scripts/check-edge-cache.ts'), 'utf8')
  assert.match(workflow, /version_id=/)
  assert.match(workflow, /CV_DEPLOY_ID:/)
  assert.match(workflow, /scripts\/check-edge-cache\.ts/)
  assert.match(script, /originRequiresHtmlCacheHit/)
  assert.match(script, /HIT_FOLLOW_UP_ATTEMPTS/)
  assert.match(edge, /originRequiresHtmlCacheHit/)
  assert.match(edge, /HIT_FOLLOW_UP_ATTEMPTS/)
  assert.match(edge, /GUIDE_PATH/)
  assert.match(edge, /pagePriceEqualsKv|priceFailures/)
  const checkAt = workflow.indexOf('id: sitemap-check')
  const rollbackAt = workflow.indexOf('steps.sitemap-check.outcome == \'failure\'')
  assert.ok(checkAt > 0 && rollbackAt > checkAt)
  assert.doesNotMatch(workflow.slice(checkAt, rollbackAt), /continue-on-error/)
})
