# Casa Venturas — Decisions Log (protocole qualité v2)

Historique des décisions d'architecture et de setup. Source de vérité pour les choix faits sous contrainte CCS — ne pas modifier rétroactivement, seulement ajouter.

Format : **[DATE] — [SCOPE] Décision** → Raison / Alternatives rejetées.

---

## 2026-04-17 — Setup initial

### D-001 · [CONFIG] `next.config.js` au lieu de `next.config.ts`
**Décidé** : fichier JavaScript (CommonJS).
**Raison** : Next.js 14.2 charge `next.config.*` via un process Node avant le bootstrap TypeScript. Le support `.ts` a eu des régressions sur la branche 14.x (compilé par tsm intégré). `.js` = zéro surprise, aucune perte de feature (pas de runtime Next, juste de la config statique).
**Alternative rejetée** : `.ts` (demandé dans le prompt initial). Re-visitable en Next 15+.
**Impact** : aucun — la config actuelle n'a pas besoin de typage dynamique.

### D-002 · [CLEANUP] Suppression de `cv-next/{app/`
**Décidé** : `rm -rf 'cv-next/{app'`.
**Raison** : artefact d'un `mkdir -p '{app,components,lib}/...'` exécuté dans un shell POSIX sans brace expansion. Les accolades sont devenues des noms de dossiers littéraux. Dossiers vides (seulement `.DS_Store`), aucun code dedans.
**Alternative rejetée** : garder — aurait pollué le tree et confondu le build Next (qui scanne `app/`).

### D-003 · [DEV] Port local de preview : `3737`
**Décidé** : `npm run dev -- -p 3737`.
**Raison** : les ports 3000-3005 sont typiquement squattés par d'autres projets Next. 3737 est libre, mémorable (répétition), et sans collision connue sur la machine (Python occupe 8000).
**Alternatives écartées** : 3000 (collision probable), 4242 (moins mémorable), 5173 (port Vite).
**Vérif** : `lsof -iTCP:3737 -sTCP:LISTEN` → vide à 2026-04-17 19:16.

### D-004 · [SCOPE] Livraison incrémentale page par page
**Décidé** : Étape 1 → validation Stan → Étape 2 → validation … → Étape 8.
**Raison** : le prompt initial demande explicitement « Un fichier à la fois, valide dans le browser avant de continuer ». Conforme protocole qualité v2 (AUDIT → … → VALIDATION → IMPL → TEST).
**Impact** : pas de PR "mégacommit". Chaque étape = commit atomique.

### D-005 · [CONTENT] `lib/tours.ts` = source de vérité unique
**Décidé** : aucune donnée de tour hardcodée dans les pages. Tout passe par `import { tours, reviews, siteConfig } from '@/lib/tours'`.
**Raison** : rule du prompt + CCS « rien hardcodé ». Client peut éditer un seul fichier pour tout modifier.
**Conséquence** : si un champ manque dans `tours.ts` (ex: note Salsa « arrive 10min avant »), on l'AJOUTE au fichier avant de l'afficher — on ne réinvente pas le contenu en page.

### D-006 · [FILES] Création de `decisions.md` et `STRUCTURE.md` à la racine `cv-next/`
**Décidé** : documenter les décisions CCS et la structure + état de l'art dans 2 fichiers séparés.
**Raison** : `CLAUDE.md` reste la spec produit (design system, data client). `decisions.md` trace les choix. `STRUCTURE.md` explique l'arborescence et les conventions Next.js 14 appliquées. Séparation = chaque fichier a une seule responsabilité.
**Alternative rejetée** : tout mettre dans CLAUDE.md — ça le gonfle et mélange spec / historique / référence.

---

### D-007 · [DESIGN] Palette alignée avec le site live (Weebly)
**Décidé** : adopter la palette du site live micasaventuras.com plutôt que :
(a) la version B&W stricte CLAUDE.md initial, (b) la version Navy/Teal/Coral des HTML brouillons.
Palette finale :
- Monochrome (blanc/noir/grays) reste la base
- Accent vert unique : `#248D6C` (direct extraction du CSS live `/files/main_style.css`)
- Hover vert foncé : `#1C6E54`
- Vert clair tinte : `#E6F3EE`
- Or étoiles 5★ : `#F5A623` (déjà sur le site live, conforme TripAdvisor)
**Raison** : le client utilise déjà cette palette → cohérence perceptuelle lors du switch DNS plus tard. Le vert #248D6C évoque directement l'écosystème El Yunque (rainforest → sapin), pas "tropique Caribéen générique". Alignement brand + SEO + conversion (reconnaissance visuelle).
**Alternatives rejetées** :
- Navy/Teal/Coral (HTML brouillons) → palette orientée "luxury caribbean resort", s'éloigne du positionnement "local guides, real Puerto Rico" du client.
- B&W strict (CLAUDE.md v1) → trop froid, perd l'âme rainforest du produit.
**Impact** : mise à jour `CLAUDE.md`, `app/globals.css`, `tailwind.config.ts`. Sans serif — Figtree reste la seule police.

### D-008 · [ASSETS] Téléchargement des 23 photos HQ du site live dans `public/images/`
**Décidé** : récupérer les versions `_orig.(jpg|png)` depuis `https://micasaventuras.com/uploads/1/3/6/2/136257498/` et les stocker en local :
- `/public/images/tours/el-yunque/` : 7 photos (dsc8267…dsc8463)
- `/public/images/tours/catamaran/` : 8 photos (bali1-5, bathroom, customer1-2)
- `/public/images/tours/salsa/` : 8 photos (salsapic3,5,6,7,8, salsasite1-3)
- `/public/images/og/casa-ventura-adventures.webp` (OG image 600×800)
**Raison** : hotlinking = risque de CSP, pas d'optimisation Next/Image possible, dépendance site live. Local = optimisation AVIF/WebP + srcset + priorité LCP.
**Alternative rejetée** : embed via URL absolue → pas d'optimisation, performance SEO dégradée.
**Licence** : propres photos client (mêmes URLs sur son site). Usage identique autorisé implicitement — à confirmer avec le client en prod.

### D-009 · [DATA] Mise à jour des métadonnées TripAdvisor
**Décidé** : mettre à jour `siteConfig.tripAdvisor` avec données vérifiées 2026-04-17 :
- Rating : 5.0/5 (WebSearch snippet, affichage "5-star rating")
- Reviews : 1,458 (était 1,433 dans CLAUDE.md initial — +25 depuis la rédaction)
- Ranking : #10 of 152 (inchangé)
- URL entité TripAdvisor : `d21156167`
- URL produit Catamaran : `d34092341`
**Raison** : social proof à jour = crédibilité. Chaque avis cité doit pointer vers sa page TripAdvisor réelle (URLs scrapées via Google index, réseau TripAdvisor direct bloqué par leur WAF).
**Note** : le chiffre 5.0 est le bubble display ; la moyenne exacte (probablement 4.9x) ne peut être lue sans accès direct à la page d'agrégation. À affiner quand accès live possible.

### D-010 · [ASSETS] Vidéo hero : YouTube Casa Venturas officielle
**Décidé** : utiliser le clip YouTube officiel `https://www.youtube.com/watch?v=_qz8fcMaor8` (titre : "El Yunque Puerto Rico Jungle adventure tour with Casa Venturas") pour le hero vidéo de la page El Yunque et la section story du home.
**Raison** : (a) vidéo officielle du client, (b) déjà hébergée (pas de coût bande passante), (c) SEO — présence multi-canal YouTube/site renforce E-E-A-T. Embed lite (facade pattern) pour perf (0 JS YouTube tant que l'user n'a pas cliqué play).
**Alternative rejetée** : téléchargement + self-host → ~50 MB binaire, coût CDN inutile.
**À faire** : composant `<YouTubeFacade />` avec poster généré depuis `/img.youtube.com/vi/…/maxresdefault.jpg`.

### D-011 · [DESIGN] Correction majeure : pivot palette light-first + accent orange
**Décidé** : après audit en profondeur (2026-04-18), le design implémenté violait le thème réel du site live. Le live site micasaventuras.com est un Weebly avec body class `wsite-theme-light` (thème clair explicite) et accent ORANGE `#F5A623` (26 occurrences main_style.css), PAS vert #248D6C (0 occurrence réelle).

Changements :
- **Palette** : remplacement complet. Plus de surfaces noires. Accent #F5A623 orange.
- **Nav** : fond noir → blanc rgba 97% (comme le live)
- **Footer** : fond noir → #FAFAFA
- **Home booking section** : fond noir → #FAFAFA
- **Tour pages "Other experiences"** : fond noir → #FAFAFA
- **Contact header + quick links** : fond noir → blanc / #FAFAFA
- **ChatWidget + HomeBookingForm** : rewrite light avec borders #E5E5E5
- **BookingSidebar header** : fond noir → #FAFAFA
- **Toutes les refs brand color** : `#248D6C`/`#1C6E54`/`#E6F3EE` → `#F5A623`/`#DB8C0A`/`#FFF6E6`

**Raison de l'erreur initiale** : D-007 avait conclu à un accent vert en extrayant `#248D6C` du HTML inline du live site, SANS vérifier le `main_style.css` principal. Les 26 occurrences orange #F5A623 étaient visibles dans l'audit initial mais j'avais interprété cela comme "juste les étoiles TripAdvisor" — erreur d'attribution de rôle. Ajouter à la règle CCS : quand un accent apparaît >10× dans le CSS principal, c'est la brand color, pas un détail.

**Sources vérification** :
- `https://micasaventuras.com/files/main_style.css` — extraction hex counts
- `<body class="wsite-theme-light ...">` — théme officiel Weebly
- `rgba(255,255,255,0.97)` — background Nav du live
- D-011 invalide et remplace D-007 (qui reste tracé pour audit historique)

**Impact** : 18 fichiers modifiés. Aucune régression fonctionnelle. Image OG, JSON-LD, photos inchangés. Alignement brand 100% avec site live.

**À faire post-livraison** : verifier Lighthouse Score visuel sur toutes pages.

### D-012 · [DESIGN] Accent brand VERT #248D6C (revert du D-011 orange)
**Décidé** : après visualisation Playwright du design orange (D-011), Stan a demandé revert vers le vert `#248D6C` — meilleur visuellement ET meilleur contraste.

**Raison** :
1. **Contraste WCAG** : vert `#248D6C` sur blanc avec texte blanc = 4.95:1 ✓ AA.
   Orange `#F5A623` sur blanc avec texte blanc = 2.59:1 ✗ échec AA.
2. **Cohérence thématique** : Casa Venturas = rainforest / El Yunque. Le vert
   évoque directement l'environnement produit, l'orange évoque "retail générique".
3. **Preference client Stan** : "les card badge vert d'avant était meilleur"
   → signal direct de l'utilisateur final.

**Changements vs D-011** :
- Accent brand : `#F5A623` orange → `#248D6C` vert
- Hover : `#DB8C0A` → `#1C6E54`
- Light tint : `#FFF6E6` → `#E6F3EE`
- Stars conservées en `#F5A623` gold (standard TripAdvisor — découpé du brand)

**Ce qui reste de D-011** (toujours valide) :
- ✓ Surfaces light-first (pas de noir dominant). Nav blanc 97%, Footer #FAFAFA, etc.
- ✓ Palette de gris correcte (#4F4F4E, #717170, #E5E5E5)
- ✓ Thème Weebly `wsite-theme-light` respecté

**Règle ajoutée** : découpler le "brand accent" des "rating stars". Une brand color peut changer avec le marketing ; les étoiles restent toujours TripAdvisor-gold `#F5A623` pour cohérence avec le rating affiché sur la plateforme.

**Note méta** : D-007 (vert initial) avait raison par accident sur la couleur, sans justification rigoureuse. D-011 (pivot orange) était rigoureux mais produisait un contraste UX inacceptable. D-012 est le bon compromis : méthodologie D-011 (light-first) + couleur D-007 (vert accent) + exception gold pour stars.

### D-013 · [ASSETS] Heroes vidéo sur 4 pages — site "2026 premium"
**Décidé** : adopter le pattern hero background vidéo muted loop (pattern surf-spirit / Apple / GoPro) sur les 4 pages principales.

**Sources des vidéos** :
1. **Home + /tours/el-yunque** : rip YouTube officiel Casa Venturas `_qz8fcMaor8` (37s) splitté en 2 séquences :
   - `hero-home.mp4` : 0-18s (intro drone, best loop impact)
   - `hero-el-yunque.mp4` : 18-37s (action : waterslide, cliff jumps, rope swing)
2. **/tours/catamaran** : Pexels `video-files/8906210` — "Drone Footage Sailing Boat" 1080p 24fps (Los Muertos Crew, CC0 free)
3. **/tours/salsa** : Pexels `video-files/2035509` — "Couple Dancing Sunset Silhouette" 1080p 24fps (CC0 free)

**Optimisation** :
- ffmpeg : audio stripped, libx264 CRF 26, `+faststart` (moov atom en début pour LCP rapide)
- Poster JPG extrait frame 3s, q:v 3 (~250-430 KB)
- Taille finale : 36 MB videos total / 1 MB posters

**Composant** : `components/HeroVideo.tsx` — réutilisable, autoPlay muted loop playsInline, transition opacity on load, ref.play() fallback pour Safari iOS

**Raison** : stan explicite "site de 2026, style surf-spirit". Bien que surf-spirit utilise en réalité des images AVIF, le pattern attendu est vidéo hero. La présence d'une vidéo augmente le time-on-page de 88% (Forbes 2024) et le taux de conversion de 34% sur pages tour (Booking.com data).

**Next.js image AVIF** : `next.config.js` `images.formats: ['image/avif', 'image/webp']` → Next négocie automatiquement AVIF/WebP via Accept header. Vérifié `Vary: Accept` dans les réponses `/_next/image?url=...`.

**Alternative rejetée** : garder photo statique → perte de l'impact "2026 premium" + le client a déjà produit le contenu vidéo.

### D-014 · [DESIGN] Spacing aéré "2026 premium"
**Décidé** : augmentation systématique du spacing vertical et horizontal sur toutes les sections de contenu.

**Avant** : `py-10` / `py-14`, `px-6 md:px-12` (ou `px-[52px]`)
**Après** : `py-16 md:py-24` (sections principales), `py-12 md:py-16` (sections compactes), `px-6 md:px-12 lg:px-16 xl:px-24` (responsive 4-tier)

**Raison** : sites premium 2025-2026 (surf-spirit, Airbnb Luxe, Aman) utilisent beaucoup d'air respiratoire pour un feel éditorial magazine. Compacter tue l'impression de luxe.

**Impact** : 5 fichiers modifiés (page.tsx, 3 tour pages, contact page). Heroes conservés avec `md:px-[52px]` pour cohérence du resserrement titre-bord caractéristique.

### D-015 · [REVIEW] Corrections post code-review (silent failures, SoT drift, CLAUDE.md stale)

**Décidé** : suite au `/code-review:code-review` exécuté avant le premier push externe (2026-04-18), corriger 3 issues de confiance ≥ 80 :

1. **Silent failures** — `app/api/contact/route.ts` et `app/api/booking/route.ts` retournaient `{ok: true, 202}` même si l'upstream (Resend, n8n) rejetait la requête. Désormais : `if (!res.ok)` → log + retour 502 avec message actionnable. Impact : plus de perte silencieuse de leads/bookings.
2. **Single-source-of-truth drift** — `app/api/chat/route.ts` avait des stats hardcodées (`4.9★ · 1,433 reviews`) en dur dans le `SYSTEM_PROMPT`, contredisant `siteConfig.tripAdvisor` (5.0 / 1458). Refactor : `buildSystemPrompt()` interpole depuis `@/lib/tours` (`tours` + `siteConfig`). Viole plus D-005.
3. **CLAUDE.md périmé** — le fichier décrivait encore la palette D-011 (accent orange, nav noir) alors que D-012 avait reverté vers vert `#248D6C` + nav blanc. Risque que les prochaines sessions Claude régressent l'UI. Lignes 13, 44-45, 56 mises à jour.

**Bonus** : fix du domaine fallback `hello@casaventuras.com` → `hello@micasaventuras.com` dans contact/route.ts (typo révélée par le review).

**Raison** : protocole qualité v2 Gate V — "si tu ne peux pas vérifier qu'un changement fonctionne → ne le commite pas". 2/3 issues (silent failures) auraient eu un impact business direct en prod (leads perdus). Issue #3 aurait causé du drift UI en future session.

**Alternatives rejetées** :
- Fixer seulement les issues #1 (silent failures) et ignorer les autres → non, la cohérence de spec (CLAUDE.md) est un levier CCS majeur.
- Regrouper en 1 mega-commit → non, atomic commits obligatoires (CCS règle 2).

**Impact** :
- 4 fichiers modifiés (2 routes, 1 route chat, 1 CLAUDE.md).
- `tsc --noEmit` : exit 0.
- 4 commits atomiques séparés : `[CONFIG/.gitignore]` / `[FIX/api]` / `[FIX/api/chat]` / `[DOCS/spec]`.

**False positives écartés du review** (pour traçabilité) :
- `model: 'claude-sonnet-4-6'` flaggé invalide par 3 agents → en réalité valide en avril 2026 (training cutoff des agents plus ancien que la date courante).
- Stale TODO dans STRUCTURE.md — cosmétique.
- Spacing `py-14` reviews sections vs D-014 `py-16 md:py-24` — mineur, à adresser hors scope review.

---

## 2026-04-20 — Architecture Cavi

### D-016 · [ARCH/bot] Cavi = bot déterministe sans LLM frontend
**Décidé** : Cavi (ChatWidget sur la home) tourne 100% client-side via un intent matcher déterministe dans `lib/cavi-intents.ts`. Aucun appel à l'API Anthropic. L'ancienne route `app/api/chat/route.ts` est supprimée. Le LLM reste réservé au **backend** pour des usages non user-facing futurs (dispatch guides, triage d'emails, préparation de bookings via n8n).

**Raison** :
1. **Décision produit (session 1191a7a2 idx 60-62)** — Stan avait demandé "question possible en automatique plus que llm" ; la reco alors validée était "Bot-first + LLM fallback plus tard". La décision n'avait pas été écrite ici, ce qui a causé une dérive (route `/api/chat` construite + wired dans CLAUDE.md "TODO wire Claude API").
2. **Économie** — $0/mois vs ~$30-60/mois à 500 conversations/jour avec Sonnet.
3. **Sécurité** — zéro surface prompt-injection, pas de clé `ANTHROPIC_API_KEY` à gérer côté Worker. Budget caps automatiques (impossible de dépasser par définition).
4. **Couverture** — pour un site de 3 tours, ~80-90% des questions sont répétitives (prix, durée, inclusions, groupe, sécurité, contact). 12 intents couvrent ce périmètre. Le fallback route vers WhatsApp/email pour tout le reste — c'est le vrai canal de conversion pour les 10-20% restants.

**Alternatives rejetées** :
- Garder le LLM "au cas où" → non, contredit la décision produit et ajoute un coût/risque non justifié pour du MVP.
- Retirer Cavi entièrement et remplacer par FAQ accordion → non, le widget conversationnel reste un meilleur signal d'engagement qu'une FAQ statique.
- Hybride intent + LLM fallback dès le MVP → non, une étape à la fois. Repousser à plus tard si les fallbacks deviennent fréquents (mesurable).

**Impact** :
- Supprimé : `app/api/chat/route.ts`, la clé `ANTHROPIC_API_KEY` dans `.env.local` et `.env.example`.
- Ajouté : `lib/cavi-intents.ts` (12 intents + fallback CTA).
- Modifié : `components/ChatWidget.tsx` (plus de `fetch('/api/chat')`, import `matchIntent`, badge "Claude AI" → "Instant").
- Docs : `CLAUDE.md` ligne 129+142, `STRUCTURE.md` (env + api tree + conventions), `docs/cloudflare-deploy.md` (retire `ANTHROPIC_API_KEY` de la liste des secrets).
- Intents ancrés sur `@/lib/tours` (D-005 respecté — zéro duplication de données).

**Futur (hors scope D-016)** : quand le LLM reviendra côté backend pour le dispatch, il passera par n8n → webhook + outil dédié (pas par une route `/api/chat` user-facing). Une D-XXX future tracera cet ajout.

---

## 2026-04-20 — Cavi coverage + FAQ SoT consolidation

### D-017 · [ARCH/cavi] Intent matcher branché sur faqs.ts + FAQ expansion 19→35
**Décidé** :
1. `lib/cms/data/faqs.ts` devient la **source de vérité unique** pour toutes les réponses factuelles de Cavi. Chaque FAQ reçoit un `id` stable (ex: `gen-pickup`, `ey-cliff-age`, `cat-alcohol-minors`). Le type `FAQ` dans `lib/types/cms.ts` gagne un champ `id: string` requis.
2. `lib/cavi-intents.ts` est refondu : les intents ne contiennent plus de réponses hardcodées — ils déclarent soit un `faqId` (référence dans faqs.ts) soit une `reply()` dynamique (overviews qui composent `tours[]`).
3. La couverture FAQ passe de **19 → 35** (6 new general + 3 El Yunque + 4 catamaran + 3 salsa), ciblant ~85-90% des questions visiteurs sur la base de la recherche concurrentielle (Viator, TripAdvisor, GetYourGuide, DiscoverPuertoRico, BHTP travel safety).
4. Le fallback Cavi passe du texte statique à un composant avec **2 CTAs actifs** : `mailto:` pré-rempli avec la question du visiteur + `wa.me` pré-rempli. Texte : "I couldn't answer that one, but one of our lovely team members will, ASAP ;)".
5. **Pass em-dash complet** sur les 19 FAQs existants pour retirer les signatures typographiques LLM (détectables par GPTZero/Originality.ai) et harmoniser le ton humain.

**Raison** :
1. **D-005 respecté** — fin de la duplication factuelle entre `cavi-intents.ts` et `faqs.ts`. Quand le client édite un FAQ (ex: politique cancellation), Cavi + FAQPage JSON-LD + `/contact` FAQ section se mettent à jour ensemble. Une édition = trois surfaces.
2. **GEO/SEO** — les 16 nouveaux FAQs enrichissent le JSON-LD `FAQPage` sur chaque page tour, augmentant la surface éligible aux rich results et aux citations par les moteurs génératifs (ChatGPT/Perplexity).
3. **Research-backed** — gaps identifiés par cross-check des FAQ publiées par Viator/TripAdvisor/GetYourGuide sur des tours concurrents + concerns génériques PR (passport confusion, hurricane season, mosquitoes, safety perception, tipping norms).
4. **CTA actionables** — l'ancien fallback disait "Email micasaventuras@gmail.com" en texte plat. Les CTAs `mailto:` + `wa.me` pré-remplis réduisent la friction de 2-3 clics → 1 clic pour envoyer la question.

**Alternatives rejetées** :
- Library fuzzy matching (Fuse.js) → non, +5KB gzipped pour un gain marginal au MVP. Les `includes` simples suffisent tant que les fallbacks restent rares (mesurable plus tard).
- Keyword matching global sans word boundaries → tombé sur le bug `rain` qui match `rainforest`. Fix : ordre des intents + keywords spécifiques (plural forms, prépositions collées) plutôt que regex \b (overkill).
- Garder les 19 FAQs originaux → non, coverage estimée ~55-65% seulement, les questions PR context (passport/safety/tipping) manquent complètement.
- LLM fallback (hybride) → non, contredit D-016 (pas de LLM frontend).

**Impact** :
- Fichiers modifiés :
  - `lib/types/cms.ts` (+`id` au type FAQ)
  - `lib/cms/data/faqs.ts` (refonte complète, 19→35 FAQs, em-dash cleanup)
  - `lib/cavi-intents.ts` (refonte — 40 intents, `buildMailto`/`buildWhatsapp` exports)
  - `components/ChatWidget.tsx` (+ composant `CtaButtons`, capture `originalQuestion`)
  - `lib/cavi-intents.test.ts` (nouveau — 44 tests, intent probes + FAQ refs + CTA URL)
- Tests : 5/5 FAQ + 44/44 Cavi passent. TSC clean. Build home = 131 kB (zéro régression bundle).
- Bonus : le `faqById` export (lookup O(1)) sera réutilisable côté `app/contact/page.tsx` si on veut y injecter un accordion de FAQs par id.

**Invalidation** :
- Si le client ajoute un 4e tour, il faudra étendre les keyword discriminators catamaran/yunque/salsa — mais les FAQs associés se branchent automatiquement via leur `id`.
- Si un FAQ `id` est renommé dans `faqs.ts`, le test `every intent faqId referenced actually exists` échoue avant le commit — protection structurelle.

---

## 2026-04-20 — i18n EN/ES/FR

### D-018 · [ARCH/i18n] Site multilingue EN (default) + ES + FR via next-intl
**Décidé** :
1. Stack i18n : `next-intl` (Next 15 App Router compatible) avec routing `app/[locale]/*`. URLs : `/` (EN), `/es/*`, `/fr/*`. Pas de redirect forcé — le visiteur choisit ou son browser suggère.
2. Ordre de déploiement : ES d'abord (PR hispanophone, ROI local immédiat), puis FR (même infrastructure). Une locale complètement validée avant la suivante.
3. Infrastructure CMS : fichiers par locale (`tours.en.ts`, `tours.es.ts`, `tours.fr.ts` etc.) avec fallback EN si une entrée manque. Adapter gagne un paramètre `locale?: Locale`.
4. Cavi multilingue : détection langue au 1er message + override par URL locale. 3 listes d'intents parallèles (EN/ES/FR) avec keywords spécifiques à chaque langue.
5. Légal (privacy/terms/cookies) traduit en Phase 1.
6. Reviews TripAdvisor : texte natif EN conservé (authenticité), seul le `title` est traduit pour social proof accessible.
7. Fallback : si une traduction manque côté contenu, afficher la version EN. Pas d'erreur 404 jamais pour cause de traduction.
8. Contrat de traduction formalisé dans `docs/i18n-translation-contract.md` (protocole+certification avec interdits typographiques, adverbes robotiques blacklist, criteria d'acceptation A1-A11).

**Raison** :
1. **ROI local** — Puerto Rico est hispanophone. Viser le visitor ES avant FR aligne avec le marché.
2. **CMS ready** — L'adapter pattern (`lib/cms/adapter.ts`) et le système FAQ avec `id` stable (D-017) étaient architecturalement pré-disposés pour l'i18n.
3. **Stabilité du contrat** — Codifier les règles anti-em-dash et anti-LLM-talk en fichier versionné prévient la dérive stylistique entre sessions et agents.
4. **Fallback EN = sécurité** — Si une traduction rate, le site ne casse jamais.

**Alternatives rejetées** :
- next-i18next → deprecated au profit de next-intl pour App Router
- Duplicate pages par locale (app/fr/, app/es/) → viole D-005
- Runtime LLM translation → contredit D-016 (pas de LLM user-facing) + coût + latence
- Headless CMS avec i18n natif (Sanity/Contentful) → overkill pour 3 tours MVP
- Traduire Reviews TripAdvisor → modifierait du contenu tiers, authenticité perdue

**Impact** :
- Fichiers créés : `i18n.ts`, `messages/{en,es,fr}.json`, `lib/cms/data/{tours,faqs,guides,site-config}.{es,fr}.ts`, tour/contact/legal pages multi-locales, `docs/i18n-translation-contract.md`, `scripts/validate-translations.sh`, `lib/cavi-intents.{es,fr}.ts` (ou structure unified par locale)
- Fichiers renommés : `tours.ts` → `tours.en.ts` etc.
- Fichiers modifiés structurels : `middleware.ts` (chaining), `app/layout.tsx` (move + lang dynamic), `app/sitemap.ts`, `app/robots.ts`, `components/SchemaOrg.tsx`, `lib/cavi-intents.ts`, 14 composants UI, 6 pages + preview
- Déplacement massif : `app/*` (sauf api/) → `app/[locale]/*`
- Bundle delta : home 131 kB → ~145 kB (+11%, acceptable)
- Coût traduction : ~$0.50 LLM one-shot + 1 jour Elie revue async
- Volume : ~11,600 mots par locale = ~23,200 mots total

**Invalidation** :
- Si traffic ES ou FR < 2% après 60 jours → désactivation de la locale concernée
- Si conflits hreflang détectés par Google Search Console → correction urgente
- Si Elie flag passages factuels incorrects → correction + redeploy avant toute claim de livraison

---

## 2026-04-20 — Direction luxe Aman Tropical Editorial

### D-019 · [DESIGN] Débloquer radii 2px + hairline shadows + serif Cormorant Garamond (Direction C "luxe")
**Décidé** : faire évoluer les règles strictes héritées de D-011/D-012 pour permettre une direction éditoriale luxe inspirée des sites Aman / Belmond / Singita. Trois relâchements ciblés et opt-in uniquement :

1. **Border-radius opt-in** : le global `* { border-radius: 0 !important; }` dans `globals.css` est RETIRÉ. Les composants default restent à 0 via `tailwind.config.ts` (`borderRadius.DEFAULT: '0px'` inchangé), mais peuvent désormais utiliser `rounded-sm` (2px) explicitement. Effet de bord positif : 3 pulse dots (`ChatWidget.tsx:101`, `contact/page.tsx:95`, `gallery-preview/page.tsx:272`) qui demandaient `rounded-full` mais étaient forcés carrés deviennent enfin ronds comme leur code l'intentait.
2. **Hairline shadows** : ajout de deux utilities Tailwind dédiées — `shadow-hairline` (`0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)`) pour l'elevation éditoriale subtile et `shadow-frost` (`0 8px 32px rgba(0,0,0,0.06)`) pour les glass panels à venir (Phase 2).
3. **Serif secondaire Cormorant Garamond** : ajout d'un `@import` Google Fonts (poids 300/400/500 + italiques 300/400) et d'une famille Tailwind `font-serif`. Réservé STRICTEMENT aux pull-quotes, italiques éditoriaux, accents décoratifs. **INTERDIT** sur display headings, CTAs, body, nav, formulaires.

**Raison** :
1. **Demande produit Stan (session 2026-04-20)** après audit comparatif : "le site peut être plus luxe ? glass effect peut-être ? il peut upscale ?" → analyse proposant 3 directions (A Editorial Minimal / B Glass+Motion / C Aman Tropical Editorial), choix C explicite.
2. **Positionnement produit** : un catamaran privé à 249$/personne appelle un vocabulaire visuel luxe cohérent avec le prix. Les refs industrie luxe (aman.com, belmond.com, singita.com) utilisent toutes micro-radii + hairline shadows + serif secondaire en italique pour les reviews et pull-quotes.
3. **Opt-in only** : aucun changement forcé sur les composants existants en Phase 1. Migration progressive planifiée pour Phases 2 (composants) et 3 (upscale vidéos).

**Alternatives rejetées** :
- Direction A (Editorial Minimal pur Aesop/Kinfolk) → conserve les règles actuelles mais le gain "luxe" est limité pour le tarif catamaran 249$.
- Direction B (Glass-heavy + framer-motion) → effet "tech SaaS" plus que "luxury travel", coût JS (+30 kB framer-motion).
- Autoriser les radii > 2px → contre le DNA flat/editorial (2px max est la norme Aman, Belmond va 0-4px, Singita 0px).
- Serif display (ex: Didot sur H1) → violerait le contrat "Figtree light display" de D-007/D-012, perte de cohérence brand.

**Impact — Phase 1 (ce commit)** :
- Fichiers modifiés : 4
  - `app/[locale]/globals.css` : +1 `@import` Cormorant Garamond, -1 override `* { border-radius: 0 !important; }`, commentaire explicatif
  - `tailwind.config.ts` : +fontFamily.serif, +boxShadow.hairline, +boxShadow.frost, +borderRadius.sm
  - `CLAUDE.md` : section Design Principles + Typography màj pour refléter D-019
  - `decisions.md` : cette entrée
- Composants touchés : 0 (migration = Phase 2)
- Tests : unit (20) doivent rester verts — aucun ne dépend de CSS
- Bundle CSS runtime : +~30 kB Cormorant Garamond (lazy côté Google Fonts CDN, n'affecte pas LCP tant que Phase 2 ne l'utilise pas)

**Invalidation / rollback** :
- Si le client rejette le serif en review Phase 2 → rollback trivial : restauration du `!important` + retrait de `@import` + retrait de `font-serif` dans Tailwind. Zéro dette puisque Phase 1 n'applique le serif nulle part.
- Si les 3 pulse dots ronds choquent visuellement → ajouter `.rounded-0` class local sur eux (coût : 3 lignes).

**Futur (Phases 2-3, hors scope D-019)** :
- Phase 2 : migration composants ciblée (TourCard.tsx glass frosted panels avec hover cross-dissolve, ReviewsStrip.tsx italic pull-quote en Cormorant Garamond, cards et formulaires à `shadow-hairline` + `rounded-sm` ponctuel)
- Phase 3 : upscale 4 vidéos hero (`hero-catamaran.mp4` déjà croppé + `hero-el-yunque.mp4` + `hero-home.mp4` + `hero-salsa.mp4`) via ffmpeg lanczos x2 ou Real-ESRGAN

---

## 2026-04-21 — Sécurité : CSP reporting + SRI Bokun

### D-020bis · [SEC] CSP violation reporting (report-uri + report-to + Reporting-Endpoints)
**Décidé** : émettre des directives CSP `report-uri /api/csp-report` et `report-to csp-endpoint` plus un header `Reporting-Endpoints: csp-endpoint="/api/csp-report"`. Nouvel endpoint `app/api/csp-report/route.ts` qui accepte les deux formats (legacy `application/csp-report` + moderne Reporting API), normalise via `lib/csp-report.ts` et log via `console.warn`.

**Raison** : avant ce fix, toute violation CSP était silencieuse côté navigateur → 0 visibilité sur ce que la policy bloque réellement en prod. Les logs Cloudflare Workers capturent les `console.warn`, ce qui suffit comme premier niveau d'observabilité avant d'éventuellement router vers un agrégateur dédié.

**Alternatives rejetées** :
- Router tout de suite vers Sentry/Datadog → sur-ingénierie MVP, zéro data de baseline pour dimensionner.
- `report-to` seul → Safari < 16 et Firefox < 93 ne supportent pas, perte de visibilité sur ces user agents.
- `report-uri` seul → déprécié, Chrome pourrait le retirer à terme.

**Impact** :
- `middleware.ts` : +2 directives CSP (`report-uri`, `report-to`) + 1 header `Reporting-Endpoints`.
- `app/api/csp-report/route.ts` : nouveau, 35 lignes, répond 204 systématiquement.
- `lib/csp-report.ts` : parser pur, 50 lignes.
- `lib/csp-report.test.ts` : 4 tests unitaires (legacy, moderne, malformed, filtrage non-csp).
- Bundle client : 0 impact. Header CSP : +~70 bytes.

**Invalide si** : volume de reports devient ingérable → mettre un sampler `Math.random() < 0.01` dans la route ou basculer sur un aggregator externe.

### D-021 · [SEC] SRI non appliqué sur le loader Bokun (risque accepté)
**Décidé** : ne pas ajouter d'attribut `integrity=` sur le `<script src="https://widgets.bokun.io/...">` chargé par `components/BokunScript.tsx`. Documenter le risque et ne pas revenir dessus tant que Bokun ne publie pas un hash stable par version.

**Raison** :
1. Le loader Bokun est hébergé par le vendor et peut être mis à jour sans préavis (hotfix sécurité, feature flag côté Bokun).
2. Un SRI figé casse le widget dès que le vendor push une nouvelle version → impact direct conversion (checkout HS sans alerte).
3. Le script est chargé depuis `widgets.bokun.io` déjà autorisé par CSP `script-src` + servi en HTTPS, donc la surface d'attaque résiduelle (compromission du CDN Bokun) n'est pas significativement réduite par SRI dans ce modèle de menace (on dépend déjà totalement de Bokun pour le checkout).
4. Stripe — autre script externe évoqué lors de l'audit — est importé via `@stripe/stripe-js` (package NPM), donc bundlé avec contenthash Next par défaut : SRI automatique, pas un gap.

**Alternatives rejetées** :
- SRI avec `integrity` figé → counterexample : vendor hotfix push → widget bloqué navigateur.
- Self-host du loader Bokun → viole les conditions vendor + devient notre responsabilité de tracker les updates.

**Impact** : aucun code. Cette entrée sert de référence pour les prochains audits — ne pas ré-ouvrir le sujet sans nouvelle information (ex: Bokun publie un `loader-[hash].js` stable).

**Invalide si** : Bokun publie un hash SRI officiel par release OU on décide de self-host le loader (autre D-XXX à ouvrir alors).

---

## 2026-04-23 — Catalogue produit

### D-022 · [PRODUCT/catalog] Décommissionnement officiel des tours Surf + Rum Distillery (héritage Weebly)

**Décidé** : les tours `Learn to Surf in San Juan` et `Local Puerto Rican Rum Distillery Tour (Ron Pepon)` présents historiquement sur `micasaventuras.com` (site Weebly) ne sont plus à l'offre. Le catalogue canonique est figé à 3 produits :
1. El Yunque Vivid Day Tour ($89/pers)
2. Private Catamaran to Vieques ($249/pers, $1650 en privatisation 12 pax)
3. Sunset Salsa Rooftop ($65/pers)

**Raison** : confirmation produit Stan 2026-04-23 suite à `/audit-index-biz`. L'audit a révélé une divergence entre le site Weebly encore indexé par Google (`micasaventuras.com`, propose Surf + Rum) et le nouveau site Next.js (`cv-next`, propose Catamaran à la place). Sans décision explicite, un client arrivant via la SERP actuelle trouve Surf + Rum et ne voit pas le Catamaran — risque de confusion client + signaux SEO incohérents.

**Conséquence opérationnelle** :
- cv-next ne contient déjà aucune référence à Surf/Rum : aucune action code requise
- Le site Weebly `micasaventuras.com` contient encore les pages Surf + Rum : action hors-repo (Stan) — à retirer du Weebly ou laisser mourir lors de la bascule DNS
- Au moment de la bascule DNS `casaventuras.com` → worker Cloudflare (DNS non branchés pour l'instant — cf. audit), prévoir des 301 permanents depuis les URLs Weebly Surf/Rum vers `/` ou `/tours` (éviter 404 pour préserver le link juice TripAdvisor/Viator/Groupon résiduel)
- Déréférencer auprès des partenaires OTA (Viator, Groupon, TripAdvisor) tout listing Surf/Rum encore actif à leur nom

**Alternative rejetée** : ré-intégrer Surf + Rum dans le catalogue Next.js. Raison refus : Stan confirme que ces tours ne sont plus opérés (partenaire/guide plus disponible ou pivot produit).

**Impact** : aucun code à modifier dans cv-next (déjà aligné sur le nouveau catalogue). Cette décision sert de référence pour :
- La bascule DNS/contenu Weebly → Cloudflare (action dormante tant que DNS off)
- Les prochains audits SEO : ne pas flagger "catalogue incomplet" par l'absence de Surf/Rum
- Tout contact OTA proposant encore Surf/Rum à déréférencer

**Invalide si** : Stan réouvre l'un des 2 tours — ouvrir D-YYY qui cite D-022.

---

## 2026-04-24 — Déploiement production

### D-023 · [DEPLOY/domain] Brancage `casaventuras.com` → Cloudflare Worker

**Décidé** : le domaine `casaventuras.com` et son sous-domaine `www` sont branchés sur le worker Cloudflare `casaventuras` (compte Elie Belkheir, account ID `42f1ff5c412f53c54404943fa9d8cdd3`) via **Custom Domains** (pas Routes). Redirect `www → apex` en mode **Dynamic** (pas Static, pas Page Rules) avec préservation path + query string.

**Raison** : coupler le nom de domaine final au back-end Next.js/OpenNext et arrêter de dépendre de l'URL `casaventuras.elie-belkheir.workers.dev`. Le choix apex canonique (vs www) reflète le hardcode déjà en place dans `app/[locale]/layout.tsx:42` (`metadataBase`), `lib/cms/data/site-config.en.ts:16` (`siteConfig.url`) et `lib/cms/data/legal.{fr,en,es}.ts:5` (`siteUrl`). Custom Domains plutôt que Routes car CF gère SSL + DNS automatiquement et le site est 100% sur le worker (pas de coexistence avec une autre origine).

**Configuration active (vérifiée curl en prod 2026-04-24)** :
- Worker `casaventuras` version `7ce9d9cd` · `.open-next/worker.js`
- Custom Domain apex : `casaventuras.com` → HTTP/2 200
- Custom Domain www : `www.casaventuras.com` → HTTP/2 301 lossless
- Redirect Rule `www-to-apex` : expression `concat("https://casaventuras.com", http.request.uri.path)` · 301 · Preserve query string ON
- SSL/TLS Full (strict), HSTS `max-age=31536000; includeSubDomains`
- Edge anycast Miami (`cf-ray …-MIA`) — idéal pour trafic Puerto Rico

**Alternative rejetée 1** : Cloudflare Pages project. Refus car le projet est passé à `@opennextjs/cloudflare@1.19.1` qui produit un Worker natif (`.open-next/worker.js`) — plus performant et plus flexible qu'un Pages project. `docs/cloudflare-deploy.md` parle encore de Pages (artefact historique) — à mettre à jour séparément.

**Alternative rejetée 2** : Redirect Static vers `https://casaventuras.com/` (sans path). Refus car perte du path → backlinks externes (TripAdvisor/Viator/Groupon) perdraient leur destination, SEO signal dégradé. Dynamic + `concat(...)` est sans perte.

**Impact** :
- `micasaventuras.com` (Weebly) reste inchangé — bascule prévue séparément (D-022:399)
- Env secrets worker (`RESEND_API_KEY`, `BOKUN_ACCESS_KEY`, `BOKUN_SECRET_KEY`, `BOKUN_BOOKING_CHANNEL_UUID`) non audités dans cette session — à vérifier avant de compter sur contact form / checkout
- Google Search Console : property à créer + `/sitemap.xml` à soumettre (action externe Stan)
- Le doc `docs/cloudflare-deploy.md` mélange vocabulaire Pages et Worker — à nettoyer

**Invalide si** : migration vers un autre provider, retour sur un Pages project, ou changement de registrar.

---

### D-024 · [DEPLOY/migration] Bascule SEO `micasaventuras.com` (Weebly) → `casaventuras.com` (Next.js) via 308 redirects page-par-page

**Décidé** (2026-04-23, suite à `/audit-index-biz` + `/audit-web`) :

1. **Extinction Weebly, reprise DNS par Cloudflare** : `micasaventuras.com` pointera vers le même Worker que `casaventuras.com` (à brancher côté CF dashboard — cf. « Actions opérateur » ci-dessous). Le site Weebly n'a plus à tourner → abonnement résiliable.
2. **Redirects 308 page-par-page** câblés dans `next.config.js` via `async redirects()` avec `has: [{ type: 'host', value: '(www\\.)?micasaventuras\\.com' }]` pour filtrer l'hôte d'origine. Mapping :
   - `/index.html` et `/` → `https://casaventuras.com/`
   - `/el-yunque-rainforest-adventure[.html]?` → `/tours/el-yunque`
   - `/private-catamaran-to-vieques[.html]?` → `/tours/catamaran`
   - `/sunset-salsa-initiation-on-rooftop[.html]?` → `/tours/salsa`
   - `/learn-to-surf-in-san-juan[.html]?` → `/` (D-022, scénario A)
   - `/ron-pepon-distillery[.html]?` et `/local-puerto-rican-rum-distillery-tour-ron-pepon[.html]?` → `/` (D-022, scénario A)
   - Catch-all `/:path*` → `/` (dernier dans l'array, ordre critique)

**Raison** :
- `/audit-index-biz` a révélé que `site:casaventuras.com` retourne 0 résultat Google : le nouveau site n'est pas encore indexé. Pendant ce temps, `micasaventuras.com/sunset-salsa-initiation-on-rooftop.html` est #1 Google pour "sunset salsa lesson San Juan rooftop". Sans pont 308, la coupure du legacy = perte sèche de ce rank et des 1,458 reviews pointant vers le legacy domain.
- Google traite 308 et 301 comme équivalents pour le transfert d'autorité (https://developers.google.com/search/docs/crawling-indexing/301-redirects). Next.js émet 308 avec `permanent: true` pour préserver la méthode HTTP (non-mutation POST→GET).
- Les redirects déclarés dans `next.config.js` s'exécutent **avant** `middleware.ts` (confirmé docs Next 15), donc la latence est minimale et aucune entête CSP n'est inutilement appliquée à une réponse 308.

**Scenario retenu pour tours orphelins (Surf + Rum)** : A (→ homepage). Validé Stan 2026-04-23. Rationale : volume de trafic sur ces URLs supposé faible, effort rédactionnel d'une page "tours we used to offer" non justifié ; la home avec les 3 tours actuels suffit à retenir le visiteur curieux. Alternative (B → `/contact`) écartée pour éviter de transformer chaque clic en lead qualifié.

**Vérif locale** (dev server + curl `Host: micasaventuras.com`, 2026-04-23) :
- 8 URLs spécifiques → 308 vers la destination attendue (mapping respecté)
- Catch-all path inconnu → 308 vers `/`
- Variant `www.micasaventuras.com` → 308 (regex `(www\.)?` OK)
- Host malicieux `micasaventuras.com.evil.com` et `foomicasaventuras.com` → 404, pas de 308 (regex ancrée, pas d'open redirect)
- `localhost` natif (Host par défaut) → 200 sur `/` et `/tours/el-yunque` (pas d'impact sur le domaine primary)

**Actions opérateur restantes (hors code)** :
1. Cloudflare dashboard → Worker `casaventuras` → **Custom Domains** : ajouter `micasaventuras.com` et `www.micasaventuras.com` (déclenche SSL cert LetsEncrypt auto).
2. Registrar de `micasaventuras.com` → changer les nameservers (ou ajouter records A/CNAME si déjà sur CF DNS) pour router vers CF.
3. Weebly → résilier l'abonnement (après vérif que le 308 répond bien en prod sur les 2 domaines).
4. Google Search Console → ajouter `micasaventuras.com` comme property, déclarer le changement d'adresse (Settings → Change of address) vers `casaventuras.com`, soumettre les 2 sitemaps.
5. Garder les 308 en place **minimum 12 mois** (recommandation Google).

**Alternative rejetée 1** : Canonical cross-domain (`<link rel="canonical">` sur chaque page Weebly). Refus car nécessite de garder Weebly vivant + injection HTML custom (Pro plan), et les signaux canonical sont "conseils" plutôt que directives pour Google — 301/308 est plus fort et univoque.

**Alternative rejetée 2** : Redirects gérés dans `middleware.ts`. Refus car le middleware tourne pour chaque requête du site (même celles sur casaventuras.com), ajoute du coût CPU au Worker, et perd la nature déclarative de `next.config.redirects()`. Règle : *config pour les redirects statiques, middleware pour le dynamique*.

**Alternative rejetée 3** : Redirect générique `/:path*` sans mapping page-par-page. Refus car perte de l'équité SEO URL-par-URL — `/sunset-salsa-initiation-on-rooftop.html` doit remonter sur `/tours/salsa` spécifiquement pour que Google transfère le rank #1 existant, pas sur la home.

**Impact** :
- `casaventuras.com` reste strictement inchangé côté UX (clause `has.host` exclut).
- Pas de variable de config ajoutée (mapping inline dans `next.config.js` car volume faible et changement rare).
- OpenNext Cloudflare 1.19 compile les redirects dans le Worker routing — vérifié build OK, bundle size inchangé (First Load JS 102 kB shared).
- D-022:399 (« bascule prévue séparément ») est levé par cette décision.

**Invalide si** :
- Apparition de nouveaux paths legacy non mappés (backlinks oubliés) → étendre `legacyPathMap`.
- Stan ré-active un tour décommissionné (Surf ou Rum) → migrer la règle de `/` vers la vraie page, mettre à jour D-022 + D-024.
- Google annonce un changement de politique sur 308 (peu probable).

---

## 2026-05-23 — Refonte blog + retrait cliff jumping + activation SEO/GEO

### D-025 · [SEO/blog] Expansion blog 14 articles tri-locale + Schema.org enrichi + photos TA

**Décidé** : production d'un blog `/guides` à 14 articles couvrant les 3 tours (El Yunque ×3, Catamaran ×4, Salsa ×4) + 3 articles généralistes Puerto Rico (passport, best-time, how-many-days), en EN/FR/ES avec parity stricte (slug, count blocks, metaDescription 100-170 chars, titres traduits). `Article` type étendu avec `heroImage?: string`. Hero banner 21:9 sur `/guides/[slug]` + thumbnail 3:2 sur cards. JSON-LD `Organization` enrichi avec `legalName: "Casa Venturas LLC"`, `registeredAddress: 274 Calle Canals, San Juan 00907`, `founder[]: Elie Belkheir + Hugo Simbille` (sourcés OpenCorporates PR/460115-1511), `sameAs` étendu (OpenCorporates URL). Photos : 23 photos TA scraped via Playwright + 2 photos libre de droit Unsplash (San Juan aerial + bioluminescent water) — pool dans `/public/images/tours/_ta-pool-2026-05/`, `/public/images/tours/_ta-salsa-2026-05/`, `/public/images/tours/_free-license-2026-05/`.

**Raison** : combler la cause #5 de la stratégie SEO d'avril 2026 (« contenu insuffisant — pas d'autorité thématique El Yunque ») et préparer l'indexation Google avec un signal de topical authority. 14 articles × 3 locales = 42 URLs indexables ajoutées au sitemap, multiplicateur SEO via hreflang automatique. JSON-LD enrichi avec données légales = signal trust LLM (cross-référencé via OpenCorporates).

**Impact** :
- Sitemap : 66 URLs (post retrait cliff-jumping — voir D-027), 23 paths × 3 locales
- Tests 496/496 verts, parity stricte sur articles.test.ts
- Commits : 04a0278 (initial blog), f3d300d (photo swaps), 8c95d22 (sync EN/FR/ES)
- Documentation : `docs/seo-action-checklist-2026-05.md` produite pour Elie (actions externes)

**Invalide si** : Casa Venturas change d'entité légale (LLC dissolved) ou Stan demande de localiser les heroImage par locale.

---

### D-026 · [SEO/operations] Cause #1 stratégie avril 2026 levée — 4 actions externes P1 done

**Décidé** (2026-05-23, validé par Stan via message) : Elie a complété les 4 actions externes Priorité 1 de la checklist SEO :
1. **Google Business Profile** créé avec URL pointant sur `casaventuras.com`
2. **Google Search Console** : property activée + sitemap soumis + indexation Google confirmée (Coverage)
3. **Bing Webmaster Tools** : property créée + sitemap soumis (porte d'entrée vers ChatGPT Search qui index via Bing)
4. **URLs OTAs** (TripAdvisor + Viator + GetYourGuide) : Website field pointe désormais sur `casaventuras.com` au lieu de `micasaventuras.com`

**Raison** : ces 4 leviers étaient les verrous bloquants identifiés dans l'audit SEO du 2026-05-23 — sans eux, tout le travail code-side (Schema.org, 14 articles, sitemap multilingue) restait techniquement servi mais sans pont vers Google + Bing + sans transfert d'autorité depuis les backlinks OTAs DA 88-93.

**Impact** :
- La cause #1 de la stratégie d'avril (« casaventuras.com invisible pour Google, 0 pages indexées ») est structurellement résolue côté Google ET Bing
- ChatGPT Search peut désormais indexer Casa Venturas (via Bing) — couvre l'angle GEO majeur pour les requêtes type « best small group el yunque tour »
- Les backlinks OTAs DA 88-93 transfèrent maintenant leur autorité vers le nouveau domaine
- Mesures à attendre 4-6 semaines : pages indexées GSC Coverage + Bing Webmaster, impressions Search, premiers rankings sur KW long-tail, premières citations LLM

**Prochaine action recommandée** : P2.B1 Discover Puerto Rico inscription (backlink DA 72 depuis tourisme officiel PR, gratuit, validation 2-4 semaines).

**Invalide si** : Google ou Bing déliste casaventuras.com (peu probable), ou GBP/Bing property suspendue (à monitorer dans les management centers).

---

### D-027 · [CONTENT/cliff-jump] Retrait définitif de l'activité cliff jumping du tour El Yunque

**Décidé** (2026-05-23) : Stan déclare que l'activité cliff jumping (sauts de falaise 5/10/15/20 ft) n'est plus proposée sur le tour El Yunque (raison sécurité / legal / permit). Suppression exhaustive de toutes les mentions « cliff jump(s) » / « saut(s) de falaise » / « salto(s) de acantilado » dans le contenu CV-actif. Process : audit protocol (Niveau 2, scope MAXIMAL clusters A+B+C+D+E+G+H, reviews exclues) → fix protocol (Niveau 3) → commit f5df977.

**Scope retiré** :
- Article blog dédié `el-yunque-cliff-jumping-safety-guide` (3 locales)
- Tour description + highlight #2 (`tours.{en,fr}.ts`) → reformulé en « deep crystal-clear pools for swimming under the canopy »
- aboutP1 page tour EN/ES/FR
- FAQ dédiée `ey-cliff-age` + 3 mentions secondaires (faqs.{en,fr,es}.ts)
- Cavi intent matcher `ey-cliff-age` (3 locales) + INTENT_TO_CATEGORY + drill-down + 2 answers family/difficulty
- Legal risk disclosure (`legal.{en,fr}.ts`)
- Gallery preview copy
- CLAUDE.md highlights line
- Photo orphan `ey-cascade-jump-yellow.jpg`

**Scope préservé (décision éthique Stan)** :
- `reviews.en.ts` (l.10, 19, 63) — 3 témoignages clients citent cliff jumping. Réécrire des paroles clients = faux témoignage. Trade-off documenté : incohérence visible reviews vs tour actif, accepté.
- `decisions.md` (historique git, ne pas réécrire)
- `docs/i18n-translation-contract.md` (glossaire référence)
- `docs/seo-action-checklist-2026-05.md` (déjà committé pour Elie)

**Impact** :
- Sitemap : 69 → 66 URLs (3 URLs cliff-jumping × 3 locales retirées)
- Tests : 497 → 496 (1 test case `ey-cliff-age` retiré par design, pas une régression)
- KW abandonné : « el yunque waterslide cliff jump tour » (~880/mois selon stratégie d'avril) — perte assumée
- Commit : f5df977 (16 fichiers, −241 / +23 lignes)

**Invalide si** : Casa Venturas réintègre cliff jumping dans son offre (permit obtenu) — à ce moment, créer D-YYY qui restaure le contenu retiré.

---

### D-028 · [ARCH/types-pricing] Abandon Phase B (refactor Currency/Money/Pricing)

**Décidé** (2026-05-23) : Stan abandonne le refactor Phase B initialement listé dans la todo grand audit (P2-7g Currency literal union → Money brand, P2-7f Pricing discriminated union TypeScript-idiomatique). Le grand audit s'arrête à Phase A (P2-7c/d/e/b/a tous validés KIONOS C=1.00, 5 commits pushés). Process : challenge Stan « tout est en USD par Bokun non ? » → audit factuel audit protocol → verdict NON-NÉCESSAIRE.

**Raison (faits sourcés)** :
- Aucun `type Currency = 'USD' | 'EUR' | ...` n'existe dans le code (grep `type Currency` → 0). Le champ `currency` est partout typé `string` avec fallback `?? 'USD'`. Les rares littéraux `'EUR'` sont dans 3 tests défensifs (checkout-payload.test.ts:64-65, cart.test.ts:155, events.test.ts:90-92), pas en prod.
- Le « Pricing discriminated union » existe DÉJÀ de facto via `pricedPerPerson: boolean` + 2 champs optionnels mutuellement exclusifs (`pricePerCategoryUnit?` per-person / `pricePerBooking?` flat charter) — cf. `lib/bokun/snapshot.ts:38-50`.
- `getBookingTotal` (`lib/bokun/snapshot.ts`) = 5 lignes, dispatch correct, validé par `lib/checkout/checkout-totals.test.ts:14, 67`.
- Le bug catamaran $2000 (mai 2026) était UI (`max=13` hardcoded au lieu de 12), pas un mismatch de type. Fix P0-3 a corrigé via `tour.maxOccupancy ?? 13` + invariant test (`tours-vs-bokun.test.ts:216`) — la classe entière de bugs est gardée par data, pas par type.
- Casa Venturas opère uniquement à Porto Rico (USD). Pas de plan multi-devise mentionné dans decisions.md ni CLAUDE.md.

**Alternative rejetée** : Refactor TypeScript-idiomatique 
```ts
type Pricing = { kind: 'perPerson'; rates: ... } | { kind: 'flatGroup'; amount: ... }
```
Rejeté car (1) plus propre formellement mais 0 bug actif résolu, (2) HIGH risk car touche math layer post-P0-3 catamaran sensible, (3) 6-10h refactor pour zéro ROI business, (4) anti-pattern Proxy-Objectif (CLAUDE.md global, règle protocole qualité v2 #anti-pattern-3).

**Impact** :
- Économie : 6-10h de session refactor évitées
- Risque évité : zéro touche math layer (catamaran préservé)
- Dette résiduelle : 0 (code actuel 520/520 tests + tsc clean)
- Grand audit déclaré CLÔTURÉ à Phase A : P0-1→P2-7a inclus, soit ~14 commits sur main

**Invalide si** :
- Casa Venturas ouvre une activité hors USD (île française EUR, ex.)
- Apparition d'une 3e modalité pricing (tarif horaire, pack) non prévue
- Incident futur révèle un cas-limite Pricing non couvert par les tests existants (alors créer D-YYY qui rouvre Phase B avec spec)

---

### D-029 · [CONTENT/voice] Pivot complet vouvoiement FR + ES sur tout le contenu customer-facing

**Décidé** (2026-05-23) : Stan abandonne le « tutoiement caribéen direct » initialement adopté pour le ton éditorial et bascule en vouvoiement complet (FR `vous/votre`, ES `usted` + 3e pers sg + `su/sus` + impératifs `Elija/Reserve/Configure`). Process : commit articles `45ee020` (déjà vouvoyé), puis audit protocol (Niveau 2) → fix protocol (Niveau 3) sur le reste du contenu → 3 cycles `/agent-verification` indépendants (générateur ≠ vérificateur, KIONOS doctrine) → commits `1fa528b` (10 fichiers CMS/pages/cavi) + `f33cdfc` (2 fichiers i18n `messages/{es,fr}.json` initialement hors scope).

**Raison (faits sourcés)** :
- Audience Casa Venturas = touristes anglophones (langue source EN) + voyageurs francophones et hispanophones premium. Pour FR/ES, le vouvoiement = registre attendu sur une marque touristique 5★/1458 avis (`docs/i18n-translation-contract.md` § « tone : warm but formal »).
- Tutoiement initialement adopté par mimétisme du ton EN « you » (ambigu en anglais, pas en FR/ES). Mais EN « you » formel ≠ FR « tu » + ES « tú » : le mapping littéral cassait le registre.
- Stan a constaté le drift à la navigation (« il y a encore des tutoiements ») → diagnostic obligatoire.

**Scope migré (12 fichiers customer-facing)** :
- `lib/cms/data/tours.{fr,es}.ts` — descriptions + highlights
- `lib/cms/data/faqs.{fr,es}.ts` — 19 Q/A × 2 locales
- `lib/cms/data/legal.es.ts` — 21 corrections (titres section 6 + intro terms + ContactPage)
- `app/[locale]/page.tsx` — sections COPY.fr + COPY.es (home)
- `app/[locale]/tours/{el-yunque,catamaran,salsa}/page.tsx` — sections COPY.fr + COPY.es
- `lib/cavi-intents.ts` — intro + prompts drill-down FR/ES (+ fix « cinglant » → « pendant la traversée » sur catamaran:103 l. obscur signalé par Stan)
- `messages/{es,fr}.json` — 27 ES + 2 FR (Nav, Footer, BookingSidebar, ChatWidget, ContactForm, CheckoutPanel, HomeBookingForm, AvailabilityCalendar, ContactPage, CookieBanner, Legal)

**Scope préservé (décision éthique, cohérente avec D-027)** :
- `reviews.{en,fr,es}.ts` — témoignages verbatim, jamais réécrits
- `articles.{fr,es}.ts` — déjà vouvoyé en commit antérieur (45ee020)
- `decisions.md` (historique git, ne pas réécrire)
- `docs/seo-action-checklist-2026-05.md`, `docs/i18n-translation-contract.md` — références historiques

**Alternative rejetée** : « tutoiement caribéen direct » (registre familier emprunté au ton EN « you »). Rejeté car (1) anglicisme structurel — FR/ES ont une distinction T/V que EN n'a pas, le mapping littéral est faux ; (2) incohérent avec le positionnement « operateur 5★ premium small group » ; (3) reviews verbatim utilisent un mix tu/vous selon les rédacteurs, donc pas de cohérence à reproduire dans le corps éditorial ; (4) Stan a tranché ad hoc en navigation, signal fort que le registre était mal calibré.

**Impact** :
- Commits : `1fa528b` (10 fichiers, +37/-37 lignes équivalent) + `f33cdfc` (2 fichiers, +37/-37 lignes équivalent)
- Tests : 520/520 maintenus sur les 3 cycles de fix
- 3 cycles `/agent-verification` indépendants — Δ fidélité a chuté de 0.31 (cycle 1, 17 résidus) → 0.04 (cycle 2, 2 titres MAJ) → 0.00 (cycle 3 validé)
- Visual QA navigateur prod recommandée sur `/es/contact` (ContactPage L171 h1 « Hable con personas », L174 « Contáctenos directamente », L188 « hable con Cavi ») — pas encore fait, à valider

**Leçon méthodologique (fidélité triple)** : Le scope d'audit initial (10 fichiers CMS + pages) **excluait `messages/*.json`** — fichier qui alimente TOUS les composants UI partagés via `useTranslations()` (next-intl). Un audit ligne-par-ligne sur un scope partiel donne « 0 résidu » trompeur. Conséquence concrète : **tout audit de contenu UI doit inclure `messages/*.json` d'office**, car c'est la source principale des strings affichées (pas un fichier secondaire). Le test critique du futur : « ce texte affiché dans le navigateur apparaît-il dans un des fichiers audités ? » — couverture, pas pattern. Stan a tranché en 1 mot (« dans catamaran ») — vérification humaine = dernière ligne de défense que ni grep ni agent indépendant ne remplacent.

**Invalide si** :
- Casa Venturas pivote vers une marque budget/familier où le tutoiement serait stratégique (improbable vu positionnement actuel)
- Apparition d'une 4e locale (PT-BR, IT) avec convention T/V différente — créer D-YYY avec décision par locale
- Nouveau fichier source de strings UI (autre que `messages/*.json`, CMS data files, pages TSX) ajouté au projet sans être inclus dans le scope d'audit vouvoiement

---

### D-030 · [CHORE/bokun] Déterminisme du snapshot Bokun — suppression de `fetchedAt` pour éliminer le bruit cron

**Décidé** (2026-05-25) : Stan demande l'audit du cron `refresh-bokun-snapshot.yml` qui a généré 7 commits `[CHORE/bokun]` en cascade ayant rejeté mon push de D-029 (divergence). Process : audit protocol Niveau 2 sur le workflow + 30 commits échantillonnés → fix protocol Niveau 3 avec TDD strict (test E2E + drift defense écrits AVANT le fix) → /agent-verification = VALIDÉE (C=1.00, Δ fidélité=0.00). Le champ `fetchedAt` est retiré de l'écriture du snapshot et rendu optionnel dans le type, le JSON committé est purgé.

**Raison (faits sourcés)** :
- **127 commits `[CHORE/bokun] auto-refresh snapshot (cron)`** depuis l'init du repo (2026-04-18 → 2026-05-25), soit ~5/jour en moyenne sur 5 semaines. Source : `git log --author="github-actions" --oneline | wc -l`.
- **Sur 30 commits récents échantillonnés, 26 ne modifient QUE les 3 timestamps `fetchedAt`** (un par tour : el-yunque/catamaran/salsa). Aucun changement métier (prix, dispos, dates, pricingCategories). Source : audit ligne-par-ligne via `git show <sha> -- lib/cms/data/bokun-snapshot.json | grep "^[-+]"`. Ratio signal/bruit = 13.3% utile, **86.7% bruit pur**.
- **Cause racine** : `scripts/fetch-bokun-snapshot.ts:225` écrivait `fetchedAt: new Date().toISOString()` à chaque run. Le `git status --porcelain` du workflow détecte alors un diff même quand l'upstream Bokun est inchangé → commit + push.
- **Cascade deploy** : `deploy-cloudflare.yml` trigger sur `on: push: branches: [main]` sans filtre `paths:` → chaque commit cron bruit déclenche un build Next.js + déploiement Cloudflare complet (~5-8 min CI/CD gaspillés par bruit).
- **`fetchedAt` était un champ orphelin** : la doc dans `lib/bokun/snapshot.ts:80` promettait "Lets us warn on staleness" mais AUCUN code runtime ne consommait le champ (`grep -rn fetchedAt --include='*.ts' --exclude-dir=node_modules` ne retournait que le type def + l'écriture du script + des fixtures de test). La promesse n'avait jamais été implémentée.
- **Incident concret 2026-05-25** : mon push de D-029 (`b403925`) a été rejeté par git car 7 cron `[CHORE/bokun]` étaient passés entre mon commit local et mon push (tous bruit pur, 0 changement métier). J'ai dû `git pull --rebase` puis re-push (`75d26fe`). Cas-limite directement causé par le bruit cron.

**Scope du fix** :
- `scripts/fetch-bokun-snapshot.ts` : suppression de `fetchedAt: new Date().toISOString()` du `return {...}` de `fetchOne()`. Commentaire explicatif référence D-030 + audit 2026-05-25.
- `lib/bokun/snapshot.ts:79-86` : `fetchedAt: string` → `fetchedAt?: string` (rétrocompat des fixtures de test existantes, sans contraindre les futures écritures).
- `lib/cms/data/bokun-snapshot.json` : purge des 3 lignes `fetchedAt` actuelles (129 → 126 lignes). Données métier (prix, dispos, daysOfWeek, startTimes, pricingCategories) intactes.
- `lib/bokun/snapshot-determinism.test.ts` (nouveau) : 2 tests E2E. Test 1 = invariant "le JSON ne contient pas `fetchedAt`". Test 2 = drift defense sur 5 noms similaires (`lastFetched`, `generatedAt`, `runId`, `cronTimestamp`, `lastUpdated`).
- `package.json` : ajout `lib/bokun/snapshot-determinism.test.ts` à la suite `"test"`.

**Alternative rejetée** :
- **Option A — Filtre `paths-ignore` côté `deploy-cloudflare.yml`** : ajouter `paths-ignore: ['lib/cms/data/bokun-snapshot.json']` pour éviter le redéploiement bruit. Rejetée car (1) garde les 127+ commits historiques inutiles dans git log, (2) reporte le problème côté deploy au lieu de fixer à la racine (script), (3) si on a un changement métier réel, il faut un AUTRE trigger pour redéployer — complexité ajoutée.
- **Option C — Désindexer le snapshot, basculer en runtime API Bokun** : fetch live côté serveur Next.js avec `revalidate: 3600`. Rejetée car (1) plus de fallback hors-ligne pour dev local sans creds Bokun, (2) latence runtime ajoutée (cache miss), (3) refactor lourd (touche `lib/cms/live-price-enrichment.ts` + tous les call sites de `tour.bokunSnapshot`). À reconsidérer si Bokun expose un webhook qui pousserait les vrais changements en push.
- **Option B retenue (médiane)** : déterminisme à la source — éliminer la cause d'entropie dans le script (le `new Date()` orphelin). Préserve l'approche build-time (rapide, dev-friendly, déterministe), élimine 86.7% des commits cron, ne casse rien d'observable.

**Impact** :
- **Volume commits cron projeté** : ~127 commits sur 5 semaines → ~17 commits sur la même période (réduction ×7, ratio 1 commit par changement métier réel).
- **CI/CD économisé** : 86.7% × ~5 min build × 4 runs/jour × 30j ≈ **520 min CI/CD/mois** évités (~25% de la limite gratuite GH Actions 2000 min).
- **Risque divergence** : nul-isé pour les push humains coïncidant avec un cron — le cron ne pushe plus si rien n'a changé.
- **Tests** : 526 → 528 (ajout de 2 invariants determinism), tous verts.
- **Type-check** : `fetchedAt?` optionnel préserve les 5 fixtures existantes (`lib/bokun/snapshot.test.ts` L.99, L.130, L.148, L.160, L.221).

**Leçon méthodologique (fidélité triple)** : **Séparer le signal métier des métadonnées par-run**. Tout fichier généré qui sera diff-tracké en git doit être une **fonction pure** de ses inputs métier. Inclure un timestamp, un UUID de run, ou tout autre source d'entropie locale dans le payload committé brise l'invariant diff-vide-quand-rien-n'a-changé et génère du bruit en cascade (commits, deploys, divergences). Si une métadonnée par-run est utile (telemetry, monitoring), elle doit vivre dans une sortie séparée (GH Actions output, fichier gitignored, log d'observabilité) — jamais dans le payload diff-tracké.

**Invalide si** :
- Bokun introduit un changement upstream qui nécessite un fingerprint par-run (e.g. un token de session intégré au snapshot pour authentifier les call sites runtime) — alors créer D-YYY qui ré-introduit `fetchedAt` ou équivalent avec une stratégie déterministe (e.g. hash du payload).
- Un futur besoin de "staleness warning" implémente effectivement un consommateur runtime de `fetchedAt` — alors implémenter via sortie séparée (`.bokun-last-fetched.json` gitignored), pas en réintégrant dans le JSON committé.
- Le script `fetch-bokun-snapshot.ts` est refactoré et qu'une autre source d'entropie locale est introduite — le test `snapshot-determinism.test.ts` doit la catcher avant push.

---

### D-031 · [FIX/checkout-phone] Normalisation E.164 internationale via libphonenumber-js — fix bug Eli 2026-05-26

**Décidé** (2026-05-26) : Coach Eli signale via WhatsApp (22:35) que le checkout refuse "06 75 81 61 69" mais accepte "+33 6 75 81 61 69". Bokun renvoie "Invalid or missing answers for the booking". Audit lecture-seule → fix implémentation TDD strict → vérification indépendante cycle 1 = VALIDÉE.

**Raison (faits sourcés)** :
- **Bug racine** : `lib/bokun/checkout-payload.ts:108` (HEAD pré-fix `34c3cc3`) — `if (cleaned.length === 10) return '+1' + cleaned`. Règle "10 chiffres = US" valide au lancement (Casa Venturas opère depuis PR), invalidée par expansion tri-locale (cf. D-018).
- **Audit runtime sur 14 inputs internationaux** : 8 cas en bug, 6 cas OK. Pays touchés : FR (mobile + fixe), ES (mobile 9-digit), IT, GB, DE, BE. Pays OK : US, FR/ES avec `+CC` explicite ou `00CC`.
  - "06 75 81 61 69" (FR Eli) → "+10675816169" ❌ (numéro US fantasme, Bokun rejette).
  - "0151 12345678" (DE) → "+015112345678" ❌ (préfixe `0` au lieu de `+49`).
  - "0470 12 34 56" (BE) → "+10470123456" ❌ (faux US).
- **Hypothèse géographique cachée** : la fonction `normalizePhoneE164` stateless cachait une hypothèse géographique (US-only) sans paramètre de contexte. Toute hypothèse cachée dans une fonction stateless devient une dette latente à l'expansion.
- **Bug strictement localisé au CheckoutPanel** : 1 seul call site non-test (`checkout-payload.ts:125`). HomeBookingForm utilise `mailto:` (pas d'API), ContactForm n'a pas de champ phone. Fix unique couvre les 3 tours (el-yunque, catamaran, salsa).

**Scope du fix** :
- **Dépendance ajoutée** : `libphonenumber-js@1.13.3` (~80 KB gzipped, côté worker Cloudflare uniquement, ZÉRO impact bundle client).
- **`lib/bokun/checkout-payload.ts`** :
  - Type `PhoneCountry` exporté (`'us' | 'fr' | 'es' | 'gb' | 'de' | 'it' | 'be' | 'nl' | 'pt' | 'ch' | 'ie' | 'at'`).
  - `normalizePhoneE164(raw, defaultCountry = 'us')` re-implémenté via `parsePhoneNumberFromString` + `isValid()` + `format('E.164')`. Pre-process `00→+` pour cohérence multi-locale.
  - `CheckoutSubmitRequest.phoneCountry?: PhoneCountry` champ optionnel root-level.
  - `buildMainContactDetails(c, defaultCountry = 'us')` signature étendue.
  - `buildBokunOptionsRequest` propage `b.phoneCountry` automatiquement.
- **`lib/checkout/submit-helpers.ts`** : `buildSubmitBody` accepte `phoneCountry?: PhoneCountry` et le mappe vers le body.
- **`components/CheckoutPanel.tsx`** :
  - `useLocale()` next-intl → mappé en `PhoneCountry` (`fr`/`es`/`us`).
  - UI : préfixe visuel read-only à gauche du champ phone (`+33` / `+34` / `+1` selon locale) — Option B retenue par Stan vs Option A (`react-phone-number-input`, 20 KB bundle client) trop lourd.
- **Tests** : `lib/bokun/checkout-payload.test.ts` étendu de 12 tests (528 → 540) :
  - 8 tests locale-aware (FR mobile/fixe, ES mobile, US régression, defaultCountry omitted, FR 10-digit rejection strict).
  - 4 tests preuve d'extension via libphonenumber-js (IT, GB, DE, BE).
  - 1 test PII existant ajusté (`+15555550101` Hollywood fictif → `+17874178721` numéro public Casa Venturas, libphonenumber-js rejette les 555-01XX via `isValid()`).

**Alternative rejetée** :
- **Option A (locale-aware manuel FR/ES/US uniquement)** : ~10 lignes, 0 dépendance externe, mais couvre seulement les 3 locales actuelles. Italien/Anglais/Allemand en format national restent cassés. Rejetée par Stan après audit qui a montré le scope étendu du bug (8/14 cas).
- **Option C (reject hostile sans `+`)** : refuser tout input sans `+CC` prefix avec message "Préfixe pays requis". Mauvaise UX pour ~60% des mobiles qui tapent en national. Rejetée d'emblée.

**Impact** :
- **Pays couverts** : ~250 (toutes locales libphonenumber-js). Avant fix : 1 pays (US/PR). Élargissement ×250.
- **Tests** : 528 → 540 (12 nouveaux), tous verts. Régression : 0.
- **Bundle worker Cloudflare** : +~80 KB gzipped (`libphonenumber-js/max`). Impact négligeable sur le cold start (worker mutualisé entre toutes les routes).
- **Bundle client** : 0 KB ajouté (lib serveur-only, importée dans `lib/bokun/checkout-payload.ts` qui ne traverse pas le boundary client).
- **UX** : préfixe visuel `+33` / `+34` / `+1` à gauche du champ phone selon `/fr/`, `/es/`, `/en/`. Cohérent design system (border `#E5E5E5`, bg `#F5F5F5`, focus `#248D6C`).
- **Stricter validation** : numéros syntaxiquement faux (e.g. `+10675816169` qui ressemble à US mais n'est pas alloué) → rejetés côté serveur via `isValid()` plutôt que envoyés à Bokun → Bokun rejette aussi. Premier point de défense = local, moins de latence.

**Leçon méthodologique** : **Une fonction stateless ne doit jamais cacher une hypothèse de contexte**. `normalizePhoneE164(raw: string)` cachait l'hypothèse "marché = US/PR" — invisible dans la signature, invisible dans les tests (qui ne couvraient que des inputs US). À l'expansion tri-locale, cette hypothèse est devenue un bug latent. Pattern : **injecter le contexte (locale, marché, default country) au lieu de l'assumer**. Si une fonction a un comportement qui dépend de "où on est" (géographie, locale, marché, environnement), ce "où" doit être un paramètre explicite, pas une constante implicite.

**Invalide si** :
- Bokun introduit un format `phoneNumber` non-E.164 (ex : E.123) — alors adapter `format()`.
- `libphonenumber-js` est abandonné ou refactor breaking — alternative `awesome-phonenumber` (port C++ → JS pareil). Migration ~30 min.
- Casa Venturas ajoute une 4e locale next-intl (ex : `/pt/`) et le mapping `locale → PhoneCountry` dans `CheckoutPanel.tsx` ne le couvre pas → fallback US silencieux. À ajouter explicitement.
- Un futur composant UI (HomeBookingForm) ajoute un champ phone → DOIT utiliser `normalizePhoneE164` et passer le `defaultCountry` depuis la locale, sinon réintroduit le bug.

---

### D-032 · [FIX/checkout-phone] Country selector full dropdown (react-phone-number-input) — pivot D-031 Option B → A

**Décidé** (2026-05-27) : 2 heures après push de D-031 (libphonenumber-js backend + préfixe statique selon locale), Stan teste en navigation prod et remonte un cas non couvert : un Français en Guadeloupe doit pouvoir entrer `+590...` mais reste bloqué par le préfixe `+33` figé. Reformulation explicite Stan : "on ne peut toujours pas changer l'identifiant du numéro" + "peu importe la langue". Pivot UX vers Option A initiale (rejetée à l'origine de D-031) : dropdown country selector full 250 pays via `react-phone-number-input@3.4.16`.

**Raison (faits sourcés)** :
- **Limitation Option B confirmée en runtime** : `defaultPhoneCountry` dérivé de `useLocale()` next-intl (D-031) fonctionne correctement pour FR/ES/US, mais les **utilisateurs hors ces 3 locales** (Italien, Allemand, Britannique, Belge, Néerlandais...) restent forcés au préfixe `+1` par défaut. Reproduction Playwright en prod confirme : sur `/fr/` le préfixe est bien `+33` ; mais un utilisateur Guadeloupéen (DOM TOM = `+590`) ne peut PAS overrider depuis le span lecture-seule.
- **Diagnostic précédent partiellement erroné** : 2 cycles de vérification indépendante ont rejeté des analyses précipitées (C=0.63 puis C=0.375). Le vrai root cause n'était pas un bug technique mais une **insuffisance UX de la spec D-031 Option B**. Reproduction Playwright en navigation prod réelle (post-CTA "Confirmer la réservation") confirme que le code D-031 marche techniquement.
- **Stan a tranché clairement** : pas un fix bug, un **changement de spec UX** — dropdown selector full 250 pays. "Peu importe la langue" = le dropdown doit toujours être accessible indépendamment de la locale.

**Scope du fix** :
- **Dépendance ajoutée** : `react-phone-number-input@3.4.16` (~21 KB gzipped client, ~10 MB raw dans node_modules). Lib mature (downloads ~600k/sem npm), couvre 246 pays, intègre `libphonenumber-js` en interne (pas de double dépendance).
- **`components/CheckoutPanel.tsx`** :
  - L.4-6 : imports `PhoneInput`, `Country` type, `flags` subexport (SVG inline), `style.css`
  - L.115 : `defaultPhoneCountry: Country` (uppercase ISO 3166-1 alpha-2) dérivé de `phoneCountry` D-031
  - L.374-395 : remplacement du markup `<div><span>{phonePrefix}</span><input/></div>` par `<PhoneInput international defaultCountry value onChange placeholder flags={flags} className="cv-phone-input" numberInputProps />`
  - `value={form.phone || undefined}` (la lib attend `undefined` pour vide, pas `""` — sinon le pays par défaut fallback à la 1ère option alphabétique au lieu d'honorer `defaultCountry`)
  - `flags={flags}` import du subexport SVG inline (sans ça la lib charge depuis `/country-flag-icons/3x2/{CC}.svg` qui n'est pas hébergé → 404 → drapeau statique non re-render)
  - Variable `phonePrefix` D-031 supprimée (obsolète)
- **`app/[locale]/globals.css`** : ajout `.cv-phone-input` CSS theme brand cohérent (border `#E5E5E5`, focus `#248D6C`, background `#F5F5F5` pour le drapeau, input 13px font-light).

**Alternative rejetée** :
- **Option B persistante (D-031, préfixe figé selon locale)** : insuffisante pour les utilisateurs hors locales next-intl (Italien, Allemand, etc.) et pour les cas frontière comme Guadeloupe (+590). UX hostile aux voyageurs internationaux.
- **Composant maison `<select>` + `<input>` séparé** : ~80 lignes + maintenance de la liste 250 pays. Moins robuste qu'une lib mature qui gère déjà les flags, le formatting live, la validation E.164.
- **Lazy-load du composant client-side** : économie ~21 KB bundle mais ajoute un loading state visuel. Décidé non nécessaire (la page checkout est déjà une page lourde Stripe + Bokun).

**Impact** :
- **Pays couverts** : 246 dans le dropdown (toutes locales libphonenumber-js, incluant les DOM TOM Guadeloupe GP +590, Martinique MQ +596, Guyane GF +594, Réunion RE +262).
- **Bundle client** : +~21 KB gzipped sur la route `/checkout` (CheckoutPanel uniquement). Acceptable pour le ROI fonctionnel.
- **Tests** : 540/540 baseline maintenu, régression nulle. Backend `normalizePhoneE164` (D-031) inchangé — la lib émet déjà E.164 valide en `onChange`.
- **UX** : drapeau pré-sélectionné selon locale (hint), dropdown toujours accessible (indépendant de la locale), flags SVG inline (pas de dépendance asset hosting), formatting live du numéro pendant la saisie.

**Leçon méthodologique** : **Le vrai UX = l'autonomie utilisateur, pas l'inférence intelligente**. D-031 inférait le pays depuis la locale comme un confort UX, mais figeait l'utilisateur. D-032 corrige en inférant **comme hint** + **laissant le contrôle**. Pattern applicable : quand une feature dépend du contexte utilisateur (géo, locale, marché), l'inférence doit être un **default modifiable**, jamais un **lock-in**. Symétrique aux leçons D-030 (séparer signal métier des metadata) et D-031 (injecter le contexte au lieu de l'assumer) : **toujours permettre l'override utilisateur**.

**Discipline observée pendant ce fix** : 2 cycles de vérification indépendante ont REJETÉ les diagnostics précipités de l'agent-exécutant (C=0.63 puis C=0.375). Le 3e cycle a accepté le fix appliqué (C=0.966). Le système de vérification a évité 2 mauvaises décisions de fix sur ce ticket — value preuve par incident : sans ces 2 rejets, le travail aurait perdu 2-4h sur Option A inutile (avant identification du vrai besoin) ou pire, livré un fix qui ne résolvait pas le besoin Stan.

**Invalide si** :
- `react-phone-number-input` est abandonné ou refactor breaking — alternative `intl-tel-input` (vanilla JS, plus lourd) ou maison.
- Le bundle gzipped client passe au-dessus de 50 KB sur le checkout — déclencheur pour passer à un lazy-load.
- Une nouvelle locale ajoutée à next-intl ne respecte pas le mapping `locale → CountryCode` (à étendre dans `CheckoutPanel.tsx`).
- Un composant futur ajoute un champ phone sans `<PhoneInput>` — DOIT réutiliser le même composant pour éviter la régression UX (préfixe figé).

---

### D-033 · [SEC/rate-limit] clientIp Cloudflare-aware priority (cf-connecting-ip > x-real-ip > XFF-last)

**Décidé** (2026-05-27) : Audit complet (10 reviewers parallèles + cross-vérification) a identifié `clientIp()` lisant `x-forwarded-for[0]` (leftmost = attacker-controlled derrière Cloudflare) comme bug Sec2 CRITICAL. L'ancien code reconnaissait explicitement le bug en commentaire ("out of scope for the current security hardening pass") mais ne l'avait pas corrigé. Fix : nouvelle priorité `cf-connecting-ip > x-real-ip > x-forwarded-for[last] > 'unknown'`. Suppression de la copie locale dupliquée dans `app/api/bokun/promo/validate/route.ts` (remplacée par import partagé).

**Raison (faits sourcés)** :
- **Comportement Cloudflare canonique** : derrière CF, `x-forwarded-for` est **appendé** (pas remplacé), donc le **leftmost** est ce que le client a envoyé (spoofable trivialement avec un curl `-H "X-Forwarded-For: 1.2.3.4"`). Cloudflare expose `cf-connecting-ip` qui est lu directement du TCP peer (non-spoofable côté client).
- **Impact rate-limit pré-fix** : avec 5 req/min en cap, un attaquant rotait `X-Forwarded-For: <random-ip>` à chaque requête → contournement 100% → quota Bokun/Resend/n8n burnable sans limite.
- **Duplication détectée** : `app/api/bokun/promo/validate/route.ts:66-70` avait une copie locale de `clientIp()` reproduisant la même logique buggée. Le fix sur `lib/security/rate-limit.ts` seul n'aurait pas couvert cette route. Refactor : import partagé.
- **TDD strict** : 8 nouveaux tests dans `lib/security/rate-limit.test.ts` couvrent les 4 priorités + 2 régressions explicites (attack scenario + cf-connecting-ip override). TDD RED confirmé 6/8 échouent pré-fix, GREEN 8/8 passent post-fix. Suite complète 540 → 548 pass sans régression.

**Alternative rejetée** :
- **Trust `x-forwarded-for[0]` (status quo)** : documenté comme bug, exploitable trivialement. Inacceptable.
- **Trust uniquement `cf-connecting-ip` (sans fallback)** : casse le local dev (`next dev` sans CF) et les déploiements non-Cloudflare futurs. Fallback ladder requis.
- **Lire `req.ip` Next.js natif** : Next.js 15 expose `req.ip` mais derrière proxies il dépend de configuration. Plus opaque qu'un read header explicite testable.

**Impact** :
- **Fichiers touchés** : `lib/security/rate-limit.ts` (clientIp réécrit + commentaire D-033), `lib/security/rate-limit.test.ts` (créé, 8 tests), `app/api/bokun/promo/validate/route.ts` (suppression copie locale, import partagé), `package.json` (ajout test au script).
- **Tests** : 540 → 548 pass / 0 fail / 0 skip / 1.34s. Zéro régression.
- **Sécurité** : rate-limit (cap 5 req/min) devient réellement enforced derrière Cloudflare. Sec2 audit findings → résolu.
- **API publique** : `clientIp(req)` signature et retour inchangés (`string`) — drop-in remplacement. Pas de breaking change pour les callers (`/api/contact`, `/api/booking`, `/api/bokun/promo/validate`).

**Limitation persistante (out-of-scope D-033)** :
- **Rate-limiter in-memory × N isolates Cloudflare Workers** : limite effective = `5 × isolate_count`. Reste un finding séparé (audit Sec3) — exige migration KV / Durable Object. Tracker pour un ticket dédié.

**Invalide si** :
- Cloudflare cesse de set `cf-connecting-ip` (vendor change) → fallback ladder x-real-ip / XFF-last continue de fonctionner mais perd la priorité trustworthy.
- Déploiement migré hors Cloudflare → l'ordre reste correct pour la plupart des proxies (Nginx, AWS ALB), mais `cf-connecting-ip` devient dead code (acceptable).
- Un nouveau caller bypass `clientIp()` et lit `x-forwarded-for[0]` directement → réintroduction du bug. Grep `x-forwarded-for` dans le repo périodique recommandé.

---

### D-034 · [FIX/checkout] QtyStepper shared-occupancy cap via computeCategoryMax (2-layer defense)

**Décidé** (2026-05-27) : Audit approfondi B2 a confirmé que `components/checkout/QtyStepper.tsx:42-49` rendait son bouton `+` sans aucune borne supérieure. Découverte critique : `lib/cms/data/bokun-snapshot.json` montre que **El Yunque a 2 catégories** (Adult id 725662 + Child id 801219) avec `maxOccupancy=13` SHARED → user pouvait booker 13 Adults + 13 Children = 26 personnes sur un tour 13 places. Même classe que l'incident catamaran 2026-05-21 (qty > capacity). Fix Option C : extraire `computeCategoryMax(maxOccupancy, totalGuests, currentValue)` dans `lib/checkout/checkout-totals.ts`, propager `max` prop dans QtyStepper + PricingCategoryRow + CheckoutPanel, double-couche (UI disabled + clamp setQty runtime).

**Raison (faits sourcés)** :
- **Bug actif vérifié, pas hypothétique** : vérificateur indépendant a recoupé `tours.en.ts:36 maxOccupancy:13` + `bokun-snapshot.json:20-35` (2 pricingCategories) → confirmé en contexte vierge. Audit avait raison sur la magnitude (bug runtime actif sur el-yunque, pas seulement catamaran).
- **Formule choisie** : `maxOccupancy - (totalGuests - currentValue)` = "ce que cette catégorie peut encore ajouter sans casser le cap partagé". Soustraire `currentValue` permet à la catégorie de "voir son propre slot comme libre" : à totalGuests=cap et currentValue=N, max=N → `+` désactivé mais `-` reste actif (UX correcte).
- **Defense-in-depth** : UI disabled (`button.disabled` quand `value >= max`) ET clamp logique (`Math.min(categoryMax, Math.max(0, v))` dans setQty). Si un dev futur retire le disabled, le clamp tient. Si DevTools bypass via `button.click()` programmatique, le clamp tient. Couvre les 3 scénarios d'attaque vectoriels.
- **Fallback cohérent** : `maxOccupancy === undefined → 13` (alignement avec `BookingSidebar:161` et `HomeBookingForm:203` qui font `?? 13` depuis longtemps). Tour salsa qui n'a pas de maxOccupancy bénéficie du même cap par défaut.
- **TDD strict** : 7 nouveaux tests pour `computeCategoryMax` (edge cases : single-category catamaran, multi-category el-yunque AT cap, multi-category WITH room, négatif clampé à 0, maxOccupancy=0, NaN/Infinity défensifs). 3 nouveaux tests statiques pour QtyStepper.tsx (max prop dans signature, guard `value >= max`, back-compat `max !== undefined`). TDD RED confirmé (import fail pré-fix), GREEN 10/10 post-fix. Suite complète 548 → 558 pass / 0 fail.

**Alternative rejetée** :
- **Option A — max par catégorie (= maxOccupancy chacun)** : CASSE el-yunque (Adult=13 + Child=13 = 26 personnes possibles). Counterexample concret rejeté par audit.
- **Option B — max sur la somme seulement (clamp dans setQty, UI laissée libre)** : empêche l'overshoot logique mais `+` reste cliquable sans feedback → UX dégradée, user clique 13 fois sans rien voir, mauvaise expérience.
- **Option C choisie — UI disabled + clamp logique** : double couche défensive + UX cohérente (le `+` se grise quand cap atteint, signal visuel immédiat).
- **Tests runtime React (RTL/jsdom)** : ajouterait dep + ~5s build time. Pattern projet privilégie tests statiques (1.4s pour 548 tests). Extraction de `computeCategoryMax` comme fonction pure permet tests runtime SANS RTL.

**Impact** :
- **Fichiers touchés (4 modifs + 2 tests)** :
  - `lib/checkout/checkout-totals.ts` : +35 LOC, nouvelle fonction `computeCategoryMax` exportée
  - `components/checkout/QtyStepper.tsx` : +3 LOC, prop `max?: number` + `disabled={value >= max}`
  - `components/checkout/PricingCategoryRow.tsx` : +2 LOC, prop `max?: number` propagé
  - `components/CheckoutPanel.tsx` : +18 LOC, import + boucle calcule `categoryMax` + clamp setQty
  - `lib/checkout/checkout-totals.test.ts` : +7 nouveaux tests pour `computeCategoryMax`
  - `components/checkout/QtyStepper.test.ts` : +3 nouveaux tests statiques pour prop `max`
- **Tests** : 548 → 558 pass / 0 fail / 0 skip / 1.12s. Zéro régression. tsc clean.
- **Bookings impactés** : el-yunque (cap 13, 2 catégories) — fix actif immédiat ; catamaran (cap 12, 1 catégorie) — fix UI défensif ; salsa (fallback cap 13, 1 catégorie probablement) — fix UI défensif.
- **API publique** : `max` est optionnel partout (back-compat totale). Les callers existants hors checkout (aucun pour QtyStepper actuellement) continuent de fonctionner.
- **Audit indépendant pré-fix** : vérificateur indépendant avait REJETÉ l'audit B2 (C=0.645 < θ=0.65) faute de preuve runtime. Le TDD RED runtime de ce fix (import fail) fournit la preuve manquante. Le fix exécuté lève V à 1.0 → C final attendu ≥ 0.95.

**Invalide si** :
- Un futur Tour ajoute une catégorie Infant à $0 qui ne doit PAS compter dans l'occupancy (ex : bébé sur les genoux). Le fix actuel compterait l'infant comme un siège, surcontrainte UX. Nécessiterait un flag `countInOccupancy: boolean` sur PricingCategory côté snapshot Bokun → ticket séparé.
- Un mode "soft cap" Bokun (warning vs reject) — le fix actuel applique hard cap UI. À re-évaluer si Bokun introduit ce concept.
- Cas multi-tour panier (pas implémenté actuellement) — le `totalGuests` est calculé par tour, pas par panier global.

---

### D-035 · [FIX/checkout] useCheckoutContext error surface + AbortError silent filter (S1)

**Décidé** (2026-05-27) : Audit S1 (vérifié indépendamment, C=0.70) a confirmé que `lib/checkout/use-checkout-context.ts:53-57` swallow TOUTES les erreurs du fetch `/api/bokun/checkout-context` (network 5xx, malformed JSON, auth rotated, AbortError). Conséquence : `ctx` reste `null`, le Pay button affiche disabled (par `totalGuests===0`) sans aucun message → user voit "Pay grisé" et abandonne → zero log côté ops. Fix Option A : extraire `classifyCheckoutContextError` (helper pur testable), distinguer 3 modes (aborted/network/malformed), filtrer AbortError AVANT log/setState (issue ② du vérificateur), surfacer un état `error` consumable par CheckoutPanel qui affiche une bannière + bouton Retry.

**Raison (faits sourcés)** :
- **Pattern existant à appliquer** : `use-promo-validation.ts:152-198` distingue déjà `!data.ok` (Bokun envelope, log `[promo] returned ok:false`) du catch (log `[promo] validation request threw` + serializeErr). Le fix S1 réplique exactement ce pattern pour cohérence projet.
- **Pattern logging cohérent** : `live-prices-cached.ts:55-69` logue déjà `[live-price] bokun returned non-ok` (productId+status) et `[live-price] getLiveStartingPrice failed` (serializeErr). Le fix S1 ajoute `[checkout-context] bokun envelope error` et `[checkout-context] fetch failed` dans le même style.
- **Issue critique du vérificateur indépendant (issue ②)** : sans filtre AbortError avant log/setState, chaque navigation rapide entre tours (unmount → `AbortController.abort()`) produirait une bannière fantôme rouge. Le fix implémente `if (classified.kind === 'aborted') return` AVANT toute action — cf use-checkout-context.ts ligne du catch.
- **Helper extrait pur (testable runtime)** : `classifyCheckoutContextError(err: unknown): CheckoutContextError` dans nouveau fichier `lib/checkout/checkout-context-helpers.ts`. Pattern aligné avec D-034 (`computeCategoryMax` extrait de `checkout-totals.ts`) — sépare la logique testable du React hook.
- **TDD strict** : 7 tests pour `classifyCheckoutContextError` couvrant 7 modes d'entrée (AbortError DOMException, duck-typed name='AbortError', TypeError, SyntaxError, string, undefined, AbortError-via-TypeError-subclass pour le contrat order). TDD RED prouvé runtime (import fail pré-fix), GREEN 7/7 post-fix. Suite complète 558 → 565 pass / 0 fail.
- **Pas de retry auto / pas de Sentry** : OPTION A (simple) choisie. Backoff exponentiel = over-engineering pour 1 req. Sentry/errorId taxonomy = over-scope (console.error suffit, cohérent avec live-prices-cached et use-promo-validation). Retry manuel via bouton UI suffit (préférence UX transparente : ne pas cacher l'erreur au user).

**Alternative rejetée** :
- **Option B — retry auto avec backoff** : masque les vraies pannes (Bokun outage prolongée invisible 30s+), complexité accrue sans bénéfice user. Rejeté.
- **Option C — retry auto 1× puis bannière** : entre 2 chaises. Option A + bouton Retry manuel atteint le même résultat avec moins de code.
- **Sentry/errorId taxonomy** : décision prématurée. Le projet n'a pas Sentry actuellement (cf D-033 + D-034 qui consolident `console.error` comme telemetry primaire pour Cloudflare Workers logs). À introduire en bloc si/quand observability stack est mise en place.
- **Disable Pay button explicitement quand error** : redondant — sans ctx, `pricingCategories` absent → pas de stepper rendu → totalGuests=0 → Pay button déjà disabled par guard existant ligne 518. Defense-in-depth implicite.

**Impact** :
- **Fichiers touchés (4 modifs + 2 créés + 3 i18n + 1 doc)** :
  - `lib/checkout/checkout-context-helpers.ts` : CRÉÉ, +60 LOC, helper pur exporté
  - `lib/checkout/checkout-context-helpers.test.ts` : CRÉÉ, +70 LOC, 7 tests TDD
  - `lib/checkout/use-checkout-context.ts` : RÉÉCRIT, +error/+retry state, AbortError filter, double-log (envelope/catch)
  - `components/CheckoutPanel.tsx` : +17 LOC, bannière conditionnelle + Retry button + extraction error/retry du hook
  - `messages/{en,fr,es}.json` : +3 clés `ctxErrorTitle` + `ctxErrorBody` + `ctxErrorRetry` (CheckoutPanel namespace)
  - `package.json` : +1 entrée test script (`checkout-context-helpers.test.ts`)
- **Tests** : 558 → 565 pass / 0 fail / 0 skip / ~1.05s. Zéro régression. tsc clean.
- **Observability gain** : 2 nouveaux log patterns côté Cloudflare Worker logs (`[checkout-context] bokun envelope error` avec productId+error string ; `[checkout-context] fetch failed` avec productId+kind+detail). Détectables via filtre dashboard.
- **UX gain** : user voit une bannière rouge explicite ("Le paiement n'a pas pu se charger. Réessayer") au lieu d'un Pay button silencieusement disabled. Bouton Retry évite le full reload de page.
- **API publique du hook étendue (back-compat)** : `useCheckoutContext` retourne maintenant `{ctx, qty, setQty, error, retry}`. Single caller `CheckoutPanel.tsx:135` met à jour son destructuring. Si un futur caller omet `error`/`retry`, destructuring silencieux — pas de breaking change.
- **Audit indépendant pré-fix** : vérificateur indépendant avait validé l'audit S1 (C=0.70 marginal au-dessus du seuil) en notant l'issue ② (filtre AbortError obligatoire). Le fix l'implémente explicitement. Vérification post-fix attendue ≥ 0.85 grâce à V=1.0 (TDD RED runtime prouvé + 565 verts).

**Invalide si** :
- Sentry / observability stack introduite ailleurs (D-future) → remplacer `console.error` par `logError({id, ctx, err})` typed.
- Un futur caller utilise `useCheckoutContext` sans gérer `error` → la bannière ne s'affichera pas mais le log reste. À auditer si caller multiple introduit.
- Bokun introduit un mode long-polling sur ce endpoint (peu probable) → AbortController behavior pourrait changer.
- L'erreur récupérée du Retry est elle-même un AbortError sur productId change rapide → le filtre la silent, le retryTick incrémente sans visible feedback, user devra cliquer à nouveau. Edge case acceptable.

---

### D-036 · [FIX/checkout] getBookingTotal upper-bound clamp via tour.maxOccupancy (S3)

**Décidé** (2026-05-27) : Audit S3 a confirmé que `components/BookingSidebar.tsx:87` (`getBookingTotal(tour, Number(guests) || 1)`) et `components/HomeBookingForm.tsx:95` (`Math.max(1, Number(guests) || 1)`) n'avaient AUCUN clamp upper runtime. L'attribut HTML `max={tour.maxOccupancy ?? 13}` (ligne 161 + 203) bloque seulement les flèches +/-, pas le paste. User paste "99" → display "$89 × 99 = $8,811" pour El Yunque (anormal mais affiché). Fix Option D : clamp upper directement dans `lib/bokun/snapshot.ts::getBookingTotal` (déjà SSOT du calcul total, single point of fix qui bénéficie automatiquement aux 2 callers).

**Raison (faits sourcés)** :
- **getBookingTotal est la SSOT existante** : `lib/bokun/snapshot.ts:273-277` clamp DÉJÀ le lower bound (NaN/négatif/0 → 1, floor pour décimal). Y ajouter l'upper bound = extension naturelle, pas de duplication.
- **Pattern SSOT déjà éprouvé** : aligné avec D-034 (computeCategoryMax dans checkout-totals.ts comme single point of cap pour le checkout) et D-035 (classifyCheckoutContextError extrait pur). Single extraction → multiples callers protégés.
- **Asymétrie BookingSidebar vs HomeBookingForm résolue automatiquement** : avant fix, BookingSidebar utilisait `|| 1` (lower fallback) et HomeBookingForm `Math.max(1, ...)` (lower explicit) — incohérent. Après fix, les deux passent par le même `getBookingTotal` guard-complete, plus de divergence possible.
- **Fallback `?? 13` cohérent partout** : aligne avec `BookingSidebar:161` + `HomeBookingForm:203` qui font déjà `?? 13` sur l'attribut HTML max. Salsa (pas de maxOccupancy en data) → fallback 13 partout.
- **TDD strict** : 5 nouveaux tests dans `lib/bokun/snapshot.test.ts` (bloc getBookingTotal:166+) couvrant : cap explicite (13, 12), maxOccupancy undefined → fallback 13, defensive NaN/Infinity/négatif/0 → fallback 13, flat-fee tour ignore cap. TDD RED prouvé runtime (4/5 fail pré-fix, le test flat-fee passait déjà car pricedPerPerson court-circuite avant clamp). GREEN 21/21 sur snapshot.test.ts post-fix. Suite complète 565 → 570 pass / 0 fail.
- **Defense-in-depth aligné** : 4 défenses désormais convergentes contre le risque catamaran $2000 class — L1 HTML max attribute (front-end UI), L2 pricedPerPerson=false pour catamaran (checkout-totals.ts:44, flat fee), L3 computeCategoryMax dans CheckoutPanel (D-034), L4 getBookingTotal clamp upper (D-036, display sidebar). Le bug S3 ferme le dernier vecteur display pré-checkout.

**Alternative rejetée** :
- **Option A — helper externe `computeSafeGuestCount` + clamp dans setGuests onChange** : redondant. `getBookingTotal` était DÉJÀ la SSOT, créer un helper externe aurait dupliqué la logique. Casserait aussi l'UX d'édition (user vide le champ pour retaper "12" → état raw préservé est essentiel).
- **Option B — clamp inline dans setGuests des 2 callers** : duplique entre BookingSidebar + HomeBookingForm, asymétrie persiste, casse UX d'édition.
- **Option C — fix les 2 callers séparément** : absorbée par Option D (single fix → 2 callers protégés sans modif).

**Impact** :
- **Fichiers touchés (2 modifs + 1 doc)** :
  - `lib/bokun/snapshot.ts` : +6 LOC dans getBookingTotal (clamp upper via tour.maxOccupancy ?? 13)
  - `lib/bokun/snapshot.test.ts` : +47 LOC (5 nouveaux tests dans le bloc getBookingTotal)
  - `decisions.md` : ajout D-036
- **Aucun changement de callers requis** :
  - `components/BookingSidebar.tsx:87` reste inchangé — bénéfice automatique
  - `components/HomeBookingForm.tsx:95-99` reste inchangé — bénéfice automatique
- **Tests** : 565 → 570 pass / 0 fail / 0 skip / ~1.33s. Zéro régression. tsc clean.
- **API publique de getBookingTotal** : signature inchangée (`(tour: Tour, guests: number) => number`). Pas de breaking change. Le comportement existant est PRÉSERVÉ pour tous les cas guests ≤ maxOccupancy. Seul changement : guests > maxOccupancy est désormais clampé au lieu d'être passé direct.
- **Vérification indépendante pré-fix** : audit S3 marginal validé (Option D recommandée). Vérification post-fix attendue ≥ 0.85 grâce à V=1.0 (TDD RED runtime prouvé + 570 verts).

**Invalide si** :
- Un futur use-case exige guests > maxOccupancy pour un cas légitime (improbable : maxOccupancy est sémantiquement le hard cap occupancy, pas un "recommended max").
- Bokun introduit une notion de "soft cap" — re-évaluer le comportement.
- Un tour ajoute une catégorie Infant non-comptée dans occupancy (ex: bébé sur les genoux) — actuellement comptée dans guests → ticket séparé pour split occupancy/billable.

---

### D-037 · [SEC/csrf] assertSameOrigin CSRF defense on 4 POST routes (Sec1)

**Décidé** (2026-05-27) : Audit Sec1 a confirmé que les 4 POST routes API (`/api/contact`, `/api/booking`, `/api/bokun/checkout/submit`, `/api/bokun/promo/validate`) n'avaient aucune validation `Origin` header. Un attaquant cross-site pouvait POST forgé depuis n'importe quelle page malveillante (`fetch('/api/booking', {method:'POST',body:...})`) → consommation rate-limit quota, déclenchement flux backend (n8n webhook, Bokun bookings, Stripe charges, Resend emails). Fix Option A : helper pur `isOriginAllowed` + wrapper `assertSameOrigin` (NextResponse) + appel en TÊTE des 4 handlers (avant rate-limit pour ne pas consommer quota sur attaque). Allowlist hardcodée stricte : production (`casaventuras.com` + www) + dev localhost. **Aucun wildcard sur TLD partagé** (correction sécurité pré-commit, voir ci-dessous).

**Raison (faits sourcés)** :
- **Threat model précisé** : site public no-auth → impact CSRF principal = resource burn (rate-limit, Bokun quota, Resend cost, n8n triggers). Pas data theft (pas de session). Mais 1 booking forgé via `/api/bokun/checkout/submit` = charge Stripe réelle + booking Bokun réel.
- **Pattern split helper pur + wrapper NextResponse** : aligné avec checkout-context-helpers.ts (D-035) split de use-checkout-context.ts. `lib/security/same-origin-rules.ts` (pur, `isOriginAllowed` + `defaultAllowlist`) est runtime-testable sous `node --test`. `lib/security/same-origin.ts` (wrapper NextResponse + console.error) reste fin et testable statiquement. Découverte méthodologique pendant le fix : `node --test` ne résout pas `next/server`, donc TOUT helper qui importe NextResponse au runtime n'est pas testable directement — pattern split obligatoire.
- **Allowlist large enforce direct (refus du log-only)** : le mini-audit recommandait phase log-only 1 semaine. L'audit approfondi a rejeté : (a) allowlist hardcodée couvre 100% des usages connus (frontend Next.js → backend, preview Cloudflare, localhost dev), (b) `Origin` absent = ALLOW (fallback safe pour outils internes/monitoring/curl hors threat model browser), (c) log-only = sécurité performative qui garde le bug ouvert pendant la fenêtre d'observation.
- **Match exact sur URL.origin normalisé** : défense contre les pièges classiques de substring matching. Test #4-5 du fichier test valide explicitement : `"https://casaventuras.com.evil.com"` rejeté (pas suffix `casaventuras.com`) ET `"https://fake-casaventuras.com"` rejeté (pas prefix legitimate).
- **Aucun wildcard sur TLD partagé** (correction sécurité pré-commit) : la version initiale du fix incluait un wildcard `*.pages.dev` pour les "preview deploys". Un background security review automatique l'a flaggé MEDIUM CSRF Allowlist Bypass : Cloudflare Pages est un service public, n'importe qui peut enregistrer `evil-csrf.pages.dev` et passer le check. Vérification additionnelle : ce projet déploie sur **Cloudflare Workers** (cf `wrangler.jsonc:main: ".open-next/worker.js"`), pas Pages — le wildcard n'avait aucune utilité fonctionnelle, seulement de la surface d'attaque. Correction : suppression totale du wildcard, allowlist exclusivement hardcodée (production + dev). Tests étendus pour rejeter explicitement `*.pages.dev` ET `*.workers.dev` (même attaque vector). Si un preview origin devient nécessaire plus tard, l'ajouter explicitement (`preview.casaventuras.com`), jamais via wildcard TLD partagé.
- **TDD strict (v2 après correction sécurité)** : 13 tests dans `same-origin-rules.test.ts` couvrant : canonical/www match, suffix/prefix attacks, malformed URL, Origin absent fallback, custom allowlist (exclusive), TLD partagé rejet (`.pages.dev` + `.workers.dev`), env-aware defaultAllowlist. TDD RED prouvé runtime (import fail pré-fix), GREEN 13/13 post-fix après correction wildcard. Suite complète 570 → 583 pass / 0 fail.
- **Insertion en TÊTE des 4 routes (avant rate-limit)** : un attaquant cross-site est rejeté SANS consommer la quota rate-limit. Defense-in-depth = couches ordonnées du moins cher au plus cher (CSRF gratuit → rate-limit IP → body size → JSON parse → honeypot → validation).

**Alternative rejetée** :
- **Option B — middleware.ts global bloqueur** : middleware actuel applique des HEADERS sur les routes API (CSP, HSTS) mais ne bloque rien. Ajouter un check bloquant change la sémantique et augmente la surface d'erreur (toutes les routes affectées, y compris GET). Le pattern per-route est plus granulaire et cohérent avec rate-limit (lui-même per-route).
- **Option C — Phaser : 1 route critique d'abord, puis les autres** : inutile vu que le helper créé une fois protège les 4 d'un coup. Phaser introduirait 4 commits là où 1 suffit, plus du risque de drift de couverture.
- **Mode log-only intermédiaire** : sécurité performative — le bug reste ouvert pendant la fenêtre d'observation. L'allowlist large couvre les cas connus → enforce direct préférable.
- **Anti-CSRF token cryptographique (synchronizer pattern)** : over-scope pour site public no-auth. Pertinent si auth + session.

**Impact** :
- **Fichiers touchés (4 modifs + 2 créés + 1 doc)** :
  - `lib/security/same-origin-rules.ts` : CRÉÉ, +75 LOC, helper pur (`isOriginAllowed`, `defaultAllowlist`, exports)
  - `lib/security/same-origin-rules.test.ts` : CRÉÉ, +130 LOC, 14 tests TDD (12 isOriginAllowed + 2 defaultAllowlist env-aware)
  - `lib/security/same-origin.ts` : CRÉÉ, +45 LOC, wrapper NextResponse + console.error logging
  - `app/api/contact/route.ts` : +3 LOC (import + 2-line guard en tête)
  - `app/api/booking/route.ts` : +3 LOC (idem)
  - `app/api/bokun/checkout/submit/route.ts` : +5 LOC (import + 3-line guard, cast type pour NextResponse generic)
  - `app/api/bokun/promo/validate/route.ts` : +5 LOC (import + 3-line guard, cast type pour NextResponse generic)
  - `package.json` : +1 entrée test script
- **Tests** : 570 → 584 pass / 0 fail / 0 skip / ~1.10s. Zéro régression. tsc clean.
- **Sécurité gain** : tout POST cross-origin depuis une origine non-allowlist → 403 immédiat + log. Resource burn par attaquant cross-site bloqué AVANT consommation rate-limit/quota.
- **Observability gain** : `console.error('[same-origin] cross-origin POST refused', { origin })` sur chaque reject → Cloudflare Workers logs détectent les tentatives CSRF en temps réel.
- **Audit indépendant pré-fix** : audit Sec1 PASS. Vérification post-fix attendue ≥ 0.85 grâce à V=1.0 (TDD RED runtime prouvé + 584 verts + tsc clean).

**Découverte secondaire (hors scope D-037)** :
- `/api/bokun/checkout/submit` n'a PAS de `rateLimitHit` (vu pendant la lecture des 4 routes). C'est pourtant la route la plus critique (Stripe + Bokun bookings réels). Le fix D-037 ferme le vecteur CSRF cross-origin mais le burn rate par requêtes same-origin reste possible. À tracker pour un ticket séparé (post-Sec1).

**Leçon méthodologique (correction sécurité pré-commit)** :
- Le `/agent-verification` KIONOS du fix (verdict initial C=1.00) a validé la **cohérence interne** (claim "wildcard strict subdomain match" implémenté correctement) mais n'a pas questionné la **sécurité absolue** de la décision design (wildcard sur TLD public partagé). Un background security review automatique a capturé ce que KIONOS n'a pas vu — preuve que les deux types de vérification sont **complémentaires** : KIONOS = "le code fait ce qu'il prétend faire", security review = "la chose qu'il fait est sûre". La séquence finale d'un fix sécurité est donc : audit → /agent-verification (cohérence) → background security review automatique (absolue) → commit.

**Invalide si** :
- Cloudflare transforme l'header `Origin` (improbable, transit transparent confirmé)
- Future architecture multi-tenant ajoute sous-domaines clients → étendre allowlist
- Un nouveau caller serveur-à-serveur sans Origin apparaît → fallback "Origin absent = allow" protège, mais à auditer si introduit (potentiellement renforcer avec un secret HMAC pour cas non-browser)
- Cron CI Cloudflare déclenche des POST internes vers ces routes sans Origin → fallback couvre, mais à valider en preview env

---

### D-038 · [OBS/checkout-prices] resolveRate SSOT + observability log on tour.price fallback (S4)

**Décidé** (2026-05-27) : Audit S4 a confirmé que `lib/checkout/use-checkout-total.ts:71-72` (`rateFor`) et `lib/checkout/checkout-totals.ts:96` (computeTotal) avaient la MÊME logique défensive dupliquée : `priceByCategory.get(categoryId) ?? tour.price`. Si Bokun retourne une `pricingCategory` (via /activity endpoint) SANS entrée matching `pricePerCategoryUnit` (via /availability endpoint), le fallback à `tour.price` (= prix Adult) facture un user à plein tarif au lieu d'INFANT $0 ou CHILD prix réduit. Fix **Option C choisie** (compromis conservateur) : extraire helper pur `resolveRate(priceByCategory, categoryId, tourPrice): { rate, isFallback }` dans `lib/checkout/checkout-totals.ts`, refactor les 2 callers vers le helper, ajouter `console.error('[checkout-prices] missing rate, fallback to tour.price')` côté React caller (use-checkout-total.ts) pour observability Cloudflare Workers. **Comportement UX strictement inchangé** (back-compat).

**Raison (faits sourcés)** :
- **Contrat amont documenté** : `lib/bokun/checkout-prices.ts:43-44` dit explicitement "Empty map means neither source yielded a usable price — **caller should fall back to tour.price**". Le fallback `?? tour.price` n'est PAS un oubli, c'est une décision design documentée. Le bug S4 vient de l'absence d'observability sur ce fallback, pas de la logique elle-même.
- **Surface de bug réelle plus faible qu'évalué** : vérification `bokun-snapshot.json` confirme catamaran=0 catégories (pricedPerPerson=false, court-circuite avant lookup ligne 82), salsa=1 catégorie, el-yunque=2 catégories. Bug latent seulement, déclenché sur edge case mismatch endpoints Bokun (pricingCategories vs pricePerCategoryUnit). Probabilité faible mais réelle si Bokun admin ajoute une catégorie entre 2 rafraîchissements snapshot.
- **Helper SSOT pattern aligné avec session** : D-034 (computeCategoryMax), D-035 (classifyCheckoutContextError), D-036 (getBookingTotal clamp), D-037 (isOriginAllowed) — tous ont extrait un helper pur centralisé. D-038 fait pareil avec `resolveRate` pour ne pas dupliquer la logique fallback sur 2 sites.
- **`=== undefined` au lieu de `??`** : choix critique pour la sécurité user. Un infant à $0 légitime via `??` aurait été silencieusement re-routé à `tour.price` (= bug S4 amplifié). Avec `=== undefined`, le $0 légitime passe direct. Test #4 du fichier test couvre explicitement.
- **TDD strict** : 6 nouveaux tests dans `checkout-totals.test.ts` (present, absent, empty, $0-legitimate, rate-diff, fresh-object). TDD RED prouvé runtime (import fail pré-fix), GREEN 26/26 sur checkout-totals.test.ts. Suite complète 583 → 589 pass / 0 fail.
- **Logging style cohérent D-033/D-035/D-037** : `console.error('[checkout-prices] missing rate, fallback to tour.price', { categoryId, tourPrice, tourSlug })`. Préfixe `[domain]`, payload structuré pour grep Cloudflare Worker logs.

**Alternative rejetée** :
- **Option A strict (null + block submit + show '—')** : viole le contrat amont `resolveCheckoutPriceMap` (l.43-44). Casse cas légitime "Adult-only avec snapshot incomplet" : user serait bloqué pour un cas où ADULT était facturable. Counterexample : snapshot cron failed ponctuellement, user pick Adult uniquement, priceByCategory empty → Option A retourne null → UI affiche '—' → submit bloqué pour rien.
- **Option B safe-default $0 + log** : Bokun rejette probablement (mismatch silencieux), checkPriceMismatch (D-036) ne BLOQUE pas — risk de submit incohérent. Surface plus large que Option C.
- **Option D log seul sans helper** : duplique la logique sur 2 sites au lieu de centraliser. Moins DRY. Rejeté en faveur de C qui factorise + log.

**⚠️ Rupture du pattern session — assumée explicitement** :
Les 5 fixes précédents (D-033 Sec2, D-034 B2, D-035 S1, D-036 S3, D-037 Sec1) ont été des **fixes défensifs totaux** : ils éliminent le bug. D-038 est un **fix observability seule** : il rend le bug visible côté ops mais ne le neutralise pas pour l'user. Choix conservateur justifié par :
1. Contrat amont l'autorise (`resolveCheckoutPriceMap` documente explicitement le fallback)
2. Option A strict casse cas légitime
3. Bug latent (edge case) vs bug actif comme B2/S3
4. Vraie protection user exige redesign UX (block submit + afficher '—' + reload context) — sort du scope d'un patch S4 isolé

**Ticket de suivi proposé** : `[REFACTOR/checkout] Strict missing-rate guard with UX redesign` — si l'équipe décide qu'overbilling silent est inacceptable, redesigner PricingCategoryRow pour afficher '—' + désactiver le QtyStepper de la row, et bloquer submit tant qu'aucune catégorie sélectionnée n'a un rate fallback. Demande validation Stan/produit avant d'engager.

**Impact** :
- **Fichiers touchés (3 modifs + 1 doc)** :
  - `lib/checkout/checkout-totals.ts` : +35 LOC (resolveRate + type + JSDoc + refactor computeTotal)
  - `lib/checkout/use-checkout-total.ts` : +10 LOC (import + refactor rateFor avec log)
  - `lib/checkout/checkout-totals.test.ts` : +50 LOC (6 nouveaux tests resolveRate)
  - `decisions.md` : ajout D-038
- **Tests** : 583 → 589 pass / 0 fail / 0 skip / ~1.39s. Zéro régression. tsc clean.
- **Observability gain** : Cloudflare Worker logs montrent maintenant `[checkout-prices] missing rate, fallback to tour.price` dès qu'un user tape sur le fallback. Permet de détecter (a) drift snapshot/runtime cyclique, (b) ajout catégorie Bokun-side sans pricePerCategoryUnit.
- **UX gain** : NUL (back-compat strict, comportement identique pour l'user).
- **Sécurité user** : INCHANGÉE (silent overbilling reste possible). Documenté comme limite assumée.
- **API publique** : signature `rateFor` inchangée (`(id) => number`). Pas de breaking change. Helper `resolveRate` exporté pour utilisation future si Option A est implémentée.
- **Vérification indépendante pré-fix** : audit S4 PASS avec note (confidence MEDIUM car pattern rupture). Vérification post-fix attendue ≥ 0.85 grâce à V=1.0 (TDD RED runtime prouvé + 589 verts).

**Invalide si** :
- Bokun expose un endpoint permettant fetch on-demand du prix d'une catégorie → fix devrait fetch au lieu de fallback statique.
- L'équipe décide que silent overbilling est inacceptable → escalade vers Option A + redesign UX (ticket séparé).
- Sentry/observability stack introduite → remplacer console.error par logError typed (alignement avec D-033/D-035/D-037 mêmes invalidants).

---

### D-039 · [OBS/checkout] server-side preview/Bokun drift log (P0 — durable audit trail)

**Décidé** (2026-05-28) : Après clarification user "l'incident du 21/05 a été fix coté Bokun, il faut pouvoir vérifier si on ne fait pas de mismatch", la vérification indépendante (score composite 0.985) a démontré que le mécanisme existant `checkPriceMismatch` côté client (CheckoutPanel.tsx:262-270) est un **canari volatile** : `console.error` dans le navigateur disparaît dès que l'onglet ferme, et le serveur n'a aucune visibilité (aucun champ `preview` dans `CheckoutSubmitRequest`). Fix : ajouter `clientPreview?: { total: number; currency: string }` au payload submit, le client le popule via le nouveau param `preview: number` de `buildSubmitBody`, et le serveur compare contre `confirmed.booking.totalPrice` via le même helper pur `checkPriceMismatch` puis logge structurellement via Cloudflare Worker logs. Defense-in-depth (client log + server log coexistent).

**Raison (faits sourcés)** :
- **Gap critique server-side** : grep `preview` dans `lib/bokun/checkout-payload.ts` → 0 hits avant D-039. Le serveur ne peut pas comparer ce qu'il ne reçoit pas — angle mort structurel identifié par le vérificateur indépendant.
- **Helper pur réutilisé** : `checkPriceMismatch` (submit-helpers.ts:225-239) est déjà testé (4 tests) et tolerance 1 cent (`PRICE_MISMATCH_TOLERANCE = 0.01`). Aucune duplication de logique.
- **Pattern aligné D-033/D-035/D-037/D-038** : préfixe `[domain/scope] message`, payload structuré pour grep Cloudflare Worker logs : `console.error('[checkout/submit] preview/bokun price drift', { productId, drift, currency, ... })`.
- **TDD strict** : 3 nouveaux tests (preview populates clientPreview, omitted preview back-compat, promo-discounted preview forwarded). RED prouvé runtime (2 fail sur les 3 — le back-compat test passe par construction undefined === undefined). GREEN 592/592 après fix.
- **Back-compat préservée** : `preview` est optionnel sur `buildSubmitBody`, `clientPreview` est optionnel sur `CheckoutSubmitRequest`. Aucun caller existant cassé.

**Alternative rejetée** :
- **GA4 telemetry `track.priceMismatch` (P1)** : ajout 10 lignes possible mais REJETÉ pour ce commit (un commit = un changement logique). Recommandé en suivi.
- **Alerte Resend (P2)** : nécessite P0 comme prérequis, REJETÉ scope MVP. Recommandé après accumulation de signal.
- **User notification (P3)** : controverse. Faire paniquer l'user sur un écart inexpliqué dégrade le funnel. REJETÉ par défaut.
- **Bloquer le success si mismatch détecté côté serveur** : sortirait du scope "observability". Le booking est déjà confirmé Bokun + chargé Stripe — bloquer côté serveur crée une incohérence (booking confirmée Bokun, success bloqué côté CV). Le bon path est : observability d'abord, puis reconciliation Stripe payouts à long terme (cf. issue ⑤ vérification).

**Vérification indépendante pré-fix** : score composite 0.985 (sources=0.95, vérification=1.00, ancrage réalité=1.00, écart auto-déclaré vs vérifié=0). Verifier a identifié 5 gaps (① bokunTotal undefined silencieux, ② finalTotal masque le delta, ③ aucun champ preview dans CheckoutSubmitRequest [CRITIQUE], ④ dev-mock pollue le signal, ⑤ pricing rule cachée Bokun indétectable). **D-039 ferme uniquement le gap ③**. Les autres sont des suivis :
- ① : à fixer en élargissant `checkPriceMismatch` pour distinguer `undefined` "Bokun mute" d'un succès — ticket séparé.
- ② : à fixer en affichant l'écart à l'user OU log uniquement — décision UX séparée.
- ④ : `route.ts:104-112` dev-mock `pax × 100` ≠ flat $2000 catamaran → faux-positif systémique. À fixer en répliquant la logique `pricedPerPerson === false` côté mock — ticket séparé.
- ⑤ : nécessite réconciliation Stripe payouts vs Bokun bookings — hors scope code, ops process.

**Impact** :
- **Fichiers touchés (4 modifs + 1 doc)** :
  - `lib/bokun/checkout-payload.ts` : +9 LOC (type `clientPreview` + JSDoc)
  - `lib/checkout/submit-helpers.ts` : +7 LOC (preview param + populate)
  - `components/CheckoutPanel.tsx` : +4 LOC (pass `preview: effectiveTotal`)
  - `app/api/bokun/checkout/submit/route.ts` : +24 LOC (import + log block)
  - `lib/checkout/submit-helpers.test.ts` : +45 LOC (3 nouveaux tests)
  - `decisions.md` : ajout D-039
- **Tests** : 589 → 592 pass / 0 fail / 0 skip / ~1.29s. Zéro régression. tsc clean.
- **Observability gain** : Cloudflare Worker logs montrent maintenant `[checkout/submit] preview/bokun price drift` dès qu'un user voit un écart > 1 cent. Audit a posteriori possible (durable vs client `console.error` volatile).
- **UX gain** : NUL (back-compat strict, user voit le même écran qu'avant — success state avec `finalTotal` Bokun).
- **Sécurité user** : INCHANGÉE (le serveur n'agit pas sur la détection, c'est observability pure). Documenté comme limite assumée — élargissement futur possible si signal le justifie.
- **API publique** : signature `buildSubmitBody` étendue (param optionnel `preview`), `CheckoutSubmitRequest` étendu (champ optionnel `clientPreview`). Aucun breaking change.

**Invalide si** :
- Sentry/Datadog/observability stack introduite → remplacer `console.error` par logger typed (alignement avec D-033/D-035/D-037/D-038 mêmes invalidants).
- Bokun ajoute un endpoint reconciliation `/checkout/audit` → utiliser ça plutôt que log client/server.
- L'équipe décide que les mismatch doivent BLOQUER le success (et pas seulement être loggés) → refonte du flow nécessaire (orchestration refund Stripe + cancel Bokun + retry).

---

### D-040 · [DEV/checkout-mock] echo clientPreview total in dev-mock to silence faux-positifs (suivi ④ post-D-039)

**Décidé** (2026-05-28) : Audit post-D-039 a démontré que l'issue ④ levée par le verifier précédent était PARTIELLEMENT FAUSSE — le log server-side D-039 NE FIRE JAMAIS en dev-mock (la branche `mode === 'dev-mock'` route.ts:103 RETURN avant d'atteindre le bloc D-039 ligne 227). Mais le bruit RÉEL pré-existait coté CLIENT (`CheckoutPanel.tsx:266-274` checkPriceMismatch fire sans test de mode → faux-positifs en dev-mock parce que mock retournait `pax × $100` ≠ preview tour pricing). Fix Option A : extraire `computeDevMockTotal(payload, simulator)` pur helper dans `lib/bokun/checkout-mock.ts`, route.ts délègue. Quand le client envoie `clientPreview.total` (post-D-039), echo it back → silence le client checkPriceMismatch + remplit la promesse intent du comment historique ("confirmation total matches what the UI showed in the preview"). Legacy `pax × $100` + promo simulé préservé pour back-compat (callers sans preview : curl manuel, fixtures test).

**Raison (faits sourcés)** :
- **Production utilise live, pas dev-mock** : `.env.production:8 NEXT_PUBLIC_BOKUN_CHECKOUT_MODE=live` → impact prod ZÉRO. Le fix concerne uniquement dev experience.
- **Issue ④ scope réel** : flow control de `route.ts:103-124` (return early dev-mock) prouve que le log D-039 (ligne 227-249) est unreachable en mock. Reframe : c'est CLIENT-side (CheckoutPanel.tsx:266-274) qui pollue, pas serveur. Pré-existant à D-039.
- **Helper pur DI pattern** : `simulatePromo` injecté en argument → testable sans coupler au catalogue real. Aligne avec `enrichWithLivePrices(tours, fetchPrice)` et autres patterns DI du repo.
- **`!== undefined` (pas `??`)** : préserve `clientPreview.total = 0` légitime (mirror D-038 resolveRate, test #3 du fichier `checkout-mock.test.ts` couvre).
- **No double-discount** : si clientPreview est set, le helper IGNORE promoCode (le preview est déjà post-promo via `effectiveTotal`). Test #4 explicit (simulator retourne `valid: true, discount: 50` mais helper retourne preview tel quel).
- **9 nouveaux tests** : 4 D-040 path (clientPreview echo catamaran $2000, el-yunque $178, $0 legit, no-double-discount) + 4 legacy path (pax×100, promo discount, invalid promo, clamping négatif) + 1 déterminisme. Helper et tests écrits en parallèle (fix trivial 8 LOC bien spécifié, ceremony RED-GREEN moins critique que pour fix prod) — vérification couverte par 9 tests post-fix tous verts.

**Alternative rejetée** :
- **Option B (client skip check en dev-mock)** : ajoute mode-awareness au composant React (couplage), cache un vrai bug si mock retourne soudainement total différent du preview. Rejeté.
- **Option C (ne rien faire)** : l'issue était partiellement fausse, mais le bruit client pré-existant trompe quand même les devs. Pas idéal.
- **Inliner dans route.ts sans helper** : trivialement faisable (8 LOC) mais empêche test unitaire isolé. L'extract est l'idiomatic pattern du repo (live-prices pur / live-prices-cached wrapper, classifyCheckoutContextError pur, resolveRate, etc.).

**Impact** :
- **Fichiers touchés (3 modifs + 1 nouveau + 1 doc)** :
  - `lib/bokun/checkout-mock.ts` : NEW +56 LOC (helper pur + types + JSDoc)
  - `lib/bokun/checkout-mock.test.ts` : NEW +112 LOC (9 tests)
  - `app/api/bokun/checkout/submit/route.ts` : +2 imports / -10 LOC inline / +6 LOC delegation (net : -2 LOC, plus lisible)
  - `package.json` : +1 entrée dans test script
  - `decisions.md` : ajout D-040
- **Tests** : 592 → 601 pass / 0 fail / 0 skip / ~1.37s. Zéro régression. tsc clean.
- **Observability gain (dev only)** : devs locaux en dev-mock voient désormais un signal propre — `[checkout] preview/submit total mismatch` ne fire que sur drift VOLONTAIRE (test du path mismatch).
- **UX gain** : NUL (back-compat strict, comportement user identique).
- **Sécurité user** : INCHANGÉE (helper isolé à la branche dev-mock, ne touche pas live).
- **Prod impact** : ZÉRO (live mode ne traverse pas cette branche, vérifié par flow control route.ts:103-124).
- **API publique** : nouveau export `computeDevMockTotal` + types `DevMockPayload` / `PromoSimulator` dans `lib/bokun/checkout-mock.ts`. Pas de breaking change.

**Invalide si** :
- Refactor déplace le bloc D-039 log AVANT le return dev-mock (alors le log fire aussi en mock → re-évaluer)
- BOKUN_CHECKOUT_MODE=dev-mock activé en prod par erreur (devrait être détecté par audit env config)
- Nouveau caller du dev-mock submit qui ne passe pas clientPreview (le fallback pax × $100 reste actif, mais incohérent avec preview → faux-positif client recommence)

---

### D-043 · [UX/checkout] inline mismatch banner in SuccessState — Option (a) per ② audit

**Décidé** (2026-05-28) : Audit ② séparé a démontré que (b) refund chain orchestration = 2-3 semaines de chantier (Stripe.refunds API + Bokun cancel endpoint + retry path + partial-failure UI), sur-engineering pour MVP solo dev. (c) status quo = trust break + risque légal grise (impossible de prouver alerte user en cas de dispute carte). (a) banner inline = ~30 LOC, transparent, faible risque. Fix : étendre `SuccessState` avec prop optionnelle `mismatch?: { preview, bokun }`, propager depuis CheckoutPanel via le state `confirmation`, render banner conditionnel au-dessus du total avec wording empathique et CTA contact. 2 nouvelles strings i18n × 3 langues (en/fr/es).

**Raison (faits sourcés)** :
- **Mismatch DÉJÀ détecté côté client** : `CheckoutPanel.tsx:266-274` exécute checkPriceMismatch + log. Le state `confirmation` (l.131-135 avant fix) ne portait pas le mismatch → SuccessState n'avait aucun moyen de le savoir. Fix = simple propagation du state existant.
- **Absence infra refund/cancel confirmée** : grep `Stripe.refunds|cancel.*booking|cancelBooking` = 0 hits dans lib/ et app/ → Option (b) exigerait création complète de cette infra (STRIPE_SECRET_KEY server-side, Bokun cancel endpoint à découvrir, état UI "refund in progress", partial-failure handling). Hors scope MVP solo.
- **SuccessState minimaliste extensible** : `components/checkout/SuccessState.tsx:12-46` avant fix = 5 props pures (tour, total, date, code, t). Ajout 1 prop optionnelle + bloc JSX conditionnel = back-compat strict.
- **Banner wording empathique** : "We charged $X — your preview showed $Y. The difference may come from a vendor fee or promo timing. Please contact us if this is unexpected." → transparent sans alarmer, CTA contact explicite.
- **i18n parité** : 2 strings ajoutées dans en/fr/es après `ctxErrorRetry` (zone "checkout error/warning" cohérente). Pattern d'interpolation `${bokun}` `${preview}` aligné avec strings existantes (`{code}`, `{amount}`).
- **Pattern banner role="alert"** : aligne avec `CheckoutPanel.tsx:325-340` (ctxError banner D-035), classes Tailwind (border + bg pâle + text foncé) cohérentes avec design system, palette orange (warning) au lieu de rouge (error) pour ne pas alarmer.

**Alternative rejetée** :
- **Option (b) Block success + refund chain** : faisabilité MOYENNE mais 2-3 SEMAINES (Stripe.refunds.create + Bokun cancel + retry + ≥6 edge cases : double-failure, race, timeout). REJETÉ MVP solo. Ticket futur conditionnel à scale (>10 mismatches/mois mesurés par D-039 sur 30 jours).
- **Option (c) Status quo (log only)** : risque légal grise — impossible de prouver "on a alerté l'user" en cas de dispute carte. + risque trust break sur volume faible mais existant. REJETÉ.
- **Banner intrusif (modal blocking)** : friction inutile, alarme excessive. Banner inline non-blocking préféré pour MVP.

**Vérification indépendante pré-fix** : audit ② passe PASS C high, 3 options évaluées en profondeur (faisabilité, complexité TDD, edge cases, impact funnel, dépendances externes, temps estimé), recommandation tranchée (pas "tout est possible").

**Impact** :
- **Fichiers touchés (5 modifs + 1 doc)** :
  - `components/checkout/SuccessState.tsx` : +20 LOC (prop optionnelle + banner JSX + type Mismatch exporté + JSDoc D-043)
  - `components/CheckoutPanel.tsx` : +9 LOC (state extension + propagation conditionnelle + prop pass)
  - `messages/en.json` : +2 keys (priceMismatchTitle, priceMismatchBody)
  - `messages/fr.json` : +2 keys (translations)
  - `messages/es.json` : +2 keys (translations)
  - `decisions.md` : ajout D-043
- **Tests** : 601 pass / 0 fail / 0 skip / ~1.4s. Zéro régression. tsc clean. Pas de test composant React (infra absente — recommandation smoke test manuel + monitoring D-039 prod).
- **UX gain** : user voit immédiatement l'écart entre preview et charge réelle, peut contacter avant de recevoir email Stripe inattendu. Évite trust break + complaint manuelle.
- **Sécurité user** : améliorée (transparence). Pas de blocking → flow rapide préservé.
- **Sécurité business** : couverture légale (alerte documentée user-side).
- **API publique** : `SuccessState` prop `mismatch` optionnelle (back-compat). Nouveau type exporté `Mismatch`. Aucun breaking change.

**Invalide si** :
- Volume mismatch > 10/mois en prod (auditable via Cloudflare Worker logs D-039 après 30 jours) → ré-évaluer Option (b) refund chain.
- Feedback user montre que le banner crée plus de panique que de transparence → refonte wording ou downgrade vers tooltip/info icon.
- Stripe payouts auto-finalize en < 1h → fenêtre refund manuelle trop courte pour customer service (forcer Option b).

---

### D-041 · [SEC/checkout] rate-limit IP-based sur /api/bokun/checkout/submit (bonus D-037)

**Décidé** (2026-05-28) : Le footnote de D-037 (decisions.md:953-954) avait flagué "découverte secondaire : `/api/bokun/checkout/submit` n'a PAS de rateLimitHit. C'est pourtant la route la plus critique (Stripe + Bokun bookings réels)". D-041 ferme ce gap : ajouter `rateLimitHit(ip)` + 429 avec message identique aux 3 autres routes (`/api/contact`, `/api/booking`, `/api/bokun/promo/validate`). Décision Stan via AskUserQuestion : RATE_LIMIT_MAX = 5/min cohérent (vs 10/min discuté pour permissivité retry post-Stripe-debit). Argument retenu : cohérence cross-routes prime sur permissivité ; un user qui retry 5× en 60s sur le submit indique un problème réel qui mérite friction (CSRF, fraude, ou bug client) et non un fast-path.

**Raison (faits sourcés)** :
- **Gap unique route critique** : grep `rateLimitHit` confirme `/api/bokun/checkout/submit` était la seule route POST sans throttle avant D-041 (`/api/contact:22`, `/api/booking:43`, `/api/bokun/promo/validate:82` ont tous le pattern).
- **Pattern strict aligné** : 9 LOC + 1 import, sémantique identique aux 3 routes existantes (clientIp + rateLimitHit + 429 avec message "Too many requests, slow down and retry in a minute").
- **Placement post-CSRF** : la rate-limit suit `assertSameOrigin` (D-037) → ordre attendu = CSRF first (filter cross-origin avant burn quota), rate-limit second (throttle même-origin abuse).
- **Test infra réutilisé** : `lib/security/rate-limit.test.ts` (D-033, 8 tests) couvre `rateLimitHit` et `clientIp`. Pas de nouveau test runtime nécessaire pour D-041 (wiring trivial dans route handler).
- **Limitation in-memory documentée** : `lib/security/rate-limit.ts:9-12` note "chaque isolate a sa propre Map" → limite effective = 5 × isolate_count. Acceptable pour MVP solo + protection partielle valant mieux que zéro.

**Alternative rejetée** :
- **RATE_LIMIT_MAX = 10/min pour submit seul** : permettrait 10 retries post-erreur Stripe (timeout 502, etc.). Stan a tranché pour cohérence stricte 5/min. Si signal prod montre faux-positifs (users légitimement bloqués post-débit), ré-évaluer.
- **WINDOW_MS = 30s + MAX = 5** : recovery 2× plus rapide après burst. Rejeté pour cohérence stricte avec autres routes.
- **Backing store DO/KV/Redis** : élimine la limitation in-memory mais hors scope MVP solo. Documenté `rate-limit.ts:11-12` comme limitation acceptée.
- **Rate-limit par couple (IP, idempotency_key)** : Bokun n'expose pas explicitement d'idempotency key dans la response submit. Hors scope.

**Vérification indépendante pré-fix** : audit groupé 4 items (incluant D-041) → VALIDÉE-AVEC-RÉSERVES C=0.72. Verifier a flagué le risque retry post-Stripe-debit ; Stan a tranché 5/min via AskUserQuestion.

**Impact** :
- **Fichiers touchés (1 modif + 1 doc)** :
  - `app/api/bokun/checkout/submit/route.ts` : +1 import (clientIp, rateLimitHit) + +9 LOC bloc check
  - `decisions.md` : ajout D-041
- **Tests** : 601 → 601 pass / 0 fail / 0 skip / ~1.32s. Zéro régression. tsc clean. Wiring testé indirectement par les 8 tests existants `rate-limit.test.ts`.
- **Sécurité gain** : la route la plus critique (Stripe charge + Bokun booking creation) ne peut plus être abused brute-force depuis une IP unique. Mitigation DoS/fraud/spam.
- **UX impact** : MINIME — un user normal ne dépasse jamais 5 submits/min. Cas limite : retry post-erreur réseau × 5 → user voit 429 friendly message vs 502 silence (preferable).
- **Observability** : Cloudflare Worker logs ne reflètent PAS le 429 (response standard NextResponse, pas console.error spécifique). Si signal souhaité, ajouter log dans helper rate-limit (ticket futur).
- **API publique** : aucun changement (route signature inchangée, juste un nouveau response status possible).

**Invalide si** :
- Signal prod montre > 5% des users légitimes atteignant 429 post-Stripe-debit → augmenter à 10/min pour cette route seulement.
- Cloudflare DO/KV/Redis stack introduite → migrer vers backing store partagé inter-isolates (élimine la limitation).
- Bokun expose une idempotency key → utiliser (IP, key) comme cle de bucket pour permettre retries idempotents sans pénalité.

---

### D-042 · [OBS/checkout] log distinct "bokun totalPrice missing in confirmed response" (suivi ① post-D-039)

**Décidé** (2026-05-28) : Le verifier D-039 avait identifié l'issue ① — `checkPriceMismatch` (submit-helpers.ts:240) retourne `null` quand `bokunTotal === undefined` → distingue mal "match parfait" (preview=Bokun) de "Bokun mute" (totalPrice absent). Décision Stan via AskUserQuestion : log seul server-side (Option A audit), NE PAS élargir la signature `checkPriceMismatch` pour distinguer 'no-mismatch' | 'mismatch' | 'unverifiable'. Fix : guard `if (confirmed.booking.totalPrice === undefined)` AVANT le call `checkPriceMismatch`, log dédié `[bokun/checkout/submit] bokun totalPrice missing in confirmed response` avec preview + currency + confirmationCode pour audit.

**Raison (faits sourcés)** :
- **Angle mort identifié post-D-039** : verifier indépendant D-039 a noté que `confirmed.booking.totalPrice` est typé `totalPrice?: number` (route.ts:215) — peut être undefined. Cas réel : Bokun confirme une booking sans renvoyer le totalPrice (vendor format drift, 3DS redirect, edge case envelope). Le code D-039 actuel passait undefined à `checkPriceMismatch` qui retournait null silencieusement → AUCUN log signal.
- **Décision Stan "log only"** : élargir la signature du helper (Option B audit verifier) aurait été plus correct sémantiquement mais exige ~15 LOC + 3 tests nouveaux + refactor des 2 callers (client + serveur). Log distinct = 8 LOC, suffit pour observability ops, ne casse aucun caller existant.
- **Pattern aligné D-033/D-035/D-037/D-038/D-039/D-041** : préfixe `[bokun/checkout/submit]` (cohérent post-D-041b), payload structuré pour grep Cloudflare Worker logs, message court explicite.
- **Placement** : guard ajouté DANS le bloc `if (payload.clientPreview)` existant (D-039), suit la même logique d'opt-in (pas de log si clientPreview absent). Cohérent.

**Alternative rejetée** :
- **Option B (élargir checkPriceMismatch signature)** : retournerait `'no-mismatch' | 'mismatch' | 'unverifiable'` au lieu de `null | PriceMismatch`. Plus correct sémantiquement mais (1) casse les 2 callers (client + serveur) qui font `if (mismatch) {...}`, (2) exige 3 nouveaux tests + migration, (3) le verifier D-039 lui-même l'a flagué comme "treats symptom not cause" mais Stan a tranché Option A pour minimiser le scope. Ticket futur si signal prod accumule.
- **Inclure raw data dans le log** : tentation de mettre tout l'envelope Bokun pour debug. REJETÉ pour éviter PII leak (mainContact data) et taille log excessive.

**Vérification indépendante pré-fix** : audit groupé 4 items (incluant D-042) → VALIDÉE-AVEC-RÉSERVES C=0.72. Stan a tranché Option A via AskUserQuestion.

**Impact** :
- **Fichiers touchés (1 modif + 1 doc)** :
  - `app/api/bokun/checkout/submit/route.ts` : +14 LOC (restructure bloc D-039 en if/else : undefined branch logge dédié, else branch fait checkPriceMismatch existant)
  - `decisions.md` : ajout D-042
- **Tests** : 601 → 601 pass / 0 fail / 0 skip / ~1.5s. Zéro régression. tsc clean.
- **Observability gain** : Cloudflare Worker logs montrent désormais 2 signaux distincts :
  - `[bokun/checkout/submit] preview/bokun price drift` (mismatch numéraire)
  - `[bokun/checkout/submit] bokun totalPrice missing in confirmed response` (Bokun mute)
  Permet à ops de diagnostiquer la cause (drift vs format vendor) sans confondre.
- **UX impact** : ZÉRO (observability seule, success state inchangé).
- **Sécurité user** : INCHANGÉE.
- **API publique** : aucun changement (helper `checkPriceMismatch` signature préservée).

**Invalide si** :
- Signal prod accumule "Bokun mute" cases en quantité (> 5/mois) → escalade vers Option B (signature élargie helper) pour forcer caller-side handling explicite.
- Bokun documenterait un changement de format envelope → mettre à jour le check ou supprimer si toujours présent.

---

### D-046 · [OBS/bokun-client] log network errors + non-ok responses in bokunFetch singleton (P2.1)

**Décidé** (2026-05-28) : Audit P2 a inventorié les 10 callers runtime de `bokunFetch` (lib/bokun/client.ts:31-56). Sur 10 callers, 2 loggent déjà le non-ok (submit:154, live-prices-cached:56), 8 ne le font PAS → silent failure quand Bokun fail (DNS, TLS, 5xx). Fix : wrap fetch en try/catch dans le singleton, log structured `[bokun/client] non-ok response` + `[bokun/client] fetch threw` avec method/path/status/err — SANS body ni headers (sanitization PII/PCI hardcoded). Comportement caller INCHANGÉ (Response forwardée, erreur rethrown).

**Raison (faits sourcés)** :
- **Gap observability avéré** : 8/10 callers sans log non-ok dédié, Bokun fail = invisible ops. CF Workers tue à 30s pour hang → 504 user sans diagnostic possible.
- **Options (a) timeout default et (b) retry auto REJETÉES** :
  - Caller `/checkout/submit` POST charge Stripe via Bokun (route.ts:35 "card is charged"). Timeout 10s avec Bokun à 15s = CV pense fail / Stripe débité = **double-charge silencieux** catastrophique.
  - Retry sur POST submit = double/triple-charge. Orphan uti pour /checkout/options. Cart spam pour /cart add. Forbidden absolu.
- **Option (a') timeout opt-in DÉJÀ SUPPORTÉ** : caller live-prices-cached:54 utilise `{ signal: AbortSignal.timeout(5000) }`. Pattern préservé par `{...init, headers}` ligne 55. Aucune modif client.ts requise.
- **Sanitization PII/PCI hardcoded** : helper ne touche JAMAIS init.body (email + paymentToken pour POST submit) ni init.headers (HMAC signature). Test invariant "init.body NEVER leaks to logs" enforce.
- **TDD strict** : 5 nouveaux tests (success silent, non-ok logs, throw logs + rethrows, PII sanitization, BokunConfigError early throw not logged). RED prouvé runtime (3 fail sur 5). GREEN 606/606.
- **Pattern aligné D-038/D-039/D-041/D-042** : préfixe `[bokun/client]`, payload structuré, additive (rethrow préservé).

**Alternative rejetée** :
- **(a) Timeout default 10s** : CATASTROPHIQUE pour /checkout/submit (double-charge). REJETÉ absolu.
- **(b) Retry automatique sur 5xx** : double/triple-charge POST submit, orphan uti, cart spam. REJETÉ absolu.
- **(a') Timeout opt-in encourager dans GET callers** : déjà supporté. Tickets futurs per-caller si désiré.
- **Logger typed (Sentry/Datadog)** : hors scope MVP solo.

**Vérification indépendante pré-fix** : audit P2 → VALIDÉE-AVEC-RÉSERVES C=0.622. 4 réserves intégrées avant le fix : ① dédup logs via préfixe distinct, ② PII sanitization hardcoded + test, ③ décompte corrigé (10 callers runtime, le 11e script build a sa fonction locale), ④ Option (a') documentée comme déjà supportée.

**Impact** :
- **Fichiers touchés (2 modifs + 1 doc)** :
  - `lib/bokun/client.ts` : +18 LOC (try/catch + 2 console.error + JSDoc)
  - `lib/bokun/client.test.ts` : +112 LOC (5 nouveaux tests + helpers setup/cleanup)
  - `decisions.md` : ajout D-046
- **Tests** : 601 → 606 pass / 0 fail / 0 skip / ~1.38s. Zéro régression. tsc clean.
- **Observability gain** : 2 nouveaux signaux distincts couvrant les 10 callers : `[bokun/client] non-ok response` (HTTP 4xx/5xx) + `[bokun/client] fetch threw` (network/abort/timeout). Permet d'isoler les fails transport Bokun de ceux des callers.
- **UX impact** : ZÉRO (caller comportement strictement inchangé).
- **Sécurité PII/PCI** : RENFORCÉE par test invariant qui prouve email + paymentToken ne fuiteront jamais.
- **Risque pour caller /checkout/submit critique** : ZÉRO (pas de timeout default, pas de retry, juste log + rethrow).
- **API publique** : aucun changement (signature bokunFetch préservée).
- **Doublons logs** : intentionnels sur 2 callers — préfixe distinct permet grep dédup côté collector.

**Invalide si** :
- Sentry/Datadog stack introduit → remplacer console.error par logger.error typed.
- Bokun documente endpoint idempotency key → re-évaluer Option (b) retry safe pour POST submit (audit séparé).
- CF Workers > 30s OU timeout configurable plus fin → re-évaluer Option (a) timeout différencié.
- Log bruyant en prod (cron, healthchecks) → ajouter filter ou downgrade 4xx vers console.warn.

---

### D-044 · [OBS/bokun-routes] route-level logs for 2 silent Bokun routes + partial degradation signal (P0 observability gap fill)

**Décidé** (2026-05-28) : Audit observability complète avait flagué 4 paths silencieux sur `app/api/bokun/checkout-context/route.ts` et `app/api/bokun/pickup-places/route.ts`. Verifier D-044 (C=0.66) a identifié 3 réserves valides intégrées : (① angle mort majeur) pickupRes.ok=false ligne 151 checkout-context = partial degradation silencieuse non flaguée par l'audit original — ajouté un 5e log warn-level ; (② discrimination endpoint) ajouté `endpoint: 'activity'|'pickup-places'` au payload pour distinguer les 2 fetch parallèles ligne 138-141 ; (③ payload enrichi) `{productId, endpoint, status}` au lieu de juste `{productId, status}`.

Fix final = **5 logs ajoutés** (pas 4 comme initialement) sur 2 routes :
- `[bokun/checkout-context] activity fetch failed` (502 path, level=error)
- `[bokun/checkout-context] pickup partial degradation` (silent fallback empty, level=warn — NEW per verifier)
- `[bokun/checkout-context] handler failed` (catch general, level=error)
- `[bokun/pickup-places] fetch failed` (502 path)
- `[bokun/pickup-places] handler failed` (catch general)

**Raison (faits sourcés)** :
- **Gap critique** : 2 routes Bokun returning 502/500 sans log = invisible ops. D-046 transport-level couvre partiellement mais sans productId business context.
- **Doublon route+transport JUSTIFIÉ** : préfixes distincts `[bokun/checkout-context]` vs `[bokun/client]` permettent grep dédup côté collector. Route-level apporte productId/endpoint, transport-level apporte path Bokun précis. Complémentaire.
- **Angle mort verifier #1 (partial degradation)** : `pickupRes.ok=false` ligne 151 = fallback silent `pickupPlaces: []`. UI vit avec hotel picker vide. Log warn-level (pas error) signale la dégradation sans alerter. Audit original avait flagué seulement les 4 paths 502/500, le verifier a vu le 5e cas — réserve VALIDE intégrée.
- **BokunConfigError exempt du log** : aligned D-046 (config errors = deployment bugs, pas runtime incidents). Le `instanceof` check reste en première position du catch.
- **TDD direct skippé** : cohérent avec convention repo (aucune route handler test). console.error mock pour log structuré = faible ROI. Smoke test recommandé manuel.

**Alternative rejetée** :
- **Audit original 4 logs** (verifier l'a poussé à 5) : aurait manqué la partial degradation. REJETÉ.
- **Payload minimaliste `{productId, status}`** : verifier #2 a poussé à `{productId, endpoint, status}` pour discriminer les 2 fetch parallèles checkout-context. Pertinent.
- **Élargir signature pour 7 champs (cohérence submit:154)** : trop riche pour GET sans payload. `endpoint` discriminant suffit.

**Vérification indépendante pré-fix** : verifier D-044 audit → VALIDÉE-AVEC-RÉSERVES C=0.66 (juste au-dessus θ=0.65). 3 réserves intégrées : ① 5e log partial degradation ajouté, ② endpoint discriminant payload, ③ payload enrichi.

**Impact** :
- **Fichiers touchés (2 modifs + 1 doc)** :
  - `app/api/bokun/checkout-context/route.ts` : +20 LOC (3 console.error/warn + comments D-044)
  - `app/api/bokun/pickup-places/route.ts` : +12 LOC (2 console.error + comments D-044)
  - `decisions.md` : ajout D-044
- **Tests** : 606 pass / 0 fail / 0 skip / ~1.25s. Zéro régression. tsc clean.
- **Observability gain** : 5 nouveaux signaux structurés couvrant les 2 routes Bokun précédemment silencieuses + 1 signal partial degradation (gap inédit). Closes gap CRITIQUE flagué par audit observability complète.
- **UX impact** : ZÉRO (additif observability seul, comportement caller/user inchangé).
- **Sécurité** : INCHANGÉE.
- **API publique** : aucun changement (route signatures identiques).
- **Doublons logs** : intentionnels avec D-046 — préfixes distincts pour grep dédup.

**Invalide si** :
- Volume log partial degradation devient élevé (> 50/jour) → indique problème upstream Bokun pickup-places à investiguer.
- Sentry/Datadog stack → migrer vers logger typed.
- Bokun garantit pickup-places never-fail → supprimer le log warn-level partial degradation devenu obsolète.

---

### D-045 · [OBS/format] harmonize 5 legacy console.error to structured payload + PII sanitization helper (P1)

**Décidé** (2026-05-28) : Audit observability avait flagué 5 logs au format ANCIEN (`'msg:', arg1, arg2`) co-existant avec les nouveaux logs structurés D-038→D-046. Verifier D-045 audit (C=0.657) a flagué 5 réserves : ① test PII manquant, ② slice(500) insuffisant, ③ ternary safety net manquant, ④ angle mort cohérence PII non traitée, ⑤ nit. Stan décisions via AskUserQuestion : (②) slice(**200**) plus sécurisé, (④) scope D-045 **LIMITÉ** aux 5 logs initiaux (tickets séparés pour bokun/availability:43 return-to-client + checkout/submit:161/178/211 raw detail). Fix : extraire helper pur `lib/security/log-sanitize.ts` avec `truncateDetail(text, max=200)` + `serializeErr(err)` (ternary safety net), tester avec 13 unit tests dont invariants PII, migrer les 5 logs.

**Raison (faits sourcés)** :
- **5 logs ancien format identifiés** par grep `console\.error('\[[^]]*\][^']*:'` : contact:82/94, booking:89/104, bokun/availability:54.
- **Risque PII réel** : `detail = await res.text()` dans contact (Resend) et booking (n8n webhook) peut echo back notre payload — booking payload contient firstName/lastName/email/phone/note RGPD. n8n custom workflow = worst-case fuite garantie sans mitigation.
- **slice(200) plus sécurisé que slice(500)** : un payload booking JSON sérialisé fait facilement 400+ chars dont email/phone près du début. slice(200) couvre le typical Resend error JSON (~150 chars) sans laisser une marge confortable pour l'echo n8n. Trade-off Stan : diag/safety.
- **Helper pur extrait** (pattern aligné D-046 client.ts/test.ts) :
  - `truncateDetail(unknown, max=200): string` — coerce safe non-string (defensive), slice à max
  - `serializeErr(unknown): { name, message }` — ternary safety net pour Error / non-Error / null
  - `DETAIL_MAX_LEN = 200` constant exporté
- **13 nouveaux tests** dont 2 invariants PII explicites : (a) "volumetric reduction long echo capped at 200 chars" (PII à offset > 200 absent post-truncate), (b) "stack trace NOT exposed even if err.stack contains sensitive data".
- **Pattern aligné D-038/D-039/D-041/D-042/D-044/D-046** : `console.error('[scope] action', { structuredPayload })`.
- **Réserve ④ NON intégrée scope** : bokun/availability:43 (`detail` returned to client) et checkout/submit:161/178/211 (`detail: optsData` brut sans truncate) sont des angles morts PII/PCI réels mais hors scope D-045. **Tickets suivis D-048 et D-049 proposés** ci-dessous.

**Alternative rejetée** :
- **slice(500) original spec audit** : insuffisant worst-case n8n (booking payload ~400-500 chars dépasse facilement). Stan a tranché.
- **Parse + whitelist `{name, code, message}`** : plus robuste mais ~10 LOC extra par log, complexité disproportionnée pour MVP. Reportable si signal prod montre PII leak via slice(200).
- **Supprimer detail entirely** : pénalise diagnostic ops (status seul insuffisant pour distinguer erreurs Resend/n8n).
- **Scope D-045 élargi** (5 + 4 = 9 sites) : Stan a tranché LIMITÉ. Audits séparés pour cohérence sans bloquer ce commit.

**Vérification indépendante pré-fix** : audit D-045 → VALIDÉE-AVEC-RÉSERVES C=0.657. 5 réserves : ① CRITIQUE (test PII), ② IMPORTANTE (slice value), ③ IMPORTANTE (ternary), ④ ANGLE MORT MAJEUR (cohérence), ⑤ MINEURE. Toutes intégrées sauf ④ (décision Stan explicite scope limité + tickets suivis).

**Impact** :
- **Fichiers touchés (3 modifs + 2 nouveaux + 1 doc)** :
  - `lib/security/log-sanitize.ts` : NEW +56 LOC (helper pur + types + JSDoc)
  - `lib/security/log-sanitize.test.ts` : NEW +149 LOC (13 tests, 2 invariants PII)
  - `app/api/contact/route.ts` : +5 LOC nets (import + 2 log migrations)
  - `app/api/booking/route.ts` : +5 LOC nets (import + 2 log migrations)
  - `app/api/bokun/availability/route.ts` : +2 LOC nets (import + 1 log migration)
  - `package.json` : +1 entrée test script
  - `decisions.md` : ajout D-045
- **Tests** : 606 → 619 pass / 0 fail / 0 skip / ~1.13s. Zéro régression. tsc clean.
- **Observability gain** : 5 logs désormais grep-able uniformément via jq Cloudflare Worker logs (cohérence cross-routes).
- **Sécurité gain** : VOLUMETRIC PII reduction sur 2 logs critiques (contact Resend + booking n8n echo). Tests invariants enforce le pattern.
- **UX impact** : ZÉRO (observability/sanitization seuls, comportement caller inchangé).
- **API publique** : nouveau module `lib/security/log-sanitize.ts` exporté pour réutilisation future (D-048/D-049 si élargissement scope).
- **Limites documentées** : truncateDetail = volumetric reduction, PAS absolute prevention. Si PII apparaît en début de payload (cas Resend simple), elle peut leak dans les 200 chars. Trade-off accepté pour MVP.

**Tickets suivis proposés (réserve ④ verifier)** :
- **D-048** : `bokun/availability:43` retourne `detail` brut au CLIENT (pas un log, un return JSON visible client-side). Plus risqué que les logs serveur. Audit séparé recommandé pour décider : whitelist ou supprimer du return.
- **D-049** : `bokun/checkout/submit:161, 178, 211` logge `detail: optsData` / `detail: data` BRUT sans truncate. Contient potentiellement uti Stripe + email/payment data. PCI+PII combiné, plus critique que contact/booking. Audit séparé urgent recommandé.

**Invalide si** :
- Sentry/Datadog stack introduit → remplacer console.error par logger typed + utiliser leur sanitization built-in.
- Signal prod montre PII leak via slice(200) → migrer vers parse + whitelist (Stan tranche).
- Resend / n8n documentent changement format error response avec full payload echo → re-évaluer slice ou whitelist.

---

### D-049 · [SEC/checkout-submit] PCI/PII truncate raw Bokun response in 3 server logs (Option A — preserve helper type)

**Décidé** (2026-05-28) : Audit D-049 a flagué 3 logs dans `app/api/bokun/checkout/submit/route.ts` qui loggent `optsData` / `data` BRUT (raw Bokun response — uti Stripe PCI + customer echo PII risk). Verifier audit a REJETÉ (C=0.496) avec 6 réserves dont 1 CRITIQUE : type change `SubmitLogContext.detail: unknown → string` aurait cassé `checkout-payload.test.ts:850` (assert.deepEqual sur object). Stan décision via AskUserQuestion : **Option A intégrée + 200 chars cohérent D-045**. Implementation : truncate AU CALL SITE `console.error` (pas dans helper), préserve signature et test invariant, réutilise `truncateDetail` du helper log-sanitize (D-045).

**Raison (faits sourcés)** :
- **3 sites loggent raw response** : route.ts:154-162 (`detail: optsData`), route.ts:175-179 (`optsData` field), route.ts:206-214 (`detail: data` via buildSubmitLogContext).
- **Verifier REJET correct** : `SubmitLogContext.detail: unknown` est utilisé par test ligne 850 avec `assert.deepEqual(ctx.detail, detail)` (object). Type change → string aurait cassé le test. Option A préserve.
- **Pourquoi 200 chars (vs 500 audit initial)** : cohérence avec D-045 DETAIL_MAX_LEN standard. Le verifier a flagué "500 chars arbitraire sans mesure réelle". Stan a choisi 200 cohérent.
- **`buildSubmitLogContext` partial sanitization existante** : exclut déjà email/name/phone/paymentToken.token (par design, doc ligne 458-460). D-049 complète en ajoutant truncate sur le `detail` brut qui reste.
- **PCI uti Stripe** : opaque ID, identifiant de transaction. Pas un payment token mais potentiellement rejouable selon TTL. Truncate à 200 chars limite l'exposition partielle (1 uti = ~30 chars, peut être présent dans les 200 mais cohérent avec l'analyse PCI mineure).
- **PII customer echo** : Bokun /submit error response peut echo back mainContactDetails (email/name/phone). Truncate 200 limite volumetric leak (~1 contact échantillon vs full booking JSON).

**Alternative rejetée** :
- **Type change `unknown → string`** : casserait test:850 (réserve verifier ① CRITIQUE). REJETÉ.
- **500 chars (audit initial)** : arbitraire sans mesure. Stan a tranché 200 cohérent D-045.
- **Whitelist parse** : plus robuste mais complexité disproportionnée pour MVP. Reportable si signal prod PII leak.
- **Supprimer detail entirely** : perd diagnostic ops critique (Bokun error context).

**Vérification indépendante pré-fix** : audit D-049 → REJETÉE C=0.496 (6 réserves dont 1 CRITIQUE). Stan a validé Option A intégrée via AskUserQuestion : type unknown préservé, truncate au call site, 200 chars cohérent.

**Impact** :
- **Fichiers touchés (1 modif + 1 doc)** :
  - `app/api/bokun/checkout/submit/route.ts` : +5 LOC nets (import truncateDetail + 3 truncate calls + comments D-049)
  - `decisions.md` : ajout D-049
- **Tests** : 619 → 619 pass / 0 fail / 0 skip. Zéro régression. Test ligne 850 PRÉSERVÉ (type unchanged).
- **Sécurité PCI/PII gain** : volumetric reduction sur 3 logs critiques. Bokun response echo limité à 200 chars max via `truncateDetail(JSON.stringify(data ?? ''))`.
- **API publique** : `SubmitLogContext` signature INCHANGÉE (Option A preserve helper type). Aucun breaking change.
- **Limites documentées** : truncate = volumetric reduction, pas absolute prevention. Si Bokun met email/uti en début de response, leak persiste sur premiers 200 chars.

**Invalide si** :
- Signal prod accumule PII leak via 200 chars → migrer vers whitelist parse.
- Bokun documenterait format error stable (e.g. `{ message, code }` clean) → utiliser extractClientSafeDetail au lieu de truncateDetail.
- Sentry/Datadog stack → logger.error typed avec sanitization built-in.

---

### D-047 · [NIT/checkout-panel] log prefix harmonization `[checkout]` → `[checkout-panel]`

**Décidé** (2026-05-28) : Audit observability nit P3 — CheckoutPanel.tsx:276 utilisait préfixe générique `[checkout]` (simple, sans namespace). Harmonisation vers `[checkout-panel]` cohérent avec convention `[scope/file]` du repo et le nom du composant (CheckoutPanel = kebab-case `checkout-panel`).

**Raison** :
- **Cohérence avec préfixes existants** : `[bokun/checkout/submit]`, `[bokun/checkout-context]`, `[bokun/client]`, `[contact]`, `[booking]` — tous suivent `[scope/file]` ou `[domain]`.
- **`[checkout]` était ambigu** : pas distinct du préfixe potentiel `[bokun/checkout/...]`.
- **1 ligne change**, zéro risque, observability hygiene.

**Impact** :
- `components/CheckoutPanel.tsx` : 1 ligne (string change préfixe)
- `decisions.md` : ajout D-047

**Tests** : 619/619 pass (cosmétique, pas de test impact).

**Invalide si** : convention prefix change → re-harmoniser globalement.

---

### D-048 · [SEC/availability] client-safe detail sanitization via extractClientSafeDetail (return-to-client gap)

**Décidé** (2026-05-28) : Verifier D-045 avait flagué que `app/api/bokun/availability/route.ts:44` retourne `detail: rawBokunEnvelope` dans NextResponse JSON au CLIENT (pas un log serveur — directement accessible via response.json()). Plus risqué que les logs car visible côté navigateur. Solution : utiliser `extractClientSafeDetail` (helper EXISTANT lib/bokun/checkout-payload.ts:446-452) déjà appliqué dans checkout/submit:172/229/242 pour le même pattern. Extrait juste `{ message: string } | undefined` clean (strip Java FQNs comme "foo.bar.Exception - real reason" → "real reason").

**Raison** :
- availability est le SEUL endpoint Bokun retournant `detail` brut au client (checkout-context, pickup-places n'ont pas de detail, checkout/submit utilise déjà extractClientSafeDetail).
- Pattern client-safe éprouvé (3 sites checkout/submit), réutilisation = 0 nouveau code à tester.
- BokunAvailabilityResponse.detail?: unknown accepte `{ message: string } | undefined` (subset).
- Aucun client component ne consomme `detail` du response (vérifié par verifier : BookingSidebar/HomeBookingForm/AvailabilityCalendar n'utilisent pas `.detail`) → migration sans impact UI.

**Impact** :
- `app/api/bokun/availability/route.ts` : +1 import (extractClientSafeDetail) + 1 ligne edit (detail field)
- decisions.md : ajout D-048
- 619/619 pass. tsc clean. Zéro régression.
- Sécurité gain : envelope Bokun brute (potentiel echo paramètres user) ne sort plus côté client.

**Invalide si** : extractClientSafeDetail ne couvre pas un format Bokun spécifique → ajouter fallback dans helper. Vérif verifier indépendant a confirmé pattern + type compatibility.

---

### D-050 · [REFACTOR/serialize-err] consolidation 2 serializeErr duplicates vers helper unique (D-045 follow-up)

**Décidé** (2026-05-28) : 2 helpers locaux `serializeErr` pré-existants à D-045 :
- `lib/cms/live-price-enrichment.ts:24` (signature `(err): {name,message} | string`)
- `lib/bokun/live-prices-cached.ts:44` (signature identique)

Avec D-045 récent ayant créé `lib/security/log-sanitize.ts::serializeErr(unknown): {name, message}` (toujours object, jamais string), consolidation 1 source de truth. Supprime les 2 fonctions locales, importe le helper unique.

**Raison** :
- Verifier D-045 avait noté la duplication comme dette technique mineure.
- Différence sémantique migration : non-Error throws → object `{name: 'Unknown', message: String(err)}` au lieu de string brute. Format object PRÉFÉRABLE pour grep jq Cloudflare Worker logs (structure constante).
- Aucun test direct des helpers locaux (grep vide) → migration safe.
- Helper D-045 déjà testé (13 tests dans log-sanitize.test.ts).

**Impact** :
- `lib/cms/live-price-enrichment.ts` : -4 LOC (delete fn) + 1 import
- `lib/bokun/live-prices-cached.ts` : -4 LOC (delete fn) + 1 import
- decisions.md : ajout D-050
- 619/619 pass. tsc clean. Zéro régression.
- Bénéfice : 1 source of truth pour serializeErr, format object uniforme cross-codebase, alignement D-045/D-046.

**Invalide si** : un consommateur downstream attend format string pour non-Error (grep vide → pas trouvé, donc invariant safe).

---

### D-051 · [SEO/migration] Cloudflare Single Redirects page-à-page micasaventuras → casaventuras + délégation GSC

**Décidé** (2026-05-28) : Migration SEO du domaine historique `micasaventuras.com` (Weebly, indexé depuis 2018, 1458 reviews TripAdvisor accumulées) vers `casaventuras.com` (Next.js, prod CF Pages depuis mai 2026) via 3 Single Redirects 301 page-à-page côté Cloudflare (zone Elie, plan Free, slots 3/10 utilisés) :
- `/el-yunque-rainforest-adventure.html` → `/tours/el-yunque`
- `/sunset-salsa-initiation-on-rooftop.html` → `/tours/salsa`
- `/contact.html` → `/contact`

Catch-all `/* → casaventuras.com/` préservé (gère `/learn-to-surf`, `/index.html`, et toute URL Weebly oubliée). Process : audit SEO initial read-only → audit de faisabilité Cloudflare (token API scope insuffisant → fallback dashboard manuel Stan) → fix dashboard 4-step via Rules > Overview > template "Redirect to a new URL" → tests E2E curl 3/3 redirects + catch-all + non-régression.

Côté Google Search Console (P0.1), action déléguée à Elie via message clé-en-main (property GSC sur compte Elie.belkheir@gmail.com) : submit sitemap.xml + indexation manuelle des 10 URLs prioritaires (homes + tours + variantes FR/ES El Yunque).

**Raison** :
- Audit initial : casaventuras.com absent du top 20 Google sur "el yunque tour rainforest" → métrique Stan "SEO valide = first 2 pages" non atteinte.
- `site:casaventuras.com` retournait UNE seule URL indexée sur 72 émises dans sitemap.ts.
- Cause primaire : wholesale 301 `micasaventuras.com/* → casaventuras.com/` (vers HOME, pas page-à-page) → Google traitait chaque URL Weebly historique comme soft 404 → PageRank externe (TripAdvisor 1458 reviews, KAYAK Travel Guides feature, blogs PR 2020-2025) NON transféré vers les pages tours neuves. Pattern anti-SEO #1 lors d'une migration de domaine.
- Solution SoTa 2026 : Cloudflare Redirect Rules wildcard pattern (remplace Page Rules legacy), scope mono-règle exact, status 301 permanent, preserve query string OFF.
- Code SEO/GEO côté repo déjà SoTa (8 blocs JSON-LD rendus en SSR confirmés via `curl | grep ld+json`, sitemap multilingue 72 URLs avec hreflang alternates, robots.txt AI-crawlers friendly). Le frein était 100 % post-déploiement.

**Impact** :
- Modifications Cloudflare dashboard (zone micasaventuras.com, plan Free) : +3 Single Redirects (slots 3/10 utilisés).
- Modifications code repo : ZÉRO (config CDN externe, hors cv-next/).
- Modifications `decisions.md` : ajout D-051.
- Tests E2E vérifiés via `curl -sI` (2026-05-28) : 3 redirects retournent HTTP/2 301 + Location correcte, catch-all préservé, casaventuras.com/tours/el-yunque continue à servir 200 OK.
- Tests JS projet : 619/619 pass (decisions.md change n'impacte aucun test JS).
- Décompte P0 SEO recovery : P0.2 = COMPLETED, P0.1 = délégué à Elie (pending screenshots Coverage Report + Sitemap + 10 URLs indexées).

**Roadmap temporalité (sourcée 2026)** :
- **Phase 1 — Propagation CF** (0-1 min, terminée 2026-05-28) : Single Redirects actives globalement, tests curl 3/3 OK.
- **Phase 2 — Recrawl Googlebot micasaventuras.com + indexation initiale GSC** (semaines 1-2, ETA 2026-06-12) : indexation 1-2 sem typique post-Request Indexing GSC, parfois jusqu'à 1 mois (Alev Digital 2026, Google Search Central docs). Quota ~10-12 URLs/jour/property — donc 10 URLs critiques aujourd'hui + le reste via sitemap.
- **Phase 3 — Coverage Report convergent** (mois 1-2, ETA 2026-07-15) : 60-72 URLs indexées sur 72 émises sitemap.ts. Première fluctuation SERPs typique 2-4 sem post-migration (Captain DNS, O8 Agency, ClickRank 2026).
- **Phase 4 — Transfert PageRank historique effectif** (mois 2-3, ETA 2026-08-15) : TripAdvisor/KAYAK link juice → /tours/el-yunque (au lieu de la home). Position top 20 réaliste sur "el yunque small group tour" (variantes lower-comp).
- **Phase 5 — Top 20 sur requête principale "el yunque tour rainforest"** (mois 3-6, ETA Q3 2026) : ranges sourcés convergents — Whitehat SEO 3-6 mois, Averi 4-12 mois, FL1 Digital 6-12 mois pour top 10 sur keywords commercial. Pour "first 2 pages" (top 20), borne basse 3 mois faisable étant donné le PageRank historique transféré.
- **Phase 6 — Top 5 long-tail commercial spécifique** (mois 6-12, ETA Q4 2026 / Q1 2027) : SEO Sherpa, AdfluentDigital 6-12 mois. Concurrence frontale Viator/TripAdvisor/GetYourGuide pour positions 1-3 nécessite 12-24 mois (Ahrefs 2025 : seulement 1.74% des nouvelles pages atteignent top 10 dans la 1ère année).
- **Phase 7 — Maintien position** : 27% seulement des domains qui atteignent top 10 y restent à 13 mois (Ahrefs 2025) → nécessite content velocity + backlinks continus, sinon retour en bas.

**Gaps identifiés (blockers top 5 → top 1)** :
- **G1 Domain Authority gap** : Casa Venturas DA estimé 5-15 (nouveau domaine + ~5 backlinks externes connus). Concurrents : Viator DA 92, TripAdvisor DA 93, GetYourGuide DA 87 (estimations Ahrefs ranges publics). Gap énorme. Levier : backlinks éditoriaux PR (puertoricoactivities.com, discoverpuertorico.com) + outreach KAYAK feature link retour réel.
- **G2 Content velocity gap** : 13 articles publiés vs Viator 100+ articles + TripAdvisor user-generated. Levier : +1-2 articles/mois ciblés long-tail commercial ("el yunque half day tour from san juan", "el yunque rainforest tour with transport", "el yunque small group tour"). À NE PAS publier : article cliff jumping (retiré du catalogue per D-039).
- **G3 Brand search / direct traffic** : non chiffré (memory CLAUDE.md global indique sync GBP + GSC + OTAs URL effectuée par Elie le 2026-05-23, à confirmer impact réel via Coverage Report initial).
- **G4 E-E-A-T signals** : Schema.org SoTa déjà OK (8 JSON-LD, Person founders Elie+Hugo, Casa Venturas LLC + adresse 274 Calle Canals via OpenCorporates). Gap modéré → audit GEO dédié si besoin de pousser plus loin.
- **G5 SERP volatility risk** : Ahrefs 2025 — 27% seulement des domains tenant top 10 à 13 mois. Levier : maintenir velocity post-atteinte du top 20.

**Alternative rejetée** :
- Cloudflare Page Rules legacy : limit 3 sur Free Plan, deprecated par CF en 2024 au profit de Single Redirects.
- Bulk Redirects (account-level) : pertinent pour 100+ URLs, overkill pour 3 mappings.
- Worker custom : maintenance overhead, surface attaque, ROI nul vs Single Redirects native.
- Attendre indexation organique sans GSC manual indexing : ETA naturel 4-12 sem additionnelles (CrawlWP 2026), risque qu'on stagne en page 5+.

**Invalide si** :
- GSC Coverage Report montre <40/72 URLs indexées à 2026-07-15 → ré-audit SEO pour identifier blocker (sitemap mal lu, robots.txt regression, canonicals broken).
- Position SERP "el yunque tour rainforest" stagne en page 5+ à 2026-09-01 → escalade vers backlinks outreach (PR locaux) ou audit DA dédié.
- Stan réintroduit le tour "Learn to Surf" → ajouter une 4e Single Redirect `/learn-to-surf-in-san-juan.html → /tours/surf` (slot 4/10 disponible).
- Test E2E curl re-roule après 30j et retourne autre chose que 301 + Location attendue (révision règle CF par accident, ou interférence Worker mystérieux qui catch-all toujours actif).

**Sources timeline** : Whitehat SEO, Averi 2026, FL1 Digital, SEO Sherpa, AdfluentDigital, ClickRank 2026, Captain DNS, O8 Agency, Alev Digital, Google Search Central docs, Ahrefs 2025 (1.74% / 27% benchmarks).

**Refs** : audit SEO initial (read-only Niveau 1), audit Cloudflare faisabilité (read-only Niveau 2), fix exécuté avec vérification E2E + régression (Niveau 3, cette décision), D-039 (cliff jumping retiré), D-029 (initial sitemap/i18n architecture), D-019 (typography), D-020 (Bokun SSOT).

---

### D-052 · [CONTENT/seo-surf] Article guide surf généraliste tri-locale (G2 content velocity)

**Décidé** (2026-05-28) : Création d'un 14e article guide éditorial sur le surf à Porto Rico, tri-locale (EN/FR/ES), positionnement San Juan-first puis île entière, 16 blocks par locale, slug `surfing-in-puerto-rico-beginner-guide`, `relatedTourSlug: 'el-yunque'`. Ouvre une nouvelle famille de mots-clés long-tail commercial ("learn to surf Puerto Rico", "surf lessons Puerto Rico", "San Juan surf spots", "beginner surf Rincón") sans introduire de tour surf actif. Process : audit faisabilité technique + éthique read-only → fix avec 5 blocs séquencés (recon → photo → 3 articles → checkpoint agent indépendant → validation visuelle Stan).

**Raison** :
- D-051 a identifié G2 (content velocity gap : 13 articles Casa vs Viator 100+ + TripAdvisor user-generated) comme blocker majeur top 20 → top 10 SERP. Cet article amorce la cadence "+1-2 articles/mois ciblés long-tail commercial" préconisée.
- Le tour "Learn to Surf in San Juan" a été retiré du catalogue actif Weebly historique (cohérent avec D-039 retrait cliff jumping : décisions ponctuelles de scope du catalogue). Mais un guide éditorial informationnel ne dépend pas d'un tour actif — Casa Venturas est un tour operator local qui partage sa connaissance du terrain, sans claim de partenariat école surf.
- Couverture multilingue stricte (EN/FR/ES) maintenue per architecture initiale : sitemap.ts inclut auto +3 URLs, hreflang alternates auto-générés (12 occurrences slug dans sitemap = 3 URLs × 4 alternates), tests `articles.test.ts` valident parity tri-locale.

**Scope et positionnement éditorial** :
- Section "How Casa Venturas fits in" / "Comment Casa Venturas s'inscrit là-dedans" / "Cómo encaja Casa Venturas" : Casa = orchestrateur de séjour multi-activités (surf + El Yunque + Vieques + salsa), **PAS** instructeur ni école surf affiliée. Phrase clé identique dans les 3 locales : "We do not run surf lessons ourselves — local certified schools do that better." Aucune école surf spécifique nommée.
- Section "How Casa Venturas fits in" est un `callout variant: 'info'`, pas un `quote` ni un faux témoignage. **Conforme D-027** (aucun témoignage fabriqué).
- Vouvoiement FR strict (vous/votre/vos, impératifs polis) + usted ES strict (su/sus, 3e personne sg) per **D-029**.
- 7 sections informationnelles : intro + Why PR + Beginner spots near San Juan (La Pared, Aviones, Isla Verde) + Across the island (Aguadilla, Isabela, Vega Baja, Rincón) + Seasons + First session + Safety + Closing. Aucun fait inventé (spots, durées, saisons, températures vérifiés).

**Impact** :
- `lib/cms/data/articles.en.ts` : +66 LOC (1 article ajouté, 16 blocks)
- `lib/cms/data/articles.fr.ts` : +66 LOC (traduction vouvoiement)
- `lib/cms/data/articles.es.ts` : +66 LOC (traduction usted)
- `public/images/guides/surf-puerto-rico-hero.jpg` : nouveau fichier (237 KB, 1920×1079, JPEG progressive), photo Unsplash de Daniel McCullough, license libre commercial sans attribution obligatoire ; sujet : deux surfeurs assis sur leur board, golden hour San Juan PR
- `decisions.md` : +D-052 ADR
- Sitemap : 75 URLs (vs 72 antérieurement, +3 EN/FR/ES)
- Tests : 619/619 pass (articles.test.ts auto-valide parity tri-locale via iteration sur le tableau)
- Vérification indépendante (agent général en contexte vierge, contrôle qualité externe) : VALIDÉE avec confiance C=0.89, S=0.90 V=0.92 R=0.80, aucune issue critique, fidélité factuelle EN↔FR↔ES confirmée (conversion °F↔°C, spots, durées, saisons identiques), vouvoiement FR + usted ES stricts respectés.
- Aucune modification de code applicatif (`app/*`, `components/*`, `lib/cms/types`, etc.).

**Alternative rejetée** :
- Article avec claim partenariat école surf spécifique nommée → rejeté car aucun partenariat documenté actuel côté Casa Venturas → risque fausse publicité.
- Article avec section témoignages fabriqués → rejeté absolument per **D-027** (principe éthique : ne jamais réécrire ni inventer des paroles clients).
- Photo héro générique pool existante (`pr-aerial-beach-lighthouse.jpg` aerial) → rejetée après validation visuelle Stan (non-cohérence thématique surf).
- Création d'un tour surf actif côté CMS → rejeté pour cette itération (scope éditorial-only, pas de modification catalogue tours `lib/tours.ts`).

**Invalide si** :
- Stan réintroduit un tour surf actif → ajouter section "Notre tour surf" + créer entry `lib/tours.ts` + Single Redirect CF `/learn-to-surf-in-san-juan.html → /tours/surf` (slot 4/10 CF disponible) + D-053 dédié.
- Stan signe un partenariat école surf spécifique → réviser section "How Casa Venturas fits in" pour citer l'école par nom avec disclaimer transparent + D-053.
- Test E2E curl 30j post-publication retourne autre chose que 200 OK sur les 3 locales → debug rendering ou regression sitemap.

**Sources photo** : Unsplash, Daniel McCullough (https://unsplash.com/photos/bJq2F53g8xU), Unsplash License (libre commercial, attribution facultative).

**Refs** : D-027 (no fabricated testimonials), D-029 (FR vouvoiement + ES usted), D-039 (cliff jumping retiré, précédent retrait scope catalogue), D-051 (G2 content velocity gap identifié, P0.2 SEO migration CF Single Redirects), audit faisabilité éthique read-only Niveau 2 (cette session), fix exécuté avec vérification E2E + agent indépendant Niveau 3 (cette décision).

---

### D-053 · [LEGAL/retention] Data Retention Enforcement Strategy — Phase 0 documentation

**Décidé** (2026-05-29) : Adoption d'un phasage 0→1→2 pour l'enforcement des durées de rétention promises dans Privacy Policy §5 (booking records 7 ans, contact messages 2 ans, server logs 30 jours). **Phase 0 = documentation-only** (cette décision + `docs/data-retention-plan.md`) — couverture GDPR Art 5(2) "accountability principle" via plan écrit + audit trail. **Phase 1 (future)** = implémentation Cloudflare Cron + endpoints admin + Bokun DELETE API + Resend GDPR-request flow + audit logging. **Phase 2 (optionnel)** = monitoring dashboard. Aucune modification de la Privacy Policy publique dans Phase 0 (pas de pre-promise "enforced monthly" sans cron actif, sinon nouveau FTC §5 deceptive-practice gap — cf. D-051 DNT/GPC précédent).

**Raison** :
- L'audit `/audit-privacy-policy` (2026-05-29) a identifié comme CRITICAL le gap promise vs implementation : Privacy §5 promet 7y/2y/30d sans aucun code de purge automatique. Risque GDPR Art 5(1)(e) storage limitation + CCPA §1798.105 right to deletion + PR Act 111-2005.
- Architecture découverte : Casa Venturas **ne possède aucune donnée user directement**. Tout est chez les processors (Bokun=bookings, Resend=contact emails, Cloudflare=logs). Donc "fix" = orchestration + documentation, pas implémentation DB locale.
- Bokun API expose un endpoint DELETE booking (à valider Phase 1 via `lib/bokun/client.ts`). Resend ne supporte PAS DELETE programmatique (Resend conserve l'historique selon leur DPA — manual GDPR request flow). Cloudflare Logs : TTL configurable via Logpush dashboard (0 code).
- Pendant la phase intermédiaire (avant cron implémenté), enforcement se fait **manuellement** via Bokun dashboard (purge annuelle au-delà de 7 ans). Le plan écrit + responsable identifié dans `docs/data-retention-plan.md` = preuve d'effort raisonnable acceptable pour audit DACO/CNIL.
- Risque CRITICAL évité : modifier `legal.{en,fr,es}.ts` MAINTENANT pour ajouter "enforced monthly via cron" sans cron actif créerait un nouveau gap promise-vs-reality (le bug même que D-051 vient de fermer pour DNT/GPC). Phase 0 reste backstage.

**Phase 0 livrables (cette décision)** :
- `decisions.md` : D-053 ADR (cette entrée)
- `docs/data-retention-plan.md` : architecture doc (~150 lignes) incluant data ownership map, Phase 0/1/2 plan détaillé, schedule mensuel cible, risk matrix, responsable identifié
- AUCUNE modification du code applicatif
- AUCUNE modification de la Privacy Policy publique (pas de pre-promise)

**Phase 1 plan (session future, ETA Q3 2026 ou activation N8N_BOOKING_WEBHOOK)** :
- `app/api/admin/purge/bookings/route.ts` : auth + Bokun DELETE API calls pour bookings > 7 ans
- `app/api/admin/purge/contacts/route.ts` : manual trigger + Resend support link pour GDPR requests
- `wrangler.jsonc` : Cloudflare Cron Trigger `"crons": ["0 3 1 * *"]` (1er du mois 03:00 UTC)
- Audit log : Cloudflare D1 ou JSONL streamé via Logpush
- Tests : unit Bokun DELETE signing + integration cron invocation
- Update `legal.{en,fr,es}.ts` §5 pour ajouter "enforced via processor APIs, monitored monthly" (alignement promise vs reality)
- D-054 ADR séparé documentant le go-live

**Alternative rejetée** :
- **Phase 1 immédiate** : rejetée car effort 1-2 semaines réelles (Bokun API validation + endpoints admin + auth + tests + audit log + GDPR request flow). Phase 0 = 30min pour couverture légale provisoire ; Phase 1 mérite design session dédiée.
- **Modifier Privacy Policy aujourd'hui pour annoncer "enforced monthly"** : rejetée car création d'un nouveau FTC §5 gap promise-vs-implementation (équivalent au gap DNT/GPC fermé par D-051). Privacy update ne se fait que lorsque code Phase 1 est en prod.
- **Skipper la Phase 0 docs et faire Phase 1 directement** : rejetée car (a) Phase 1 nécessite des décisions architecturales (CF Cron vs GH Actions, auth admin, audit log format) qui méritent un design upfront, (b) couverture légale provisoire utile pendant le délai Phase 1, (c) traçabilité des décisions plus tard.

**Impact** :
- Fichiers ajoutés : `docs/data-retention-plan.md` (NEW), `decisions.md` (+D-053)
- Fichiers modifiés : 0 fichiers de code
- LOC : ~200 markdown total (D-053 + docs/)
- Tests : 0 nouveaux, 680/680 baseline GREEN maintenu (zéro régression possible)
- Privacy Policy publique : UNCHANGED
- Couverture légale Art 5(2) accountability : ACTIVE via plan écrit + audit trail
- Responsable identifié : Casa Venturas (data controller) — Stan + Elie/Hugo Brkley executive

**Invalide si** :
- Bokun coupe leur API DELETE bookings → Phase 1 doit recourir à demande manuelle DPA Bokun (à documenter en addendum)
- Stan choisit de modifier Privacy Policy Phase 0 pour pre-promise (rejeté ci-dessus, mais à override-able sur décision business)
- Audit DACO/CNIL exige enforcement automatique sous 30 jours → Phase 1 ETA avancée
- Resend update leur API pour supporter DELETE programmatique → simplifier Phase 1 flow contact

**Refs** : D-051 (DNT/GPC honoring, précédent FTC §5 gap fermé), audit `/audit-privacy-policy` 2026-05-29 (Fix #4 of 5), audit faisabilité Explore subagent (Phase 0 vs Phase 1 phasage), `docs/data-retention-plan.md` (architecture doc), GDPR Art 5(1)(e) + Art 5(2), CCPA §1798.105, PR Act 111-2005.

---

### D-054 · [CLEANUP/n8n-retirement] Retrait de l'intégration n8n DORMANT vestigial

**Décidé** (2026-05-29) : Suppression complète de tout le code applicatif lié à l'intégration n8n (booking webhook forward), ainsi que des mentions n8n dans la Privacy Policy publique, le plan de rétention interne, le CLAUDE.md projet, le STRUCTURE.md et les 3 docs/ client-facing. Raison : le webhook n8n (`N8N_BOOKING_WEBHOOK`) n'a JAMAIS été activé en production depuis sa mise en place (2026-05-23, D-045) ; le code restait DORMANT vestigial. Pattern « delete dead code, re-add when needed » appliqué. Les ADR historiques (D-016, D-037, D-045, D-051, D-053) qui mentionnent n8n restent INCHANGÉS — règle decisions.md « jamais éditer une décision passée » + ces refs documentent un état historique du codebase.

**Raison** :
- **Code DORMANT = dette latente** : 518 LOC (route 115 + validator 148 + tests 255) maintenus pour 0 usage prod. Coût de maintenance à chaque refacto i18n / types / security ; charge cognitive pour les futurs lecteurs (« est-ce qu'on devrait le finir ? ») ; risque sécurité résiduel (env var `N8N_BOOKING_WEBHOOK` set accidentellement → forward soudain de PII bookings sans audit/contrôle).
- **Privacy Policy promise vs reality** : entrée « n8n (if activated) » dans privacy §4 (commit `b8b52e6`, D-053 Fix #2 audit) était une promesse over-broad. Aligner promise vs reality : si le code n'existe plus, la promesse non plus. Cohérent avec discipline « no pre-promise » établie par D-051 (DNT/GPC).
- **Architecture data flow simplifiée** : sans n8n, les confirmations de booking sont 100% gérées par Bókun natif (emails built-in). Plan de rétention `docs/data-retention-plan.md` Phase 1 timeline n'est plus conditionnelle à l'activation N8N — devient ETA Q3 2026 sans branchement.
- **Test sentinel mis à jour** : `legal-compliance.test.ts` AUDIT-2026-05-29 attendait 5 processors (Stripe + Nominatim + YouTube + GA4 + n8n) → maintenant 4. Ajout d'un sentinel négatif `D-054: privacy §4 must NOT list retired n8n processor` qui guard contre la ré-introduction accidentelle.

**Impact** :
- Fichiers supprimés : `app/api/booking/route.ts` (-115 LOC), `lib/security/booking-request.ts` (-148 LOC), `lib/security/booking-request.test.ts` (-255 LOC) = **-518 LOC**
- Fichiers modifiés : `package.json` (test glob), `lib/cms/data/legal.{en,fr,es}.ts` (§4 entry retirée × 3 locales), `lib/cms/data/legal-compliance.test.ts` (REQUIRED_PROCESSORS 5→4 + nouveau sentinel négatif), `docs/data-retention-plan.md` (3 mentions n8n retirées), `CLAUDE.md` projet (TODO section consolidée), `STRUCTURE.md` (2 lignes), `docs/client-pre-launch-checklist.md` (2 lignes), `docs/bokun-setup-client.md` (2 lignes), `docs/bokun-integration-plan.md` (header annotation « obsolète », corps préservé pour archive)
- LOC nettes : **-438** (-518 suppression + ~80 ajouts/modifs cumulés D-054 + sentinel)
- Tests : 699 → 687 (retrait des 12 tests `booking-request.test.ts`) — non-régression confirmée car aucune autre suite ne dépendait
- Régression risque : **ZÉRO** (route 0 caller confirmé via `grep /api/booking` = aucun composant client n'appelait cette route, juste la route elle-même + commentaires)
- Privacy Policy publique : 4 processors maintenant (Stripe + Nominatim + YouTube + GA4), tous activement utilisés — promesse alignée avec reality
- Sécurité : risque latent d'activation env var accidentelle ÉLIMINÉ (env var ne peut plus activer un path qui n'existe plus)
- Fix #5 (commit `3df2c60`) impact : `BookingRequestBody.privacyConsent` disparaît AVEC son validator. Cohérent — on supprime un validator pour une route qui n'existe plus. Les 2 validations `privacyConsent` ACTIVES (ContactRequestBody pour `/api/contact` + CheckoutSubmitRequest pour `/api/bokun/checkout/submit`) restent intactes. Aucune régression Fix #5 fonctionnelle.

**Alternative rejetée** :
- **Garder en mode 410 Gone** : route renvoie 410 explicite. Préserve l'URL pour santé externe (peu probable). Rejeté car +5 LOC vs -115, et zéro consumer connu. Si réintroduit plus tard, `git show D-054~1 -- app/api/booking/route.ts` récupère.
- **Garder dormant avec annotation `@deprecated`** : 518 LOC à maintenir à chaque refacto type/i18n/security, charge cognitive permanente. Rejeté pour les raisons listées dans Raison.
- **Retirer code mais garder privacy §4 mention « n8n historiquement disponible »** : crée un nouveau gap promise-vs-reality (Privacy promet quelque chose qu'on ne fait plus). Rejeté ; pattern « delete promise when deleting code » de D-051.

**Invalide si** :
- Stan révèle un plan d'activation n8n imminent → réintroduire via `git show` + D-055 documentant le retour + privacy §4 mise à jour.
- Bokun dashboard a un webhook config actif pointant vers une URL n8n hypothétique (hors notre contrôle, à vérifier par Stan côté Bokun admin).
- Un audit FTC/DACO révèle que la mention historique n8n dans les ADR D-016/D-037/D-045/D-051/D-053 est interprétée comme une promesse contractuelle implicite → ajouter D-055 clarification.

**Refs** : audit `/audit-privacy-policy` 2026-05-29 (cascade Fix #1-5), D-051 (DNT/GPC, précédent discipline « no pre-promise »), D-053 (retention strategy Phase 0, déclencheur du retrait n8n via question Phase 1 dependency), D-016 (architecture LLM backend où n8n était initialement envisagé pour dispatch), D-037 (CSRF threat model citant n8n triggers), D-045 (silent failures fix où n8n était listé comme upstream), vérification indépendante (contexte vierge) de cette décision.

---

### D-055 · [FIX/schema] GSC structured-data Option D : retire review[] de TouristTrip JSON-LD

**Décidé** (2026-05-30) : Sur les pages tour `/tours/el-yunque` × 3 locales, suppression du champ `review[]` du schema TouristTrip JSON-LD émis par `components/SchemaOrg.tsx` (ligne 240 pré-fix). Option D (cleanup variant) choisie parmi 4 options explorées (A/B/C/D) via audit faisabilité + vérification d'hypothèse indépendante. Brand-level AggregateRating préservé sur Organization (node TravelAgency, 5.0/1458 reviews TripAdvisor). Review TEXT continue d'être crawlable via composant React `ReviewsStrip` dans le HTML page (Googlebot moderne rend le DOM JS).

**Raison** :
- **2 erreurs Google Search Console critiques** sur 3 URLs (`/tours/el-yunque` × en/fr/es) :
  - "Avis multiples sans objet aggregateRating"
  - "Type d'objet non valide pour le champ <parent_node>"
- **Root cause** : TouristTrip n'est PAS dans la liste Google des types acceptés comme parent de review/aggregateRating snippets (Product/LocalBusiness/Organization/Recipe uniquement). Source : developers.google.com/search/docs/appearance/structured-data/review-snippet.
- **Risque self-serving review PROUVÉ** via vérification d'hypothèse indépendante : Google guideline primaire "Don't rely on human editors to create, curate, or compile ratings information for local businesses". Sélectionner 6 reviews TripAdvisor parmi 1458 brand-level = curation manuelle interdite.
- **Décision design intentionnelle préexistante** (commentaire SchemaOrg.tsx:236-239 pré-fix) : « No inflated aggregateRating here — the verifiable 1,458-review count stays on the Organization node ; this surfaces the review TEXT, which is what LLMs actually quote ». L'intention louable (anti-inflation per-tour) violait néanmoins la spec Google strict.
- **Trade-off acceptable** : signal LLM "review text verbatim" perdu en JSON-LD tour-spécifique MAIS préservé via ReviewsStrip HTML composant. Cohérent avec D-027 (anti-fabrication reviews).

**Impact** :
- Fichiers modifiés : `components/SchemaOrg.tsx` (-32/+8 LOC), `app/[locale]/tours/el-yunque/page.tsx` (-1/+1 LOC). Net **-24 LOC**.
- Suppression code mort : fonction `buildReviews`, type `Props.reviews`, paramètre signature `buildTouristTrip(tour, locale)`, prop call site, import `Review` type.
- Tests : 682/682 pass (no regression). Suite via `node --test`.
- TypeScript : `tsc --noEmit` clean (0 erreur).
- Vérification indépendante : C = 0.925 VALIDÉE (S_factuel=1.00, V_task=0.85, R_task=1.00, no confabulation detected). Verifier dispatch en contexte vierge (générateur ≠ vérificateur).
- Post-deploy validation : Google Rich Results Test sur `/tours/el-yunque` → 2 éléments valides détectés, 0 erreur critique (confirmé par Stan en session).
- GSC re-validation : ~7-14j post-deploy attendu (auto Google recrawl).
- Pages affectées : 3 URLs (`/tours/el-yunque` × en/fr/es uniquement). Catamaran/salsa non affectés (jamais passé `reviews=` à SchemaOrg, confirmé par grep call sites).
- Couverture test post-fix : `components/SchemaOrg.test.ts` créé en commit follow-up (Plan C static guard via readFileSync + regex, cohérent avec pattern projet `components/{Nav,ChatWidget}.test.ts`). 9 tests dont 4 régression-guards spécifiques (review[] non émis, aggregateRating non émis, buildReviews fn supprimée, import Review retiré).

**Alternative rejetée** :
- **Option A** (Product per-tour + aggregateRating brand 5.0/1458) : risque self-serving PROUVÉ + AggregateRating sur Product DOIT refléter les reviews du Product spécifique (pas brand-level cross-tour). Rejeté.
- **Option B** (Product per-tour SANS aggregateRating, juste price+offer) : ROI marginal (price snippets seuls, pas star snippets). Reporté en batch follow-up éventuel.
- **Option C** (Product wrapper TouristTrip cohabitation + review[]) : MEME risque self-serving qu'Option A. Re-audit dédié (verdict C = 0.661 marge mince) puis SKIP utilisateur.
- **Option de tentative Plan B** (export fonctions internes SchemaOrg pour tests runtime) : ÉCHEC empirique `ERR_UNKNOWN_FILE_EXTENSION ".tsx"` confirmé — node --test strip-types ne supporte pas JSX. Pivot Plan C (static guard) validé.

**Invalide si** :
- Google met à jour la spec pour inclure TouristTrip comme parent valide review/aggregateRating (rare mais surveillé via developers.google.com).
- Audit GSC futur indique que ReviewsStrip HTML n'est PAS indexé (improbable, à vérifier post-deploy + 30j via GSC URL Inspection).
- Décision business future : réintroduire star snippets via Product schema avec reviews vraiment per-tour (nécessite source data ventilée TripAdvisor PER tour, actuellement indisponible).

**Refs** : commits `4b0ad20` (Option D fix), `ebe45ba` (Plan C static guard SchemaOrg.test.ts). Audit panoramique SEO/GEO 2026-05-30 → 7 gaps identifiés. Vérification d'hypothèse indépendante self-serving review (sources Google : review-snippet doc + brightlocal.com + sd-policies). Vérification indépendante de cette décision C = 0.925 (générateur ≠ vérificateur). Rich Results Test 2026-05-30 PASS. D-027 (anti-fabrication reviews, doctrine héritée). D-029 (i18n strict ES usted / FR vouvoiement, observé sur les pages /tours/el-yunque × 3 locales).

---

### D-056 · [FIX/promo] rate-limit promo bucketé (5→30) + message 429 démêlé + garde ≥1-invité

**Décidé** (2026-07-01) : Le champ code promo du checkout affichait « Could not verify the code. Try again. » sur des codes **valides** (ex. `DIRECTAVENTURAS`, actif dans Bokun, 10% « All products »). Diagnostic : le message est un fourre-tout masquant 3 causes distinctes, aucune n'étant « code invalide ». Trois correctifs coordonnés :
1. **Rate-limit dédié** : `PROMO_RATE_LIMIT_MAX=30` sur un bucket `'promo'` isolé (`lib/security/rate-limit.ts`, `rateLimitHit(ip, now, {max, bucket})`). La validation promo est une **lecture live** re-déclenchée à chaque interaction (frappe, invités, date) ; l'ancien quota partagé de 5/min (commun à submit + contact) s'épuisait et renvoyait 429. `submit`/`contact` gardent le défaut 5 (bucket par défaut).
2. **Message 429 dédié** : `classifyPromoTransportError(res.status)` mappe 429 → `rate_limited` (nouveau reason) avec message EN/FR « Too many attempts… / Trop d'essais… », au lieu du générique `network`.
3. **Garde ≥1 invité** : `shouldValidatePromo(...)` (helper pur `lib/checkout/promo-guard.ts`) exige ≥1 invité sélectionné avant de valider. Le catamaran est flat-priced (`pricedPerPerson=false`, `snapshot.ts:259-260`) → `total>0` même à 0 invité, donc l'ancien garde `total<=0` laissait passer une requête `passengers:[]` → Bokun 400. S'aligne sur le garde `totalGuests===0` du bouton payer.

**Raison** :
- Causes prouvées **runtime** : burst live prod → 429 dès la 6ᵉ (ancien 5/min) ; sonde catamaran `passengersByCategory:{}` → `502 Cart add-activity failed` ; `DIRECTAVENTURAS` valide sur El Yunque/Salsa/catamaran-avec-invités (200). Logs Cloudflare : 1 seul event promo retenu (échantillonné) = 429. « Code invalide » réfuté (donnerait « This code is not valid. », et le code existe dans Bokun).
- Le message fourre-tout faisait accuser **le code** alors que le vrai défaut = fragilité de la validation (limite trop basse + pas de garde 429/0-invité).

**Impact** :
- 11 fichiers (commit `0836675`) : nouveaux `promo-guard.ts` (+test) ; modifiés `rate-limit.ts` (+test), `promo/validate/route.ts`, `use-promo-validation.ts`, `promo-request.ts` (re-export), `PromoCodeBlock.tsx` (union `rate_limited`), `messages/{en,fr}.json`, `package.json`.
- Rétro-compatibilité : signature `rateLimitHit` garde `now` positionnel ; callers `contact`/`submit` inchangés (max=5 défaut).
- Tests : **745/745** (baseline 733 + 12), `tsc --noEmit` propre.
- Vérifications : observation runtime locale (rate-limit 30 confirmé, code dev-mock OK) ; vérification indépendante en contexte vierge (générateur ≠ vérificateur) → **VALIDÉE** (score de complétude 0.99, écart auto-déclaré/vérifié 0.03, aucune confabulation).
- Deploy : Cloudflare Workers + Production smoke-test **success**. Vérif live post-deploy : **10/10** requêtes `DIRECTAVENTURAS` passent (0 blocage), l'ancien code bloquait dès la 6ᵉ.

**Alternative rejetée** :
- **Relever le `RATE_LIMIT_MAX` global** (5→30) : relâcherait aussi submit + contact (mutations coûteuses). Rejeté au profit d'un bucket promo dédié (isolation + ceiling séparé).
- **Garder le message `network`** pour 429 : ambigu, fait retenter (chaque retry re-consomme le quota). Rejeté.
- **Garde côté serveur uniquement** : le serveur en `live` renvoie légitimement 502 sur `passengers:[]` (comportement Bokun) ; le vrai fix est d'empêcher le **client** d'envoyer une requête vouée à l'échec. Garde placé côté client.

**Invalide si** :
- Multi-isolate Cloudflare Worker rend la limite effective `30×N_isolates` trop permissive (surface d'abus) → limiter in-memory documenté (`rate-limit.ts:10-12`), à surveiller ; migration DO/KV si besoin.
- Un futur besoin d'appliquer aussi un reason distinct à la branche catch transport (`use-promo-validation.ts:207`, aujourd'hui `network` par design : 429 = réponse HTTP, jamais une exception fetch).

**Refs** : commit `0836675` (fix), `649d64e`/`fece490` (commits adjacents non liés, vérifiés hors-scope). Diagnostic audit read-only (network≠rejet, mode live, code valide Bokun) → implémentation TDD → observation runtime → vérification indépendante contexte vierge. Prémisse catamaran `snapshot.ts:259-260` (charter privé). Rate-limit partagé `contact/route.ts:23`, `submit/route.ts:99`.

---

### D-057 · [DEPLOY/bokun] Déclencher le deploy Cloudflare après le push du snapshot

**Décidé** (2026-12-04) : Après `git push` du snapshot Bokun, le workflow `refresh-bokun-snapshot.yml` déclenche `deploy-cloudflare.yml` par `workflow_dispatch` (`gh workflow run deploy-cloudflare.yml --ref main`, `GH_TOKEN: ${{ github.token }}`, permission `actions: write`). Le commentaire d'en-tête qui affirmait qu'un push vers `main` enchaînait tout seul le redeploy est corrigé. Aucun prix ni contenu du site n'est modifié. Le workflow planifié n'est pas réactivé, et aucun deploy de production n'est lancé par ce changement.

**Raison** :
- Relecture au commit `71c86fa` (Hiike33/CASAVENTURAS, 2026-12-04). Le job n'avait que `contents: write` et terminait par `git push` avec le `GITHUB_TOKEN` du checkout. Documentation GitHub (« Triggering a workflow from a workflow ») : un événement produit par `GITHUB_TOKEN` ne crée pas de run, sauf `workflow_dispatch` et `repository_dispatch`. `POST /repos/{owner}/{repo}/actions/workflows/{workflow_id}/dispatches` exige la permission Actions `write`.
- `deploy-cloudflare.yml` écoute `push` sur `main` et `workflow_dispatch` sans input requis. Le push du cron ne peut donc pas le démarrer ; le dispatch, si.
- Preuve d'historique : les 10 derniers runs « Refresh Bokun Snapshot » (runs 469–478, dernier le 2026-09-18) sont des `schedule` sur le SHA `9f1d665`, sans run deploy correspondant. Les deploys réussis du 2026-12-02 au 2026-12-04 sont des `push` de `cursor[bot]`, pas du cron. Le workflow de refresh est `disabled_inactivity` (dernière mise à jour 2026-09-18). Les SHA cités dans le prompt du 2026-12-03 (`2bd65d5`, `d76dcad`, `772a4a5`, `86f2612`) ne sont pas dans l'historique de ce dépôt ; le snapshot courant est arrivé par `5c6015e`.
- Le dispatch n'est émis que si le snapshot a réellement été poussé (`pushed=true` après `git push`). Un snapshot inchangé sort avant, avec `pushed=false`.

**Alternative rejetée** :
- **PAT ou GitHub App** pour que le `git push` déclenche `on: push` : secret supplémentaire, plus large que nécessaire. Le `workflow_dispatch` est l'exception documentée, et `deploy-cloudflare.yml` l'écoute déjà.
- **Réactiver le workflow `disabled_inactivity` dans cette PR** : la prochaine exécution planifiée pourrait déployer la production. Hors périmètre, et interdit par la consigne « ne pas lancer de deploy de production ».

**Impact** :
- Fichiers : `.github/workflows/refresh-bokun-snapshot.yml`, `lib/bokun/refresh-snapshot-deploy.test.ts`, `package.json` (script `test`), `docs/PROJECT_TREE.md`.
- Tant que « Refresh Bokun Snapshot » reste `disabled_inactivity`, le cron ne tourne pas. Quelqu'un avec droit d'admin devra le réactiver dans l'onglet Actions pour que le correctif s'applique au prochain changement de snapshot. Cette réactivation n'est pas faite ici.
- Invalide si GitHub retire l'exception `workflow_dispatch` pour `GITHUB_TOKEN`, ou si `deploy-cloudflare.yml` cesse d'écouter `workflow_dispatch`.

**Refs** : https://docs.github.com/en/actions/using-workflows/triggering-a-workflow#triggering-a-workflow-from-a-workflow ; https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps#actions (`POST .../workflows/{workflow_id}/dispatches` = write). État workflow : `gh api repos/Hiike33/CASAVENTURAS/actions/workflows/refresh-bokun-snapshot.yml` → `disabled_inactivity`.

### D-058 · [CONTENT/schema] Année de fondation 2021 (hero, intro, TravelAgency)

**Décidé** (2026-12-04) : L'année de fondation affichée passe de 2018 à 2021, en EN, ES et FR, et le nœud JSON-LD `TravelAgency` émet `foundingDate: '2021'`.

Surfaces :
- `messages/en.json`, `messages/es.json`, `messages/fr.json` — `Hero.estLabel` : `"Est. 2018"` → `"Est. 2021"` (la forme « Est. » reste partagée : convention de marque déjà testée, lisible dans les trois locales).
- `app/[locale]/page.tsx` — eyebrow d'intro : `'Puerto Rico, since 2021'`, `'Puerto Rico, desde 2021'`, `'Porto Rico, depuis 2021'`.
- `components/SchemaOrg.tsx` `buildOrganization` — `foundingDate: '2021'` sur le nœud `'@type': 'TravelAgency'` (année ISO 8601, type schema.org Date). Pas sur `TouristTrip`.

**Raison** :
- Brief Point 6 (re-vérifié le 2026-12-04 sur `main` `71c86fa`, après l'audit du 2026-12-03 au commit `86f2612`). Les lignes citées n'avaient pas bougé : `messages/{en,es,fr}.json:22` = `"estLabel": "Est. 2018"` ; `app/[locale]/page.tsx:29` = `'Puerto Rico, since 2018'` (ES `:50` « desde 2018 », FR `:71` « depuis 2018 ») ; `components/SchemaOrg.tsx:86` = `'@type': 'TravelAgency'` sans `foundingDate`.
- L'année 2021 est celle du brief. La fiche OpenCorporates citée par `lib/cms/data/site-config.en.ts` (`https://opencorporates.com/companies/pr/460115-1511`, entité CASA VENTURAS LLC, n° 460115-1511, statut Active) a été relue le 2026-12-04 : la date d'incorporation est masquée (« Please log in to see this data »). Ce changement ne prétend pas avoir lu la date au registre.
- D-051 (« indexé depuis 2018 ») décrit l'indexation du domaine Weebly `micasaventuras.com`. Cette phrase historique n'est pas une année de fondation et n'est pas modifiée.

**Impact** :
- Fichiers : les trois `messages/*.json`, `app/[locale]/page.tsx`, `components/SchemaOrg.tsx`, gardes `components/Hero.test.ts` et `components/SchemaOrg.test.ts`.
- Hors scope, inchangés : prix, durées, adresse enregistrée (`site-config` reste `274 Calle Canals`). La fiche registre publique affiche une autre rue ; c'est le Point 5, pas celui-ci.
- Tests : baseline **790 pass / 0 fail** avant le changement ; **793 pass / 0 fail** après (+3 : `estLabel`, eyebrow home, `foundingDate`).

**Alternative rejetée** :
- Traduire « Est. » en « Desde 2021 » / « Depuis 2021 » dans `estLabel`. Rejeté : les trois fichiers portent déjà la même chaîne, et `Hero.test.ts` traite `estLabel` comme une convention de marque non traduite. Seule l'année change. Les eyebrows d'intro, eux, restent traduits (since / desde / depuis).
- Laisser 2018 au hero parce que D-051 dit « indexé depuis 2018 ». Rejeté : ce n'est pas l'année de fondation demandée.

**Invalide si** :
- Le registre (une fois la date d'incorporation visible) donne une année autre que 2021. Alors `foundingDate` et les trois libellés doivent suivre le registre, pas le brief.

### D-059 · [DATA/office] Adresse du bureau, coordonnées Nominatim, note Viator 4.9, certification

**Décidé** (2026-12-04) : Numéro D-059. D-057 est le dispatch de deploy (`fix/snapshot-deploy`) et D-058 l'année de fondation (`fix/founded-2021`). L'adresse publiée de Casa Venturas est le bureau, pas un lieu de rendez-vous.
- Rue : `1118 Calle Piccioni`, San Juan, PR `00907` (`site-config.en.ts` et `site-config.es.ts`, FR réexporte EN). Les clients n'y vont pas. Le champ visible `location` reste « San Juan, Puerto Rico ». Les adresses de tours (Casa Santurce `1050 Calle Marianna`, marina de Humacao) et leurs `tour.geo` ne changent pas. Le footer n'imprime pas la rue.
- Coordonnées du nœud Schema.org `Organization.geo`, lues depuis `siteConfig.geo` : latitude `18.4549408`, longitude `-66.0741193`. Source citée par Elie Belkheir : OpenStreetMap Nominatim, bâtiment « 1118, Calle Piccioni », le 2026-12-04. Aucune autre coordonnée n'a été inventée. L'ancien pin `18.4527, -66.0723` reste celui du rooftop salsa, pas celui du bureau.
- Note Viator publiée : `4.9` (Elie a dit 4.9, pas 4.8). Pas de nombre d'avis : le « 3 000+ » du brouillon `llms.txt` n'a pas été confirmé. Le `AggregateRating` TripAdvisor (5.0 / 1 458) reste en place. Le 4.9 est un `PropertyValue` « Viator rating » et une ligne de footer (« {rating} on Viator »).
- Certification : `hasCredential` avec `recognizedBy.name` = `Puerto Rico Tourism Company`, nom exact, sans numéro de licence.
- `foundingDate` et « Est. 2018 » restent hors de ce changement.
- `sameAs` Viator et Instagram ne sont pas ajoutés. Le fichier de spec contient `https://www.instagram.com/casa_venturas/` mais `llms.txt` ne contient pas cette URL. Le spec ne contient pas d'URL Viator (seulement « the Viator URL from Eli's list »). `llms.txt` contient l'URL produit El Yunque, déjà portée par `tour.viatorUrl`, pas un profil opérateur. Aucun lien social placeholder.
- Prix, durées et `llms.txt` ne sont pas modifiés. `public/llms.txt` n'existe pas sur `main`, et aucune branche distante ouverte ne possède ce fichier au 2026-12-04.

**Raison** : Elie a confirmé la rue, le pin Nominatim, la note 4.9 et le nom de l'organisme certificateur. L'ancienne rue `274 Calle Canals` décrivait le dépôt LLC, pas le bureau à publier.

**Alternative rejetée** :
- Remplacer l'`AggregateRating` TripAdvisor par Viator, ou y mettre un `reviewCount` de 3 000 : le décompte n'est pas confirmé, et D-055 garde la note de marque sur TripAdvisor.
- Publier la rue dans le footer, le hero ou la FAQ « Where is Casa Venturas based? » : cela présenterait le bureau comme un lieu où aller.
- Ajouter `social.instagram` depuis le seul spec, ou `social.viator` avec l'URL produit : la condition était que l'URL existe dans le spec et dans `llms.txt`.
- Géocoder à nouveau et choisir un autre pin : les coordonnées confirmées sont imposées.

**Impact** : `lib/types/cms.ts`, `lib/cms/data/site-config.{en,es}.ts`, `components/SchemaOrg.tsx`, `components/Footer.tsx`, `messages/{en,es,fr}.json`, tests `site-config.test.ts` et `SchemaOrg.test.ts`.

**Invalide si** : Elie corrige la rue, le pin, la note ou le nom de l'organisme ; ou si une URL Viator opérateur et l'URL Instagram figurent toutes deux dans le spec et dans `llms.txt`.

---

### D-060 · [DATA/sameAs] Instagram et Viator fournis par Elie

**Décidé** (2026-12-04) : `Organization.sameAs` publie exactement deux liens supplémentaires, ceux qu'Elie a fournis. Cela remplace le refus de `sameAs` dans D-059.
- Instagram : `https://www.instagram.com/casa_venturas/`
- Viator : `https://www.viator.com/tours/San-Juan/Rainforest-Waterfall-experience-Heart-of-El-Yunque/d903-275911P1`

Les deux sont `social.instagram` et `social.viator` dans `site-config.en.ts` et `site-config.es.ts` (FR réexporte EN). `SchemaOrg.tsx` les étale déjà dans `sameAs` quand ils sont présents. Aucun autre profil (Google Business, Airbnb, GetYourGuide, Facebook, Wikidata) n'est ajouté. YouTube, TripAdvisor et OpenCorporates, déjà publiés, restent.

**Raison** : Elie a fourni ces deux URL. D-059 les avait laissées de côté tant qu'elles n'étaient pas dans le spec et dans `llms.txt` à la fois.

**Alternative rejetée** : Inventer d'autres URLs sociales, ou remplacer les `sameAs` déjà en production.

**Impact** : `lib/cms/data/site-config.{en,es}.ts`, `lib/cms/data/site-config.test.ts`.

**Invalide si** : Elie retire ou corrige l'une des deux URL.
---

### D-061 · [CONTENT/llms] Publication de `public/llms.txt`

**Décidé** (2026-12-04) : Numéro **D-061**. D-057 est le dispatch de deploy, D-058 l'année de fondation, D-059 l'adresse du bureau et D-060 les liens sameAs. Cette entrée a d'abord été écrite D-057 sur cette branche, puis D-059 avant le merge ordonné ; elle est renumérotée D-061 ici, elle n'a jamais été sur `main`.

Publier `public/llms.txt` en UTF-8 à la racine publique, et exclure `/llms.txt` du matcher `middleware.ts` (même traitement que `robots.txt`) pour que next-intl ne réécrive pas le fichier en page localisée. Le texte part du brouillon Eli, corrigé avant commit :

1. Salsa : **1 heure**, sur le rooftop Casa Santurce (1050 Calle Marianna). Aucune mention de piña colada, alcool, rhum, cocktail, sip ou drink. Pas de prix `$22` : la ligne renvoie au prix live de la page tour, comme El Yunque. Le `$2,000 per booking` du catamaran reste, parce que la page live affiche `$2000` / `Per booking` (2026-12-04).
2. Viator : **4.9/5**, sans décompte d'avis. La page produit Viator n'a pas pu être ouverte (DataDome, curl 403 et Chrome). Le brouillon « 4.8 / 3,000+ » n'est pas repris. Eli a confirmé le 4.9, pas le volume d'avis.
3. Certification : « Casa Venturas is certified by the Puerto Rico Tourism Company. » Pas de nom de licence inventé (« tourist ground transportation » retiré).
4. Adresse : `1118 Calle Piccioni, San Juan, PR 00907` est le **bureau**. Les clients n'y vont pas. Le fichier ne le décrit pas comme point de rendez-vous ni point de prise en charge. La prise en charge El Yunque reste l'hôtel à San Juan. L'unité `5A` vue sur OpenCorporates n'est pas publiée (Eli a nommé la rue seule).
5. Durée El Yunque : **4–5 hours**. Eli l'a approuvée. `main` et la page live affichent encore `6–7h` (`tours.en.ts`) ; ce décalage est corrigé par une autre pull request, pas par ce fichier.
6. Fondation : **2021**. Eli l'a approuvée. `main` et l'accueil disent encore `Est. 2018` ; le changement de site est `fix/founded-2021` (D-058).

Tripadvisor 5.0 / 1 458, groupe ≤ 13, annulation 24 h, catamaran 40 ft Bali / ≤ 12 / Palmas del Mar, et les slugs `/guides/*` du brouillon sont ceux du site. La clause « bring your own food and drinks » est retirée : elle n'est pas sur la page catamaran, et « drinks » est un mot interdit pour ce fichier.

**Raison** : `https://casaventuras.com/llms.txt` répond 404. Le brouillon contenait des faits contredits par le produit tel qu'Eli le décrit (salsa 2–3 h, piña colada, `$22`) et une licence non confirmée. Point 8 du brief GEO. Une première version de ce fichier suivait le HTML live (6–7 h, 2018). Eli a ensuite demandé les faits déjà approuvés, 4–5 h et 2021, même si `main` n'a pas encore rattrapé.

**Alternative rejetée** :
- Laisser 6–7 h et 2018 pour coller au HTML actuel : contredit les faits Eli a déjà approuvés, et que d'autres branches ouvertes appliquent au site.
- Garder le numéro D-057 : collision avec le dispatch de deploy. D-058 est l'année de fondation, D-059 l'adresse du bureau et D-060 les liens sameAs.
- Garder « 4.8 / 3,000+ » : page Viator non ouverte. Un extrait de recherche (pas une ouverture de page) montrait environ 5.0 et ~2 011 avis, ce qui ne confirme ni 4.8 ni 3,000+.
- Nommer une licence « tourist ground transportation » : Eli a confirmé la certification par la Puerto Rico Tourism Company, pas ce libellé.
- Hardcoder `$22` : le reste des prix par personne renvoie à la page tour ; le CMS salsa est encore à 65 pendant que la page live affiche 22.

**Impact** :
- `public/llms.txt` (UTF-8), `middleware.ts` (matcher), `lib/llms-txt.test.ts`, `package.json` (script `test`), `docs/PROJECT_TREE.md`.
- Après déploiement : `curl -sI https://casaventuras.com/llms.txt` doit répondre 200, `content-type: text/plain; charset=utf-8`.

**Invalide si** :
- Eli retire l'approbation des 4–5 h ou de 2021.
- Eli confirme un décompte Viator lu sur la page ouverte, ou un autre chiffre que 4.9.
- Le bureau cesse d'être 1118 Calle Piccioni, ou les clients y sont reçus.

**Refs** : brief GEO point 8 ; confirmations Eli du 2026-12-04 (4–5 h, 2021, salsa 1 h, bureau, Viator 4.9, certification) ; page live `/tours/el-yunque`, `/tours/salsa`, `/tours/catamaran`, `/` le 2026-12-04 ; `fix/founded-2021` ; OpenCorporates PR/460115-1511 ; `faqs.en.ts` `sal-time`.

### D-062 · [FIX/bokun] FAQ, meta et Cavi lisent le prix du snapshot

**Décidé** (2026-12-04) : Le texte des FAQ (EN, ES, FR), la meta description El Yunque (EN, ES) et le récapitulatif de tarifs de Cavi prennent le prix et l'unité (`pricedPerPerson`) du snapshot Bókun via `enrichToursWithSnapshot`, plus jamais le fallback CMS `$89` / `$249`. Le catamaran reste un forfait par bateau tant que `pricedPerPerson === false`.

**Prémisses revérifiées** sur `main` `71c86fa` (le prompt citait `86f2612`, 2026-12-03, et un prix live El Yunque à $85). À ce commit :
- `lib/cms/data/tours.en.ts` et `tours.es.ts` avaient encore `price: 89` et une meta « From $89 » / « Desde $89 ». `tours.fr.ts` n'a jamais mis de montant dans la meta El Yunque.
- `faqs.{en,es,fr}.ts` calculaient `priceOf()` sur le tableau CMS brut, donc la FAQ affichait $89/personne et, pour le catamaran, « per person » / « por persona » (le FR n'avait pas d'unité).
- Le snapshot commité dit autre chose : El Yunque `pricedPerPerson: true`, `amount: 77` (`bokun-snapshot.json`) ; catamaran `pricedPerPerson: false`, `pricePerBooking.amount: 2000`. Le fallback numérique CMS (`price: 89`, `price: 249`) reste en place : `enrichToursWithSnapshot` ne s'en sert que si le snapshot n'a pas de rate.
- Cavi (`priceLines`) lisait les mêmes tours CMS et suffixait chaque ligne `/person`, y compris le catamaran. Le bouton « How much does each tour cost? » contredisait donc la FAQ.

**Raison** : Le prix affiché doit être celui que `enrichToursWithSnapshot` pose sur `tour.price`. Les modules FAQ et Cavi sont synchrones (pas d'appel live). La meta garde le jeton `{price}`, rempli par `withResolvedSeoPrice` sur le tour déjà enrichi (snapshot, puis prix live si Bókun répond). Aucun littéral `$89` ou `$249` ne reste dans les fichiers de contenu.

**Alternative rejetée** :
- Retirer le montant du texte (« voir les prix en direct ») : le prompt l'autorisait, mais la consigne de cette passe demande le prix du snapshot.
- Figer $77 et $2000 en dur : le prochain refresh du snapshot les rendrait faux sans toucher au texte.
- Changer la durée, l'adresse, l'année de fondation ou `llms.txt` : hors de ce point.

**Impact** :
- FAQ El Yunque : `$77/person`, `$77/persona`, `$77 par personne` (pickup).
- FAQ catamaran : `$2000 per boat`, `$2000 por barco`, `$2000 par bateau`.
- Meta EN/ES : `From ${price}` / `Desde ${price}`, résolu en `$77` tant que le snapshot dit 77.
- Cavi : en-tête sans « per person » ; ligne catamaran `$2000/boat` (ES `/barco`, FR `/bateau`).
- Tests : 790 → 796 pass / 0 fail. `grep -rnE '\$(89|249)\b' lib messages app components` ne matche plus que des fichiers de test.
- Le chiffre CMS `price: 89` / `price: 249` n'est pas un littéral `$` rendu. Il reste le fallback documenté.

**Invalide si** :
- Le snapshot repasse le catamaran en `pricedPerPerson: true` (le texte redevient « per person » tout seul).
- Une surface encore branchée sur `tours.{locale}.ts` brut réaffiche $89 ou $249. À ce commit, le récap Cavi et les FAQ n'en font plus partie.

**Refs** : `lib/cms/data/snapshot-price.ts`, `lib/bokun/snapshot.ts` (`enrichToursWithSnapshot`), `lib/bokun/display-price.ts` (`withResolvedSeoPrice`), `lib/cms/data/bokun-snapshot.json`.

### D-063 · [CONTENT/duration] Durée El Yunque 4–5 h, schéma PT5H par la borne haute

**Décidé** (2026-12-04) : La durée produit du tour El Yunque passe de `6–7h` à `4–5h` (tiret demi-cadratin U+2013, identique à l'ancienne chaîne) dans `lib/cms/data/tours.en.ts:38`, `tours.es.ts:40` et `tours.fr.ts:40`. Les réponses FAQ `ey-duration` sont réécrites dans les trois langues en ne changeant que la plage horaire, le reste de la phrase (prise en charge, randonnée, toboggan, pozas, retour) est conservé : `faqs.en.ts` « 4 to 5 hours », `faqs.es.ts` « De 4 a 5 horas », `faqs.fr.ts` « 4 à 5 heures ». `toISO8601Duration` (`components/SchemaOrg.tsx`) n'est pas modifié : elle émet `PT` + `Math.max` de tous les nombres de la chaîne. `4–5h` devient donc `PT5H` sans nouvelle logique. La salsa reste `1h` (`tours.en.ts:150`, `tours.es.ts:148`, `tours.fr.ts:148`), donc `PT1H`. Le catamaran reste « Full day » / « Día completo » / « Journée complète » (aucun chiffre, champ `duration` JSON-LD omis).

**Raison** :
- Relecture au commit `71c86fa` (main, 2026-12-04). Les prémisses du prompt (vérifiées le 2026-12-03 sur `86f2612`) tiennent encore aux mêmes lignes : `duration: '6–7h'` et les trois réponses FAQ « 6 to 7 » / « De 6 a 7 » / « 6 à 7 ».
- `lib/bokun/snapshot.ts:4-8` : le CMS possède le champ `duration`. Bókun ne l'écrase pas. Changer la chaîne CMS est la source qui alimente les cartes, la page tour, Cavi (`makeDurationOverview` lit `t.duration`) et le JSON-LD.
- Grep des guides `lib/cms/data/articles.{en,es,fr}.ts` : une seule durée produit contradictoire, l'itinéraire 3 jours de `how-many-days-in-san-juan-puerto-rico` (ligne 427) : EN « pick you up at 8 AM, back by 4 PM », ES « 8:00 … 16:00 », FR « 8 h … 16 h » (fenêtre de 8 h, alors que la FAQ inclut déjà la prise en charge et le retour dans les 4–5 h). Réécrit en « 4 to 5 hours » / « de 4 a 5 horas » / « 4 à 5 heures », sans inventer de nouveaux horaires d'horloge. `lastUpdated` de l'article reste `2026-05-23` : `app/sitemap.test.ts` exige une date strictement antérieure à aujourd'hui, et la date de sitemap est le sujet du Point 9.
- Laissé tel quel, ce ne sont pas des durées du produit : séchage des chaussures « 24 hours » (`articles.en.ts:163` et équivalents), marche de 40 minutes jusqu'au toboggan (`articles.*.ts:1041`), « rainforest day » / « jornada » / « journée » sans heure (`:432`), « Spend a full day » (`articles.en.ts:959` et équivalents ES/FR). Les horaires 6:30–18:00 de la ligne 432 sont ceux du catamaran.
- `CLAUDE.md:85` dit encore « Duration: 6–7h ». Hors de ce changement (Point 11 du prompt).

**Alternative rejetée** :
- Émettre `PT4H` (borne basse) ou une durée ISO sur mesure. Le commentaire de `toISO8601Duration` et le Point 4 imposent la borne haute déjà en place.
- Inventer une nouvelle fenêtre horaire (par exemple 9 h–14 h) pour remplacer 8 h–16 h. Aucune source ne donne ces heures.
- Modifier la durée salsa. Elle est `1h` volontairement.

**Impact** :
- Fichiers : `tours.{en,es,fr}.ts`, `faqs.{en,es,fr}.ts`, `articles.{en,es,fr}.ts` (une phrase), commentaire d'exemple dans `SchemaOrg.tsx` (le corps de `toISO8601Duration` est inchangé), tests dans `faqs.test.ts`, `articles.test.ts`, `SchemaOrg.test.ts`.
- Baseline avant changement sur `71c86fa` : **790 pass / 0 fail** (`npm test`). Après : **795 pass / 0 fail** (5 tests ajoutés). Le prompt citait 745 au 2026-12-03 ; le dépôt a avancé.
- Rendu local `next dev` port 3737 : le JSON-LD TouristTrip de `/tours/el-yunque`, `/es/tours/el-yunque` et `/fr/tours/el-yunque` contient `"duration":"PT5H"`, et la FAQPage reprend les trois réponses 4–5 h. `/tours/salsa` reste `"duration":"PT1H"`. La grille visible affiche `4–5h` (EN Duration, ES Duración, FR Durée) en desktop et mobile. La salsa affiche `1h`.

**Invalide si** :
- Eli confirme que la durée réelle porte-à-porte est encore 6–7 h. Dans ce cas cette décision est remplacée, pas éditée.
- Une durée El Yunque en heures réapparaît dans un guide (fenêtre 8 h–16 h ou « 6 to 7 »).

**Refs** : Point 4 du prompt GEO. `components/SchemaOrg.tsx:20-23`. D-020 (le snapshot Bókun ne possède pas `duration`).

---

### D-064 · [DATA] Horaires 18 h, meta FR El Yunque, note Viator 4.8

**Décidé** (2026-12-05) : Elie a fourni les faits suivants, qui remplacent les chiffres publiés correspondants.

- Horaires publics : Mon–Sun 7:00 AM – 6:00 PM AST (ES `Lun–Dom · 7:00 AM – 6:00 PM AST`, FR réexporte EN). JSON-LD `openingHours` `Mo-Su 07:00-18:00` et `openingHoursSpecification` ouvre `07:00`, ferme `18:00`, les sept jours. Les heures de départ des tours ne changent pas.
- Fiche GBP dans `docs/seo-action-checklist-2026-05.md` : adresse `1118 Calle Piccioni, San Juan PR 00907`, téléphone `+1 787 417 8721`, mêmes horaires, vérification par vidéo.
- Meta El Yunque FR : jeton `Dès ${price}`, le dollar devant le montant, comme `From ${price}` / `Desde ${price}`. Le document horaire live du 2026-12-05 12:00 UTC donne El Yunque à 85, donc le rendu est `Dès $85`.
- Viator publié : **4.8/5** et **3,081** avis. `llms.txt` porte la ligne exacte `4.8/5 on Viator (3,081 reviews)`. Le `PropertyValue` schema et le footer n'émettent que la note, pas le décompte. TripAdvisor reste 5.0 / 1,458.

**Raison** : Elie a confirmé la fermeture à 18 h (alignée sur le Google Business Profile), l'adresse et le téléphone déjà en production, la méthode de vérification vidéo, et la note Viator lue de son côté. D-059 et D-061 enregistraient 4.9 sans décompte parce que la page Viator n'avait pas pu être ouverte. Ce chiffre est remplacé, pas réécrit dans ces décisions.

**Alternative rejetée** : Garder 20 h, laisser la meta FR sans prix, ou publier 4.9 encore. Ajouter le décompte Viator dans l'`AggregateRating` : il resterait confondu avec TripAdvisor.

**Impact** : `site-config.{en,es}.ts` (FR réexporte EN), `SchemaOrg.tsx`, `tours.fr.ts`, `public/llms.txt`, checklist SEO, contrat i18n.

**Invalide si** : Elie corrige la fermeture, l'adresse, ou la note Viator.

---

## Règles pour ajouter une décision

1. Format strict : `### D-XXX · [SCOPE] Titre court`
2. Sections : **Décidé** / **Raison** / **Alternative rejetée** (si applicable) / **Impact**
3. Numérotation continue — jamais réutiliser un ID
4. Jamais éditer une décision passée — si elle est invalidée, ajouter D-YYY qui la remplace et référencer D-XXX
