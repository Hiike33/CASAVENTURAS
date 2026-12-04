// lib/utm.ts
// Garde la source du visiteur (UTM + gclid) pendant 30 jours, pour pouvoir
// l'attacher à la réservation Bokun (notes ou champ interne) et la retrouver
// dans tes propres exports, indépendamment de GA4.

const KEY = "cv_attribution";
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours
const PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
] as const;

export type Attribution = Partial<Record<(typeof PARAMS)[number], string>> & {
  landing_page?: string;
  captured_at?: number;
};

/** À appeler au chargement de chaque page (fait par <Analytics />). */
export function captureAttribution() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const found: Attribution = {};
  for (const p of PARAMS) {
    const v = url.searchParams.get(p);
    if (v) found[p] = v;
  }
  // On n'écrase que si la visite arrive avec une nouvelle source (dernier clic)
  if (Object.keys(found).length === 0) return;
  found.landing_page = url.pathname;
  found.captured_at = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    /* stockage indisponible */
  }
}

/** Source à joindre à la réservation. Vide si absente ou expirée. */
export function getAttribution(): Attribution {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const a = JSON.parse(raw) as Attribution;
    if (!a.captured_at || Date.now() - a.captured_at > TTL_MS) return {};
    return a;
  } catch {
    return {};
  }
}

/** Version texte courte, pratique pour un champ « notes » Bokun. */
export function attributionNote(): string {
  const a = getAttribution();
  if (!a.utm_source && !a.gclid) return "";
  return [
    a.utm_source && `src=${a.utm_source}`,
    a.utm_medium && `med=${a.utm_medium}`,
    a.utm_campaign && `cmp=${a.utm_campaign}`,
    a.gclid && "gclid=yes",
  ]
    .filter(Boolean)
    .join(" ");
}
