import { enrichToursWithSnapshot, type BokunSnapshotMap } from '../../bokun/snapshot.ts'
import type { Tour } from '../../types/cms.ts'
import bokunSnapshot from './bokun-snapshot.json' with { type: 'json' }

const SNAPSHOT = bokunSnapshot as BokunSnapshotMap

/**
 * CMS tours with `price` and `pricedPerPerson` taken from the committed
 * Bokun snapshot (D-062). Static copy (FAQ, Cavi) cannot await the live
 * price fetch, so it reads this build-time value instead of the historical
 * CMS fallback (`price: 89` / `price: 249`).
 */
export function snapshotPricedTours(tours: ReadonlyArray<Tour>): Tour[] {
  return enrichToursWithSnapshot(tours, SNAPSHOT)
}
