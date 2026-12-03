import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import Breadcrumb from '@/components/Breadcrumb'
import SchemaOrg from '@/components/SchemaOrg'
import { Link } from '@/i18n/navigation'
import { siteConfigFor } from '@/lib/cms/client'
import { localizedAlternates } from '@/lib/seo/alternates'
import type { Locale } from '@/i18n/routing'

type Props = { params: Promise<{ locale: Locale }> }

const SMS_HREF = 'sms:+17874178721?body=PICKUP'
const SMS_NUMBER = '+1 (787) 417-8721'
const REPLY =
  'Casa Venturas: Thanks! Please reply with your pickup address (hotel or Airbnb) for your tour. Msg frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help.'

const COPY = {
  en: {
    metaTitle: 'SMS Booking Notifications',
    metaDescription:
      'How to sign up for Casa Venturas booking text messages. Text PICKUP for pickup address confirmation. Reply STOP to opt out, HELP for help.',
    eyebrow: 'SMS',
    title: 'Casa Venturas SMS Booking Notifications',
    intro:
      'Casa Venturas (CASAVENTURAS LLC) uses text messages to confirm the pickup address for guests booked on our tours (El Yunque rainforest, catamaran to Vieques), whether the tour was booked on casaventuras.com or through a booking partner such as Viator.',
    howTitle: 'How to sign up',
    howLead: 'Text PICKUP to',
    consent:
      'By texting PICKUP, you agree to receive booking-related text messages from Casa Venturas about your tour (pickup address confirmation and pickup details). Message frequency varies, usually 1–4 messages per booking. Msg & data rates may apply. Reply STOP to opt out at any time, HELP for help. Consent is not a condition of purchase; you can still take your tour without signing up for texts.',
    receiveTitle: 'What you will receive',
    receiveLead: 'After you text PICKUP, we reply:',
    neverMarketing: 'We never send marketing or promotional messages through this program.',
    optTitle: 'Opt out and help',
    optItems: [
      'Reply STOP to stop receiving messages. You will get one confirmation and no further texts.',
      'Reply HELP for help, or email micasaventuras@gmail.com.',
      'Carriers are not liable for delayed or undelivered messages.',
    ],
    privacyTitle: 'Privacy',
    privacyLead:
      'We do not sell or share your SMS opt-in data or personal information with third parties for marketing purposes. See our',
    privacyPolicy: 'Privacy Policy',
    privacyAnd: 'and',
    terms: 'Terms & Conditions',
  },
  fr: {
    metaTitle: 'Notifications de réservation par SMS',
    metaDescription:
      'Comment recevoir les SMS de réservation Casa Venturas. Envoyez PICKUP pour confirmer l’adresse de prise en charge. Répondez STOP pour vous désinscrire, HELP pour de l’aide.',
    eyebrow: 'SMS',
    title: 'Notifications de réservation par SMS Casa Venturas',
    intro:
      'Casa Venturas (CASAVENTURAS LLC) utilise les SMS pour confirmer l’adresse de prise en charge des voyageurs inscrits à nos tours (forêt tropicale d’El Yunque, catamaran vers Vieques), que le tour ait été réservé sur casaventuras.com ou via un partenaire de réservation tel que Viator.',
    howTitle: 'Comment s’inscrire',
    howLead: 'Envoyez PICKUP au',
    consent:
      'En envoyant PICKUP, vous acceptez de recevoir des SMS liés à votre réservation de la part de Casa Venturas au sujet de votre tour (confirmation de l’adresse de prise en charge et détails de la prise en charge). La fréquence des messages varie, en général 1 à 4 messages par réservation. Des frais de message et de données peuvent s’appliquer. Répondez STOP pour vous désinscrire à tout moment, HELP pour obtenir de l’aide. Le consentement n’est pas une condition d’achat : vous pouvez participer au tour sans vous inscrire aux SMS.',
    receiveTitle: 'Ce que vous recevrez',
    receiveLead: 'Après avoir envoyé PICKUP, nous répondons :',
    neverMarketing: 'Nous n’envoyons jamais de messages marketing ou promotionnels dans le cadre de ce programme.',
    optTitle: 'Désinscription et aide',
    optItems: [
      'Répondez STOP pour ne plus recevoir de messages. Vous recevrez une confirmation, puis plus aucun SMS.',
      'Répondez HELP pour obtenir de l’aide, ou écrivez à micasaventuras@gmail.com.',
      'Les opérateurs ne sont pas responsables des messages retardés ou non délivrés.',
    ],
    privacyTitle: 'Confidentialité',
    privacyLead:
      'Nous ne vendons ni ne partageons vos données d’opt-in SMS ni vos informations personnelles avec des tiers à des fins de marketing. Consultez notre',
    privacyPolicy: 'politique de confidentialité',
    privacyAnd: 'et nos',
    terms: 'conditions générales',
  },
  es: {
    metaTitle: 'Notificaciones de reserva por SMS',
    metaDescription:
      'Cómo recibir los SMS de reserva de Casa Venturas. Envíe PICKUP para confirmar la dirección de recogida. Responda STOP para darse de baja, HELP para ayuda.',
    eyebrow: 'SMS',
    title: 'Notificaciones de reserva por SMS de Casa Venturas',
    intro:
      'Casa Venturas (CASAVENTURAS LLC) usa mensajes de texto para confirmar la dirección de recogida de los viajeros reservados en nuestros tours (bosque tropical de El Yunque, catamarán a Vieques), tanto si el tour se reservó en casaventuras.com como a través de un socio de reservas como Viator.',
    howTitle: 'Cómo inscribirse',
    howLead: 'Envíe PICKUP al',
    consent:
      'Al enviar PICKUP, acepta recibir mensajes de texto relacionados con su reserva de Casa Venturas sobre su tour (confirmación de la dirección de recogida y detalles de la recogida). La frecuencia de los mensajes varía, por lo general de 1 a 4 mensajes por reserva. Pueden aplicarse tarifas de mensajes y datos. Responda STOP para darse de baja en cualquier momento, HELP para obtener ayuda. El consentimiento no es una condición de compra: puede hacer el tour sin inscribirse a los mensajes.',
    receiveTitle: 'Qué recibirá',
    receiveLead: 'Después de enviar PICKUP, respondemos:',
    neverMarketing: 'Nunca enviamos mensajes de marketing o promocionales a través de este programa.',
    optTitle: 'Baja y ayuda',
    optItems: [
      'Responda STOP para dejar de recibir mensajes. Recibirá una confirmación y ningún mensaje más.',
      'Responda HELP para obtener ayuda, o escriba a micasaventuras@gmail.com.',
      'Los operadores no son responsables de los mensajes retrasados o no entregados.',
    ],
    privacyTitle: 'Privacidad',
    privacyLead:
      'No vendemos ni compartimos sus datos de opt-in por SMS ni su información personal con terceros para fines de marketing. Consulte nuestra',
    privacyPolicy: 'Política de privacidad',
    privacyAnd: 'y los',
    terms: 'Términos y condiciones',
  },
} as const

function withKeywords(text: string): ReactNode[] {
  const parts = text.split(/(PICKUP|STOP|HELP|START)/g)
  return parts.map((part, i) =>
    part === 'PICKUP' || part === 'STOP' || part === 'HELP' || part === 'START'
      ? <strong key={i}>{part}</strong>
      : part,
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const copy = COPY[locale] ?? COPY.en
  const siteConfig = siteConfigFor(locale)
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: localizedAlternates('/sms', locale, siteConfig.url),
    robots: { index: true, follow: true },
    openGraph: {
      title: `${copy.title}`,
      description: copy.metaDescription,
      url: `${siteConfig.url}/sms`,
      type: 'website',
    },
  }
}

export default async function SmsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const copy = COPY[locale] ?? COPY.en

  return (
    <>
      <SchemaOrg
        webPage={{ path: '/sms', name: copy.title, dateModified: '2026-05-29' }}
        locale={locale}
      />
      <Breadcrumb
        items={[
          { name: 'Home', url: '/' },
          { name: 'SMS', url: '/sms' },
        ]}
      />
      <Nav />
      <main>
        <section className="bg-white pt-[120px] pb-14 px-6 md:px-[52px] border-b border-[#E5E5E5]">
          <p className="text-[10px] font-medium tracking-[0.26em] uppercase text-[#248D6C] mb-4 flex items-center gap-3">
            <span className="inline-block w-7 h-px bg-[#248D6C]" />
            {copy.eyebrow}
          </p>
          <h1
            className="text-[#111] font-light leading-none tracking-tight max-w-4xl"
            style={{ fontSize: 'clamp(36px, 5vw, 64px)' }}
          >
            {copy.title}
          </h1>
        </section>

        <section className="bg-white px-6 md:px-12 lg:px-16 xl:px-24 py-16 md:py-24 max-w-[860px]">
          <p className="text-[15px] font-light text-[#4F4F4E] leading-[1.85] mb-12">
            {withKeywords(copy.intro)}
          </p>

          <h2 className="text-[#111] text-[22px] md:text-[26px] font-light tracking-tight mb-4">
            {copy.howTitle}
          </h2>
          <p className="text-[15px] font-light text-[#4F4F4E] leading-[1.85] mb-4">
            {withKeywords(copy.howLead)}{' '}
            <a href={SMS_HREF} className="text-[#248D6C] hover:underline font-medium">
              <strong>{SMS_NUMBER}</strong>
            </a>
            .
          </p>
          <p className="text-[15px] font-light text-[#4F4F4E] leading-[1.85] mb-12">
            {withKeywords(copy.consent)}
          </p>

          <h2 className="text-[#111] text-[22px] md:text-[26px] font-light tracking-tight mb-4">
            {copy.receiveTitle}
          </h2>
          <p className="text-[15px] font-light text-[#4F4F4E] leading-[1.85] mb-4">
            {withKeywords(copy.receiveLead)}
          </p>
          <blockquote className="border-l-2 border-[#248D6C] bg-[#FAFAFA] px-5 py-4 mb-4 text-[15px] font-light text-[#4F4F4E] leading-[1.85]">
            {REPLY}
          </blockquote>
          <p className="text-[15px] font-light text-[#4F4F4E] leading-[1.85] mb-12">
            {withKeywords(copy.neverMarketing)}
          </p>

          <h2 className="text-[#111] text-[22px] md:text-[26px] font-light tracking-tight mb-4">
            {copy.optTitle}
          </h2>
          <ul className="space-y-2.5 mb-12">
            {copy.optItems.map(item => (
              <li key={item} className="flex items-start gap-3 text-[15px] font-light text-[#4F4F4E] leading-[1.85]">
                <span className="inline-block w-1.5 h-1.5 bg-[#111] mt-2.5 flex-shrink-0" aria-hidden />
                {withKeywords(item)}
              </li>
            ))}
          </ul>

          <h2 className="text-[#111] text-[22px] md:text-[26px] font-light tracking-tight mb-4">
            {copy.privacyTitle}
          </h2>
          <p className="text-[15px] font-light text-[#4F4F4E] leading-[1.85]">
            {withKeywords(copy.privacyLead)}{' '}
            <Link href="/privacy" className="text-[#248D6C] hover:underline">
              {copy.privacyPolicy}
            </Link>{' '}
            {copy.privacyAnd}{' '}
            <Link href="/terms" className="text-[#248D6C] hover:underline">
              {copy.terms}
            </Link>
            .
          </p>
        </section>
      </main>
      <Footer />
    </>
  )
}
