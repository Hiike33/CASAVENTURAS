import { NextRequest, NextResponse } from 'next/server'
import { getRequestHourlyPrices } from '@/lib/bokun/request-hourly-prices'
import { assertSameOrigin } from '@/lib/security/same-origin'
import type { HourlyPricePayload } from '@/lib/bokun/hourly-prices'

// GET /api/bokun/hourly-prices
//
// Returns the document written by the hourly Worker cron. Does not call Bókun.
// `prices: null` means KV is empty or the read failed; callers keep the
// committed snapshot. Checkout does not use this route.

export const dynamic = 'force-dynamic'

export type HourlyPricesResponse =
  | { ok: true; prices: HourlyPricePayload | null }
  | { ok: false; error: string }

export async function GET(req: NextRequest): Promise<NextResponse<HourlyPricesResponse>> {
  const csrfDeny = assertSameOrigin(req)
  if (csrfDeny) return csrfDeny as NextResponse<HourlyPricesResponse>

  const prices = await getRequestHourlyPrices()
  return NextResponse.json(
    { ok: true, prices },
    {
      headers: {
        'cache-control': prices ? 'public, max-age=60' : 'no-store',
      },
    },
  )
}
