import type { Tour } from '@/lib/types/cms'

/**
 * Casa Venturas tours , traducción al español (Puerto Rico).
 *
 * Fuente: lib/cms/data/tours.en.ts. Toda modificación debe mantener paridad
 * estructural con la versión EN (mismos slugs, mismos precios, mismas URLs
 * de imágenes). Solo el texto visible cambia.
 *
 * Aplicación del contrato docs/i18n-translation-contract.md :
 *  - Cero em-dashes.
 *  - Forma "usted" (registro formal, coherente con los artículos del blog).
 *  - Nombres propios conservados (El Yunque, Vieques, Casa Santurce, Zoe).
 *  - Precios en USD conservados tal cual.
 */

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
    name: 'El Yunque, tour vibrante de día',
    shortName: 'El Yunque',
    category: 'Selva · Aventura',
    tagColor: '#72D4A0',
    thumbBg: '#111E14',
    price: 89,
    maxOccupancy: 13,
    priceNote: 'por persona, transporte incluido',
    duration: '6–7h',
    groupSize: '≤ 13',
    level: 'Moderado',
    pickup: 'Recogida en el hotel incluida desde cualquier hotel del área de San Juan',
    description: 'Toboganes naturales, pozas profundas del río, lianas y senderos fangosos en selva. Su guía local abre rincones escondidos. Transporte desde su hotel incluido.',
    seoDescription: 'Tour El Yunque desde San Juan — cascadas naturales, pozas de río, senderismo guiado en selva tropical. Guía local, transporte desde su hotel. Desde $89.',
    highlights: [
      'Tobogán natural tallado en el río del bosque',
      'Pozas profundas en agua cristalina para nadar bajo la canopea',
      'Liana sobre el río para balancearse',
      'Caminata guiada por la selva con comentario ecológico',
      'Transporte de regreso a su hotel en San Juan',
      'Fotos del día compartidas por su guía al final del tour',
    ],
    whatToBring: [
      'Zapatillas de agua o tenis viejos (se van a mojar y embarrar)',
      'Ropa de cambio y una bolsa seca',
      'Funda impermeable para el teléfono (para fotos en el agua)',
      'Protector solar, agua y algo para picar',
      'Hay chalecos salvavidas disponibles si usted no es nadador seguro',
    ],
    heroTag: 'Selva · Bosque Nacional El Yunque',
    photos: [
      '/images/tours/el-yunque/dsc8267-hd.jpg',
      '/images/tours/el-yunque/dsc8278-hd.jpg',
      '/images/tours/el-yunque/dsc8314-hd.jpg',
      '/images/tours/el-yunque/dsc8332-hd.jpg',
      '/images/tours/el-yunque/dsc8354-hd.jpg',
      '/images/tours/el-yunque/dsc8453-hd.jpg',
      '/images/tours/el-yunque/dsc8463-hd.jpg',
    ],
    galleryPhotos: [
      '/images/tours/el-yunque/dsc8314-hd.jpg',
      '/images/tours/el-yunque/dsc8278-hd.jpg',
      '/images/tours/el-yunque/dsc8267-hd.jpg',
      '/images/tours/el-yunque/dsc8332-hd.jpg',
      '/images/tours/el-yunque/dsc8354-hd.jpg',
      '/images/tours/el-yunque/dsc8453-hd.jpg',
      '/images/tours/el-yunque/dsc8463-hd.jpg',
    ],
    video: 'https://www.youtube.com/watch?v=_qz8fcMaor8',
    tripAdvisorProductUrl: 'https://www.tripadvisor.com/Attraction_Review-g147320-d21156167-Reviews-Casa_Venturas-San_Juan_Puerto_Rico.html',
    viatorUrl: 'https://www.viator.com/tours/San-Juan/Rainforest-Waterfall-experience-Heart-of-El-Yunque/d903-275911P1',
  },
  {
    slug: 'catamaran',
    name: 'Catamarán privado a Vieques',
    shortName: 'Catamarán',
    category: 'Navegación · Lujo',
    tagColor: '#72C4D4',
    thumbBg: '#0A141E',
    price: 249,
    pricedPerPerson: false,
    maxOccupancy: 12,
    priceNote: 'para hasta 12 personas',
    duration: 'Día completo',
    groupSize: '≤ 12',
    level: undefined,
    pickup: 'Recogida desde San Juan bajo petición (la marina está a 1h en Humacao)',
    includes: 'Chárter privado',
    description: 'Catamarán Bali de 40 pies privado hasta Vieques. Navegue a Punta Arena, snorkel y regreso al atardecer. Reservado solo para su grupo, máximo 12 personas.',
    seoDescription: 'Catamarán privado a Vieques desde San Juan — Bali 40 pies, snorkel, regreso al atardecer. Hasta 12 personas, precio fijo de chárter. Reserva el barco entero.',
    highlights: [
      'Chárter privado de día completo en catamarán Bali de 40 pies',
      'Navegación a Punta Arena, una de las playas más escondidas de Vieques',
      'Equipo de natación, snorkel y paddleboard',
      'Regreso al atardecer a la marina de Humacao',
      'Tripulación profesional y capitán a bordo',
    ],
    whatToBring: [
      'Protector solar, sombrero, toalla, ropa de cambio',
      'Traje de baño y zapatos de suela blanda para el barco',
    ],
    address: 'Plaza Mayor, Palmas del Mar, Humacao',
    heroTag: 'Navegación · Punta Arena, Vieques',
    photos: [
      '/images/tours/catamaran/bali1-hd.jpg',
      '/images/tours/catamaran/CatamaranGroup.png',
      '/images/tours/catamaran/bali2-hd.jpg',
      '/images/tours/catamaran/bali3-hd.jpg',
      '/images/tours/catamaran/bali4-hd.jpg',
      '/images/tours/catamaran/bali5-hd.jpg',
      '/images/tours/catamaran/bathroom-hd.jpg',
      '/images/tours/catamaran/customer1-hd.jpg',
      '/images/tours/catamaran/customer2-hd.jpg',
    ],
    galleryPhotos: [
      '/images/tours/catamaran/bali1-hd.jpg',
      '/images/tours/catamaran/CatamaranGroup.png',
      '/images/tours/catamaran/bali2-hd.jpg',
      '/images/tours/catamaran/bali3-hd.jpg',
      '/images/tours/catamaran/bali4-hd.jpg',
      '/images/tours/catamaran/bali5-hd.jpg',
      '/images/tours/catamaran/bathroom-hd.jpg',
      '/images/tours/catamaran/customer1-hd.jpg',
      '/images/tours/catamaran/customer2-hd.jpg',
    ],
    tripAdvisorProductUrl: 'https://www.tripadvisor.com/AttractionProductReview-g147319-d34092341-Private_Luxury_Sailing_Catamaran_Day_to_Vieques-Puerto_Rico.html',
  },
  {
    slug: 'salsa',
    name: 'Salsa en la azotea al atardecer',
    shortName: 'Salsa',
    category: 'Cultura · Baile',
    tagColor: '#D4A872',
    thumbBg: '#1E0E08',
    price: 65,
    priceNote: 'por persona, piña colada incluida',
    duration: '2–3h',
    groupSize: 'Abierto',
    level: 'Principiante',
    pickup: 'Acceso libre en la azotea Casa Santurce, San Juan',
    includes: 'Piña colada',
    description: 'La instructora Zoe enseña los primeros pasos de salsa en la azotea de Casa Santurce al atardecer. Piña colada gratis y vista panorámica de San Juan.',
    seoDescription: 'Clase de salsa en San Juan — principiantes bienvenidos en azotea al atardecer con la instructora Zoe. Piña colada gratis. Desde $65 por persona.',
    highlights: [
      'Iniciación a la salsa de 2–3h con la instructora Zoe',
      'Piña colada gratis al final de la clase',
      'Atardecer desde la azotea de Casa Santurce',
      'Ambiente social, conozca a otros viajeros',
      'No se necesita experiencia previa',
    ],
    whatToBring: [
      'Zapatos cómodos para moverse',
      'Llegue 10 minutos antes',
    ],
    address: '1050 Calle Marianna, 00907 San Juan, Casa Santurce Rooftop',
    heroTag: 'Baile · Casa Santurce Rooftop',
    photos: [
      '/images/tours/salsa/salsapic7-hd.jpg',
      '/images/tours/salsa/salsapic5-hd.jpg',
      '/images/tours/salsa/salsapic6-hd.jpg',
      '/images/tours/salsa/salsapic3-hd.jpg',
      '/images/tours/salsa/salsapic8-hd.jpg',
      '/images/tours/salsa/salsasite1-hd.jpg',
      '/images/tours/salsa/salsasite2-hd.jpg',
      '/images/tours/salsa/salsasite3-hd.jpg',
    ],
    galleryPhotos: [
      '/images/tours/salsa/salsapic3-hd.jpg',
      '/images/tours/salsa/salsapic5-hd.jpg',
      '/images/tours/salsa/salsapic6-hd.jpg',
      '/images/tours/salsa/salsapic7-hd.jpg',
      '/images/tours/salsa/salsapic8-hd.jpg',
      '/images/tours/salsa/salsasite1-hd.jpg',
      '/images/tours/salsa/salsasite2-hd.jpg',
      '/images/tours/salsa/salsasite3-hd.jpg',
    ],
  },
]

export const tours: Tour[] = rawTours.map(t => ({
  ...t,
  bokunProductId: BOKUN_PRODUCT_ID[t.slug],
}))
