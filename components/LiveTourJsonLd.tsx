'use client'

import type { Tour } from '@/lib/types/cms'
import type { Locale } from '@/i18n/routing'
import { buildTouristTrip } from '@/lib/schema/tourist-trip'
import { usePriceSources } from '@/components/HourlyPriceProvider'

/**
 * Tour JSON-LD. The server render already has the KV quote, so the first
 * HTML includes Offer.price when a live or last-known price exists. After
 * HourlyPriceProvider refreshes, the script is replaced. The key remounts
 * the node: React does not reliably rewrite a script that is already in
 * the document.
 */
export default function LiveTourJsonLd({ tour, locale }: { tour: Tour; locale: Locale }) {
  const sources = usePriceSources()
  const json = JSON.stringify(buildTouristTrip(tour, locale, { sources })).replace(/</g, '\\u003c')
  return <script key={json} type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
