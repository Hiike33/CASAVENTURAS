import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

test('next/image device sizes stop at 1920 and OpenNext has the Images binding', () => {
  const next = readFileSync(resolve(root, 'next.config.js'), 'utf8')
  assert.match(next, /deviceSizes:\s*\[640,\s*750,\s*828,\s*1080,\s*1200,\s*1920\]/)
  const wrangler = readFileSync(resolve(root, 'wrangler.jsonc'), 'utf8')
  assert.match(wrangler, /"images"\s*:\s*\{[\s\S]*?"binding"\s*:\s*"IMAGES"/)
})

test('CatamaranGroup is a WebP at or under 300KB and nothing still points at the PNG', () => {
  const webp = resolve(root, 'public/images/tours/catamaran/CatamaranGroup.webp')
  const png = resolve(root, 'public/images/tours/catamaran/CatamaranGroup.png')
  assert.equal(existsSync(png), false)
  const bytes = statSync(webp).size
  assert.ok(bytes > 20_000, `webp looks empty (${bytes})`)
  assert.ok(bytes <= 300 * 1024, `webp is ${bytes} bytes`)
  for (const file of [
    'lib/cms/data/tours.en.ts',
    'lib/cms/data/tours.es.ts',
    'lib/cms/data/tours.fr.ts',
  ]) {
    const source = readFileSync(resolve(root, file), 'utf8')
    assert.equal(source.includes('CatamaranGroup.png'), false, file)
    assert.equal(source.includes('CatamaranGroup.webp'), true, file)
  }
})
