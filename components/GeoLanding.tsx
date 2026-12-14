import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import Breadcrumb from '@/components/Breadcrumb'
import { Link } from '@/i18n/navigation'
import { getCMS } from '@/lib/cms'
import { geoBundle } from '@/lib/cms/data/geo-pages'
import { buildGeoFaqPage } from '@/lib/geo/faq-jsonld'
import { geoPath, type GeoSlug } from '@/lib/geo/paths'
import { withGeoVars } from '@/lib/geo/tokens'
import { pageMetadata } from '@/lib/seo/metadata'
import { keywordFor } from '@/lib/seo/titles'
import { routing, type Locale } from '@/i18n/routing'
import type { GeoSection } from '@/lib/geo/types'

const PARTNER_EMAIL = 'elie@casaventuras.com'

type Props = { params: Promise<{ locale: string }> }

function resolveLocale(raw: string): Locale {
  return (routing.locales as readonly string[]).includes(raw) ? (raw as Locale) : routing.defaultLocale
}

function publicPath(locale: Locale, slug: GeoSlug): string {
  const path = geoPath(slug)
  return locale === routing.defaultLocale ? path : `/${locale}${path}`
}

async function load(locale: Locale, slug: GeoSlug) {
  const cms = getCMS()
  const [tour, siteConfig] = await Promise.all([
    cms.getTour('el-yunque', locale),
    cms.getSiteConfig(locale),
  ])
  const bundle = geoBundle(locale)
  const raw = bundle.pages.find(item => item.slug === slug)
  if (!raw) return null
  const page = withGeoVars(raw, {
    price: tour && tour.priceSuppressed !== true ? tour.price : undefined,
    email: siteConfig.email,
    phone: siteConfig.phone,
    locale,
  })
  return { page, siteConfig, bundle }
}

export function createGeoLanding(slug: GeoSlug) {
  async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale: raw } = await params
    const locale = resolveLocale(raw)
    const loaded = await load(locale, slug)
    if (!loaded) return {}
    const { page, siteConfig } = loaded
    const path = geoPath(slug)
    return pageMetadata({
      locale,
      path,
      title: keywordFor(locale, path, page.title),
      description: page.meta,
      baseUrl: siteConfig.url,
    })
  }

  async function Page({ params }: Props) {
    const { locale: raw } = await params
    const locale = resolveLocale(raw)
    setRequestLocale(locale)
    const loaded = await load(locale, slug)
    if (!loaded) notFound()
    const { page, siteConfig, bundle } = loaded
    const path = publicPath(locale, slug)
    const pageUrl = `${siteConfig.url}${path}`
    const faqLd = buildGeoFaqPage({
      pageUrl,
      locale,
      faqs: page.faqs,
    })
    const faqJson = JSON.stringify(faqLd).replace(/</g, '\\u003c')

    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJson }} />
        <Breadcrumb
          items={[
            { name: bundle.homeLabel, url: locale === routing.defaultLocale ? '/' : `/${locale}` },
            { name: page.h1, url: path },
          ]}
        />
        <Nav />
        <main>
          <section className="bg-white pt-[120px] pb-14 px-6 md:px-[52px] border-b border-[#E5E5E5]">
            <p className="text-[10px] font-medium tracking-[0.26em] uppercase text-[#248D6C] mb-4 flex items-center gap-3">
              <span className="inline-block w-7 h-px bg-[#248D6C]" />
              {page.eyebrow}
            </p>
            <h1
              className="text-[#111] font-light leading-[1.05] tracking-tight mb-6 max-w-[920px]"
              style={{ fontSize: 'clamp(32px, 5vw, 56px)' }}
            >
              {page.h1}
            </h1>
            <p className="text-[#4F4F4E] text-[16px] font-light max-w-[720px] leading-[1.75]">
              {page.intro}
            </p>
          </section>

          <article className="px-6 md:px-12 lg:px-16 xl:px-24 py-14 md:py-20 max-w-[960px]">
            {page.sections.map((section, index) => (
              <Section key={`${section.kind}-${index}`} section={section} caption={page.h1} />
            ))}

            <section className="mt-16 border-t border-[#E5E5E5] pt-10" aria-labelledby={`faq-${slug}`}>
              <h2
                id={`faq-${slug}`}
                className="text-[#111] text-[22px] md:text-[26px] font-light tracking-tight"
              >
                {bundle.faqHeading}
              </h2>
              <div className="mt-6 border-t border-[#E5E5E5]">
                {page.faqs.map(faq => (
                  <div key={faq.id} className="py-5 border-b border-[#E5E5E5]">
                    <h3 className="text-[16px] font-medium text-[#111] mb-2">{faq.question}</h3>
                    <p className="text-[14px] font-light text-[#4F4F4E] leading-[1.75]">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </section>

            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
              {page.cta === 'partner' ? (
                <a
                  href={`mailto:${PARTNER_EMAIL}`}
                  className="inline-block bg-[#248D6C] text-white hover:bg-[#1C6E54] text-[11px] font-semibold tracking-[0.18em] uppercase px-6 py-3.5 transition-colors"
                >
                  {PARTNER_EMAIL}
                </a>
              ) : (
                <Link
                  href="/tours/el-yunque"
                  className="inline-block bg-[#248D6C] text-white hover:bg-[#1C6E54] text-[11px] font-semibold tracking-[0.18em] uppercase px-6 py-3.5 transition-colors"
                >
                  {page.ctaLabel}
                </Link>
              )}
              {(page.cta === 'tour-whatsapp' || page.cta === 'partner') && (
                <a
                  href={siteConfig.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#248D6C] hover:text-[#1C6E54] transition-colors"
                >
                  WhatsApp {siteConfig.phone}
                </a>
              )}
            </div>
          </article>
        </main>
        <Footer />
      </>
    )
  }

  return { generateMetadata, Page }
}

function Section({ section, caption }: { section: GeoSection; caption: string }) {
  return (
    <section className="mb-12">
      {'heading' in section && (
        <h2 className="text-[#111] text-[22px] md:text-[26px] font-light tracking-tight mb-5">
          {section.heading}
        </h2>
      )}
      {section.kind === 'steps' && (
        <ol className="space-y-4">
          {section.items.map((item, index) => (
            <li key={index} className="flex gap-4 text-[14px] font-light text-[#4F4F4E] leading-[1.75]">
              <span className="text-[#248D6C] font-medium tabular-nums">{index + 1}.</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      )}
      {section.kind === 'bullets' && (
        <ul className="space-y-3">
          {section.items.map((item, index) => (
            <li key={index} className="flex gap-3 text-[14px] font-light text-[#4F4F4E] leading-[1.75]">
              <span className="mt-[9px] h-1.5 w-1.5 shrink-0 bg-[#111]" aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
      {section.kind === 'prose' && (
        <>
          <p className="text-[14px] font-light text-[#4F4F4E] leading-[1.75]">{section.body}</p>
          {section.link && (
            <p className="mt-4 text-[14px] font-light leading-[1.75]">
              <a
                href={section.link.href}
                className="text-[#248D6C] hover:text-[#1C6E54] transition-colors"
              >
                {section.link.label}
              </a>
            </p>
          )}
        </>
      )}
      {section.kind === 'table' && (
        <div className="overflow-x-auto border border-[#E5E5E5]">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <caption className="sr-only">{caption}</caption>
            <thead className="bg-[#FAFAFA]">
              <tr>
                {section.columns.map((column, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="px-4 py-3 border-b border-[#E5E5E5] text-[10px] font-medium tracking-[0.14em] uppercase text-[#111]"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-b border-[#E5E5E5] last:border-b-0">
                  {row.map((cell, cellIndex) =>
                    cellIndex === 0 ? (
                      <th
                        key={cellIndex}
                        scope="row"
                        className="px-4 py-3 align-top text-[13px] font-medium text-[#111]"
                      >
                        {cell}
                      </th>
                    ) : (
                      <td key={cellIndex} className="px-4 py-3 align-top text-[13px] font-light text-[#4F4F4E]">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
