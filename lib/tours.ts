/**
 * Backward-compat shim for sync Client Component imports.
 *
 * Returns the EN (default locale) content, already enriched with the Bokun
 * snapshot (D-020 Phase 5: tour.price is overridden with the retail rate the
 * snapshot captured, and tour.pricedPerPerson is set from the rate config).
 *
 * Snapshot only. Hourly KV prices are applied by getCMS().getTours() and by
 * toursForHourly() (lib/cms/client.ts) when a client component has the payload
 * from HourlyPriceProvider. This shim cannot read KV. Server Components that
 * need the hourly price should call getCMS().getTours(locale).
 */

import { enrichToursWithSnapshot, type BokunSnapshotMap } from '@/lib/bokun/snapshot'
import { withResolvedSeoPrice } from '@/lib/bokun/display-price'
import { tours as rawTours } from '@/lib/cms/data/tours.en'
import bokunSnapshot from '@/lib/cms/data/bokun-snapshot.json'

export type { Tour, Review, SiteConfig } from '@/lib/types/cms'
export const tours = enrichToursWithSnapshot(rawTours, bokunSnapshot as BokunSnapshotMap).map(tour =>
  withResolvedSeoPrice(tour, 'en'),
)
export { siteConfig } from '@/lib/cms/data/site-config.en'
