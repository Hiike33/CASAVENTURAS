import { NextRequest, NextResponse } from 'next/server'
import { bokunFetch, BokunConfigError } from '@/lib/bokun/client'
import { resolveServerCheckoutMode } from '@/lib/bokun/checkout-mode'
import { assertSameOrigin } from '@/lib/security/same-origin'
import { clientIp, rateLimitHit } from '@/lib/security/rate-limit'
import { simulatePromoValidation } from '@/lib/bokun/promo-devmock'
import {
  buildBokunOptionsRequest,
  buildBokunPayload,
  buildSubmitLogContext,
  coerceMainContactDetails,
  extractClientSafeDetail,
  extractMainContactQuestions,
  extractStripeUti,
  type CheckoutSubmitRequest,
  type PassengerSubmit,
} from '@/lib/bokun/checkout-payload'
import { checkPriceMismatch } from '@/lib/checkout/submit-helpers'
import { computeDevMockTotal } from '@/lib/bokun/checkout-mock'
import { truncateDetail } from '@/lib/security/log-sanitize'
import type { BokunAvailability } from '@/lib/bokun/types'
import { isSlotAvailable } from '@/lib/bokun/slot-availability'
import { computeRequiredUnits, matchSlotForSubmit } from '@/lib/bokun/submit-precheck'

// POST /api/bokun/checkout/submit
//
// Atomic checkout endpoint — proxies Bókun's /checkout.json/submit with the
// guest info collected in CheckoutPanel + the Stripe token obtained via
// Stripe.js. Success is signaled by a `booking` object in the response.
//
// Behaviour depends on BOKUN_CHECKOUT_MODE:
//
//   disabled  — refuses the request (403). CheckoutPanel should never render
//               in this mode so reaching this branch means the flag got out
//               of sync between client and server; we fail safe.
//   dev-mock  — returns a fake confirmed booking after a short delay. No
//               Bókun call is made. Used during development to validate the
//               UX without creating real bookings in the client's account.
//   live      — real Bókun submit. Booking is created, card is charged.

export type { PassengerSubmit, CheckoutSubmitRequest }

type OkResponse = {
  ok: true
  mock?: boolean
  booking: {
    confirmationCode: string
    totalPrice?: number
    currency?: string
    productTitle?: string
  }
}
// `detail` is intentionally restricted to a `{ message: string }` shape
// (extracted via extractClientSafeDetail) so the client never sees raw
// Bokun envelopes (Java FQNs, account ids, partial payload echoes, etc.).
// The full upstream blob is still logged server-side via
// buildSubmitLogContext / console.error for ops debugging.
type ErrResponse = {
  ok: false
  error: string
  status?: number
  detail?: { message: string }
}

function randomCode(): string {
  return 'CV-' + Math.random().toString(36).slice(2, 8).toUpperCase()
}

function validate(body: Partial<CheckoutSubmitRequest>): string | null {
  if (!body.productId || !Number.isFinite(body.productId)) return 'productId required'
  if (!body.startTimeId) return 'startTimeId required'
  if (!body.rateId) return 'rateId required'
  if (!body.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return 'date (yyyy-MM-dd) required'
  if (!Array.isArray(body.passengers) || body.passengers.length === 0) {
    return 'passengers required (at least one)'
  }
  if (!body.mainContactDetails?.email) return 'email required'
  if (!body.paymentToken?.token) return 'paymentToken.token required'
  // GDPR Art 7 — defense in depth : client checkbox can be bypassed via
  // DevTools editing of the request body. Server enforces literal true.
  // Audit /audit-privacy-policy 2026-05-29 Fix #5.
  if (body.privacyConsent !== true) {
    return 'privacyConsent required (must be literal true, GDPR Art 7)'
  }
  return null
}

export async function POST(req: NextRequest): Promise<NextResponse<OkResponse | ErrResponse>> {
  // CSRF defense (D-037) — reject cross-origin POSTs before mode check.
  // Origin absent allowed (non-browser callers outside threat model).
  const csrfDeny = assertSameOrigin(req)
  if (csrfDeny) return csrfDeny as NextResponse<ErrResponse>

  // D-041: rate-limit per IP (5 hits / 60s window, in-memory).
  // Pattern aligned with /api/contact, /api/bokun/promo/validate.
  // Critical route (Stripe charge + Bokun booking creation) — was the only
  // unprotected /api/* before D-041. Footnote in D-037 noted this gap.
  const ip = clientIp(req)
  if (rateLimitHit(ip)) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests, slow down and retry in a minute' },
      { status: 429 },
    )
  }

  const mode = resolveServerCheckoutMode()
  if (mode === 'disabled') {
    return NextResponse.json(
      { ok: false, error: 'Checkout is disabled on this environment' },
      { status: 403 },
    )
  }

  let body: Partial<CheckoutSubmitRequest>
  try {
    body = (await req.json()) as Partial<CheckoutSubmitRequest>
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid JSON' }, { status: 400 })
  }

  const err = validate(body)
  if (err) return NextResponse.json({ ok: false, error: err }, { status: 400 })

  // Validated: body satisfies CheckoutSubmitRequest shape
  const payload = body as CheckoutSubmitRequest

  if (mode === 'dev-mock') {
    await new Promise(r => setTimeout(r, 700))
    // D-040: delegate to pure helper. When the client sends `clientPreview`
    // (post-D-039), echo it back — fulfils the original promise "match what
    // the UI showed in the preview" without needing the mock to know per-tour
    // pricing. Falls back to legacy `pax × $100` + promo for any caller that
    // doesn't include preview (manual curl, test fixtures).
    const totalPrice = computeDevMockTotal(payload, simulatePromoValidation)
    return NextResponse.json({
      ok: true,
      mock: true,
      booking: {
        confirmationCode: randomCode(),
        totalPrice,
        currency: payload.currency ?? 'USD',
        productTitle: `Product ${payload.productId}`,
      },
    })
  }

  // mode === 'live' — Bokun direct booking is a two-step flow:
  //   1. POST /checkout.json/options/booking-request → returns the
  //      payment options + the `uti` (unique transaction id) that
  //      authenticates the upcoming submit.
  //   2. POST /checkout.json/submit with the uti + Stripe payment token.
  // Skipping step 1 makes Bokun reject step 2 with
  // `logic.InvalidDataException - You must provide the uti …`.

  // ── Plan B server-side anti-overbook pre-check ──────────────────────
  // Closes the multi-tab race window left open by the frontend cap (see
  // lib/bokun/slot-availability + lib/bokun/submit-precheck for rationale).
  //
  // Failure modes :
  //   - Slot found AND capacity insufficient → 409 (client surfaces a
  //     banner + auto-refreshes the slot picker so the stale slot
  //     immediately appears grayed via isSlotAvailable).
  //   - Slot not found OR pre-check fetch threw → FAIL-OPEN (log warn,
  //     proceed with submit). Additive-only behavior: absence of pre-check
  //     equals today's flow, never adds fragility to the happy path.
  //
  // Reuses the same isSlotAvailable helper the SlotPickers use, so
  // server and client see eye-to-eye on what "available" means.
  try {
    const precheckPath = `/activity.json/${payload.productId}/availabilities?start=${payload.date}&end=${payload.date}`
    const precheckRes = await bokunFetch(precheckPath)
    if (precheckRes.ok) {
      const precheckRaw = (await precheckRes.json().catch(() => null)) as unknown
      const slots: BokunAvailability[] = Array.isArray(precheckRaw)
        ? (precheckRaw as BokunAvailability[])
        : []
      const slot = matchSlotForSubmit(slots, payload.startTimeId)
      if (slot) {
        const requiredUnits = computeRequiredUnits(payload, slot)
        if (!isSlotAvailable(slot, requiredUnits)) {
          console.error('[bokun/checkout/submit] pre-check overbook reject', {
            productId: payload.productId,
            startTimeId: payload.startTimeId,
            date: payload.date,
            requiredUnits,
            availabilityCount: slot.availabilityCount,
            soldOut: slot.soldOut,
          })
          return NextResponse.json(
            {
              ok: false,
              error: 'slotCapacityExceeded',
              status: 409,
              detail: { message: `Only ${slot.availabilityCount} place(s) remaining` },
            },
            { status: 409 },
          )
        }
      } else {
        console.warn('[bokun/checkout/submit] pre-check skipped (slot not in availability response)', {
          productId: payload.productId,
          startTimeId: payload.startTimeId,
          date: payload.date,
          slotsReturned: slots.length,
        })
      }
    } else {
      console.warn('[bokun/checkout/submit] pre-check skipped (Bokun read non-ok)', {
        productId: payload.productId,
        status: precheckRes.status,
      })
    }
  } catch (precheckErr) {
    console.warn('[bokun/checkout/submit] pre-check skipped (read failure)', {
      productId: payload.productId,
      err: precheckErr instanceof Error ? precheckErr.message : String(precheckErr),
    })
  }

  try {
    const t0 = Date.now()
    const optsBody = buildBokunOptionsRequest(payload)
    const optsRes = await bokunFetch('/checkout.json/options/booking-request', {
      method: 'POST',
      body: JSON.stringify(optsBody),
    })
    const optsData = (await optsRes.json().catch(() => null)) as unknown
    const optionsMs = Date.now() - t0
    if (!optsRes.ok) {
      console.error('[bokun/checkout/submit] options failed', {
        productId: payload.productId,
        startTimeId: payload.startTimeId,
        date: payload.date,
        paxCount: payload.passengers.length,
        optionsMs,
        status: optsRes.status,
        // D-049: PCI/PII safety — truncate stringified Bokun response.
        // optsData may contain Stripe uti (PCI opaque ID) + envelope echo.
        // 200 chars aligned with D-045 standard.
        detail: truncateDetail(JSON.stringify(optsData ?? '')),
      })
      return NextResponse.json(
        {
          ok: false,
          error: 'Bokun checkout options error',
          status: optsRes.status,
          detail: extractClientSafeDetail(optsData),
        },
        { status: 502 },
      )
    }
    const uti = extractStripeUti(optsData)
    if (!uti) {
      console.error('[bokun/checkout/submit] no Stripe uti in options', {
        productId: payload.productId,
        optionsMs,
        // D-049: PCI/PII safety — truncate stringified Bokun response.
        optsDetail: truncateDetail(JSON.stringify(optsData ?? '')),
      })
      return NextResponse.json(
        {
          ok: false,
          error: 'No Stripe payment provider configured for this activity',
        },
        { status: 502 },
      )
    }

    // Coerce mainContactDetails against Bokun's question spec — covers the
    // case where the UI ships an inclusivity-default like `title='MX'` that
    // is not in the activity's accepted enum (e.g. El Yunque accepts only
    // MR/MRS/MISS). Without this, /submit returns InvalidAnswersException.
    const questions = extractMainContactQuestions(optsData)
    const bokunRequest = coerceMainContactDetails(
      buildBokunPayload(payload, uti),
      questions,
    )
    const t2 = Date.now()
    const res = await bokunFetch('/checkout.json/submit', {
      method: 'POST',
      body: JSON.stringify(bokunRequest),
    })
    const data = (await res.json().catch(() => null)) as unknown
    const submitMs = Date.now() - t2
    if (!res.ok) {
      console.error(
        '[bokun/checkout/submit] submit failed',
        buildSubmitLogContext(
          payload,
          bokunRequest,
          // D-049: PCI/PII safety — truncate AT CALL SITE (preserves helper
          // signature + test invariant checkout-payload.test.ts:850). Bokun
          // submit response may echo customer data (email/name/phone) and
          // payment metadata. 200 chars aligned with D-045 standard.
          { status: res.status, detail: truncateDetail(JSON.stringify(data ?? '')) },
          { optionsMs, submitMs },
        ),
      )
      return NextResponse.json(
        {
          ok: false,
          error: 'Bokun upstream error',
          status: res.status,
          detail: extractClientSafeDetail(data),
        },
        { status: 502 },
      )
    }
    const confirmed = data as { booking?: { confirmationCode?: string; totalPrice?: number } }
    if (!confirmed?.booking?.confirmationCode) {
      // Bókun can also return `redirectRequest` (3DS) or `dccQuote` — out of
      // scope for MVP. Flag as unexpected so the client can fall back to email.
      return NextResponse.json(
        {
          ok: false,
          error: 'Booking not confirmed (unexpected response shape)',
          detail: extractClientSafeDetail(data),
        },
        { status: 502 },
      )
    }
    // D-039: server-side preview/Bokun drift log via Cloudflare Worker logs.
    // The client also runs checkPriceMismatch (CheckoutPanel.tsx:262-270) but
    // console.error there vanishes when the tab closes — this duplicate is
    // the durable audit trail. Both run pure function `checkPriceMismatch`
    // (lib/checkout/submit-helpers.ts) so they share the 1-cent tolerance.
    //
    // D-042: distinguish "Bokun mute" (totalPrice undefined in confirmed
    // response) from "match perfect" — checkPriceMismatch returns null in
    // both cases. A confirmed booking without totalPrice is anomalous
    // (vendor format drift, 3DS redirect, etc.) and merits its own log so
    // ops can detect the case before customer service does.
    if (payload.clientPreview) {
      if (confirmed.booking.totalPrice === undefined) {
        console.error('[bokun/checkout/submit] bokun totalPrice missing in confirmed response', {
          productId: payload.productId,
          startTimeId: payload.startTimeId,
          rateId: payload.rateId,
          date: payload.date,
          preview: payload.clientPreview.total,
          currency: payload.clientPreview.currency,
          confirmationCode: confirmed.booking.confirmationCode,
        })
      } else {
        const mismatch = checkPriceMismatch({
          preview: payload.clientPreview.total,
          bokunTotal: confirmed.booking.totalPrice,
          promoCode: payload.promoCode,
        })
        if (mismatch) {
          console.error('[bokun/checkout/submit] preview/bokun price drift', {
            productId: payload.productId,
            startTimeId: payload.startTimeId,
            rateId: payload.rateId,
            date: payload.date,
            preview: mismatch.preview,
            bokun: mismatch.bokun,
            drift: Math.round((mismatch.bokun - mismatch.preview) * 100) / 100,
            currency: payload.clientPreview.currency,
            ...(mismatch.code !== undefined && { promoCode: mismatch.code }),
            confirmationCode: confirmed.booking.confirmationCode,
          })
        }
      }
    }
    return NextResponse.json({
      ok: true,
      booking: {
        confirmationCode: confirmed.booking.confirmationCode,
        totalPrice: confirmed.booking.totalPrice,
        currency: payload.currency,
      },
    })
  } catch (e) {
    if (e instanceof BokunConfigError) {
      return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
    }
    console.error('[bokun/checkout/submit] failed', {
      productId: payload.productId,
      startTimeId: payload.startTimeId,
      date: payload.date,
      error: e instanceof Error ? e.message : String(e),
      stack: e instanceof Error ? e.stack : undefined,
    })
    const msg = e instanceof Error ? e.message : 'unknown'
    return NextResponse.json(
      { ok: false, error: `Failed to submit to Bokun: ${msg}` },
      { status: 500 },
    )
  }
}
