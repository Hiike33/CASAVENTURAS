import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildBokunOptionsRequest,
  buildBokunPayload,
  buildSubmitLogContext,
  coerceMainContactDetails,
  extractClientSafeDetail,
  extractMainContactQuestions,
  extractStripeUti,
  formatCheckoutErrorMessage,
  normalizePhoneE164,
  type CheckoutSubmitRequest,
  type MainContactQuestion,
} from './checkout-payload.ts'

// Minimal fixture — overridden per test. Mirrors what CheckoutPanel.tsx
// posts to /api/bokun/checkout/submit on a successful Stripe tokenization.
function fixture(
  overrides: Partial<CheckoutSubmitRequest> = {},
): CheckoutSubmitRequest {
  return {
    productId: 448405,
    startTimeId: 1850341,
    rateId: 918982,
    date: '2026-04-28',
    passengers: [
      { pricingCategoryId: 725662, firstName: 'Test', lastName: 'Probe' },
      { pricingCategoryId: 725662, firstName: 'Test', lastName: 'Probe' },
    ],
    mainContactDetails: {
      firstName: 'Test',
      lastName: 'Probe',
      email: 'test@example.com',
    },
    paymentToken: { token: 'tok_visa_test' },
    currency: 'USD',
    privacyConsent: true,
    ...overrides,
  }
}

// ─── Top-level wrapper (CheckoutRequest) ───────────────────────────────────

test('wrapper: source=DIRECT_REQUEST + CUSTOMER_FULL_PAYMENT + CARD', () => {
  const out = buildBokunPayload(fixture())
  assert.equal(out.source, 'DIRECT_REQUEST')
  assert.equal(out.checkoutOption, 'CUSTOMER_FULL_PAYMENT')
  assert.equal(out.paymentMethod, 'CARD')
})

test('wrapper: paymentToken object passes through unchanged', () => {
  const out = buildBokunPayload(
    fixture({ paymentToken: { token: 'tok_unique_xyz' } }),
  )
  assert.deepEqual(out.paymentToken, { token: 'tok_unique_xyz' })
})

test('wrapper: currency defaults to USD when missing', () => {
  const out = buildBokunPayload(fixture({ currency: undefined }))
  assert.equal(out.currency, 'USD')
})

test('wrapper: currency respected when explicit', () => {
  const out = buildBokunPayload(fixture({ currency: 'EUR' }))
  assert.equal(out.currency, 'EUR')
})

test('wrapper: directBooking is the booking container (anti-regression)', () => {
  const out = buildBokunPayload(fixture())
  assert.ok(out.directBooking, 'directBooking must exist')
  assert.ok(
    Array.isArray(out.directBooking.activityBookings),
    'activityBookings MUST live under directBooking, never at root',
  )
  // Anti-regression: prior code put these at root → reproduced
  // Bokun NPE `bookingRequest is null`. Guard against the regression.
  assert.equal(
    (out as Record<string, unknown>).activityBookings,
    undefined,
    'no root-level activityBookings (legacy bug)',
  )
  assert.equal(
    (out as Record<string, unknown>).customer,
    undefined,
    'no root-level customer (legacy bug — must be mainContactDetails AnswerDto[])',
  )
  assert.equal(
    (out as Record<string, unknown>).bookingQuestionAnswers,
    undefined,
    'no root-level bookingQuestionAnswers (legacy bug)',
  )
  assert.equal(
    (out as Record<string, unknown>).customerComment,
    undefined,
    'no root-level customerComment (legacy bug)',
  )
})

// ─── mainContactDetails — AnswerDto[] shape ────────────────────────────────

test('mainContactDetails: emits firstName/lastName/email always', () => {
  const out = buildBokunPayload(fixture())
  const ids = out.directBooking.mainContactDetails.map(a => a.questionId)
  assert.ok(ids.includes('firstName'))
  assert.ok(ids.includes('lastName'))
  assert.ok(ids.includes('email'))
})

test('mainContactDetails: each entry has questionId + values:string[]', () => {
  const out = buildBokunPayload(fixture())
  for (const a of out.directBooking.mainContactDetails) {
    assert.equal(typeof a.questionId, 'string')
    assert.ok(Array.isArray(a.values))
    assert.equal(a.values.length, 1)
  }
})

test('mainContactDetails: title omitted when not provided', () => {
  const out = buildBokunPayload(fixture())
  const ids = out.directBooking.mainContactDetails.map(a => a.questionId)
  assert.ok(!ids.includes('title'), 'title must not appear when undefined')
})

test('mainContactDetails: title included when provided (e.g. MX)', () => {
  const out = buildBokunPayload(
    fixture({
      mainContactDetails: {
        title: 'MX',
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.c',
      },
    }),
  )
  const title = out.directBooking.mainContactDetails.find(
    a => a.questionId === 'title',
  )
  assert.deepEqual(title?.values, ['MX'])
})

test('mainContactDetails: phoneNumber included when provided', () => {
  const out = buildBokunPayload(
    fixture({
      mainContactDetails: {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.c',
        phone: '+19295551234',
      },
    }),
  )
  const phone = out.directBooking.mainContactDetails.find(
    a => a.questionId === 'phoneNumber',
  )
  assert.deepEqual(phone?.values, ['+19295551234'])
})

test('mainContactDetails: phoneNumber omitted when blank', () => {
  const out = buildBokunPayload(fixture())
  const ids = out.directBooking.mainContactDetails.map(a => a.questionId)
  assert.ok(!ids.includes('phoneNumber'))
})

// ─── activityBookings[0] structure ─────────────────────────────────────────

test('activityBooking: carries activityId/startTimeId/rateId/date', () => {
  const out = buildBokunPayload(fixture())
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.activityId, 448405)
  assert.equal(ab.startTimeId, 1850341)
  assert.equal(ab.rateId, 918982)
  assert.equal(ab.date, '2026-04-28')
})

test('activityBooking: every passenger ships passengerDetails with firstName + lastName (Bokun requires)', () => {
  // Verified live 2026-04-26: Bokun rejects /submit with
  // `MISSING /activityBookings/0/passengers/N/passengerDetails/{0,1}`
  // when this array is absent. The 18 errors on a 9-pax Catamaran
  // booking are what this test guards against.
  const out = buildBokunPayload(fixture())
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.passengers.length, 2)
  for (const p of ab.passengers) {
    assert.equal(typeof p.pricingCategoryId, 'number')
    assert.ok(Array.isArray(p.passengerDetails), 'passengerDetails must be present')
    const ids = p.passengerDetails.map(a => a.questionId)
    assert.ok(ids.includes('firstName'), 'firstName questionId required')
    assert.ok(ids.includes('lastName'), 'lastName questionId required')
  }
})

test('activityBooking: passenger names fall back to mainContact when not supplied per-pax', () => {
  // The current UI does not collect a name per passenger — only the
  // lead booker. We reuse the main contact name for all pax slots.
  const out = buildBokunPayload(
    fixture({
      mainContactDetails: {
        firstName: 'Lead',
        lastName: 'Booker',
        email: 'lead@example.com',
      },
      passengers: [
        { pricingCategoryId: 725662 },
        { pricingCategoryId: 725662 },
        { pricingCategoryId: 725662 },
      ],
    }),
  )
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.passengers.length, 3)
  for (const p of ab.passengers) {
    const fn = p.passengerDetails.find(a => a.questionId === 'firstName')
    const ln = p.passengerDetails.find(a => a.questionId === 'lastName')
    assert.deepEqual(fn?.values, ['Lead'])
    assert.deepEqual(ln?.values, ['Booker'])
  }
})

test('activityBooking: per-passenger firstName/lastName override main contact when provided', () => {
  // Future-proofing: when the UI evolves to collect per-pax names,
  // those values must take precedence over the main contact fallback.
  const out = buildBokunPayload(
    fixture({
      mainContactDetails: {
        firstName: 'Lead',
        lastName: 'Booker',
        email: 'lead@example.com',
      },
      passengers: [
        { pricingCategoryId: 725662, firstName: 'Alice', lastName: 'Smith' },
        { pricingCategoryId: 725662 },
      ],
    }),
  )
  const ab = out.directBooking.activityBookings[0]
  const p0 = ab.passengers[0].passengerDetails
  const p1 = ab.passengers[1].passengerDetails
  assert.deepEqual(p0.find(a => a.questionId === 'firstName')?.values, ['Alice'])
  assert.deepEqual(p0.find(a => a.questionId === 'lastName')?.values, ['Smith'])
  assert.deepEqual(p1.find(a => a.questionId === 'firstName')?.values, ['Lead'])
  assert.deepEqual(p1.find(a => a.questionId === 'lastName')?.values, ['Booker'])
})

// ─── pickup variants ───────────────────────────────────────────────────────

test('pickup: listed hotel with roomNumber → pickup:true + Place id + Room desc', () => {
  const out = buildBokunPayload(
    fixture({
      pickupPlaceId: 12345,
      roomNumber: '407',
    }),
  )
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.pickup, true)
  assert.equal(ab.pickupPlaceId, 12345)
  assert.deepEqual(ab.pickupAnswers, [
    { questionId: 'pickupPlaceDescription', values: ['Room 407'] },
  ])
})

test('pickup: listed hotel without roomNumber → fallback "Hotel pickup"', () => {
  const out = buildBokunPayload(fixture({ pickupPlaceId: 12345 }))
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.pickup, true)
  assert.equal(ab.pickupPlaceId, 12345)
  assert.deepEqual(ab.pickupAnswers, [
    { questionId: 'pickupPlaceDescription', values: ['Hotel pickup'] },
  ])
})

test('pickup: custom address with coords → no placeId, address+coords in description', () => {
  const out = buildBokunPayload(
    fixture({
      customPickupAddress: '123 Calle Sol, San Juan',
      customPickupLat: 18.46512,
      customPickupLon: -66.10557,
    }),
  )
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.pickup, true)
  assert.equal(ab.pickupPlaceId, undefined, 'no placeId for custom address')
  assert.equal(ab.pickupAnswers?.length, 1)
  const desc = ab.pickupAnswers?.[0]?.values?.[0] ?? ''
  assert.match(desc, /123 Calle Sol/)
  assert.match(desc, /18\.46512/)
  assert.match(desc, /-66\.10557/)
})

test('pickup: custom address without coords → just address', () => {
  const out = buildBokunPayload(
    fixture({ customPickupAddress: 'San Juan downtown' }),
  )
  const ab = out.directBooking.activityBookings[0]
  assert.deepEqual(ab.pickupAnswers, [
    { questionId: 'pickupPlaceDescription', values: ['San Juan downtown'] },
  ])
})

test('no pickup: emits neither pickup keys nor pickupAnswers', () => {
  const out = buildBokunPayload(fixture())
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.pickup, undefined)
  assert.equal(ab.pickupPlaceId, undefined)
  assert.equal(ab.pickupAnswers, undefined)
})

// ─── activity questions answers ────────────────────────────────────────────

test('answers: Record<id,string> → activityBookings[0].answers AnswerDto[]', () => {
  const out = buildBokunPayload(
    fixture({
      answers: { 999: 'Vegetarian', 1001: 'Birthday' },
    }),
  )
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.answers?.length, 2)
  const ids = ab.answers?.map(a => a.questionId).sort()
  assert.deepEqual(ids, ['1001', '999'])
})

test('answers: empty/undefined values are filtered out', () => {
  const out = buildBokunPayload(
    fixture({
      answers: { 999: '', 1001: 'Real value' } as Record<number, string>,
    }),
  )
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.answers?.length, 1)
  assert.equal(ab.answers?.[0].questionId, '1001')
})

test('answers: omitted entirely when empty input', () => {
  const out = buildBokunPayload(fixture())
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.answers, undefined)
})

// ─── specialRequests → note ────────────────────────────────────────────────

test('specialRequests: maps to activityBooking.note', () => {
  const out = buildBokunPayload(
    fixture({ specialRequests: 'Wedding anniversary, please celebrate!' }),
  )
  const ab = out.directBooking.activityBookings[0]
  assert.equal(ab.note, 'Wedding anniversary, please celebrate!')
})

test('specialRequests: omitted when empty', () => {
  const out = buildBokunPayload(fixture())
  assert.equal(out.directBooking.activityBookings[0].note, undefined)
})

test('booking source: appends the classified source without dropping existing notes', () => {
  const existing =
    'Wedding anniversary, please celebrate!\nsrc=google med=cpc cmp=rainforest gclid=yes'
  const out = buildBokunPayload(
    fixture({
      specialRequests: existing,
      bookingSource: {
        trafficClass: 'AI',
        aiSource: 'chatgpt.com',
        landingPage: '/el-yunque-tour-for-cruise-passengers',
        heardVia: 'ChatGPT',
      },
    }),
  )
  assert.equal(
    out.directBooking.activityBookings[0].note,
    `${existing}\nSource: AI \u2013 chatgpt.com | Landing: /el-yunque-tour-for-cruise-passengers | Heard via: ChatGPT`,
  )
})

test('booking source: note is the source line when the guest left no request', () => {
  const out = buildBokunPayload(
    fixture({
      bookingSource: {
        trafficClass: 'Google organic',
        landingPage: '/en/tours/el-yunque',
      },
    }),
  )
  assert.equal(
    out.directBooking.activityBookings[0].note,
    'Source: Google organic | Landing: /en/tours/el-yunque',
  )
})

test('booking source: heard-via alone is still sent, unknown values are dropped', () => {
  const heard = buildBokunPayload(
    fixture({ bookingSource: { heardVia: 'TripAdvisor' } }),
  )
  assert.equal(heard.directBooking.activityBookings[0].note, 'Heard via: TripAdvisor')

  const unknown = buildBokunPayload(
    fixture({
      specialRequests: 'Keep me',
      bookingSource: { trafficClass: 'Social', heardVia: '<script>', landingPage: '/fr' },
    }),
  )
  assert.equal(unknown.directBooking.activityBookings[0].note, 'Keep me\nSource: Social | Landing: /fr')
})

test('booking source: does not duplicate a note that already ends with the source line', () => {
  const line = 'Source: Direct | Landing: /en'
  const out = buildBokunPayload(
    fixture({
      specialRequests: `Window seat\n${line}`,
      bookingSource: { trafficClass: 'Direct', landingPage: '/en' },
    }),
  )
  assert.equal(out.directBooking.activityBookings[0].note, `Window seat\n${line}`)
})

test('booking source: options request carries the same note as submit', () => {
  const input = fixture({
    specialRequests: 'Anniversary',
    bookingSource: {
      trafficClass: 'AI',
      aiSource: 'perplexity.ai',
      landingPage: '/tours/el-yunque',
      heardVia: 'Perplexity',
    },
  })
  const opts = buildBokunOptionsRequest(input)
  const submit = buildBokunPayload(input, 'uti-x')
  assert.equal(opts.activityBookings[0].note, submit.directBooking.activityBookings[0].note)
  assert.match(opts.activityBookings[0].note ?? '', /^Anniversary\nSource: AI \u2013 perplexity\.ai \|/)
})

// ─── promoCode ─────────────────────────────────────────────────────────────

test('promoCode: lives in directBooking.promoCode (NOT root)', () => {
  const out = buildBokunPayload(fixture({ promoCode: 'SUMMER10' }))
  assert.equal(out.directBooking.promoCode, 'SUMMER10')
  assert.equal(
    (out as Record<string, unknown>).promoCode,
    undefined,
    'must not leak to root (anti-regression)',
  )
})

test('promoCode: trimmed', () => {
  const out = buildBokunPayload(fixture({ promoCode: '  SUMMER10  ' }))
  assert.equal(out.directBooking.promoCode, 'SUMMER10')
})

test('promoCode: omitted when blank/whitespace', () => {
  const a = buildBokunPayload(fixture({ promoCode: '' }))
  const b = buildBokunPayload(fixture({ promoCode: '   ' }))
  assert.equal(a.directBooking.promoCode, undefined)
  assert.equal(b.directBooking.promoCode, undefined)
})

// ─── uti propagation ───────────────────────────────────────────────────────

test('uti: omitted when not provided', () => {
  const out = buildBokunPayload(fixture())
  assert.equal(out.uti, undefined)
})

test('uti: included at root when provided', () => {
  const out = buildBokunPayload(fixture(), 'b9fa3369-6326-4b9e-a6cf-acbbdf4cd898')
  assert.equal(out.uti, 'b9fa3369-6326-4b9e-a6cf-acbbdf4cd898')
})

// ─── buildBokunOptionsRequest (BookingRequest body for /options) ───────────

test('options request: shape matches directBooking sub-object', () => {
  const input = fixture({
    pickupPlaceId: 12345,
    roomNumber: '407',
    answers: { 999: 'X' },
    promoCode: 'CODE',
    specialRequests: 'note',
  })
  // The /options endpoint expects exactly the BookingRequest portion —
  // no payment fields, no top-level wrapper. By construction it matches
  // the directBooking sub-object of the submit payload.
  const opts = buildBokunOptionsRequest(input)
  const submit = buildBokunPayload(input, 'uti-x')
  assert.deepEqual(opts, submit.directBooking)
})

test('options request: contains mainContactDetails AnswerDto[] + activityBookings[]', () => {
  const opts = buildBokunOptionsRequest(fixture())
  assert.ok(Array.isArray(opts.mainContactDetails))
  assert.ok(Array.isArray(opts.activityBookings))
  assert.equal(opts.activityBookings.length, 1)
})

// ─── extractStripeUti (defensive parser) ───────────────────────────────────

test('extractStripeUti: finds uti from Stripe TOKEN provider', () => {
  const resp = {
    options: [
      {
        type: 'CUSTOMER_FULL_PAYMENT',
        paymentMethods: {
          paymentProviders: [
            {
              title: 'Stripe',
              providerId: 'STRIPE_TOKEN',
              providerType: 'TOKEN',
              uti: 'b9fa3369-6326-4b9e-a6cf-acbbdf4cd898',
            },
          ],
        },
      },
    ],
  }
  assert.equal(extractStripeUti(resp), 'b9fa3369-6326-4b9e-a6cf-acbbdf4cd898')
})

test('extractStripeUti: returns null for empty/invalid input', () => {
  assert.equal(extractStripeUti(null), null)
  assert.equal(extractStripeUti(undefined), null)
  assert.equal(extractStripeUti({}), null)
  assert.equal(extractStripeUti({ options: [] }), null)
  assert.equal(extractStripeUti({ options: 'not-an-array' }), null)
})

test('extractStripeUti: returns null when no Stripe provider present', () => {
  const resp = {
    options: [
      {
        type: 'CUSTOMER_FULL_PAYMENT',
        paymentMethods: {
          paymentProviders: [
            { providerId: 'PAYPAL', providerType: 'REDIRECT', uti: 'pp-1' },
          ],
        },
      },
    ],
  }
  assert.equal(extractStripeUti(resp), null)
})

test('extractStripeUti: skips Stripe entries with empty uti', () => {
  const resp = {
    options: [
      {
        paymentMethods: {
          paymentProviders: [
            { providerId: 'STRIPE_TOKEN', providerType: 'TOKEN', uti: '' },
          ],
        },
      },
    ],
  }
  assert.equal(extractStripeUti(resp), null)
})

// ─── extractMainContactQuestions ───────────────────────────────────────────

test('extractMainContactQuestions: parses Bokun /options response', () => {
  const resp = {
    questions: {
      mainContactDetails: [
        {
          questionId: 'title',
          required: true,
          selectFromOptions: true,
          answerOptions: [
            { value: 'MR', label: 'Mr' },
            { value: 'MRS', label: 'Mrs' },
            { value: 'MISS', label: 'Miss' },
          ],
        },
        {
          questionId: 'firstName',
          required: true,
          selectFromOptions: false,
          answerOptions: [],
        },
      ],
    },
  }
  const qs = extractMainContactQuestions(resp)
  assert.equal(qs.length, 2)
  const title = qs.find(q => q.questionId === 'title')
  assert.deepEqual(title?.answerOptions, ['MR', 'MRS', 'MISS'])
  assert.equal(title?.required, true)
  assert.equal(title?.selectFromOptions, true)
})

test('extractMainContactQuestions: empty/invalid input → []', () => {
  assert.deepEqual(extractMainContactQuestions(null), [])
  assert.deepEqual(extractMainContactQuestions({}), [])
  assert.deepEqual(extractMainContactQuestions({ questions: {} }), [])
  assert.deepEqual(
    extractMainContactQuestions({ questions: { mainContactDetails: 'no' } }),
    [],
  )
})

// ─── coerceMainContactDetails (the actual title='MX' fix) ──────────────────

const TITLE_QUESTIONS: MainContactQuestion[] = [
  {
    questionId: 'title',
    required: true,
    selectFromOptions: true,
    answerOptions: ['MR', 'MRS', 'MISS'],
  },
  {
    questionId: 'firstName',
    required: true,
    selectFromOptions: false,
    answerOptions: [],
  },
]

test('coerce: client title="MX" gets replaced with first valid option (MR)', () => {
  const initial = buildBokunPayload(
    fixture({
      mainContactDetails: {
        title: 'MX',
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.c',
      },
    }),
    'uti-x',
  )
  const out = coerceMainContactDetails(initial, TITLE_QUESTIONS)
  const title = out.directBooking.mainContactDetails.find(
    a => a.questionId === 'title',
  )
  assert.deepEqual(title?.values, ['MR'])
})

test('coerce: client title="MR" (already valid) stays unchanged', () => {
  const initial = buildBokunPayload(
    fixture({
      mainContactDetails: {
        title: 'MR',
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.c',
      },
    }),
    'uti-x',
  )
  const out = coerceMainContactDetails(initial, TITLE_QUESTIONS)
  const title = out.directBooking.mainContactDetails.find(
    a => a.questionId === 'title',
  )
  assert.deepEqual(title?.values, ['MR'])
})

test('coerce: missing required select-from-options answer is added', () => {
  const initial = buildBokunPayload(fixture(), 'uti-x') // no title
  const out = coerceMainContactDetails(initial, TITLE_QUESTIONS)
  const title = out.directBooking.mainContactDetails.find(
    a => a.questionId === 'title',
  )
  assert.deepEqual(title?.values, ['MR'])
})

test('coerce: free-text answers (firstName, email) are passed through', () => {
  const initial = buildBokunPayload(
    fixture({
      mainContactDetails: {
        firstName: 'CustomName',
        lastName: 'Lastname',
        email: 'x@y.z',
      },
    }),
    'uti-x',
  )
  const out = coerceMainContactDetails(initial, TITLE_QUESTIONS)
  const fn = out.directBooking.mainContactDetails.find(
    a => a.questionId === 'firstName',
  )
  assert.deepEqual(fn?.values, ['CustomName'])
})

test('coerce: empty questions list → payload unchanged (passthrough)', () => {
  const initial = buildBokunPayload(
    fixture({
      mainContactDetails: {
        title: 'MX',
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.c',
      },
    }),
    'uti-x',
  )
  const out = coerceMainContactDetails(initial, [])
  assert.deepEqual(out, initial, 'no questions → no changes')
})

test('coerce: optional missing select-from-options answers are NOT added', () => {
  const optional: MainContactQuestion[] = [
    {
      questionId: 'gender',
      required: false,
      selectFromOptions: true,
      answerOptions: ['M', 'F', 'X'],
    },
  ]
  const initial = buildBokunPayload(fixture(), 'uti-x') // no gender
  const out = coerceMainContactDetails(initial, optional)
  const gender = out.directBooking.mainContactDetails.find(
    a => a.questionId === 'gender',
  )
  assert.equal(gender, undefined)
})

test('coerce: returns a NEW payload (no mutation)', () => {
  const initial = buildBokunPayload(
    fixture({
      mainContactDetails: {
        title: 'MX',
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.c',
      },
    }),
    'uti-x',
  )
  const before = JSON.stringify(initial)
  coerceMainContactDetails(initial, TITLE_QUESTIONS)
  assert.equal(JSON.stringify(initial), before, 'input must not be mutated')
})

// ─── formatCheckoutErrorMessage (UI error surfacing) ───────────────────────

test('formatError: null/undefined detail → base unchanged', () => {
  assert.equal(
    formatCheckoutErrorMessage('Bokun upstream error', null),
    'Bokun upstream error',
  )
  assert.equal(
    formatCheckoutErrorMessage('Bokun upstream error', undefined),
    'Bokun upstream error',
  )
})

test('formatError: detail string → appended', () => {
  assert.equal(
    formatCheckoutErrorMessage('Bokun upstream error', 'Card declined'),
    'Bokun upstream error — Card declined',
  )
})

test('formatError: detail.message → appended', () => {
  assert.equal(
    formatCheckoutErrorMessage('Bokun upstream error', { message: 'Invalid token id: tok_x' }),
    'Bokun upstream error — Invalid token id: tok_x',
  )
})

test('formatError: strips "Error occurred:" prefix + Java FQN', () => {
  // Real shape returned by Bokun (verified live against api.bokun.is)
  const detail = {
    message: 'Error occurred: msclients.payments.PaymentException - Invalid token id: tok_x',
  }
  assert.equal(
    formatCheckoutErrorMessage('Bokun upstream error', detail),
    'Bokun upstream error — Invalid token id: tok_x',
  )
})

test('formatError: handles InvalidAnswersException pattern', () => {
  const detail = {
    message:
      'Error occurred: is.bokun.dtos.questions.validation.InvalidAnswersException - Invalid or missing answers',
  }
  assert.equal(
    formatCheckoutErrorMessage('Bokun upstream error', detail),
    'Bokun upstream error — Invalid or missing answers',
  )
})

test('formatError: detail.error fallback (alt server shape)', () => {
  assert.equal(
    formatCheckoutErrorMessage('Server error', { error: 'rate limited' }),
    'Server error — rate limited',
  )
})

test('formatError: empty/non-string detail fields → base unchanged', () => {
  assert.equal(formatCheckoutErrorMessage('base', { message: '' }), 'base')
  assert.equal(formatCheckoutErrorMessage('base', { message: '   ' }), 'base')
  assert.equal(formatCheckoutErrorMessage('base', { message: 42 }), 'base')
  assert.equal(formatCheckoutErrorMessage('base', { foo: 'bar' }), 'base')
})

test('formatError: arrays and primitives are ignored (defensive)', () => {
  assert.equal(formatCheckoutErrorMessage('base', []), 'base')
  assert.equal(formatCheckoutErrorMessage('base', 42), 'base')
  assert.equal(formatCheckoutErrorMessage('base', true), 'base')
})

// ─── Determinism ───────────────────────────────────────────────────────────

test('pure function: same input → identical output', () => {
  const input = fixture({
    pickupPlaceId: 12345,
    roomNumber: '407',
    answers: { 999: 'X' },
    promoCode: 'CODE',
    specialRequests: 'note',
  })
  assert.deepEqual(buildBokunPayload(input), buildBokunPayload(input))
  assert.deepEqual(buildBokunPayload(input, 'u'), buildBokunPayload(input, 'u'))
  assert.deepEqual(
    buildBokunOptionsRequest(input),
    buildBokunOptionsRequest(input),
  )
})

// ─── buildSubmitLogContext — Fix 5 (debug observability) ───────────────────

test('buildSubmitLogContext: extracts identification fields from payload', () => {
  const payload = fixture()
  const bokun = buildBokunPayload(payload, 'uti-test-123')
  const ctx = buildSubmitLogContext(
    payload,
    bokun,
    { status: 400, detail: { message: 'x' } },
    { optionsMs: 250, submitMs: 800 },
  )
  assert.equal(ctx.productId, 448405)
  assert.equal(ctx.startTimeId, 1850341)
  assert.equal(ctx.rateId, 918982)
  assert.equal(ctx.date, '2026-04-28')
  assert.equal(ctx.paxCount, 2)
})

test('buildSubmitLogContext: lists mainContact questionIds (not values, no PII)', () => {
  const payload = fixture({
    mainContactDetails: {
      firstName: 'Alice',
      lastName: 'Smith',
      email: 'alice@private.example',
      // Casa Venturas published phone (already public in CLAUDE.md and
      // siteConfig). libphonenumber-js rejects "555" Hollywood fakes
      // via isValid(), which would drop phoneNumber from the answers
      // list and silently break this PII-shape assertion.
      phone: '+17874178721',
    },
  })
  const bokun = buildBokunPayload(payload, 'uti')
  const ctx = buildSubmitLogContext(
    payload,
    bokun,
    { status: 400, detail: null },
    { optionsMs: 0, submitMs: 0 },
  )
  assert.deepEqual(
    [...ctx.mainContactQuestionIds].sort(),
    ['email', 'firstName', 'lastName', 'phoneNumber'],
  )
  // PII anti-leak: no contact value should ever land in the log object
  const serialized = JSON.stringify(ctx)
  assert.ok(!serialized.includes('alice@private.example'), 'no email value')
  assert.ok(!serialized.includes('Alice'), 'no first name value')
  assert.ok(!serialized.includes('Smith'), 'no last name value')
  assert.ok(!serialized.includes('+17874178721'), 'no phone value')
})

test('buildSubmitLogContext: answersKeys empty when answers undefined', () => {
  const payload = fixture()
  const bokun = buildBokunPayload(payload, 'uti')
  const ctx = buildSubmitLogContext(
    payload,
    bokun,
    { status: 400, detail: null },
    { optionsMs: 0, submitMs: 0 },
  )
  assert.deepEqual(ctx.answersKeys, [])
})

test('buildSubmitLogContext: answersKeys lists ids only (not values)', () => {
  const payload = fixture({
    answers: { '12345': 'reponse confidentielle A', '67890': 'autre B' },
  })
  const bokun = buildBokunPayload(payload, 'uti')
  const ctx = buildSubmitLogContext(
    payload,
    bokun,
    { status: 400, detail: null },
    { optionsMs: 0, submitMs: 0 },
  )
  assert.deepEqual([...ctx.answersKeys].sort(), ['12345', '67890'])
  const serialized = JSON.stringify(ctx)
  assert.ok(!serialized.includes('reponse confidentielle A'), 'no answer value')
  assert.ok(!serialized.includes('autre B'), 'no answer value')
})

test('buildSubmitLogContext: hasUti reflects bokunRequest.uti presence', () => {
  const payload = fixture()
  const withUti = buildBokunPayload(payload, 'uti-xyz')
  const noUti = buildBokunPayload(payload)
  const ctxWith = buildSubmitLogContext(
    payload,
    withUti,
    { status: 400, detail: null },
    { optionsMs: 0, submitMs: 0 },
  )
  const ctxWithout = buildSubmitLogContext(
    payload,
    noUti,
    { status: 400, detail: null },
    { optionsMs: 0, submitMs: 0 },
  )
  assert.equal(ctxWith.hasUti, true)
  assert.equal(ctxWithout.hasUti, false)
})

test('buildSubmitLogContext: timing + upstream forwarded verbatim', () => {
  const payload = fixture()
  const bokun = buildBokunPayload(payload, 'uti')
  const detail = { message: 'Invalid answers', path: '/mainContactDetails/3' }
  const ctx = buildSubmitLogContext(
    payload,
    bokun,
    { status: 400, detail },
    { optionsMs: 1234, submitMs: 5678 },
  )
  assert.equal(ctx.optionsMs, 1234)
  assert.equal(ctx.submitMs, 5678)
  assert.equal(ctx.upstreamStatus, 400)
  assert.deepEqual(ctx.detail, detail)
})

// ─── normalizePhoneE164 — Bokun phone format requirement ──────────────────

test('normalizePhoneE164: strips spaces, parens, dashes', () => {
  // The bug we hit live (2026-04-26): Bokun rejects "+1 787 417 8721"
  // with `INVALID /mainContactDetails/4 phoneNumber - Not a valid phone number`.
  assert.equal(normalizePhoneE164('+1 787 417 8721'), '+17874178721')
  assert.equal(normalizePhoneE164('(787) 417-8721'), '+17874178721')
  assert.equal(normalizePhoneE164('+1-787-417-8721'), '+17874178721')
})

test('normalizePhoneE164: preserves already-clean E.164', () => {
  assert.equal(normalizePhoneE164('+17874178721'), '+17874178721')
  assert.equal(normalizePhoneE164('+33612345678'), '+33612345678')
})

test('normalizePhoneE164: bare 10-digit US/PR gets +1 prefix', () => {
  assert.equal(normalizePhoneE164('7874178721'), '+17874178721')
})

test('normalizePhoneE164: leading 00 (international) becomes +', () => {
  assert.equal(normalizePhoneE164('0033612345678'), '+33612345678')
})

test('normalizePhoneE164: empty string returns empty string', () => {
  assert.equal(normalizePhoneE164(''), '')
  assert.equal(normalizePhoneE164('   '), '')
})

// ─── normalizePhoneE164 — locale-aware national formats (D-031, audit 2026-05-26)
// The previous version assumed every 10-digit number was US (the "marché
// initial" hypothesis from when Casa Venturas only served Puerto Rico).
// Tri-locale expansion (D-018) broke that hypothesis for FR/ES customers:
// "06 75 81 61 69" became "+10675816169" (US fantasy), Bokun rejected
// with "Invalid or missing answers for the booking" (Coach Eli incident).
// Audit ran the function on 14 international inputs: 8 in bug across
// FR/ES/IT/UK/DE/BE. Fix scope here: FR + ES (markets actively served
// via /fr/ and /es/). Others fall through to the default US branch and
// require explicit E.164 (`+39`, `+44`, …) until tri-locale expands.

test('normalizePhoneE164 FR: mobile national 06... and 07... → +336.../+337...', () => {
  // The Eli incident input — direct reproduction.
  assert.equal(normalizePhoneE164('06 75 81 61 69', 'fr'), '+33675816169')
  assert.equal(normalizePhoneE164('0675816169', 'fr'), '+33675816169')
  // 07 5X is the mobile prefix range actually allocated by ARCEP.
  // (07 1X-4X were not historically allocated to mobile — libphonenumber-js
  // catches this and would reject as invalid, which is the right behaviour.)
  assert.equal(normalizePhoneE164('07 56 12 34 56', 'fr'), '+33756123456')
})

test('normalizePhoneE164 FR: fixed line 01...09 → +331..339', () => {
  // FR landline keeps the same 10-digit-with-leading-0 shape.
  assert.equal(normalizePhoneE164('01 42 65 12 34', 'fr'), '+33142651234')
  assert.equal(normalizePhoneE164('04 91 23 45 67', 'fr'), '+33491234567')
  assert.equal(normalizePhoneE164('09 70 80 90 00', 'fr'), '+33970809000')
})

test('normalizePhoneE164 FR: explicit +33 preserved unchanged', () => {
  // Already E.164 — locale shouldn't double-process.
  assert.equal(normalizePhoneE164('+33 6 75 81 61 69', 'fr'), '+33675816169')
  assert.equal(normalizePhoneE164('+33675816169', 'fr'), '+33675816169')
})

test('normalizePhoneE164 FR: international 00-prefix preserved', () => {
  // 00 → + branch fires before locale rules.
  assert.equal(normalizePhoneE164('0033 6 75 81 61 69', 'fr'), '+33675816169')
})

test('normalizePhoneE164 ES: mobile 9-digit → +34...', () => {
  // ES mobile (6/7) and fixed (9) numbers are 9 digits without
  // a leading 0, unlike FR.
  assert.equal(normalizePhoneE164('675 81 61 69', 'es'), '+34675816169')
  assert.equal(normalizePhoneE164('675816169', 'es'), '+34675816169')
  assert.equal(normalizePhoneE164('912 345 678', 'es'), '+34912345678')
})

test('normalizePhoneE164 ES: explicit +34 preserved unchanged', () => {
  assert.equal(normalizePhoneE164('+34 675 81 61 69', 'es'), '+34675816169')
  assert.equal(normalizePhoneE164('+34675816169', 'es'), '+34675816169')
})

test('normalizePhoneE164: defaultCountry omitted falls back to US (backward compat)', () => {
  // Existing US/PR callers that don't pass defaultCountry keep working
  // exactly as before — the regression net for the 5 pre-existing tests.
  assert.equal(normalizePhoneE164('7874178721'), '+17874178721')
  assert.equal(normalizePhoneE164('7874178721', 'us'), '+17874178721')
  assert.equal(normalizePhoneE164('+1 787 417 8721', 'us'), '+17874178721')
})

test('normalizePhoneE164 FR: 10-digit without leading 0 is rejected (no silent +1 fallback)', () => {
  // libphonenumber-js is strict: "7874178721" with defaultCountry='fr' is
  // NOT a valid FR number (no leading 0), so it returns invalid → empty
  // string. This is STRICTER and CORRECTER than the legacy hand-rolled
  // logic, which silently prefixed +1 (US fantasy → Bokun rejection, the
  // exact bug D-031 fixes). Users who want a US number must type "+1 …"
  // explicitly when on /fr/.
  assert.equal(normalizePhoneE164('7874178721', 'fr'), '')
})

// ─── Extension multi-pays via libphonenumber-js — preuve de couverture
// Le bug D-031 ne touchait pas que FR/ES : audit [HYP-1] a montré que
// IT/UK/DE/BE étaient aussi cassés (8/14 cas). libphonenumber-js fix
// les 4 d'un coup. Tests ci-dessous prouvent l'extension de couverture.

test('normalizePhoneE164 IT: mobile national → +39...', () => {
  // IT mobile preffix 3XX, 10 digits, no leading 0.
  assert.equal(normalizePhoneE164('366 1234 567', 'it'), '+393661234567')
})

test('normalizePhoneE164 GB: mobile national 07911... → +447...', () => {
  // UK mobile 07xxx, 11 digits with leading 0. E.164: drop the 0.
  assert.equal(normalizePhoneE164('07911 123456', 'gb'), '+447911123456')
})

test('normalizePhoneE164 DE: mobile national 0151... → +4915...', () => {
  // DE mobile 015X, 11 digits with leading 0.
  assert.equal(normalizePhoneE164('0151 12345678', 'de'), '+4915112345678')
})

test('normalizePhoneE164 BE: mobile national 0470... → +32470...', () => {
  // BE mobile 04XX, 10 digits with leading 0.
  assert.equal(normalizePhoneE164('0470 12 34 56', 'be'), '+32470123456')
})

test('mainContactDetails: phone is normalised to E.164 when shipped', () => {
  // Integration: end-to-end that the formatted UI input becomes
  // what Bokun expects in the payload.
  const out = buildBokunPayload(
    fixture({
      mainContactDetails: {
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        phone: '+1 787 417 8721',
      },
    }),
  )
  const phone = out.directBooking.mainContactDetails.find(
    a => a.questionId === 'phoneNumber',
  )
  assert.deepEqual(phone?.values, ['+17874178721'])
})

test('buildSubmitLogContext: paymentToken never appears in log', () => {
  const payload = fixture({ paymentToken: { token: 'tok_secret_xyz_42' } })
  const bokun = buildBokunPayload(payload, 'uti')
  const ctx = buildSubmitLogContext(
    payload,
    bokun,
    { status: 400, detail: null },
    { optionsMs: 0, submitMs: 0 },
  )
  const serialized = JSON.stringify(ctx)
  assert.ok(
    !serialized.includes('tok_secret_xyz_42'),
    'payment token must never be logged',
  )
})

// ─── extractClientSafeDetail (P1-4 — scrub upstream Bokun detail leak) ────
//
// The /api/bokun/checkout/submit route used to return `detail: <raw Bokun
// envelope>` to the client on upstream failure. Bokun envelopes can include
// Java class names, account-level hints, partial payload echoes — a finger-
// printing channel for an attacker probing checkout. This helper extracts
// only the user-actionable message and drops everything else, so the UI
// keeps its "Card declined" UX while the client never sees the rest.

test('extractClientSafeDetail: null / undefined → undefined', () => {
  assert.equal(extractClientSafeDetail(null), undefined)
  assert.equal(extractClientSafeDetail(undefined), undefined)
})

test('extractClientSafeDetail: empty object → undefined (no message field)', () => {
  assert.equal(extractClientSafeDetail({}), undefined)
})

test('extractClientSafeDetail: whitespace-only message → undefined', () => {
  assert.equal(extractClientSafeDetail({ message: '   ' }), undefined)
})

test('extractClientSafeDetail: string detail → { message: string }', () => {
  assert.deepEqual(
    extractClientSafeDetail('Card declined'),
    { message: 'Card declined' },
  )
})

test('extractClientSafeDetail: { message } passthrough', () => {
  assert.deepEqual(
    extractClientSafeDetail({ message: 'Invalid token' }),
    { message: 'Invalid token' },
  )
})

test('extractClientSafeDetail: strips Java FQN noise from message', () => {
  assert.deepEqual(
    extractClientSafeDetail({
      message: 'msclients.payments.PaymentException - Card declined by issuer',
    }),
    { message: 'Card declined by issuer' },
  )
})

test('extractClientSafeDetail: strips "Error occurred:" prefix', () => {
  assert.deepEqual(
    extractClientSafeDetail({ message: 'Error occurred: Invalid date' }),
    { message: 'Invalid date' },
  )
})

test('extractClientSafeDetail: SECURITY — drops every field except message', () => {
  // This is the actual security fix : Bokun envelope contains many fields
  // (accountId, internal stack trace, partial payload echo, etc.). Only
  // `message` reaches the client.
  const bokunEnvelope = {
    message: 'Card declined',
    accountId: 'sensitive-internal-id',
    errorClass: 'msclients.payments.PaymentException',
    stackTrace: ['at com.bokun.foo(Foo.java:42)', 'at com.bokun.bar(Bar.java:99)'],
    requestPayload: { secretInternalKey: 'leak-me-please' },
    partialResponse: { customerEmail: 'other-customer@example.com' },
  }
  const result = extractClientSafeDetail(bokunEnvelope)
  assert.deepEqual(result, { message: 'Card declined' })
  // Defensive: the returned object MUST NOT contain any other key.
  assert.deepEqual(Object.keys(result ?? {}), ['message'])
})

test('extractClientSafeDetail: array detail → undefined (unknown shape)', () => {
  assert.equal(extractClientSafeDetail([{ message: 'x' }]), undefined)
})

test('extractClientSafeDetail: numeric / boolean detail → undefined', () => {
  assert.equal(extractClientSafeDetail(42), undefined)
  assert.equal(extractClientSafeDetail(true), undefined)
})

test('extractClientSafeDetail: idempotent (output can be fed back in)', () => {
  // Important: the route returns the safe detail, then UI passes it back
  // through formatCheckoutErrorMessage which calls readDetailMessage again.
  // The output of extractClientSafeDetail must itself be a valid input.
  const safe = extractClientSafeDetail({
    message: 'msclients.foo.BarException - real reason',
  })
  assert.deepEqual(extractClientSafeDetail(safe), { message: 'real reason' })
})
