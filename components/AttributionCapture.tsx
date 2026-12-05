'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { captureAttribution } from '@/lib/utm'
import { captureVisitSource } from '@/lib/booking-source'

/**
 * Mounted once from the locale layout. Re-runs on each client navigation.
 * captureAttribution stores UTM/gclid for the existing Bokun note.
 * captureVisitSource records referrer, UTM, landing, and date on the first
 * page of the visit: a 30-day first-party cookie when analytics consent is
 * granted, otherwise sessionStorage for this visit only.
 */
export default function AttributionCapture() {
  const pathname = usePathname()
  useEffect(() => {
    captureAttribution()
    captureVisitSource()
  }, [pathname])
  return null
}
