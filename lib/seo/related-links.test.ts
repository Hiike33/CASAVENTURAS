import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { articles as articlesEn } from '../cms/data/articles.en.ts'
import { articles as articlesEs } from '../cms/data/articles.es.ts'
import { articles as articlesFr } from '../cms/data/articles.fr.ts'
import {
  guideIndexHrefs,
  helpfulForTour,
  localizedPath,
  relatedForGuide,
  topicsForSlug,
} from './related-links.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

test('localized paths keep English unprefixed and prefix es and fr', () => {
  assert.equal(localizedPath('en', '/guides/a'), '/guides/a')
  assert.equal(localizedPath('es', '/guides/a'), '/es/guides/a')
  assert.equal(localizedPath('fr', '/tours/salsa'), '/fr/tours/salsa')
})

test('every locale has the same guide slugs and the index links each one', () => {
  const slugs = articlesEn.map(article => article.slug)
  assert.deepEqual(articlesEs.map(article => article.slug), slugs)
  assert.deepEqual(articlesFr.map(article => article.slug), slugs)
  for (const locale of ['en', 'es', 'fr'] as const) {
    const links = guideIndexHrefs(locale)
    assert.deepEqual(links.map(link => link.href), slugs.map(slug => localizedPath(locale, `/guides/${slug}`)))
    assert.deepEqual(links.map(link => link.label), (locale === 'en' ? articlesEn : locale === 'es' ? articlesEs : articlesFr).map(article => article.title))
  }
  const index = readFileSync(resolve(root, 'app/[locale]/guides/page.tsx'), 'utf8')
  const card = readFileSync(resolve(root, 'components/ArticleCard.tsx'), 'utf8')
  assert.match(index, /articles\.map/)
  assert.match(card, /\/guides\/\$\{article\.slug\}/)
  assert.doesNotMatch(card, /nofollow/)
})

test('related guides are three other same-locale guides plus the relevant tour', () => {
  const related = relatedForGuide('en', 'when-is-the-best-time-to-visit-el-yunque')
  assert.deepEqual(related.guides.map(link => link.href), [
    '/guides/what-to-wear-for-el-yunque-rainforest-hike',
    '/guides/best-time-of-year-to-visit-puerto-rico',
    '/guides/things-to-do-in-puerto-rico',
  ])
  assert.equal(related.tour?.href, '/tours/el-yunque')
  for (const link of related.guides) {
    assert.ok(topicsForSlug(link.href.replace('/guides/', '')).includes('el-yunque'))
  }

  const es = relatedForGuide('es', 'salsa-dancing-for-beginners-san-juan')
  assert.equal(es.guides.length, 3)
  assert.ok(es.guides.every(link => link.href.startsWith('/es/guides/')))
  assert.equal(es.tour?.href, '/es/tours/salsa')
  assert.equal(es.guides[0].label, articlesEs.find(article => article.slug === 'best-salsa-bars-in-san-juan-after-your-first-lesson')?.title)
})

test('a general guide still links three other guides and its closest tour', () => {
  const related = relatedForGuide('fr', 'puerto-rico-tour-passport-requirements')
  assert.equal(related.guides.length, 3)
  assert.ok(related.guides.every(link => !link.href.endsWith('/puerto-rico-tour-passport-requirements')))
  assert.equal(related.tour?.href, '/fr/tours/el-yunque')
})

test('each tour links three guides on the same topic', () => {
  assert.deepEqual(helpfulForTour('en', 'el-yunque').map(link => link.href), [
    '/guides/what-to-wear-for-el-yunque-rainforest-hike',
    '/guides/when-is-the-best-time-to-visit-el-yunque',
    '/guides/best-time-of-year-to-visit-puerto-rico',
  ])
  assert.deepEqual(helpfulForTour('es', 'catamaran').map(link => link.href), [
    '/es/guides/catamaran-day-from-humacao-hour-by-hour',
    '/es/guides/snorkeling-vieques-what-you-actually-see',
    '/es/guides/vieques-bioluminescent-bay-day-trip-or-overnight',
  ])
  assert.deepEqual(helpfulForTour('fr', 'salsa').map(link => link.href), [
    '/fr/guides/best-salsa-bars-in-san-juan-after-your-first-lesson',
    '/fr/guides/puerto-rico-salsa-history-five-minute-primer',
    '/fr/guides/salsa-dancing-for-beginners-san-juan',
  ])
})

test('new guide blocks are normal anchors without nofollow', () => {
  const source = readFileSync(resolve(root, 'components/GuideLinks.tsx'), 'utf8')
  assert.match(source, /<a/)
  assert.match(source, /href=\{link\.href\}/)
  assert.doesNotMatch(source, /nofollow/)
  assert.doesNotMatch(source, /next\/link/)
})
