import { NextRequest, NextResponse } from 'next/server'
import { getRequestPriceSources } from '@/lib/bokun/request-hourly-prices'
import { assertSameOrigin } from '@/lib/security/same-origin'
import type { HourlyPricePayload } from '@/lib/bokun/hourly-prices'

// GET /api/bokun/hourly-prices
//
// Returns the hourly document and the last-known copy. Does not call Bókun.
// Both null means callers hide the public price. Checkout does not use this route.

export const dynamic = 'force-dynamic'

export type HourlyPricesResponse =
  | { ok: true; prices: HourlyPricePayload | null; lastKnown: HourlyPricePayload | null }
  | { ok: false; error: string }

export async function GET(req: NextRequest): Promise<NextResponse<HourlyPricesResponse>> {
  const csrfDeny = assertSameOrigin(req)
  if (csrfDeny) return csrfDeny as NextResponse<HourlyPricesResponse>

  const sources = await getRequestPriceSources()
  const fresh = Boolean(sources.hourly || sources.lastKnown)
  return NextResponse.json(
    { ok: true, prices: sources.hourly, lastKnown: sources.lastKnown },
    {
      headers: {
        'cache-control': fresh ? 'public, max-age=60' : 'no-store',
      },
    },
  )
}
