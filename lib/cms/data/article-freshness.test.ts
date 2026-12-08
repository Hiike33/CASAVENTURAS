import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { articles as articlesEn } from './articles.en.ts'
import { articles as articlesEs } from './articles.es.ts'
import { articles as articlesFr } from './articles.fr.ts'
import { articleContentHash, freshnessMismatches, type FreshnessSnapshot } from './article-freshness.ts'

const snapshotPath = join(dirname(fileURLToPath(import.meta.url)), 'article-freshness.json')
const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8')) as FreshnessSnapshot

const locales = [
  { locale: 'en', articles: articlesEn },
  { locale: 'es', articles: articlesEs },
  { locale: 'fr', articles: articlesFr },
] as const

function listed() {
  return locales.flatMap(({ locale, articles }) => articles.map(article => ({ locale, article })))
}

test('stored content hashes match the articles, including updatedAt', () => {
  const errors = freshnessMismatches(listed(), snapshot)
  assert.deepEqual(errors, [])
})

test('a content change without a new updatedAt fails', () => {
  const article = { ...articlesEn[0], title: `${articlesEn[0].title} changed` }
  const key = `en/${article.slug}`
  const errors = freshnessMismatches([{ locale: 'en', article }], { [key]: snapshot[key] })
  assert.deepEqual(errors, [`${key}: content hash changed but updatedAt is still ${article.updatedAt}`])
})

test('a content change that also moves updatedAt does not use the hash-stuck failure', () => {
  const article = {
    ...articlesEn[0],
    title: `${articlesEn[0].title} changed`,
    updatedAt: '2026-12-09',
  }
  const key = `en/${article.slug}`
  const errors = freshnessMismatches([{ locale: 'en', article }], { [key]: snapshot[key] })
  assert.deepEqual(errors, [`${key}: freshness snapshot is stale (hash or updatedAt moved); update the stored record`])
})

test('updatedAt is not part of the content hash', () => {
  const article = articlesEn[0]
  assert.equal(articleContentHash(article), articleContentHash({ ...article, updatedAt: '2026-01-01' }))
})
