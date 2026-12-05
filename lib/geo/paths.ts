// Shared path list for the five GEO landings. Sitemap, footer, and tests
// all read this so a new locale or a renamed slug cannot drift.
// lastmod is the date Eli confirmed the copy (5 Dec 2026), not "now".

export const GEO_LASTMOD = '2026-12-05'

export const GEO_SLUGS = [
  'el-yunque-tour-for-cruise-passengers',
  'el-yunque-tour-with-hotel-pickup-san-juan',
  'el-yunque-tour-for-kids-and-non-swimmers',
  'el-yunque-tour-comparison',
  'partners',
] as const

export type GeoSlug = (typeof GEO_SLUGS)[number]

export function geoPath(slug: GeoSlug): `/${GeoSlug}` {
  return `/${slug}`
}
