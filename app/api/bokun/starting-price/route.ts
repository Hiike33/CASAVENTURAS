import { NextRequest, NextResponse } from 'next/server'
import { getLiveStartingPrice } from '@/lib/bokun/live-prices-cached'
import { assertSameOrigin } from '@/lib/security/same-origin'
import { isAllowedProductId } from '@/lib/bokun/product-allowlist.runtime'

// GET /api/bokun/starting-price?productId=448405
//
// Exposes the live "starting from" price (lowest bookable rate over the next
// 30 days) for a Bokun product so CLIENT components can show the same number
// the checkout will charge — instead of the ≤6h-stale build-time snapshot.
//
// Used by the home booking form so the quote matches the live slot price
// checkout will charge. Page headlines, FAQ, meta, Cavi, and schema use the
// hourly KV document instead (see lib/bokun/hourly-prices.ts). getLiveStartingPrice
// is cached 60s upstream and swallows every failure into `price: null`, so the
// form keeps the hourly price. No secret leaves the server.

export type StartingPriceResponse =
  | { ok: true; price: number | null }
  | { ok: false; error: string }

export async function GET(
  req: NextRequest,
): Promise<NextResponse<StartingPriceResponse>> {
  // CSRF / quota-burn guard (same-origin.ts threat model names "Bokun quota"
  // explicitly). Origin-absent same-origin browser GETs are allowed; only a
  // cross-origin browser caller enumerating productIds to force uncached Bokun
  // calls is refused. Cheap defense-in-depth on a new outbound-cost surface.
  // assertSameOrigin's 403 body is { ok:false, error } — a valid
  // StartingPriceResponse — but it returns the untyped NextResponse, so we
  // re-assert the generic for the handler's declared return type.
  const csrfDeny = assertSameOrigin(req)
  if (csrfDeny) return csrfDeny as NextResponse<StartingPriceResponse>

  const productId = req.nextUrl.searchParams.get('productId')
  if (!productId || !/^\d+$/.test(productId)) {
    return NextResponse.json(
      { ok: false, error: 'productId is required and must be numeric' },
      { status: 400 },
    )
  }
  // Reject ids that aren't one of the site's real Bokun products BEFORE any
  // upstream call — caps enumeration→quota-burn amplification. Legit clients
  // only ever pass tour.bokunProductId, so this never fires for them.
  if (!isAllowedProductId(Number(productId))) {
    return NextResponse.json(
      { ok: false, error: 'unknown product' },
      { status: 400 },
    )
  }

  const price = await getLiveStartingPrice(Number(productId))
  return NextResponse.json({ ok: true, price })
}
