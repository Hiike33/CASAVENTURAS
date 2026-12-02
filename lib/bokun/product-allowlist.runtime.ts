/**
 * Runtime binding of the product allowlist to the committed Bokun snapshot.
 *
 * Imports the JSON (webpack-inlined, same pattern as lib/cms/client.ts) and
 * exposes a zero-arg guard for the GET proxy routes. Separate from
 * product-allowlist.ts so the pure logic stays `node --test`-importable
 * (a default JSON import needs an ESM import attribute under node, which
 * webpack does not require).
 */

import snapshot from '../cms/data/bokun-snapshot.json'
import {
  buildProductAllowlist,
  isAllowedProductId as isAllowedIn,
  type SnapshotLike,
} from './product-allowlist.ts'

const ALLOWED_PRODUCT_IDS = buildProductAllowlist(snapshot as SnapshotLike)

/** True when `id` is one of the site's real Bokun products (from the snapshot). */
export function isAllowedProductId(id: number): boolean {
  return isAllowedIn(ALLOWED_PRODUCT_IDS, id)
}
