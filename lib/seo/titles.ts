import type { Locale } from '../../i18n/routing.ts'

/**
 * Keyword titles that replace a source string still over 60 characters
 * after the brand suffix is dropped. H1s, JSON-LD headlines, and page
 * body copy keep the original title.
 */
export const TITLE_OVERRIDES: Record<Locale, Record<string, string>> = {
  en: {
    '/guides/vieques-vs-culebra-which-island-for-a-day-sail': 'Vieques or Culebra Day Sail',
    '/guides/when-is-the-best-time-to-visit-el-yunque': 'Best Time to Visit El Yunque',
    '/guides/salsa-dancing-for-beginners-san-juan': 'First Salsa Lesson in San Juan',
    '/guides/puerto-rico-tour-passport-requirements': 'Puerto Rico Passport Rules',
    '/guides/best-time-of-year-to-visit-puerto-rico': 'Best Time to Visit Puerto Rico',
    '/guides/how-many-days-in-san-juan-puerto-rico': 'How Many Days in Puerto Rico',
    '/guides/catamaran-day-from-humacao-hour-by-hour': 'Catamaran Day: Humacao to Vieques',
    '/guides/snorkeling-vieques-what-you-actually-see': 'Snorkeling in Vieques',
    '/guides/what-to-wear-for-salsa-dancing-in-san-juan': 'What to Wear for Salsa in San Juan',
    '/guides/puerto-rico-salsa-history-five-minute-primer': 'Puerto Rico Salsa History',
    '/guides/surfing-in-puerto-rico-beginner-guide': 'Surfing in Puerto Rico for Beginners',
    '/guides/things-to-do-in-puerto-rico': 'Things to Do in Puerto Rico',
    '/partners': 'Partner with Casa Venturas',
  },
  es: {
    '/guides/vieques-vs-culebra-which-island-for-a-day-sail': 'Vieques o Culebra en un día',
    '/guides/what-to-wear-for-el-yunque-rainforest-hike': 'Qué llevar a El Yunque',
    '/guides/salsa-dancing-for-beginners-san-juan': 'Primera clase de salsa en San Juan',
    '/guides/puerto-rico-tour-passport-requirements': 'Pasaporte para Puerto Rico',
    '/guides/how-many-days-in-san-juan-puerto-rico': 'Cuántos días en Puerto Rico',
    '/guides/vieques-bioluminescent-bay-day-trip-or-overnight': 'Bahía bioluminiscente de Vieques',
    '/guides/catamaran-day-from-humacao-hour-by-hour': 'Catamarán de Humacao a Vieques',
    '/guides/snorkeling-vieques-what-you-actually-see': 'Snorkel en Vieques',
    '/guides/what-to-wear-for-salsa-dancing-in-san-juan': 'Qué llevar a la clase de salsa',
    '/guides/puerto-rico-salsa-history-five-minute-primer': 'Historia de la salsa en Puerto Rico',
    '/guides/surfing-in-puerto-rico-beginner-guide': 'Surf en Puerto Rico para principiantes',
    '/guides/things-to-do-in-puerto-rico': 'Cosas que hacer en Puerto Rico',
    '/el-yunque-tour-for-cruise-passengers': 'Tour El Yunque para pasajeros de crucero',
    '/partners': 'Sea socio de Casa Venturas',
  },
  fr: {
    '/guides/vieques-vs-culebra-which-island-for-a-day-sail': 'Vieques ou Culebra pour une journée',
    '/guides/what-to-wear-for-el-yunque-rainforest-hike': 'Quoi porter pour El Yunque',
    '/guides/salsa-dancing-for-beginners-san-juan': 'Premier cours de salsa à San Juan',
    '/guides/puerto-rico-tour-passport-requirements': 'Passeport pour Porto Rico',
    '/guides/how-many-days-in-san-juan-puerto-rico': 'Combien de jours à Porto Rico',
    '/guides/vieques-bioluminescent-bay-day-trip-or-overnight': 'Baie bioluminescente de Vieques',
    '/guides/catamaran-day-from-humacao-hour-by-hour': "Catamaran d'Humacao à Vieques",
    '/guides/snorkeling-vieques-what-you-actually-see': 'Snorkeling à Vieques',
    '/guides/what-to-wear-for-salsa-dancing-in-san-juan': 'Quoi porter pour la salsa à San Juan',
    '/guides/puerto-rico-salsa-history-five-minute-primer': 'Histoire de la salsa à Porto Rico',
    '/guides/surfing-in-puerto-rico-beginner-guide': 'Surf à Porto Rico pour débutants',
    '/guides/things-to-do-in-puerto-rico': 'Choses à faire à Porto Rico',
    '/el-yunque-tour-for-cruise-passengers': 'Excursion El Yunque pour passagers de croisière',
    '/el-yunque-tour-with-hotel-pickup-san-juan': 'Excursion El Yunque avec prise en charge à votre porte',
    '/partners': 'Devenir partenaire de Casa Venturas',
  },
}

export const TOUR_TITLE: Record<Locale, Record<'el-yunque' | 'catamaran' | 'salsa', string>> = {
  en: {
    'el-yunque': 'El Yunque Rainforest Tour San Juan',
    catamaran: 'Private Catamaran to Vieques',
    salsa: 'Sunset Salsa Lesson San Juan Rooftop',
  },
  es: {
    'el-yunque': 'Tour de El Yunque desde San Juan',
    catamaran: 'Catamarán privado a Vieques',
    salsa: 'Clase de salsa en azotea San Juan',
  },
  fr: {
    'el-yunque': "Tour d'El Yunque depuis San Juan",
    catamaran: 'Catamaran privé pour Vieques',
    salsa: 'Cours de salsa sur rooftop à San Juan',
  },
}

export function keywordFor(locale: Locale, path: string, fallback: string): string {
  return TITLE_OVERRIDES[locale][path] ?? fallback
}
