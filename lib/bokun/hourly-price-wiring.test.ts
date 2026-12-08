import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(resolve(root, path), 'utf-8')
}

test('wrangler cron is hourly on the existing worker and binds BOKUN_PRICES', () => {
  const wrangler = read('wrangler.jsonc')
  assert.match(wrangler, /"main":\s*"workers\/index\.ts"/)
  assert.match(wrangler, /"crons":\s*\[\s*"0 \* \* \* \*"\s*\]/)
  assert.match(wrangler, /"binding":\s*"BOKUN_PRICES"/)
  assert.match(wrangler, /"id":\s*"d2eec831c4c14b04a0b248e89fa9ac44"/)
  assert.doesNotMatch(wrangler, /00000000000000000000000000000000/)
  assert.match(wrangler, /"BOKUN_CHANNEL_UUID":\s*"db3d303f-f72c-4ef5-983b-821ad33b7ded"/)
  assert.doesNotMatch(wrangler, /BOKUN_ACCESS_KEY|BOKUN_SECRET_KEY/)
})

test('worker scheduled handler refreshes prices and still delegates fetch to OpenNext', () => {
  const worker = read('workers/index.ts')
  assert.match(worker, /async scheduled\(/)
  assert.match(worker, /refreshBokunHourlyPrices/)
  assert.match(worker, /\.open-next\/worker\.js/)
  assert.match(worker, /handler\.fetch\(request, env, ctx\)/)
  assert.match(worker, /withHtmlCacheControl\(request, response\)/)
  assert.match(worker, /env\.BOKUN_PRICES/)
  assert.match(worker, /env\.BOKUN_ACCESS_KEY/)
  assert.match(worker, /env\.BOKUN_SECRET_KEY/)
})

test('CMS tours prefer the hourly payload and do not overlay the per-request live price', () => {
  const adapter = read('lib/cms/local-adapter.ts')
  assert.match(adapter, /getRequestPriceSources/)
  assert.match(adapter, /applyPublicPrices/)
  assert.match(adapter, /resolvePriceTokens/)
  assert.doesNotMatch(adapter, /enrichWithLivePrices|getLiveStartingPrice/)
  const hourly = adapter.indexOf('applyPublicPrices')
  const snapshot = adapter.indexOf('enrichToursWithSnapshot')
  assert.ok(snapshot >= 0 && hourly > snapshot)
})

test('starting-price uses the hourly retail rule and the channel UUID', () => {
  const live = read('lib/bokun/live-prices-cached.ts')
  assert.match(live, /extractRetailPrice/)
  assert.match(live, /bookingChannelUUID/)
  assert.match(live, /WINDOW_DAYS = 60/)
  assert.doesNotMatch(live, /computeMinStartingPrice/)
  const route = read('app/api/bokun/starting-price/route.ts')
  assert.match(route, /getLiveStartingPrice/)
})

test('GitHub snapshot workflow is still present', () => {
  const workflow = read('.github/workflows/refresh-bokun-snapshot.yml')
  assert.match(workflow, /schedule:/)
  assert.match(workflow, /bokun-snapshot\.json/)
})
