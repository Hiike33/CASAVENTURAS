#!/usr/bin/env node
// Submit changed sitemap URLs to IndexNow. Always exits 0: a non-200, a
// timeout, a KV error, or a thrown error is logged by runIndexNow and must
// not fail the deploy.

import { readLastmodFromKv, runIndexNow, writeLastmodToKv } from '../lib/indexnow.ts'

runIndexNow({
  loadPrevious: () => readLastmodFromKv(),
  savePrevious: map => writeLastmodToKv(map),
})
  .then(code => {
    process.exit(code)
  })
  .catch(error => {
    const message = error instanceof Error ? error.message : String(error)
    console.log(`IndexNow error: ${message}`)
    process.exit(0)
  })
