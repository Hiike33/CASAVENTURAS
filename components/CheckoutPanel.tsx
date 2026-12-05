'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useTranslations, useLocale } from 'next-intl'
import PhoneInput, { type Country } from 'react-phone-number-input'
import flags from 'react-phone-number-input/flags'
import 'react-phone-number-input/style.css'
import type { PhoneCountry } from '@/lib/bokun/checkout-payload'
import { loadStripe, type Stripe } from '@stripe/stripe-js'
import {
  Elements,
  CardElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js'
import type { Tour } from '@/lib/tours'
import type {
  CheckoutContext,
  PricingCategory,
} from '@/app/api/bokun/checkout-context/route'
import { CLIENT_CHECKOUT_MODE } from '@/lib/bokun/checkout-mode'
import type { RuntimeRatePrice } from '@/lib/bokun/checkout-prices'
import { formatCheckoutErrorMessage } from '@/lib/bokun/checkout-payload'
import { track } from '@/lib/analytics/events'
import { attributionNote } from '@/lib/utm'
import {
  HEARD_VIA,
  bookingSourceFromSignals,
  captureVisitSource,
  readVisitSource,
} from '@/lib/booking-source'
import PromoCodeBlock from '@/components/checkout/PromoCodeBlock'
import WhatsIncludedPanel from '@/components/checkout/WhatsIncludedPanel'
import StripeCard from '@/components/checkout/StripeCard'
import MeetingPointBlock from '@/components/checkout/MeetingPointBlock'
import PricingCategoryRow from '@/components/checkout/PricingCategoryRow'
import Section from '@/components/checkout/Section'
import Field from '@/components/checkout/Field'
import CancellationLine from '@/components/checkout/CancellationLine'
import DevMockBanner from '@/components/checkout/DevMockBanner'
import SuccessState from '@/components/checkout/SuccessState'
import CheckoutHeader from '@/components/checkout/CheckoutHeader'
import CheckoutTotalsBlock from '@/components/checkout/CheckoutTotalsBlock'
import CheckoutPickupBlock from '@/components/checkout/CheckoutPickupBlock'
import { useCheckoutContext } from '@/lib/checkout/use-checkout-context'
import { useCheckoutTotal } from '@/lib/checkout/use-checkout-total'
import { usePromoValidation } from '@/lib/checkout/use-promo-validation'
import { computeCategoryMax } from '@/lib/checkout/checkout-totals'
import {
  validateSubmitPreflight,
  buildSubmitBody,
  checkPriceMismatch,
  type CheckoutFormState,
} from '@/lib/checkout/submit-helpers'

// Inline checkout panel wired to Bókun + Stripe.
//
//   CHECKOUT_MODE=dev-mock — submit route returns a fake confirmed booking
//     after ~700ms. Card iframe still mounts, token is created (valid
//     Stripe call against pk_live_), but never used server-side so no
//     charge happens.
//   CHECKOUT_MODE=live     — real token is sent to Bókun /checkout.json/submit,
//     the card is actually charged via the vendor's Stripe connection.
//
// Palette strictly aligned with BookingSidebar (#248D6C / #1C6E54 /
// #E5E5E5 / #111 / #4F4F4E / #717170 / #FAFAFA / #E6F3EE).

type Step = 'form' | 'submitting' | 'success' | 'error'

const STRIPE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
// Module-scope singleton — Stripe recommends calling loadStripe once. We
// still handle the `null` case (missing key) inside the inner component
// so the form degrades gracefully instead of crashing.
const stripePromise: Promise<Stripe | null> = STRIPE_KEY
  ? loadStripe(STRIPE_KEY)
  : Promise.resolve(null)

export type CheckoutPanelProps = {
  tour: Tour
  /** yyyy-MM-dd — from the BookingSidebar date picker */
  date?: string
  /** Bókun-issued slot id (the "startTimeId" in availabilities) */
  startTimeId?: number
  /** Bókun-issued rate id (from availability response) */
  rateId?: number
  /** Free-form label surfaced in the header (e.g., "Bus 2 · 08:00") */
  startTimeLabel?: string
  /** When true, renders the preview amber banner above the header. */
  devMock?: boolean
  /** Optional handler to close/dismiss the panel (e.g., drawer cancel). */
  onClose?: () => void
  /**
   * Live per-rate prices lifted from the parent's selected availability slot.
   * When present, the checkout uses these instead of the build-time snapshot
   * — keeps displayed prices in sync with what Bokun will charge at submit.
   * Absent → UI falls back to tour.bokunSnapshot (≤ 6h stale, always safe).
   */
  pricesByRate?: RuntimeRatePrice[]
  /**
   * Guest count from the upstream form (BookingSidebar / HomeBookingForm).
   * Propagated into the qty seed of the defaultCategory (Adult) so the
   * user doesn't have to re-type the value when entering the panel.
   * Optional — omitting falls back to the legacy "2 adults" default.
   */
  initialGuests?: number
  /**
   * Called when the server pre-check returns 409 slotCapacityExceeded
   * (another booking consumed the slot between display and submit).
   * Parent should re-fetch availability + close the panel so the user
   * lands back on the slot picker with the stale slot visually grayed
   * by the existing isSlotAvailable filter. See submit-precheck.ts.
   */
  onCapacityExceeded?: () => void
}

export default function CheckoutPanel(props: CheckoutPanelProps) {
  return (
    <Elements stripe={stripePromise}>
      <CheckoutPanelInner {...props} />
    </Elements>
  )
}

function CheckoutPanelInner({
  tour,
  date = '2026-05-15',
  startTimeId = 0,
  rateId = 0,
  startTimeLabel = 'Bus 2 · 08:00',
  devMock = CLIENT_CHECKOUT_MODE === 'dev-mock',
  onClose,
  pricesByRate,
  initialGuests,
  onCapacityExceeded,
}: CheckoutPanelProps) {
  const t = useTranslations('CheckoutPanel')
  const tCommon = useTranslations('Common')
  // GDPR Art 7 explicit consent — must be true before Pay enables. Server
  // route validate() enforces literal true as defense in depth against
  // DevTools tampering. Audit /audit-privacy-policy 2026-05-29 Fix #5.
  const [privacyConsent, setPrivacyConsent] = useState(false)
  // PR Alcohol Beverages Act + dram-shop liability — Salsa Rooftop serves
  // alcohol (CLAUDE.md projet : "Includes: Free Piña Colada"), Terms §6
  // states 18+ requirement. UI gate suffices : false declaration shifts
  // liability to the user, venue does ID check on-site. Audit Fix #3.
  const [ageConfirm, setAgeConfirm] = useState(false)
  const requiresAgeGate = tour?.slug === 'salsa'
  // Map next-intl locale → libphonenumber-js default country so a French
  // visitor typing "06 75 81 61 69" is normalised to "+33 6 75 81 61 69"
  // before being sent to Bokun (D-031). Unknown locales fall back to US.
  const locale = useLocale()
  const phoneCountry: PhoneCountry =
    locale === 'fr' ? 'fr' : locale === 'es' ? 'es' : 'us'
  // Default country for the phone selector — pre-selected based on the
  // next-intl locale (UX hint). Users can change it via the dropdown to
  // any of the ~250 countries supported by libphonenumber-js. D-032 pivot
  // from D-031 Option B (read-only prefix) → Option A (full dropdown
  // country selector via react-phone-number-input) after Coach Eli
  // incident showed cases like Guadeloupe (+590) that B couldn't handle.
  const defaultPhoneCountry: Country =
    phoneCountry === 'fr' ? 'FR' : phoneCountry === 'es' ? 'ES' : 'US'
  const stripe = useStripe()
  const elements = useElements()
  const [step, setStep] = useState<Step>('form')
  const [errorMsg, setErrorMsg] = useState('')
  const [confirmation, setConfirmation] = useState<{
    code: string
    total: number
    // D-043: when set, SuccessState renders an inline banner so the user
    // isn't surprised by a Stripe receipt that differs from the preview.
    mismatch?: { preview: number; bokun: number }
  } | null>(null)
  const { ctx, qty, setQty, error: ctxError, retry: ctxRetry } = useCheckoutContext(tour.bokunProductId, initialGuests)
  const [form, setForm] = useState<CheckoutFormState>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    pickupId: null,
    pickupTitle: '',
    roomNumber: '',
    customPickup: false,
    customPickupAddress: '',
    customPickupLat: undefined,
    customPickupLon: undefined,
    answers: {},
    requests: '',
    heardVia: '',
  })

  const needs = (field: string) =>
    ctx?.requiredCustomerFields?.includes(field) ?? false
  const selectedPickup = ctx?.pickupPlaces.find(p => p.id === form.pickupId)
  const needsRoomNumber =
    !form.customPickup && selectedPickup?.askForRoomNumber === true

  // Per-category price map + booking total — see lib/checkout/use-checkout-total
  // (math) and lib/checkout/checkout-totals.test.ts (13 unit tests covering
  // per-booking, per-person, fallback, and edge cases).
  const { total, totalGuests, rateFor } = useCheckoutTotal({
    ctx,
    qty,
    tour,
    pricesByRate,
    rateId,
  })

  // Promo state machine + debounced live validation against
  // /api/bokun/promo/validate. See lib/checkout/use-promo-validation
  // for the stale-response guard, telemetry, and the full flow.
  const { promoInput, setPromoInput, promoState, promoError, promoBreakdown } =
    usePromoValidation({ ctx, startTimeId, rateId, date, total, qty })

  // The amount the UI should display as "Total" — the preview breakdown
  // when a code is validated, otherwise the raw computed total.
  const effectiveTotal =
    promoState === 'valid' && promoBreakdown ? promoBreakdown.total : total

  const meetingPoint = ctx?.startPoints?.[0]
  const showMeetingPoint =
    ctx?.meetingType === 'MEET_ON_LOCATION' && Boolean(meetingPoint)
  const showPickup = Boolean(ctx?.pickupService) && (ctx?.pickupPlaces.length ?? 0) > 0
  // Tours with a pickup service always offer "custom address" as a fallback
  // so a traveller whose hotel isn't in the list can still book — even when
  // Bokun doesn't flip customPickupAllowed (empirically unreliable: audit
  // 2026-04-22 showed the admin toggle doesn't propagate to the REST API).
  // We prefer the explicit Bokun flag when it IS true, else fall back on
  // pickupService=true as a proxy.
  const showCustomPickupToggle =
    ctx?.customPickupAllowed === true || ctx?.pickupService === true

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    // GDPR Art 7 client-side guard ; server enforces too via validate().
    if (!privacyConsent) return
    // Salsa 18+ age gate (PR Alcohol Beverages Act) — gates only for
    // alcohol-serving tours, no-op otherwise. Audit Fix #3.
    if (requiresAgeGate && !ageConfirm) return
    const card = elements?.getElement(CardElement) ?? null

    // Pre-flight guards — see lib/checkout/submit-helpers (7 unit tests
    // cover ctx-missing, stripe-missing, card-missing, promo-not-validated).
    const guard = validateSubmitPreflight({
      ctx, stripe, elements, card, promoInput, promoState,
    })
    if (!guard.ok) {
      // ctxMissing is silent (context still loading is not a user error);
      // every other key surfaces a translated message in the red banner.
      if (guard.errorKey !== 'ctxMissing') {
        setStep('error')
        setErrorMsg(t(guard.errorKey))
      }
      return
    }
    // ctx, stripe, elements and card are non-null beyond this point.
    // Type-narrowing the discriminated union doesn't carry through
    // separate refs, so we re-assert below via `!`.

    setStep('submitting')
    setErrorMsg('')
    track.bookingAttempt({ tourSlug: tour.slug, value: effectiveTotal })

    const { token, error: stripeError } = await stripe!.createToken(card!, {
      name: `${form.firstName} ${form.lastName}`.trim(),
    })
    if (stripeError || !token) {
      setStep('error')
      setErrorMsg(stripeError?.message ?? t('cardValidationError'))
      return
    }

    try {
      // The body shape is shared with the /api/bokun/checkout/submit
      // route via the CheckoutSubmitRequest type — buildSubmitBody is
      // the single source of truth for client → server payload mapping
      // (15 unit tests cover the cascade rules around customPickup).
      const coupon =
        promoState === 'valid' && promoBreakdown ? promoBreakdown.code : undefined
      const attribution = attributionNote()
      captureVisitSource()
      const bookingSource = bookingSourceFromSignals(readVisitSource(), form.heardVia)
      const body = buildSubmitBody({
        form: attribution
          ? {
              ...form,
              requests: [form.requests.trim(), attribution].filter(Boolean).join('\n'),
            }
          : form,
        bookingSource,
        qty,
        ctx: ctx!,
        startTimeId,
        rateId,
        date,
        privacyConsent,
        tokenId: token.id,
        promoState,
        promoBreakdown,
        needsTitleField: needs('title'),
        phoneCountry,
        // D-039: pass the preview total so the server route can log
        // preview/Bokun drift via Cloudflare Worker logs (durable),
        // complementing the client-side console.error below.
        preview: effectiveTotal,
      })
      const res = await fetch('/api/bokun/checkout/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = (await res.json()) as
        | { ok: true; booking: { confirmationCode: string; totalPrice?: number } }
        | { ok: false; error: string; detail?: unknown }
      if (!data.ok) {
        // Plan B server-side anti-overbook : the slot was consumed by
        // another booking between display and submit. Signal the parent
        // form so it re-fetches availability + closes the panel; the
        // SlotPicker then visibly grays the stale slot via the existing
        // isSlotAvailable filter (commit fd1d72d). No retry button needed.
        if (data.error === 'slotCapacityExceeded' && onCapacityExceeded) {
          onCapacityExceeded()
          return
        }
        setStep('error')
        setErrorMsg(formatCheckoutErrorMessage(data.error, data.detail))
        return
      }

      // Telemetry guard : flag preview/Bokun price drift > 1 cent.
      // See lib/checkout/submit-helpers.checkPriceMismatch (3 unit tests).
      const mismatch = checkPriceMismatch({
        preview: effectiveTotal,
        bokunTotal: data.booking.totalPrice,
        promoCode: promoBreakdown?.code,
      })
      if (mismatch) {
        // eslint-disable-next-line no-console
        console.error('[checkout-panel] preview/submit total mismatch', mismatch)
      }

      const finalTotal = data.booking.totalPrice ?? effectiveTotal
      setConfirmation({
        code: data.booking.confirmationCode,
        total: finalTotal,
        // D-043: surface the detected drift so SuccessState renders an inline
        // alert banner — transparent UX, no blocking. The drift is real money
        // (Stripe charged finalTotal, not effectiveTotal) so the user should
        // know before reading the Stripe receipt. Option (a) per ② audit.
        ...(mismatch ? { mismatch: { preview: mismatch.preview, bokun: mismatch.bokun } } : {}),
      })
      setStep('success')
      // GA4 standard `purchase` event — feeds the built-in e-commerce
      // reports automatically (conversion rate, revenue, abandoned cart).
      track.purchase({
        tourSlug: tour.slug,
        value: finalTotal,
        confirmationCode: data.booking.confirmationCode,
        coupon,
        trafficClass: bookingSource?.trafficClass,
        aiSource: bookingSource?.aiSource,
        heardVia: bookingSource?.heardVia,
      })
      track.adsPurchaseConversion({
        value: finalTotal,
        transactionId: data.booking.confirmationCode,
      })
    } catch (err) {
      setStep('error')
      setErrorMsg(err instanceof Error ? err.message : t('networkError'))
    }
  }

  if (step === 'success' && confirmation) {
    return (
      <SuccessState
        tour={tour}
        total={confirmation.total}
        date={date}
        code={confirmation.code}
        t={t}
        mismatch={confirmation.mismatch}
      />
    )
  }

  return (
    <aside className="border border-[#E5E5E5] bg-white">
      {devMock && <DevMockBanner t={t} />}

      <CheckoutHeader
        title={ctx?.title ?? tour.name}
        date={date}
        startTimeLabel={startTimeLabel}
        totalGuests={totalGuests}
        onClose={onClose}
        t={t}
        tCommon={tCommon}
      />

      {showMeetingPoint && meetingPoint && (
        <MeetingPointBlock point={meetingPoint} t={t} />
      )}

      {ctxError && (
        <div
          role="alert"
          className="mx-6 mt-4 border border-[#C44] bg-[#FEF2F2] px-4 py-3 text-[12px] text-[#7A1F1F]"
        >
          <p className="font-medium">{t('ctxErrorTitle')}</p>
          <p className="mt-1 font-light">{t('ctxErrorBody')}</p>
          <button
            type="button"
            onClick={ctxRetry}
            className="mt-2 text-[11px] font-medium tracking-[0.1em] uppercase text-[#7A1F1F] underline underline-offset-2 hover:text-[#5A1717]"
          >
            {t('ctxErrorRetry')}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        {ctx && ctx.pricingCategories.length > 0 && (
          <Section title={t('guests')}>
            <div className="border border-[#E5E5E5]">
              {ctx.pricingCategories.map((c, idx) => {
                // D-034: cap shared across ALL categories (tour.maxOccupancy
                // = humans on the bus/boat, not per ticket type). Without
                // this, El Yunque (Adult+Child, cap 13) lets users book
                // 13+13=26 — same class as the catamaran 2026-05-21 bug.
                const categoryMax = computeCategoryMax(
                  tour.maxOccupancy,
                  totalGuests,
                  qty[c.id] ?? 0,
                )
                return (
                  <PricingCategoryRow
                    key={c.id}
                    category={c}
                    quantity={qty[c.id] ?? 0}
                    unitPrice={rateFor(c.id)}
                    showUnitPrice={tour.pricedPerPerson !== false}
                    max={categoryMax}
                    onChange={v =>
                      setQty(q => ({
                        ...q,
                        // Two-layer defense: UI disables `+` at max, AND
                        // setQty clamps the resulting value. Protects
                        // against DevTools bypass / programmatic .click().
                        [c.id]: Math.min(categoryMax, Math.max(0, v)),
                      }))
                    }
                    last={idx === ctx.pricingCategories.length - 1}
                    t={t}
                  />
                )
              })}
            </div>
          </Section>
        )}

        <Section title={t('guestDetails')}>
          <div className="grid grid-cols-2 gap-3">
            <Field id="cp-first" label={t('firstName')} required>
              <input
                id="cp-first"
                type="text"
                required
                value={form.firstName}
                onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                placeholder={t('firstNamePh')}
                className="w-full border border-[#E5E5E5] text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors placeholder:text-[#aaa]"
              />
            </Field>
            <Field id="cp-last" label={t('lastName')} required>
              <input
                id="cp-last"
                type="text"
                required
                value={form.lastName}
                onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                placeholder={t('lastNamePh')}
                className="w-full border border-[#E5E5E5] text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors placeholder:text-[#aaa]"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field id="cp-email" label={t('email')} required>
              <input
                id="cp-email"
                type="email"
                required
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder={t('emailPh')}
                className="w-full border border-[#E5E5E5] text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors placeholder:text-[#aaa]"
              />
            </Field>
            <Field id="cp-phone" label={t('phone')} required={needs('phoneNumber')}>
              <PhoneInput
                id="cp-phone"
                international
                defaultCountry={defaultPhoneCountry}
                /* react-phone-number-input expects `undefined` for empty
                 * value, not the empty string. Passing `""` confuses the
                 * country-detection logic and the dropdown falls back to
                 * the first alphabetical country (Guinea, GN) instead of
                 * honoring `defaultCountry`. */
                value={form.phone || undefined}
                onChange={v => setForm(f => ({ ...f, phone: v ?? '' }))}
                placeholder={t('phonePh')}
                className="cv-phone-input"
                /* Use the lib's inline SVG flags subexport — the default
                 * behaviour expects flags to be hosted at /country-flag-
                 * icons/3x2/{CC}.svg which we don't ship. Without this
                 * prop, all <img> tags 404 and the country icon stays
                 * stuck on the first one loaded (D-032 bugfix). */
                flags={flags}
                numberInputProps={{ required: needs('phoneNumber') }}
              />
            </Field>
          </div>

          {showPickup && ctx && (
            <CheckoutPickupBlock
              ctx={ctx}
              form={form}
              setForm={setForm}
              needsRoomNumber={needsRoomNumber}
              showCustomPickupToggle={showCustomPickupToggle}
              t={t}
            />
          )}
        </Section>

        {ctx && ctx.bookingQuestions.length > 0 && (
          <Section title={t('moreQuestions')}>
            {ctx.bookingQuestions.map(q => (
              <Field
                key={q.id}
                id={`cp-q-${q.id}`}
                label={q.label}
                required={q.required}
              >
                <input
                  id={`cp-q-${q.id}`}
                  type="text"
                  required={q.required}
                  value={form.answers[q.id] ?? ''}
                  onChange={e =>
                    setForm(f => ({
                      ...f,
                      answers: { ...f.answers, [q.id]: e.target.value },
                    }))
                  }
                  className="w-full border border-[#E5E5E5] text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors"
                />
              </Field>
            ))}
          </Section>
        )}

        <Field id="cp-heard-via" label={t('heardVia')}>
          <select
            id="cp-heard-via"
            value={form.heardVia ?? ''}
            onChange={e => setForm(f => ({ ...f, heardVia: e.target.value }))}
            className="w-full border border-[#E5E5E5] bg-white text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors"
          >
            <option value="">{t('heardViaPlaceholder')}</option>
            {HEARD_VIA.map(option => (
              <option key={option.id} value={option.value}>
                {t(`heardViaOptions.${option.id}`)}
              </option>
            ))}
          </select>
        </Field>

        <Field id="cp-requests" label={t('specialRequests')}>
          <textarea
            id="cp-requests"
            rows={2}
            value={form.requests}
            onChange={e => setForm(f => ({ ...f, requests: e.target.value }))}
            placeholder={t('specialRequestsPh')}
            className="w-full border border-[#E5E5E5] text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors placeholder:text-[#aaa] resize-none"
          />
        </Field>

        <PromoCodeBlock
          input={promoInput}
          onChange={setPromoInput}
          state={promoState}
          error={promoError}
          breakdown={promoBreakdown}
          t={t}
        />


        {ctx && (
          <WhatsIncludedPanel
            included={ctx.content.included}
            excluded={ctx.content.excluded}
            attention={ctx.content.attention}
            requirements={ctx.content.requirements}
            t={t}
          />
        )}

        <div className="h-px bg-[#E5E5E5]" />

        <Section title={t('payment')}>
          <StripeCard fallback={!STRIPE_KEY} t={t} />
          <p className="text-[10px] font-light text-[#717170] leading-relaxed mt-1">
            {t('paymentNote')}
          </p>
        </Section>

        {step === 'error' && errorMsg && (
          <div className="bg-red-50 border border-red-200 px-3.5 py-2.5 text-[12px] font-light text-red-700">
            {errorMsg}
          </div>
        )}

        <CheckoutTotalsBlock
          promoState={promoState}
          promoBreakdown={promoBreakdown}
          effectiveTotal={effectiveTotal}
          t={t}
        />

        <label className="flex items-start gap-2.5 pt-1">
          <input
            type="checkbox"
            required
            checked={privacyConsent}
            onChange={e => setPrivacyConsent(e.target.checked)}
            className="mt-0.5 accent-[#248D6C] cursor-pointer flex-shrink-0"
            data-test="checkout-privacy-consent"
          />
          <span className="text-[11px] font-light text-[#717170] leading-[1.5]">
            {tCommon.rich('privacyConsentLabel', {
              link: chunks => (
                <Link href="/privacy" className="text-[#248D6C] underline-offset-2 hover:underline">
                  {chunks}
                </Link>
              ),
            })}
          </span>
        </label>

        {requiresAgeGate && (
          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              required
              checked={ageConfirm}
              onChange={e => setAgeConfirm(e.target.checked)}
              className="mt-0.5 accent-[#248D6C] cursor-pointer flex-shrink-0"
              data-test="age-gate-18plus"
            />
            <span className="text-[11px] font-light text-[#717170] leading-[1.5]">
              {tCommon('ageGate18Plus')}
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={step === 'submitting' || totalGuests === 0 || !stripe || !privacyConsent || (requiresAgeGate && !ageConfirm)}
          className="cta-smoke cta-breathe w-full text-white text-[10px] font-semibold tracking-[0.16em] uppercase py-4 disabled:opacity-60"
        >
          {step === 'submitting'
            ? t('processing')
            : t('payAndConfirm', { amount: effectiveTotal })}
        </button>

        <CancellationLine policy={ctx?.cancellationPolicy} t={t} />
      </form>
    </aside>
  )
}

// PromoCodeBlock moved to components/checkout/PromoCodeBlock.tsx
// 10 sub-components moved to components/checkout/ during Phase 2A
// (StripeCard, MeetingPointBlock, CustomPickupToggle, PricingCategoryRow,
//  QtyStepper, Section, Field, CancellationLine, DevMockBanner, SuccessState)
