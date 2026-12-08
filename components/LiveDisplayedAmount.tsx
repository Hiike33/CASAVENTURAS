'use client'

import type { Tour } from '@/lib/types/cms'
import { quoteTour } from '@/lib/bokun/quoted-price'
import { displayedAmount, formatFromPrice } from '@/lib/bokun/public-price'
import { usePriceSources } from '@/components/HourlyPriceProvider'

export default function LiveDisplayedAmount({
  tour,
  locale,
  template,
  card = false,
}: {
  tour: Tour
  locale: string
  template?: string
  card?: boolean
}) {
  const sources = usePriceSources()
  const priced = quoteTour(tour, sources)
  const text = template
    ? formatFromPrice(template, priced, locale)
    : displayedAmount(priced, locale)
  if (!card) return <>{text}</>
  return (
    <div
      className={`${priced.priceSuppressed ? 'text-[18px] md:text-[22px]' : 'text-[34px] md:text-[44px]'} font-light text-white leading-none tracking-tight`}
    >
      {text}
    </div>
  )
}
