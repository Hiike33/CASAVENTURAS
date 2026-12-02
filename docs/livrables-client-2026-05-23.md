# Livrables Casa Venturas — Audit technique vérifiable

| Champ | Valeur |
|-------|--------|
| **Date du document** | 2026-05-23 |
| **Période couverte** | 2026-04-18 (init) → 2026-05-23 (pivot vouvoiement) |
| **Repo Git** | https://github.com/KWSAISTUDIO/casaventuras |
| **Site production** | https://casaventuras.com |
| **Total commits sur `main`** | 320 |
| **HEAD à la date du doc** | `f33cdfc` |
| **Décisions stratégiques formalisées** | 29 (D-001 → D-029) dans `decisions.md` |

---

## 1. Comment lire ce document

Chaque ligne du tableau correspond à un **livrable fonctionnel** (un ensemble de commits cohérents portant la même intention), pas à un commit individuel. Pour chaque livrable :

- **Sha anchor** = commit "ancre" du livrable (premier commit substantiel de la fonctionnalité). Pour voir l'évolution complète : `git log --grep="<tag>" --reverse` ou `git log <anchor>..HEAD -- <path>`.
- **D-ref** = référence vers `decisions.md` (contexte stratégique). À lire avec `grep -A 30 "^### D-NNN" decisions.md`.
- **Vérification** = méthode technique reproductible (URL prod, commande terminal, outil externe officiel). Le client peut exécuter chaque vérification en autonomie.
- **Statut** : ✅ Livré et actif · 🚧 Partiel · ⚠️ Bloqué · 📦 Retiré (décommission volontaire)

URLs GitHub par sha : `https://github.com/KWSAISTUDIO/casaventuras/commit/<sha>`
URLs GitHub par fichier : `https://github.com/KWSAISTUDIO/casaventuras/blob/main/cv-next/<path>`

---

## 2. Tableau des livrables (19 entrées)

| # | Livrable | D-ref | Description | Sha anchor | Vérification technique | Statut |
|---|----------|-------|-------------|------------|------------------------|--------|
| 01 | **Foundation Next.js 14 App Router** | D-001 → D-006 | Scaffold Next.js 14 (App Router, TypeScript strict, Tailwind), structure projet, conventions de code, `port=3737` pour dev local. | `83777ad` | `git show 83777ad --stat` → 100+ files initial. Voir aussi `cv-next/CLAUDE.md` et `cv-next/STRUCTURE.md`. | ✅ |
| 02 | **Design system "luxe 2026"** | D-007, D-011, D-012, D-014, D-019 | Palette light-first dominante blanc/off-white, accent vert `#248D6C` (WCAG AA), spacing aéré, typo Figtree + Cormorant Garamond, radii 2px + hairline shadows. Pivot palette orange → vert (D-011 → D-012 revert). | `c981c77` (D-019 Phase 2 Aman editorial) | URL prod : ouvrir https://casaventuras.com — comparer hero/CTA avec spec dans `cv-next/CLAUDE.md` section "Design System". Inspecter `:root --cv-accent` dans devtools = `#248D6C`. | ✅ |
| 03 | **Assets HD (photos + vidéos hero)** | D-008, D-010, D-013 | 23 photos haute-résolution téléchargées depuis site live, vidéos hero sur 4 pages (home + 3 tours), galerie portraitée par tour. YouTube embed officiel pour vidéo brand. | (multiples commits `[ASSETS]`) | `ls cv-next/public/images/tours/` + `ls cv-next/public/videos/`. URL prod : ouvrir https://casaventuras.com et observer hero vidéo + galerie. | ✅ |
| 04 | **TripAdvisor metadata sociale (5.0★, 1458 avis, #10/152)** | D-009 | Métadonnées TripAdvisor mises à jour (rating, count, ranking, "Likely to sell out"). Reviews verbatim importés (D-027 : préservation éthique). | `git log --grep="TripAdvisor" --reverse \| head -1` | Lire `lib/cms/data/site-config.{en,fr,es}.ts` : champ `social.tripadvisor.{rating, reviewCount, ranking}`. Vérifier sur https://casaventuras.com section "What travelers say". | ✅ |
| 05 | **Décommission tours obsolètes (Surf + Rum Distillery)** | D-022 | Retrait définitif des tours hérités du site Weebly devenus inactifs. Cleanup CMS + redirects 301 vers `/#tours`. | (commit grep "Surf" ou "Rum") | `grep -rni "surf\|rum.distillery" lib/cms/data/tours.*.ts` → 0 occurrence. URL : https://casaventuras.com/tours/surf doit retourner 301 ou 404. | 📦 Retiré |
| 06 | **Chatbot Cavi déterministe (sans LLM frontend)** | D-016, D-017 | Bot intent-matcher branché sur 35 FAQs, zéro appel LLM en navigation client (= zéro coût + zéro latence + zéro hallucination). Backend LLM optionnel pour dispatch email. | `6f95f52` (FAQ-backed matcher) | `cat lib/cavi-intents.ts \| wc -l` → ~500 lignes intent rules. URL prod : https://casaventuras.com — cliquer widget Cavi en bas droite, vérifier 35 thèmes drill-down disponibles. | ✅ |
| 07 | **Multilingue tri-locale EN + ES + FR (next-intl)** | D-018 | Architecture i18n via `next-intl`, routing `[locale]/` segment, CMS-as-code split par locale (`tours.{en,fr,es}.ts`, `faqs.*`, `articles.*`, `legal.*`, `reviews.*`, `guides.*`, `site-config.*`). Messages UI partagés via `messages/{en,fr,es}.json`. | `e9a4303` (Phase 1 infra) | URLs prod : https://casaventuras.com/en/ + /fr/ + /es/. Vérifier `<html lang="X">` change. Inspecter contenu différent par locale. | ✅ |
| 08 | **Booking + Checkout Bokun (136 commits)** | (FEAT/bokun + CHORE/bokun + FEAT/checkout) | Intégration complète Bokun : REST client, availability live, BookingSidebar, HomeBookingForm, CheckoutPanel feature-flagged, calendrier disponibilités, pickup hôtel avec géoloc, prix live `pricesByRate`. | `c321e59` (REST foundation) | `git log --grep="\[FEAT/bokun\]\|\[CHORE/bokun\]" --oneline \| wc -l` = ~136. URL prod : https://casaventuras.com/tours/catamaran — cliquer "Book this tour", calendrier doit charger des disponibilités réelles depuis Bokun. | ✅ |
| 09 | **Paiement Stripe sécurisé (PCI-DSS via Bokun)** | (FEAT/checkout) | Champ carte Stripe Elements wired dans CheckoutPanel, soumission via `app/api/checkout/submit/route.ts` → Bokun (PCI-DSS compliant). Mode dev mock pour tests sans charge réelle. | `07f21e4` | Voir `components/CheckoutPanel.tsx` + `app/api/checkout/submit/route.ts`. Test : ouvrir https://casaventuras.com/tours/el-yunque, choisir date, "Confirm booking" → champ carte Stripe doit apparaître. | ✅ |
| 10 | **Google Analytics 4 + Consent Mode v2 + GTM** | (FEAT/analytics) | GA4 (ID `G-02DN83KF2B`) avec Consent Mode v2 deny-by-default, banner cookies CCPA/GDPR-compliant, événements funnel (`tour_view → purchase`), enrichissement géo via headers Cloudflare (PR-local vs touriste). | `3826571` + `27d1536` + `f3ba10c` | Test : ouvrir https://casaventuras.com en navigation privée, accepter banner, devtools Network → vérifier requête `g/collect` vers `www.google-analytics.com` avec param `gcs=G111` (consent granted). | ✅ |
| 11 | **Sécurité (CSP + HSTS + middleware + reporting)** | D-021 | Middleware Next.js avec Content-Security-Policy stricte, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy. Endpoint `/api/csp-report` pour violations. SRI sur Bokun loader = risque accepté (D-021). | `dd4a4fc` (middleware initial) | `curl -I https://casaventuras.com \| grep -E "content-security\|strict-transport\|x-content-type"` doit retourner les 3 headers. CSP report : ouvrir devtools Network filter "csp-report". | ✅ |
| 12 | **Pages légales tri-locale (Privacy + Terms + Cookies)** | (FEAT/legal) | 3 pages légales dans 3 langues, conformes Ley 39 PR + Ley 111-2005 + CalOPPA + GDPR + ePrivacy Directive. Schema.org WebPage. Contenu sourcé `lib/cms/data/legal.{en,fr,es}.ts`. | `151adf3` (privacy+terms) + `24d89dd` (cookies) | URLs prod : https://casaventuras.com/{en,fr,es}/{privacy,terms,cookies} = 9 pages. Outil : https://search.google.com/test/rich-results?url=https://casaventuras.com/en/privacy → schema WebPage détecté. | ✅ |
| 13 | **SEO Schema.org enrichi (8+ types)** | D-025 | Schema.org JSON-LD complet : `TravelAgency` (Organization), `Person` (founders Elie + Hugo), `FAQPage`, `Service` / `TouristTrip`, `WebSite` SearchAction, `BreadcrumbList`, `Article` / `BlogPosting`, `sameAs` OpenCorporates + Instagram + LinkedIn. Cross-refs `@id`. | `2a8371b` (Schema enrichi) | Outil officiel : https://search.google.com/test/rich-results?url=https://casaventuras.com → doit lister 8+ items. Schema validator : https://validator.schema.org/?url=https://casaventuras.com. | ✅ |
| 14 | **GEO (Generative Engine Optimization) pour LLMs** | (GEO commits) | Optimisations spécifiques crawlers IA (Perplexity, ChatGPT Search, Google AI Overviews, Bing Copilot) : `robots.txt` allow GPTBot/PerplexityBot/ClaudeBot, `TouristTrip.sameAs` cross-link OTA, `PropertyValue` typed pickup, decision criteria surface. | `1b51e4e` + `3b4350d` + `472d705` | `curl https://casaventuras.com/robots.txt \| grep -E "GPTBot\|PerplexityBot\|ClaudeBot"` → User-agent allowed. Test : poser à Perplexity "best small group tours San Juan Puerto Rico" → Casa Venturas doit apparaître dans citations. | ✅ |
| 15 | **Blog 14 articles tri-locale (Schema enrichi + photos)** | D-025 | 14 articles tri-locale (`articles.{en,fr,es}.ts`) publiés, schema `BlogPosting` + `Article`, heroImage assignée (mix HD project + Unsplash libre droits), parité titres + body block count enforcée par `articles.test.ts`. | `04a0278` (expansion 14 articles) | `node --test lib/cms/data/articles.test.ts` → must pass. URLs : https://casaventuras.com/en/guides + /fr/guides + /es/guides. Validator : https://validator.schema.org/?url=https://casaventuras.com/en/guides/el-yunque-what-to-bring. | ✅ |
| 16 | **Migration SEO `micasaventuras.com` → `casaventuras.com`** | D-024, D-026 | Bascule du domaine SEO (Weebly legacy → Next.js prod) via 308 redirects page-par-page. Cause #1 stratégie avril 2026 (mauvais domaine indexé) levée. 4 actions externes P1 done (GBP, GSC, OTAs URL sync). | `git log --grep="D-024\|migration" --oneline \| head -3` | `curl -I https://micasaventuras.com/tours/el-yunque` → doit retourner `308 Permanent Redirect` vers `https://casaventuras.com/tours/el-yunque`. Vérifier GSC : Google Search Console > Coverage. | ✅ |
| 17 | **Déploiement Cloudflare Worker (compte Elie 42f1ff5c…)** | D-023 | Production hébergée sur Cloudflare Pages/Worker, branche `main` → déploiement auto, edge global. Compte Cloudflare = celui d'Elie (pas Bccecorp), token scopé via `cv-next/.env.cloudflare`. | `ac61d99` (deploy guide) | `cd cv-next && wrangler deployments list` → liste les déploiements récents. URL Cloudflare dashboard : https://dash.cloudflare.com/42f1ff5c.../pages → projet `casaventuras`. | ✅ |
| 18 | **Retrait cliff jumping (catalogue + legal + Cavi + blog)** | D-027 | Suppression définitive de l'activité "cliff jumping" du tour El Yunque (sécurité, simplification) : tours/highlights/FAQs/Cavi intents/legal disclosure/blog photos. Reviews TripAdvisor verbatim conservés (cohérence éthique). | `git log --grep="cliff\|D-027" --oneline \| head -3` | `grep -rni "cliff jump\|salto de acantilado\|saut de falaise" lib/ app/ --include="*.ts" --include="*.tsx"` → 0 occurrence hors `reviews.{en,fr,es}.ts` (verbatim préservé). | ✅ |
| 19 | **Pivot vouvoiement complet FR + ES (12 fichiers, ~60 corrections)** | D-029 | Migration éditoriale tutoiement → vouvoiement (FR `vous/votre`) / usted ES (3e pers sg). 12 fichiers customer-facing : 10 CMS+pages+cavi (commit `1fa528b`) + 2 messages i18n (commit `f33cdfc`). 3 cycles `kionos-verifier` indépendants (Δ DPB6 : 0.31 → 0.04 → 0.00). Reviews verbatim préservés (cohérent D-027). | `1fa528b` + `f33cdfc` | `git diff 45ee020..HEAD -- 'lib/cms/data/legal.es.ts' 'messages/es.json' \| head -100` → voir les substitutions tu→usted. URL : https://casaventuras.com/es/contact → `h1` doit dire "Hable con personas" (pas "Habla"). Lire aussi `grep -A 30 "^### D-029" decisions.md` pour le contexte stratégique + leçon méthodologique scope d'audit. | ✅ |

---

## 3. Vérifications externes (outils tiers officiels)

| Outil | URL | Ce qu'il vérifie |
|-------|-----|------------------|
| Google Rich Results Test | https://search.google.com/test/rich-results?url=https://casaventuras.com | Schema.org rich snippets détectés (Organization, FAQ, Reviews, etc.) |
| Schema.org Validator | https://validator.schema.org/?url=https://casaventuras.com | Validité syntaxique des JSON-LD |
| Google Search Console | https://search.google.com/search-console?resource_id=https%3A%2F%2Fcasaventuras.com%2F | Indexation + couverture + Core Web Vitals + sitemap |
| Bing Webmaster Tools | https://www.bing.com/webmasters/sites/casaventuras.com | Indexation Bing (alimente ChatGPT Search) |
| PageSpeed Insights | https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fcasaventuras.com | LCP, FID, CLS, performance mobile/desktop |
| OpenCorporates | https://opencorporates.com/companies/us_pr/casaventuras-llc | Entité légale "Casa Venturas LLC" vérifiable (signal E-E-A-T pour LLMs) |
| TripAdvisor profil | https://www.tripadvisor.com/Attraction_Review-g147320-d21156167-Reviews-Casa_Venturas-San_Juan_Puerto_Rico.html | 5.0★ · 1458 avis · #10/152 San Juan |

---

## 4. Tests automatisés en place

Le repo expose une suite de tests qui peut être lancée à tout moment par le client :

```bash
cd cv-next
npm test                                          # 520 tests / 15 suites
node --test lib/cms/data/articles.test.ts         # Parité tri-locale articles
node --test lib/cms/data/faqs.test.ts             # Parité tri-locale FAQ
node --test lib/cms/data/reviews.test.ts          # Reviews verbatim intacts
node --test lib/cms/data/tours-vs-bokun.test.ts   # Cohérence CMS ↔ Bokun snapshot
node --test components/Nav.test.ts                # Navigation tri-locale
node --test components/ChatWidget.test.ts         # Cavi intents matching
node --test lib/security/csp.test.ts              # CSP strictness
```



Résultat attendu de `npm test` : **520 passed / 0 failed / 0 skipped**.

---

## 5. Statut consolidé du projet (radar à 5 axes)
| Axe | Statut | Évidence |
|-----|--------|----------|
| **Fonctionnel** (booking + paiement + chatbot opérationnels) | ✅ | Livrables #08 #09 #06 |
| **i18n** (3 langues complètes EN/FR/ES) | ✅ | Livrable #07 |
| **SEO/GEO** (Schema enrichi + crawlers IA allowed + sitemap) | ✅ | Livrables #13 #14 #15 |
| **Légal** (Privacy + Terms + Cookies + sécurité headers) | ✅ | Livrables #11 #12 |
| **Production** (Cloudflare + domaine custom + migration SEO) | ✅ | Livrables #16 #17 |

**Verdict global** : Site Casa Venturas Next.js en production, indexé, sécurisé, multilingue, intégré Bokun pour la réservation, optimisé pour les moteurs génératifs IA. 28 décisions stratégiques formalisées dans `decisions.md`. 320 commits sur 5 semaines (rythme moyen ~9 commits/jour ouvré).

**Réserves connues / suivi recommandé** :
- D-021 : SRI non appliqué sur loader Bokun (risque accepté, à reévaluer si Bokun expose un hash stable)
- D-028 : Refactor Currency/Money/Pricing abandonné (acceptable en l'état, à reprendre si scaling international au-delà USD)
- Visual QA navigateur post-vouvoiement #19 sur `/es/contact` recommandé (livrable récent, statut testé via grep + lecture ligne-par-ligne mais pas screenshot)

---

## 6. Pour aller plus loin

| Document | Contenu |
|----------|---------|
| `cv-next/decisions.md` | 28 décisions stratégiques formalisées (contexte, motivation, alternative envisagée) |
| `cv-next/CLAUDE.md` | Charte de travail (palette, typo, conventions, règles) |
| `cv-next/docs/bokun-setup-client.md` | Setup Bokun côté client (channels, Stripe, pickup) |
| `cv-next/docs/client-pre-launch-checklist.md` | Checklist pré-lancement (DNS, GSC, GBP, OTAs) |
| `cv-next/docs/seo-strategy-elie-2026.{html,pdf}` | Stratégie SEO globale partagée avec Elie |
| `cv-next/docs/guide-elie-dns-email-bing.{html,pdf}` | Guide DNS + email + Bing pour Elie |
| `cv-next/docs/i18n-translation-contract.md` | Contrat de traduction (parité tri-locale, invariants) |
| `cv-next/docs/seo-action-checklist-2026-05.md` | Checklist actions SEO du milestone 2026-05-23 |

---

*Document généré le 2026-05-23 — sha HEAD `f33cdfc`. Pour mise à jour : refaire passer le script `git log --oneline --reverse \| head` et ajouter les nouvelles entrées D-NNN de `decisions.md`.*
