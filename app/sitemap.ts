import type { MetadataRoute } from 'next'
import { articles } from '../lib/cms/data/articles.en.ts'
import { privacy, terms, cookies } from '../lib/cms/data/legal.en.ts'
import { siteConfig } from '../lib/cms/data/site-config.en.ts'
import { tours } from '../lib/cms/data/tours.en.ts'
import { GEO_LASTMOD, GEO_SLUGS } from '../lib/geo/paths.ts'
import { routing } from '../i18n/routing.ts'

// Multilingual sitemap. Each URL is emitted once per locale with an
// `alternates.languages` block so Google understands the three versions
// are translations of the same content, not duplicates. The default
// locale (EN) keeps the bare URL without a prefix.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url

  // Home is stored as "/". For es/fr, `${base}/${locale}${path}` would emit
  // https://casaventuras.com/es/ and /fr/, which 308 to the no-slash URLs.
  // trailingSlash stays false; only this empty home suffix is dropped.
  const pathFor = (locale: string, path: string) => {
    if (locale === routing.defaultLocale) return `${base}${path}`
    if (path === '/') return `${base}/${locale}`
    return `${base}/${locale}${path}`
  }

  const alternatesFor = (path: string) =>
    Object.fromEntries(routing.locales.map(l => [l, pathFor(l, path)]))

  // Derive the guides index date from the most recently updated article so
  // the index lastModified stays current without a separate field.
  const latestArticle = articles.reduce(
    (max, a) => (a.lastUpdated > max ? a.lastUpdated : max),
    articles[0]?.lastUpdated ?? '2026-05-01',
  )

  const paths: Array<{
    path: string
    changeFrequency: 'weekly' | 'monthly' | 'yearly'
    priority: number
    lastModified: Date
  }> = [
    { path: '/', changeFrequency: 'weekly', priority: 1.0, lastModified: new Date('2026-05-30') },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.7, lastModified: new Date('2026-05-29') },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.2, lastModified: new Date(privacy.lastUpdated) },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.2, lastModified: new Date(terms.lastUpdated) },
    { path: '/sms', changeFrequency: 'yearly', priority: 0.2, lastModified: new Date('2026-05-29') },
    { path: '/cookies', changeFrequency: 'yearly', priority: 0.2, lastModified: new Date(cookies.lastUpdated) },
    ...tours.map(t => ({
      path: `/tours/${t.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
      lastModified: new Date('2026-05-27'),
    })),
    { path: '/guides', changeFrequency: 'monthly', priority: 0.6, lastModified: new Date(latestArticle) },
    ...GEO_SLUGS.map(slug => ({
      path: `/${slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      lastModified: new Date(GEO_LASTMOD),
    })),
    ...articles.map(a => ({
      path: `/guides/${a.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      lastModified: new Date(a.lastUpdated),
    })),
  ]

  return routing.locales.flatMap(locale =>
    paths.map(({ path, changeFrequency, priority, lastModified }) => ({
      url: pathFor(locale, path),
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages: alternatesFor(path) },
    })),
  )
}
