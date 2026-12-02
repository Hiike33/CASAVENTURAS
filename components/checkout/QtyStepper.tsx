// Numeric stepper (- N +) for guest count selection. Pure
// presentational component: state is owned by the parent.
//
// i18n strategy: this component renders bare − / + glyphs, so the
// aria-label is the ONLY semantic signal a screen reader hears. The
// caller MUST pass `decreaseLabel` + `increaseLabel` already translated
// (via useTranslations) — defaults fall back to English so a future
// caller that forgets them still ships valid (if untranslated) a11y.
// Keeping the strings as props instead of pulling next-intl here keeps
// QtyStepper pure-presentational and reusable outside CheckoutPanel.
//
// Upper-bound discipline (D-034): the `max` prop is optional but
// recommended for any caller that has a shared occupancy cap. When
// `value >= max`, the `+` button is disabled. This is the UI half of a
// two-layer defense — the caller's onChange should ALSO clamp the
// resulting value (DevTools bypass / programmatic .click() defense).
// See lib/checkout/checkout-totals::computeCategoryMax for the math
// when the cap is shared across multiple categories (El Yunque case).
//
// Extracted from components/CheckoutPanel.tsx during Phase 2A;
// aria-labels i18n-ised during P2-7d.

export default function QtyStepper({
  value,
  onChange,
  max,
  decreaseLabel = 'Decrease',
  increaseLabel = 'Increase',
}: {
  value: number
  onChange: (v: number) => void
  /** Upper bound — when value >= max, the + button is disabled. */
  max?: number
  decreaseLabel?: string
  increaseLabel?: string
}) {
  const btnClass =
    'w-7 h-7 flex items-center justify-center border border-[#E5E5E5] text-[#4F4F4E] hover:border-[#248D6C] hover:text-[#248D6C] transition-colors disabled:opacity-40 disabled:hover:border-[#E5E5E5] disabled:hover:text-[#4F4F4E]'
  const incrementDisabled = max !== undefined && value >= max
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 0}
        className={btnClass}
        aria-label={decreaseLabel}
      >
        −
      </button>
      <span className="text-[13px] font-medium text-[#111] w-5 text-center tabular-nums">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={incrementDisabled}
        className={btnClass}
        aria-label={increaseLabel}
      >
        +
      </button>
    </div>
  )
}
