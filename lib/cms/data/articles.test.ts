import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { articles as articlesEn } from './articles.en.ts'
import { articles as articlesEs } from './articles.es.ts'
import { articles as articlesFr } from './articles.fr.ts'

const publicDir = join(dirname(fileURLToPath(import.meta.url)), '../../../public')

// i18n parity: slug set must match across locales so hreflang alternates
// line up 1-to-1 on /guides/[slug]. A missing slug in ES/FR silently drops
// the alternate and hurts SEO.
test('articles.{en,es,fr}.ts share the same slug set and order', () => {
  const slugs = (arr: typeof articlesEn) => arr.map(a => a.slug)
  assert.deepEqual(slugs(articlesEs), slugs(articlesEn), 'ES slugs diverge from EN')
  assert.deepEqual(slugs(articlesFr), slugs(articlesEn), 'FR slugs diverge from EN')
})

// Titles must be translated (ES/FR must differ from EN). Catches a
// forgotten copy-paste.
test('articles titles are translated (ES and FR differ from EN)', () => {
  for (let i = 0; i < articlesEn.length; i++) {
    assert.notEqual(articlesEs[i].title, articlesEn[i].title, `${articlesEn[i].slug}: ES title still EN`)
    assert.notEqual(articlesFr[i].title, articlesEn[i].title, `${articlesEn[i].slug}: FR title still EN`)
  }
})

// Body block count must match — if EN has 10 blocks and FR has 8, a
// translation was dropped. Same count keeps structure parity.
test('articles have same body block count across locales', () => {
  for (let i = 0; i < articlesEn.length; i++) {
    assert.equal(
      articlesEs[i].body.length,
      articlesEn[i].body.length,
      `${articlesEn[i].slug}: ES body block count differs`,
    )
    assert.equal(
      articlesFr[i].body.length,
      articlesEn[i].body.length,
      `${articlesEn[i].slug}: FR body block count differs`,
    )
  }
})

// relatedTourSlug must be a valid tour slug or undefined. Catches typos.
test('articles relatedTourSlug is a known tour or undefined', () => {
  const validSlugs = new Set(['el-yunque', 'catamaran', 'salsa', undefined])
  for (const article of articlesEn) {
    assert.ok(
      validSlugs.has(article.relatedTourSlug),
      `${article.slug}: unknown relatedTourSlug "${article.relatedTourSlug}"`,
    )
  }
})

test('how-many-days guide states the El Yunque tour as 4–5 hours', () => {
  const slug = 'how-many-days-in-san-juan-puerto-rico'
  const body = (list: typeof articlesEn) => {
    const article = list.find(a => a.slug === slug)
    assert.ok(article, slug)
    return JSON.stringify(article.body)
  }
  const en = body(articlesEn)
  const es = body(articlesEs)
  const fr = body(articlesFr)
  assert.match(en, /4 to 5 hours including hotel pickup/)
  assert.match(es, /de 4 a 5 horas/)
  assert.match(fr, /4 à 5 heures/)
  assert.doesNotMatch(en, /8 AM, back by 4 PM/)
  assert.doesNotMatch(es, /recogemos a las 8:00, regreso a las 16:00/)
  assert.doesNotMatch(fr, /récupérons à 8 h, retour à 16 h/)
})

// metaDescription length enforced: 100-170 chars keeps Google from
// truncating the SERP snippet.
test('articles metaDescription is within SEO length bounds (100-170 chars)', () => {
  for (const arr of [articlesEn, articlesEs, articlesFr]) {
    for (const article of arr) {
      const len = article.metaDescription.length
      assert.ok(
        len >= 100 && len <= 170,
        `${article.slug}: metaDescription length ${len} out of [100,170]`,
      )
    }
  }
})

// Guide heroes are rendered as <img> on /guides and /guides/[slug]. A path
// that is not a file under public/ becomes a 404 on the live site.
test('every article heroImage is the same across locales and exists in public/', () => {
  for (let i = 0; i < articlesEn.length; i++) {
    const hero = articlesEn[i].heroImage
    assert.equal(typeof hero, 'string', `${articlesEn[i].slug}: heroImage missing`)
    assert.ok(hero?.startsWith('/images/'), `${articlesEn[i].slug}: heroImage must be a site path`)
    assert.equal(articlesEs[i].heroImage, hero, `${articlesEn[i].slug}: ES heroImage differs`)
    assert.equal(articlesFr[i].heroImage, hero, `${articlesEn[i].slug}: FR heroImage differs`)
    assert.equal(
      existsSync(join(publicDir, hero!.slice(1))),
      true,
      `${articlesEn[i].slug}: missing file public${hero}`,
    )
  }
})
