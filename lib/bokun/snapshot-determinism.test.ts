import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// The committed Bokun snapshot must be a pure function of upstream business
// data (prices, daysOfWeek, startTimes, cancellationHours). Any field that
// changes on every fetch run (e.g. a `fetchedAt` timestamp) breaks the
// diff-based auto-commit gate in .github/workflows/refresh-bokun-snapshot.yml,
// producing ~85% noise commits and triggering wasteful Cloudflare redeploys.
//
// Audit reference: ccs-metacertif-audit 2026-05-25 — 127 cron commits since
// init, 30-sample run showed 26/30 commits modified only timestamps.
// Decision: D-030 (snapshot determinism invariant).
//
// This invariant is enforced by reading the on-disk JSON, not the type def:
// the type allows `fetchedAt?` so existing fixtures keep working, but the
// shipped snapshot must be deterministic.

const HERE = fileURLToPath(new URL('.', import.meta.url))
const SNAPSHOT_PATH = resolve(HERE, '../cms/data/bokun-snapshot.json')

test('bokun-snapshot.json contains no per-run timestamps (determinism invariant — D-030)', () => {
  const content = readFileSync(SNAPSHOT_PATH, 'utf-8')
  assert.equal(
    content.includes('fetchedAt'),
    false,
    'bokun-snapshot.json must not contain `fetchedAt` field. ' +
      'If staleness tracking is needed, write it OUTSIDE the committed JSON ' +
      '(GH Actions output or gitignored file). See D-030 in decisions.md.',
  )
})

test('bokun-snapshot.json contains no other per-run mutable fields', () => {
  // Defensive: catch future drift if a contributor adds `lastFetched`,
  // `generatedAt`, `runId`, `cronTimestamp`, etc.
  const content = readFileSync(SNAPSHOT_PATH, 'utf-8')
  const bannedFields = ['lastFetched', 'generatedAt', 'runId', 'cronTimestamp', 'lastUpdated']
  for (const field of bannedFields) {
    assert.equal(
      content.includes(`"${field}"`),
      false,
      `bokun-snapshot.json must not contain \`${field}\` field (per-run mutable). See D-030.`,
    )
  }
})
