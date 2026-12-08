import type { Metadata } from 'next'
import { routing, type Locale } from '../../i18n/routing.ts'
import { localizedAlternates } from './alternates.ts'

export const TITLE_LIMIT = 60
export const DESCRIPTION_LIMIT = 160
export const BRAND_SUFFIX = ' · Casa Venturas'
export const SITE_NAME = 'Casa Venturas'
export const OG_IMAGE_PATH = '/images/og/og-1200x630.jpg'
export const DEFAULT_SITE_URL = 'https://casaventuras.com'

export const OG_LOCALE = { en: 'en_US', es: 'es_PR', fr: 'fr_FR' } as const

export const HOME_TITLE = {
  en: 'Casa Venturas, Puerto Rico Experiences',
  es: 'Casa Venturas, experiencias en Puerto Rico',
  fr: 'Casa Venturas, expériences à Porto Rico',
} as const

export const HOME_DESCRIPTION = {
  en: 'Small-group Puerto Rico tours with door-to-door pickup. El Yunque, a private catamaran to Vieques, and sunset salsa in San Juan. 5.0 from 1,458 reviews.',
  es: 'Tours en grupos pequeños en Puerto Rico con recogida puerta a puerta. El Yunque, catamarán privado a Vieques y salsa al atardecer. Nota 5.0, 1,458 reseñas.',
  fr: "Tours en petits groupes à Porto Rico avec prise en charge à votre porte. El Yunque, catamaran privé vers Vieques et salsa à San Juan. Note 5.0, 1 458 avis.",
} as const

/**
 * Document title, at most 60 characters. The brand suffix is kept when it
 * fits. When it would push the title over 60, the keyword is left whole.
 */
export function composeTitle(raw: string): string {
  const stripped = raw.trim().replace(/\s*[·|]\s*Casa Venturas\s*$/u, '').trim()
  if (stripped.includes('Casa Venturas')) return stripped
  if (stripped.length + BRAND_SUFFIX.length <= TITLE_LIMIT) return `${stripped}${BRAND_SUFFIX}`
  return stripped
}

/**
 * Full document metadata for one indexable URL. Every page calls this so
 * Open Graph is complete and og:url is the canonical URL, locale prefix
 * included. A child openGraph object replaces the layout's, so the image,
 * locale alternates, and twitter card are set here rather than inherited.
 */
export function pageMetadata(opts: {
  locale: Locale
  path: string
  title: string
  description: string
  type?: 'website' | 'article'
  baseUrl?: string
}): Metadata {
  const baseUrl = (opts.baseUrl ?? DEFAULT_SITE_URL).replace(/\/$/, '')
  const alternates = localizedAlternates(opts.path, opts.locale, baseUrl)
  const canonical = String(alternates.canonical)
  const title = composeTitle(opts.title)
  const description = opts.description
  const type = opts.type ?? (opts.path.startsWith('/guides/') ? 'article' : 'website')
  const image = `${baseUrl}${OG_IMAGE_PATH}`
  const ogLocale = OG_LOCALE[opts.locale]
  const alternateLocale = routing.locales
    .filter(locale => locale !== opts.locale)
    .map(locale => OG_LOCALE[locale])

  return {
    title: { absolute: title },
    description,
    alternates,
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: ogLocale,
      alternateLocale: [...alternateLocale],
      type,
      images: [{ url: image, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}
