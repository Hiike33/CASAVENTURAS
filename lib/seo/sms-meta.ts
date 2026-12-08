import type { Locale } from '../../i18n/routing.ts'

/** Document title and meta description for /sms. The page H1 is separate. */
export const SMS_META: Record<Locale, { title: string; description: string }> = {
  en: {
    title: 'SMS Booking Notifications',
    description:
      'How to sign up for Casa Venturas booking text messages. Text PICKUP for pickup address confirmation. Reply STOP to opt out, HELP for help.',
  },
  fr: {
    title: 'Notifications de réservation par SMS',
    description:
      'SMS de réservation Casa Venturas : envoyez PICKUP pour confirmer la prise en charge. Répondez STOP pour vous désinscrire, HELP pour de l’aide.',
  },
  es: {
    title: 'Notificaciones de reserva por SMS',
    description:
      'Cómo recibir los SMS de reserva de Casa Venturas. Envíe PICKUP para confirmar la dirección de recogida. Responda STOP para darse de baja, HELP para ayuda.',
  },
}
