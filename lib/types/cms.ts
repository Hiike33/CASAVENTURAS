/**
 * CMS content types — source-agnostic.
 *
 * These types describe the shape of content regardless of where it comes from
 * (local files, Sanity, Contentful, Payload, etc.). Any CMS adapter must
 * conform to these.
 */

export type FAQ = {
  /** Stable id used by Cavi intent matcher to reference this answer (e.g. "gen-pickup", "ey-fitness"). */
  id: string
  question: string
  answer: string
}

export type Guide = {
  /** Display name (first name or first + nickname, e.g. "Catherine La Taína") */
  name: string
  /** Role inside Casa Venturas, e.g. "Tour Guide", "Salsa Instructor" */
  jobTitle: string
  /** Optional tour slugs this guide is primarily associated with */
  tours?: string[]
  /** Optional bio blurb — used for Person.description in JSON-LD */
  description?: string
}

export type Tour = {
  slug: string
  name: string
  shortName: string
  category: string
  tagColor: string
  thumbBg: string
  price: number
  /**
   * Whether the price is charged per guest (true, default) or as a flat
   * fee for the whole booking (false, e.g. private catamaran charter).
   * Overridden at enrichment time from the Bokun rate config , see
   * lib/bokun/snapshot.ts::enrichToursWithSnapshot. If absent, treated
   * as per-person (back-compat for tours created before Phase 5).
   */
  pricedPerPerson?: boolean
  /**
   * True when hourly and last-known prices are missing or older than 7 days.
   * Public surfaces hide the amount. Checkout still reads `price`.
   */
  priceSuppressed?: boolean
  /**
   * Hard upper bound on guest count, enforced by the booking UI via the
   * <input max=...> HTML5 attribute. Critical for private-charter tours
   * (e.g. catamaran, occupancy 12) where letting the user pick 13+ would
   * accept an invalid booking. For per-person tours, this caps the visible
   * group-size choice. Fallback in the UI is 13 (the El Yunque cap).
   */
  maxOccupancy?: number
  priceNote: string
  duration: string
  groupSize: string
  level?: string
  /**
   * Per-tour pickup / transport arrangement, localized. Surfaced as a
   * `Pickup` PropertyValue in the TouristTrip JSON-LD — the convenience
   * criterion generative engines weigh ("door pickup", "transport from
   * San Juan") but which the highlights array only expresses for some
   * tours. Free text so each tour states its real nuance (included /
   * on request / self-access). Sourced from the pickup FAQ answer.
   */
  pickup?: string
  includes?: string
  description: string
  /**
   * Dedicated meta description for `<title>`-level SEO on /tours/* pages.
   * Distinct from `description` which is also rendered in TourCard (home grid)
   * and emitted as TouristTrip JSON-LD description — those are narrative.
   * This field front-loads the primary keyword + location within the first
   * 120 characters, targeting transactional queries ("el yunque tour from san
   * juan", "salsa class san juan", "private catamaran vieques").
   * Consumed by generateMetadata() only. Falls back to `description` if absent.
   * Length contract: [100, 160] chars (enforced by i18n-content.test.ts).
   */
  seoDescription?: string
  highlights: string[]
  whatToBring?: string[]
  address?: string
  /**
   * Geographic coordinates of the tour's primary location, used to
   * enrich the TouristTrip JSON-LD with `itinerary.geo` so search
   * engines can place the experience on a map and surface it for
   * "things to do near {place}" local searches.
   *
   * Coordinates point to the tour's HEART (the rainforest center, the
   * destination beach, the dance studio), not to the meeting point —
   * the meeting point lives in `address`. Same lat/lon across locales.
   */
  geo?: { latitude: number; longitude: number }
  heroTag: string
  photos: string[]
  galleryPhotos?: string[]
  video?: string
  tripAdvisorProductUrl?: string
  /**
   * Canonical Viator product URL for this tour. Emitted alongside the
   * TripAdvisor URL as `sameAs` on the TouristTrip JSON-LD: it lets
   * generative engines collapse the brand ("Casa Venturas") and the OTA
   * listing titles (which differ, e.g. "Heart of El Yunque") onto ONE
   * entity instead of diluting the signal across names — the #1
   * entity-consistency lever for LLM recommendation.
   */
  viatorUrl?: string
  /** Tour-specific FAQs for FAQPage JSON-LD (P0 GEO lever) */
  faqs?: FAQ[]
  /** Bókun numeric experience ID — wired from env var at build time */
  bokunProductId?: number
  /**
   * Authoritative Bókun snapshot merged in at build time by
   * lib/bokun/snapshot.ts. When present, downstream UI should prefer
   * these values (price, cancellationHours, pricingCategories, startTimes)
   * over the locally cached narrative fields. See decisions.md D-020.
   */
  bokunSnapshot?: import('@/lib/bokun/snapshot').BokunTourSnapshot
}

/**
 * TOFU/MOFU editorial content block — structured body for Article.
 * Same rationale as LegalBlock (author-controlled, inline markup via html).
 * callout variants render with distinctive background (info/warning).
 */
export type ArticleBlock =
  | { kind: 'h2'; text: string }
  | { kind: 'p'; html: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'callout'; variant: 'info' | 'warning'; html: string }

/**
 * Long-form editorial content (TOFU/MOFU guides that capture informational
 * search intent). Not to be confused with `Guide` above which represents a
 * tour guide person. Articles live at /guides/[slug] and ship JSON-LD
 * `Article` schema for generative-engine-optimization.
 */
export type Article = {
  /** URL slug — same across locales so hreflang alternates line up */
  slug: string
  /**
   * yyyy-MM-dd content revision for this locale. Source of truth for
   * JSON-LD dateModified, the visible date, and sitemap lastmod.
   */
  updatedAt: string
  /** Display title (H1, meta title, JSON-LD headline) */
  title: string
  /** 150-160 char SEO description used in generateMetadata */
  metaDescription: string
  /** One-sentence summary shown on index card (40-100 chars) */
  excerpt: string
  /**
   * Article hero / index thumbnail. Public path (starting with `/images/...`).
   * Rendered on the index card AND as a top-of-page banner on the article
   * detail page. Same image across locales — visuals do not need translation
   * and keeps the editorial pipeline simple. Optional for back-compat with
   * the original two text-only articles.
   */
  heroImage?: string
  /** Which tour this article drives toward (for related-tour CTA). Optional. */
  relatedTourSlug?: 'el-yunque' | 'catamaran' | 'salsa'
  /** Body blocks — first block is typically a `p` intro, followed by h2+p/ul groups */
  body: ArticleBlock[]
}

export type Review = {
  text: string
  author: string
  tour: string
  guide?: string
  title: string
  rating: 5
  url: string
}

/**
 * Legal page content. Sections are numbered 1, 2, 3 and contain a mix of
 * paragraph and list blocks. Inline markup (strong, em, a href, code) is
 * permitted in block strings and rendered with a controlled HTML injection
 * in the page template. Content is author-controlled (lib/cms/data/legal.*),
 * never user input. Anything richer belongs in MDX, not here.
 */
export type LegalBlock =
  | { kind: 'p'; html: string }
  | { kind: 'ul'; items: string[] }

export type LegalSection = {
  n: string
  title: string
  blocks: LegalBlock[]
}

export type LegalPage = {
  /** yyyy-MM-dd, last revision */
  lastUpdated: string
  /** Pre-sections intro paragraph, inline markup permitted */
  introHtml: string
  sections: LegalSection[]
  /** SEO description (80-160 chars) used in generateMetadata */
  metaDescription: string
}

export type SiteConfig = {
  name: string
  tagline: string
  email: string
  phone: string
  whatsapp: string
  location: string
  hours: string
  url: string
  ogImage: string
  /**
   * Registered legal name (e.g. "Casa Venturas LLC"). When present, emitted
   * as `legalName` on the TravelAgency JSON-LD — a verifiable signal that
   * generative engines cross-reference against business registries
   * (OpenCorporates, state Secretary of State).
   */
  legalName?: string
  /**
   * Office postal address. Emitted as PostalAddress on the Organization
   * node. This is the office only: customers do not go there, and it is
   * not a tour meeting point, pickup point, or a place guests should visit.
   * Tour meeting points stay on each tour's own `address`.
   */
  registeredAddress?: {
    streetAddress: string
    postalCode: string
    addressLocality: string
    addressRegion: string
    /** ISO 3166-1 alpha-2 (US for Puerto Rico) */
    addressCountry: string
  }
  /**
   * Office coordinates for Organization.geo. Not a guest meeting pin.
   * Tour coordinates stay on `Tour.geo`. Source is recorded in decisions.md.
   */
  geo?: { latitude: number; longitude: number }
  /**
   * Viator score confirmed by the operator. The review count is omitted
   * when it was not confirmed. Emitted separately from the TripAdvisor
   * AggregateRating.
   */
  viator?: { rating: number }
  /**
   * Certification. `recognizedBy` is the certifying body's exact name.
   * No license number is stored or emitted.
   */
  certification?: { recognizedBy: string }
  /**
   * Founders / corporate officers per the LLC filing. Emitted as Person
   * nodes under Organization.founder[] with worksFor → Organization @id.
   * Strong E-E-A-T signal for LLMs (named humans behind the brand).
   */
  founders?: Array<{ name: string; jobTitle: string }>
  tripAdvisor: {
    rating: number
    reviews: number
    /**
     * TripAdvisor rankings, primary first. Casa Venturas is listed under
     * two distinct TripAdvisor categories (Tours + Transportation).
     * rankings[0] = primary badge (used in Hero, page stats, meta, JSON-LD).
     * rankings[1..N] = secondary mentions (footer, about-us style copy).
     */
    rankings: [string, ...string[]]
    url: string
  }
  social: {
    youtube: string
    /**
     * Operator-level profiles on third-party platforms. All optional and
     * spread into Organization.sameAs only when present — keeps the graph
     * clean and lets LLMs consolidate the brand entity across mentions.
     */
    viator?: string
    getYourGuide?: string
    opencorporates?: string
    instagram?: string
    facebook?: string
    wikidata?: string
  }
  featured: Array<{ name: string; url?: string; note?: string }>
}
