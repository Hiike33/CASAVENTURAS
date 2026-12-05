#!/usr/bin/env node
// Submit the live sitemap to IndexNow. Always exits 0: a non-200, a timeout,
// or a thrown error is logged by runIndexNow and must not fail the deploy.

import { runIndexNow } from '../lib/indexnow.ts'

runIndexNow()
  .then(code => {
    process.exit(code)
  })
  .catch(error => {
    const message = error instanceof Error ? error.message : String(error)
    console.log(`IndexNow error: ${message}`)
    process.exit(0)
  })
