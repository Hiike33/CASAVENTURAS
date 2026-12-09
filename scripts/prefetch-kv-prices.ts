#!/usr/bin/env node
// Copy bokun-hourly-prices and bokun-last-known-prices into
// lib/bokun/build-kv-prices.json so the static prerender can print them.
// The Worker binding is not available during `next build`. A direct KV
// read uses CLOUDFLARE_API_TOKEN when it is set. Otherwise the current
// site API, which reads the same binding, is the copy. A miss writes
// nulls and does not fail the build.

import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { coalesceBuildPrices } from '../lib/bokun/request-hourly-prices.ts'
import { HOURLY_PRICE_KEY, LAST_KNOWN_PRICE_KEY } from '../lib/bokun/hourly-prices.ts'

const NAMESPACE_ID = 'd2eec831c4c14b04a0b248e89fa9ac44'
const PUBLIC_PRICE_URL = 'https://casaventuras.com/api/bokun/hourly-prices'
const out = resolve(dirname(fileURLToPath(import.meta.url)), '../lib/bokun/build-kv-prices.json')

async function readKvKey(key: string): Promise<unknown> {
  const token = process.env.CLOUDFLARE_API_TOKEN
  const account = process.env.CLOUDFLARE_ACCOUNT_ID
  if (!token || !account) return null
  const url =
    `https://api.cloudflare.com/client/v4/accounts/${account}` +
    `/storage/kv/namespaces/${NAMESPACE_ID}/values/${encodeURIComponent(key)}`
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) return null
    return JSON.parse(await res.text()) as unknown
  } catch {
    return null
  }
}

async function readPublic(): Promise<{ hourly: unknown; lastKnown: unknown } | null> {
  try {
    const res = await fetch(PUBLIC_PRICE_URL, { headers: { accept: 'application/json' } })
    if (!res.ok) return null
    const data = (await res.json()) as { ok?: boolean; prices?: unknown; lastKnown?: unknown }
    if (!data || data.ok !== true) return null
    return { hourly: data.prices ?? null, lastKnown: data.lastKnown ?? null }
  } catch {
    return null
  }
}

async function main(): Promise<void> {
  const primary = {
    hourly: await readKvKey(HOURLY_PRICE_KEY),
    lastKnown: await readKvKey(LAST_KNOWN_PRICE_KEY),
  }
  const sources = coalesceBuildPrices(primary, await readPublic())
  writeFileSync(out, `${JSON.stringify({ hourly: sources.hourly, lastKnown: sources.lastKnown }, null, 2)}\n`)
  const slugs = sources.hourly?.tours ? Object.keys(sources.hourly.tours) : []
  console.log(
    sources.hourly || sources.lastKnown
      ? `prefetch prices ${sources.hourly?.updatedAt ?? sources.lastKnown?.updatedAt} ${slugs.join(',')}`
      : 'prefetch prices empty',
  )
}

main().catch(error => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`prefetch prices failed: ${message}`)
  writeFileSync(out, `${JSON.stringify({ hourly: null, lastKnown: null }, null, 2)}\n`)
})
