import type { GeoLocaleBundle } from '../../geo/types.ts'

// Traducción de geo-pages.en.ts. Misma estructura. El precio sigue siendo
// el token {price}. La respuesta de Recreation.gov es la de faqs.es.ts.

export const es: GeoLocaleBundle = {
  homeLabel: 'Inicio',
  faqHeading: 'Preguntas frecuentes',
  pages: [
    {
      slug: 'el-yunque-tour-for-cruise-passengers',
      title: 'Tour El Yunque para pasajeros de crucero · De vuelta a la 1 PM · Casa Venturas',
      meta: 'Tour El Yunque para cruceros desde San Juan. Recogida según su barco, grupo pequeño, de vuelta a la 1 PM, antes del reembarque. Desde ${price}.',
      h1: 'Tour de la selva El Yunque para pasajeros de crucero en San Juan',
      eyebrow: 'El Yunque',
      intro: 'Sí. Casa Venturas recoge a los pasajeros de crucero en el puerto de San Juan, con la hora de recogida ajustada a la llegada de su barco, y los trae de vuelta alrededor de la 1:00 p. m., bien antes del reembarque. La caminata llega a las pozas del río y al tobogán natural de El Yunque, en un grupo pequeño de 13 personas o menos, con un guía local bilingüe.',
      cta: 'tour-whatsapp',
      ctaLabel: 'Reserve el tour El Yunque',
      sections: [
        {
          kind: 'steps',
          heading: 'Cómo es el día',
          items: [
            'Díganos el nombre de su barco y la fecha de llegada al reservar.',
            'Fijamos la hora de recogida según el atraque de su barco. Punto de recogida del crucero: frente al Walgreens de 100 Calle Brumbaugh, San Juan, PR 00901, justo frente al Pier 3, en la planta baja del Hotel Rumbao, a unos pasos de los muelles de cruceros del Viejo San Juan. Si su barco atraca en el Pan American Pier, lo recogemos en el muelle y su guía le envía el punto exacto.',
            'Caminata guiada en el Bosque Nacional El Yunque hasta las pozas, un tobogán natural y una liana (4–5 horas en total).',
            'Regreso al puerto de cruceros alrededor de la 1:00 p. m.',
          ],
        },
        {
          kind: 'bullets',
          heading: 'Por qué los pasajeros de crucero eligen este tour',
          items: [
            'De vuelta alrededor de la 1:00 p. m.: tiempo de sobra antes del reembarque.',
            'Grupo pequeño (13 personas máximo), sin esperar a que se llene un autobús grande.',
            'Licencia de la Puerto Rico Tourism Company para transporte turístico terrestre.',
            '5.0 en Tripadvisor (1,458 reseñas) y 4.8 en Viator (3,081 reseñas).',
          ],
        },
        {
          kind: 'prose',
          heading: 'Qué llevar',
          body: 'Traje de baño debajo de la ropa, zapatos de agua o tenis que se puedan mojar, toalla, protector solar, una bolsa seca para el teléfono y su tarjeta de crucero o identificación.',
          link: {
            href: '/es/guides/puerto-rico-tour-passport-requirements',
            label: '¿Necesita un pasaporte? Vea nuestra guía',
          },
        },
      ],
      faqs: [
        {
          id: 'cruise-on-time',
          question: '¿Llego a tiempo para mi barco?',
          answer: 'Sí. Planificamos el día según el horario de su barco y estamos de vuelta en el puerto alrededor de la 1:00 p. m.',
        },
        {
          id: 'cruise-pickup',
          question: '¿Dónde recogen a los pasajeros de crucero?',
          answer: 'Frente al Walgreens de 100 Calle Brumbaugh (frente al Pier 3, planta baja del Hotel Rumbao), a unos pasos de los muelles de cruceros del Viejo San Juan. Confirmamos su hora de recogida por WhatsApp antes del crucero. Si su barco atraca en el Pan American Pier, lo recogemos en el muelle; su guía le indica el punto exacto por WhatsApp.',
        },
        {
          id: 'cruise-late',
          question: '¿Qué pasa si mi barco llega tarde o no para en San Juan?',
          answer: 'Si su barco no atraca en San Juan, le devolvemos el total. Si llega tarde, escríbanos por WhatsApp y ajustamos la hora de recogida.',
        },
        {
          id: 'cruise-duration',
          question: '¿Cuánto dura el tour?',
          answer: '4–5 horas, transporte incluido.',
        },
        {
          id: 'cruise-price',
          question: '¿Cuánto cuesta?',
          answer: 'Desde ${price} por persona, transporte incluido.',
        },
        {
          id: 'cruise-nonswimmers',
          question: '¿Sirve para quien no nada?',
          answer: 'Sí. Hay chalecos salvavidas y el guía adapta las actividades.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-with-hotel-pickup-san-juan',
      title: 'Tour El Yunque con recogida puerta a puerta en San Juan · Casa Venturas',
      meta: 'Tour El Yunque con recogida puerta a puerta en su hotel o Airbnb de San Juan, sin punto de encuentro. Grupo pequeño, guía local, 4–5 h. Desde ${price}.',
      h1: 'Tour El Yunque con recogida puerta a puerta desde su hotel o alquiler en San Juan',
      eyebrow: 'El Yunque',
      intro: 'Sí. Casa Venturas lo recoge en la puerta de su hotel, Airbnb o alquiler en cualquier parte de San Juan y lo deja en la misma puerta, sin costo extra. A diferencia de los tours que le piden ir a un punto de encuentro, no necesita taxi, carro, estacionamiento ni reservación del bosque: lo llevamos al Bosque Nacional El Yunque en una van turística con licencia y lo traemos a casa después de la caminata.',
      cta: 'tour',
      ctaLabel: 'Reserve',
      sections: [
        {
          kind: 'prose',
          heading: 'Zona de recogida',
          body: 'Hoteles y alquileres en cualquier parte de San Juan (incluido el Viejo San Juan, Condado, Ocean Park e Isla Verde), además de Carolina, Río Grande y Luquillo.',
        },
        {
          kind: 'prose',
          heading: 'Qué incluye',
          body: 'Recogida y regreso al hotel, guía local bilingüe (inglés/español), entrada al Bosque Nacional El Yunque, chalecos salvavidas y transporte con aire acondicionado.',
        },
        {
          kind: 'prose',
          heading: 'Plan del día (4–5 horas)',
          body: 'Recogida → camino a El Yunque → caminata guiada a las pozas, el tobogán natural y la liana → regreso a su hotel.',
        },
      ],
      faqs: [
        {
          id: 'hotel-door',
          question: '¿La recogida es de verdad en mi puerta?',
          answer: 'Sí. Vamos a la puerta de su hotel, Airbnb o alquiler en la zona de recogida, sin punto de encuentro compartido, y está incluida en el precio del tour.',
        },
        {
          id: 'hotel-meeting',
          question: '¿Tengo que ir a un punto de encuentro?',
          answer: 'No. Muchos tours le piden ir a un punto de encuentro; nosotros lo recogemos y lo dejamos en su puerta.',
        },
        {
          id: 'hotel-time',
          question: '¿A qué hora es la recogida?',
          answer: 'Alrededor de las 7:00 a. m., según dónde se hospede. Confirmamos la hora exacta el día anterior por WhatsApp. ¿Necesita otra hora? Escríbanos para una recogida personalizada.',
        },
        {
          id: 'hotel-airbnb',
          question: '¿Pueden recoger en un Airbnb?',
          answer: 'Sí, si está en la zona de recogida de San Juan.',
        },
        {
          id: 'hotel-recreation',
          question: '¿Tengo que reservar El Yunque en Recreation.gov?',
          answer: 'No. Cuando reserva con nosotros, todos los permisos y tarifas del parque están incluidos. Los visitantes que entran solos en carro de alquiler tienen que reservar su acceso en recreation.gov, pero eso no aplica a los tours guiados.',
        },
        {
          id: 'hotel-price',
          question: '¿Cuánto cuesta?',
          answer: 'Desde ${price} por persona, transporte incluido.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-for-kids-and-non-swimmers',
      title: 'Tour El Yunque para niños y personas que no nadan · Casa Venturas',
      meta: 'Tour familiar de El Yunque: niños desde los 2 años, chalecos para quien no nada, grupos pequeños y guías locales. Recogida en hotel incluida.',
      h1: 'Tour de la selva El Yunque para familias, niños y personas que no nadan',
      eyebrow: 'El Yunque',
      intro: 'Sí. Pueden venir niños desde los 2 años, y quien no nada es bienvenido: damos chalecos salvavidas certificados por la US Coast Guard y el guía adapta las actividades en el agua a cada persona. La caminata es moderada, unos 45 minutos por tramo (1.5 millas / 2.4 km ida y vuelta).',
      cta: 'tour',
      ctaLabel: 'Reserve',
      sections: [
        {
          kind: 'bullets',
          heading: 'Bueno saberlo en familia',
          items: [
            'Edad mínima: 2 años.',
            'Chalecos salvavidas: certificados por la USCG, con tallas de niño.',
            'Sendero: moderado, puede estar lodoso y resbaloso; a los niños pequeños a veces hay que cargarlos en algunos tramos.',
            'Nadie tiene que deslizarse, saltar o nadar: cada actividad es opcional.',
            'Grupo pequeño (13 máximo), así el guía puede estar pendiente de todos.',
            'Recogida puerta a puerta en su hotel o alquiler: no hay que llevar a los niños a un punto de encuentro temprano.',
            'Guías certificados en primeros auxilios y RCP.',
          ],
        },
        {
          kind: 'prose',
          heading: 'Qué llevar para los niños',
          body: 'Zapatos de agua con sujeción en el talón (sin chancletas), traje de baño, toalla, ropa de cambio, merienda y agua.',
        },
      ],
      faqs: [
        {
          id: 'kids-age',
          question: '¿Cuál es la edad mínima?',
          answer: '2 años.',
        },
        {
          id: 'kids-nonswim',
          question: '¿Puede hacer el tour quien no nada?',
          answer: 'Sí, con chaleco salvavidas; nadar es opcional.',
        },
        {
          id: 'kids-hike',
          question: '¿La caminata es difícil para los niños?',
          answer: 'Es moderada: unos 45 minutos por tramo en un sendero natural.',
        },
        {
          id: 'kids-carseats',
          question: '¿Hay sillas para el carro?',
          answer: 'Bajo petición, si lo pide con suficiente anticipación. Escríbanos al reservar y confirmamos disponibilidad.',
        },
        {
          id: 'kids-seniors',
          question: '¿Es apto para personas mayores?',
          answer: 'Sí para la mayoría de las personas mayores activas. El sendero es irregular, así que cuéntenos cualquier límite de movilidad al reservar.',
        },
      ],
    },
    {
      slug: 'el-yunque-tour-comparison',
      title: 'El Yunque: grupo pequeño, autobús grande o por su cuenta · Casa Venturas',
      meta: 'Formas de visitar El Yunque desde San Juan: grupo pequeño, autobús grande o por su cuenta. Tamaño, recogida, precio, horario y qué se ve.',
      h1: 'La mejor forma de visitar El Yunque desde San Juan: grupo pequeño, autobús grande o por su cuenta',
      eyebrow: 'El Yunque',
      intro: 'Si quiere las pozas y el tobogán natural sin manejar, estacionar ni buscar un punto de encuentro, un tour en grupo pequeño con recogida puerta a puerta es la opción más simple. Ir por su cuenta sale más barato, pero usted se ocupa del acceso, el estacionamiento y el sendero. Aquí están los datos, lado a lado, para que elija.',
      cta: 'tour',
      ctaLabel: 'Reserve el tour en grupo pequeño',
      sections: [
        {
          kind: 'table',
          columns: ['', 'Grupo pequeño Casa Venturas', 'Tour en autobús grande', 'Por su cuenta'],
          rows: [
            ['Tamaño del grupo', '13 máximo', 'A menudo grupos más grandes', 'Su grupo'],
            ['Recogida', 'Recogida puerta a puerta en su hotel, Airbnb o alquiler (área de San Juan), incluida', 'A menudo un punto de encuentro compartido: consulte con el operador', 'No: carro de alquiler y estacionamiento'],
            ['Guía', 'Local, bilingüe', 'Varía', 'Ninguno'],
            ['Pozas y tobogán', 'Sí', 'A menudo solo los miradores principales', 'Si encuentra el sendero'],
            ['Acceso al bosque / reservaciones', 'Lo resolvemos nosotros', 'Varía', 'Consulte Recreation.gov usted mismo'],
            ['Duración', '4–5 horas', 'Varía', 'Su horario'],
            ['Precio', 'Desde ${price} por persona, transporte incluido', 'Varía', 'Carro de alquiler + gasolina + estacionamiento'],
          ],
        },
      ],
      faqs: [
        {
          id: 'compare-drive',
          question: '¿Es mejor manejar o tomar un tour a El Yunque?',
          answer: 'Maneje si quiere total flexibilidad y se siente cómodo con carreteras de montaña y estacionamiento. Tome un tour si quiere recogida, un guía y los rincones del río.',
        },
        {
          id: 'compare-duration',
          question: '¿Cuánto tiempo se necesita para El Yunque?',
          answer: 'Cuente medio día (4–5 horas) desde San Juan.',
        },
        {
          id: 'compare-reservation',
          question: '¿Necesito una reservación?',
          answer: 'No con un tour: solo reserve con nosotros y nosotros nos encargamos del resto. Si va por su cuenta, consulte Recreation.gov antes de salir.',
        },
      ],
    },
    {
      slug: 'partners',
      title: 'Sea socio de Casa Venturas · Hoteles, conserjes y asesores de viaje',
      meta: 'Comisión al reservar los tours Casa Venturas en Puerto Rico: El Yunque en grupo pequeño, catamarán privado a Vieques, clase de salsa. Hoteles y agentes.',
      h1: 'Programa de socios para hoteles, conserjes, líneas de crucero y asesores de viaje',
      eyebrow: 'Socios',
      intro: 'Casa Venturas trabaja con hoteles, alquileres vacacionales, conserjes, asesores de viaje, DMC y socios de crucero en Puerto Rico, y paga una comisión por cada reserva que nos envía. Escriba a elie@casaventuras.com para abrir una cuenta.',
      cta: 'partner',
      ctaLabel: 'Correo',
      sections: [
        {
          kind: 'bullets',
          heading: 'Por qué ser socio',
          items: [
            'Comisión de alrededor del 20% en cada reserva, negociable según el volumen.',
            'Grupos pequeños (13 máximo) y guías locales bilingües: los huéspedes vuelven contentos.',
            'Licencia de la Puerto Rico Tourism Company para transporte turístico terrestre.',
            '5.0 en Tripadvisor (1,458 reseñas) y 4.8 en Viator (3,081 reseñas).',
            'Recogida puerta a puerta en el hotel o alquiler de sus huéspedes en San Juan (sin punto de encuentro), y recogida en el puerto de cruceros según el barco.',
            'Disponibilidad y reserva en vivo por Bókun.',
          ],
        },
        {
          kind: 'prose',
          heading: 'Experiencias que puede vender',
          body: 'Tour de El Yunque en grupo pequeño; charter privado en catamarán a Vieques (hasta 12 personas, desde Palmas del Mar, Humacao); clase de salsa al atardecer.',
        },
        {
          kind: 'steps',
          heading: 'Cómo funciona',
          items: [
            'Escríbanos.',
            'Abrimos su canal de reservas de socio en Bókun y acordamos su tarifa.',
            'Sus huéspedes reservan por ese canal.',
            'La comisión se paga cada mes (la forma de pago se acuerda con cada socio).',
          ],
        },
      ],
      faqs: [
        {
          id: 'partners-commission',
          question: '¿Qué comisión pagan?',
          answer: 'Alrededor del 20% por reserva, negociable según el volumen.',
        },
        {
          id: 'partners-booking',
          question: '¿Cómo reservan mis huéspedes?',
          answer: 'Por un canal de reservas de socio que abrimos para usted en Bókun, con disponibilidad en vivo.',
        },
        {
          id: 'partners-paid',
          question: '¿Cuándo se paga la comisión?',
          answer: 'Cada mes; la forma de pago se acuerda con cada socio.',
        },
        {
          id: 'partners-cruise',
          question: '¿Trabajan con líneas de crucero y empresas de excursiones en tierra?',
          answer: 'Sí. Escríbanos para tarifas de grupo y de excursión en tierra.',
        },
      ],
    },
  ],
}
