/**
 * Consecutive hourly price-write failures.
 * The count lives in KV so a later success can reset it. Mail uses the same
 * Resend request as the contact form when RESEND_API_KEY is set. Without that
 * key, the third failure is logged and no request is sent.
 */

import { serializeErr } from '../security/log-sanitize.ts'
import type { KvBinding } from './hourly-price-store.ts'

export type MailFetch = (url: string, init: RequestInit) => Promise<Response>

export const FAILURE_STREAK_KEY = 'bokun-hourly-failure-streak'
export const PRICE_ALERT_RECIPIENT = 'micasaventuras@gmail.com'
export const FAILURES_BEFORE_ALERT = 3

export type PriceMail = {
  apiKey?: string
  from?: string
  fetchImpl?: MailFetch
}

export type FailureRecord = {
  streak: number
  alerted: boolean
}

export async function readFailureStreak(kv: KvBinding): Promise<number> {
  try {
    const raw = await kv.get(FAILURE_STREAK_KEY)
    if (!raw) return 0
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 0) return 0
    return n
  } catch (err) {
    console.error('[hourly-price] failure streak read failed', { err: serializeErr(err) })
    return 0
  }
}

export async function resetHourlyPriceFailures(kv: KvBinding): Promise<void> {
  await kv.put(FAILURE_STREAK_KEY, '0')
}

/**
 * Send the outage note once the streak has already reached the threshold.
 * Returns true only when Resend accepts the message.
 */
export async function sendPriceOutageAlert(mail: PriceMail, streak: number): Promise<boolean> {
  const recipient = PRICE_ALERT_RECIPIENT
  if (!mail.apiKey) {
    console.error(
      `[hourly-price] 3-hour failure: hourly price write failed ${streak} hours in a row. No email sent because RESEND_API_KEY is not configured. Recipient: ${recipient}`,
    )
    return false
  }
  const fetchImpl = mail.fetchImpl ?? fetch
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mail.apiKey}`,
      },
      body: JSON.stringify({
        from: mail.from || 'hello@casaventuras.com',
        to: recipient,
        subject: 'Casa Venturas hourly prices failed 3 hours in a row',
        text:
          `The hourly Bókun price write has failed ${streak} hours in a row. ` +
          `The last-known price was not overwritten by the failed runs. ` +
          `Recipient: ${recipient}`,
      }),
    })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      console.error('[hourly-price] 3-hour failure alert rejected', {
        status: res.status,
        recipient,
        detail: detail.slice(0, 200),
      })
      return false
    }
    return true
  } catch (err) {
    console.error('[hourly-price] 3-hour failure alert failed', {
      recipient,
      err: serializeErr(err),
    })
    return false
  }
}

export async function recordHourlyPriceFailure(kv: KvBinding, mail: PriceMail): Promise<FailureRecord> {
  const streak = (await readFailureStreak(kv)) + 1
  try {
    await kv.put(FAILURE_STREAK_KEY, String(streak))
  } catch (err) {
    console.error('[hourly-price] failure streak write failed', { err: serializeErr(err) })
    return { streak, alerted: false }
  }
  if (streak < FAILURES_BEFORE_ALERT) return { streak, alerted: false }
  const alerted = await sendPriceOutageAlert(mail, streak)
  return { streak, alerted }
}
