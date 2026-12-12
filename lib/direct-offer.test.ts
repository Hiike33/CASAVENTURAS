// The public offer is a direct 15% code. These files must not compare
// our price with OTAs, and the booking answers must name the code.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generalFaqs as faqsEn } from './cms/data/faqs.en.ts'
import { generalFaqs as faqsEs } from './cms/data/faqs.es.ts'
import { generalFaqs as faqsFr } from './cms/data/faqs.fr.ts'
import { matchIntent } from './cavi-intents.ts'
import en from '../messages/en.json' with { type: 'json' }
import es from '../messages/es.json' with { type: 'json' }
import fr from '../messages/fr.json' with { type: 'json' }

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const SOURCES = [
  'lib/cms/data/faqs.en.ts',
  'lib/cms/data/faqs.es.ts',
  'lib/cms/data/faqs.fr.ts',
  'lib/cavi-intents.ts',
  'messages/en.json',
  'messages/es.json',
  'messages/fr.json',
  'public/llms.txt',
]

const FORBIDDEN = [
  'up to 25',
  'hasta un 25',
  "jusqu'à 25",
  'versus Viator',
  'frente a Viator',
  'par rapport à Viator',
  'No OTA',
  'sin comisión',
  'Sin comisión OTA',
  'Sans frais OTA',
  'no OTA',
]

const HOW_TO_BOOK = {
  en: 'Book directly on casaventuras.com, fill the reservation form on the page of the tour you want. You can also email micasaventuras@gmail.com or WhatsApp +1 787 417 8721. Book direct with code VENTURAS15G for 15% off our website price (until 31 January 2027).',
  es: 'Reserve directo en casaventuras.com, complete el formulario en la página del tour que quiere. También puede escribirnos a micasaventuras@gmail.com o por WhatsApp al +1 787 417 8721. Reserve directo con el código VENTURAS15G y obtenga 15 % de descuento sobre el precio de nuestra web (hasta el 31 de enero de 2027).',
  fr: "Réservez directement sur casaventuras.com, remplissez le formulaire de réservation sur la page du tour qui vous intéresse. Vous pouvez aussi écrire à micasaventuras@gmail.com ou WhatsApp au +1 787 417 8721. Réservez en direct avec le code VENTURAS15G pour 15 % de réduction sur le prix de notre site (jusqu'au 31 janvier 2027).",
}

const CANCELLATION = {
  en: 'Free cancellation up to 24 hours before your tour. Booking is direct through our website.',
  es: 'Cancelación gratis hasta 24 horas antes del tour. La reserva es directa desde nuestra web.',
  fr: "Annulation gratuite jusqu'à 24h avant le tour. La réservation est directe depuis notre site.",
}

const CAVI_PRICE = {
  en: 'Free cancellation up to 24 hours before. Use code VENTURAS15G for 15% off when you book on our website (until 31 January 2027).',
  es: 'Cancelación gratis hasta 24 horas antes. Use el código VENTURAS15G para 15 % de descuento al reservar en nuestra web (hasta el 31 de enero de 2027).',
  fr: "Annulation gratuite jusqu'à 24h avant. Utilisez le code VENTURAS15G pour 15 % de réduction en réservant sur notre site (jusqu'au 31 janvier 2027).",
}

const PRICE_PROBE = {
  en: 'how much does it all cost?',
  es: '¿cuánto cuesta?',
  fr: 'combien ça coûte ?',
} as const

test('faqs, cavi, messages, and llms.txt drop OTA price comparisons', () => {
  const hits: string[] = []
  for (const rel of SOURCES) {
    const text = readFileSync(resolve(root, rel), 'utf8')
    for (const phrase of FORBIDDEN) {
      if (text.includes(phrase)) hits.push(`${rel} contains ${JSON.stringify(phrase)}`)
    }
  }
  assert.deepEqual(hits, [])
})

test('how-to-book FAQ answers name VENTURAS15G and the 31 January end date', () => {
  const faqs = { en: faqsEn, es: faqsEs, fr: faqsFr }
  for (const locale of ['en', 'es', 'fr'] as const) {
    const faq = faqs[locale].find(item => item.id === 'gen-how-to-book')
    assert.ok(faq, `${locale} gen-how-to-book`)
    assert.equal(faq.answer, HOW_TO_BOOK[locale])
    assert.ok(faq.answer.includes('VENTURAS15G'))
    assert.ok(faq.answer.includes('31'))
  }
})

test('cancellation FAQ keeps the free-cancellation sentence without an OTA fee claim', () => {
  const faqs = { en: faqsEn, es: faqsEs, fr: faqsFr }
  for (const locale of ['en', 'es', 'fr'] as const) {
    const faq = faqs[locale].find(item => item.id === 'gen-cancellation')
    assert.ok(faq, `${locale} gen-cancellation`)
    assert.equal(faq.answer, CANCELLATION[locale])
  }
})

test('Cavi price answers name VENTURAS15G and the 31 January end date', () => {
  for (const locale of ['en', 'es', 'fr'] as const) {
    const reply = matchIntent(PRICE_PROBE[locale], locale)
    assert.ok(reply.text.includes(CAVI_PRICE[locale]), `${locale} price footer`)
    assert.ok(reply.text.includes('VENTURAS15G'))
    assert.ok(reply.text.includes('31'))
  }
})

test('booking reassurance names WhatsApp instead of an OTA fee', () => {
  assert.equal(en.HomeBookingForm.reassurance, 'Free cancellation · Instant confirmation · Direct WhatsApp support')
  assert.equal(es.HomeBookingForm.reassurance, 'Cancelación gratis · Confirmación al instante · Soporte directo por WhatsApp')
  assert.equal(fr.HomeBookingForm.reassurance, 'Annulation gratuite · Confirmation instantanée · Contact direct WhatsApp')
})

test('llms.txt describes direct contact and does not name the promo code', () => {
  const text = readFileSync(resolve(root, 'public/llms.txt'), 'utf8')
  assert.ok(text.includes('(pickup time set with our team, direct WhatsApp contact)'))
  assert.equal(text.includes('VENTURAS15G'), false)
})
