import { NextRequest, NextResponse } from 'next/server'
import { isHoneypotTriggered } from '@/lib/security/honeypot'
import { clientIp, rateLimitHit } from '@/lib/security/rate-limit'
import { assertSameOrigin } from '@/lib/security/same-origin'
import { truncateDetail, serializeErr } from '@/lib/security/log-sanitize'
import {
  MAX_BODY_BYTES,
  validateContactRequestBody,
  sanitizeEmailForHeader,
  sanitizeSubjectPart,
  type ContactRequestBody,
} from '@/lib/security/contact-request'

export async function POST(req: NextRequest) {
  try {
    // 0. CSRF defense (D-037) — reject cross-origin POSTs before consuming
    //    any rate-limit quota. Origin absent (non-browser callers) allowed.
    const csrfDeny = assertSameOrigin(req)
    if (csrfDeny) return csrfDeny

    // 1. Rate-limit per IP — cheapest defense, runs before any work.
    const ip = clientIp(req)
    if (rateLimitHit(ip)) {
      return NextResponse.json(
        { ok: false, error: 'Too many requests, slow down and retry in a minute' },
        { status: 429 },
      )
    }

    // 2. Body-size cap — protects req.json() from a parser-amplification DoS.
    const raw = await req.text()
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Payload too large' },
        { status: 413 },
      )
    }

    let payload: unknown
    try {
      payload = JSON.parse(raw)
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 })
    }

    // 3. Honeypot — silent success when the trap field is filled, BEFORE
    //    validation, so bots get a 202 (no learning signal). Real submissions
    //    leave website empty and proceed to validation.
    if (isHoneypotTriggered(payload)) {
      console.warn('[contact] honeypot triggered — silent drop')
      return NextResponse.json({ ok: true }, { status: 202 })
    }

    // 4. Shape validation — explicit error for legitimate clients that send
    //    malformed bodies (mismatched schema after a frontend change, etc.).
    const validationError = validateContactRequestBody(payload)
    if (validationError) {
      return NextResponse.json({ ok: false, error: validationError }, { status: 400 })
    }

    // Safe to assert the type after successful validation.
    const body = payload as ContactRequestBody

    if (process.env.RESEND_API_KEY) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM ?? 'hello@casaventuras.com',
          to: 'micasaventuras@gmail.com',
          // Defense in depth: validation already rejects \r\n in email,
          // sanitizeEmailForHeader asserts it again before header inlining.
          reply_to: sanitizeEmailForHeader(body.email),
          subject: `Contact form — ${sanitizeSubjectPart(body.firstName)} ${sanitizeSubjectPart(body.lastName ?? '')}`.trim(),
          text: JSON.stringify(body, null, 2),
        }),
      })
      if (!res.ok) {
        const detail = await res.text().catch(() => '')
        // D-045: structured payload + PII truncate (Resend may echo back
        // payload fragments in error message). Aligned D-038/D-044/D-046 pattern.
        console.error('[contact] Resend rejected', {
          status: res.status,
          detail: truncateDetail(detail),
          detailLength: detail.length,
        })
        return NextResponse.json(
          { ok: false, error: 'Contact email could not be delivered. Please email micasaventuras@gmail.com.' },
          { status: 502 },
        )
      }
    } else {
      console.warn('[contact] RESEND_API_KEY not set — request accepted but not emailed')
    }

    return NextResponse.json({ ok: true }, { status: 202 })
  } catch (err) {
    // D-045: structured payload via serializeErr ternary safety net.
    console.error('[contact] handler failed', { err: serializeErr(err) })
    return NextResponse.json(
      { ok: false, error: 'Contact submission failed. Please email micasaventuras@gmail.com.' },
      { status: 500 },
    )
  }
}
