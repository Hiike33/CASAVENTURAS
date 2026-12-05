.
├── app
│   ├── [locale]
│   │   ├── [...rest]
│   │   │   └── page.tsx
│   │   ├── contact
│   │   │   └── page.tsx
│   │   ├── cookies
│   │   │   └── page.tsx
│   │   ├── footer-preview
│   │   │   └── page.tsx
│   │   ├── gallery-preview
│   │   │   └── page.tsx
│   │   ├── guides
│   │   │   ├── [slug]
│   │   │   │   └── page.tsx
│   │   │   └── page.tsx
│   │   ├── preview-checkout
│   │   │   ├── [slug]
│   │   │   │   └── page.tsx
│   │   │   └── address
│   │   │       └── page.tsx
│   │   ├── privacy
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
│   │   │   └── promo
│   │   │       └── validate
│   │   │           └── route.ts
│   │   ├── contact
│   │   │   └── route.ts
│   │   ├── csp-report
│   │   │   └── route.ts
│   │   └── geo
│   │       ├── me
│   │       │   └── route.ts
│   │       └── search
│   │           └── route.ts
│   ├── apple-icon.png
│   ├── icon.png
│   ├── not-found.tsx
│   ├── robots.ts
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
│   │   ├── MeetingPointBlock.tsx
│   │   ├── PickupCombobox.tsx
│   │   ├── PricingCategoryRow.tsx
│   │   ├── PromoCodeBlock.tsx
│   │   ├── QtyStepper.test.ts
│   │   ├── QtyStepper.tsx
│   │   ├── Section.tsx
│   │   ├── StripeCard.tsx
│   │   ├── SuccessState.tsx
│   │   ├── WhatsIncludedPanel.tsx
│   │   └── icons.tsx
│   ├── AddressAutocomplete.tsx
│   ├── AgeGate.test.ts
│   ├── ArticleCard.tsx
│   ├── ArticleRenderer.tsx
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
│   ├── GoogleAnalytics.test.ts
│   ├── GoogleAnalytics.tsx
│   ├── Hero.test.ts
│   ├── Hero.tsx
│   ├── HeroVideo.tsx
│   ├── HomeBookingForm.tsx
│   ├── HourlyPriceProvider.tsx
│   ├── LegalPageLayout.tsx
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
│   ├── PROJECT_TREE.md
│   ├── bokun-create-dedicated-channel.md
│   ├── bokun-enable-custom-pickup.md
│   ├── bokun-integration-plan.md
│   ├── bokun-retrieve-stripe-keys.md
│   ├── bokun-setup-client.md
│   ├── client-pre-launch-checklist.md
│   ├── cloudflare-deploy.md
│   ├── data-retention-plan.md
│   ├── guide-elie-dns-email-bing.html
│   ├── guide-elie-dns-email-bing.pdf
│   ├── i18n-translation-contract.md
│   ├── livrables-client-2026-05-23.md
│   ├── livrables-client-2026-05-23.pdf
│   ├── partenaires-casaventuras-2026.html
│   ├── partenaires-casaventuras-2026.pdf
│   ├── pre-launch-audit-report.html
│   ├── pre-launch-audit-report.pdf
│   ├── seo-action-checklist-2026-05.md
│   ├── seo-strategy-elie-2026.html
│   └── seo-strategy-elie-2026.pdf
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
│   │   ├── hourly-price-refresh.test.ts
│   │   ├── hourly-price-refresh.ts
│   │   ├── hourly-price-store.ts
│   │   ├── hourly-price-wiring.test.ts
│   │   ├── hourly-prices.test.ts
│   │   ├── hourly-prices.ts
│   │   ├── live-prices-cached.ts
│   │   ├── live-prices.test.ts
│   │   ├── live-prices.ts
│   │   ├── promo-devmock.test.ts
│   │   ├── promo-devmock.ts
│   │   ├── promo-request.test.ts
│   │   ├── promo-request.ts
│   │   ├── refresh-snapshot-deploy.test.ts
│   │   ├── request-hourly-prices.ts
│   │   ├── retail-price.ts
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
│   │   ├── seed-qty.test.ts
│   │   ├── seed-qty.ts
│   │   ├── submit-helpers.test.ts
│   │   ├── submit-helpers.ts
│   │   ├── use-checkout-context.ts
│   │   ├── use-checkout-total.ts
│   │   └── use-promo-validation.ts
│   ├── cms
│   │   ├── data
│   │   │   ├── articles.en.ts
│   │   │   ├── articles.es.ts
│   │   │   ├── articles.fr.ts
│   │   │   ├── articles.test.ts
│   │   │   ├── bokun-snapshot.json
│   │   │   ├── faqs.en.ts
│   │   │   ├── faqs.es.ts
│   │   │   ├── faqs.fr.ts
│   │   │   ├── faqs.test.ts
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
│   │   │   ├── tours-vs-bokun.test.ts
│   │   │   ├── tours.en.ts
│   │   │   ├── tours.es.ts
│   │   │   └── tours.fr.ts
│   │   ├── adapter.ts
│   │   ├── client.ts
│   │   ├── index.ts
│   │   ├── live-price-enrichment.test.ts
│   │   ├── live-price-enrichment.ts
│   │   └── local-adapter.ts
│   ├── geo
│   │   ├── nominatim.test.ts
│   │   └── nominatim.ts
│   ├── html
│   │   ├── inline.tsx
│   │   └── to-list.ts
│   ├── security
│   │   ├── contact-request.test.ts
│   │   ├── contact-request.ts
│   │   ├── csp.test.ts
│   │   ├── csp.ts
│   │   ├── honeypot.test.ts
│   │   ├── honeypot.ts
│   │   ├── log-sanitize.test.ts
│   │   ├── log-sanitize.ts
│   │   ├── rate-limit.test.ts
│   │   ├── rate-limit.ts
│   │   ├── same-origin-rules.test.ts
│   │   ├── same-origin-rules.ts
│   │   └── same-origin.ts
│   ├── seo
│   │   └── alternates.ts
│   ├── types
│   │   └── cms.ts
│   ├── cavi-intents.test.ts
│   ├── cavi-intents.ts
│   ├── csp-report.test.ts
│   ├── csp-report.ts
│   ├── llms-txt.test.ts
│   └── tours.ts
├── messages
│   ├── en.json
│   ├── es.json
│   └── fr.json
├── public
│   ├── images
│   │   ├── guides
│   │   │   └── surf-puerto-rico-hero.jpg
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
│   │       ├── _free-license-2026-05
│   │       │   ├── LICENSES.md
│   │       │   ├── bioluminescent-water-mckinnon.jpg
│   │       │   └── san-juan-aerial-beiheng-guo.jpg
│   │       ├── _ta-pool-2026-05
│   │       │   ├── ey-canyon-rope-aerial.jpg
│   │       │   ├── ey-group-bamboo-forest.jpg
│   │       │   ├── ey-mountain-clouds.jpg
│   │       │   ├── ey-rope-swing-jumper.jpg
│   │       │   ├── ey-snail-rainforest-floor.jpg
│   │       │   ├── ey-women-cascade-portrait.jpg
│   │       │   ├── ey-women-river-splash.jpg
│   │       │   ├── pr-aerial-beach-lighthouse.jpg
│   │       │   ├── pr-forest-flag.jpg
│   │       │   ├── pr-rural-landscape-cows.jpg
│   │       │   └── salsa-rooftop-puerto-rico-flag.jpg
│   │       ├── _ta-salsa-2026-05
│   │       │   ├── pr-old-san-juan-sunset-street.jpg
│   │       │   ├── salsa-beach-group-sunset.jpg
│   │       │   ├── salsa-beach-palms-sunset.jpg
│   │       │   ├── salsa-couple-club-night.jpg
│   │       │   ├── salsa-couple-lagoon-golden-hour.jpg
│   │       │   ├── salsa-deck-group-pavilion.jpg
│   │       │   ├── salsa-i-love-pr-sign-couple.jpg
│   │       │   ├── salsa-pavilion-wide-shot.jpg
│   │       │   ├── salsa-rooftop-instructor-students.jpg
│   │       │   ├── salsa-rooftop-leopard-pr-flag.jpg
│   │       │   ├── salsa-rooftop-skyline-vista.jpg
│   │       │   ├── salsa-women-tropical-garden.jpg
│   │       │   └── salsa-women-turn-night.jpg
│   │       ├── catamaran
│   │       │   ├── CatamaranGroup.png
│   │       │   ├── bali1-hd.jpg
│   │       │   ├── bali2-hd.jpg
│   │       │   ├── bali3-hd.jpg
│   │       │   ├── bali4-hd.jpg
│   │       │   ├── bali5-hd.jpg
│   │       │   ├── bathroom-hd.jpg
│   │       │   ├── customer1-hd.jpg
│   │       │   └── customer2-hd.jpg
│   │       ├── el-yunque
│   │       │   ├── ta-2026-05
│   │       │   │   ├── ta-cover-1.jpg
│   │       │   │   ├── ta-cover-2.jpg
│   │       │   │   ├── ta-cover-3.jpg
│   │       │   │   ├── ta-cover-4.jpg
│   │       │   │   ├── ta-cover-5.jpg
│   │       │   │   └── ta-cover-6.jpg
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
│   │   ├── hero-catamaran.original.mp4
│   │   ├── hero-el-yunque.av1.mp4
│   │   ├── hero-el-yunque.mp4
│   │   ├── hero-el-yunque.original.mp4
│   │   ├── hero-home.av1.mp4
│   │   ├── hero-home.mp4
│   │   ├── hero-salsa.av1.mp4
│   │   └── hero-salsa.mp4
│   ├── favicon.ico
│   └── llms.txt
├── scripts
│   ├── fetch-bokun-snapshot.ts
│   └── validate-translations.sh
├── workers
│   └── index.ts
├── CLAUDE.md
├── STRUCTURE.md
├── Untitled
├── decisions.md
├── middleware.ts
├── next-env.d.ts
├── next.config.js
├── open-next.config.ts
├── package-lock.json
├── package.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.json
├── tsconfig.tsbuildinfo
├── vibesrails.yaml
└── wrangler.jsonc

68 directories, 321 files
