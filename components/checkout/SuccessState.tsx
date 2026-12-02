// Confirmation screen shown after Bokun returns a confirmationCode.
// Replaces the entire checkout form when step === 'success'.
//
// Extracted from components/CheckoutPanel.tsx during Phase 2A.
// D-043 (2026-05-28): optional `mismatch` prop renders an inline banner when
// the charged total differs from the preview, so the user isn't surprised by
// the Stripe receipt later. Option (a) per ② audit — transparent, no blocking.

import { useTranslations } from 'next-intl'
import type { Tour } from '@/lib/tours'
import { CheckIcon } from './icons'

type T = ReturnType<typeof useTranslations<'CheckoutPanel'>>

/** D-043: surfaced from CheckoutPanel when checkPriceMismatch fired. */
export type Mismatch = { preview: number; bokun: number }

export default function SuccessState({
  tour,
  total,
  date,
  code,
  t,
  mismatch,
}: {
  tour: Tour
  total: number
  date: string
  code: string
  t: T
  /** D-043: when set, an inline alert banner is rendered above the amount. */
  mismatch?: Mismatch
}) {
  return (
    <aside className="border border-[#E5E5E5] bg-white">
      <div className="bg-[#E6F3EE] border-b border-[#B8D9CF] px-6 py-5">
        <p className="text-[9px] font-medium tracking-[0.2em] uppercase text-[#248D6C] mb-1.5 flex items-center gap-2">
          <CheckIcon /> {t('bookingConfirmed')}
        </p>
        <p className="text-[#111] text-[20px] font-light leading-tight">{tour.name}</p>
        <p className="text-[12px] font-light text-[#4F4F4E] mt-1">
          {date} · {t('confirmationCode')} <span className="font-medium text-[#111]">{code}</span>
        </p>
      </div>
      <div className="p-6 space-y-4 text-[13px] font-light text-[#4F4F4E] leading-[1.7]">
        <p>{t('confirmationEmail', { code })}</p>
        {mismatch && (
          <div
            role="alert"
            className="border border-[#D4A14A] bg-[#FDF8EE] px-4 py-3 text-[12px] text-[#7A5A1F]"
          >
            <p className="font-medium">{t('priceMismatchTitle')}</p>
            <p className="mt-1 font-light">
              {t('priceMismatchBody', { preview: mismatch.preview, bokun: mismatch.bokun })}
            </p>
          </div>
        )}
        <div className="border-t border-[#E5E5E5] pt-4 flex items-baseline justify-between">
          <span className="text-[10px] font-medium tracking-[0.14em] uppercase text-[#717170]">
            {t('amountPaid')}
          </span>
          <span className="text-[20px] font-light text-[#111]">${total}</span>
        </div>
      </div>
    </aside>
  )
}
