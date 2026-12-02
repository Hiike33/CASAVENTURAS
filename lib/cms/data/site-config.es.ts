import type { SiteConfig } from '@/lib/types/cms'

/**
 * Configuración del sitio Casa Venturas , variante ES.
 * Paridad de claves con site-config.en.ts.
 * Valores técnicos (email, teléfono, URLs, WhatsApp) se conservan sin traducir.
 */
export const siteConfig: SiteConfig = {
  name: 'Casa Venturas',
  tagline: 'Puerto Rico auténtico. Grupos pequeños. Guías locales.',
  email: 'micasaventuras@gmail.com',
  phone: '+1 929 372 4529',
  whatsapp: 'https://wa.me/19293724529',
  location: 'San Juan, Puerto Rico',
  hours: 'Lun–Dom · 7:00 AM – 8:00 PM AST',
  url: 'https://casaventuras.com',
  ogImage: '/images/og/casa-ventura-adventures.png',
  // Identidad legal registrada en Puerto Rico (OpenCorporates PR/460115-1511).
  // El apartamento del registro residencial se omite por privacidad.
  legalName: 'Casa Venturas LLC',
  registeredAddress: {
    streetAddress: '274 Calle Canals',
    postalCode: '00907',
    addressLocality: 'San Juan',
    addressRegion: 'PR',
    addressCountry: 'US',
  },
  founders: [
    { name: 'Elie Belkheir', jobTitle: 'Fundador y Presidente' },
    { name: 'Hugo Simbille', jobTitle: 'Cofundador y Vicepresidente' },
  ],
  tripAdvisor: {
    rating: 5.0,
    reviews: 1458,
    rankings: [
      '#10 de 152 Tours en San Juan',
      '#1 de 99 Servicios de Transporte en San Juan',
    ],
    url: 'https://www.tripadvisor.com/Attraction_Review-g147320-d21156167-Reviews-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  social: {
    youtube: 'https://www.youtube.com/watch?v=_qz8fcMaor8',
    // OpenCorporates : ficha pública del LLC. Señal de verificación legal
    // que los LLM consultan al validar entidades comerciales.
    opencorporates: 'https://opencorporates.com/companies/pr/460115-1511',
  },
  featured: [
    { name: 'KAYAK Travel Guides', url: 'https://www.kayak.com/San-Juan.12552.guide' },
    { name: 'Viator', note: 'Suele agotarse' },
    { name: 'TripAdvisor', note: '#10 de 152 Tours · #1 de 99 Transporte · 5.0★ · 1,458 reseñas' },
  ],
}
