/**
 * Google Analytics 4 loader with Consent Mode v2.
 *
 * Mounted once in the root layout. Loads gtag.js with `consent default
 * analytics_storage = denied` so the script can send anonymized cookieless
 * pings BUT does NOT set any cookies until the user opts in via
 * CookieConsentBanner. This satisfies the EU ePrivacy Directive Article 5.3
 * + the explicit promise in lib/cms/data/legal.{en,es,fr}.ts that no
 * analytics cookies are set without consent.
 *
 * If NEXT_PUBLIC_GA_MEASUREMENT_ID is unset the component renders nothing
 * — local builds without GA env still work, and we never ship gtag without
 * an id.
 *
 * Pattern mirrors components/BokunScript.tsx (next/script + afterInteractive).
 */
import Script from 'next/script'

export default function GoogleAnalytics() {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
  const gadsId = process.env.NEXT_PUBLIC_GADS_ID
  if (!measurementId) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
        async
      />
      <Script id="gtag-consent-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          // Consent Mode v2 — denied by default until the user accepts via banner.
          gtag('consent', 'default', {
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
            analytics_storage: 'denied',
            functionality_storage: 'granted',
            security_storage: 'granted',
            wait_for_update: 500
          });
          gtag('js', new Date());
          gtag('config', '${measurementId}', { anonymize_ip: true });
          ${gadsId ? `gtag('config', '${gadsId}');` : ''}
          // FTC §5 + CCPA §1798.135(b) — honor DNT (legacy) and GPC
          // (CCPA-recognized) browser opt-out signals BEFORE replaying any
          // stored Accept decision. Sephora 2022 settlement ($1.2M, Cal AG)
          // established that declaring DNT/GPC honored without enforcing
          // is FTC §5 deceptive practice. Inline duplication of the helper
          // in lib/analytics/consent.ts::hasOptOutSignal is intentional :
          // this gtag init is a raw string and cannot import the TS module.
          // The components/GoogleAnalytics.test.ts sentinels guard the
          // pattern against silent DRY-cleanup regression.
          try {
            var optOut = (navigator.globalPrivacyControl === true) ||
                         (navigator.doNotTrack === '1');
            if (optOut) {
              window.localStorage.setItem('cv-analytics-consent', 'denied');
              gtag('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
            } else {
              var stored = window.localStorage.getItem('cv-analytics-consent');
              if (stored === 'granted-v2') {
                gtag('consent', 'update', { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
              } else if (stored === 'granted') {
                gtag('consent', 'update', { analytics_storage: 'granted' });
              }
            }
          } catch (e) { /* localStorage/navigator unavailable — keep default denied */ }
          // Geo enrichment — fetch the visitor's country/city from our own
          // /api/geo/me endpoint (powered by Cloudflare's cf-ipcountry +
          // cf-ipcity request headers). Sets gtag user_properties so GA4
          // reports can segment by "PR-local vs tourist" and source city
          // without us storing any cookie / PII server-side. Failure-safe :
          // any error (404, network, CF header missing in dev) is silently
          // ignored so analytics still works without geo enrichment.
          fetch('/api/geo/me', { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (geo) {
              if (!geo) return;
              var props = {};
              if (geo.country) props.geo_country = geo.country;
              if (geo.city) props.geo_city = geo.city;
              if (typeof geo.isLocalPR === 'boolean') props.is_local_pr = geo.isLocalPR;
              if (Object.keys(props).length > 0) {
                gtag('set', 'user_properties', props);
              }
            })
            .catch(function () { /* offline / endpoint blocked — ignore */ });
        `}
      </Script>
    </>
  )
}
