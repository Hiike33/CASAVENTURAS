import { getTranslations } from 'next-intl/server'
import { helpfulForTour, relatedForGuide, type ContentLink } from '@/lib/seo/related-links'
import type { Locale } from '@/i18n/routing'

function LinkList({
  label,
  links,
  className = 'mt-16 border-t border-[#E5E5E5] pt-8',
}: {
  label: string
  links: ContentLink[]
  className?: string
}) {
  if (links.length === 0) return null
  return (
    <aside className={className}>
      <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#248D6C] mb-4">
        {label}
      </p>
      <ul className="flex flex-col gap-3 max-w-lg">
        {links.map(link => (
          <li key={link.href}>
            <a
              href={link.href}
              className="text-[15px] font-light text-[#111] hover:text-[#248D6C] transition-colors"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}

export async function RelatedGuides({ locale, slug }: { locale: Locale; slug: string }) {
  const t = await getTranslations({ locale, namespace: 'Guides' })
  const related = relatedForGuide(locale, slug)
  const links = related.tour ? [...related.guides, related.tour] : related.guides
  return <LinkList label={t('relatedGuides')} links={links} />
}

export async function HelpfulGuides({ locale, tourSlug }: { locale: Locale; tourSlug: string }) {
  const t = await getTranslations({ locale, namespace: 'Guides' })
  return (
    <section className="bg-white border-t border-[#E5E5E5] px-6 md:px-12 lg:px-16 xl:px-24 py-16">
      <LinkList className="" label={t('helpfulGuides')} links={helpfulForTour(locale, tourSlug)} />
    </section>
  )
}
