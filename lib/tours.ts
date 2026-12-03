/**
 * Backward-compat shim for sync Client Component imports.
 *
 * Returns the EN (default locale) content, already enriched with the Bokun
 * snapshot (D-020 Phase 5: tour.price is overridden with the retail rate the
 * snapshot captured, and tour.pricedPerPerson is set from the rate config).
 *
 * IMPORTANT — snapshot only, NOT live. This shim and toursFor()
 * (lib/cms/client.ts) apply the ≤6h-stale build-time snapshot but CANNOT run
 * the async live-price enrichment that getCMS().getTours() layers on top
 * server-side (enrichWithLivePrices lives in next/cache and can't ship to the
 * browser). So between snapshot refreshes, tour.price here can lag the live
 * Bokun price that getTours() and the checkout display. A client surface that
 * needs the live number fetches it via /api/bokun/starting-price and folds it
 * on with applyLivePrices (see components/HomeBookingForm.tsx). Previously
 * these two paths were claimed identical — they are not once prices move.
 *
 * Locale-aware Server Components still prefer `getCMS().getTours(locale)` for
 * ES/FR content AND the live price. Client components on this shim display EN.
 */

import { enrichToursWithSnapshot, type BokunSnapshotMap } from '@/lib/bokun/snapshot'
import { withResolvedSeoPrice } from '@/lib/bokun/display-price'
import { tours as rawTours } from '@/lib/cms/data/tours.en'
import bokunSnapshot from '@/lib/cms/data/bokun-snapshot.json'

export type { Tour, Review, SiteConfig } from '@/lib/types/cms'
export const tours = enrichToursWithSnapshot(rawTours, bokunSnapshot as BokunSnapshotMap).map(withResolvedSeoPrice)
export { siteConfig } from '@/lib/cms/data/site-config.en'
