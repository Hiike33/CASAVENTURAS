'use client'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { Tour } from '@/lib/tours'
import type { BokunAvailability, BokunAvailabilityResponse } from '@/lib/bokun/types'
import { CLIENT_CHECKOUT_MODE } from '@/lib/bokun/checkout-mode'
import { formatStartTime, getBookingTotal } from '@/lib/bokun/snapshot'
import { quoteTour } from '@/lib/bokun/quoted-price'
import { usePriceSources } from '@/components/HourlyPriceProvider'
import {
  computeMaxGuests,
  computeMinGuests,
  isSlotAvailable,
} from '@/lib/bokun/slot-availability'
import AvailabilityCalendar from '@/components/AvailabilityCalendar'
import CheckoutPanel from '@/components/CheckoutPanel'
import { track } from '@/lib/analytics/events'

type T = ReturnType<typeof useTranslations<'BookingSidebar'>>

type AvailabilityState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ok'
      slots: number
      soldOut: boolean
      /** Full slot list — needed for the pickup-time picker when a tour
          exposes multiple slots (e.g. El Yunque's 4 bus departures). */
      availabilities: BokunAvailability[]
      /** First available slot of the selected date — used to seed the picker */
      firstSlot?: BokunAvailability
    }

const BOKUN_CHANNEL_UUID = process.env.NEXT_PUBLIC_BOKUN_CHANNEL_UUID

export default function BookingSidebar({ tour }: { tour: Tour }) {
  const t = useTranslations('BookingSidebar')
  const tCommon = useTranslations('Common')
  const priceSources = usePriceSources()
  const priced = quoteTour(tour, priceSources)
  // PR Alcohol Beverages Act + dram-shop liability — Salsa serves alcohol.
  // UI gate placed AT the sidebar (before clicking through to either the
  // custom CheckoutPanel OR the external Bokun widget, which is non-
  // modifiable). Defense in depth : CheckoutPanel also has its own gate
  // for direct-flow users. Audit Fix #3.
  const [ageConfirm, setAgeConfirm] = useState(false)
  const requiresAgeGate = tour.slug === 'salsa'
  const [date, setDate] = useState('')
  const [guests, setGuests] = useState('2')
  const [availability, setAvailability] = useState<AvailabilityState>({ kind: 'idle' })
  const [selectedSlotId, setSelectedSlotId] = useState<string | undefined>(undefined)
  const [inCheckout, setInCheckout] = useState(false)
  // Ephemeral message shown when guests gets auto-clamped because the
  // selected slot has fewer places than the current count. Cleared by
  // a 4-second timer so it doesn't linger after the user has noticed.
  const [clampMsg, setClampMsg] = useState<string | null>(null)
  // Stale-slot banner shown when the server pre-check returns 409
  // slotCapacityExceeded — the slot was consumed between display and
  // submit. We re-fetch + return the user to the slot picker; the
  // banner explains what happened. 5s auto-clear, no action button —
  // the SlotPicker will visibly gray the stale slot.
  const [staleSlotMsg, setStaleSlotMsg] = useState<string | null>(null)
  // Incremented by handleCapacityExceeded to force the availability
  // useEffect to re-fetch even when date/productId haven't changed.
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    setSelectedSlotId(undefined)
    if (!date || !tour.bokunProductId) return
    const ctrl = new AbortController()
    setAvailability({ kind: 'loading' })
    fetch(
      `/api/bokun/availability?productId=${tour.bokunProductId}&start=${date}&end=${date}`,
      { signal: ctrl.signal },
    )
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
        // First non-soldout slot seeds the picker; user can switch in UI.
        const firstSlot =
          data.availabilities.find(a => !a.soldOut) ?? data.availabilities[0]
        setAvailability({
          kind: 'ok',
          slots: sumSlots,
          soldOut,
          availabilities: data.availabilities,
          firstSlot,
        })
        setSelectedSlotId(firstSlot?.id)
      })
      .catch(err => {
        if (err?.name === 'AbortError') return
        setAvailability({ kind: 'error', message: t('availabilityError') })
      })
    return () => ctrl.abort()
  }, [date, tour.bokunProductId, t, refreshTick])

  const selectedSlot =
    availability.kind === 'ok'
      ? availability.availabilities.find(s => s.id === selectedSlotId) ?? availability.firstSlot
      : undefined

  // Capacity bounds — pulled from Bokun for the selected slot (SSOT for
  // "places restantes") and clamped by the CMS tour.maxOccupancy
  // safety ceiling. See lib/bokun/slot-availability for details and the
  // anti-overbook rationale.
  const guestsNum = Number(guests) || 1
  const slotMax = computeMaxGuests(tour.maxOccupancy, selectedSlot?.availabilityCount)
  const slotMin = computeMinGuests(selectedSlot?.minParticipants)

  // Slot-change clamp (UX rattrapage). If the user picks a slot with
  // fewer remaining places than the current guest count, auto-reduce to
  // the slot cap and surface a transient message. Pre-emptive filtering
  // in the SlotPicker (isSlotAvailable) covers the increment-guests path;
  // this effect covers the change-slot path.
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

  // Handler invoked by CheckoutPanel when the server pre-check returns
  // 409 slotCapacityExceeded. Closes the panel + bumps refreshTick to
  // re-fetch availability so the SlotPicker shows the latest state with
  // the stale slot grayed by isSlotAvailable.
  function handleCapacityExceeded() {
    setInCheckout(false)
    setStaleSlotMsg(t('slotUpdatedNotice'))
    setRefreshTick(n => n + 1)
  }

  // Total respects tour.pricedPerPerson (set by Bokun enrichment). Flat-
  // fee tours like the private catamaran charter charge the same amount
  // regardless of guest count.
  const total = priced.priceSuppressed ? null : getBookingTotal(priced, guestsNum)
  const bokunConfigured = Boolean(tour.bokunProductId && BOKUN_CHANNEL_UUID)
  const bokunCheckoutUrl = bokunConfigured
    ? `https://widgets.bokun.io/online-sales/${BOKUN_CHANNEL_UUID}/experience/${tour.bokunProductId}`
    : undefined
  const customCheckoutEnabled =
    CLIENT_CHECKOUT_MODE !== 'disabled' && tour.bokunProductId !== undefined

  // Custom checkout active — replace the whole sidebar with CheckoutPanel.
  if (customCheckoutEnabled && inCheckout && availability.kind === 'ok' && selectedSlot) {
    const slot = selectedSlot
    const slotDate =
      typeof slot.date === 'number'
        ? new Date(slot.date).toISOString().slice(0, 10)
        : date
    const label = slot.startTimeLabel
      ? `${slot.startTimeLabel}${slot.startTime ? ` · ${slot.startTime}` : ''}`
      : slot.startTime ?? ''
    return (
      <div className="sticky top-[80px]">
        <CheckoutPanel
          tour={priced}
          date={slotDate}
          startTimeId={Number(slot.startTimeId ?? 0)}
          rateId={Number(slot.defaultRateId ?? 0)}
          startTimeLabel={label}
          onClose={() => setInCheckout(false)}
          pricesByRate={slot.pricesByRate}
          initialGuests={guestsNum}
          onCapacityExceeded={handleCapacityExceeded}
        />
      </div>
    )
  }

  const disableSubmit =
    (customCheckoutEnabled &&
      (availability.kind !== 'ok' || availability.soldOut || !selectedSlot)) ||
    (requiresAgeGate && !ageConfirm)

  return (
    <aside className="sticky top-[80px] glass-luxe rounded-sm overflow-hidden">
      <header className="bg-[#FAFAFA] border-b border-[#E5E5E5] px-6 py-5">
        {priced.priceSuppressed ? (
          <p className="text-[22px] font-light text-[#111] leading-tight tracking-tight">{t('seeLivePrices')}</p>
        ) : (
          <>
            <p className="text-[9px] font-medium tracking-[0.2em] uppercase text-[#248D6C] mb-1.5">{t('startingFrom')}</p>
            <p className="text-[36px] font-light text-[#111] leading-none tracking-tight">${priced.price}</p>
            <p className="text-[11px] text-[#888] mt-1 font-light">{tour.priceNote}</p>
          </>
        )}
      </header>

      <div className="p-6 space-y-3">
        {staleSlotMsg && (
          <p
            role="status"
            aria-live="polite"
            data-test="bs-stale-slot-notice"
            className="text-[10px] font-light text-[#1C6E54] bg-[#E6F3EE] border border-[#248D6C]/20 px-3 py-2"
          >
            {staleSlotMsg}
          </p>
        )}
        <div>
          <label htmlFor="bs-date" className="block text-[9px] font-normal tracking-[0.14em] uppercase text-[#888] mb-1.5">{t('preferredDate')}</label>
          <AvailabilityCalendar
            productId={tour.bokunProductId}
            selected={date}
            onSelect={d => {
              setDate(d)
              if (d) {
                const daysAhead = Math.max(
                  0,
                  Math.round((new Date(d).getTime() - Date.now()) / 86400e3),
                )
                track.dateSelected({ tourSlug: tour.slug, daysAhead })
              }
            }}
          />
        </div>

        <div>
          <label htmlFor="bs-guests" className="block text-[9px] font-normal tracking-[0.14em] uppercase text-[#888] mb-1.5">{t('guests')}</label>
          {priced.pricedPerPerson === false && !priced.priceSuppressed && (
            <p
              data-test="bs-private-charter-notice"
              className="text-[10px] font-light text-[#717170] mb-1.5 italic"
            >
              {t('privateCharterNotice', {
                price: priced.price,
                max: tour.maxOccupancy ?? 12,
              })}
            </p>
          )}
          <input
            id="bs-guests"
            type="number"
            // Lower bound : slot.minParticipants when Bokun sets it (group
            // tours that don't depart below N people). Dormant for current
            // tours (defaults to 1) but wired so a future activation needs
            // no UI change.
            min={slotMin}
            // Upper bound : min(tour.maxOccupancy, slot.availabilityCount).
            // The slot capacity is the SSOT for "places restantes" and
            // protects against overbooking; the CMS cap is the absolute
            // ceiling (catamaran=12, el-yunque=13).
            max={slotMax}
            value={guests}
            onChange={e => setGuests(e.target.value)}
            className="w-full border border-[#e8e8e8] text-[#111] text-[13px] font-light px-3.5 py-2.5 outline-none focus:border-[#248D6C] transition-colors"
          />
          {clampMsg && (
            <p
              role="status"
              aria-live="polite"
              data-test="bs-clamp-notice"
              className="text-[10px] font-light text-[#717170] mt-1.5"
            >
              {clampMsg}
            </p>
          )}
        </div>

        <AvailabilityLine state={availability} date={date} pricedPerPerson={priced.pricedPerPerson} t={t} />

        {availability.kind === 'ok' && !availability.soldOut && availability.availabilities.length === 1 && (
          <SidebarSlotLine slot={availability.availabilities[0]} t={t} />
        )}
        {availability.kind === 'ok' && availability.availabilities.length > 1 && (
          <SidebarSlotPicker
            slots={availability.availabilities}
            selectedId={selectedSlotId}
            onSelect={setSelectedSlotId}
            guestsRequested={guestsNum}
            t={t}
          />
        )}

        <div className="flex items-baseline justify-between pt-2 border-t border-[#f0f0f0]">
          <span className="text-[10px] font-medium tracking-[0.14em] uppercase text-[#888]">{t('total')}</span>
          <span className="text-[22px] font-light text-[#111] tracking-tight">
            {priced.priceSuppressed || total == null ? t('seeLivePrices') : `$${total}`}
          </span>
        </div>

        {requiresAgeGate && (
          <label className="flex items-start gap-2.5 mt-2">
            <input
              type="checkbox"
              required
              checked={ageConfirm}
              onChange={e => setAgeConfirm(e.target.checked)}
              className="mt-0.5 accent-[#248D6C] cursor-pointer flex-shrink-0"
              data-test="age-gate-18plus"
            />
            <span className="text-[10.5px] font-light text-[#717170] leading-[1.5]">
              {tCommon('ageGate18Plus')}
            </span>
          </label>
        )}

        {customCheckoutEnabled ? (
          <button
            type="button"
            disabled={disableSubmit}
            onClick={() => {
              setInCheckout(true)
              track.beginCheckout({ tourSlug: tour.slug, value: total ?? 0 })
            }}
            className="cta-breathe cta-smoke block w-full text-white text-center text-[10px] font-semibold tracking-[0.16em] uppercase py-3.5 mt-3 disabled:opacity-60"
          >
            {availability.kind === 'ok' && availability.soldOut
              ? t('soldOutPickAnother')
              : !date
                ? t('pickDateToContinue')
                : priced.priceSuppressed || total == null
                  ? t('seeLivePrices')
                  : t('confirmBookingAmount', { amount: total })}
          </button>
        ) : bokunCheckoutUrl ? (
          <a
            className="cta-breathe cta-smoke bokunButton block w-full text-white text-center text-[10px] font-semibold tracking-[0.16em] uppercase py-3.5 mt-3 aria-[disabled=true]:opacity-60"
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
              // notre check, on doit bloquer le clic avant ouverture.
              if (requiresAgeGate && !ageConfirm) e.preventDefault()
            }}
          >
          {availability.kind === 'ok' && availability.soldOut
            ? t('soldOutPickAnother')
            : priced.priceSuppressed || total == null
              ? t('seeLivePrices')
              : t('confirmBookingAmount', { amount: total })}
        </a>
      ) : (
          <a
            className="cta-breathe cta-smoke block w-full text-white text-center text-[10px] font-semibold tracking-[0.16em] uppercase py-3.5 mt-3"
            href={`mailto:micasaventuras@gmail.com?subject=${encodeURIComponent(t('mailtoSubject', { tour: tour.name }))}`}
          >
            {priced.priceSuppressed || total == null
            ? t('seeLivePrices')
            : t('bookByEmailAmount', { amount: total })}
          </a>
        )}

        <p className="text-[9.5px] text-center text-[#aaa] font-light">
          {tour.bokunSnapshot?.cancellationHours != null
            ? t('freeCancellationHours', { hours: tour.bokunSnapshot.cancellationHours })
            : t('freeCancellationDefault')}
        </p>
      </div>
    </aside>
  )
}

function SidebarSlotLine({ slot, t }: { slot: BokunAvailability; t: T }) {
  // Static single-slot label for the tour detail sidebar. Visual echoes
  // SidebarSlotPicker row so the two variants read as one family.
  const time = formatStartTime(slot.startTime) ?? slot.startTime ?? slot.id
  const count = slot.availabilityCount ?? 0
  return (
    <div
      className="border border-[#E5E5E5] flex items-center justify-between gap-4 px-3 py-2.5 bg-[#FAFAFA]"
      data-test="sidebar-slot-line"
    >
      <span className="text-[13px] font-light text-[#111]">{time}</span>
      <span className="text-[11px] font-light text-[#4F4F4E]">
        {t('spotsShort', { count })}
      </span>
    </div>
  )
}

function SidebarSlotPicker({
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
  t: T
}) {
  const ordered = [...slots].sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))
  return (
    <div
      role="radiogroup"
      aria-label={t('pickupTime')}
      className="border border-[#E5E5E5] divide-y divide-[#E5E5E5]"
    >
      <p className="text-[9px] font-medium tracking-[0.14em] uppercase text-[#888] px-3 py-2 bg-[#FAFAFA]">
        {t('pickupTime')}
      </p>
      {ordered.map(slot => {
        // Disabled when soldOut, 0 places, OR fewer remaining than the
        // user's requested guest count (anti-overbook visual filter).
        const disabled = !isSlotAvailable(slot, guestsRequested)
        const time = formatStartTime(slot.startTime) ?? slot.startTime ?? slot.id
        const count = slot.availabilityCount ?? 0
        const isSelected = slot.id === selectedId
        return (
          <label
            key={slot.id}
            data-test={`slot-option-${slot.id}`}
            data-selected={isSelected}
            className={`flex items-center justify-between gap-4 px-3 py-2.5 cursor-pointer transition-colors ${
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
                name="sidebar-slot"
                value={slot.id}
                checked={isSelected}
                disabled={disabled}
                onChange={() => onSelect(slot.id)}
                className="accent-[#248D6C]"
              />
              <span className="text-[13px] font-light text-[#111]">{time}</span>
            </span>
            <span className="text-[11px] font-light text-[#4F4F4E]">
              {disabled ? t('soldOutShort') : t('spotsShort', { count })}
            </span>
          </label>
        )
      })}
    </div>
  )
}

function AvailabilityLine({
  state,
  date,
  pricedPerPerson,
  t,
}: {
  state: AvailabilityState
  date: string
  pricedPerPerson?: boolean
  t: T
}) {
  if (state.kind === 'idle' && !date) {
    return <p className="text-[11px] font-light text-[#888] min-h-[16px]">{t('pickDateSeeAvail')}</p>
  }
  if (state.kind === 'loading') {
    return <p className="text-[11px] font-light text-[#888] min-h-[16px]">{t('checking')}</p>
  }
  if (state.kind === 'error') {
    return <p className="text-[11px] font-light text-red-600 min-h-[16px]">{state.message}</p>
  }
  if (state.kind === 'ok') {
    if (state.soldOut) {
      return <p className="text-[11px] font-medium text-red-600 min-h-[16px]">{t('soldOutDate')}</p>
    }
    if (state.slots > 0) {
      // Charter privé : banner "$X fixe pour 1 à N" porte déjà l'info, donc
      // "X places disponibles" est sémantiquement faux (1 unité = bateau entier).
      // Placeholder vide pour préserver les 16px et éviter un saut de layout.
      if (pricedPerPerson === false) {
        return <p className="min-h-[16px]" />
      }
      return (
        <p className="text-[11px] font-medium text-[#248D6C] min-h-[16px]">
          {t('spotsAvailable', { count: state.slots })}
        </p>
      )
    }
    return <p className="text-[11px] font-light text-[#888] min-h-[16px]">{t('noAvailability')}</p>
  }
  return <p className="min-h-[16px]" />
}
