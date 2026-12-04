'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { captureAttribution } from '@/lib/utm'

/**
 * Mounted once from the locale layout. Re-runs on each client navigation
 * so a landing URL that carries UTM or gclid is stored for the Bokun note.
 * captureAttribution itself writes nothing when consent is denied or when
 * a DNT/GPC opt-out signal is present.
 */
export default function AttributionCapture() {
  const pathname = usePathname()
  useEffect(() => {
    captureAttribution()
  }, [pathname])
  return null
}
