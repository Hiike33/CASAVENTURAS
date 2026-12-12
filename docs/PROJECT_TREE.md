.
├── app
│   ├── api
│   │   ├── bokun
│   │   │   ├── availability
│   │   │   │   └── route.ts
│   │   │   ├── checkout
│   │   │   │   └── submit
│   │   │   │       └── route.ts
│   │   │   ├── checkout-context
│   │   │   │   └── route.ts
│   │   │   ├── hourly-prices
│   │   │   │   └── route.ts
│   │   │   ├── pickup-places
│   │   │   │   └── route.ts
│   │   │   ├── promo
│   │   │   │   └── validate
│   │   │   │       └── route.ts
│   │   │   └── starting-price
│   │   │       └── route.ts
│   │   ├── contact
│   │   │   └── route.ts
│   │   ├── csp-report
│   │   │   └── route.ts
│   │   └── geo
│   │       ├── me
│   │       │   └── route.ts
│   │       └── search
│   │           └── route.ts
│   ├── [locale]
│   │   ├── contact
│   │   │   └── page.tsx
│   │   ├── cookies
│   │   │   └── page.tsx
│   │   ├── el-yunque-tour-comparison
│   │   │   └── page.tsx
│   │   ├── el-yunque-tour-for-cruise-passengers
│   │   │   └── page.tsx
│   │   ├── el-yunque-tour-for-kids-and-non-swimmers
│   │   │   └── page.tsx
│   │   ├── el-yunque-tour-with-hotel-pickup-san-juan
│   │   │   └── page.tsx
│   │   ├── footer-preview
│   │   │   └── page.tsx
│   │   ├── gallery-preview
│   │   │   └── page.tsx
│   │   ├── guides
│   │   │   ├── [slug]
│   │   │   │   └── page.tsx
│   │   │   └── page.tsx
│   │   ├── partners
│   │   │   └── page.tsx
│   │   ├── preview-checkout
│   │   │   ├── address
│   │   │   │   └── page.tsx
│   │   │   └── [slug]
│   │   │       └── page.tsx
│   │   ├── privacy
│   │   │   └── page.tsx
│   │   ├── [...rest]
│   │   │   └── page.tsx
│   │   ├── sms
│   │   │   └── page.tsx
│   │   ├── terms
│   │   │   └── page.tsx
│   │   ├── tours
│   │   │   ├── catamaran
│   │   │   │   └── page.tsx
│   │   │   ├── el-yunque
│   │   │   │   └── page.tsx
│   │   │   └── salsa
│   │   │       └── page.tsx
│   │   ├── error.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── not-found.tsx
│   │   └── page.tsx
│   ├── apple-icon.png
│   ├── icon.png
│   ├── not-found.tsx
│   ├── robots.ts
│   ├── sitemap.test.ts
│   └── sitemap.ts
├── bin
│   ├── bin
│   │   └── graph
│   └── graph
├── components
│   ├── checkout
│   │   ├── CancellationLine.tsx
│   │   ├── CheckoutHeader.tsx
│   │   ├── CheckoutPickupBlock.tsx
│   │   ├── CheckoutTotalsBlock.tsx
│   │   ├── CustomPickupToggle.tsx
│   │   ├── DevMockBanner.tsx
│   │   ├── Field.tsx
│   │   ├── icons.tsx
│   │   ├── MeetingPointBlock.tsx
│   │   ├── PickupCombobox.tsx
│   │   ├── PricingCategoryRow.tsx
│   │   ├── PromoCodeBlock.tsx
│   │   ├── QtyStepper.test.ts
│   │   ├── QtyStepper.tsx
│   │   ├── Section.tsx
│   │   ├── StripeCard.tsx
│   │   ├── SuccessState.tsx
│   │   └── WhatsIncludedPanel.tsx
│   ├── AddressAutocomplete.tsx
│   ├── AgeGate.test.ts
│   ├── ArticleCard.tsx
│   ├── ArticleRenderer.tsx
│   ├── AttributionCapture.tsx
│   ├── AvailabilityCalendar.test.ts
│   ├── AvailabilityCalendar.tsx
│   ├── BokunScript.tsx
│   ├── BookingSidebar.test.ts
│   ├── BookingSidebar.tsx
│   ├── Breadcrumb.tsx
│   ├── ChatWidget.test.ts
│   ├── ChatWidget.tsx
│   ├── CheckoutPanel.tsx
│   ├── ContactForm.tsx
│   ├── CookieConsentBanner.tsx
│   ├── Footer.tsx
│   ├── GeoLanding.tsx
│   ├── GoogleAnalytics.test.ts
│   ├── GoogleAnalytics.tsx
│   ├── GuideLinks.tsx
│   ├── Hero.test.ts
│   ├── Hero.tsx
│   ├── HeroVideo.tsx
│   ├── HomeBookingForm.tsx
│   ├── HourlyPriceProvider.tsx
│   ├── LegalPageLayout.tsx
│   ├── LiveDisplayedAmount.tsx
│   ├── LiveTourJsonLd.tsx
│   ├── LocaleSwitcher.tsx
│   ├── Nav.test.ts
│   ├── Nav.tsx
│   ├── ReviewsStrip.tsx
│   ├── SchemaOrg.test.ts
│   ├── SchemaOrg.tsx
│   ├── StickyMobileCTA.tsx
│   ├── TourCard.tsx
│   ├── TourGallery.tsx
│   ├── TourViewTracker.tsx
│   └── YouTubeFacade.tsx
├── docs
│   ├── bokun-create-dedicated-channel.md
│   ├── bokun-enable-custom-pickup.md
│   ├── bokun-integration-plan.md
│   ├── bokun-retrieve-stripe-keys.md
│   ├── bokun-setup-client.md
│   ├── client-pre-launch-checklist.md
│   ├── cloudflare-deploy.md
│   ├── data-retention-plan.md
│   ├── i18n-translation-contract.md
│   ├── livrables-client-2026-05-23.md
│   ├── PROJECT_TREE.md
│   └── seo-action-checklist-2026-05.md
├── i18n
│   ├── navigation.ts
│   ├── request.ts
│   └── routing.ts
├── lib
│   ├── analytics
│   │   ├── consent.test.ts
│   │   ├── consent.ts
│   │   ├── events.test.ts
│   │   └── events.ts
│   ├── bokun
│   │   ├── calendar.test.ts
│   │   ├── calendar.ts
│   │   ├── cart.test.ts
│   │   ├── cart.ts
│   │   ├── checkout-mock.test.ts
│   │   ├── checkout-mock.ts
│   │   ├── checkout-mode.test.ts
│   │   ├── checkout-mode.ts
│   │   ├── checkout-payload.test.ts
│   │   ├── checkout-payload.ts
│   │   ├── checkout-prices.test.ts
│   │   ├── checkout-prices.ts
│   │   ├── client.test.ts
│   │   ├── client.ts
│   │   ├── display-price.test.ts
│   │   ├── display-price.ts
│   │   ├── hourly-price-alert.ts
│   │   ├── hourly-price-refresh.test.ts
│   │   ├── hourly-price-refresh.ts
│   │   ├── hourly-prices.test.ts
│   │   ├── hourly-price-store.ts
│   │   ├── hourly-prices.ts
│   │   ├── hourly-price-wiring.test.ts
│   │   ├── last-known-prices.test.ts
│   │   ├── live-prices-cached.ts
│   │   ├── live-prices.test.ts
│   │   ├── live-prices.ts
│   │   ├── product-allowlist.runtime.ts
│   │   ├── product-allowlist.test.ts
│   │   ├── product-allowlist.ts
│   │   ├── promo-devmock.test.ts
│   │   ├── promo-devmock.ts
│   │   ├── promo-request.test.ts
│   │   ├── promo-request.ts
│   │   ├── public-price.ts
│   │   ├── quoted-price.test.ts
│   │   ├── quoted-price.ts
│   │   ├── refresh-snapshot-deploy.test.ts
│   │   ├── request-hourly-prices.ts
│   │   ├── retail-price.ts
│   │   ├── see-live-prices.ts
│   │   ├── slot-availability.test.ts
│   │   ├── slot-availability.ts
│   │   ├── snapshot-determinism.test.ts
│   │   ├── snapshot.test.ts
│   │   ├── snapshot.ts
│   │   ├── submit-precheck.test.ts
│   │   ├── submit-precheck.ts
│   │   └── types.ts
│   ├── checkout
│   │   ├── checkout-context-helpers.test.ts
│   │   ├── checkout-context-helpers.ts
│   │   ├── checkout-totals.test.ts
│   │   ├── checkout-totals.ts
│   │   ├── promo-guard.test.ts
│   │   ├── promo-guard.ts
│   │   ├── seed-qty.test.ts
│   │   ├── seed-qty.ts
│   │   ├── submit-helpers.test.ts
│   │   ├── submit-helpers.ts
│   │   ├── use-checkout-context.ts
│   │   ├── use-checkout-total.ts
│   │   └── use-promo-validation.ts
│   ├── cms
│   │   ├── data
│   │   │   ├── article-freshness.json
│   │   │   ├── article-freshness.test.ts
│   │   │   ├── article-freshness.ts
│   │   │   ├── articles.en.ts
│   │   │   ├── articles.es.ts
│   │   │   ├── articles.fr.ts
│   │   │   ├── articles.test.ts
│   │   │   ├── bokun-snapshot.json
│   │   │   ├── faqs.en.ts
│   │   │   ├── faqs.es.ts
│   │   │   ├── faqs.fr.ts
│   │   │   ├── faqs.test.ts
│   │   │   ├── geo-pages.en.ts
│   │   │   ├── geo-pages.es.ts
│   │   │   ├── geo-pages.fr.ts
│   │   │   ├── geo-pages.test.ts
│   │   │   ├── geo-pages.ts
│   │   │   ├── guides.en.ts
│   │   │   ├── guides.es.ts
│   │   │   ├── guides.fr.ts
│   │   │   ├── i18n-content.test.ts
│   │   │   ├── legal-compliance.test.ts
│   │   │   ├── legal.en.ts
│   │   │   ├── legal.es.ts
│   │   │   ├── legal.fr.ts
│   │   │   ├── reviews.en.ts
│   │   │   ├── reviews.es.ts
│   │   │   ├── reviews.fr.ts
│   │   │   ├── reviews.test.ts
│   │   │   ├── site-config.en.ts
│   │   │   ├── site-config.es.ts
│   │   │   ├── site-config.fr.ts
│   │   │   ├── site-config.test.ts
│   │   │   ├── snapshot-price.ts
│   │   │   ├── tours.en.ts
│   │   │   ├── tours.es.ts
│   │   │   ├── tours.fr.ts
│   │   │   └── tours-vs-bokun.test.ts
│   │   ├── adapter.ts
│   │   ├── client.ts
│   │   ├── index.ts
│   │   ├── live-price-enrichment.test.ts
│   │   ├── live-price-enrichment.ts
│   │   └── local-adapter.ts
│   ├── geo
│   │   ├── faq-jsonld.ts
│   │   ├── nominatim.test.ts
│   │   ├── nominatim.ts
│   │   ├── paths.ts
│   │   ├── tokens.ts
│   │   └── types.ts
│   ├── html
│   │   ├── inline.tsx
│   │   └── to-list.ts
│   ├── http
│   │   ├── html-cache-control.test.ts
│   │   ├── html-cache-control.ts
│   │   ├── html-edge-cache.test.ts
│   │   ├── html-edge-cache.ts
│   │   ├── locale-cache.test.ts
│   │   └── locale-cache.ts
│   ├── schema
│   │   ├── organization.test.ts
│   │   ├── organization.ts
│   │   ├── tourist-trip.test.ts
│   │   └── tourist-trip.ts
│   ├── security
│   │   ├── contact-request.test.ts
│   │   ├── contact-request.ts
│   │   ├── csp.test.ts
│   │   ├── csp.ts
│   │   ├── honeypot.test.ts
│   │   ├── honeypot.ts
│   │   ├── log-sanitize.test.ts
│   │   ├── log-sanitize.ts
│   │   ├── next-version.test.ts
│   │   ├── rate-limit.test.ts
│   │   ├── rate-limit.ts
│   │   ├── same-origin-rules.test.ts
│   │   ├── same-origin-rules.ts
│   │   └── same-origin.ts
│   ├── seo
│   │   ├── alternates.ts
│   │   ├── catalog.ts
│   │   ├── deploy-hang.test.ts
│   │   ├── edge-cache-check.test.ts
│   │   ├── edge-cache-check.ts
│   │   ├── image-delivery.test.ts
│   │   ├── metadata.test.ts
│   │   ├── metadata.ts
│   │   ├── related-links.test.ts
│   │   ├── related-links.ts
│   │   ├── sms-meta.ts
│   │   ├── static-params.ts
│   │   ├── static-rendering.test.ts
│   │   ├── titles.ts
│   │   ├── tour-price-check.test.ts
│   │   ├── tour-price-check.ts
│   │   ├── unknown-route.test.ts
│   │   ├── warm-sitemap.test.ts
│   │   └── warm-sitemap.ts
│   ├── types
│   │   └── cms.ts
│   ├── booking-source.test.ts
│   ├── booking-source.ts
│   ├── cavi-intents.test.ts
│   ├── cavi-intents.ts
│   ├── csp-report.test.ts
│   ├── csp-report.ts
│   ├── direct-offer.test.ts
│   ├── indexnow.test.ts
│   ├── indexnow.ts
│   ├── llms-txt.test.ts
│   ├── public-phone.test.ts
│   ├── tours.ts
│   ├── utm.test.ts
│   └── utm.ts
├── messages
│   ├── en.json
│   ├── es.json
│   └── fr.json
├── public
│   ├── images
│   │   ├── logo
│   │   │   └── casa-venturas.png
│   │   ├── og
│   │   │   ├── casa-ventura-adventures.png
│   │   │   ├── og-1200.jpg
│   │   │   └── og-1200x630.jpg
│   │   ├── posters
│   │   │   ├── hero-catamaran.jpg
│   │   │   ├── hero-el-yunque.jpg
│   │   │   ├── hero-home.jpg
│   │   │   └── hero-salsa.jpg
│   │   └── tours
│   │       ├── catamaran
│   │       │   ├── bali1-hd.jpg
│   │       │   ├── bali2-hd.jpg
│   │       │   ├── bali3-hd.jpg
│   │       │   ├── bali4-hd.jpg
│   │       │   ├── bali5-hd.jpg
│   │       │   ├── bathroom-hd.jpg
│   │       │   ├── CatamaranGroup.webp
│   │       │   ├── customer1-hd.jpg
│   │       │   └── customer2-hd.jpg
│   │       ├── el-yunque
│   │       │   ├── dsc8267-hd.jpg
│   │       │   ├── dsc8278-hd.jpg
│   │       │   ├── dsc8314-hd.jpg
│   │       │   ├── dsc8332-hd.jpg
│   │       │   ├── dsc8354-hd.jpg
│   │       │   ├── dsc8453-hd.jpg
│   │       │   └── dsc8463-hd.jpg
│   │       └── salsa
│   │           ├── salsapic3-hd.jpg
│   │           ├── salsapic5-hd.jpg
│   │           ├── salsapic6-hd.jpg
│   │           ├── salsapic7-hd.jpg
│   │           ├── salsapic8-hd.jpg
│   │           ├── salsasite1-hd.jpg
│   │           ├── salsasite2-hd.jpg
│   │           └── salsasite3-hd.jpg
│   ├── videos
│   │   ├── hero-catamaran.av1.mp4
│   │   ├── hero-catamaran.mp4
│   │   ├── hero-el-yunque.av1.mp4
│   │   ├── hero-el-yunque.mp4
│   │   ├── hero-home.av1.mp4
│   │   ├── hero-home.mp4
│   │   ├── hero-salsa.av1.mp4
│   │   └── hero-salsa.mp4
│   ├── 59d5e9162ac76bc42cb575a6356a6e61.txt
│   ├── _headers
│   ├── favicon.ico
│   └── llms.txt
├── scripts
│   ├── check-edge-cache.ts
│   ├── check-sitemap.ts
│   ├── fetch-bokun-snapshot.ts
│   ├── indexnow-notify.ts
│   ├── validate-translations.sh
│   └── warm-sitemap.ts
├── workers
│   └── index.ts
├── CLAUDE.md
├── decisions.md
├── middleware.ts
├── next.config.js
├── next-env.d.ts
├── open-next.config.ts
├── package.json
├── package-lock.json
├── postcss.config.js
├── STRUCTURE.md
├── tailwind.config.ts
├── tsconfig.json
├── Untitled
├── vibesrails.yaml
└── wrangler.jsonc

73 directories, 340 files
