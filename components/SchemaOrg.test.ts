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

// Isolate the buildTouristTrip function body so assertions about its
// content don't accidentally match patterns elsewhere in the file.
const touristTripBlock = (() => {
  const start = source.indexOf('function buildTouristTrip')
  if (start === -1) throw new Error('buildTouristTrip not found in SchemaOrg.tsx')
  // Find matching close: balance braces from the first { after the signature.
  const openIdx = source.indexOf('{', start)
  let depth = 0
  let i = openIdx
  for (; i < source.length; i++) {
    if (source[i] === '{') depth++
    else if (source[i] === '}') {
      depth--
      if (depth === 0) break
    }
  }
  return source.slice(start, i + 1)
})()

// ─── REGRESSION GUARDS (Option D fix) ─────────────────────────────────

test('El Yunque TouristTrip emits the Viator alternateName only', () => {
  assert.match(
    touristTripBlock,
    /tour\.slug === 'el-yunque'[\s\S]*alternateName: 'Small-Group El Yunque Rainforest Vivid Day Tour with Transport'/,
  )
})

test('buildTouristTrip omits Offer.price when the display price is suppressed', () => {
  assert.match(source, /tourOffer\(/)
  assert.doesNotMatch(
    touristTripBlock,
    /price:\s*tour\.price/,
    'Offer.price must come from tourOffer so a suppressed price can omit it',
  )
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
  assert.match(source, /'@type':\s*'TravelAgency'/)
  assert.match(source, /aggregateRating:\s*\{/)
  assert.match(source, /ratingValue:\s*siteConfig\.tripAdvisor\.rating/)
  assert.match(source, /reviewCount:\s*siteConfig\.tripAdvisor\.reviews/)
})

test('TravelAgency emits foundingDate 2021', () => {
  const start = source.indexOf('function buildOrganization')
  if (start === -1) throw new Error('buildOrganization not found in SchemaOrg.tsx')
  const openIdx = source.indexOf('{', start)
  let depth = 0
  let i = openIdx
  for (; i < source.length; i++) {
    if (source[i] === '{') depth++
    else if (source[i] === '}') {
      depth--
      if (depth === 0) break
    }
  }
  const orgBlock = source.slice(start, i + 1)
  assert.match(
    orgBlock,
    /foundingDate:\s*'2021'/,
    'TravelAgency must declare foundingDate 2021',
  )
  assert.doesNotMatch(
    touristTripBlock,
    /foundingDate/,
    'foundingDate belongs on the TravelAgency, not on TouristTrip',
  )
})

test('Organization geo is the office pin from siteConfig, not a hardcoded meeting point', () => {
  assert.match(source, /latitude:\s*siteConfig\.geo\.latitude/)
  assert.match(source, /longitude:\s*siteConfig\.geo\.longitude/)
  assert.doesNotMatch(source, /18\.4527|-66\.0723/)
})

test('Organization publishes the tourism certification without a license number', () => {
  const credStart = source.indexOf('hasCredential:')
  const credEnd = source.indexOf('additionalProperty:')
  assert.ok(credStart !== -1 && credEnd > credStart, 'hasCredential block must precede the Viator property')
  const cred = source.slice(credStart, credEnd)
  assert.match(cred, /credentialCategory:\s*'certification'/)
  assert.match(cred, /name:\s*siteConfig\.certification\.recognizedBy/)
  assert.doesNotMatch(cred, /identifier|licenseNumber|credentialId/)
})

test('TravelAgency opening hours match the Google Business Profile close', () => {
  const start = source.indexOf('function buildOrganization')
  const tripStart = source.indexOf('function buildTouristTrip')
  const org = source.slice(start, tripStart)
  assert.match(org, /openingHours:\s*'Mo-Su 07:00-18:00'/)
  assert.match(org, /'@type':\s*'OpeningHoursSpecification'/)
  assert.match(org, /opens:\s*'07:00'/)
  assert.match(org, /closes:\s*'18:00'/)
  assert.match(org, /'Monday'/)
  assert.match(org, /'Sunday'/)
  assert.doesNotMatch(org, /20:00|8:00 PM/)
})

test('Viator rating stays beside the TripAdvisor aggregateRating', () => {
  assert.match(source, /name:\s*'Viator rating'/)
  assert.match(source, /value:\s*siteConfig\.viator\.rating/)
  assert.match(source, /ratingValue:\s*siteConfig\.tripAdvisor\.rating/)
  assert.doesNotMatch(source, /\b4\.8\b/)
})

test('TouristTrip itinerary does not use the office address or office pin', () => {
  assert.doesNotMatch(touristTripBlock, /registeredAddress|Calle Piccioni|siteConfig\.geo/)
  assert.match(touristTripBlock, /name:\s*tour\.address \?\? tour\.heroTag/)
})

test('every TouristTrip lists English and Spanish, and El Yunque starts at the door', () => {
  assert.match(touristTripBlock, /availableLanguage:\s*\['en',\s*'es'\]/)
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
    source,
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

test('toISO8601Duration keeps the upper bound (El Yunque 4–5h → PT5H)', () => {
  // The function is not exported (SchemaOrg.tsx cannot be imported under
  // node --test). Lock the implementation and apply the same rule to the
  // CMS string so a duration edit cannot silently emit PT4H or PT7H.
  assert.match(
    source,
    /return `PT\$\{Math\.max\(\.\.\.hours\.map\(Number\)\)\}H`/,
    'duration must stay the upper bound of every hour number',
  )
  const ey = tours.find(t => t.slug === 'el-yunque')
  const salsa = tours.find(t => t.slug === 'salsa')
  assert.ok(ey && salsa)
  const hours = ey.duration.match(/\d+/g)
  assert.ok(hours)
  assert.equal(ey.duration, '4–5h')
  assert.equal(`PT${Math.max(...hours.map(Number))}H`, 'PT5H')
  assert.equal(salsa.duration, '1h')
})
