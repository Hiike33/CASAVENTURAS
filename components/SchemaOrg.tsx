import { siteConfig } from '@/lib/cms/data/site-config.en'
import type { Tour, FAQ, Guide, Article } from '@/lib/types/cms'
import type { Locale } from '@/i18n/routing'
import { buildOrganization, ORG_ID } from '@/lib/schema/organization.ts'
import LiveTourJsonLd from '@/components/LiveTourJsonLd'

// Maps i18n locale → schema.org BCP-47 language code. Puerto Rico uses es-PR
// (not es-ES) for geographic accuracy; FR visitors are primarily from France
// so fr-FR is the closest match.
const SCHEMA_LANG: Record<Locale, string> = {
  en: 'en-US',
  es: 'es-PR',
  fr: 'fr-FR',
}

type Props = {
  /** Current page locale — drives inLanguage on JSON-LD nodes that support it. */
  locale?: Locale
  /** When provided, emits a TouristTrip schema for this tour. */
  tour?: Tour
  /** Emit Person[] schema (GEO / E-E-A-T lever). */
  guides?: Guide[]
  /** Emit FAQPage schema (GEO P0 lever). */
  faqs?: FAQ[]
  /** Emit ItemList wrapping the provided tours (home page catalog view). */
  itemList?: Tour[]
  /** Emit WebSite + SearchAction schema; use ONCE at root (layout or home). */
  website?: boolean
  /** Emit a generic WebPage node for legal/informational pages. */
  webPage?: { path: string; name: string; dateModified?: string }
  /** Emit an Article node for /guides/[slug] TOFU editorial pages. */
  article?: { article: Article; path: string }
  /**
   * Homepage only (EN /, ES /es, FR /fr). Switches the main entity at
   * `#organization` to the reviewed graph. Every other page keeps the
   * previous organization node.
   */
  homepage?: boolean
}

const WEBSITE_ID = `${siteConfig.url}/#website`

function buildFaqPage(faqs: FAQ[], locale: Locale, tour?: Tour) {
  // @id makes the FAQPage node referenceable from other schema graphs
  // (e.g., a TouristTrip's mainEntityOfPage). On tour pages the @id is
  // anchored to the tour ; on the home page it lives at site root.
  const id = tour
    ? `${siteConfig.url}/tours/${tour.slug}#faq`
    : `${siteConfig.url}/#faq`
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': id,
    inLanguage: SCHEMA_LANG[locale],
    mainEntity: faqs.map(f => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  }
}

function buildGuidesGraph(guides: Guide[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': guides.map(g => ({
      '@type': 'Person',
      name: g.name,
      jobTitle: g.jobTitle,
      worksFor: { '@id': ORG_ID },
      ...(g.description && { description: g.description }),
    })),
  }
}

function buildItemList(tours: Tour[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${siteConfig.url}/#experiences`,
    name: 'Casa Venturas experiences',
    itemListElement: tours.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'TouristTrip',
        '@id': `${siteConfig.url}/tours/${t.slug}#tour`,
        name: t.name,
        url: `${siteConfig.url}/tours/${t.slug}`,
      },
    })),
  }
}

function buildWebSite(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteConfig.url}/#website`,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.tagline,
    inLanguage: SCHEMA_LANG[locale],
    publisher: { '@id': ORG_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteConfig.url}/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}

function buildWebPage(wp: { path: string; name: string; dateModified?: string }, locale: Locale) {
  const url = `${siteConfig.url}${wp.path}`
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: wp.name,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORG_ID },
    inLanguage: SCHEMA_LANG[locale],
    ...(wp.dateModified && { dateModified: wp.dateModified }),
  }
}

function buildArticle(article: Article, path: string, locale: Locale) {
  const url = `${siteConfig.url}${path}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: article.title,
    description: article.metaDescription,
    datePublished: article.lastUpdated,
    dateModified: article.lastUpdated,
    inLanguage: SCHEMA_LANG[locale],
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    mainEntityOfPage: url,
    url,
  }
}

function Script({ data }: { data: unknown }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  const props = { type: 'application/ld+json' as const, dangerouslySetInnerHTML: { __html: json } }
  return <script {...props} />
}

export default function SchemaOrg({ locale = 'en', tour, guides, faqs, itemList, website, webPage, article, homepage }: Props) {
  return (
    <>
      {tour ? (
        <LiveTourJsonLd tour={tour} locale={locale} />
      ) : (
        <Script data={{ '@context': 'https://schema.org', ...buildOrganization({ homepage }) }} />
      )}
      {website && <Script data={buildWebSite(locale)} />}
      {webPage && <Script data={buildWebPage(webPage, locale)} />}
      {faqs && faqs.length > 0 && <Script data={buildFaqPage(faqs, locale, tour)} />}
      {guides && guides.length > 0 && <Script data={buildGuidesGraph(guides)} />}
      {itemList && itemList.length > 0 && <Script data={buildItemList(itemList)} />}
      {article && <Script data={buildArticle(article.article, article.path, locale)} />}
    </>
  )
}
