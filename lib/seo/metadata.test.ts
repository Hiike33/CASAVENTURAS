import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Metadata } from 'next'
import { routing } from '../../i18n/routing.ts'
import { withResolvedSeoPrice } from '../bokun/display-price.ts'
import { snapshotPricedTours } from '../cms/data/snapshot-price.ts'
import { tours as toursEn } from '../cms/data/tours.en.ts'
import { tours as toursEs } from '../cms/data/tours.es.ts'
import { tours as toursFr } from '../cms/data/tours.fr.ts'
import { indexableMetadata } from './catalog.ts'
import {
  DEFAULT_SITE_URL,
  DESCRIPTION_LIMIT,
  HOME_DESCRIPTION,
  OG_IMAGE_PATH,
  OG_LOCALE,
  SITE_NAME,
  TITLE_LIMIT,
} from './metadata.ts'

const project = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const PAGE_SOURCES = [
  'app/[locale]/layout.tsx',
  'app/[locale]/page.tsx',
  'app/[locale]/contact/page.tsx',
  'app/[locale]/privacy/page.tsx',
  'app/[locale]/terms/page.tsx',
  'app/[locale]/cookies/page.tsx',
  'app/[locale]/sms/page.tsx',
  'app/[locale]/guides/page.tsx',
  'app/[locale]/guides/[slug]/page.tsx',
  'app/[locale]/tours/el-yunque/page.tsx',
  'app/[locale]/tours/catamaran/page.tsx',
  'app/[locale]/tours/salsa/page.tsx',
  'components/GeoLanding.tsx',
]

/** Pages whose descriptions were rewritten into the 140–160 band. */
const REWRITTEN = new Set([
  'en:/',
  'es:/',
  'fr:/',
  'en:/cookies',
  'es:/cookies',
  'fr:/cookies',
  'fr:/terms',
  'fr:/sms',
  'fr:/tours/catamaran',
  'en:/guides/surfing-in-puerto-rico-beginner-guide',
  'es:/guides/puerto-rico-tour-passport-requirements',
  'es:/guides/vieques-bioluminescent-bay-day-trip-or-overnight',
  'es:/guides/things-to-do-in-puerto-rico',
  'fr:/guides/things-to-do-in-puerto-rico',
])

function documentTitle(metadata: Metadata): string {
  const title = metadata.title
  assert.ok(title && typeof title === 'object' && 'absolute' in title)
  assert.equal(typeof title.absolute, 'string')
  return title.absolute
}

function ogImage(metadata: Metadata): { url: string; width?: number; height?: number } {
  const images = metadata.openGraph?.images
  assert.ok(Array.isArray(images) && images.length > 0)
  const image = images[0]
  assert.ok(image && typeof image === 'object')
  assert.equal(typeof image.url, 'string')
  return { url: image.url, width: image.width, height: image.height }
}

test('every indexable page has a short title, a short description, and complete Open Graph', () => {
  const pages = indexableMetadata()
  assert.equal(pages.length, 90)
  const seen = new Set<string>()

  for (const page of pages) {
    const key = `${page.locale}:${page.unprefixed}`
    assert.equal(seen.has(key), false, `duplicate ${key}`)
    seen.add(key)

    const title = documentTitle(page.metadata)
    const description = page.metadata.description
    assert.equal(typeof description, 'string')
    assert.ok(
      title.length > 0 && title.length <= TITLE_LIMIT,
      `${page.path} title is ${title.length}: ${title}`,
    )
    assert.ok(
      description.length > 0 && description.length <= DESCRIPTION_LIMIT,
      `${page.path} description is ${description.length}: ${description}`,
    )
    if (REWRITTEN.has(key)) {
      assert.ok(
        description.length >= 140 && description.length <= DESCRIPTION_LIMIT,
        `${page.path} rewritten description is ${description.length}, expected 140–160`,
      )
    }

    const og = page.metadata.openGraph
    assert.ok(og, `${page.path} missing openGraph`)
    const canonical = String(page.metadata.alternates?.canonical)
    assert.equal(og.title, title, `${page.path} og:title`)
    assert.equal(og.description, description, `${page.path} og:description`)
    assert.equal(og.url, canonical, `${page.path} og:url !== canonical`)
    assert.equal(canonical, `${DEFAULT_SITE_URL}${page.path === '/' ? '/' : page.path}`)
    assert.equal(og.siteName, SITE_NAME)
    assert.equal(og.locale, OG_LOCALE[page.locale])
    const expectedLocales = routing.locales
      .filter(locale => locale !== page.locale)
      .map(locale => OG_LOCALE[locale])
    assert.deepEqual([...(og.alternateLocale ?? [])], expectedLocales, `${page.path} og:locale:alternate`)
    assert.equal(
      og.type,
      page.unprefixed.startsWith('/guides/') ? 'article' : 'website',
      `${page.path} og:type`,
    )

    const image = ogImage(page.metadata)
    assert.equal(image.url, `${DEFAULT_SITE_URL}${OG_IMAGE_PATH}`)
    assert.equal(image.width, 1200)
    assert.equal(image.height, 630)
    assert.equal(page.metadata.twitter?.card, 'summary_large_image')
    assert.equal(page.metadata.twitter?.title, title)
    assert.equal(page.metadata.twitter?.images?.[0], image.url)

    if (page.locale === 'fr' && REWRITTEN.has(key)) {
      assert.equal(description.includes('—'), false, `${page.path} description uses an em dash`)
      assert.equal(description.includes('–'), false, `${page.path} description uses an en dash`)
    }
  }
})

test('homepage descriptions keep door-to-door wording and no hardcoded price', () => {
  assert.match(HOME_DESCRIPTION.en.split('.')[0], /door-to-door pickup/)
  assert.match(HOME_DESCRIPTION.es.split('.')[0], /recogida puerta a puerta/)
  assert.match(HOME_DESCRIPTION.fr.split('.')[0], /prise en charge à votre porte/)
  for (const description of Object.values(HOME_DESCRIPTION)) {
    assert.doesNotMatch(description, /\$\d/)
    assert.equal(description.includes('{price}'), false)
    assert.ok(description.length >= 140 && description.length <= DESCRIPTION_LIMIT)
  }
})

test('tour meta descriptions stay within 160 after the Bokun price is filled or hidden', () => {
  const lists = { en: toursEn, es: toursEs, fr: toursFr }
  for (const locale of routing.locales) {
    const priced = snapshotPricedTours(lists[locale])
    for (const tour of priced) {
      for (const suppressed of [false, true]) {
        const resolved = withResolvedSeoPrice({ ...tour, priceSuppressed: suppressed }, locale)
        const description = resolved.seoDescription ?? ''
        assert.ok(
          description.length <= DESCRIPTION_LIMIT,
          `${locale} ${tour.slug} suppressed=${suppressed} description is ${description.length}`,
        )
        assert.equal(description.includes('{price}'), false, `${locale} ${tour.slug} left a price token`)
      }
    }
  }
})

test('indexable pages build Open Graph only through the shared helper', () => {
  for (const file of PAGE_SOURCES) {
    const src = readFileSync(resolve(project, file), 'utf8')
    assert.match(src, /pageMetadata\(/, `${file} does not call pageMetadata`)
    assert.doesNotMatch(src, /openGraph\s*:/, `${file} sets openGraph outside the helper`)
  }
})
