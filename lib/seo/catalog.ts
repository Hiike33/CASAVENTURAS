import type { Metadata } from 'next'
import { routing, type Locale } from '../../i18n/routing.ts'
import { withResolvedSeoPrice } from '../bokun/display-price.ts'
import { articles as articlesEn } from '../cms/data/articles.en.ts'
import { articles as articlesEs } from '../cms/data/articles.es.ts'
import { articles as articlesFr } from '../cms/data/articles.fr.ts'
import { geoBundle } from '../cms/data/geo-pages.ts'
import { privacy as privacyEn, terms as termsEn, cookies as cookiesEn } from '../cms/data/legal.en.ts'
import { privacy as privacyEs, terms as termsEs, cookies as cookiesEs } from '../cms/data/legal.es.ts'
import { privacy as privacyFr, terms as termsFr, cookies as cookiesFr } from '../cms/data/legal.fr.ts'
import { siteConfig as siteEn } from '../cms/data/site-config.en.ts'
import { siteConfig as siteEs } from '../cms/data/site-config.es.ts'
import { siteConfig as siteFr } from '../cms/data/site-config.fr.ts'
import { snapshotPricedTours } from '../cms/data/snapshot-price.ts'
import { tours as toursEn } from '../cms/data/tours.en.ts'
import { tours as toursEs } from '../cms/data/tours.es.ts'
import { tours as toursFr } from '../cms/data/tours.fr.ts'
import { GEO_SLUGS, geoPath } from '../geo/paths.ts'
import { withGeoVars } from '../geo/tokens.ts'
import enMsg from '../../messages/en.json' with { type: 'json' }
import esMsg from '../../messages/es.json' with { type: 'json' }
import frMsg from '../../messages/fr.json' with { type: 'json' }
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from './metadata.ts'
import { SMS_META } from './sms-meta.ts'
import { TOUR_TITLE, keywordFor } from './titles.ts'

export type IndexedPage = {
  locale: Locale
  /** Public path, locale prefix included. EN home is `/`. */
  path: string
  /** Path without a locale prefix, always starting with `/`. */
  unprefixed: string
  metadata: Metadata
}

const ARTICLES = { en: articlesEn, es: articlesEs, fr: articlesFr }
const SITES = { en: siteEn, es: siteEs, fr: siteFr }
const MESSAGES = { en: enMsg, es: esMsg, fr: frMsg }
const LEGAL = {
  en: { privacy: privacyEn, terms: termsEn, cookies: cookiesEn },
  es: { privacy: privacyEs, terms: termsEs, cookies: cookiesEs },
  fr: { privacy: privacyFr, terms: termsFr, cookies: cookiesFr },
}
const TOURS = { en: toursEn, es: toursEs, fr: toursFr }

function publicPath(locale: Locale, unprefixed: string): string {
  if (locale === routing.defaultLocale) return unprefixed
  if (unprefixed === '/') return `/${locale}`
  return `/${locale}${unprefixed}`
}

function contactDescription(locale: Locale): string {
  const site = SITES[locale]
  const eyebrow = MESSAGES[locale].ContactPage.eyebrow
  return `${eyebrow} Casa Venturas. ${site.email} · ${site.phone}. ${site.location}. ${site.hours}.`
}

/**
 * The metadata every sitemap URL renders. Pages call `pageMetadata` with
 * the same inputs this walks, so a missing tag fails here at test time.
 */
export function indexableMetadata(): IndexedPage[] {
  const pages: IndexedPage[] = []
  const push = (locale: Locale, unprefixed: string, metadata: Metadata) => {
    pages.push({ locale, unprefixed, path: publicPath(locale, unprefixed), metadata })
  }

  for (const locale of routing.locales) {
    const site = SITES[locale]
    push(locale, '/', pageMetadata({
      locale,
      path: '/',
      title: HOME_TITLE[locale],
      description: HOME_DESCRIPTION[locale],
      baseUrl: site.url,
    }))

    const messages = MESSAGES[locale]
    push(locale, '/contact', pageMetadata({
      locale,
      path: '/contact',
      title: messages.ContactPage.eyebrow,
      description: contactDescription(locale),
      baseUrl: site.url,
    }))

    for (const slug of ['privacy', 'terms', 'cookies'] as const) {
      push(locale, `/${slug}`, pageMetadata({
        locale,
        path: `/${slug}`,
        title: messages.Legal[slug].title,
        description: LEGAL[locale][slug].metaDescription,
        baseUrl: site.url,
      }))
    }

    push(locale, '/sms', pageMetadata({
      locale,
      path: '/sms',
      title: SMS_META[locale].title,
      description: SMS_META[locale].description,
      baseUrl: site.url,
    }))

    const priced = snapshotPricedTours(TOURS[locale]).map(tour => withResolvedSeoPrice(tour, locale))
    for (const slug of ['el-yunque', 'catamaran', 'salsa'] as const) {
      const tour = priced.find(item => item.slug === slug)
      if (!tour) throw new Error(`missing tour ${locale}/${slug}`)
      push(locale, `/tours/${slug}`, pageMetadata({
        locale,
        path: `/tours/${slug}`,
        title: TOUR_TITLE[locale][slug],
        description: tour.seoDescription ?? tour.description,
        baseUrl: site.url,
      }))
    }

    push(locale, '/guides', pageMetadata({
      locale,
      path: '/guides',
      title: messages.Guides.indexTitle,
      description: messages.Guides.indexDescription,
      baseUrl: site.url,
    }))

    const yunque = priced.find(item => item.slug === 'el-yunque')
    for (const slug of GEO_SLUGS) {
      const raw = geoBundle(locale).pages.find(item => item.slug === slug)
      if (!raw) throw new Error(`missing geo ${locale}/${slug}`)
      const filled = withGeoVars(raw, {
        price: yunque?.price,
        email: site.email,
        phone: site.phone,
      })
      const path = geoPath(slug)
      push(locale, path, pageMetadata({
        locale,
        path,
        title: keywordFor(locale, path, filled.title),
        description: filled.meta,
        baseUrl: site.url,
      }))
    }

    for (const article of ARTICLES[locale]) {
      const path = `/guides/${article.slug}`
      push(locale, path, pageMetadata({
        locale,
        path,
        title: keywordFor(locale, path, article.title),
        description: article.metaDescription,
        type: 'article',
        baseUrl: site.url,
      }))
    }
  }

  return pages
}
