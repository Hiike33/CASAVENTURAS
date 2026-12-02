// Row in the "Guests" section : category title + age hint + unit price
// + quantity stepper. Composes QtyStepper.
//
// Extracted from components/CheckoutPanel.tsx during Phase 2A. Receives
// the parent's `t` (CheckoutPanel namespace) and forwards translated
// aria-labels to QtyStepper — same pass-through pattern used by every
// other sub-component in components/checkout/ (WhatsIncludedPanel,
// MeetingPointBlock, PromoCodeBlock, …).

import type { PricingCategory } from '@/app/api/bokun/checkout-context/route'
import type { useTranslations } from 'next-intl'
import QtyStepper from './QtyStepper'

type T = ReturnType<typeof useTranslations<'CheckoutPanel'>>

export default function PricingCategoryRow({
  category,
  quantity,
  unitPrice,
  showUnitPrice,
  onChange,
  max,
  last,
  t,
}: {
  category: PricingCategory
  quantity: number
  unitPrice: number
  // Hidden for per-booking tours where the categories are manifest-only
  // and the displayed unit would mislead (each row would echo tour.price).
  showUnitPrice: boolean
  onChange: (v: number) => void
  /** Optional per-category upper bound (D-034). See computeCategoryMax. */
  max?: number
  last: boolean
  t: T
}) {
  const ageHint =
    category.minAge && category.maxAge && category.maxAge > 0
      ? `${category.minAge}–${category.maxAge} yrs`
      : null
  return (
    <div
      className={`flex items-center justify-between px-4 py-3 ${last ? '' : 'border-b border-[#E5E5E5]'}`}
    >
      <div>
        <p className="text-[13px] font-normal text-[#111]">{category.title}</p>
        {ageHint && (
          <p className="text-[10px] font-light text-[#717170] mt-0.5">{ageHint}</p>
        )}
      </div>
      <div className="flex items-center gap-4">
        {showUnitPrice && (
          <span className="text-[12px] font-light text-[#4F4F4E]">${unitPrice}</span>
        )}
        <QtyStepper
          value={quantity}
          onChange={onChange}
          max={max}
          decreaseLabel={t('qtyDecrease')}
          increaseLabel={t('qtyIncrease')}
        />
      </div>
    </div>
  )
}
