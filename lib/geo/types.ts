import type { GeoSlug } from './paths.ts'

export type GeoTextLink = { href: string; label: string }

export type GeoSection =
  | { kind: 'steps'; heading: string; items: string[] }
  | { kind: 'bullets'; heading: string; items: string[] }
  | { kind: 'prose'; heading: string; body: string; link?: GeoTextLink }
  | { kind: 'table'; columns: string[]; rows: string[][] }

export type GeoFaq = {
  id: string
  question: string
  answer: string
}

/** tour: book link. tour-whatsapp: book link plus WhatsApp. partner: email + WhatsApp. */
export type GeoCta = 'tour' | 'tour-whatsapp' | 'partner'

export type GeoPageContent = {
  slug: GeoSlug
  title: string
  meta: string
  h1: string
  eyebrow: string
  intro: string
  sections: GeoSection[]
  faqs: GeoFaq[]
  cta: GeoCta
  ctaLabel: string
}

export type GeoLocaleBundle = {
  homeLabel: string
  faqHeading: string
  pages: GeoPageContent[]
}

export type GeoVars = {
  /** Live El Yunque amount. Omitted or invalid becomes "see live prices", never a snapshot number. */
  price?: number
  email: string
  phone: string
  locale?: string
}
