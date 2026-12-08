import type { MetadataRoute } from 'next'
import { tours } from '../lib/cms/data/tours.en.ts'
import { siteConfig } from '../lib/cms/data/site-config.en.ts'
import { articles } from '../lib/cms/data/articles.en.ts'
import { privacy, terms, cookies } from '../lib/cms/data/legal.en.ts'
import { routing } from '../i18n/routing.ts'
import { GEO_LASTMOD, GEO_SLUGS } from '../lib/geo/paths.ts'

// Multilingual sitemap. Each URL is emitted once per locale with an
// `alternates.languages` block so Google understands the three versions
// are translations of the same content, not duplicates. The default
// locale (EN) keeps the bare URL without a prefix.
//
// Locale homepages are https://casaventuras.com, /es, and /fr with no
// trailing slash. /es/ and /fr/ 308 to the no-slash URL, so a slash in
// <loc> or hreflang is a redirect in the sitemap. The set matches the
// rendered <link rel="alternate" hreflang> tags: one href per language
// plus x-default. Next strips a trailing slash on the root path when it
// renders those tags (origin, not origin + "/").

export function absoluteLocaleUrl(locale: string, path: string, base = siteConfig.url.replace(/\/$/, '')): string {
  const normalized = path === '/' ? '' : path
  if (locale === routing.defaultLocale) {
    return normalized ? `${base}${normalized}` : base
  }
  return `${base}/${locale}${normalized}`
}

export function hreflangLinks(path: string, base = siteConfig.url.replace(/\/$/, '')): Array<{ hreflang: string; href: string }> {
  return [
    { hreflang: 'x-default', href: absoluteLocaleUrl(routing.defaultLocale, path, base) },
    ...routing.locales.map(locale => ({
      hreflang: locale,
      href: absoluteLocaleUrl(locale, path, base),
    })),
  ]
}

export function buildSitemap(): MetadataRoute.Sitemap {
  const alternatesFor = (path: string) =>
    Object.fromEntries(hreflangLinks(path).map(link => [link.hreflang, link.href]))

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
      url: absoluteLocaleUrl(locale, path),
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages: alternatesFor(path) },
    })),
  )
}

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap()
}
