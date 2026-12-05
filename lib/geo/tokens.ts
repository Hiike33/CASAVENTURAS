import type { GeoPageContent, GeoSection, GeoVars } from './types.ts'

/**
 * Fill `{price}`, `{email}`, and `{phone}` from the live tour price and
 * siteConfig. `{price}` is the same token tours.en.ts stores inside
 * `From ${price}`: the dollar sign stays, the digits come from Bókun.
 * A missing price is left as the token rather than replaced with a guess.
 */
export function resolveGeoTokens(text: string, vars: GeoVars): string {
  return text.replace(/\{(price|email|phone)\}/g, (full, key: string) => {
    if (key === 'price') {
      if (typeof vars.price === 'number' && Number.isFinite(vars.price) && vars.price > 0) {
        return String(vars.price)
      }
      return full
    }
    if (key === 'email') return vars.email
    if (key === 'phone') return vars.phone
    return full
  })
}

function fillSection(section: GeoSection, vars: GeoVars): GeoSection {
  const fill = (value: string) => resolveGeoTokens(value, vars)
  if (section.kind === 'prose') {
    return { ...section, heading: fill(section.heading), body: fill(section.body) }
  }
  if (section.kind === 'table') {
    return {
      ...section,
      columns: section.columns.map(fill),
      rows: section.rows.map(row => row.map(fill)),
    }
  }
  return { ...section, heading: fill(section.heading), items: section.items.map(fill) }
}

export function withGeoVars(page: GeoPageContent, vars: GeoVars): GeoPageContent {
  const fill = (value: string) => resolveGeoTokens(value, vars)
  return {
    ...page,
    title: fill(page.title),
    meta: fill(page.meta),
    h1: fill(page.h1),
    eyebrow: fill(page.eyebrow),
    intro: fill(page.intro),
    ctaLabel: fill(page.ctaLabel),
    sections: page.sections.map(section => fillSection(section, vars)),
    faqs: page.faqs.map(faq => ({
      ...faq,
      question: fill(faq.question),
      answer: fill(faq.answer),
    })),
  }
}
