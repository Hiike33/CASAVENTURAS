import { siteConfig } from '../cms/data/site-config.en.ts'

// Square wordmark rendered from the nav lockup (Figtree SemiBold, #111 on
// white, uppercase, tracking 0.20em). Width and height are the PNG IHDR of
// public/images/logo/casa-venturas.png. icon.png and apple-icon.png are
// square but they are the Charco Frio photo, not a logo.
export const HOMEPAGE_LOGO = {
  path: '/images/logo/casa-venturas.png',
  width: 1762,
  height: 1762,
} as const

export const ORG_ID = `${siteConfig.url}/#organization`

// Puerto Rico Tourism Company's public site, as supplied for this node.
const PRTC_URL = 'https://www.prtourism.com'

/** Same certifier node on every page. Homepage and the other 63 pages share it. */
export function recognizedByOrganization(name: string) {
  return {
    '@type': 'GovernmentOrganization' as const,
    name,
    url: PRTC_URL,
  }
}

export function buildOrganization(options?: { homepage?: boolean }) {
  const homepage = options?.homepage === true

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

  // Google Business Profile. sameAs and hasMap share this URL.
  const GOOGLE_MAPS_CID = 'https://maps.google.com/?cid=15235579223774460615'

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
    GOOGLE_MAPS_CID,
  ].filter((u): u is string => Boolean(u))

  return {
    '@type': homepage ? ['TravelAgency', 'Organization'] : 'TravelAgency',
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
    // Homepage contact channel. The existing telephone/email properties stay.
    ...(homepage && {
      contactPoint: {
        '@type': 'ContactPoint' as const,
        contactType: 'customer service',
        telephone: '+1-787-417-8721',
        email: 'micasaventuras@gmail.com',
        areaServed: 'PR',
        availableLanguage: ['English', 'Spanish', 'French'],
      },
    }),
    logo: homepage
      ? {
          '@type': 'ImageObject' as const,
          url: `${siteConfig.url}${HOMEPAGE_LOGO.path}`,
          width: HOMEPAGE_LOGO.width,
          height: HOMEPAGE_LOGO.height,
        }
      : {
          '@type': 'ImageObject' as const,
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
    hasMap: GOOGLE_MAPS_CID,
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
    // The credential has no separate title in the CMS. The only name on the
    // previous node is the certifier, so the homepage credential reuses it
    // and does not invent a license title.
    ...(siteConfig.certification && {
      hasCredential: homepage
        ? {
            '@type': 'EducationalOccupationalCredential' as const,
            name: siteConfig.certification.recognizedBy,
            credentialCategory: 'certification' as const,
            recognizedBy: recognizedByOrganization(siteConfig.certification.recognizedBy),
          }
        : {
            '@type': 'EducationalOccupationalCredential' as const,
            credentialCategory: 'certification' as const,
            recognizedBy: recognizedByOrganization(siteConfig.certification.recognizedBy),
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
