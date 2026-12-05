const SCHEMA_LANG = {
  en: 'en-US',
  es: 'es-PR',
  fr: 'fr-FR',
} as const

export type GeoFaqLocale = keyof typeof SCHEMA_LANG

export function buildGeoFaqPage(opts: {
  pageUrl: string
  locale: GeoFaqLocale
  faqs: ReadonlyArray<{ question: string; answer: string }>
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${opts.pageUrl}#faq`,
    inLanguage: SCHEMA_LANG[opts.locale],
    mainEntity: opts.faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  }
}
