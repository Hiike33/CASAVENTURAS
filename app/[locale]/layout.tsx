import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { NextIntlClientProvider, hasLocale } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import './globals.css'
import BokunScript from '@/components/BokunScript'
import HourlyPriceProvider from '@/components/HourlyPriceProvider'
import { getRequestPriceSources } from '@/lib/bokun/request-hourly-prices'
import GoogleAnalytics from '@/components/GoogleAnalytics'
import AttributionCapture from '@/components/AttributionCapture'
import CookieConsentBanner from '@/components/CookieConsentBanner'
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from '@/lib/seo/metadata'

// Locale-aware root layout. Every UI route is wrapped here, so <html lang>,
// metadata, OpenGraph locale, and the messages dictionary all flow from the
// [locale] URL segment. API routes at app/api/* bypass this layout entirely.

export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }))
}

// Stay on the default (true). `false` makes Next throw NoFallbackError for
// /es and /fr when the R2 incremental cache is empty — the deploy does not
// upload that cache — and OpenNext then serves a 404. Prerendered HTML is
// still served from the cache when it is present. An unknown prefix 404s
// from notFound() in this layout.
export const dynamicParams = true

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const loc = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale
  // Child pages pass an absolute title through pageMetadata, so this template
  // does not double the brand. It remains the fallback for a bare title string.
  return {
    ...pageMetadata({
      locale: loc,
      path: '/',
      title: HOME_TITLE[loc],
      description: HOME_DESCRIPTION[loc],
    }),
    metadataBase: new URL('https://casaventuras.com'),
    title: { default: HOME_TITLE[loc], template: '%s · Casa Venturas' },
    keywords: 'El Yunque tour San Juan, Puerto Rico adventure tour, private catamaran Vieques, salsa lesson San Juan, small group tour Puerto Rico',
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const priceSources = await getRequestPriceSources()

  return (
    <html lang={locale}>
      <body>
        <div className="scroll-progress-bar" aria-hidden />
        <NextIntlClientProvider>
          <HourlyPriceProvider hourly={priceSources.hourly} lastKnown={priceSources.lastKnown}>
            {children}
            <CookieConsentBanner />
          </HourlyPriceProvider>
        </NextIntlClientProvider>
        <BokunScript />
        <GoogleAnalytics />
        <AttributionCapture />
      </body>
    </html>
  )
}
