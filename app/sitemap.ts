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

  // Home is stored as "/". The <head> canonical and hreflang for EN home
  // are https://casaventuras.com with no trailing slash (Next strips it).
  // es/fr homes are /es and /fr, never /es/ or /fr/ (those 308).
  const pathFor = (locale: string, path: string) => {
    if (path === '/') {
      return locale === routing.defaultLocale ? base.replace(/\/$/, '') : `${base}/${locale}`
    }
    if (locale === routing.defaultLocale) return `${base}${path}`
    return `${base}/${locale}${path}`
  }

  // x-default is the EN URL, the same href the page <head> emits.
  const alternatesFor = (path: string) => ({
    'x-default': pathFor(routing.defaultLocale, path),
    ...Object.fromEntries(routing.locales.map(l => [l, pathFor(l, path)])),
  })

  // Routes with no CMS lastUpdated. Replaces the May 2026 placeholders.
  // 2026-12-08 is the static-cache deploy (origin/main 2875b38) that last
  // shipped home, contact, sms, and the tour routes. Tour copy in
  // tours.*.ts was revised 2026-12-05; this deploy date is later.
  const routeLastMod = new Date('2026-12-08')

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
    { path: '/', changeFrequency: 'weekly', priority: 1.0, lastModified: routeLastMod },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.7, lastModified: routeLastMod },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.2, lastModified: new Date(privacy.lastUpdated) },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.2, lastModified: new Date(terms.lastUpdated) },
    { path: '/sms', changeFrequency: 'yearly', priority: 0.2, lastModified: routeLastMod },
    { path: '/cookies', changeFrequency: 'yearly', priority: 0.2, lastModified: new Date(cookies.lastUpdated) },
    ...tours.map(t => ({
      path: `/tours/${t.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
      lastModified: routeLastMod,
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
