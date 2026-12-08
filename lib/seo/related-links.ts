import { articles as articlesEn } from '../cms/data/articles.en.ts'
import { articles as articlesEs } from '../cms/data/articles.es.ts'
import { articles as articlesFr } from '../cms/data/articles.fr.ts'
import { tours as toursEn } from '../cms/data/tours.en.ts'
import { tours as toursEs } from '../cms/data/tours.es.ts'
import { tours as toursFr } from '../cms/data/tours.fr.ts'
import { routing, type Locale } from '../../i18n/routing.ts'

export const GUIDE_TOPICS = ['el-yunque', 'cruise', 'beaches', 'vieques', 'san-juan'] as const
export type GuideTopic = (typeof GUIDE_TOPICS)[number]

const ARTICLES: Record<Locale, ReadonlyArray<{ slug: string; title: string; relatedTourSlug?: string }>> = {
  en: articlesEn,
  es: articlesEs,
  fr: articlesFr,
}

const TOURS: Record<Locale, ReadonlyArray<{ slug: string; name: string }>> = {
  en: toursEn,
  es: toursEs,
  fr: toursFr,
}

// Slugs are shared across locales. Topics come from the subject of the guide,
// not from a CMS field. Broad primers rank below a guide that is only about
// the shared topic.
const TOPICS_BY_SLUG: Record<string, readonly GuideTopic[]> = {
  'vieques-vs-culebra-which-island-for-a-day-sail': ['vieques', 'beaches'],
  'when-is-the-best-time-to-visit-el-yunque': ['el-yunque'],
  'what-to-wear-for-el-yunque-rainforest-hike': ['el-yunque'],
  'salsa-dancing-for-beginners-san-juan': ['san-juan'],
  'puerto-rico-tour-passport-requirements': ['cruise', 'san-juan'],
  'best-time-of-year-to-visit-puerto-rico': ['el-yunque', 'beaches', 'san-juan'],
  'how-many-days-in-san-juan-puerto-rico': ['san-juan'],
  'vieques-bioluminescent-bay-day-trip-or-overnight': ['vieques', 'beaches'],
  'catamaran-day-from-humacao-hour-by-hour': ['vieques', 'beaches'],
  'snorkeling-vieques-what-you-actually-see': ['vieques', 'beaches'],
  'best-salsa-bars-in-san-juan-after-your-first-lesson': ['san-juan'],
  'what-to-wear-for-salsa-dancing-in-san-juan': ['san-juan'],
  'puerto-rico-salsa-history-five-minute-primer': ['san-juan'],
  'surfing-in-puerto-rico-beginner-guide': ['beaches'],
  'things-to-do-in-puerto-rico': ['el-yunque', 'vieques', 'beaches', 'san-juan'],
}

const BROAD_SLUGS = new Set([
  'things-to-do-in-puerto-rico',
  'best-time-of-year-to-visit-puerto-rico',
  'puerto-rico-tour-passport-requirements',
  'how-many-days-in-san-juan-puerto-rico',
])

const TOUR_TOPICS: Record<string, readonly GuideTopic[]> = {
  'el-yunque': ['el-yunque'],
  catamaran: ['vieques', 'beaches'],
  salsa: ['san-juan'],
}

const TOPIC_TOUR: Record<GuideTopic, string> = {
  'el-yunque': 'el-yunque',
  cruise: 'el-yunque',
  beaches: 'catamaran',
  vieques: 'catamaran',
  'san-juan': 'salsa',
}

export type ContentLink = { href: string; label: string }

export function topicsForSlug(slug: string): readonly GuideTopic[] {
  return TOPICS_BY_SLUG[slug] ?? []
}

export function localizedPath(locale: Locale, path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  if (locale === routing.defaultLocale) return normalized
  return `/${locale}${normalized}`
}

function score(slug: string, wanted: readonly GuideTopic[]): number {
  const topics = topicsForSlug(slug)
  const overlap = topics.filter(topic => wanted.includes(topic)).length
  if (overlap === 0) return 0
  const extra = topics.length - overlap
  const broad = BROAD_SLUGS.has(slug) ? 3 : 0
  return overlap * 10 - extra - broad
}

export function pickGuideSlugs(wanted: readonly GuideTopic[], exclude: string, limit = 3): string[] {
  const slugs = ARTICLES.en.map(article => article.slug).filter(slug => slug !== exclude)
  return slugs
    .map(slug => ({ slug, score: score(slug, wanted) }))
    .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug))
    .slice(0, limit)
    .map(item => item.slug)
}

export function tourSlugForGuide(slug: string, relatedTourSlug?: string): string {
  if (relatedTourSlug && TOURS.en.some(tour => tour.slug === relatedTourSlug)) return relatedTourSlug
  const topics = topicsForSlug(slug)
  for (const topic of ['vieques', 'el-yunque', 'cruise', 'beaches', 'san-juan'] as const) {
    if (topics.includes(topic)) return TOPIC_TOUR[topic]
  }
  return 'el-yunque'
}

function guideLink(locale: Locale, slug: string): ContentLink | undefined {
  const article = ARTICLES[locale].find(item => item.slug === slug)
  if (!article) return undefined
  return { href: localizedPath(locale, `/guides/${slug}`), label: article.title }
}

function tourLink(locale: Locale, slug: string): ContentLink | undefined {
  const tour = TOURS[locale].find(item => item.slug === slug)
  if (!tour) return undefined
  return { href: localizedPath(locale, `/tours/${slug}`), label: tour.name }
}

export function relatedForGuide(locale: Locale, slug: string): { guides: ContentLink[]; tour: ContentLink | undefined } {
  const article = ARTICLES[locale].find(item => item.slug === slug) ?? ARTICLES.en.find(item => item.slug === slug)
  const guides = pickGuideSlugs(topicsForSlug(slug), slug)
    .map(item => guideLink(locale, item))
    .filter((item): item is ContentLink => Boolean(item))
  const tour = tourLink(locale, tourSlugForGuide(slug, article?.relatedTourSlug))
  return { guides, tour }
}

export function helpfulForTour(locale: Locale, tourSlug: string): ContentLink[] {
  const wanted = TOUR_TOPICS[tourSlug] ?? []
  return pickGuideSlugs(wanted, '', 3)
    .map(slug => guideLink(locale, slug))
    .filter((item): item is ContentLink => Boolean(item))
}

export function guideIndexHrefs(locale: Locale): ContentLink[] {
  return ARTICLES[locale].map(article => ({
    href: localizedPath(locale, `/guides/${article.slug}`),
    label: article.title,
  }))
}
