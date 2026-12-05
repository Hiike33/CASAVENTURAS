import { siteConfig } from '@/lib/cms/data/site-config.en'
import type { Tour, FAQ, Guide, Article } from '@/lib/types/cms'
import type { Locale } from '@/i18n/routing'
import { tourOffer } from '@/lib/bokun/public-price'

// Maps i18n locale → schema.org BCP-47 language code. Puerto Rico uses es-PR
// (not es-ES) for geographic accuracy; FR visitors are primarily from France
// so fr-FR is the closest match.
const SCHEMA_LANG: Record<Locale, string> = {
  en: 'en-US',
  es: 'es-PR',
  fr: 'fr-FR',
}

// '4–5h' / '2–3h' → ISO 8601 'PT5H' / 'PT3H' (upper bound — honest "allow up to",
// never under-promises the experience length). Returns undefined when no
// numeric hour is present (e.g. 'Full day' / 'Journée complète'), so the
// `duration` field is omitted rather than emitting a bogus value.
// GEO lever: lets generative engines weigh "shorter / fits-in-a-day" — a
// criterion ChatGPT admitted under-weighting when comparing tour listings.
function toISO8601Duration(duration: string): string | undefined {
  const hours = duration.match(/\d+/g)
  if (!hours) return undefined
  return `PT${Math.max(...hours.map(Number))}H`
}

type Props = {
  /** Current page locale — drives inLanguage on all JSON-LD nodes. */
  locale?: Locale
  /** When provided, emits a TouristTrip schema for this tour. */
  tour?: Tour
  /** Emit Person[] schema (GEO / E-E-A-T lever). */
  guides?: Guide[]
  /** Emit FAQPage schema (GEO P0 lever). */
  faqs?: FAQ[]
  /** Emit ItemList wrapping the provided tours (home page catalog view). */
  itemList?: Tour[]
  /** Emit WebSite + SearchAction schema; use ONCE at root (layout or home). */
  website?: boolean
  /** Emit a generic WebPage node for legal/informational pages. */
  webPage?: { path: string; name: string; dateModified?: string }
  /** Emit an Article node for /guides/[slug] TOFU editorial pages. */
  article?: { article: Article; path: string }
}

const ORG_ID = `${siteConfig.url}/#organization`
const WEBSITE_ID = `${siteConfig.url}/#website`

function buildOrganization() {
  // PostalAddress is the office (siteConfig.registeredAddress). Guests do
  // not go there. Tour meeting points stay on each TouristTrip itinerary
  // (`tour.address`), never this street. The literal fallback covers a
  // config that omits the field.
  const address = siteConfig.registeredAddress
    ? {
        '@type': 'PostalAddress' as const,
        streetAddress: siteConfig.registeredAddress.streetAddress,
        postalCode: siteConfig.registeredAddress.postalCode,
        addressLocality: siteConfig.registeredAddress.addressLocality,
        addressRegion: siteConfig.registeredAddress.addressRegion,
        addressCountry: siteConfig.registeredAddress.addressCountry,
      }
    : {
        '@type': 'PostalAddress' as const,
        addressLocality: 'San Juan',
        addressRegion: 'PR',
        addressCountry: 'US',
      }

  // sameAs gathers every operator-controlled profile that resolves to the
  // SAME real-world entity (TravelAgency). LLMs use this graph to merge
  // signals across platforms instead of treating each listing as a
  // distinct business. Spread-and-filter keeps the array tight when
  // optional profiles aren't configured yet.
  const sameAs = [
    siteConfig.tripAdvisor.url,
    siteConfig.social.youtube,
    siteConfig.social.viator,
    siteConfig.social.getYourGuide,
    siteConfig.social.opencorporates,
    siteConfig.social.instagram,
    siteConfig.social.facebook,
    siteConfig.social.wikidata,
  ].filter((u): u is string => Boolean(u))

  return {
    '@type': 'TravelAgency',
    '@id': ORG_ID,
    name: siteConfig.name,
    // schema.org/foundingDate. A bare ISO 8601 year is a valid Date (D-058).
    foundingDate: '2021',
    ...(siteConfig.legalName && { legalName: siteConfig.legalName }),
    url: siteConfig.url,
    email: siteConfig.email,
    telephone: siteConfig.phone,
    // Google Business Profile: Mon–Sun 7:00 AM – 6:00 PM AST (local, no DST).
    openingHours: 'Mo-Su 07:00-18:00',
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ],
      opens: '07:00',
      closes: '18:00',
    },
    logo: {
      '@type': 'ImageObject',
      url: `${siteConfig.url}/icon.png`,
    },
    image: `${siteConfig.url}${siteConfig.ogImage}`,
    description: siteConfig.tagline,
    address,
    // Founder Person nodes — verifiable from the public LLC filing
    // (OpenCorporates). Strong E-E-A-T signal: LLMs prefer brands with
    // named, attributable humans behind them.
    ...(siteConfig.founders &&
      siteConfig.founders.length > 0 && {
        founder: siteConfig.founders.map(f => ({
          '@type': 'Person' as const,
          name: f.name,
          jobTitle: f.jobTitle,
          worksFor: { '@id': ORG_ID },
        })),
      }),
    // Office pin only (siteConfig.geo). OpenStreetMap Nominatim coordinates
    // for the building "1118, Calle Piccioni", cited 2026-12-04. Not a tour
    // meeting point, pickup point, or a place guests should visit. Tour
    // itineraries keep their own tour.geo.
    ...(siteConfig.geo && {
      geo: {
        '@type': 'GeoCoordinates' as const,
        latitude: siteConfig.geo.latitude,
        longitude: siteConfig.geo.longitude,
      },
    }),
    hasMap: 'https://www.google.com/maps/place/San+Juan,+Puerto+Rico/',
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Puerto Rico' },
      { '@type': 'Place', name: 'El Yunque National Forest' },
      { '@type': 'Place', name: 'Vieques' },
      { '@type': 'Place', name: 'San Juan' },
    ],
    knowsAbout: [
      'El Yunque National Forest',
      'Puerto Rican rainforest ecology',
      'Vieques sailing',
      'Punta Arena beach',
      'San Juan salsa culture',
      'Small-group tourism',
      'Puerto Rican wildlife (coquí, parrots)',
    ],
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: siteConfig.tripAdvisor.rating,
      reviewCount: siteConfig.tripAdvisor.reviews,
      bestRating: 5,
      worstRating: 1,
    },
    // Certification name only. No license number is emitted.
    ...(siteConfig.certification && {
      hasCredential: {
        '@type': 'EducationalOccupationalCredential' as const,
        credentialCategory: 'certification',
        recognizedBy: {
          '@type': 'Organization' as const,
          name: siteConfig.certification.recognizedBy,
        },
      },
    }),
    // Viator score only. The review count is published in llms.txt and is
    // not emitted here, so this PropertyValue does not replace the
    // TripAdvisor AggregateRating.
    ...(siteConfig.viator && {
      additionalProperty: {
        '@type': 'PropertyValue' as const,
        name: 'Viator rating',
        value: siteConfig.viator.rating,
        maxValue: 5,
      },
    }),
    sameAs,
  }
}

function buildTouristTrip(tour: Tour, locale: Locale) {
  const iso = toISO8601Duration(tour.duration)
  // GEO levers from already-localized data, zero new fields / zero hardcoding:
  //  • Difficulty  → criterion #4 ("clear difficulty warning")
  //  • Highlights  → criterion #3 ("classic experience": waterslide, rope
  //    swing, hike) AND #2 ("transport from San Juan", which lives in the
  //    highlights array). Surfacing them as structured PropertyValue lets an
  //    LLM extract them instead of guessing from prose — the exact failure
  //    mode that under-rated this listing on first pass.
  const additionalProperty = [
    ...(tour.level ? [{ '@type': 'PropertyValue', name: 'Difficulty', value: tour.level }] : []),
    ...(tour.pickup ? [{ '@type': 'PropertyValue', name: 'Pickup', value: tour.pickup }] : []),
    ...tour.highlights.map(h => ({ '@type': 'PropertyValue', name: 'Highlight', value: h })),
  ]
  // sameAs ties this tour to its OTA listings (TripAdvisor + Viator). The
  // listing titles differ from the brand ("Heart of El Yunque" vs "Casa
  // Venturas"); cross-linking lets generative engines consolidate every
  // review/signal onto ONE entity instead of diluting it across names.
  const sameAs = [tour.tripAdvisorProductUrl, tour.viatorUrl].filter(Boolean) as string[]
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    '@id': `${siteConfig.url}/tours/${tour.slug}#tour`,
    name: tour.name,
    ...(tour.slug === 'el-yunque' && {
      alternateName: 'Small-Group El Yunque Rainforest Vivid Day Tour with Transport',
    }),
    description: tour.slug === 'el-yunque'
      ? `${tour.description} Door-to-door pickup at your hotel or rental in the San Juan area.`
      : tour.description,
    touristType: tour.category,
    inLanguage: SCHEMA_LANG[locale],
    availableLanguage: ['en', 'es'],
    url: `${siteConfig.url}/tours/${tour.slug}`,
    ...(iso && { duration: iso }),
    ...(sameAs.length > 0 && { sameAs }),
    additionalProperty,
    image: tour.photos.map(p => siteConfig.url.replace(/\/$/, '') + p),
    offers: tourOffer(tour, `${siteConfig.url}/tours/${tour.slug}`),
    provider: { '@id': ORG_ID },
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
    ...(tour.groupSize.match(/\d+/) && {
      maximumAttendeeCapacity: Number(tour.groupSize.match(/\d+/)![0]),
    }),
    // Reviews are intentionally NOT emitted here. TouristTrip is not in
    // Google's list of types accepted as parent of review/aggregateRating
    // (Product / LocalBusiness / Organization / Recipe / etc. only), and
    // selecting a subset of TripAdvisor reviews would risk a self-serving
    // review flag. The brand-level AggregateRating lives on the Organization
    // node (TravelAgency) and the verbatim review TEXT remains crawlable
    // via the ReviewsStrip component in the page HTML.
  }
}

function buildFaqPage(faqs: FAQ[], locale: Locale, tour?: Tour) {
  // @id makes the FAQPage node referenceable from other schema graphs
  // (e.g., a TouristTrip's mainEntityOfPage). On tour pages the @id is
  // anchored to the tour ; on the home page it lives at site root.
  const id = tour
    ? `${siteConfig.url}/tours/${tour.slug}#faq`
    : `${siteConfig.url}/#faq`
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': id,
    inLanguage: SCHEMA_LANG[locale],
    mainEntity: faqs.map(f => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  }
}

function buildGuidesGraph(guides: Guide[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': guides.map(g => ({
      '@type': 'Person',
      name: g.name,
      jobTitle: g.jobTitle,
      worksFor: { '@id': ORG_ID },
      ...(g.description && { description: g.description }),
    })),
  }
}

function buildItemList(tours: Tour[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${siteConfig.url}/#experiences`,
    name: 'Casa Venturas experiences',
    itemListElement: tours.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'TouristTrip',
        '@id': `${siteConfig.url}/tours/${t.slug}#tour`,
        name: t.name,
        url: `${siteConfig.url}/tours/${t.slug}`,
      },
    })),
  }
}

function buildWebSite(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteConfig.url}/#website`,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.tagline,
    inLanguage: SCHEMA_LANG[locale],
    publisher: { '@id': ORG_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteConfig.url}/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}

function buildWebPage(wp: { path: string; name: string; dateModified?: string }, locale: Locale) {
  const url = `${siteConfig.url}${wp.path}`
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: wp.name,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORG_ID },
    inLanguage: SCHEMA_LANG[locale],
    ...(wp.dateModified && { dateModified: wp.dateModified }),
  }
}

function buildArticle(article: Article, path: string, locale: Locale) {
  const url = `${siteConfig.url}${path}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: article.title,
    description: article.metaDescription,
    datePublished: article.lastUpdated,
    dateModified: article.lastUpdated,
    inLanguage: SCHEMA_LANG[locale],
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    mainEntityOfPage: url,
    url,
  }
}

function Script({ data }: { data: unknown }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  const props = { type: 'application/ld+json' as const, dangerouslySetInnerHTML: { __html: json } }
  return <script {...props} />
}

export default function SchemaOrg({ locale = 'en', tour, guides, faqs, itemList, website, webPage, article }: Props) {
  return (
    <>
      <Script data={tour ? buildTouristTrip(tour, locale) : { '@context': 'https://schema.org', ...buildOrganization() }} />
      {website && <Script data={buildWebSite(locale)} />}
      {webPage && <Script data={buildWebPage(webPage, locale)} />}
      {faqs && faqs.length > 0 && <Script data={buildFaqPage(faqs, locale, tour)} />}
      {guides && guides.length > 0 && <Script data={buildGuidesGraph(guides)} />}
      {itemList && itemList.length > 0 && <Script data={buildItemList(itemList)} />}
      {article && <Script data={buildArticle(article.article, article.path, locale)} />}
    </>
  )
}
