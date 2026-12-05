import type { Locale } from '@/i18n/routing'
import type { GeoLocaleBundle, GeoPageContent } from '../../geo/types.ts'
import type { GeoSlug } from '../../geo/paths.ts'
import { en } from './geo-pages.en.ts'
import { es } from './geo-pages.es.ts'
import { fr } from './geo-pages.fr.ts'

const BUNDLES: Record<Locale, GeoLocaleBundle> = { en, es, fr }

export function geoBundle(locale: Locale): GeoLocaleBundle {
  return BUNDLES[locale] ?? BUNDLES.en
}

export function geoPage(locale: Locale, slug: GeoSlug): GeoPageContent {
  const page = geoBundle(locale).pages.find(item => item.slug === slug)
  if (!page) throw new Error(`Missing geo page ${locale}/${slug}`)
  return page
}
