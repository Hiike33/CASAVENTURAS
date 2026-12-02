/**
 * Pure rules for CSRF Origin allowlist decisions (D-037).
 *
 * Split from same-origin.ts (which imports NextResponse from next/server,
 * incompatible with `node --test` runtime). Mirrors the pattern of
 * checkout-context-helpers.ts (D-035) split from use-checkout-context.ts.
 *
 * This module has ZERO Next.js dependency — pure data-in / data-out so
 * it runs under `node --test` and is fully unit-testable.
 *
 * Behaviour:
 *   - `origin === null` → allow (Origin absent ≠ CSRF; threat model is
 *     browser-borne, browsers always set Origin on cross-origin POST).
 *   - `origin` in default production allowlist → allow.
 *   - Local dev (NODE_ENV !== 'production') adds localhost:3737 / :3000.
 *   - Custom allowlist passed in: EXCLUSIVE — caller controls the literal set.
 *   - Malformed Origin (not parseable as URL) → reject.
 *
 * No wildcard expansion (D-037 v2 — security review 2026-05-27):
 *   Previously included `*.pages.dev` for "preview deploys" but :
 *   (a) Cloudflare Pages is a public service — anyone can register
 *       `evil-csrf.pages.dev` and bypass the check (MEDIUM CSRF bypass).
 *   (b) This project deploys on Cloudflare Workers (cf wrangler.jsonc
 *       `main: .open-next/worker.js`), NOT Pages. The pattern was never
 *       functionally needed — pure surface increase.
 *   If a preview origin becomes necessary later (e.g. `preview.casaventuras.com`),
 *   add it explicitly to PRODUCTION_ALLOWLIST or pass via env var — never
 *   a shared-TLD wildcard.
 */

const PRODUCTION_ALLOWLIST = [
  'https://casaventuras.com',
  'https://www.casaventuras.com',
] as const

const DEV_ALLOWLIST = [
  'http://localhost:3737',
  'http://localhost:3000',
] as const

export function defaultAllowlist(): string[] {
  if (process.env.NODE_ENV !== 'production') {
    return [...PRODUCTION_ALLOWLIST, ...DEV_ALLOWLIST]
  }
  return [...PRODUCTION_ALLOWLIST]
}

/**
 * Returns true if the `origin` header value is allowed.
 *
 * @param origin    The raw `Origin` header value (or null when absent).
 * @param allowlist Optional override of the default allowlist (literal set).
 */
export function isOriginAllowed(
  origin: string | null,
  allowlist?: string[],
): boolean {
  if (origin === null) return true // safe fallback — browsers always send Origin

  let normalized: string
  try {
    normalized = new URL(origin).origin
  } catch {
    return false // malformed → reject
  }

  const list = allowlist ?? defaultAllowlist()
  return list.includes(normalized)
}
