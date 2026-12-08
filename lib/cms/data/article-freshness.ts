import { createHash } from 'node:crypto'
import type { Article } from '@/lib/types/cms'

export type FreshnessRecord = { hash: string; updatedAt: string }
export type FreshnessSnapshot = Record<string, FreshnessRecord>

// Hash of the article body and fields that render on the page. updatedAt
// is excluded so a date bump is not itself a content change.
export function articleContentHash(article: Article): string {
  const content = {
    slug: article.slug,
    title: article.title,
    metaDescription: article.metaDescription,
    excerpt: article.excerpt,
    heroImage: article.heroImage ?? null,
    relatedTourSlug: article.relatedTourSlug ?? null,
    body: article.body,
  }
  return createHash('sha256').update(JSON.stringify(content)).digest('hex')
}

export function freshnessKey(locale: string, slug: string): string {
  return `${locale}/${slug}`
}

export function freshnessMismatches(
  articles: readonly { locale: string; article: Article }[],
  snapshot: FreshnessSnapshot,
): string[] {
  const errors: string[] = []
  const seen = new Set<string>()
  for (const { locale, article } of articles) {
    const key = freshnessKey(locale, article.slug)
    seen.add(key)
    const hash = articleContentHash(article)
    const prev = snapshot[key]
    if (!prev) {
      errors.push(`${key}: no stored content hash`)
      continue
    }
    if (prev.hash !== hash && prev.updatedAt === article.updatedAt) {
      errors.push(`${key}: content hash changed but updatedAt is still ${article.updatedAt}`)
      continue
    }
    if (prev.hash !== hash || prev.updatedAt !== article.updatedAt) {
      errors.push(`${key}: freshness snapshot is stale (hash or updatedAt moved); update the stored record`)
    }
  }
  for (const key of Object.keys(snapshot)) {
    if (!seen.has(key)) errors.push(`${key}: stored hash for an article that no longer exists`)
  }
  return errors
}
