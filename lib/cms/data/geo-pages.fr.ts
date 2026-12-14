import type { GeoLocaleBundle } from '../../geo/types.ts'

// Traduction de geo-pages.en.ts. Même structure. Le prix reste le jeton
// {price}. La réponse Recreation.gov est celle de faqs.fr.ts.

export const fr: GeoLocaleBundle = {
  homeLabel: 'Accueil',
  faqHeading: 'Questions fréquentes',
  pages: [
    {
      slug: 'el-yunque-tour-for-cruise-passengers',
      title: 'Excursion El Yunque pour passagers de croisière · Retour vers 13 h · Casa Venturas',
      meta: 'Excursion El Yunque pour croisiéristes au port de San Juan. Selon le navire, petit groupe, retour vers 13 h, avant l\'embarquement. Dès ${price}.',
      h1: 'Excursion dans la forêt El Yunque pour les passagers de croisière à San Juan',
      eyebrow: 'El Yunque',
      intro: 'Oui. Casa Venturas vient chercher les passagers de croisière au port de San Juan, à une heure calée sur l\'arrivée du navire, et vous ramène vers 13 h, bien avant l\'embarquement. Vous marchez jusqu\'aux vasques et au toboggan naturel d\'El Yunque, en petit groupe de 13 personnes ou moins, avec un guide local bilingue.',
      cta: 'tour-whatsapp',
      ctaLabel: 'Réserver l\'excursion El Yunque',
      sections: [
        {
          kind: 'steps',
          heading: 'Comment se passe la journée',
          items: [
            'Indiquez le nom du navire et la date d\'arrivée au moment de réserver.',
            'Nous fixons l\'heure de prise en charge selon l\'accostage. Point de prise en charge croisière : devant le Walgreens au 100 Calle Brumbaugh, San Juan, PR 00901, juste en face du Pier 3, au rez-de-chaussée de l\'Hotel Rumbao, à quelques pas des quais de croisière du Vieux San Juan. Si le navire accoste au Pan American Pier, nous vous prenons sur le quai et votre guide vous envoie l\'endroit exact.',
            'Randonnée guidée dans la forêt nationale d\'El Yunque jusqu\'aux vasques, un toboggan naturel et une liane (4–5 heures au total).',
            'Retour au port de croisière vers 13 h.',
          ],
        },
        {
          kind: 'bullets',
          heading: 'Pourquoi les passagers de croisière choisissent cette excursion',
          items: [
            'Retour vers 13 h : de la marge avant l\'embarquement.',
            'Petit groupe (13 personnes maximum), sans attendre qu\'un grand bus se remplisse.',
            'Licence de la Puerto Rico Tourism Company pour le transport touristique terrestre.',
            '5.0 sur Tripadvisor (1 458 avis) et 4.8 sur Viator (3 081 avis).',
          ],
        },
        {
          kind: 'prose',
          heading: 'Quoi apporter',
          body: 'Maillot sous les vêtements, chaussures d\'eau ou baskets qui peuvent être mouillées, serviette, crème solaire, un sac étanche pour le téléphone, et votre carte de croisière ou pièce d\'identité.',
          link: {
            href: '/fr/guides/puerto-rico-tour-passport-requirements',
            label: 'Avez-vous besoin d\'un passeport ? Consultez notre guide',
          },
        },
      ],
      faqs: [
        {
          id: 'cruise-on-time',
          question: 'Serai-je de retour à temps pour le navire ?',
          answer: 'Oui. Nous organisons la journée selon l\'horaire du navire et nous sommes de retour au port vers 13 h.',
        },
        {
          id: 'cruise-pickup',
          question: 'Où prenez-vous les passagers de croisière ?',
          answer: 'Devant le Walgreens au 100 Calle Brumbaugh (en face du Pier 3, rez-de-chaussée de l\'Hotel Rumbao), à quelques pas des quais de croisière du Vieux San Juan. Nous confirmons l\'heure par WhatsApp avant la croisière. Si le navire accoste au Pan American Pier, nous vous prenons sur le quai ; le guide vous indique l\'endroit exact par WhatsApp.',
        },
        {
          id: 'cruise-late',
          question: 'Et si le navire arrive en retard ou ne fait pas escale à San Juan ?',
          answer: 'Si le navire n\'accoste pas à San Juan, vous êtes remboursé intégralement. S\'il arrive en retard, écrivez-nous sur WhatsApp et nous ajustons l\'heure de prise en charge.',
        },
        {
          id: 'cruise-duration',
          question: 'Combien de temps dure l\'excursion ?',
          answer: '4–5 heures, transport compris.',
        },
        {
          id: 'cruise-price',
          question: 'Combien ça coûte ?',
          answer: 'Dès ${price} par personne, transport compris.',
        },
        {
          id: 'cruise-nonswimmers',
          question: 'Convient-elle aux non-nageurs ?',
          answer: 'Oui. Des gilets de sauvetage sont disponibles et le guide adapte les activités.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-with-hotel-pickup-san-juan',
      title: 'Excursion El Yunque avec prise en charge à votre porte à San Juan · Casa Venturas',
      meta: 'Excursion El Yunque avec prise en charge à votre porte, hôtel ou Airbnb à San Juan, sans point de rendez-vous. Petit groupe, guide, 4–5 h. Dès ${price}.',
      h1: 'Excursion El Yunque avec prise en charge à votre porte, depuis votre hôtel ou location à San Juan',
      eyebrow: 'El Yunque',
      intro: 'Oui. Casa Venturas vient vous chercher à la porte de votre hôtel, Airbnb ou location partout à San Juan et vous ramène à la même porte, sans supplément. Contrairement aux excursions qui demandent un point de rendez-vous, pas besoin de taxi, de voiture, de parking ni de réservation pour la forêt : nous vous conduisons à la forêt nationale d\'El Yunque dans un van touristique licencié et nous vous ramenons chez vous après la randonnée.',
      cta: 'tour',
      ctaLabel: 'Réserver',
      sections: [
        {
          kind: 'prose',
          heading: 'Zone de prise en charge',
          body: 'Hôtels et locations partout à San Juan (y compris le Vieux San Juan, Condado, Ocean Park et Isla Verde), plus Carolina, Río Grande et Luquillo.',
        },
        {
          kind: 'prose',
          heading: 'Ce qui est inclus',
          body: 'Prise en charge et retour à l\'hôtel, guide local bilingue (anglais/espagnol), entrée dans la forêt nationale d\'El Yunque, gilets de sauvetage, transport climatisé.',
        },
        {
          kind: 'prose',
          heading: 'Déroulé (4–5 heures)',
          body: 'Prise en charge → route vers El Yunque → randonnée guidée jusqu\'aux vasques, au toboggan naturel et à la liane → retour à l\'hôtel.',
        },
      ],
      faqs: [
        {
          id: 'hotel-door',
          question: 'La prise en charge se fait-elle vraiment à ma porte ?',
          answer: 'Oui. Nous venons à la porte de votre hôtel, Airbnb ou location dans la zone de prise en charge, sans point de rendez-vous partagé, et c\'est inclus dans le prix.',
        },
        {
          id: 'hotel-meeting',
          question: 'Dois-je me rendre à un point de rendez-vous ?',
          answer: 'Non. Beaucoup d\'excursions demandent un point de rendez-vous ; nous vous prenons et vous déposons à votre porte.',
        },
        {
          id: 'hotel-time',
          question: 'À quelle heure a lieu la prise en charge ?',
          answer: 'Vers 7 h, selon l\'endroit où vous logez. Nous confirmons l\'heure exacte la veille par WhatsApp. Besoin d\'une autre heure ? Écrivez-nous pour une prise en charge personnalisée.',
        },
        {
          id: 'hotel-airbnb',
          question: 'Pouvez-vous passer prendre à un Airbnb ?',
          answer: 'Oui, s\'il se trouve dans la zone de prise en charge de San Juan.',
        },
        {
          id: 'hotel-recreation',
          question: 'Faut-il réserver El Yunque sur Recreation.gov ?',
          answer: 'Non. Lorsque vous réservez avec nous, tous les permis et frais d\'entrée du parc sont inclus. Les visiteurs solo en voiture de location doivent pré-réserver leur créneau sur recreation.gov, mais cela ne s\'applique pas aux tours guidés.',
        },
        {
          id: 'hotel-price',
          question: 'Quel est le prix ?',
          answer: 'Dès ${price} par personne, transport compris.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-for-kids-and-non-swimmers',
      title: 'Excursion El Yunque pour enfants et non-nageurs · Casa Venturas',
      meta: 'Excursion El Yunque en famille : enfants dès 2 ans, gilets pour non-nageurs, petits groupes et guides locaux. Prise en charge hôtel incluse.',
      h1: 'Excursion dans la forêt El Yunque pour les familles, les enfants et les non-nageurs',
      eyebrow: 'El Yunque',
      intro: 'Oui. Les enfants dès 2 ans peuvent venir, et les non-nageurs sont les bienvenus : nous fournissons des gilets de sauvetage certifiés US Coast Guard et le guide adapte les activités dans l\'eau à chaque personne. La randonnée est modérée, environ 45 minutes par trajet (1,5 mile / 2,4 km aller-retour).',
      cta: 'tour',
      ctaLabel: 'Réserver',
      sections: [
        {
          kind: 'bullets',
          heading: 'Bon à savoir en famille',
          items: [
            'Âge minimum : 2 ans.',
            'Gilets de sauvetage : certifiés USCG, tailles enfant disponibles.',
            'Sentier : modéré, parfois boueux et glissant ; les jeunes enfants peuvent avoir besoin d\'être portés sur certains passages.',
            'Personne n\'est obligé de glisser, sauter ou nager : chaque activité est au choix.',
            'Petit groupe (13 maximum), le guide peut garder un œil sur tout le monde.',
            'Prise en charge à votre porte, à l\'hôtel ou en location : pas besoin d\'emmener les enfants à un point de rendez-vous tôt le matin.',
            'Guides certifiés en premiers secours et RCP.',
          ],
        },
        {
          kind: 'prose',
          heading: 'Quoi apporter pour les enfants',
          body: 'Chaussures d\'eau avec une bride arrière (pas de tongs), maillot, serviette, vêtements de rechange, encas et eau.',
        },
      ],
      faqs: [
        {
          id: 'kids-age',
          question: 'Quel est l\'âge minimum ?',
          answer: '2 ans.',
        },
        {
          id: 'kids-nonswim',
          question: 'Les non-nageurs peuvent-ils faire l\'excursion ?',
          answer: 'Oui, avec un gilet de sauvetage ; la baignade est au choix.',
        },
        {
          id: 'kids-hike',
          question: 'La randonnée est-elle difficile pour les enfants ?',
          answer: 'Elle est modérée : environ 45 minutes par trajet sur un sentier naturel.',
        },
        {
          id: 'kids-carseats',
          question: 'Fournissez-vous des sièges auto ?',
          answer: 'Sur demande, si vous le demandez bien à l\'avance. Écrivez-nous au moment de réserver et nous confirmons la disponibilité.',
        },
        {
          id: 'kids-seniors',
          question: 'Est-ce adapté aux seniors ?',
          answer: 'Oui pour la plupart des seniors actifs. Le sentier est inégal : dites-nous toute limite de mobilité au moment de réserver.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-comparison',
      title: 'El Yunque : petit groupe, grand bus ou voiture · Casa Venturas',
      meta: 'Comparer les façons de visiter El Yunque depuis San Juan : petit groupe, grand bus ou voiture. Taille, prix, durée et ce que vous voyez.',
      h1: 'Meilleure façon de visiter El Yunque depuis San Juan : petit groupe, grand bus ou voiture ?',
      eyebrow: 'El Yunque',
      intro: 'Si vous voulez les vasques et le toboggan naturel sans conduire, vous garer ni chercher un point de rendez-vous, une excursion en petit groupe avec prise en charge à votre porte est l\'option la plus simple. Conduire soi-même coûte moins cher, mais vous gérez l\'accès, le parking et le sentier. Voici les faits, côte à côte, pour choisir.',
      cta: 'tour',
      ctaLabel: 'Réserver le tour en petit groupe',
      sections: [
        {
          kind: 'table',
          columns: ['', 'Petit groupe Casa Venturas', 'Grand bus', 'En voiture'],
          rows: [
            ['Taille du groupe', '13 maximum', 'Souvent des groupes plus grands', 'Votre groupe'],
            ['Prise en charge', 'Prise en charge à votre porte, hôtel, Airbnb ou location (zone de San Juan), incluse', 'Souvent un point de rendez-vous partagé : à vérifier auprès de l\'opérateur', 'Non : location de voiture et parking'],
            ['Guide', 'Local, bilingue', 'Variable', 'Aucun'],
            ['Vasques et toboggan', 'Oui', 'Souvent les principaux points de vue seulement', 'Si vous trouvez le sentier'],
            ['Accès à la forêt / réservations', 'Nous nous en chargeons', 'Variable', 'Vérifiez Recreation.gov vous-même'],
            ['Durée', '4–5 heures', 'Variable', 'Votre horaire'],
            ['Prix', 'Dès ${price} par personne, transport compris', 'Variable', 'Location + essence + parking'],
          ],
        },
      ],
      faqs: [
        {
          id: 'compare-drive',
          question: 'Vaut-il mieux conduire ou prendre une excursion pour El Yunque ?',
          answer: 'Conduisez si vous voulez une liberté totale et que les routes de montagne et le parking ne vous gênent pas. Prenez une excursion si vous voulez une prise en charge, un guide et les coins cachés de la rivière.',
        },
        {
          id: 'compare-duration',
          question: 'Combien de temps faut-il pour El Yunque ?',
          answer: 'Prévoyez une demi-journée (4–5 heures) depuis San Juan.',
        },
        {
          id: 'compare-reservation',
          question: 'Faut-il une réservation ?',
          answer: 'Pas avec une excursion : réservez avec nous et nous nous occupons du reste. Si vous conduisez, vérifiez Recreation.gov avant de partir.',
        },
      ],
    },
    {
      slug: 'partners',
      title: 'Devenir partenaire de Casa Venturas · Hôtels, concierges et conseillers',
      meta: 'Commission sur les tours Casa Venturas à Porto Rico : El Yunque en petit groupe, catamaran privé vers Vieques, cours de salsa. Hôtels et agents bienvenus.',
      h1: 'Programme partenaires pour hôtels, concierges, compagnies de croisière et conseillers en voyage',
      eyebrow: 'Partenaires',
      intro: 'Casa Venturas travaille avec des hôtels, des locations de vacances, des concierges, des conseillers en voyage, des DMC et des partenaires croisière à Porto Rico, et verse une commission sur chaque réservation que vous envoyez. Écrivez à elie@casaventuras.com pour ouvrir un compte.',
      cta: 'partner',
      ctaLabel: 'E-mail',
      sections: [
        {
          kind: 'bullets',
          heading: 'Pourquoi devenir partenaire',
          items: [
            'Commission d\'environ 20 % sur chaque réservation, négociable selon le volume.',
            'Petits groupes (13 maximum) et guides locaux bilingues : les clients reviennent contents.',
            'Licence de la Puerto Rico Tourism Company pour le transport touristique terrestre.',
            '5.0 sur Tripadvisor (1 458 avis) et 4.8 sur Viator (3 081 avis).',
            'Prise en charge à votre porte, à l\'hôtel ou en location de vos clients partout à San Juan (pas de point de rendez-vous), et au port de croisière selon le navire.',
            'Disponibilité et réservation en direct via Bókun.',
          ],
        },
        {
          kind: 'prose',
          heading: 'Expériences à vendre',
          body: 'Excursion El Yunque en petit groupe ; charter privé en catamaran vers Vieques (jusqu\'à 12 personnes, au départ de Palmas del Mar, Humacao) ; cours de salsa au coucher du soleil.',
        },
        {
          kind: 'steps',
          heading: 'Comment ça marche',
          items: [
            'Écrivez-nous.',
            'Nous ouvrons votre canal de réservation partenaire dans Bókun et nous convenons de votre tarif.',
            'Vos clients réservent via ce canal.',
            'La commission est payée chaque mois (le mode de paiement est convenu avec chaque partenaire).',
          ],
        },
      ],
      faqs: [
        {
          id: 'partners-commission',
          question: 'Quelle commission versez-vous ?',
          answer: 'Environ 20 % par réservation, négociable selon le volume.',
        },
        {
          id: 'partners-booking',
          question: 'Comment mes clients réservent-ils ?',
          answer: 'Via un canal de réservation partenaire que nous ouvrons pour vous dans Bókun, avec la disponibilité en direct.',
        },
        {
          id: 'partners-paid',
          question: 'Quand la commission est-elle payée ?',
          answer: 'Chaque mois ; le mode de paiement est convenu avec chaque partenaire.',
        },
        {
          id: 'partners-cruise',
          question: 'Travaillez-vous avec les compagnies de croisière et les excursions à terre ?',
          answer: 'Oui. Contactez-nous pour les tarifs de groupe et d\'excursion à terre.',
        },
      ],
    },
  ],
}
