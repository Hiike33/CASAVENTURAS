/**
 * Hook : fetches the Bokun checkout context (pricing categories,
 * pickup places, booking questions, required customer fields, ...) for
 * a given product id and seeds the per-category quantity map with a
 * sensible default (2 adults if a defaultCategory is flagged, 0 otherwise).
 *
 * Why a hook (vs a server prop) :
 *   • Bokun's response per product is dynamic — admin tweaks (new
 *     question, pickup edit) propagate live without redeploy.
 *   • The dependent /promo/validate effect needs `ctx` to compute its
 *     payload, so we can't push the fetch into a Server Component.
 *
 * Aborts in-flight fetch on unmount or productId change so navigating
 * between tours never races two fetches into the same `setCtx`.
 *
 * Error surface (D-035) : the three distinct failure modes are
 * classified by lib/checkout/checkout-context-helpers::classifyCheckoutContextError.
 * AbortError is silent (legitimate cleanup on rapid navigation). Network
 * and malformed-response errors are logged via console.error AND surfaced
 * as `error` so the UI can render a banner instead of leaving the user
 * with a silent broken checkout (the original S1 bug). Callers can also
 * call `retry()` to re-trigger the fetch without remounting.
 *
 * Extracted from components/CheckoutPanel.tsx during Phase 2B-1
 * (audit 2026-04-26). Error handling added 2026-05-27 (D-035).
 */

'use client'

import { useCallback, useEffect, useState } from 'react'
import type { CheckoutContext } from '@/app/api/bokun/checkout-context/route'
import {
  classifyCheckoutContextError,
  type CheckoutContextError,
} from './checkout-context-helpers.ts'
import { seedQty } from './seed-qty.ts'

export type UseCheckoutContextResult = {
  ctx: CheckoutContext | null
  qty: Record<number, number>
  setQty: React.Dispatch<React.SetStateAction<Record<number, number>>>
  /** Non-null when the last fetch failed (excluding aborts). Null while loading or on success. */
  error: CheckoutContextError | null
  /** Re-trigger the fetch (used by the error-banner Retry button). */
  retry: () => void
}

export function useCheckoutContext(
  productId: number | undefined,
  initialGuests?: number,
): UseCheckoutContextResult {
  const [ctx, setCtx] = useState<CheckoutContext | null>(null)
  const [qty, setQty] = useState<Record<number, number>>({})
  const [error, setError] = useState<CheckoutContextError | null>(null)
  const [retryTick, setRetryTick] = useState(0)

  const retry = useCallback(() => {
    setError(null)
    setRetryTick(t => t + 1)
  }, [])

  useEffect(() => {
    if (!productId) return
    const ctrl = new AbortController()
    fetch(`/api/bokun/checkout-context?productId=${productId}`, {
      signal: ctrl.signal,
    })
      .then(r => r.json())
      .then((data: { ok: boolean; context?: CheckoutContext; error?: string }) => {
        if (!data.ok || !data.context) {
          // Bokun answered but with an error envelope (502 from
          // checkout-context route, BokunConfigError, etc.). Distinct
          // from the catch branch below which fires on transport-level
          // failure. Mirrors the use-promo-validation pattern.
          console.error('[checkout-context] bokun envelope error', {
            productId,
            error: data.error ?? 'unknown',
          })
          setError({ kind: 'network', detail: data.error ?? 'envelope-error' })
          return
        }
        setError(null)
        setCtx(data.context)
        // Seed the per-category quantity map. When the upstream caller
        // (BookingSidebar / HomeBookingForm) passes initialGuests, the
        // defaultCategory (Adult) takes that value so the user doesn't
        // have to re-type. Omitted → legacy default 2.
        // See lib/checkout/seed-qty.ts for the pure helper + tests.
        setQty(seedQty(data.context.pricingCategories, initialGuests))
      })
      .catch((err: unknown) => {
        const classified = classifyCheckoutContextError(err)
        // AbortError short-circuit BEFORE log/setState — issue ② of
        // S1 audit verification. Without this, rapid tour navigation
        // (unmount → AbortController.abort()) produces ghost banners.
        if (classified.kind === 'aborted') return
        console.error('[checkout-context] fetch failed', {
          productId,
          kind: classified.kind,
          detail: classified.detail,
        })
        setError(classified)
      })
    return () => ctrl.abort()
  }, [productId, retryTick, initialGuests])

  return { ctx, qty, setQty, error, retry }
}
