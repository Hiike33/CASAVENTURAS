import type { SiteConfig } from '@/lib/types/cms'

/**
 * Casa Venturas site configuration — static data.
 * Contains brand info, contact, social links, and TripAdvisor social proof.
 * When migrating to a headless CMS, replace this object.
 */
export const siteConfig: SiteConfig = {
  name: 'Casa Venturas',
  tagline: 'Real Puerto Rico. Small groups. Local guides.',
  email: 'micasaventuras@gmail.com',
  phone: '+1 787 417 8721',
  whatsapp: 'https://wa.me/17874178721',
  location: 'San Juan, Puerto Rico',
  hours: 'Mon–Sun · 7:00 AM – 6:00 PM AST',
  url: 'https://casaventuras.com',
  ogImage: '/images/og/casa-ventura-adventures.png',
  // Registered legal name from the Puerto Rico LLC filing
  // (OpenCorporates PR/460115-1511).
  legalName: 'Casa Venturas LLC',
  // Registered mailing address for the terms and privacy pages.
  // Not the Organization schema address and not a guest meeting point.
  // Coordinates: OpenStreetMap Nominatim for the building
  // "1118, Calle Piccioni", cited 2026-12-04. See decisions.md.
  registeredAddress: {
    streetAddress: '1118 Calle Piccioni',
    postalCode: '00907',
    addressLocality: 'San Juan',
    addressRegion: 'PR',
    addressCountry: 'US',
  },
  geo: {
    latitude: 18.4549408,
    longitude: -66.0741193,
  },
  viator: {
    rating: 4.8,
  },
  certification: {
    recognizedBy: 'Puerto Rico Tourism Company',
  },
  founders: [
    { name: 'Elie Belkheir', jobTitle: 'Founder & President' },
    { name: 'Hugo Simbille', jobTitle: 'Co-founder & Vice President' },
  ],
  tripAdvisor: {
    rating: 5.0,
    reviews: 1458,
    url: 'https://www.tripadvisor.com/Attraction_Review-g147320-d21156167-Reviews-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  social: {
    youtube: 'https://www.youtube.com/@casa_venturas',
    // Elie supplied these two URLs on 2026-12-04. No other social profiles.
    viator: 'https://www.viator.com/tours/San-Juan/Rainforest-Waterfall-experience-Heart-of-El-Yunque/d903-275911P1',
    instagram: 'https://www.instagram.com/casa_venturas/',
    // OpenCorporates registry entry — verifiable legal-entity signal that
    // LLMs cross-reference when answering "is X a real business?"
    opencorporates: 'https://opencorporates.com/companies/pr/460115-1511',
  },
  featured: [
    { name: 'KAYAK Travel Guides', url: 'https://www.kayak.com/San-Juan.12552.guide' },
    { name: 'Viator', note: 'Likely to sell out' },
    { name: 'TripAdvisor', note: '5.0★ · 1,458 reviews' },
  ],
}
