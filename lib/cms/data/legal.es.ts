import type { LegalPage } from '@/lib/types/cms'

const email = 'micasaventuras@gmail.com'
const phone = '+1 787 417 8721'
const siteUrl = 'https://casaventuras.com'

export const privacy: LegalPage = {
  lastUpdated: '2026-12-04',
  metaDescription:
    'Cómo Casa Venturas recopila, usa y protege su información personal. Cumple con la Ley 39 y Ley 111-2005 de Puerto Rico, CalOPPA y GDPR.',
  introHtml: `Casa Venturas ("nosotros") opera ${siteUrl} y ofrece tours de grupo pequeño en Puerto Rico. Esta política explica qué datos personales recopilamos, por qué, cómo los protegemos y qué derechos tiene. Está diseñada para cumplir con la Ley 39 de Puerto Rico (Notificación de Política de Privacidad) y la Ley 111-2005 (Seguridad de Bancos de Datos de Información Ciudadana), la California Online Privacy Protection Act (CalOPPA), y el Reglamento General de Protección de Datos (GDPR) de la UE para visitantes del Espacio Económico Europeo.`,
  sections: [
    {
      n: '1',
      title: 'Quiénes somos',
      blocks: [
        { kind: 'p', html: `Casa Venturas, San Juan, Puerto Rico. Dirección registrada y postal: 1118 Calle Piccioni, San Juan, PR 00907. ${email}, ${phone}. Somos el responsable del tratamiento de los datos recogidos en este sitio.` },
      ],
    },
    {
      n: '2',
      title: 'Qué datos recopilamos',
      blocks: [
        {
          kind: 'ul',
          items: [
            '<strong>Datos de reserva</strong>: nombre, correo, teléfono, fecha del tour, número de personas. Enviados por el formulario de reserva y procesados por Bókun (nuestro motor de reservas).',
            '<strong>Formulario de contacto</strong>: nombre, correo, mensaje.',
            '<strong>Chat con Cavi (guía AI)</strong>: Cavi funciona enteramente del lado del cliente, en su navegador, como un detector de intenciones determinista. No se llama a ninguna API de LLM, ningún contenido de la conversación se envía a nuestros servidores, ninguna transcripción se conserva en ninguna parte. Sus mensajes existen solo en esta pestaña y desaparecen al cerrarla.',
            '<strong>Datos técnicos</strong>: dirección IP, tipo de navegador, páginas visitadas. Recopilados automáticamente por nuestro proveedor de hosting (Cloudflare) para seguridad y rendimiento.',
          ],
        },
        { kind: 'p', html: '<strong>No</strong> vendemos sus datos personales. Las cookies de Google Ads solo se ponen si hace clic en <em>Aceptar</em> en el banner. Rechazar, Do Not Track y Global Privacy Control las dejan desactivadas.' },
      ],
    },
    {
      n: '3',
      title: 'Por qué los recopilamos (base legal)',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Para confirmar y operar su tour (ejecución del contrato, GDPR art. 6(1)(b)).',
            'Para responder preguntas del formulario o del chat (interés legítimo).',
            'Para cumplir con la normativa fiscal y turística de Puerto Rico (obligación legal).',
            'Para proteger el sitio contra fraude y abusos (interés legítimo).',
            'Para medir visitas y conversiones publicitarias, y personalizar anuncios, solo después de hacer clic en Aceptar (consentimiento, GDPR art. 6(1)(a)).',
          ],
        },
      ],
    },
    {
      n: '4',
      title: 'Con quién los compartimos (encargados)',
      blocks: [
        { kind: 'p', html: 'Nos apoyamos en un número reducido de proveedores de confianza que tratan los datos solo según nuestras instrucciones:' },
        {
          kind: 'ul',
          items: [
            '<strong>Bókun</strong> (empresa de TripAdvisor), motor de reservas y pagos (cumple PCI-DSS). Bókun actúa como encargado de tratamiento bajo un Acuerdo de Tratamiento de Datos firmado.',
            '<strong>Stripe</strong>, procesamiento de pagos con tarjeta (cumple PCI-DSS). Los datos de tarjeta se introducen en un iframe alojado por Stripe y nunca llegan a nuestros servidores. Stripe actúa como encargado de tratamiento bajo su Acuerdo de Tratamiento de Datos estándar.',
            '<strong>Resend</strong>, envío de correos transaccionales (confirmaciones de reserva, respuestas al formulario).',
            '<strong>Cloudflare</strong>, hosting del sitio, CDN y protección DDoS.',
            '<strong>Google Analytics 4</strong>, análisis del sitio, habilitado solo tras su consentimiento explícito en el banner de cookies. ID de medición <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">G-02DN83KF2B</code>, IPs anonimizadas. Consulte nuestra <a href="/cookies" class="text-[#248D6C] hover:underline">Política de Cookies</a> para más detalles.',
            '<strong>Google Ads</strong> (Google LLC), medición de conversiones y personalización de anuncios, habilitado solo tras el mismo consentimiento explícito (GDPR art. 6(1)(a)). Un Aceptar anterior limitado a la audiencia no basta: el banner vuelve a pedir el consentimiento antes de activar el almacenamiento publicitario. Consulte nuestra <a href="/cookies" class="text-[#248D6C] hover:underline">Política de Cookies</a>.',
            '<strong>Nominatim (OpenStreetMap)</strong>, autocompletado de direcciones geográficas para el campo de recogida de la reserva. Las consultas pasan por nuestro servidor; no conservamos las respuestas de Nominatim más allá de la solicitud en curso. Operado por la Fundación OpenStreetMap (Reino Unido) bajo licencia Open Data Commons.',
            '<strong>YouTube</strong>, integración de vídeos en nuestras páginas de tour. Los vídeos se cargan desde <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">youtube-nocookie.com</code> por defecto para minimizar el rastreo; youtube.com completo se permite como alternativa para compatibilidad.',
          ],
        },
        { kind: 'p', html: 'Si reserva uno de nuestros tours a través de plataformas como Viator, TripAdvisor Experiences, GetYourGuide o Airbnb Experiences, esa plataforma es el responsable del tratamiento de sus datos. Sus propias políticas de privacidad aplican a esas transacciones. Nosotros solo recibimos la información necesaria para operar el tour.' },
      ],
    },
    {
      n: '5',
      title: 'Cuánto tiempo los conservamos',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Registros de reserva: 7 años (obligación fiscal en EE. UU.).',
            'Mensajes del formulario: hasta 2 años.',
            'Registros del servidor: hasta 30 días.',
          ],
        },
      ],
    },
    {
      n: '6',
      title: 'Sus derechos',
      blocks: [
        { kind: 'p', html: 'Tiene derecho a:' },
        {
          kind: 'ul',
          items: [
            'Acceder a los datos personales que tenemos sobre usted.',
            'Pedirnos que los corrijamos o eliminemos.',
            'Oponerse a mensajes de marketing futuros (actualmente no enviamos).',
            'Recibir sus datos en formato portable (GDPR art. 20).',
            'Presentar una queja ante la autoridad de protección de datos (por ejemplo DACO en Puerto Rico, o su autoridad local en la UE).',
          ],
        },
        { kind: 'p', html: `Para ejercer cualquiera de estos derechos, escriba a <a href="mailto:${email}" class="text-[#248D6C] hover:underline">${email}</a>. Respondemos en 30 días. Los residentes en California pueden solicitar la opción "Do Not Sell or Share". No vendemos datos personales. La publicidad personalizada solo funciona después de hacer clic en Aceptar. Para retirar esa elección, borre el almacenamiento del navegador de este sitio para que vuelva el banner, o escríbanos. El sitio no tiene un botón de retirada aparte.` },
        { kind: 'p', html: 'Si usted reside en Virginia, Colorado, Connecticut, Utah, Texas, Florida, Oregon, Montana, Iowa, Tennessee, Indiana, Delaware, Nebraska, New Hampshire, New Jersey, Maryland o Minnesota, su estado puede otorgarle derechos similares a los anteriores (acceso, corrección, supresión, portabilidad, opt-out de venta/compartición/publicidad dirigida). Tratamos esas solicitudes con el mismo plazo de respuesta de 30 días y el mismo email de contacto. La publicidad personalizada (Google Ads) solo funciona después de Aceptar. Rechazar, Do Not Track y Global Privacy Control la dejan desactivada. No realizamos perfilado con efectos legales ni venta de datos personales.' },
        { kind: 'p', html: 'Respetamos "Do Not Track" y Global Privacy Control: si alguna de esas señales está activa, el almacenamiento analítico y el almacenamiento publicitario siguen denegados, aunque haya pulsado Aceptar antes.' },
      ],
    },
    {
      n: '7',
      title: 'Seguridad y notificación de brechas',
      blocks: [
        { kind: 'p', html: 'Todos los datos viajan por HTTPS y se almacenan cifrados por nuestros proveedores. En caso de una brecha de seguridad que afecte a datos personales de residentes en Puerto Rico, notificaremos a los afectados y al Departamento de Asuntos del Consumidor (DACO) en un plazo de diez (10) días desde la detección, según la Ley 111-2005. Para los residentes en California, notificaremos a las personas afectadas en el plazo más breve posible y sin demora injustificada, según el California Civil Code §1798.82. Para residentes en la UE, también notificaremos a la autoridad de control en 72 horas según el GDPR art. 33.' },
      ],
    },
    {
      n: '8',
      title: 'Transferencias internacionales',
      blocks: [
        { kind: 'p', html: 'Varios de nuestros proveedores (<a href="https://www.bokun.io/terms" target="_blank" rel="noopener noreferrer" class="text-[#248D6C] hover:underline">Bókun</a>, <a href="https://stripe.com/legal/dpa" target="_blank" rel="noopener noreferrer" class="text-[#248D6C] hover:underline">Stripe</a>, <a href="https://resend.com/legal/dpa" target="_blank" rel="noopener noreferrer" class="text-[#248D6C] hover:underline">Resend</a>, <a href="https://www.cloudflare.com/cloudflare-customer-dpa/" target="_blank" rel="noopener noreferrer" class="text-[#248D6C] hover:underline">Cloudflare</a>, <a href="https://business.safety.google/processorterms/" target="_blank" rel="noopener noreferrer" class="text-[#248D6C] hover:underline">Google Analytics 4</a>, <a href="https://business.safety.google/processorterms/" target="_blank" rel="noopener noreferrer" class="text-[#248D6C] hover:underline">Google Ads</a>, <a href="https://business.safety.google/processorterms/" target="_blank" rel="noopener noreferrer" class="text-[#248D6C] hover:underline">YouTube</a>) están ubicados u operados desde Estados Unidos; cada nombre enlaza con el Acuerdo de Tratamiento de Datos (DPA) del proveedor correspondiente. Si usted se encuentra en el Espacio Económico Europeo, Reino Unido o Suiza, sus datos pueden transferirse y tratarse en EE. UU. bajo Cláusulas Contractuales Tipo (SCC) aprobadas por la Comisión Europea. Además, Stripe, Google LLC (Google Analytics, Google Ads y YouTube), Resend y Cloudflare están certificados bajo el EU-U.S. Data Privacy Framework (DPF) y su extensión para el Reino Unido, lo que proporciona una base legal complementaria a las SCC; puede verificar la certificación vigente de cualquier empresa en <a href="https://www.dataprivacyframework.gov" target="_blank" rel="noopener noreferrer" class="text-[#248D6C] hover:underline">dataprivacyframework.gov</a>. Bókun se basa en las SCC únicamente. Nominatim es operado desde el Reino Unido por la Fundación OpenStreetMap bajo Open Data Commons; no se requiere mecanismo de transferencia para ese servicio.' },
      ],
    },
    {
      n: '9',
      title: 'Menores',
      blocks: [
        { kind: 'p', html: 'Nuestros servicios no se dirigen a menores de 13 años. No recopilamos datos personales de menores de 13 años de forma consciente (COPPA, 15 U.S.C. 6501-6506). Los tours que admiten niños (El Yunque, Catamarán) requieren que un padre o tutor reserve y acompañe al menor.' },
      ],
    },
    {
      n: '10',
      title: 'Cambios en esta política',
      blocks: [
        { kind: 'p', html: 'Podemos actualizar esta política de vez en cuando. La fecha "Última actualización" arriba refleja la última revisión. En caso de cambios materiales, publicaremos un aviso en esta página al menos 30 días antes de que el cambio entre en vigor. La revisión del 2026-12-04 añade Google Ads (medición de conversiones y personalización de anuncios) después de un nuevo Aceptar. Un Aceptar anterior limitado a la audiencia no autoriza cookies publicitarias: el banner vuelve a pedir el consentimiento.' },
      ],
    },
    {
      n: '11',
      title: 'Contacto',
      blocks: [
        { kind: 'p', html: `Preguntas sobre esta política o sobre sus datos personales:<br />Casa Venturas, San Juan, Puerto Rico<br /><a href="mailto:${email}" class="text-[#248D6C] hover:underline">${email}</a>, ${phone}` },
      ],
    },
    {
      n: '12',
      title: 'Mensajes de texto (SMS)',
      blocks: [
        { kind: 'p', html: 'Si envía PICKUP al +1 (787) 417-8721, o si opta de otra forma por recibir mensajes de texto de Casa Venturas, usamos su número de móvil solo para enviar mensajes relacionados con su reserva sobre su tour (confirmación de la dirección de recogida y detalles de la recogida) y para responder a sus mensajes.' },
        { kind: 'p', html: '<strong>We do not sell or share your SMS opt-in data or personal information with third parties for marketing purposes.</strong> No vendemos ni compartimos sus datos de opt-in por SMS ni su información personal con terceros para fines de marketing. Ninguna información de móvil se compartirá con terceros o afiliados para fines de marketing o promoción. Los datos de opt-in a mensajes de texto y el consentimiento no se compartirán con ningún tercero. Esto no incluye a los proveedores de servicio que envían mensajes en nuestro nombre (por ejemplo nuestro proveedor de SMS), que solo pueden usar la información para entregar nuestros mensajes.' },
        { kind: 'p', html: `Puede darse de baja en cualquier momento respondiendo STOP. Responda HELP para obtener ayuda, o escriba a <a href="mailto:${email}" class="text-[#248D6C] hover:underline">${email}</a>.` },
      ],
    },
  ],
}

export const terms: LegalPage = {
  lastUpdated: '2026-04-18',
  metaDescription:
    'Términos y condiciones para reservar tours directamente en casaventuras.com. Política de cancelación, responsabilidad, conducta y ley aplicable (Puerto Rico).',
  introHtml: `Estos Términos del Servicio ("Términos") regulan el uso de ${siteUrl} y cualquier tour que reserve directamente a través de este sitio. Al reservar o enviar una solicitud por nuestro sitio, acepta estos Términos. Si no está de acuerdo, por favor no reserve.`,
  sections: [
    {
      n: '1',
      title: 'Alcance y canales de reserva',
      blocks: [
        { kind: 'p', html: `Estos Términos aplican exclusivamente a las reservas hechas directamente en ${siteUrl}. Las reservas hechas a través de plataformas como Viator, TripAdvisor Experiences, GetYourGuide o Airbnb Experiences se rigen por los términos de esas plataformas. Sin embargo, las reglas de seguridad, conducta, responsabilidad y ejecución del tour (secciones 5, 7 y 8) aplican a <strong>todos los participantes</strong>, sin importar el canal de reserva.` },
      ],
    },
    {
      n: '2',
      title: 'El operador',
      blocks: [
        { kind: 'p', html: `Los tours son operados por Casa Venturas, con base en San Juan, Puerto Rico. Dirección registrada y postal: 1118 Calle Piccioni, San Juan, PR 00907. Contacto: <a href="mailto:${email}" class="text-[#248D6C] hover:underline">${email}</a>, ${phone}.` },
      ],
    },
    {
      n: '3',
      title: 'Reserva y pago',
      blocks: [
        { kind: 'p', html: 'Las reservas directas en este sitio se procesan con Bókun, nuestro motor de reservas y procesador de pagos con cumplimiento PCI-DSS (empresa de TripAdvisor). El pago es requisito para confirmar la reserva. Los precios se muestran en dólares estadounidenses e incluyen todos los impuestos aplicables en Puerto Rico, salvo indicación contraria. Las descripciones, fotos y highlights son ilustrativos; las condiciones reales (clima, caudal de río, avistamiento de fauna) varían y no son motivo de reembolso salvo que se cancele el tour mismo.' },
      ],
    },
    {
      n: '4',
      title: 'Cancelación y cambios',
      blocks: [
        {
          kind: 'ul',
          items: [
            '<strong>Cancelación gratuita</strong> hasta 24 horas antes de la hora de inicio del tour, reembolso total.',
            '<strong>Dentro de las 24 horas</strong> previas al inicio: sin reembolso, pero podemos reprogramar según disponibilidad.',
            '<strong>No presentarse</strong>: sin reembolso.',
            '<strong>Si cancelamos nosotros</strong>: si el tour se cancela por mal clima, condiciones marítimas o fuerza mayor, recibe un reembolso total o una reprogramación gratuita a su elección.',
          ],
        },
        { kind: 'p', html: 'Los reembolsos se emiten al método de pago original en 10 días hábiles.' },
      ],
    },
    {
      n: '5',
      title: 'Asunción de riesgos y responsabilidad',
      blocks: [
        { kind: 'p', html: 'Nuestros tours implican actividad física en entornos naturales al aire libre y conllevan riesgos inherentes, entre otros:' },
        {
          kind: 'ul',
          items: [
            '<strong>El Yunque</strong>: senderos resbaladizos, corrientes de río, saltos desde acantilados de 5 a 20 pies, encuentros con fauna, clima variable.',
            '<strong>Catamarán a Vieques</strong>: navegación en mar abierto, nado, snorkel, exposición al sol, mareo.',
            '<strong>Salsa Rooftop</strong>: esfuerzo físico, condiciones de la pista de baile.',
          ],
        },
        { kind: 'p', html: 'Al participar, usted reconoce y asume voluntariamente estos riesgos. Confirma que usted y cada persona de su grupo tienen la condición física adecuada para participar. En la medida máxima permitida por las leyes del Estado Libre Asociado de Puerto Rico, Casa Venturas, sus guías, contratistas y socios no serán responsables por ninguna lesión, enfermedad, pérdida o daño que surja de la participación, salvo casos de negligencia grave o mala conducta intencional de nuestra parte. Es posible que se requiera firmar un consentimiento específico de la actividad en el lugar antes del inicio del tour.' },
      ],
    },
    {
      n: '6',
      title: 'Menores',
      blocks: [
        { kind: 'p', html: 'Los menores de 18 años deben ir acompañados por un padre o tutor legal, que es responsable del menor durante todo el tour. El Yunque y Catamarán aceptan niños a partir de 5 años; Salsa Rooftop es 18+. El tutor que reserva da consentimiento expreso en nombre de cualquier menor del grupo a estos Términos, incluida la asunción de riesgos de la sección 5.' },
      ],
    },
    {
      n: '7',
      title: 'Clima y fuerza mayor',
      blocks: [
        { kind: 'p', html: 'Los tours salen llueva o haga sol. El capitán (catamarán) o el guía líder (El Yunque, Salsa) tiene total discreción para cancelar, acortar o modificar el tour por razones de seguridad, entre otras: tormentas tropicales, huracanes, marejada fuerte, crecidas, incendios, restricciones por pandemia y actos gubernamentales. Estos casos califican bajo la sección 4 para reembolso total o reprogramación.' },
      ],
    },
    {
      n: '8',
      title: 'Conducta',
      blocks: [
        { kind: 'p', html: 'Nos reservamos el derecho a negar el servicio, o a retirar del tour sin reembolso, a cualquier participante que:' },
        {
          kind: 'ul',
          items: [
            'Se presente visiblemente embriagado o bajo los efectos de drogas al inicio del tour.',
            'Actúe de forma que ponga en peligro a sí mismo, a otros participantes, a los guías o al entorno.',
            'Acose o amenace a cualquier guía, participante o tercero.',
            'Se niegue a seguir las instrucciones de seguridad del guía o el capitán.',
          ],
        },
      ],
    },
    {
      n: '9',
      title: 'Fotos y video',
      blocks: [
        { kind: 'p', html: 'Nuestros guías pueden tomar fotos y video durante el tour para marketing y redes sociales. Si usted prefiere no aparecer, dígaselo al guía antes de empezar, respetaremos su petición. Mantiene todos los derechos sobre sus fotos y videos propios; le pedimos etiquetar <strong>@casaventuras</strong> si los comparte públicamente.' },
        { kind: 'p', html: `<strong>Menores (de menos de 18 años)</strong>: las fotos o videos en los que el rostro de un menor sea identificable no se publicarán en nuestros materiales de marketing ni en redes sociales salvo que el padre, madre o tutor legal otorgue su consentimiento opt-in por escrito y de forma anticipada por email a <a href="mailto:${email}" class="text-[#248D6C] hover:underline">${email}</a>. Las fotos de grupo en las que los menores aparezcan de forma incidental o no identificable podrán usarse sin consentimiento individual. El tutor que efectuó la reserva puede revocar un consentimiento previo en cualquier momento por email, y retiraremos el contenido afectado en un plazo de 30 días.` },
      ],
    },
    {
      n: '10',
      title: 'Seguros',
      blocks: [
        { kind: 'p', html: 'Recomendamos encarecidamente contratar un seguro de viaje. Casa Venturas mantiene la cobertura de responsabilidad requerida por la ley de Puerto Rico pero no se hace responsable de objetos personales perdidos o dañados durante el tour, ni de gastos médicos derivados de la participación.' },
      ],
    },
    {
      n: '11',
      title: 'Propiedad intelectual',
      blocks: [
        { kind: 'p', html: `Todo el contenido de ${siteUrl} (texto, imágenes, video, logo, descripciones de tours) es propiedad de Casa Venturas o se usa con permiso. No puede reproducirlo, republicarlo ni usarlo comercialmente sin nuestro consentimiento previo por escrito.` },
      ],
    },
    {
      n: '12',
      title: 'Ley aplicable y jurisdicción',
      blocks: [
        { kind: 'p', html: 'Estos Términos se rigen por las leyes del Estado Libre Asociado de Puerto Rico, sin atención a principios de conflicto de leyes. Cualquier disputa que surja de estos Términos o de una reserva se somete exclusivamente a los tribunales de San Juan, Puerto Rico. Para consumidores con residencia en la Unión Europea, esta elección de foro no le priva de la protección de las normas imperativas de consumo de su país de residencia.' },
      ],
    },
    {
      n: '13',
      title: 'Cambios en estos Términos',
      blocks: [
        { kind: 'p', html: 'Podemos actualizar estos Términos de vez en cuando. La fecha "Última actualización" refleja la revisión más reciente. Las reservas se rigen por los Términos vigentes al momento de la reserva.' },
      ],
    },
    {
      n: '14',
      title: 'Contacto',
      blocks: [
        { kind: 'p', html: `Preguntas sobre estos Términos:<br />Casa Venturas, San Juan, Puerto Rico<br /><a href="mailto:${email}" class="text-[#248D6C] hover:underline">${email}</a>, ${phone}` },
      ],
    },
    {
      n: '15',
      title: 'Condiciones de SMS',
      blocks: [
        {
          kind: 'ul',
          items: [
            '<strong>Programa:</strong> notificaciones de reserva por SMS de Casa Venturas. Los mensajes confirman su dirección de recogida y los detalles de la recogida para los tours reservados con Casa Venturas (directamente o a través de un socio de reservas como Viator).',
            '<strong>Cómo unirse:</strong> envíe PICKUP al +1 (787) 417-8721. El consentimiento no es una condición de compra.',
            '<strong>Frecuencia:</strong> la frecuencia de los mensajes varía, por lo general de 1 a 4 mensajes por reserva.',
            '<strong>Costo:</strong> pueden aplicarse tarifas de mensajes y datos.',
            '<strong>Baja:</strong> responda STOP en cualquier momento. Recibirá un mensaje de confirmación y ningún mensaje más. Responda START para volver a suscribirse.',
            `<strong>Ayuda:</strong> responda HELP, o escriba a <a href="mailto:${email}" class="text-[#248D6C] hover:underline">${email}</a>.`,
            '<strong>Operadores:</strong> los operadores no son responsables de los mensajes retrasados o no entregados.',
            '<strong>Privacidad:</strong> consulte nuestra Política de privacidad en <a href="https://casaventuras.com/privacy" class="text-[#248D6C] hover:underline">https://casaventuras.com/privacy</a>.',
          ],
        },
      ],
    },
  ],
}

export const cookies: LegalPage = {
  lastUpdated: '2026-12-04',
  metaDescription:
    'Cómo usa Casa Venturas las cookies: necesarias para la seguridad, Google Analytics y Google Ads opcionales tras consentimiento, y cookies de Bókun al reservar.',
  introHtml: `Esta Política de Cookies explica cómo Casa Venturas y sus proveedores usan cookies y tecnologías similares cuando visita ${siteUrl}. Complementa nuestra <a href="/privacy" class="text-[#248D6C] hover:underline">Política de Privacidad</a>.`,
  sections: [
    {
      n: '1',
      title: 'Qué son las cookies',
      blocks: [
        { kind: 'p', html: 'Las cookies son pequeños archivos de texto que su navegador guarda en su dispositivo cuando visita un sitio. Permiten al sitio recordar información entre páginas o sesiones: un token de sesión, un idioma elegido, un paso de reserva. Tecnologías similares incluyen localStorage, sessionStorage y píxeles; las tratamos todas igual en esta política.' },
      ],
    },
    {
      n: '2',
      title: 'Cookies que ponemos nosotros',
      blocks: [
        {
          kind: 'ul',
          items: [
            '<strong>Analítica, solo tras consentimiento</strong>: cuando hace clic en <em>Aceptar</em> en el banner de cookies, activamos Google Analytics 4 (ID de medición <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">G-02DN83KF2B</code>) que pone cookies llamadas <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">_ga</code> y <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">_ga_*</code> en su navegador para contar visitas y entender cómo se llega al sitio. Las IPs se anonimizan. Conservación: 14 meses. Si hace clic en <em>Rechazar</em> o no interactúa con el banner, no se ponen cookies de GA y solo se envían pings agregados sin identificador. Puede cambiar de opinión en cualquier momento borrando el almacenamiento del navegador para este sitio para volver a mostrar el banner.',
            '<strong>Publicidad, solo tras el Aceptar actual</strong>: el mismo Aceptar activa también Google Ads (Google LLC) para la medición de conversiones y la publicidad personalizada. Google puede poner cookies de Google Ads (prefijo <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">_gcl_</code> y cookies de doubleclick.net). No listamos aquí cada nombre ni cada duración, porque la lista publicada por Google cambia. Rechazar, o no haber elegido, deja el almacenamiento publicitario denegado. Un Aceptar anterior limitado a la audiencia no activa las cookies publicitarias: el banner vuelve a pedir el consentimiento. Para retirar el consentimiento, borre el almacenamiento del navegador de este sitio para que vuelva el banner. No hay un botón de retirada aparte.',
            '<strong>Estado del consentimiento</strong>: una sola entrada en <em>localStorage</em> <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">cv-analytics-consent</code> guarda <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">denied</code> o <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">granted-v2</code>. Un valor antiguo <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">granted</code> significa solo audiencia y vuelve a mostrar el banner. No es una cookie y no se envía a ningún servidor.',
            '<strong>Chat con Cavi (en sesión)</strong>: el <em>localStorage</em> del navegador conserva su conversación con Cavi (nuestro guía AI) durante una pestaña, borrado automáticamente al cerrarla.',
          ],
        },
      ],
    },
    {
      n: '3',
      title: 'Cookies estrictamente necesarias (proveedor de hosting)',
      blocks: [
        { kind: 'p', html: `Cloudflare, que aloja y protege ${siteUrl}, puede poner algunas cookies estrictamente necesarias como <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">__cf_bm</code> (mitigación de bots) y <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">cf_clearance</code> (anti-abuso). Existen solo por seguridad e integridad del sitio. No le identifican personalmente, no le rastrean entre sitios, y no se pueden desactivar sin romper el sitio.` },
      ],
    },
    {
      n: '4',
      title: 'Cookies de terceros (socio de reservas)',
      blocks: [
        { kind: 'p', html: 'Cuando interactúa con un widget de reserva, una ventana de checkout o un calendario de disponibilidad en las páginas de tour, el widget es servido por Bókun (empresa de TripAdvisor) desde <code class="bg-[#F5F5F5] px-1.5 py-0.5 text-[12px]">widgets.bokun.io</code>. Bókun puede poner cookies en su propio dominio para recordar la fecha elegida, el número de personas y la sesión de checkout. Estas cookies se rigen por las políticas de Bókun, no por la nuestra. No recibimos de Bókun ningún identificador persistente más allá del número de reserva.' },
      ],
    },
    {
      n: '5',
      title: 'Lo que no usamos',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Sin Meta Pixel, sin rastreo de Facebook.',
            'Sin otra red publicitaria que Google Ads, y Google Ads solo tras el Aceptar actual.',
            'Sin grabación de sesión (Hotjar, FullStory, etc.).',
            'Sin fingerprinting. Las cookies de Google Ads entre sitios (doubleclick.net) solo se ponen tras el Aceptar actual.',
          ],
        },
      ],
    },
    {
      n: '6',
      title: 'Sus opciones',
      blocks: [
        {
          kind: 'ul',
          items: [
            '<strong>Ajustes del navegador</strong>: cualquier navegador moderno permite bloquear o borrar cookies por sitio. Como no dependemos de cookies propias para el funcionamiento, bloquearlas no rompe el sitio.',
            '<strong>Do Not Track (DNT)</strong>: respetamos la señal DNT. Si DNT o Global Privacy Control está activo, el almacenamiento analítico y el almacenamiento publicitario siguen denegados.',
            '<strong>Global Privacy Control (GPC)</strong>: respetamos las señales GPC y las tratamos como una opción de exclusión válida para residentes de California bajo CCPA / CPRA.',
            '<strong>Cookies de terceros de Bókun</strong>: para bloquearlas, evite interactuar con los widgets de reserva, o configure su navegador para bloquear cookies de terceros globalmente.',
          ],
        },
      ],
    },
    {
      n: '7',
      title: 'Residentes UE / EEE / Reino Unido',
      blocks: [
        { kind: 'p', html: 'Para visitantes del Espacio Económico Europeo, el Reino Unido o Suiza: solo las cookies <em>estrictamente necesarias</em> (seguridad de Cloudflare) se ponen sin consentimiento. Google Analytics y Google Ads se cargan con el <strong>Consent Mode v2</strong> de Google en estado <em>denegado</em> por defecto. No se escribe ninguna cookie analítica ni publicitaria hasta que hace clic en el <em>Aceptar</em> actual. Un Aceptar anterior limitado a la audiencia no autoriza cookies publicitarias. Las cookies de terceros de Bókun solo se ponen cuando usted interactúa activamente con un widget de reserva, lo que se considera consentimiento por acción bajo la Directiva ePrivacy. Puede retirar su consentimiento en cualquier momento borrando el almacenamiento del navegador para este sitio (el banner vuelve; no hay un botón de retirada aparte) o desde los ajustes del navegador.' },
      ],
    },
    {
      n: '8',
      title: 'Ley aplicable',
      blocks: [
        { kind: 'p', html: 'Esta política está diseñada para cumplir con:' },
        {
          kind: 'ul',
          items: [
            'Ley 39 de Puerto Rico (Notificación de Política de Privacidad) y Ley 111-2005 (seguridad de datos).',
            'California Online Privacy Protection Act (CalOPPA) y CCPA / CPRA.',
            'Directiva ePrivacy UE (art. 5.3) y GDPR para residentes del EEE.',
            'Privacy and Electronic Communications Regulations (PECR) del Reino Unido.',
          ],
        },
      ],
    },
    {
      n: '9',
      title: 'Cambios en esta política',
      blocks: [
        { kind: 'p', html: 'Podemos actualizar esta política de vez en cuando, generalmente cuando añadimos o retiramos un servicio que pone cookies. La fecha "Última actualización" refleja la revisión más reciente. La revisión del 2026-04-26 introdujo Google Analytics 4 con el Consent Mode v2 de Google en estado denegado por defecto y el banner de cookies que ve en la primera visita. La revisión del 2026-12-04 añade Google Ads después de un nuevo Aceptar y vuelve a pedir el consentimiento cuando un Aceptar anterior solo cubría la audiencia. Para cambios materiales que añadan nuevas categorías de cookies, publicaremos un aviso y, si la ley lo exige, pediremos su consentimiento antes de activarlas.' },
      ],
    },
    {
      n: '10',
      title: 'Contacto',
      blocks: [
        { kind: 'p', html: `Preguntas sobre cookies o sobre esta política:<br />Casa Venturas, San Juan, Puerto Rico<br /><a href="mailto:${email}" class="text-[#248D6C] hover:underline">${email}</a>, ${phone}` },
      ],
    },
  ],
}
