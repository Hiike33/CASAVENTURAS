# Checklist SEO/GEO — Actions externes Elie

**Date** : 2026-05-23
**Référence** : `docs/seo-strategy-elie-2026.html` (KIONOS, avril 2026)
**Statut code** : ✅ Toutes les actions code livrées (voir « Récap code-side » plus bas)

---

## 🎯 Synthèse pour Elie

Le site `casaventuras.com` est techniquement prêt côté code :
- 14 articles blog publiés en EN / FR / ES (42 URLs indexables)
- JSON-LD enrichi (legalName, founders, sameAs OpenCorporates, streetAddress)
- Sitemap multilingue (69 URLs)
- AI crawlers explicitement autorisés (GPTBot, PerplexityBot, ClaudeBot, etc.)

**Ce qui reste à faire** = **uniquement des actions humaines externes** que je ne peux pas exécuter à votre place. Liste ci-dessous, priorisée par impact.

---

## 🔴 PRIORITÉ 1 — ✅ TERMINÉE le 2026-05-23 (Elie)

> **Statut milestone** : Les 4 actions externes bloquantes (GBP, Search Console, Bing Webmaster, OTAs URL sync) ont été exécutées par Elie le 2026-05-23. La cause #1 de la stratégie d'avril 2026 (« casaventuras.com invisible Google ») est levée structurellement, ET l'index Bing est activé (porte d'entrée vers ChatGPT Search). Premières mesures d'impact attendues 4-6 semaines plus tard via Google Search Console + Bing Webmaster + tests LLM manuels.

### ✅ A1. Créer le Google Business Profile (GBP) — 1h + 5j attente
- URL : https://business.google.com → « Ajouter une entreprise »
- Nom : **Casa Venturas Adventures**
- Catégorie principale : **Tour operator**
- Catégories secondaires : **Adventure sports center**, **Transportation service**
- Adresse : **274 Calle Canals, San Juan PR 00907** (l'Apt 801 reste privé — ne pas l'inscrire publiquement)
- Téléphone : **+1 929 372 4529**
- Site web : **https://casaventuras.com**
- Heures : Lun-Dim 7h00-20h00 AST
- **Vérification** : choisir « courrier postal » (Google envoie une carte avec code, ~5 jours)
- Après validation : ajouter 20+ photos HD, écrire la description en 750 caractères max

### ✅ A2. Google Search Console — 30 min
- URL : https://search.google.com/search-console
- Ajouter propriété : **casaventuras.com** (méthode DNS TXT via Cloudflare — un seul enregistrement)
- Une fois vérifié, soumettre le sitemap : **https://casaventuras.com/sitemap.xml**
- Vérifier dans 24-48h :
  - Onglet « Couverture » : combien de pages indexées (objectif : 69 d'ici 4 semaines)
  - Onglet « Améliorations » : warnings sur Schema.org (devrait être 0)
- **Bonus** : configurer aussi pour `micasaventuras.com` (ancien Weebly) et déclarer un « Change of address » vers `casaventuras.com` dans Settings

### ✅ A3. Bing Webmaster Tools — 30 min — FAIT le 2026-05-23 (Elie)
- URL : https://www.bing.com/webmasters
- Ajouter site **casaventuras.com**
- Soumettre sitemap : **https://casaventuras.com/sitemap.xml**
- **Pourquoi c'est critique** : ChatGPT Search utilise l'index Bing. Sans cette inscription, ChatGPT ne saura pas que Casa Venturas existe quand un utilisateur demande « best El Yunque tour ».

### ✅ A4. URLs OTAs — pointer vers casaventuras.com — 30 min × 3

**TripAdvisor** :
1. Management center : https://www.tripadvisor.com/Owners
2. Listing : « Casa Venturas » → Edit listing → Website URL
3. Remplacer par : `https://casaventuras.com`

**Viator** :
1. Operator Experience Manager : https://supplier.viator.com/
2. Product details → Website
3. Remplacer par : `https://casaventuras.com`

**GetYourGuide** :
1. Supplier Portal : https://supplier.getyourguide.com/
2. Edit activity → Website URL
3. Remplacer par : `https://casaventuras.com`

**Impact** : ces 3 backlinks ont une DA (Domain Authority) entre 88 et 93. Pointer vers `casaventuras.com` (et non plus `micasaventuras.com`) transfère leur autorité au nouveau domaine.

---

## 🟠 PRIORITÉ 2 — Ce mois-ci

> **Action prochaine recommandée (P2.B1)** : Discover Puerto Rico inscription. C'est maintenant le levier de plus fort impact restant — backlink DA 72 depuis le site officiel du tourisme PR, signal d'autorité « gouvernemental » pour Google, gratuit, validation 2-4 semaines.

### ☐ B1. Inscrire Casa Venturas sur Discover Puerto Rico — 30 min
- URL : https://www.discoverpuertorico.com/travel-professionals/local-tour-ground-operators
- Bouton « Add your business »
- Soumettre : nom, description, catégorie, URL `casaventuras.com`
- **Délai de validation** : 2 à 4 semaines (validation manuelle)
- **Impact** : backlink DA 72 depuis le site officiel du tourisme de Porto Rico. Signal d'autorité « gouvernemental » très fort pour Google.

### ☐ B2. Optimiser le GBP — photos + posts hebdo — récurrent
- Ajouter **20+ photos HD** (rainforest, catamaran Bali, salsa rooftop, groupes)
- Créer **1 Google Post par semaine** (nouvelles, offres, événements). Format court (~150 mots) + photo.
- **Répondre à CHAQUE avis Google dans les 48h** (positif et négatif). Les signaux d'engagement GBP représentent ~20% du ranking local Maps Pack en 2026.

### ☐ B3. Stratégie de collecte d'avis Google — récurrent
- **Après chaque tour** : envoyer SMS ou email avec lien direct vers la fiche Google (pas TripAdvisor)
- Lien court à créer : `g.page/casaventuras` (configurable depuis le GBP une fois actif)
- **Objectif 90 jours** : 50 avis Google (vs ~0 aujourd'hui)
- **Pourquoi** : les avis Google sont rares et précieux. TripAdvisor sature, Google sous-dimensionne — l'écart est exploitable.

### ☐ B4. Développer GetYourGuide — récurrent
- Aujourd'hui : 19 avis sur GYG, vs 2,985 sur Viator → forte sous-exploitation
- GYG est le 3e OTA mondial et croît rapidement en visibilité Google
- **Action** : orienter ~20% des clients post-tour vers GYG (au lieu de tout vers TripAdvisor/Viator)
- **Objectif 90 jours** : passer de 19 à 100+ avis sur GYG

### ☐ B5. Demander listing USDA Forest Service El Yunque — 1-2h + délai
- URL : https://www.fs.usda.gov/r08/elyunque/permits (ou contact direct via le site du Forest Service)
- Contacter le **ranger district** pour demander à être listé comme opérateur autorisé
- Même sans le permit officiel (qui prend du temps à obtenir), demander la procédure
- **Impact** : un backlink `.gov` = signal d'autorité d'exception pour Google. C'est l'avantage compétitif d'`elyunquetours.com` depuis 2006 (permit YNF4050).

---

## 🟡 PRIORITÉ 3 — Trimestre suivant

### ☐ C1. Wikidata entity « Casa Venturas LLC » — 2-3h + review communauté
- URL : https://www.wikidata.org/wiki/Wikidata:Main_Page
- Créer un compte (gratuit)
- Ajouter l'item **Casa Venturas LLC** avec :
  - Instance of : « company »
  - Country : Puerto Rico
  - Founded : (année de création)
  - Founder : Lamine Elie Belkheir
  - Headquarters location : San Juan
  - Official website : casaventuras.com
  - **Identifiant OpenCorporates** : pr/460115-1511
- **Impact GEO majeur** : Wikidata est la source #1 que les LLMs (ChatGPT, Perplexity, Gemini) consultent pour vérifier l'existence et l'identité d'une entité. Apparaître dans Wikidata = badge de légitimité automatique.
- **Risque** : la communauté Wikidata peut rejeter pour « notoriété insuffisante ». TripAdvisor 1,436 reviews + KAYAK featured + 5+ ans d'existence devraient suffire mais ce n'est pas garanti.

### ☐ C2. Link building — 5 backlinks DA 30+ par mois — récurrent
- Cibles prioritaires (par ordre d'effort) :
  - **Blogs voyage Puerto Rico** : nomadicmatt.com, theprofessionalvagabond.com, sailingfox.com
  - **Roundups « best tours puerto rico »** : Travel + Leisure, Condé Nast Traveler, Fodor's
  - **Presse Puerto Rico locale** : elnuevodia.com, primerahora.com
  - **Guides voyage internationaux** : Lonely Planet, Fodor's, Frommer's
- **Méthode** : pitch email personnalisé + offre de contenu gratuit (infographie El Yunque fauna, guide sécurité cliff jumping)
- **Pas de SEO black-hat** : pas d'achat de liens, pas de PBN (private blog networks). Google détecte et pénalise.

### ☐ C3. Permit USDA officiel El Yunque — délai long
- Si Casa Venturas guide effectivement dans la zone USDA d'El Yunque National Forest, obtenir le **permit officiel d'opérateur**
- URL : https://www.fs.usda.gov/r08/elyunque/special-uses
- **Impact** : listing sur fs.usda.gov + badge « authorized operator » sur le site = signal de confiance #1 pour Google et les LLMs

---

## 📊 Récap code-side (déjà fait — pas d'action Elie requise)

| Action | Statut | Référence |
|---|---|---|
| Migration DNS Cloudflare | ✅ Fait (D-023) | `cv-next/next.config.js`, decisions.md D-023 |
| 308 redirects micasaventuras → casaventuras | ✅ Fait (D-024) | `next.config.js` legacyRedirects |
| Site indexable (sitemap + robots + hreflang) | ✅ Fait | `app/sitemap.ts`, `app/robots.ts` |
| Blog 14 articles (EN + FR + ES) | ✅ Fait | `lib/cms/data/articles.{en,fr,es}.ts` |
| Schema.org enrichi (legalName, founders, address) | ✅ Fait | `components/SchemaOrg.tsx` |
| sameAs étendu (TripAdvisor + YouTube + OpenCorporates) | ✅ Fait | `lib/cms/data/site-config.{en,es}.ts` |
| heroImage sur tous les articles | ✅ Fait | `lib/cms/data/articles.en.ts` + tour images |
| AI crawlers explicitement autorisés | ✅ Fait | `app/robots.ts` |
| Tests parity tri-locale 497/497 | ✅ Vert | `lib/cms/data/articles.test.ts` |

---

## ⚠️ Note importante — Divergence TripAdvisor live vs site

Lors de l'audit du 2026-05-23, j'ai détecté une divergence entre les rankings affichés sur le site et ceux actuels sur TripAdvisor :

| Donnée | Code site | TripAdvisor live (mai 2026) |
|---|---|---|
| Reviews | 1 458 | 1 436 |
| Ranking transport | « #1 of 99 Transportation » | « #10 of 154 Transportation » |

**Recommandation** : connectez-vous au management center TripAdvisor pour vérifier le ranking exact actuel. Si #10/154 est confirmé, le code site doit être mis à jour (sinon claim potentiellement inexact qui peut être pénalisé par Google).

Le fichier à modifier serait `cv-next/lib/cms/data/site-config.{en,es}.ts` — section `tripAdvisor.rankings` et `tripAdvisor.reviews`.

---

## 📅 Suivi proposé

- **Hebdomadaire** : check GBP posts + réponses avis
- **Mensuel** : check Search Console (pages indexées + impressions) + Bing Webmaster
- **Trimestriel** : revue link building + ajustement stratégie
- **Annuel** : audit complet `/audit-seo` + `/audit-geo` (commande Stan)

---

**Préparé par** : KIONOS · 2026-05-23
**Pour validation** : Elie Belkheir, Casa Venturas LLC
