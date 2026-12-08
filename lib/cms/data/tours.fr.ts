import type { Tour } from '@/lib/types/cms'

/**
 * Casa Venturas tours, traduction française (France / Québec / Belgique / Suisse).
 *
 * Source : lib/cms/data/tours.en.ts. Toute modification doit conserver la
 * parité structurelle avec la version EN (mêmes slugs, mêmes prix, mêmes
 * URLs d'images). Seul le texte visible change.
 *
 * Application du contrat docs/i18n-translation-contract.md :
 *  - Zéro em-dash.
 *  - Vouvoiement (registre soutenu, cohérent avec les articles blog).
 *  - Noms propres conservés (El Yunque, Vieques, Casa Santurce, Zoe, Bali).
 *  - Prix en USD conservés tel quel.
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
    name: 'El Yunque, journée vibrante en forêt tropicale',
    shortName: 'El Yunque',
    category: 'Forêt tropicale · Aventure',
    tagColor: '#72D4A0',
    thumbBg: '#111E14',
    price: 89,
    maxOccupancy: 13,
    priceNote: 'par personne, transport inclus',
    duration: '4–5h',
    groupSize: '≤ 13',
    level: 'Modéré',
    pickup: "Prise en charge à votre porte, à l'hôtel ou en location dans la zone de San Juan, sans point de rendez-vous",
    description: "Toboggans naturels, vasques profondes, lianes et sentiers boueux en jungle. Prise en charge à votre porte à San Juan, sans point de rendez-vous.",
    seoDescription: "Excursion El Yunque avec prise en charge à votre porte, hôtel ou Airbnb à San Juan, sans rendez-vous. Vasques, toboggan, petit groupe. Dès ${price}.",
    highlights: [
      'Toboggan naturel creusé dans la rivière de la forêt tropicale',
      'Vasques profondes en eau cristalline pour nager sous la canopée',
      'Liane au-dessus de la rivière pour se balancer',
      "Randonnée guidée en jungle avec commentaires sur l'écosystème",
      'Transport retour vers votre hôtel à San Juan',
      'Photos du jour partagées par votre guide en fin de tour',
    ],
    whatToBring: [
      "Chaussures d'eau ou vieilles baskets (elles vont se mouiller et s'embourber)",
      'Rechange et sac étanche',
      "Housse étanche pour le téléphone (photos dans l'eau)",
      'Crème solaire, eau et un petit encas',
      "Gilet de sauvetage disponible si vous n'êtes pas à l'aise à la nage",
    ],
    heroTag: 'Forêt tropicale · Parc National El Yunque',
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
  },
  {
    slug: 'catamaran',
    name: 'Catamaran privé à Vieques',
    shortName: 'Catamaran',
    category: 'Navigation · Luxe',
    tagColor: '#72C4D4',
    thumbBg: '#0A141E',
    price: 249,
    pricedPerPerson: false,
    maxOccupancy: 12,
    priceNote: "pour 12 personnes max",
    duration: 'Journée complète',
    groupSize: '≤ 12',
    level: undefined,
    pickup: 'Prise en charge depuis San Juan sur demande (la marina est à 1h à Humacao)',
    includes: 'Charter privé',
    description: "Catamaran Bali privé de 40 pieds pour Vieques. Naviguez vers Punta Arena, snorkel et retour au coucher du soleil. Réservé à votre groupe, 12 personnes max.",
    seoDescription: "Catamaran privé vers Vieques depuis Palmas del Mar (Humacao) : Bali 40 pieds, snorkeling, retour au coucher du soleil. Jusqu'à 12 personnes, tarif forfaitaire.",
    highlights: [
      'Charter privé de journée complète sur un catamaran Bali de 40 pieds',
      "Navigation vers Punta Arena, l'une des plages les plus isolées de Vieques",
      'Équipement de natation, snorkel et paddle',
      'Retour au coucher du soleil vers la marina de Humacao',
      'Équipage et capitaine professionnels',
    ],
    whatToBring: [
      'Crème solaire, chapeau, serviette, rechange',
      'Maillot de bain et chaussures à semelles non-marquantes pour le bateau',
    ],
    address: 'Plaza Mayor, Palmas del Mar, Humacao',
    heroTag: 'Navigation · Punta Arena, Vieques',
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
  },
  {
    slug: 'salsa',
    name: 'Salsa sur le rooftop au coucher du soleil',
    shortName: 'Salsa',
    category: 'Culture · Danse',
    tagColor: '#D4A872',
    thumbBg: '#1E0E08',
    price: 65,
    priceNote: 'par personne, rafraîchissement inclus',
    duration: '1h',
    groupSize: 'Ouvert',
    level: 'Débutant',
    pickup: 'Accès libre au rooftop Casa Santurce, San Juan',
    includes: 'Rafraîchissement tropical',
    description: "La professeure Zoe initie les débutants absolus sur le rooftop de Casa Santurce au coucher du soleil. Vue panoramique sur San Juan, ambiance conviviale.",
    seoDescription: "Cours de salsa à San Juan — débutants bienvenus sur le rooftop de Casa Santurce au coucher du soleil. {price} $/personne avec Zoe.",
    highlights: [
      'Initiation à la salsa de 1h avec la professeure Zoe',
      'Rafraîchissement tropical à la fin du cours',
      'Coucher de soleil depuis le rooftop de Casa Santurce',
      "Ambiance conviviale, rencontre d'autres voyageurs",
      'Aucune expérience nécessaire',
    ],
    whatToBring: [
      'Chaussures confortables pour bouger',
      'Arrivez 10 minutes en avance',
    ],
    address: '1050 Calle Marianna, 00907 San Juan, Casa Santurce Rooftop',
    heroTag: 'Danse · Casa Santurce Rooftop',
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
  },
]

export const tours: Tour[] = rawTours.map(t => ({
  ...t,
  bokunProductId: BOKUN_PRODUCT_ID[t.slug],
}))
