// Static guard for components/SchemaOrg.tsx.
//
// Why a static guard (readFileSync + regex) instead of runtime tests?
// node --test strip-types loader does NOT support .tsx files
// (ERR_UNKNOWN_FILE_EXTENSION). Same constraint as Nav.test.ts +
// ChatWidget.test.ts. Pattern: lint the source string for invariants.
//
// Origin: GSC structured-data errors on /tours/el-yunque (Avis multiples
// sans aggregateRating + Type d'objet non valide pour <parent_node>).
// Fix (commit 4b0ad20, "Option D cleanup") removed review[] from
// buildTouristTrip — the verifier flagged R1: "no test covers SchemaOrg,
// silent regression risk if reintroduced". These guards close R1.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tours } from '../lib/cms/data/tours.en.ts'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(resolve(here, 'SchemaOrg.tsx'), 'utf-8')
const tripSource = readFileSync(resolve(here, '../lib/schema/tourist-trip.ts'), 'utf-8')
const orgSource = readFileSync(resolve(here, '../lib/schema/organization.ts'), 'utf-8')

// Isolate the buildTouristTrip function body so assertions about its
// content don't accidentally match patterns elsewhere in the file.
const touristTripBlock = (() => {
  const start = tripSource.indexOf('function buildTouristTrip')
  if (start === -1) throw new Error('buildTouristTrip not found in tourist-trip.ts')
  // Find matching close: balance braces from the first { after the signature.
  const openIdx = tripSource.indexOf('{', start)
  let depth = 0
  let i = openIdx
  for (; i < tripSource.length; i++) {
    if (tripSource[i] === '{') depth++
    else if (tripSource[i] === '}') {
      depth--
      if (depth === 0) break
    }
  }
  return tripSource.slice(start, i + 1)
})()

// ─── REGRESSION GUARDS (Option D fix) ─────────────────────────────────

test('El Yunque TouristTrip emits the Viator alternateName only', () => {
  assert.match(
    touristTripBlock,
    /tour\.slug === 'el-yunque'[\s\S]*alternateName: 'Small-Group El Yunque Tour with Pickup: Waterfalls & Waterslides'/,
  )
})

test('buildTouristTrip takes Offer.price from schemaOffer, not the snapshot on the tour', () => {
  assert.match(tripSource, /schemaOffer\(/)
  assert.match(source, /LiveTourJsonLd/)
  assert.doesNotMatch(
    touristTripBlock,
    /price:\s*tour\.price/,
    'Offer.price must come from schemaOffer so a hidden quote can omit the snapshot amount',
  )
  const quoted = readFileSync(resolve(here, '../lib/bokun/quoted-price.ts'), 'utf-8')
  const jsonLd = readFileSync(resolve(here, 'LiveTourJsonLd.tsx'), 'utf-8')
  assert.match(quoted, /if \(!live\) delete offer\.price/)
  assert.doesNotMatch(quoted, /live \? priced\.price : tour\.price/)
  assert.match(jsonLd, /key=\{json\}/)
})

test('buildTouristTrip does NOT emit review[] (GSC parent-type fix preserved)', () => {
  // TouristTrip is NOT in Google's accepted-parent list for review/
  // aggregateRating snippets. Re-adding `review:` here will resurrect
  // both GSC errors. If the schema ever needs reviews back, it must
  // live on Product / Organization / LocalBusiness instead.
  assert.doesNotMatch(
    touristTripBlock,
    /\breview\s*:/,
    'buildTouristTrip must NOT contain a `review:` key — Google rejects TouristTrip as review parent',
  )
})

test('buildTouristTrip does NOT emit aggregateRating (orphan parent prevented)', () => {
  assert.doesNotMatch(
    touristTripBlock,
    /\baggregateRating\s*:/,
    'buildTouristTrip must NOT contain aggregateRating; brand rating stays on Organization',
  )
})

test('buildReviews helper has been removed (dead code post-Option D)', () => {
  assert.doesNotMatch(
    source,
    /function\s+buildReviews\b/,
    'buildReviews function must remain removed — its only call site was deleted',
  )
})

test('Review type is NOT imported (cleanup post-Option D)', () => {
  // The Review type was only consumed by buildReviews + Props.reviews.
  // Both were removed; the import must not reappear.
  assert.doesNotMatch(
    source,
    /import\s+(?:type\s+)?\{[^}]*\bReview\b[^}]*\}\s+from\s+['"]@\/lib\/types\/cms['"]/,
    'Review type must not be re-imported — no remaining consumers in SchemaOrg',
  )
})

// ─── ORGANIZATION INVARIANTS (brand AggregateRating) ──────────────────

test('Organization (TravelAgency) emits aggregateRating from siteConfig', () => {
  // Brand-level AggregateRating (5.0 / 1458 reviews) is the single rating
  // signal allowed on the site. Sourced from siteConfig.tripAdvisor so
  // it cannot drift from the verified TripAdvisor listing.
  assert.match(orgSource, /'@type': homepage \? \['TravelAgency', 'Organization'\] : 'TravelAgency'/)
  assert.match(orgSource, /aggregateRating:\s*\{/)
  assert.match(orgSource, /ratingValue:\s*siteConfig\.tripAdvisor\.rating/)
  assert.match(orgSource, /reviewCount:\s*siteConfig\.tripAdvisor\.reviews/)
})

test('TravelAgency emits foundingDate 2021', () => {
  assert.match(
    orgSource,
    /foundingDate:\s*'2021'/,
    'TravelAgency must declare foundingDate 2021',
  )
  assert.doesNotMatch(
    touristTripBlock,
    /foundingDate/,
    'foundingDate belongs on the TravelAgency, not on TouristTrip',
  )
})

test('Organization geo is the operating-base pin, not the registered building or the salsa rooftop', () => {
  assert.match(orgSource, /latitude:\s*18\.4524583/)
  assert.match(orgSource, /longitude:\s*-66\.0788478/)
  assert.doesNotMatch(orgSource, /siteConfig\.geo/)
  assert.doesNotMatch(orgSource, /18\.4549408|-66\.0741193/)
  assert.doesNotMatch(orgSource, /18\.4527|-66\.0723/)
  assert.doesNotMatch(source, /18\.4527|-66\.0723/)
})

test('Organization publishes the tourism certification without a license number', () => {
  const credStart = orgSource.indexOf('hasCredential:')
  const credEnd = orgSource.indexOf('additionalProperty:')
  assert.ok(credStart !== -1 && credEnd > credStart, 'hasCredential block must precede the Viator property')
  const cred = orgSource.slice(credStart, credEnd)
  assert.match(cred, /credentialCategory:\s*'certification'/)
  assert.match(cred, /name:\s*siteConfig\.certification\.recognizedBy/)
  assert.doesNotMatch(cred, /identifier|licenseNumber|credentialId/)
})

test('TravelAgency opening hours match the Google Business Profile close', () => {
  const start = orgSource.indexOf('function buildOrganization')
  const org = orgSource.slice(start)
  assert.match(org, /openingHours:\s*'Mo-Su 07:00-18:00'/)
  assert.match(org, /'@type':\s*'OpeningHoursSpecification'/)
  assert.match(org, /opens:\s*'07:00'/)
  assert.match(org, /closes:\s*'18:00'/)
  assert.match(org, /'Monday'/)
  assert.match(org, /'Sunday'/)
  assert.doesNotMatch(org, /20:00|8:00 PM/)
})

test('Viator rating stays beside the TripAdvisor aggregateRating', () => {
  assert.match(orgSource, /name:\s*'Viator rating'/)
  assert.match(orgSource, /value:\s*siteConfig\.viator\.rating/)
  assert.match(orgSource, /ratingValue:\s*siteConfig\.tripAdvisor\.rating/)
  assert.doesNotMatch(orgSource, /\b4\.8\b/)
  assert.doesNotMatch(source, /\b4\.8\b/)
})

test('TouristTrip itinerary does not use the office address or office pin', () => {
  assert.doesNotMatch(touristTripBlock, /registeredAddress|Calle Piccioni|siteConfig\.geo/)
  assert.match(touristTripBlock, /name:\s*tour\.address \?\? tour\.heroTag/)
})

test('every TouristTrip lists English and Spanish, and El Yunque starts at the door', () => {
  assert.match(tripSource, /en: 'English, Spanish'/)
  assert.doesNotMatch(touristTripBlock, /availableLanguage\s*:/)
  assert.match(
    touristTripBlock,
    /Door-to-door pickup at your hotel or rental in the San Juan area/,
  )
})

test('Organization includes founder Person nodes (E-E-A-T signal)', () => {
  // Named founders (Elie + Hugo per OpenCorporates filing) are a strong
  // E-E-A-T signal for LLMs. Removing them silently would degrade the
  // brand entity graph without breaking any UI.
  assert.match(
    orgSource,
    /founder:\s*siteConfig\.founders\.map/,
    'founder array must be mapped from siteConfig.founders',
  )
})

// ─── SCHEMA INTEGRITY (non-regression on shipped builders) ────────────

test('FAQPage builder still emits mainEntity Question array', () => {
  assert.match(source, /'@type':\s*'FAQPage'/)
  assert.match(source, /mainEntity:\s*faqs\.map/)
  assert.match(source, /'@type':\s*'Question'/)
})

test('Article builder still emits Article @type with Organization author', () => {
  assert.match(source, /'@type':\s*'Article'/)
  assert.match(source, /author:\s*\{\s*'@id':\s*ORG_ID\s*\}/)
  assert.match(source, /publisher:\s*\{\s*'@id':\s*ORG_ID\s*\}/)
})

test('SCHEMA_LANG map covers all 3 locales (en/es/fr → BCP-47)', () => {
  assert.match(source, /en:\s*'en-US'/)
  assert.match(source, /es:\s*'es-PR'/)
  assert.match(source, /fr:\s*'fr-FR'/)
})

test('WebSite node keeps the site fields and omits SearchAction', () => {
  const start = source.indexOf('function buildWebSite')
  assert.ok(start !== -1, 'buildWebSite must stay so the homepage can emit the WebSite node')
  const open = source.indexOf('{', start)
  let depth = 0
  let end = open
  for (; end < source.length; end++) {
    if (source[end] === '{') depth++
    else if (source[end] === '}') {
      depth--
      if (depth === 0) break
    }
  }
  const body = source.slice(start, end + 1)
  assert.match(body, /'@type': 'WebSite'/)
  assert.match(body, /'@id': `\$\{siteConfig\.url\}\/#website`/)
  assert.match(body, /name: siteConfig\.name/)
  assert.match(body, /url: siteConfig\.url/)
  assert.match(body, /description: siteConfig\.tagline/)
  assert.match(body, /inLanguage: SCHEMA_LANG\[locale\]/)
  assert.match(body, /publisher: \{ '@id': ORG_ID \}/)
  assert.doesNotMatch(body, /potentialAction|SearchAction|search_term_string|EntryPoint/)
  assert.doesNotMatch(source, /SearchAction|search_term_string/)
})

test('TouristTrip node omits properties schema.org rejects', () => {
  // Product makes additionalProperty and offers valid. These four are
  // not valid on TouristTrip or Product, so they must not come back as keys.
  for (const key of ['inLanguage', 'availableLanguage', 'maximumAttendeeCapacity', 'duration']) {
    assert.doesNotMatch(
      touristTripBlock,
      new RegExp(`['"]?${key}['"]?\\s*:`),
      `TouristTrip must not contain ${key}`,
    )
  }
  assert.match(touristTripBlock, /'@type': \['TouristTrip', 'Product'\]/)
  const ey = tours.find(t => t.slug === 'el-yunque')
  const salsa = tours.find(t => t.slug === 'salsa')
  assert.ok(ey && salsa)
  assert.equal(ey.duration, '4\u20135h')
  assert.equal(salsa.duration, '1h')
})
