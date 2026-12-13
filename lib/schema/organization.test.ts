import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { siteConfig } from '../cms/data/site-config.en.ts'
import { buildOrganization, HOMEPAGE_LOGO, ORG_ID, recognizedByOrganization } from './organization.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')

const ORG_TYPES = new Set(['Organization', 'GovernmentOrganization'])

function nodeTypes(node: Record<string, unknown>): string[] {
  const value = node['@type']
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
  return []
}

/** Paths of Organization / GovernmentOrganization nodes missing a name or url. */
export function orgNodesMissingNameOrUrl(value: unknown): string[] {
  const missing: string[] = []
  const seen = new Set<unknown>()

  function walk(node: unknown, path: string) {
    if (!node || typeof node !== 'object') return
    if (seen.has(node)) return
    seen.add(node)
    if (Array.isArray(node)) {
      node.forEach((item, index) => walk(item, `${path}[${index}]`))
      return
    }
    const record = node as Record<string, unknown>
    if (nodeTypes(record).some(type => ORG_TYPES.has(type))) {
      const name = record.name
      const url = record.url
      if (typeof name !== 'string' || name.trim() === '' || typeof url !== 'string' || url.trim() === '') {
        missing.push(path)
      }
    }
    for (const [key, child] of Object.entries(record)) {
      if (key === '@context') continue
      walk(child, `${path}.${key}`)
    }
  }

  walk(value, '$')
  return missing
}

function pngSize(buf: Buffer) {
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR')
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

test('every Organization or GovernmentOrganization node in homepage JSON-LD has name and url', () => {
  const homepage = {
    '@context': 'https://schema.org',
    ...buildOrganization({ homepage: true }),
  }
  assert.deepEqual(orgNodesMissingNameOrUrl(homepage), [])

  const types = nodeTypes(homepage)
  assert.equal(types.includes('Organization'), true)
  assert.equal(types.includes('GovernmentOrganization'), false)
  assert.ok(homepage.hasCredential)
  const recognizedBy = homepage.hasCredential.recognizedBy
  assert.equal(recognizedBy['@type'], 'GovernmentOrganization')
  assert.equal(recognizedBy.name, 'Puerto Rico Tourism Company')
  assert.equal(recognizedBy.url, 'https://www.prtourism.com')
})

test('Organization address is the operating base and areaServed stays the same', () => {
  const expectedArea = [
    { '@type': 'AdministrativeArea', name: 'Puerto Rico' },
    { '@type': 'Place', name: 'El Yunque National Forest' },
    { '@type': 'Place', name: 'Vieques' },
    { '@type': 'Place', name: 'San Juan' },
  ]
  for (const homepage of [false, true]) {
    const org = buildOrganization(homepage ? { homepage: true } : undefined)
    assert.deepEqual(org.address, {
      '@type': 'PostalAddress',
      streetAddress: '613 Calle Ernesto Cerra',
      addressLocality: 'San Juan',
      addressRegion: 'PR',
      postalCode: '00907',
      addressCountry: 'US',
    })
    assert.deepEqual(org.areaServed, expectedArea)
    assert.deepEqual(org.geo, {
      '@type': 'GeoCoordinates',
      latitude: 18.4524583,
      longitude: -66.0788478,
    })
    const published = JSON.stringify(org)
    assert.equal(published.includes('Piccioni'), false)
    assert.equal(published.includes('1118'), false)
    assert.equal(published.includes('18.4549408'), false)
    assert.equal(published.includes('-66.0741193'), false)
    assert.equal(published.includes('1050 Calle Marianna'), false)
  }
})

test('homepage organization keeps its id and adds the contact channel and credential name', () => {
  const org = buildOrganization({ homepage: true })
  assert.equal(org['@id'], 'https://casaventuras.com/#organization')
  assert.equal(org['@id'], ORG_ID)
  assert.deepEqual(org['@type'], ['TravelAgency', 'Organization'])
  assert.equal(org.name, 'Casa Venturas')
  assert.equal(org.url, 'https://casaventuras.com')
  assert.equal(org.telephone, siteConfig.phone)
  assert.equal(org.email, siteConfig.email)
  assert.ok(org.contactPoint)
  assert.deepEqual(org.contactPoint, {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    telephone: '+1-787-417-8721',
    email: 'micasaventuras@gmail.com',
    areaServed: 'PR',
    availableLanguage: ['English', 'Spanish', 'French'],
  })
  assert.ok(org.hasCredential)
  assert.equal(org.hasCredential.name, 'Puerto Rico Tourism Company')
  assert.equal(org.hasCredential.name, siteConfig.certification?.recognizedBy)
  assert.equal(org.hasCredential.credentialCategory, 'certification')
  assert.equal(JSON.stringify(org.hasCredential).includes('license'), false)
})

test('homepage logo ImageObject uses the measured square PNG', () => {
  const file = readFileSync(resolve(root, 'public/images/logo/casa-venturas.png'))
  const { width, height } = pngSize(file)
  assert.equal(width, height)
  assert.ok(width >= 112)
  assert.equal(HOMEPAGE_LOGO.width, width)
  assert.equal(HOMEPAGE_LOGO.height, height)
  const logo = buildOrganization({ homepage: true }).logo
  assert.deepEqual(logo, {
    '@type': 'ImageObject',
    url: `https://casaventuras.com${HOMEPAGE_LOGO.path}`,
    width,
    height,
  })
})

test('non-homepage organization graph stays the previous shape', () => {
  const org = buildOrganization()
  assert.equal(org['@type'], 'TravelAgency')
  assert.equal('contactPoint' in org, false)
  assert.deepEqual(org.logo, {
    '@type': 'ImageObject',
    url: 'https://casaventuras.com/icon.png',
  })
  assert.equal('width' in org.logo, false)
  assert.ok(org.hasCredential)
  assert.equal('name' in org.hasCredential, false)
  assert.deepEqual(
    org.hasCredential.recognizedBy,
    recognizedByOrganization('Puerto Rico Tourism Company'),
  )
  assert.deepEqual(org.hasCredential.recognizedBy, {
    '@type': 'GovernmentOrganization',
    name: 'Puerto Rico Tourism Company',
    url: 'https://www.prtourism.com',
  })
  assert.deepEqual(
    org.hasCredential.recognizedBy,
    buildOrganization({ homepage: true }).hasCredential.recognizedBy,
  )
  const home = buildOrganization({ homepage: true })
  for (const key of [
    '@id',
    'name',
    'foundingDate',
    'legalName',
    'url',
    'email',
    'telephone',
    'openingHours',
    'openingHoursSpecification',
    'image',
    'description',
    'address',
    'founder',
    'geo',
    'hasMap',
    'areaServed',
    'knowsAbout',
    'aggregateRating',
    'additionalProperty',
    'sameAs',
  ] as const) {
    assert.deepEqual(home[key], org[key], key)
  }
})

test('Organization sameAs uses the YouTube channel and the Google Maps profile', () => {
  const maps = 'https://maps.google.com/?cid=15235579223774460615'
  const org = buildOrganization()
  const sameAs = org.sameAs
  assert.match(sameAs.join('\n'), /youtube\.com\/@casa_venturas/)
  assert.equal(sameAs.includes('https://www.youtube.com/@casa_venturas'), true)
  assert.equal(sameAs.includes(maps), true)
  assert.equal(org.hasMap, maps)
  assert.equal(sameAs.some(url => url.includes('watch?v=')), false)
  assert.deepEqual(sameAs, [
    siteConfig.tripAdvisor.url,
    'https://www.youtube.com/@casa_venturas',
    'https://www.viator.com/tours/San-Juan/Rainforest-Waterfall-experience-Heart-of-El-Yunque/d903-275911P1',
    'https://opencorporates.com/companies/pr/460115-1511',
    'https://www.instagram.com/casa_venturas/',
    maps,
  ])
})

test('only the locale homepage passes the homepage organization flag', () => {
  const home = readFileSync(resolve(root, 'app/[locale]/page.tsx'), 'utf-8')
  assert.match(home, /<SchemaOrg\s+website faqs=\{generalFaqs\} itemList=\{tours\} locale=\{locale\} homepage/)
  const others = [
    'app/[locale]/contact/page.tsx',
    'app/[locale]/privacy/page.tsx',
    'app/[locale]/terms/page.tsx',
    'app/[locale]/cookies/page.tsx',
    'app/[locale]/sms/page.tsx',
    'app/[locale]/guides/page.tsx',
    'app/[locale]/guides/[slug]/page.tsx',
    'app/[locale]/tours/el-yunque/page.tsx',
    'app/[locale]/tours/catamaran/page.tsx',
    'app/[locale]/tours/salsa/page.tsx',
  ]
  for (const page of others) {
    const source = readFileSync(resolve(root, page), 'utf-8')
    assert.doesNotMatch(source, /homepage/, page)
  }
})
