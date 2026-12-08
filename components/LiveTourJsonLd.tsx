'use client'

import type { Tour } from '@/lib/types/cms'
import type { Locale } from '@/i18n/routing'
import { buildTouristTrip } from '@/lib/schema/tourist-trip'
import { usePriceSources } from '@/components/HourlyPriceProvider'

/**
 * Tour JSON-LD. The static shell has no KV, so the first render uses the
 * snapshot amount. After HourlyPriceProvider loads, the Offer price matches
 * the card.
 */
export default function LiveTourJsonLd({ tour, locale }: { tour: Tour; locale: Locale }) {
  const sources = usePriceSources()
  const json = JSON.stringify(buildTouristTrip(tour, locale, { sources })).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
