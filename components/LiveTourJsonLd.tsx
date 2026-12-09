'use client'

import type { Tour } from '@/lib/types/cms'
import type { Locale } from '@/i18n/routing'
import { buildTouristTrip } from '@/lib/schema/tourist-trip'
import { usePriceSources } from '@/components/HourlyPriceProvider'

/**
 * Tour JSON-LD. The static shell has no KV, so the first render omits
 * Offer.price, the same way the card says "See live prices". After
 * HourlyPriceProvider loads, the script is replaced with the quoted amount.
 * The key remounts the node: React does not reliably rewrite a script that
 * is already in the document.
 */
export default function LiveTourJsonLd({ tour, locale }: { tour: Tour; locale: Locale }) {
  const sources = usePriceSources()
  const json = JSON.stringify(buildTouristTrip(tour, locale, { sources })).replace(/</g, '\\u003c')
  return <script key={json} type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
