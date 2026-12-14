const createNextIntlPlugin = require('next-intl/plugin')

// next-intl resolves messages per locale via i18n/request.ts at the path below.
const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

// Legacy Weebly domain migration (D-024).
// Any request arriving on (www.)?micasaventuras.com is 308-redirected to the
// new Next.js site on casaventuras.com. Specific paths map to their new
// equivalent to preserve Google page-level authority; decommissioned tours
// (D-022 — surf + rum) fall back to the homepage; any unknown path also
// falls back to homepage. This pattern ships both `.html` and extensionless
// variants because some backlinks omit the extension.
const LEGACY_HOST = '(www\\.)?micasaventuras\\.com'
const NEW_SITE = 'https://casaventuras.com'

const legacyPathMap = [
  { from: 'el-yunque-rainforest-adventure',      to: '/tours/el-yunque' },
  { from: 'private-catamaran-to-vieques',        to: '/tours/catamaran' },
  { from: 'sunset-salsa-initiation-on-rooftop',  to: '/tours/salsa'     },
  // D-022: tours décommissionnés → homepage (scenario A validé 2026-04-23)
  { from: 'learn-to-surf-in-san-juan',           to: '/' },
  { from: 'ron-pepon-distillery',                to: '/' },
  { from: 'local-puerto-rican-rum-distillery-tour-ron-pepon', to: '/' },
]

const legacyRedirects = [
  // Home variants
  { source: '/',           has: [{ type: 'host', value: LEGACY_HOST }], destination: `${NEW_SITE}/`, permanent: true },
  { source: '/index.html', has: [{ type: 'host', value: LEGACY_HOST }], destination: `${NEW_SITE}/`, permanent: true },

  // Specific page mappings, `.html` and extensionless
  ...legacyPathMap.flatMap(({ from, to }) => [
    { source: `/${from}.html`, has: [{ type: 'host', value: LEGACY_HOST }], destination: `${NEW_SITE}${to}`, permanent: true },
    { source: `/${from}`,      has: [{ type: 'host', value: LEGACY_HOST }], destination: `${NEW_SITE}${to}`, permanent: true },
  ]),

  // Catch-all: any other path on the legacy domain → homepage.
  // Must be LAST so specific mappings take precedence.
  { source: '/:path*', has: [{ type: 'host', value: LEGACY_HOST }], destination: `${NEW_SITE}/`, permanent: true },
]

// /tours is not a route. Home lists the tours. statusCode 301
// (permanent: true would be 308).
const toursRedirects = [
  { source: '/person', destination: '/', statusCode: 301 },
  { source: '/persona', destination: '/', statusCode: 301 },
  { source: '/personne', destination: '/', statusCode: 301 },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Suppress the X-Powered-By: Next.js header at the framework level so
  // middleware.delete('X-Powered-By') isn't racing against the runtime.
  poweredByHeader: false,
  images: {
    // WebP only. Sharp's AVIF at quality 75 of dsc8267-hd.jpg at w=640 is
    // 112KB, over the 100KB cap. The same request as WebP is 89KB.
    formats: ['image/webp'],
    // Default deviceSizes includes 2048 and 3840. Cap at 1920 so next/image
    // never asks the optimizer for w=3840.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' },
    ],
  },
  async redirects() {
    return [...toursRedirects, ...legacyRedirects]
  },
  async headers() {
    const cache = [
      {
        key: 'Cache-Control',
        value: 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    ]
    // Document navigations only. API and RSC requests do not send text/html.
    const has = [{ type: 'header', key: 'accept', value: '.*text/html.*' }]
    return [
      { source: '/', has, headers: cache },
      { source: '/:path*', has, headers: cache },
      // public/llms.txt is a static file. Without an explicit charset,
      // clients decode the UTF-8 accents and dashes as Latin-1.
      // Cloudflare serves that file from static assets (run_worker_first
      // is off), so public/_headers sets the same type in production.
      {
        source: '/llms.txt',
        headers: [{ key: 'Content-Type', value: 'text/plain; charset=utf-8' }],
      },
    ]
  },
}

module.exports = withNextIntl(nextConfig)
