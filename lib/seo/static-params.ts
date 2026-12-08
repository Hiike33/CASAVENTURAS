import { routing, type Locale } from '../../i18n/routing.ts'

// Hourly KV prices are already refreshed on the hour. ISR matches that
// cadence so a page is generated at build time and not rendered per request.
export const PRICE_REVALIDATE = 3600

export function localeStaticParams(): Array<{ locale: Locale }> {
  return routing.locales.map(locale => ({ locale }))
}
