import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function source(path: string): string {
  return readFileSync(resolve(root, path), 'utf8')
}

test('deploy job sets the account id OpenNext reads and cannot sit on R2 populate', () => {
  const workflow = source('.github/workflows/deploy-cloudflare.yml')
  assert.match(workflow, /timeout-minutes:\s*15/)
  // ensureR2Bucket reads this env. It does not read wrangler.jsonc account_id.
  // The GitHub secret is blank, so the account wrangler already uses is literal.
  assert.match(workflow, /CLOUDFLARE_ACCOUNT_ID:\s*"42f1ff5c412f53c54404943fa9d8cdd3"/)
  assert.doesNotMatch(workflow, /secrets\.CLOUDFLARE_ACCOUNT_ID/)
  assert.doesNotMatch(workflow, /CLOUDFLARE_API_TOKEN:\s*"42f1ff5c/)

  const populateAt = workflow.indexOf('- name: Populate remote R2 incremental cache')
  const deployAt = workflow.indexOf('- name: Deploy to Cloudflare Workers')
  assert.ok(populateAt > 0)
  assert.ok(deployAt > populateAt)
  const populateStep = workflow.slice(populateAt, deployAt)
  assert.match(populateStep, /timeout-minutes:\s*3/)
  assert.match(populateStep, /npx opennextjs-cloudflare populateCache remote/)
  assert.doesNotMatch(populateStep, /opennextjs-cloudflare deploy/)

  const after = workflow.slice(deployAt)
  const stepEnd = after.indexOf('\n      - name:', 1)
  const step = stepEnd === -1 ? after : after.slice(0, stepEnd)
  assert.match(step, /OPEN_NEXT_DEPLOY:\s*"true"/)
  assert.match(step, /npx wrangler deploy/)
  assert.doesNotMatch(step, /opennextjs-cloudflare deploy/)
  assert.doesNotMatch(step, /populateCache/)

  const checkAt = workflow.indexOf('- name: Fail deploy if a sitemap URL is not 200')
  const rollbackAt = workflow.indexOf('- name: Roll back the worker if a sitemap URL is not 200')
  assert.ok(checkAt > deployAt)
  assert.ok(rollbackAt > checkAt)
  const checkStep = workflow.slice(checkAt, rollbackAt)
  assert.match(checkStep, /id:\s*sitemap-check/)
  assert.match(checkStep, /https:\/\/casaventuras\.elie-belkheir\.workers\.dev/)
  assert.match(checkStep, /https:\/\/casaventuras\.com/)
  assert.doesNotMatch(checkStep, /continue-on-error/)
  const rollbackEnd = workflow.indexOf('\n      - name:', rollbackAt + 1)
  const rollbackStep = workflow.slice(rollbackAt, rollbackEnd === -1 ? undefined : rollbackEnd)
  assert.match(rollbackStep, /failure\(\) && steps\.sitemap-check\.outcome == 'failure'/)
  assert.match(rollbackStep, /npx wrangler rollback --yes --message "sitemap check failed"/)
  assert.doesNotMatch(rollbackStep, /continue-on-error/)
})

test('bundled worker entry exports DOQueueHandler before migration v1 can apply', async () => {
  const worker = source('workers/index.ts')
  assert.match(
    worker,
    /export \{ DOQueueHandler \} from ['"]\.\.\/\.open-next\/\.build\/durable-objects\/queue\.js['"]/,
  )
  const wrangler = source('wrangler.jsonc')
  assert.match(wrangler, /"class_name":\s*"DOQueueHandler"/)
  assert.match(wrangler, /"tag":\s*"v1"/)
  assert.match(wrangler, /"new_sqlite_classes":\s*\[\s*"DOQueueHandler"\s*\]/)
  assert.doesNotMatch(wrangler, /account_id/)

  const result = await build({
    absWorkingDir: root,
    entryPoints: ['workers/index.ts'],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    metafile: true,
    logLevel: 'silent',
    external: ['cloudflare:workers'],
    plugins: [
      {
        name: 'open-next-stubs',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^node:/ }, args => ({
            path: args.path,
            external: true,
          }))
          pluginBuild.onResolve({ filter: /\.open-next\/worker\.js$/ }, () => ({
            path: 'open-next-worker',
            namespace: 'stub',
          }))
          pluginBuild.onResolve({ filter: /durable-objects\/queue\.js$/ }, () => ({
            path: 'do-queue',
            namespace: 'stub',
          }))
          pluginBuild.onLoad({ filter: /.*/, namespace: 'stub' }, args => {
            if (args.path === 'do-queue') {
              return {
                loader: 'js',
                contents: [
                  'import { DurableObject } from "cloudflare:workers";',
                  'export class DOQueueHandler extends DurableObject {',
                  '  constructor(ctx, env) { super(ctx, env); this.queueReady = true }',
                  '}',
                  '',
                ].join('\n'),
              }
            }
            return {
              loader: 'js',
              contents: 'export default { async fetch() { return new Response("ok") } }\n',
            }
          })
        },
      },
    ],
  })

  const entry = Object.values(result.metafile!.outputs).find(output => output.entryPoint)
  assert.ok(entry, 'bundle has an entrypoint')
  assert.ok(entry.exports.includes('DOQueueHandler'))
  assert.ok(entry.exports.includes('default'))
  const js = result.outputFiles?.[0]?.text ?? ''
  assert.match(js, /DOQueueHandler = class extends DurableObject|class DOQueueHandler extends DurableObject/)
  assert.match(js, /export\s*\{[^}]*\bDOQueueHandler\b/)
  assert.match(js, /from "cloudflare:workers"/)
})
