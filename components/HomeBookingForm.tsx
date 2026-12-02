'use client'
import { useEffect, useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { BokunAvailability, BokunAvailabilityResponse } from '@/lib/bokun/types'
import type { StartingPriceResponse } from '@/app/api/bokun/starting-price/route'
import { CLIENT_CHECKOUT_MODE } from '@/lib/bokun/checkout-mode'
import CheckoutPanel from '@/components/CheckoutPanel'
import { toursFor, siteConfigFor } from '@/lib/cms/client'
import { applyLivePrices } from '@/lib/bokun/display-price'
import { getDisplayTime, getDisplayDaysLabel, formatStartTime, getBookingTotal } from '@/lib/bokun/snapshot'
import {
  computeMaxGuests,
  computeMinGuests,
  isSlotAvailable,
} from '@/lib/bokun/slot-availability'
import AvailabilityCalendar from '@/components/AvailabilityCalendar'
import type { Locale } from '@/i18n/routing'

type AvailabilityState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ok'
      slots: number
      soldOut: boolean
      /** Full slot list, needed so we can render the pickup-time picker
          when Bokun returns more than one slot for the same date (e.g.
          El Yunque has 4 staggered bus pickups 08:00..08:30). */
      availabilities: BokunAvailability[]
      firstSlot?: BokunAvailability
    }

const BOKUN_CHANNEL_UUID = process.env.NEXT_PUBLIC_BOKUN_CHANNEL_UUID

export default function HomeBookingForm() {
  const t = useTranslations('HomeBookingForm')
  const tCommon = useTranslations('Common')
  const locale = useLocale() as Locale
  const snapshotTours = toursFor(locale)
  const siteConfig = siteConfigFor(locale)

  // Live-price bridge (D-020 gap): toursFor() carries ONLY the ≤6h-stale
  // build-time snapshot price — a client component can't await the server
  // live enrichment (next/cache) that LocalAdapter.getTours runs. Without
  // this, the dropdown label + total showed the snapshot while the checkout
  // charged the live Bokun rate. We fetch the live "starting from" price per
  // tour (see effect below) and fold it on; any tour without a fresh live
  // price silently keeps its snapshot value (applyLivePrices).
  const [livePrices, setLivePrices] = useState<ReadonlyMap<number, number>>(
    () => new Map(),
  )
  const tours = useMemo(
    () => applyLivePrices(snapshotTours, livePrices),
    [snapshotTours, livePrices],
  )

  const [tourSlug, setTourSlug] = useState(tours[0].slug)
  // PR Alcohol Beverages Act + dram-shop liability — Salsa serves alcohol.
  // Conditional age gate triggered when the selector lands on a tour whose
  // slug is 'salsa'. Same defense-in-depth pattern as BookingSidebar.
  // Audit Fix #3.
  const [ageConfirm, setAgeConfirm] = useState(false)
  const [date, setDate] = useState('')
  const [guests, setGuests] = useState('2')
  const [availability, setAvailability] = useState<AvailabilityState>({ kind: 'idle' })
  const [selectedSlotId, setSelectedSlotId] = useState<string | undefined>(undefined)
  const [inCheckout, setInCheckout] = useState(false)
  // Ephemeral message shown when guests gets auto-clamped because the
  // selected slot has fewer places than the current count. Same pattern
  // as BookingSidebar (4s auto-clear).
  const [clampMsg, setClampMsg] = useState<string | null>(null)
  // Symmetric to BookingSidebar — see handleCapacityExceeded below.
  const [staleSlotMsg, setStaleSlotMsg] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const selectedTour = tours.find(tour => tour.slug === tourSlug)
  const productId = selectedTour?.bokunProductId
  const bokunConfigured = Boolean(productId && BOKUN_CHANNEL_UUID)
  const requiresAgeGate = selectedTour?.slug === 'salsa'

  // Fetch live "starting from" prices for every Bokun tour once on mount (and
  // on locale change). getLiveStartingPrice is cached 60s server-side, so this
  // is ~1 upstream Bokun call per product regardless of traffic. Errors are
  // already logged server-side and surface here as null → snapshot fallback.
  useEffect(() => {
    const ids = Array.from(
      new Set(
        snapshotTours
          .map(tour => tour.bokunProductId)
          .filter((id): id is number => Boolean(id)),
      ),
    )
    if (ids.length === 0) return
    const ctrl = new AbortController()
    Promise.all(
      ids.map(async id => {
        try {
          const r = await fetch(`/api/bokun/starting-price?productId=${id}`, {
            signal: ctrl.signal,
          })
          const data = (await r.json()) as StartingPriceResponse
          return [id, data.ok ? data.price : null] as const
        } catch {
          return [id, null] as const
        }
      }),
    )
      .then(entries => {
        if (ctrl.signal.aborted) return
        const next = new Map<number, number>()
        for (const [id, price] of entries) {
          if (typeof price === 'number' && Number.isFinite(price) && price > 0) {
            next.set(id, price)
          }
        }
        // Only re-render when we actually learned a live price, so the initial
        // snapshot render stays stable when Bokun returns nothing usable.
        if (next.size > 0) setLivePrices(next)
      })
      .catch(() => {
        /* AbortError (unmount / locale switch) or network — keep snapshot. */
      })
    return () => ctrl.abort()
  }, [snapshotTours])

  useEffect(() => {
    setAvailability({ kind: 'idle' })
    setSelectedSlotId(undefined)
    setInCheckout(false)
    if (!date || !productId) return
    const ctrl = new AbortController()
    setAvailability({ kind: 'loading' })
    fetch(`/api/bokun/availability?productId=${productId}&start=${date}&end=${date}`, {
      signal: ctrl.signal,
    })
      .then(async r => (await r.json()) as BokunAvailabilityResponse)
      .then(data => {
        if (!data.ok) {
          setAvailability({ kind: 'error', message: data.error })
          return
        }
        const sumSlots = data.availabilities.reduce<number>(
          (n: number, a: BokunAvailability) => n + (a.availabilityCount ?? 0),
          0,
        )
        const soldOut =
          data.availabilities.length > 0 && data.availabilities.every(a => a.soldOut)
        const firstSlot =
          data.availabilities.find(a => !a.soldOut) ?? data.availabilities[0]
        setAvailability({
          kind: 'ok',
          slots: sumSlots,
          soldOut,
          availabilities: data.availabilities,
          firstSlot,
        })
        // Seed the slot picker with the earliest non-soldout option.
        setSelectedSlotId(firstSlot?.id)
      })
      .catch(err => {
        if (err?.name === 'AbortError') return
        setAvailability({ kind: 'error', message: t('availabilityError') })
      })
    return () => ctrl.abort()
  }, [date, productId, t, refreshTick])

  // Resolve the currently-selected slot each render from the state. When
  // only one slot exists, selectedSlot === firstSlot; when multiple, it
  // reflects the user's radio choice.
  const selectedSlot =
    availability.kind === 'ok'
      ? availability.availabilities.find(s => s.id === selectedSlotId) ?? availability.firstSlot
      : undefined

  const guestsNum = Math.max(1, Number(guests) || 1)
  // Capacity bounds — see lib/bokun/slot-availability for rationale and
  // the anti-overbook design notes. Slot dynamic capacity wins over CMS
  // ceiling whenever Bokun has reported fewer places remaining.
  const slotMax = computeMaxGuests(selectedTour?.maxOccupancy, selectedSlot?.availabilityCount)
  const slotMin = computeMinGuests(selectedSlot?.minParticipants)

  // Slot-change clamp (UX rattrapage). Symmetric to BookingSidebar; the
  // pre-emptive SlotPicker disable (isSlotAvailable) covers the
  // increment-guests path, this effect covers the change-slot path.
  useEffect(() => {
    if (!selectedSlot) return
    if (guestsNum > slotMax) {
      setGuests(String(slotMax))
      setClampMsg(t('clampNotice', { count: slotMax }))
    }
  }, [selectedSlotId, slotMax, guestsNum, selectedSlot, t])

  useEffect(() => {
    if (!clampMsg) return
    const id = setTimeout(() => setClampMsg(null), 4_000)
    return () => clearTimeout(id)
  }, [clampMsg])

  useEffect(() => {
    if (!staleSlotMsg) return
    const id = setTimeout(() => setStaleSlotMsg(null), 5_000)
    return () => clearTimeout(id)
  }, [staleSlotMsg])

  // Closes the panel + re-fetches availability when the server pre-check
  // returns 409 slotCapacityExceeded. Mirrors BookingSidebar.
  function handleCapacityExceeded() {
    setInCheckout(false)
    setStaleSlotMsg(t('slotUpdatedNotice'))
    setRefreshTick(n => n + 1)
  }

  // Total respects selectedTour.pricedPerPerson (set by Bokun enrichment).
  // Flat-fee tours (private catamaran charter) charge a single amount
  // regardless of guest count , getBookingTotal handles both modes.
  const total = selectedTour ? getBookingTotal(selectedTour, guestsNum) : 0

  const bokunCheckoutUrl = bokunConfigured
    ? `https://widgets.bokun.io/online-sales/${BOKUN_CHANNEL_UUID}/experience/${productId}`
    : undefined

  const mailtoSubject = t('mailtoSubject', { tour: selectedTour?.name ?? tourSlug })
  const mailtoBody = t('mailtoBody', {
    tour: selectedTour?.name ?? tourSlug,
    date: date || t('flexible'),
    guests: guestsNum,
  })
  const mailtoFallback = `mailto:${siteConfig.email}?subject=${encodeURIComponent(
    mailtoSubject,
  )}&body=${encodeURIComponent(mailtoBody)}`

  const customCheckoutEnabled =
    CLIENT_CHECKOUT_MODE !== 'disabled' && Boolean(productId)

  if (
    customCheckoutEnabled &&
    inCheckout &&
    selectedTour &&
    availability.kind === 'ok' &&
    selectedSlot
  ) {
    const slot = selectedSlot
    const slotDate =
      typeof slot.date === 'number'
        ? new Date(slot.date).toISOString().slice(0, 10)
        : date
    const label = slot.startTimeLabel
      ? `${slot.startTimeLabel}${slot.startTime ? ` · ${slot.startTime}` : ''}`
      : slot.startTime ?? ''
    return (
      <CheckoutPanel
        tour={selectedTour}
        date={slotDate}
        startTimeId={Number(slot.startTimeId ?? 0)}
        rateId={Number(slot.defaultRateId ?? 0)}
        startTimeLabel={label}
        onClose={() => setInCheckout(false)}
        pricesByRate={slot.pricesByRate}
        initialGuests={guestsNum}
        onCapacityExceeded={handleCapacityExceeded}
      />
    )
  }

  const disableSubmit =
    (customCheckoutEnabled &&
      (availability.kind !== 'ok' || availability.soldOut || !selectedSlot)) ||
    (requiresAgeGate && !ageConfirm)

  return (
    <div className="bg-white border border-[#E5E5E5] p-8 shadow-hairline rounded-sm">
      <p className="text-[9px] font-medium tracking-[0.2em] uppercase text-[#888] mb-6">{t('title')}</p>

      {staleSlotMsg && (
        <p
          role="status"
          aria-live="polite"
          data-test="hb-stale-slot-notice"
          className="text-[10px] font-light text-[#1C6E54] bg-[#E6F3EE] border border-[#248D6C]/20 px-3 py-2 mb-4"
        >
          {staleSlotMsg}
        </p>
      )}

      <label htmlFor="hb-tour" className="block text-[9px] font-medium tracking-[0.14em] uppercase text-[#888] mb-1.5">{t('selectExperience')}</label>
      <select
        id="hb-tour"
        value={tourSlug}
        onChange={e => setTourSlug(e.target.value)}
        className="w-full bg-white border border-[#E5E5E5] text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors"
      >
        {tours.map(tour => (
          <option key={tour.slug} value={tour.slug}>
            {t(tour.pricedPerPerson === false ? 'optionPerGroup' : 'optionPerPerson', { name: tour.name, price: tour.price })}
          </option>
        ))}
      </select>

      {/* Schedule hint from live Bokun snapshot (D-020 SSOT): displays
          "5 PM · Friday" for single-day tours, "8 AM · Daily" for 7-day. */}
      {(() => {
        if (!selectedTour) return <div className="mb-4" aria-hidden />
        const t0 = getDisplayTime(selectedTour)
        const d0 = getDisplayDaysLabel(selectedTour)
        if (!t0 && !d0) return <div className="mb-4" aria-hidden />
        const label = [t0, d0].filter(Boolean).join(' · ')
        return (
          <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#248D6C] mt-2 mb-4">
            {label}
          </p>
        )
      })()}

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label htmlFor="hb-date" className="block text-[9px] font-medium tracking-[0.14em] uppercase text-[#888] mb-1.5">{t('date')}</label>
          <AvailabilityCalendar
            productId={productId}
            selected={date}
            onSelect={setDate}
          />
        </div>
        <div>
          <label htmlFor="hb-guests" className="block text-[9px] font-medium tracking-[0.14em] uppercase text-[#888] mb-1.5">{t('guests')}</label>
          {selectedTour?.pricedPerPerson === false && (
            <p
              data-test="hb-private-charter-notice"
              className="text-[10px] font-light text-[#717170] mb-1.5 italic"
            >
              {t('privateCharterNotice', {
                price: selectedTour.price,
                max: selectedTour.maxOccupancy ?? 12,
              })}
            </p>
          )}
          <input
            id="hb-guests"
            type="number"
            // Lower bound : slot.minParticipants when Bokun sets it
            // (dormant for current tours, defaults to 1).
            min={slotMin}
            // Upper bound : min(tour.maxOccupancy, slot.availabilityCount).
            // Slot capacity is the SSOT for "places restantes" — protects
            // against overbooking; CMS cap is the absolute ceiling.
            max={slotMax}
            value={guests}
            onChange={e => setGuests(e.target.value)}
            className="w-full bg-white border border-[#E5E5E5] text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors placeholder:text-[#aaa]"
          />
          {clampMsg && (
            <p
              role="status"
              aria-live="polite"
              data-test="hb-clamp-notice"
              className="text-[10px] font-light text-[#717170] mt-1.5"
            >
              {clampMsg}
            </p>
          )}
        </div>
      </div>

      <HomeAvailabilityLine state={availability} date={date} bokunConfigured={bokunConfigured} pricedPerPerson={selectedTour?.pricedPerPerson} t={t} />

      {availability.kind === 'ok' && !availability.soldOut && availability.availabilities.length === 1 && (
        <SlotLine slot={availability.availabilities[0]} t={t} />
      )}
      {availability.kind === 'ok' && availability.availabilities.length > 1 && (
        <SlotPicker
          slots={availability.availabilities}
          selectedId={selectedSlotId}
          onSelect={setSelectedSlotId}
          guestsRequested={guestsNum}
          t={t}
        />
      )}

      {selectedTour && (
        <div className="flex items-baseline justify-between py-2.5 border-t border-[#f0f0f0] mb-3">
          <span className="text-[10px] font-medium tracking-[0.14em] uppercase text-[#888]">{t('total')}</span>
          <span className="text-[22px] font-light text-[#111] tracking-tight">${total}</span>
        </div>
      )}

      {requiresAgeGate && (
        <label className="flex items-start gap-2.5 mt-2 mb-1">
          <input
            type="checkbox"
            required
            checked={ageConfirm}
            onChange={e => setAgeConfirm(e.target.checked)}
            className="mt-0.5 accent-[#248D6C] cursor-pointer flex-shrink-0"
            data-test="age-gate-18plus"
          />
          <span className="text-[10.5px] font-light text-[#717170] leading-[1.5]">
            {tCommon('alcoholAgeGate18Plus')}
          </span>
        </label>
      )}

      {customCheckoutEnabled ? (
        <button
          type="button"
          disabled={disableSubmit}
          onClick={() => setInCheckout(true)}
          className="cta-breathe cta-smoke block w-full text-white text-center text-[10px] font-semibold tracking-[0.16em] uppercase py-3.5 disabled:opacity-60"
        >
          {availability.kind === 'ok' && availability.soldOut
            ? t('soldOut')
            : !date
              ? t('pickDate')
              : t('confirmBooking')}
        </button>
      ) : bokunCheckoutUrl ? (
        <a
          className="bokunButton cta-breathe cta-smoke block w-full text-white text-center text-[10px] font-semibold tracking-[0.16em] uppercase py-3.5 aria-[disabled=true]:opacity-60"
          href={bokunCheckoutUrl}
          data-src={bokunCheckoutUrl}
          aria-disabled={
            (availability.kind === 'ok' && availability.soldOut) ||
            (requiresAgeGate && !ageConfirm)
              ? 'true'
              : undefined
          }
          onClick={e => {
            // PR Alcohol Beverages Act gate : Bokun widget natif n'a pas
            // notre check, bloque le clic avant ouverture si !ageConfirm.
            if (requiresAgeGate && !ageConfirm) e.preventDefault()
          }}
        >
          {availability.kind === 'ok' && availability.soldOut
            ? t('soldOut')
            : t('confirmBooking')}
        </a>
      ) : (
        <a
          className="cta-breathe cta-smoke block w-full text-white text-center text-[10px] font-semibold tracking-[0.16em] uppercase py-3.5"
          href={mailtoFallback}
        >
          {t('requestByEmail')}
        </a>
      )}

      <p className="text-[9.5px] text-center text-[#888] mt-2.5 font-light">
        {t('reassurance')}
      </p>
    </div>
  )
}

type FormT = ReturnType<typeof useTranslations<'HomeBookingForm'>>

function SlotLine({ slot, t }: { slot: BokunAvailability; t: FormT }) {
  // Static single-slot label. Same visual shell as SlotPicker row so the
  // booking engine reads consistently whether Bokun exposes 1 time or
  // several. No radio input: nothing to choose between.
  const time = formatStartTime(slot.startTime) ?? slot.startTime ?? slot.id
  const count = slot.availabilityCount ?? 0
  return (
    <div
      className="mb-3 border border-[#E5E5E5] flex items-center justify-between gap-4 px-3.5 py-2.5 bg-[#FAFAFA]"
      data-test="slot-line"
    >
      <span className="text-[13px] font-light text-[#111]">{time}</span>
      <span className="text-[11px] font-light text-[#4F4F4E]">
        {t('spotsShort', { count })}
      </span>
    </div>
  )
}

function SlotPicker({
  slots,
  selectedId,
  onSelect,
  guestsRequested,
  t,
}: {
  slots: BokunAvailability[]
  selectedId: string | undefined
  onSelect: (id: string) => void
  guestsRequested: number
  t: FormT
}) {
  // Sorted by startTime so the picker always reads top-to-bottom earliest
  // to latest, independent of the order Bokun returns the slots in.
  const ordered = [...slots].sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))
  return (
    <div
      role="radiogroup"
      aria-label={t('pickupTime')}
      className="mb-3 border border-[#E5E5E5] divide-y divide-[#E5E5E5]"
    >
      <p className="text-[9px] font-medium tracking-[0.14em] uppercase text-[#888] px-3.5 py-2 bg-[#FAFAFA]">
        {t('pickupTime')}
      </p>
      {ordered.map(slot => {
        // Disabled when soldOut, 0 places, OR fewer remaining than the
        // user's requested guest count (anti-overbook visual filter).
        const disabled = !isSlotAvailable(slot, guestsRequested)
        const time = formatStartTime(slot.startTime) ?? slot.startTime ?? slot.id
        const isSelected = slot.id === selectedId
        return (
          <label
            key={slot.id}
            data-test={`slot-option-${slot.id}`}
            data-selected={isSelected}
            className={`flex items-center justify-between gap-4 px-3.5 py-2.5 cursor-pointer transition-colors ${
              disabled
                ? 'opacity-50 cursor-not-allowed'
                : isSelected
                  ? 'bg-[#E6F3EE]'
                  : 'hover:bg-[#FAFAFA]'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <input
                type="radio"
                name="slot"
                value={slot.id}
                checked={isSelected}
                disabled={disabled}
                onChange={() => onSelect(slot.id)}
                className="accent-[#248D6C]"
              />
              <span className="text-[13px] font-light text-[#111]">{time}</span>
            </span>
            <span className="text-[11px] font-light text-[#4F4F4E]">
              {disabled
                ? t('soldOutShort')
                : t('spotsShort', { count: slot.availabilityCount ?? 0 })}
            </span>
          </label>
        )
      })}
    </div>
  )
}

function HomeAvailabilityLine({
  state,
  date,
  bokunConfigured,
  pricedPerPerson,
  t,
}: {
  state: AvailabilityState
  date: string
  bokunConfigured: boolean
  pricedPerPerson?: boolean
  t: FormT
}) {
  if (!bokunConfigured) {
    return (
      <p className="text-[11px] font-light text-[#888] min-h-[16px] mb-2">
        {t('onRequest')}
      </p>
    )
  }
  if (state.kind === 'idle' && !date) {
    return <p className="text-[11px] font-light text-[#888] min-h-[16px] mb-2">{t('pickDateSeeAvail')}</p>
  }
  if (state.kind === 'loading') {
    return <p className="text-[11px] font-light text-[#888] min-h-[16px] mb-2">{t('checking')}</p>
  }
  if (state.kind === 'error') {
    return <p className="text-[11px] font-light text-red-600 min-h-[16px] mb-2">{state.message}</p>
  }
  if (state.kind === 'ok') {
    if (state.soldOut) {
      return <p className="text-[11px] font-medium text-red-600 min-h-[16px] mb-2">{t('soldOutDate')}</p>
    }
    if (state.slots > 0) {
      // Charter privé : banner "$X fixe pour 1 à N" porte déjà l'info, donc
      // "X places disponibles" est sémantiquement faux (1 unité = bateau entier).
      // Placeholder vide pour préserver les 16px et éviter un saut de layout.
      if (pricedPerPerson === false) {
        return <p className="min-h-[16px] mb-2" />
      }
      return (
        <p className="text-[11px] font-medium text-[#248D6C] min-h-[16px] mb-2">
          {t('spotsAvailable', { count: state.slots })}
        </p>
      )
    }
    return <p className="text-[11px] font-light text-[#888] min-h-[16px] mb-2">{t('noAvailability')}</p>
  }
  return <p className="min-h-[16px] mb-2" />
}
