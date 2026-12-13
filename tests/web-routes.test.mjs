import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { Context } from '@deepseek-ai/cordis'
import WebServer from '@deepseek-ai/dsh-host-webserver'
import * as modeMod from '../lib/index.js'

test('the mode API owns exact authenticated routes ahead of the shared /api prefix', async t => {
  const home = mkdtempSync(join(tmpdir(), 'mode-mod-routes-'))
  process.env.DSH_HOME = home
  const ctx = new Context()
  t.after(async () => { await ctx.fiber.dispose(); rmSync(home, { recursive: true, force: true }) })
  const peer = { principal: { kind: 'owner' }, signal: new AbortController().signal }
  ctx.on('webserver/authorize', () => ({ kind: 'allow', peer }))
  await ctx.plugin(WebServer, { host: '127.0.0.1', port: 0 })
  ctx.webServer.register({ kind: 'prefix', path: '/api', handler: (_req, res) => { res.writeHead(404); res.end() } })
  ctx.provide('agents', { list: () => [] })
  ctx.provide('agentPresets', {})
  ctx.provide('sessionProjections', { register: async () => ({ stateOf: () => [], dispose: async () => {} }) })
  const plugin = await ctx.plugin(modeMod)
  const call = (path, init) => fetch(ctx.webServer.getOrigin() + '/api/mode-mod/' + path, {
    signal: AbortSignal.timeout(4000), ...init,
  })
  for (const endpoint of ['state', 'prompts', 'languages']) {
    assert.equal((await call(endpoint)).status, 200, endpoint)
    assert.equal((await call(endpoint, { method: 'POST' })).status, 405)
  }
  for (const endpoint of ['goal', 'project', 'prompt', 'language', 'language-selection']) {
    assert.equal((await call(endpoint)).status, 405, endpoint)
  }
  peer.principal.kind = 'guest'
  assert.equal((await call('prompts')).status, 403)
  peer.principal.kind = 'owner'
  await plugin.dispose()
  assert.equal((await call('prompts')).status, 404)
})
