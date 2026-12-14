import type { GeoLocaleBundle } from '../../geo/types.ts'

// Copy confirmed by Eli on 5 Dec 2026. Prices stay as the {price} token
// (the characters ${price} in these strings). WhatsApp uses siteConfig.
// The partner address is elie@casaventuras.com. The hotel-pickup
// Recreation.gov answer matches faqs.en.ts ey-reservation-gov.

export const en: GeoLocaleBundle = {
  homeLabel: 'Home',
  faqHeading: 'FAQ',
  pages: [
    {
      slug: 'el-yunque-tour-for-cruise-passengers',
      title: 'El Yunque Tour for Cruise Passengers · Back by 1 PM · Casa Venturas',
      meta: 'El Yunque rainforest tour from the San Juan cruise port. Pickup timed to your ship, small group, back by 1 PM — well before all-aboard. From ${price}.',
      h1: 'El Yunque Rainforest Tour for Cruise Passengers in San Juan',
      eyebrow: 'El Yunque',
      intro: 'Yes — Casa Venturas picks cruise passengers up at the San Juan cruise port, with the pickup time set around your ship\'s arrival, and brings you back by about 1 PM, well before all-aboard. You hike to El Yunque\'s river pools and natural waterslide in a small group of 13 or fewer, with a local bilingual guide.',
      cta: 'tour-whatsapp',
      ctaLabel: 'Book the El Yunque tour',
      sections: [
        {
          kind: 'steps',
          heading: 'How the day works',
          items: [
            'Tell us your ship name and arrival date when you book.',
            'We set your pickup time around your ship\'s docking time. Cruise pickup spot: in front of the Walgreens at 100 Calle Brumbaugh, San Juan, PR 00901 — right across from Pier 3, on the ground floor of Hotel Rumbao, a few steps from the Old San Juan cruise piers. If your ship docks at the Pan American Pier, we pick you up right off the dock and your guide sends you the exact spot.',
            'Guided hike in El Yunque National Forest to river pools, a natural waterslide and a rope swing (4–5 hours in total).',
            'Drop-off back at the cruise port by about 1 PM.',
          ],
        },
        {
          kind: 'bullets',
          heading: 'Why cruise passengers choose this tour',
          items: [
            'Back by about 1 PM: time to spare before all-aboard.',
            'Small group (13 guests max), so no waiting for a big bus to fill up.',
            'Licensed by the Puerto Rico Tourism Company for tourist ground transportation.',
            'Rated 5.0 on Tripadvisor (1,458 reviews) and 4.8 on Viator (3,081 reviews).',
          ],
        },
        {
          kind: 'prose',
          heading: 'What to bring',
          body: 'Swimsuit under your clothes, water shoes or sneakers that can get wet, towel, sunscreen, a dry bag for your phone, and your cruise card/ID.',
          link: {
            href: '/guides/puerto-rico-tour-passport-requirements',
            label: 'Do I need a passport? See our guide',
          },
        },
      ],
      faqs: [
        {
          id: 'cruise-on-time',
          question: 'Will I be back in time for my ship?',
          answer: 'Yes. We plan the day around your ship\'s schedule and are back at the port by about 1 PM.',
        },
        {
          id: 'cruise-pickup',
          question: 'Where do you pick up cruise passengers?',
          answer: 'In front of the Walgreens at 100 Calle Brumbaugh (across from Pier 3, ground floor of Hotel Rumbao), a few steps from the Old San Juan cruise piers. We confirm your pickup time by WhatsApp before your cruise. If your ship docks at the Pan American Pier, we pick you up right off the dock; your guide tells you the exact spot by WhatsApp.',
        },
        {
          id: 'cruise-late',
          question: 'What if my ship arrives late or skips San Juan?',
          answer: 'If your ship does not dock in San Juan, you get a full refund. If it arrives late, message us on WhatsApp and we adjust your pickup time.',
        },
        {
          id: 'cruise-duration',
          question: 'How long is the tour?',
          answer: '4–5 hours including transport.',
        },
        {
          id: 'cruise-price',
          question: 'How much does it cost?',
          answer: 'From ${price} per person, transport included.',
        },
        {
          id: 'cruise-nonswimmers',
          question: 'Is it suitable for non-swimmers?',
          answer: 'Yes, life jackets are available and the guide adapts the activities.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-with-hotel-pickup-san-juan',
      title: 'El Yunque Tour with Door-to-Door Pickup in San Juan · Casa Venturas',
      meta: 'El Yunque tour with door-to-door pickup at your San Juan hotel or Airbnb — no meeting point to find. Small group, local guide, 4–5 h. From ${price}.',
      h1: 'El Yunque Tour with Door-to-Door Pickup from Your San Juan Hotel or Rental',
      eyebrow: 'El Yunque',
      intro: 'Yes — Casa Venturas picks you up at the door of your hotel, Airbnb or rental anywhere in San Juan and drops you back at the same door, at no extra cost. Unlike tours that ask you to get to a shared meeting point, you don\'t need a taxi, a car, parking or a forest reservation: we drive you to El Yunque National Forest in a licensed tourist van and bring you home after the hike.',
      cta: 'tour',
      ctaLabel: 'Book',
      sections: [
        {
          kind: 'prose',
          heading: 'Pickup area',
          body: 'Hotels and rentals anywhere in San Juan (including Old San Juan, Condado, Ocean Park and Isla Verde), plus Carolina, Río Grande and Luquillo.',
        },
        {
          kind: 'prose',
          heading: 'What\'s included',
          body: 'Hotel pickup and return, local bilingual guide (English/Spanish), entry to El Yunque National Forest, life jackets, air-conditioned transport.',
        },
        {
          kind: 'prose',
          heading: 'Day plan (4–5 hours)',
          body: 'Pickup → drive to El Yunque → guided hike to river pools, natural waterslide and rope swing → return to your hotel.',
        },
      ],
      faqs: [
        {
          id: 'hotel-door',
          question: 'Is pickup really from my door?',
          answer: 'Yes. We come to the door of your hotel, Airbnb or rental in the pickup area — no shared meeting point — and it is included in the tour price.',
        },
        {
          id: 'hotel-meeting',
          question: 'Do I need to get to a meeting point?',
          answer: 'No. Many tours ask you to get to a meeting point; we pick you up and drop you off at your door.',
        },
        {
          id: 'hotel-time',
          question: 'What time is pickup?',
          answer: 'Around 7:00 AM, depending on where you are staying. We confirm your exact time the day before by WhatsApp. Need a different pickup time? Message us for a personalized pickup.',
        },
        {
          id: 'hotel-airbnb',
          question: 'Can you pick up from an Airbnb?',
          answer: 'Yes, if it is in the San Juan pickup area.',
        },
        {
          id: 'hotel-recreation',
          question: 'Do I need to book El Yunque on Recreation.gov?',
          answer: 'No. When you book with us, all park permits and entry fees are included. Solo rental-car visitors have to pre-book their own slot on recreation.gov, but that does not apply to guided tours.',
        },
        {
          id: 'hotel-price',
          question: 'How much is it?',
          answer: 'From ${price} per person, transport included.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-for-kids-and-non-swimmers',
      title: 'El Yunque Tour for Kids and Non-Swimmers · Casa Venturas',
      meta: 'Family-friendly El Yunque rainforest tour: kids from age 2, life jackets for non-swimmers, small groups and local guides. Hotel pickup included.',
      h1: 'El Yunque Rainforest Tour for Families, Kids and Non-Swimmers',
      eyebrow: 'El Yunque',
      intro: 'Yes — children from age 2 can join, and non-swimmers are welcome: we provide US Coast Guard-certified life jackets and the guide adapts the water activities to each person. The hike is moderate, about 45 minutes each way (1.5 miles / 2.4 km round trip).',
      cta: 'tour',
      ctaLabel: 'Book',
      sections: [
        {
          kind: 'bullets',
          heading: 'Good to know for families',
          items: [
            'Minimum age: 2.',
            'Life jackets: USCG-certified, child sizes available.',
            'Trail: moderate, can be muddy and slippery; small kids may need to be carried on some sections.',
            'Nobody has to slide, jump or swim: every activity is optional.',
            'Small group (13 max), so the guide can keep an eye on everyone.',
            'Door-to-door pickup at your hotel or rental — no dragging kids to a meeting point early in the morning.',
            'Guides certified in First Aid and CPR.',
          ],
        },
        {
          kind: 'prose',
          heading: 'What to bring for kids',
          body: 'Water shoes with a back strap (no flip-flops), swimsuit, towel, change of clothes, snacks and water.',
        },
      ],
      faqs: [
        {
          id: 'kids-age',
          question: 'What is the minimum age?',
          answer: '2 years old.',
        },
        {
          id: 'kids-nonswim',
          question: 'Can non-swimmers do the tour?',
          answer: 'Yes, with a life jacket; swimming is optional.',
        },
        {
          id: 'kids-hike',
          question: 'Is the hike hard for children?',
          answer: 'It\'s moderate: about 45 minutes each way on a natural trail.',
        },
        {
          id: 'kids-carseats',
          question: 'Are car seats provided?',
          answer: 'On request, if you ask well in advance. Message us when you book and we\'ll confirm availability.',
        },
        {
          id: 'kids-seniors',
          question: 'Is it OK for seniors?',
          answer: 'Yes for most active seniors; the trail is uneven, so tell us about any mobility limits when booking.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-comparison',
      title: 'El Yunque: Small-Group Tour vs Big Bus vs Driving Yourself · Casa Venturas',
      meta: 'Comparing ways to visit El Yunque from San Juan: small-group tour, large bus tour or self-drive. Group size, pickup, price, timing and what you see.',
      h1: 'Best Way to Visit El Yunque from San Juan: Small Group, Big Bus or Self-Drive?',
      eyebrow: 'El Yunque',
      intro: 'If you want the river pools and natural waterslide without driving, parking or finding a meeting point, a small-group tour with door-to-door pickup is the simplest option; driving yourself is cheapest but you handle access, parking and the trail on your own. Below are the facts side by side so you can choose.',
      cta: 'tour',
      ctaLabel: 'Book the small-group tour',
      sections: [
        {
          kind: 'table',
          columns: ['', 'Casa Venturas small group', 'Large bus tour', 'Drive yourself'],
          rows: [
            ['Group size', '13 max', 'Often larger groups', 'Your group'],
            ['Pickup', 'Door-to-door from your hotel, Airbnb or rental (San Juan area), included', 'Often a shared meeting point — check with the operator', 'No — car rental + parking'],
            ['Guide', 'Local, bilingual', 'Varies', 'None'],
            ['River pools & waterslide', 'Yes', 'Often main viewpoints only', 'If you find the trail'],
            ['Forest access / reservations', 'Handled for you', 'Varies', 'Check Recreation.gov yourself'],
            ['Duration', '4–5 hours', 'Varies', 'Your schedule'],
            ['Price', 'From ${price} per person, transport included', 'Varies', 'Car rental + gas + parking'],
          ],
        },
      ],
      faqs: [
        {
          id: 'compare-drive',
          question: 'Is it better to drive or take a tour to El Yunque?',
          answer: 'Drive if you want full flexibility and are comfortable with mountain roads and parking; take a tour if you want pickup, a guide and the hidden river spots.',
        },
        {
          id: 'compare-duration',
          question: 'How long do you need for El Yunque?',
          answer: 'Plan half a day (4–5 hours) from San Juan.',
        },
        {
          id: 'compare-reservation',
          question: 'Do I need a reservation?',
          answer: 'Not with a tour: just book with us and we handle the rest. If you drive yourself, check Recreation.gov before you go.',
        },
      ],
    },
    {
      slug: 'partners',
      title: 'Partner with Casa Venturas · Hotels, Concierges & Travel Advisors',
      meta: 'Earn commission booking Casa Venturas tours in Puerto Rico: El Yunque small-group tour, private catamaran to Vieques, salsa class. Hotels and agents welcome.',
      h1: 'Partner Program for Hotels, Concierges, Cruise Lines and Travel Advisors',
      eyebrow: 'Partners',
      intro: 'Casa Venturas works with hotels, vacation rentals, concierges, travel advisors, DMCs and cruise partners in Puerto Rico, and pays a commission on every booking you send. Contact elie@casaventuras.com to set up an account.',
      cta: 'partner',
      ctaLabel: 'Email',
      sections: [
        {
          kind: 'bullets',
          heading: 'Why partner with us',
          items: [
            'Commission of around 20% on every booking, negotiable depending on volume.',
            'Small groups (13 max) and local bilingual guides: guests come back happy.',
            'Licensed by the Puerto Rico Tourism Company for tourist ground transportation.',
            '5.0 on Tripadvisor (1,458 reviews) and 4.8 on Viator (3,081 reviews).',
            'Door-to-door pickup at your guests\' hotel or rental anywhere in San Juan (no meeting point), and cruise-port pickup timed to ships.',
            'Live availability and booking through Bókun.',
          ],
        },
        {
          kind: 'prose',
          heading: 'Experiences you can sell',
          body: 'El Yunque small-group tour; private catamaran charter to Vieques (up to 12 guests, from Palmas del Mar, Humacao); sunset salsa class.',
        },
        {
          kind: 'steps',
          heading: 'How it works',
          items: [
            'Email us.',
            'We set up your partner booking channel in Bókun and agree on your rate.',
            'Your guests book through your channel.',
            'Commission paid monthly (payment details agreed with each partner).',
          ],
        },
      ],
      faqs: [
        {
          id: 'partners-commission',
          question: 'What commission do you pay?',
          answer: 'Around 20% per booking, negotiable depending on volume.',
        },
        {
          id: 'partners-booking',
          question: 'How do my guests book?',
          answer: 'Through a dedicated partner booking channel we set up for you in Bókun, with live availability.',
        },
        {
          id: 'partners-paid',
          question: 'When is commission paid?',
          answer: 'Monthly; payment method agreed with each partner.',
        },
        {
          id: 'partners-cruise',
          question: 'Do you work with cruise lines and shore-excursion companies?',
          answer: 'Yes, contact us for group and shore-excursion rates.',
        },
      ],
    },
  ],
}
