// Cookie and Accept-Language redirects for unprefixed URLs.
// next-intl (localePrefix: as-needed, localeDetection on) sends those to
// /es or /fr. A shared cache must not store them, and must not answer a
// later request that would have been redirected with a cached English page.

export const LOCALE_REDIRECT_CACHE_CONTROL = 'private, no-store'

const SITE_LOCALES = ['en', 'es', 'fr'] as const
export type SiteLocale = (typeof SITE_LOCALES)[number]

export function isPreviewCheckout(pathname: string): boolean {
  return /^\/(?:es\/|fr\/)?preview-checkout(?:\/|$)/.test(pathname)
}

/** Live booking reads. These stay dynamic and are never stored. */
export function isBookingLivePath(pathname: string): boolean {
  return (
    pathname === '/api/bokun/availability' ||
    pathname.startsWith('/api/bokun/availability/') ||
    pathname === '/api/bokun/hourly-prices' ||
    pathname.startsWith('/api/bokun/hourly-prices/') ||
    pathname === '/api/bokun/starting-price' ||
    pathname.startsWith('/api/bokun/starting-price/')
  )
}

export function isHtmlPagePath(pathname: string): boolean {
  if (pathname.startsWith('/api') || pathname.startsWith('/_next') || pathname.startsWith('/cdn-cgi')) return false
  if (isPreviewCheckout(pathname)) return false
  return true
}

export function isUnprefixedPath(pathname: string): boolean {
  if (pathname === '/es' || pathname.startsWith('/es/')) return false
  if (pathname === '/fr' || pathname.startsWith('/fr/')) return false
  return isHtmlPagePath(pathname)
}

export function localeForPath(pathname: string): SiteLocale | null {
  if (!isHtmlPagePath(pathname)) return null
  if (pathname === '/es' || pathname.startsWith('/es/')) return 'es'
  if (pathname === '/fr' || pathname.startsWith('/fr/')) return 'fr'
  return 'en'
}

export function localeCookie(locale: SiteLocale): string {
  return `NEXT_LOCALE=${locale}; Path=/; Secure; SameSite=lax`
}

export function requestLocaleCookie(request: Request): SiteLocale | null {
  const raw = request.headers.get('cookie') ?? ''
  const match = raw.match(/(?:^|;\s*)NEXT_LOCALE=(en|es|fr)(?=\s*;|$)/i)
  if (!match) return null
  return match[1].toLowerCase() as SiteLocale
}

type Lang = { tag: string; q: number }

function parseAcceptLanguage(header: string): Lang[] {
  const out: Lang[] = []
  for (const part of header.split(',')) {
    const [tagRaw, ...params] = part.trim().split(';')
    const tag = tagRaw.trim().toLowerCase()
    if (!tag) continue
    let q = 1
    for (const param of params) {
      const [key, value] = param.trim().split('=')
      if (key === 'q') {
        const parsed = Number(value)
        if (Number.isFinite(parsed)) q = parsed
      }
    }
    out.push({ tag, q })
  }
  return out.sort((a, b) => b.q - a.q)
}

function matchSiteLocale(tag: string): SiteLocale | null {
  const base = tag.split('-')[0]
  if (base === 'en' || base === 'es' || base === 'fr') return base
  return null
}

/**
 * Best site locale in Accept-Language. Null when the header is missing or
 * names nothing we serve (German falls through to English, no redirect).
 */
export function preferredSiteLocale(acceptLanguage: string | null): SiteLocale | null {
  if (!acceptLanguage) return null
  for (const { tag, q } of parseAcceptLanguage(acceptLanguage)) {
    if (q <= 0 || tag === '*') continue
    const locale = matchSiteLocale(tag)
    if (locale) return locale
  }
  return null
}

/** True when this request would 307 off an unprefixed URL before HTML is served. */
export function mightLocaleRedirect(request: Request): boolean {
  const path = new URL(request.url).pathname
  if (!isUnprefixedPath(path)) return false
  const cookie = requestLocaleCookie(request)
  if (cookie === 'es' || cookie === 'fr') return true
  if (cookie === 'en') return false
  const preferred = preferredSiteLocale(request.headers.get('accept-language'))
  return preferred === 'es' || preferred === 'fr'
}

export function isUnprefixedLocaleRedirect(request: Request, response: Response): boolean {
  if (response.status < 300 || response.status >= 400) return false
  const path = new URL(request.url).pathname
  if (!isUnprefixedPath(path)) return false
  const location = response.headers.get('location')
  if (!location) return false
  let dest: URL
  try {
    dest = new URL(location, request.url)
  } catch {
    return false
  }
  return dest.pathname === '/es' || dest.pathname.startsWith('/es/') || dest.pathname === '/fr' || dest.pathname.startsWith('/fr/')
}

export function applyLocaleRedirectHeaders(headers: Headers): void {
  headers.set('Cache-Control', LOCALE_REDIRECT_CACHE_CONTROL)
  const parts = (headers.get('Vary') ?? '')
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
  for (const name of ['Cookie', 'Accept-Language']) {
    if (!parts.some(part => part.toLowerCase() === name.toLowerCase())) parts.push(name)
  }
  headers.set('Vary', parts.join(', '))
}

export function setCookieValues(headers: Headers): string[] {
  if (typeof headers.getSetCookie === 'function') {
    const all = headers.getSetCookie()
    if (all.length > 0) return all
  }
  const single = headers.get('set-cookie')
  return single ? [single] : []
}

export function isLocaleSetCookie(value: string): boolean {
  return /^NEXT_LOCALE=(en|es|fr)(?:;|$)/i.test(value.trim())
}

/** A shared cache may store the body only when every cookie is the locale cookie. */
export function cookiesAllowSharedCache(headers: Headers): boolean {
  return setCookieValues(headers).every(isLocaleSetCookie)
}
