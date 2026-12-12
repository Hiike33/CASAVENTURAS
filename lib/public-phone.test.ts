// Fails if the retired public number comes back. The needles are built by
// concatenation so this file does not contain the retired strings itself.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'coverage', '.wrangler'])
const retired = ['1929' + '3724529', ['929', '372', '4529'].join(' ')]

function files(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) out.push(...files(path))
    else if (stat.isFile() && stat.size < 2_000_000) out.push(path)
  }
  return out
}

test('the retired public number does not appear in the repo', () => {
  const hits: string[] = []
  for (const path of files(root)) {
    let text: string
    try {
      text = readFileSync(path, 'utf8')
    } catch {
      continue
    }
    if (text.includes('\u0000')) continue
    for (const needle of retired) {
      if (text.includes(needle)) hits.push(`${relative(root, path)} contains a retired phone string`)
    }
  }
  assert.deepEqual(hits, [])
})

test('llms.txt contact line names the current phone and WhatsApp', () => {
  const text = readFileSync(resolve(root, 'public/llms.txt'), 'utf8')
  assert.ok(
    text.includes(
      'Book direct: https://casaventuras.com (pickup time set with our team, direct WhatsApp contact), email micasaventuras@gmail.com, phone & WhatsApp +1 787 417 8721',
    ),
  )
})
