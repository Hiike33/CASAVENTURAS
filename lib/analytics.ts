// lib/analytics.ts
// Suivi GA4 + conversion Google Ads pour casaventuras.com
// Les appels passent par window.dataLayer : un événement envoyé avant le
// chargement de gtag.js est mis en file d'attente, pas perdu.

declare global {
  interface Window {
    dataLayer: unknown[];
  }
}

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? ""; // ex. G-XXXXXXXXXX
export const GADS_ID = process.env.NEXT_PUBLIC_GADS_ID ?? ""; // ex. AW-123456789
export const GADS_PURCHASE_LABEL =
  process.env.NEXT_PUBLIC_GADS_PURCHASE_LABEL ?? ""; // ex. AbCdEfGhIjKlMnOp

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  // gtag.js attend l'objet `arguments`, pas un tableau
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

export type BookingItem = {
  id: string; // ID produit Bokun ou slug (ex. "el-yunque")
  name: string; // ex. "El Yunque Vivid Day Tour"
  price: number; // prix unitaire payé (après réduction)
  quantity: number; // nombre de participants
};

type CheckoutPayload = {
  value: number; // montant total payé, après code promo
  currency?: string; // "USD" par défaut
  coupon?: string; // ex. "VENTURAS15G"
  items: BookingItem[];
};

const toGaItem = (i: BookingItem) => ({
  item_id: i.id,
  item_name: i.name,
  price: i.price,
  quantity: i.quantity,
});

const normCoupon = (c?: string) => (c ? c.trim().toUpperCase() : undefined);

/** À appeler quand le client clique sur « Pay & confirm booking ». */
export function trackBeginCheckout(p: CheckoutPayload) {
  gtag("event", "begin_checkout", {
    value: p.value,
    currency: p.currency ?? "USD",
    coupon: normCoupon(p.coupon),
    items: p.items.map(toGaItem),
  });
}

/**
 * À appeler UNE fois, après confirmation du paiement Stripe ET de la
 * réservation Bokun. transactionId = code de confirmation Bokun.
 * Protégé contre les doubles envois (re-render, rechargement de page).
 */
export function trackPurchase(p: CheckoutPayload & { transactionId: string }) {
  const key = `cv_purchase_${p.transactionId}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    // stockage indisponible : on envoie quand même
  }

  const currency = p.currency ?? "USD";
  const coupon = normCoupon(p.coupon);

  // 1) GA4 : analyse (source, campagne, code promo, CA)
  gtag("event", "purchase", {
    transaction_id: p.transactionId,
    value: p.value,
    currency,
    coupon,
    items: p.items.map(toGaItem),
  });

  // 2) Google Ads : conversion directe (optimisation de la campagne)
  if (GADS_ID && GADS_PURCHASE_LABEL) {
    gtag("event", "conversion", {
      send_to: `${GADS_ID}/${GADS_PURCHASE_LABEL}`,
      value: p.value,
      currency,
      transaction_id: p.transactionId,
    });
  }
}
