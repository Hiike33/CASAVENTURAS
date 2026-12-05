import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildIndexNowPayload,
  collectPageUrls,
  extractLocs,
  INDEXNOW_ENDPOINT,
  readIndexNowKey,
  runIndexNow,
  urlsForHost,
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
})
