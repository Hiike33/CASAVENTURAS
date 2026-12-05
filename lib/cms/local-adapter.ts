import type { Tour, Review, SiteConfig, FAQ, Guide } from '@/lib/types/cms'
import type { CMSAdapter } from './adapter'
import type { Locale } from '@/i18n/routing'
import { enrichToursWithSnapshot, type BokunSnapshotMap } from '@/lib/bokun/snapshot'
import { applyPublicPrices, resolvePriceTokens } from '@/lib/bokun/hourly-prices'
import { getRequestPriceSources } from '@/lib/bokun/request-hourly-prices'
import { withResolvedSeoPrice } from '@/lib/bokun/display-price'

// Static imports per locale. Next.js / Webpack tree-shake the ones that are
// unused on a given page, so bundle cost is paid only when needed.
import * as toursEn from './data/tours.en'
import * as toursEs from './data/tours.es'
import * as toursFr from './data/tours.fr'
import * as reviewsEn from './data/reviews.en'
import * as reviewsEs from './data/reviews.es'
import * as reviewsFr from './data/reviews.fr'
import * as configEn from './data/site-config.en'
import * as configEs from './data/site-config.es'
import * as configFr from './data/site-config.fr'
import * as faqsEn from './data/faqs.en'
import * as faqsEs from './data/faqs.es'
import * as faqsFr from './data/faqs.fr'
import * as guidesEn from './data/guides.en'
import * as guidesEs from './data/guides.es'
import * as guidesFr from './data/guides.fr'
// Build-time Bokun snapshot. Refreshed by scripts/fetch-bokun-snapshot.ts;
// committed as {} by default so the bundle always has something to import.
// Webpack inlines the file at build time, no fs access needed at runtime —
// which lets the merged Tour[] ship to client components (e.g. Nav.tsx)
// without dragging node:fs into the browser bundle.
import bokunSnapshot from './data/bokun-snapshot.json'

const DATA = {
  en: { tours: toursEn, reviews: reviewsEn, config: configEn, faqs: faqsEn, guides: guidesEn },
  es: { tours: toursEs, reviews: reviewsEs, config: configEs, faqs: faqsEs, guides: guidesEs },
  fr: { tours: toursFr, reviews: reviewsFr, config: configFr, faqs: faqsFr, guides: guidesFr },
} as const

const DEFAULT_LOCALE: Locale = 'en'

async function withHourlyPrices(tours: Tour[], locale: Locale): Promise<Tour[]> {
  const sources = await getRequestPriceSources()
  return applyPublicPrices(tours, sources.hourly, sources.lastKnown).map(tour =>
    withResolvedSeoPrice(tour, locale),
  )
}

function withHourlyFaqCopy(
  faqs: readonly FAQ[],
  sources: Awaited<ReturnType<typeof getRequestPriceSources>>,
  locale: Locale,
): FAQ[] {
  const snapshot = bokunSnapshot as BokunSnapshotMap
  const options = { lastKnown: sources.lastKnown, locale }
  return faqs.map(faq => ({
    ...faq,
    question: resolvePriceTokens(faq.question, sources.hourly, snapshot, options),
    answer: resolvePriceTokens(faq.answer, sources.hourly, snapshot, options),
  }))
}

/**
 * LocalAdapter — reads from static TypeScript files in lib/cms/data/.
 *
 * Default adapter: CMS copy is bundled at build time. Tour prices prefer a
 * fresh hourly KV document, then last-known, and hide the amount when the
 * only source left is older than 7 days. When plugging a real
 * CMS, create e.g. SanityAdapter/ContentfulAdapter implementing the same
 * CMSAdapter interface and swap via lib/cms/index.ts.
 *
 * Locale dispatch: each method reads from DATA[locale]. Missing translations
 * are handled at the file level (tours.fr.ts just re-exports tours.en.ts
 * until a proper French translation lands).
 *
 * Tour prices prefer a fresh hourly KV document, then last-known. Checkout
 * does not read that document.
 */
export class LocalAdapter implements CMSAdapter {
  async getTours(locale: Locale = DEFAULT_LOCALE): Promise<Tour[]> {
    const enriched = enrichToursWithSnapshot(
      DATA[locale].tours.tours,
      bokunSnapshot as BokunSnapshotMap,
    )
    return withHourlyPrices(enriched, locale)
  }

  async getTour(slug: string, locale: Locale = DEFAULT_LOCALE): Promise<Tour | null> {
    const enriched = enrichToursWithSnapshot(
      DATA[locale].tours.tours,
      bokunSnapshot as BokunSnapshotMap,
    )
    const match = enriched.find(t => t.slug === slug)
    if (!match) return null
    const [priced] = await withHourlyPrices([match], locale)
    return priced ?? match
  }

  async getReviews(filterTour?: string, locale: Locale = DEFAULT_LOCALE): Promise<Review[]> {
    const all = DATA[locale].reviews.reviews
    if (!filterTour) return all
    const needle = filterTour.toLowerCase()
    return all.filter(r => r.tour.toLowerCase().includes(needle))
  }

  async getSiteConfig(locale: Locale = DEFAULT_LOCALE): Promise<SiteConfig> {
    return DATA[locale].config.siteConfig
  }

  async getFaqs(tourSlug?: string, locale: Locale = DEFAULT_LOCALE): Promise<FAQ[]> {
    const sources = await getRequestPriceSources()
    const { generalFaqs, tourFaqs } = DATA[locale].faqs
    if (!tourSlug) return withHourlyFaqCopy(generalFaqs, sources, locale)
    return withHourlyFaqCopy(tourFaqs[tourSlug] ?? [], sources, locale)
  }

  async getGuides(tourSlug?: string, locale: Locale = DEFAULT_LOCALE): Promise<Guide[]> {
    const all = DATA[locale].guides.guides
    if (!tourSlug) return all
    return all.filter(g => g.tours?.includes(tourSlug) ?? false)
  }
}

// Display prices come from the hourly KV document, then last-known. The
// snapshot file has no hourly timestamp and is not shown once it is the
// only source left.
// The per-request live starting-price helper stays available for the booking
// form (/api/bokun/starting-price) and is not applied here. Checkout reads
// Bókun at submit time and does not use this adapter's price.
