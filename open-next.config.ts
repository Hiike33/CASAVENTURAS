import { defineCloudflareConfig } from '@opennextjs/cloudflare'
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache'
import doQueue from '@opennextjs/cloudflare/overrides/queue/do-queue'

// ISR lives in R2 (OpenNext's prescribed incremental cache; KV is eventually
// consistent and not recommended for route payloads). The durable-object
// queue runs time-based revalidation. Cache interception serves a hit
// without booting the Next server. Bindings are in wrangler.jsonc.
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
  enableCacheInterception: true,
})
