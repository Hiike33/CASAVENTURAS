'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import type { HourlyPricePayload } from '@/lib/bokun/hourly-prices'

const HourlyPriceContext = createContext<HourlyPricePayload | null>(null)

/**
 * Server render passes the KV payload (or null). After mount, one GET
 * refreshes it so a statically cached shell still picks up the hourly prices.
 * A failed or empty response keeps the server value, which is the snapshot
 * fallback when KV was empty.
 */
export default function HourlyPriceProvider({
  payload,
  children,
}: {
  payload: HourlyPricePayload | null
  children: React.ReactNode
}) {
  const [prices, setPrices] = useState<HourlyPricePayload | null>(payload)

  useEffect(() => {
    setPrices(payload)
  }, [payload])

  useEffect(() => {
    let cancelled = false
    fetch('/api/bokun/hourly-prices', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (cancelled || !data || data.ok !== true || !data.prices) return
        setPrices(data.prices as HourlyPricePayload)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return <HourlyPriceContext.Provider value={prices}>{children}</HourlyPriceContext.Provider>
}

export function useHourlyPricePayload(): HourlyPricePayload | null {
  return useContext(HourlyPriceContext)
}
