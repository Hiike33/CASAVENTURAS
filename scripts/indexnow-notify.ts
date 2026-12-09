#!/usr/bin/env node
// Submit changed sitemap URLs to IndexNow. A URL is sent when its lastmod
// changed or its rendered HTML hash changed. Hashes are stored only after
// this step runs, which is after the post-deploy checks. Always exits 0:
// a non-200, a timeout, a KV error, or a thrown error is logged and must
// not fail the deploy.

import {
  readContentHashFromKv,
  readLastmodFromKv,
  runIndexNow,
  writeContentHashToKv,
  writeLastmodToKv,
} from '../lib/indexnow.ts'

runIndexNow({
  loadPrevious: () => readLastmodFromKv(),
  savePrevious: map => writeLastmodToKv(map),
  loadHashes: () => readContentHashFromKv(),
  saveHashes: map => writeContentHashToKv(map),
})
  .then(code => {
    process.exit(code)
  })
  .catch(error => {
    const message = error instanceof Error ? error.message : String(error)
    console.log(`IndexNow error: ${message}`)
    process.exit(0)
  })
