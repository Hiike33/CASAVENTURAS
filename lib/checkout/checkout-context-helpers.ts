/**
 * Pure helpers for useCheckoutContext error handling (D-035).
 *
 * Lives apart from the React hook so the classification logic can be
 * unit-tested under `node --test` without dragging React. Mirrors the
 * extraction pattern used for computeCategoryMax (D-034) and the
 * pure-helpers/hook split rationale in use-checkout-total.ts.
 *
 * Why classify : useCheckoutContext fetches /api/bokun/checkout-context
 * on mount + productId change. Three failure modes are distinct:
 *
 *   1. aborted   — AbortController.abort() fired on unmount or productId
 *                  change (rapid tour navigation). LEGITIMATE — silent.
 *   2. network   — fetch transport failure (DNS, CORS, TLS, server down).
 *                  Must log + surface to UI so user can retry / contact.
 *   3. malformed — server replied with non-JSON body (HTML 5xx page,
 *                  truncated stream). Distinct telemetry signal.
 *
 * The hook MUST short-circuit on `kind:'aborted'` BEFORE any log/setState
 * — otherwise navigating quickly between tours produces ghost error
 * banners (issue ② raised by independent verification of the S1 audit).
 */

export type CheckoutContextError =
  | { kind: 'aborted' }
  | { kind: 'network'; detail: string }
  | { kind: 'malformed'; detail: string }

/**
 * Classify an unknown error thrown from the checkout-context fetch chain.
 *
 * Priority: AbortError is checked FIRST so a TypeError-subclassed abort
 * (rare but possible) still classifies as aborted — preserves the
 * silent-on-abort contract regardless of error class hierarchy.
 *
 * For non-Error inputs (string, undefined, null, number) the classifier
 * falls back to `network` with a best-effort detail string — better to
 * mis-route to "network" than to swallow the signal entirely.
 */
export function classifyCheckoutContextError(err: unknown): CheckoutContextError {
  // Step 1: AbortError short-circuit (issue ② of audit verification).
  if (err !== null && typeof err === 'object' && 'name' in err && (err as { name: unknown }).name === 'AbortError') {
    return { kind: 'aborted' }
  }
  // Step 2: SyntaxError → malformed response.
  if (err instanceof SyntaxError) {
    return { kind: 'malformed', detail: err.message }
  }
  // Step 3: Any Error subclass → network.
  if (err instanceof Error) {
    return { kind: 'network', detail: err.message }
  }
  // Step 4: Non-Error throws (string, number, plain object).
  if (typeof err === 'string') {
    return { kind: 'network', detail: err }
  }
  return { kind: 'network', detail: 'unknown' }
}
