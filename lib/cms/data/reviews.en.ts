import type { Review } from '@/lib/types/cms'

/**
 * Customer reviews — static data.
 * Sourced from TripAdvisor; each review links to its canonical TripAdvisor
 * page. When migrating to a headless CMS, replace this array.
 */
export const reviews: Review[] = [
  {
    text: 'Eliu made sure everyone felt safe and included — from our 5-year-old to my senior mom. The rope swing, cliff jump, waterslide — unforgettable.',
    author: 'Verified guest',
    tour: 'El Yunque Tour',
    guide: 'Eliu',
    title: 'El Yunque',
    rating: 5,
    url: 'https://www.tripadvisor.com/ShowUserReviews-g147320-d21156167-r816053718-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  {
    text: 'Juelz and Paul made us feel like family. The cliff jumps, rope swing — I\'ll talk about this trip for a lifetime. Best tour in Puerto Rico.',
    author: 'smithcastel',
    tour: 'El Yunque Tour',
    guide: 'Juelz + Paul',
    title: 'Juelz Is The Best!',
    rating: 5,
    url: 'https://www.tripadvisor.com/ShowUserReviews-g147320-d21156167-r938035224-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  {
    text: "Catherine 'La Taína' — one of the best guides I've ever had anywhere. The rope swing — she did it three times. Spectacular day.",
    author: 'MRicci12',
    tour: 'El Yunque Tour',
    guide: 'Catherine "La Taína"',
    title: 'La Taina is La BEST',
    rating: 5,
    url: 'https://www.tripadvisor.com/ShowUserReviews-g147320-d21156167-r981315597-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  {
    text: 'Small group, 13 people max — we could actually connect with the guide and the jungle. Other tours had big buses. This felt personal.',
    author: 'Verified guest',
    tour: 'Small Group Tour',
    title: '10/10 Experience',
    rating: 5,
    url: 'https://www.tripadvisor.com/ShowUserReviews-g147320-d21156167-r934681345-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  {
    text: 'Justice and Rodriguez were so knowledgeable about the jungle and Puerto Rican culture. Made the hike fun for first-timers.',
    author: 'julierF3212SJ',
    tour: 'El Yunque Tour',
    guide: 'Justice + Rodriguez',
    title: 'Fun El Yunque Experience!',
    rating: 5,
    url: 'https://www.tripadvisor.com/ShowUserReviews-g147320-d21156167-r870333443-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  {
    text: 'Kendra helped our 8-year-old the whole hike, explaining animals and plants. Amazing for all ages. Book this tour.',
    author: 'eeeybakid',
    tour: 'Family Group',
    guide: 'Kendra',
    title: 'Amazing day at El Yunque',
    rating: 5,
    url: 'https://www.tripadvisor.com/ShowUserReviews-g147320-d21156167-r870758643-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  {
    text: 'A cool experience through El Yunque with a knowledgeable guide. The waterslide and cliff jumps are as fun as advertised.',
    author: 'Verified guest',
    tour: 'El Yunque Tour',
    title: 'Cool Experience',
    rating: 5,
    url: 'https://www.tripadvisor.com/ShowUserReviews-g147320-d21156167-r928466547-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  {
    text: 'Absolutely 5 stars. Our guide repped the natives, knew all the locals, worked together to make the day safe and amazing.',
    author: 'Verified guest',
    tour: 'El Yunque Tour',
    title: '5 stars',
    rating: 5,
    url: 'https://www.tripadvisor.com/ShowUserReviews-g147320-d21156167-r939980883-Casa_Venturas-San_Juan_Puerto_Rico.html',
  },
  // Catamaran — sourced verbatim from the catamaran's own TripAdvisor product
  // page (AttractionProductReview d34092341). This product is NOT a Content API
  // "location" (the API returns NotFoundException for it), so these cannot be
  // fetched live — they are transcribed by hand from the public reviews. The
  // "Very Good"/4★ review was intentionally excluded (Review.rating is `5`).
  {
    text: 'Booked a private luxury cat for my friend group and it was awesome. Weather was perfect. We went out to an amazing beach in Vieques, snorkeled, and paddle boarded right to the shore. The whole crew was great, especially our deck hand Marian who was amazing! Highly recommend booking with them.',
    author: 'Hugo s',
    tour: 'Catamaran Vieques',
    guide: 'Marian',
    title: 'Amazing day',
    rating: 5,
    url: 'https://www.tripadvisor.com/AttractionProductReview-g147319-d34092341-Private_Luxury_Sailing_Catamaran_Day_to_Vieques-Puerto_Rico.html',
  },
  {
    text: 'This catamaran trip to Vieques was easily one of the best parts of our Puerto Rico trip. The boat was super comfortable and felt really private, which made the whole experience more relaxing. The ride over was beautiful, and once we got to Vieques, the beach was just stunning — clear water, soft sand, and not crowded at all. It honestly felt like a hidden paradise.',
    author: 'Ines B',
    tour: 'Catamaran Vieques',
    title: 'Amazing day on the water !',
    rating: 5,
    url: 'https://www.tripadvisor.com/AttractionProductReview-g147319-d34092341-Private_Luxury_Sailing_Catamaran_Day_to_Vieques-Puerto_Rico.html',
  },
  {
    text: 'Hugo and Maryann were knowledgeable, accommodating, and overall an amazing pair to enjoy our trip to Vieques. Made an amazing Puerto Rico trip that much more enjoyable and memorable.',
    author: 'James K',
    tour: 'Catamaran Vieques',
    guide: 'Hugo + Maryann',
    title: "Amazing Bachelor's Party",
    rating: 5,
    url: 'https://www.tripadvisor.com/AttractionProductReview-g147319-d34092341-Private_Luxury_Sailing_Catamaran_Day_to_Vieques-Puerto_Rico.html',
  },
  {
    text: "Hugo (Captain) and Maryann were wonderful hosts. Super friendly and gave us some great recommendations for our last night in San Juan. Day well spent in the water and on the boat! Definitely a must do if you're in PR.",
    author: 'Viraj A',
    tour: 'Catamaran Vieques',
    guide: 'Hugo + Maryann',
    title: 'Wonderful Catamaran day!',
    rating: 5,
    url: 'https://www.tripadvisor.com/AttractionProductReview-g147319-d34092341-Private_Luxury_Sailing_Catamaran_Day_to_Vieques-Puerto_Rico.html',
  },
  {
    text: 'We really had fun! A great trip with the family and great captain. Thank you.',
    author: 'Adriana J',
    tour: 'Catamaran Vieques',
    title: 'Great experience',
    rating: 5,
    url: 'https://www.tripadvisor.com/AttractionProductReview-g147319-d34092341-Private_Luxury_Sailing_Catamaran_Day_to_Vieques-Puerto_Rico.html',
  },
]
