import { siteConfig } from '../cms/data/site-config.en.ts'
import type { Tour } from '../types/cms.ts'
import { schemaOffer, type PriceSourceInput } from '../bokun/quoted-price.ts'
import { ORG_ID } from './organization.ts'

type Locale = 'en' | 'es' | 'fr'

// CMS El Yunque duration is the en dash form `4–5h` (U+2013) in EN, ES, and FR.
// Expand only that exact fact. Any other string (catamaran, salsa) is kept.
const EL_YUNQUE_DURATION = '4\u20135h'

const DURATION_NAME: Record<Locale, string> = {
  en: 'Duration',
  es: 'Duración',
  fr: 'Durée',
}

const GROUP_SIZE_NAME: Record<Locale, string> = {
  en: 'Maximum group size',
  es: 'Tamaño máximo del grupo',
  fr: 'Taille maximale du groupe',
}

const LANGUAGES_NAME: Record<Locale, string> = {
  en: 'Tour languages',
  es: 'Idiomas del tour',
  fr: 'Langues du tour',
}

// Former TouristTrip.availableLanguage was ['en', 'es'].
const LANGUAGES_VALUE: Record<Locale, string> = {
  en: 'English, Spanish',
  es: 'Inglés, español',
  fr: 'Anglais, espagnol',
}

function durationValue(duration: string, locale: Locale): string {
  if (duration !== EL_YUNQUE_DURATION) return duration
  if (locale === 'en') return '4\u20135 hours'
  if (locale === 'es') return '4\u20135 horas'
  // French uses a hyphen. An em dash is not used.
  return '4-5 heures'
}

function propertyValue(name: string, value: string | number) {
  return { '@type': 'PropertyValue' as const, name, value }
}

function localizedTourUrl(locale: Locale, slug: string): string {
  const path = `/tours/${slug}`
  if (locale === 'en') return `${siteConfig.url}${path}`
  return `${siteConfig.url}/${locale}${path}`
}

type TripOptions = { sources?: PriceSourceInput; now?: Date }

export function buildTouristTrip(tour: Tour, locale: Locale, options?: TripOptions) {
  // GEO levers from already-localized data, zero new fields / zero hardcoding:
  //  • Difficulty  → criterion #4 ("clear difficulty warning")
  //  • Highlights  → criterion #3 ("classic experience": waterslide, rope
  //    swing, hike) AND #2 ("transport from San Juan", which lives in the
  //    highlights array). Surfacing them as structured PropertyValue lets an
  //    LLM extract them instead of guessing from prose — the exact failure
  //    mode that under-rated this listing on first pass.
  // Duration, maximum group size, and tour languages used to be top-level
  // properties schema.org rejects on TouristTrip. They stay as PropertyValue.
  // Salsa groupSize has no digit ("Open" / "Abierto" / "Ouvert"), so no
  // maximum group size is emitted.
  const groupMatch = tour.groupSize.match(/\d+/)
  const additionalProperty = [
    ...(tour.level ? [propertyValue('Difficulty', tour.level)] : []),
    ...(tour.pickup ? [propertyValue('Pickup', tour.pickup)] : []),
    ...tour.highlights.map(h => propertyValue('Highlight', h)),
    propertyValue(DURATION_NAME[locale], durationValue(tour.duration, locale)),
    ...(groupMatch ? [propertyValue(GROUP_SIZE_NAME[locale], Number(groupMatch[0]))] : []),
    propertyValue(LANGUAGES_NAME[locale], LANGUAGES_VALUE[locale]),
  ]
  // sameAs ties this tour to its OTA listings (TripAdvisor + Viator). The
  // listing titles differ from the brand ("Heart of El Yunque" vs "Casa
  // Venturas"); cross-linking lets generative engines consolidate every
  // review/signal onto ONE entity instead of diluting it across names.
  const sameAs = [tour.tripAdvisorProductUrl, tour.viatorUrl].filter(Boolean) as string[]
  return {
    '@context': 'https://schema.org',
    '@type': ['TouristTrip', 'Product'],
    '@id': `${siteConfig.url}/tours/${tour.slug}#tour`,
    name: tour.name,
    ...(tour.slug === 'el-yunque' && {
      alternateName: 'Small-Group El Yunque Tour with Pickup: Waterfalls & Waterslides',
    }),
    description: tour.slug === 'el-yunque'
      ? `${tour.description} Door-to-door pickup at your hotel or rental in the San Juan area.`
      : tour.description,
    touristType: tour.category,
    url: `${siteConfig.url}/tours/${tour.slug}`,
    ...(sameAs.length > 0 && { sameAs }),
    additionalProperty,
    image: tour.photos.map(p => siteConfig.url.replace(/\/$/, '') + p),
    offers: schemaOffer(tour, localizedTourUrl(locale, tour.slug), options?.sources, options?.now),
    // @type is required on this reference. Guide Person nodes point
    // worksFor at the same @id. An untyped @id is a Thing, which
    // schema.org rejects as worksFor. The non-homepage organization
    // node is a TravelAgency.
    provider: { '@type': 'TravelAgency', '@id': ORG_ID },
    // Itinerary = the experience location (rainforest, beach, rooftop) so
    // search engines can plot the trip on a map. Geo coordinates come
    // from `tour.geo` (lib/cms/data/tours.en.ts) — when present they
    // upgrade the Place node from a name-only stub to a precisely
    // geocoded entity, which is what unlocks "things to do near …" local
    // pack inclusion. `address` is the meeting point (where the customer
    // shows up); for tours without a separate address we synthesise from
    // the heroTag so the Place still has a non-empty `name`.
    itinerary: tour.slug === 'el-yunque'
      ? {
          '@type': 'ItemList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Door-to-door pickup at your hotel or rental in the San Juan area',
            },
            {
              '@type': 'ListItem',
              position: 2,
              item: {
                '@type': 'Place',
                name: tour.address ?? tour.heroTag,
                ...(tour.address && { address: tour.address }),
                ...(tour.geo && {
                  geo: {
                    '@type': 'GeoCoordinates',
                    latitude: tour.geo.latitude,
                    longitude: tour.geo.longitude,
                  },
                }),
              },
            },
          ],
        }
      : {
          '@type': 'Place',
          name: tour.address ?? tour.heroTag,
          ...(tour.address && { address: tour.address }),
          ...(tour.geo && {
            geo: {
              '@type': 'GeoCoordinates',
              latitude: tour.geo.latitude,
              longitude: tour.geo.longitude,
            },
          }),
        },
    // Reviews are intentionally NOT emitted here. TouristTrip is not in
    // Google's list of types accepted as parent of review/aggregateRating
    // (Product / LocalBusiness / Organization / Recipe / etc. only), and
    // selecting a subset of TripAdvisor reviews would risk a self-serving
    // review flag. The brand-level AggregateRating lives on the Organization
    // node (TravelAgency) and the verbatim review TEXT remains crawlable
    // via the ReviewsStrip component in the page HTML.
  }
}
