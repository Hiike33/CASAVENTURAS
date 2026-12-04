import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// A push made with the workflow's GITHUB_TOKEN does not start deploy-cloudflare.yml
// (on: push). The refresh workflow must dispatch that deploy itself after the
// snapshot push, and only then. Decision: D-057.

const HERE = fileURLToPath(new URL('.', import.meta.url))
const ROOT = resolve(HERE, '../..')
const REFRESH_PATH = resolve(ROOT, '.github/workflows/refresh-bokun-snapshot.yml')
const DEPLOY_PATH = resolve(ROOT, '.github/workflows/deploy-cloudflare.yml')

const refresh = readFileSync(REFRESH_PATH, 'utf-8')
const deploy = readFileSync(DEPLOY_PATH, 'utf-8')

test('refresh job can push and can create a workflow_dispatch (D-057)', () => {
  const permissions = refresh.split('permissions:')[1]?.split('env:')[0] ?? ''
  assert.match(permissions, /contents:\s*write/)
  assert.match(permissions, /actions:\s*write/)
})

test('Cloudflare deploy is dispatched only after a snapshot push (D-057)', () => {
  const unchanged = refresh.slice(
    refresh.indexOf('No snapshot changes'),
    refresh.indexOf('git config'),
  )
  assert.match(unchanged, /pushed=false/)
  assert.match(unchanged, /exit 0/)
  assert.equal(unchanged.includes('gh workflow run'), false)

  const pushAt = refresh.indexOf('git push')
  assert.ok(pushAt > 0, 'snapshot step must push the commit')
  const afterPush = refresh.slice(pushAt)
  assert.match(afterPush, /pushed=true/)
  assert.match(afterPush, /if:\s*steps\.snapshot\.outputs\.pushed == 'true'/)
  assert.match(afterPush, /GH_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/)
  assert.equal(
    afterPush.split('gh workflow run deploy-cloudflare.yml --ref main').length - 1,
    1,
  )
})

test('refresh comment does not claim a token push cascades into the deploy (D-057)', () => {
  assert.equal(refresh.includes('cascades into deploy-cloudflare.yml'), false)
  assert.match(refresh, /GITHUB_TOKEN does not/)
})

test('deploy workflow accepts workflow_dispatch with no required inputs (D-057)', () => {
  assert.match(deploy, /workflow_dispatch:\n/)
  const dispatchBlock = deploy.split('workflow_dispatch:')[1]?.split('concurrency:')[0] ?? ''
  assert.equal(dispatchBlock.includes('inputs:'), false)
})
