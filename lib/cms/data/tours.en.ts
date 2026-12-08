import type { Tour } from '@/lib/types/cms'

/**
 * Casa Venturas tours — static data.
 *
 * This is the "local" data source consumed by LocalAdapter.
 * When migrating to a headless CMS (Sanity, Contentful, Payload, etc.),
 * replace this array with an adapter that fetches from the CMS API and
 * maps the response to the Tour type in lib/types/cms.ts.
 */

// Bókun product IDs are exposed via NEXT_PUBLIC_ env vars so both server
// components (for `/api/bokun/*` calls) and client components (for widget
// URLs) resolve the same value at build time.
const BOKUN_PRODUCT_ID: Record<string, number | undefined> = {
  'el-yunque': toNum(process.env.NEXT_PUBLIC_BOKUN_PRODUCT_EL_YUNQUE),
  catamaran: toNum(process.env.NEXT_PUBLIC_BOKUN_PRODUCT_CATAMARAN),
  salsa: toNum(process.env.NEXT_PUBLIC_BOKUN_PRODUCT_SALSA),
}

function toNum(v: string | undefined): number | undefined {
  if (!v) return undefined
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

const rawTours: Tour[] = [
  {
    slug: 'el-yunque',
    name: 'El Yunque Vivid Day Tour',
    shortName: 'El Yunque',
    category: 'Rainforest · Adventure',
    tagColor: '#72D4A0',
    thumbBg: '#111E14',
    price: 89,
    maxOccupancy: 13,
    priceNote: 'per person · transport incl.',
    duration: '4–5h',
    groupSize: '≤ 13',
    level: 'Moderate',
    pickup: 'Door-to-door pickup at your hotel or rental in the San Juan area — no meeting point',
    description: 'Natural waterslides, deep river pools, rope swings, and muddy jungle trails. Door-to-door pickup from your San Juan hotel or rental — no meeting point.',
    seoDescription: 'El Yunque tour with door-to-door pickup at your San Juan hotel or Airbnb — no meeting point. Waterfall pools, natural waterslide, small group. From ${price}.',
    highlights: [
      'Natural waterslide carved into the rainforest river',
      'Deep crystal-clear pools for swimming under the canopy',
      'Rope swing over the river',
      'Guided jungle hike with ecosystem commentary',
      'Return transport to your San Juan hotel',
      'Photos shared by your guide at end of tour',
    ],
    whatToBring: [
      'Water shoes or old sneakers (they will get wet and muddy)',
      'Change of clothes and a dry bag',
      'Waterproof phone case for photos in the water',
      'Sunscreen, water, and a small snack',
      'Life vest available if you\'re not a confident swimmer',
    ],
    heroTag: 'Rainforest · El Yunque National Forest',
    photos: [
      '/images/tours/el-yunque/dsc8267-hd.webp',
      '/images/tours/el-yunque/dsc8278-hd.webp',
      '/images/tours/el-yunque/dsc8314-hd.webp',
      '/images/tours/el-yunque/dsc8332-hd.webp',
      '/images/tours/el-yunque/dsc8354-hd.webp',
      '/images/tours/el-yunque/dsc8453-hd.webp',
      '/images/tours/el-yunque/dsc8463-hd.webp',
    ],
    galleryPhotos: [
      '/images/tours/el-yunque/dsc8314-hd.webp',
      '/images/tours/el-yunque/dsc8278-hd.webp',
      '/images/tours/el-yunque/dsc8267-hd.webp',
      '/images/tours/el-yunque/dsc8332-hd.webp',
      '/images/tours/el-yunque/dsc8354-hd.webp',
      '/images/tours/el-yunque/dsc8453-hd.webp',
      '/images/tours/el-yunque/dsc8463-hd.webp',
    ],
    video: 'https://www.youtube.com/watch?v=_qz8fcMaor8',
    tripAdvisorProductUrl: 'https://www.tripadvisor.com/Attraction_Review-g147320-d21156167-Reviews-Casa_Venturas-San_Juan_Puerto_Rico.html',
    viatorUrl: 'https://www.viator.com/tours/San-Juan/Rainforest-Waterfall-experience-Heart-of-El-Yunque/d903-275911P1',
    // El Yunque National Forest — La Mina / Yokahú heart of the rainforest.
    geo: { latitude: 18.2966, longitude: -65.7959 },
  },
  {
    slug: 'catamaran',
    name: 'Private Catamaran to Vieques',
    shortName: 'Catamaran',
    category: 'Sailing · Luxury',
    tagColor: '#72C4D4',
    thumbBg: '#0A141E',
    price: 249,
    pricedPerPerson: false,
    maxOccupancy: 12,
    priceNote: 'for up to 12 guests',
    duration: 'Full day',
    groupSize: '≤ 12',
    level: undefined,
    pickup: 'Pickup from San Juan on request (marina is 1h away in Humacao)',
    includes: 'Private charter',
    description: 'Private 40-foot Bali catamaran charter to Vieques. Sail to Punta Arena, snorkel, sunset return. Comfort and space exclusively for your group, up to 12.',
    seoDescription: 'Private catamaran to Vieques from Palmas del Mar (Humacao) — 40-ft Bali, snorkeling, sunset return. Up to 12 guests. Flat-rate charter, no per-person pricing.',
    highlights: [
      'Full-day private charter on a 40-ft Bali catamaran',
      'Sailing to Punta Arena — one of Vieques\' most secluded beaches',
      'Swimming, snorkeling, and paddleboarding equipment',
      'Sunset return sail to Humacao marina',
      'Professional crew and captain',
    ],
    whatToBring: [
      'Sunscreen, hat, towel, change of clothes',
      'Swimwear and non-marking shoes for the boat',
    ],
    address: 'Plaza Mayor, Palmas del Mar, Humacao',
    heroTag: 'Sailing · Punta Arena, Vieques',
    photos: [
      '/images/tours/catamaran/bali1-hd.jpg',
      '/images/tours/catamaran/CatamaranGroup.webp',
      '/images/tours/catamaran/bali2-hd.jpg',
      '/images/tours/catamaran/bali3-hd.jpg',
      '/images/tours/catamaran/bali4-hd.webp',
      '/images/tours/catamaran/bali5-hd.jpg',
      '/images/tours/catamaran/bathroom-hd.jpg',
      '/images/tours/catamaran/customer1-hd.webp',
      '/images/tours/catamaran/customer2-hd.webp',
    ],
    galleryPhotos: [
      '/images/tours/catamaran/bali1-hd.jpg',
      '/images/tours/catamaran/CatamaranGroup.webp',
      '/images/tours/catamaran/bali2-hd.jpg',
      '/images/tours/catamaran/bali3-hd.jpg',
      '/images/tours/catamaran/bali4-hd.webp',
      '/images/tours/catamaran/bali5-hd.jpg',
      '/images/tours/catamaran/bathroom-hd.jpg',
      '/images/tours/catamaran/customer1-hd.webp',
      '/images/tours/catamaran/customer2-hd.webp',
    ],
    tripAdvisorProductUrl: 'https://www.tripadvisor.com/AttractionProductReview-g147319-d34092341-Private_Luxury_Sailing_Catamaran_Day_to_Vieques-Puerto_Rico.html',
    // Punta Arena beach, Vieques — the destination, not the marina.
    geo: { latitude: 18.0991, longitude: -65.4396 },
  },
  {
    slug: 'salsa',
    name: 'Sunset Salsa Rooftop',
    shortName: 'Salsa',
    category: 'Culture · Dance',
    tagColor: '#D4A872',
    thumbBg: '#1E0E08',
    price: 65,
    priceNote: 'per person · Refreshment incl.',
    duration: '1h',
    groupSize: 'Open',
    level: 'Beginner',
    pickup: 'Self-access at the Casa Santurce rooftop, San Juan',
    includes: 'Tropical refreshment',
    description: 'Instructor Zoe teaches absolute beginners on the Casa Santurce rooftop at sunset. Panoramic San Juan view, social atmosphere.',
    seoDescription: 'Salsa class in San Juan — beginner-friendly rooftop lesson with instructor Zoe at sunset. {price}/person at Casa Santurce rooftop.',
    highlights: [
      '1h salsa initiation with instructor Zoe',
      'Tropical refreshment at the end of the class',
      'Sunset view from the Casa Santurce rooftop',
      'Fun social atmosphere — meet other travelers',
      'No experience needed',
    ],
    whatToBring: [
      'Comfortable shoes you can move in',
      'Arrive 10 minutes early',
    ],
    address: '1050 Calle Marianna, 00907 San Juan — Casa Santurce Rooftop',
    heroTag: 'Dance · Casa Santurce Rooftop',
    photos: [
      '/images/tours/salsa/salsapic7-hd.webp',
      '/images/tours/salsa/salsapic5-hd.webp',
      '/images/tours/salsa/salsapic6-hd.webp',
      '/images/tours/salsa/salsapic3-hd.webp',
      '/images/tours/salsa/salsapic8-hd.webp',
      '/images/tours/salsa/salsasite1-hd.webp',
      '/images/tours/salsa/salsasite2-hd.webp',
      '/images/tours/salsa/salsasite3-hd.webp',
    ],
    galleryPhotos: [
      '/images/tours/salsa/salsapic3-hd.webp',
      '/images/tours/salsa/salsapic5-hd.webp',
      '/images/tours/salsa/salsapic6-hd.webp',
      '/images/tours/salsa/salsapic7-hd.webp',
      '/images/tours/salsa/salsapic8-hd.webp',
      '/images/tours/salsa/salsasite1-hd.webp',
      '/images/tours/salsa/salsasite2-hd.webp',
      '/images/tours/salsa/salsasite3-hd.webp',
    ],
    // Casa Santurce rooftop, 1050 Calle Marianna, Santurce, San Juan.
    geo: { latitude: 18.4527, longitude: -66.0723 },
  },
]

export const tours: Tour[] = rawTours.map(t => ({
  ...t,
  bokunProductId: BOKUN_PRODUCT_ID[t.slug],
}))
