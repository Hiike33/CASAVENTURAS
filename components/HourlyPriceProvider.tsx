'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import type { HourlyPricePayload } from '@/lib/bokun/hourly-prices'

export type PriceSources = {
  hourly: HourlyPricePayload | null
  lastKnown: HourlyPricePayload | null
}

const EMPTY: PriceSources = { hourly: null, lastKnown: null }
const PriceContext = createContext<PriceSources>(EMPTY)

/**
 * Server render passes both KV documents (or null). After mount, one GET
 * refreshes them so a statically cached shell still picks up the hourly
 * price and the last-known fallback.
 */
export default function HourlyPriceProvider({
  hourly,
  lastKnown,
  children,
}: {
  hourly: HourlyPricePayload | null
  lastKnown: HourlyPricePayload | null
  children: React.ReactNode
}) {
  const [sources, setSources] = useState<PriceSources>({ hourly, lastKnown })

  useEffect(() => {
    setSources({ hourly, lastKnown })
  }, [hourly, lastKnown])

  useEffect(() => {
    let cancelled = false
    fetch('/api/bokun/hourly-prices', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (cancelled || !data || data.ok !== true) return
        setSources({
          hourly: (data.prices ?? null) as HourlyPricePayload | null,
          lastKnown: (data.lastKnown ?? null) as HourlyPricePayload | null,
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return <PriceContext.Provider value={sources}>{children}</PriceContext.Provider>
}

export function usePriceSources(): PriceSources {
  return useContext(PriceContext)
}

export function useHourlyPricePayload(): HourlyPricePayload | null {
  return usePriceSources().hourly
}
