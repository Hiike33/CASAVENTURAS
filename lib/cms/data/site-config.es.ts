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
  phone: '+1 787 417 8721',
  whatsapp: 'https://wa.me/17874178721',
  location: 'San Juan, Puerto Rico',
  hours: 'Lun–Dom · 7:00 AM – 6:00 PM AST',
  url: 'https://casaventuras.com',
  ogImage: '/images/og/casa-ventura-adventures.webp',
  // Razón social del registro de Puerto Rico (OpenCorporates PR/460115-1511).
  legalName: 'Casa Venturas LLC',
  // Solo la oficina. Los clientes no van allí. No es punto de encuentro,
  // punto de recogida ni un lugar que los huéspedes deban visitar.
  // Coordenadas: OpenStreetMap Nominatim, edificio "1118, Calle Piccioni",
  // citadas el 2026-12-04. Ver decisions.md.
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
    // Elie envió estas dos URLs el 2026-12-04. Ningún otro perfil social.
    viator: 'https://www.viator.com/tours/San-Juan/Rainforest-Waterfall-experience-Heart-of-El-Yunque/d903-275911P1',
    instagram: 'https://www.instagram.com/casa_venturas/',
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
