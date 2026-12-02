# Data Retention Enforcement Plan — Casa Venturas

**Status** : Phase 0 active (documentation-only). Phase 1 planned for Q3 2026.
**Owner** : Casa Venturas (data controller). Operational lead : Stan / Elie / Hugo Brkley.
**Last review** : 2026-05-29.
**ADR** : decisions.md D-053.

---

## 1. Why this plan exists

Privacy Policy `lib/cms/data/legal.{en,fr,es}.ts` section 5 promises three retention durations :

| Category | Promised retention | Source |
|----------|--------------------|--------|
| Booking records | 7 years (US tax retention requirement) | privacy §5 |
| Contact form messages | up to 2 years | privacy §5 |
| Server logs | up to 30 days | privacy §5 |

The `/audit-privacy-policy` audit (2026-05-29) identified a **CRITICAL** gap : these durations are promised but **no code enforces them**. Risk : GDPR Art 5(1)(e) storage limitation + CCPA §1798.105 right to deletion + PR Act 111-2005.

This plan documents the enforcement strategy across three phases, allowing Casa Venturas to demonstrate "accountability" per GDPR Art 5(2) even while Phase 1 implementation is pending.

---

## 2. Data ownership map

A key architectural insight : **Casa Venturas does NOT store user data directly**. All data is held by third-party processors. This means retention enforcement is fundamentally an **orchestration + DPA contract** problem, not a database DELETE problem.

```
┌─────────────────────────────────────────────────────────────────┐
│ Casa Venturas (cv-next Next.js app on Cloudflare Workers)        │
│                                                                  │
│  No local database. No KV. No D1. No R2.                         │
│  All user data flows to processors via authenticated APIs.       │
└─────────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
   ┌─────────┐         ┌─────────┐         ┌─────────────┐
   │  Bokun  │         │ Resend  │         │  Cloudflare │
   │         │         │         │         │             │
   │ Bookings│         │ Contact │         │ Workers     │
   │ + Stripe│         │ emails  │         │ Logs        │
   │  cards  │         │ (trans- │         │ + DDoS logs │
   │         │         │ actional│         │             │
   │ 7y      │         │ ≤ 2y    │         │ ≤ 30d       │
   └─────────┘         └─────────┘         └─────────────┘
```

Sub-processors out of scope of this plan : Stripe (controlled by Bokun's PCI-DSS scope), Google Analytics 4 (own retention 14 months, set in GA admin console), Nominatim (no persistent storage — query/response only), YouTube (no Casa-side storage — embeds only).

---

## 3. Phase 0 — Documentation-only (active 2026-05-29)

### 3.1 What's done

- `decisions.md` D-053 ADR (this plan's authoritative record)
- `docs/data-retention-plan.md` (this file)
- Audit trail : `/audit-privacy-policy` 2026-05-29 + Explore subagent feasibility audit (read-only)

### 3.2 Interim enforcement (manual, while Phase 1 is in flight)

| Category | Mechanism | Frequency | Responsible |
|----------|-----------|-----------|-------------|
| Bookings > 7 years | Manual purge via Bokun dashboard (Account → Activity Log → bulk delete by date filter) | Annual (December of each year) | Stan |
| Contact emails > 2 years | Manual GDPR-request to Resend support (support@resend.com cite DPA) for bulk delete by recipient/date filter | On request OR annual | Stan |
| Server logs > 30 days | Cloudflare default Workers log TTL is ~7 days (free tier) → already compliant. If Logpush activated, configure TTL in CF dashboard | One-time config | Stan |

### 3.3 Legal coverage rationale

GDPR Art 5(2) requires the controller to be "responsible for, and able to demonstrate compliance with" the principles in Art 5(1). A written plan + audit trail + identified responsible party + documented schedule = demonstration of accountability, even before full automation.

CCPA §1798.105 right to deletion is honoured via the existing `/privacy` policy contact email (legal.en.ts:96) which routes to a 30-day manual response window. The interim manual purge schedule covers proactive deletion.

PR Act 111-2005 imposes a 10-day breach notification window (privacy.en.ts:105) but does NOT require automated retention enforcement — written policy + manual schedule suffices.

---

## 4. Phase 1 — Implementation (ETA Q3 2026)

### 4.1 Scope

| Component | File | Effort |
|-----------|------|--------|
| Bookings purge endpoint | `app/api/admin/purge/bookings/route.ts` | NEW |
| Contacts purge handler | `app/api/admin/purge/contacts/route.ts` | NEW (delegates to Resend support flow) |
| Logs TTL config | `wrangler.jsonc` `[observability]` + Logpush | CONFIG |
| Scheduler | `wrangler.jsonc` `"crons": ["0 3 1 * *"]` (1st of month 03:00 UTC) | CONFIG |
| Bokun DELETE wrapper | `lib/bokun/client.ts` add `bokunDelete(path)` | EXTEND |
| Audit log | Cloudflare D1 table `purge_audit` OR JSONL streamed via Logpush | NEW |
| Admin auth | API key in CF secrets + IP allowlist | NEW |
| Tests | unit Bokun DELETE signing + integration cron invocation + audit log assertions | NEW |

### 4.2 Bokun API research checkpoints (before Phase 1 kickoff)

- [ ] Confirm Bokun API endpoint `DELETE /bookings/{id}` exists and is HMAC-signable via existing `bokunFetch()` helper
- [ ] Confirm Bokun retains an audit log of deletions (irreversibility risk mitigation)
- [ ] Confirm DPA Bokun (signed 2026-XX-XX) allows controller-initiated deletion (vs only processor-side data subject requests)
- [ ] Confirm tax audit defensibility : DELETE booking record after 7 years = compliant with IRS 26 USC §6001 (records retention)

### 4.3 Cron design

```jsonc
// wrangler.jsonc (Phase 1)
{
  "triggers": {
    "crons": ["0 3 1 * *"]  // 1st of month 03:00 UTC
  }
}
```

Worker entry point `src/cron.ts` (or via Next.js custom server) :
1. Fetch all Bokun bookings older than `now - 7 years`
2. For each : POST audit log entry, then DELETE via Bokun API
3. On error : log + retry once, then alert via Resend transactional email to Stan
4. Return summary (count, duration, errors) to audit log

### 4.4 Roll-out plan

1. **Week 1** : Bokun API research + DPA confirmation + endpoints scaffold
2. **Week 2** : Cron implementation + audit log + tests
3. **Week 3** : Staging deploy (CF preview env) + dry-run on test bookings
4. **Week 4** : Prod deploy + first cron fire + sanity check + D-054 ADR

---

## 5. Phase 2 — Monitoring (optional, post Phase 1)

- `/api/admin/purge/status` endpoint : returns last run timestamp, count of records purged per category, error history
- Email alert via Resend if cron fails or rate-limited
- Public dashboard `/admin` (auth-gated) showing retention metrics

---

## 6. Risks & mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| Tax audit : DELETE booking 7y+1d violates IRS recordkeeping | Low | High | Confirm Bokun DPA allows audit-log-only mode. Document deletion timestamp + booking summary in Casa-side audit log before DELETE. |
| Bokun DELETE API unavailable/deprecated | Low | Medium | Fallback : manual Bokun dashboard purge (Phase 0 interim mechanism continues). |
| Cron fails silently (no alerting) | Medium | Medium | Email notification on failure (via Resend transactional). Log every invocation. Phase 2 dashboard surfaces failures. |
| GDPR/CCPA user request for deletion BEFORE cron runs | Medium | Low | Manual API endpoint override : `POST /api/admin/purge?bookingId=X` (requires identity verification). Documented response window 30 days per legal.en.ts:96. |
| Resend doesn't support programmatic DELETE → 2-year promise unfulfillable | Low | Low | Privacy policy already says "manual GDPR request available" implicitly via §6. Update privacy §5 in Phase 1 to add explicit "via Resend support" if needed. |
| Pre-promise risk : announcing "enforced monthly" in Privacy before Phase 1 ships | High if naive | Medium | DELIBERATELY avoided in Phase 0 (this plan). Privacy updates only when Phase 1 is live. |

---

## 7. Accountability artefacts (auditor-facing)

For any future DACO / CNIL / FTC inquiry, present these in this order :

1. `lib/cms/data/legal.{en,fr,es}.ts` — published policy (the promise)
2. `decisions.md` D-053 — strategic decision (the plan)
3. `docs/data-retention-plan.md` — this document (the architecture)
4. Phase 1 audit log (when active) — the proof of execution
5. Bokun DPA + Resend DPA + Cloudflare DPA — processor contracts
6. `/audit-privacy-policy` report 2026-05-29 — independent gap analysis

---

## 8. Refs

- decisions.md D-053 (this plan's ADR)
- decisions.md D-051 (DNT/GPC honoring — precedent for "no pre-promise" discipline)
- `/audit-privacy-policy` 2026-05-29 (Fix #4 of 5)
- GDPR Art 5(1)(e) storage limitation + Art 5(2) accountability
- CCPA Cal. Civ. Code §1798.105 right to deletion
- PR Act 111-2005 breach notification (10-day window)
- IRS 26 USC §6001 records retention (US tax basis for 7-year booking retention)
- Bokun API documentation (https://api.bokun.is, DELETE booking endpoint to confirm)
- Resend API documentation (https://resend.com/docs, no DELETE programmatic confirmed)
- Cloudflare Workers Logpush (https://developers.cloudflare.com/logs/logpush, TTL configurable)
