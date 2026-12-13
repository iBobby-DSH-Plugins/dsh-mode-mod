import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'
import SessionStore from '@deepseek-ai/dsh-session-store'
import SessionData from '@deepseek-ai/dsh-session-data-persisted'
import SessionProjections from '@deepseek-ai/dsh-session-projection'
import { Context } from '@deepseek-ai/cordis'
import { bindScopeParent, createScope } from '@deepseek-ai/dsh-scope'
import SystemPrompt, { PERSONA_SUFFIX_SECTION, renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import { apply } from '../lib/index.js'
import { COMMUNICATION_TEXT } from '../lib/guidance.js'

// The plugin reads and writes plugin data under DSH_HOME; keep the suite off
// the developer's real store.
process.env.DSH_HOME = mkdtempSync(join(tmpdir(), 'mode-mod-communication-'))
after(() => rmSync(process.env.DSH_HOME, { recursive: true, force: true }))

const SESSION = 'session-11111111-2222-3333-4444-555555555555'
/** Let the plugin's hydration and store writes settle before teardown. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 60))

/**
 * Real prompt registry and assembler. The preset and agent scopes use the
 * same native scope mechanism as agentPresets.recompose; a stand-in persona
 * suffix at the real anchor order stands in for @deepseek-ai/dsh-persona.
 */
async function setup() {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(SessionData)
  await ctx.plugin(SessionProjections)
  await ctx.plugin(SystemPrompt, {})
  const mint = async (key, parent) => {
    let scope
    await ctx.plugin(Object.assign(inner => { scope = createScope(inner, key) }, { inject: ['systemPrompt'] }))
    const binding = parent === undefined ? undefined : bindScopeParent(key, parent)
    key.ctx = scope.ctx
    return { scope, key, binding }
  }
  const preset = await mint({ id: 'standard' })
  const agentScope = await mint({ id: 'communication-agent' }, preset.key)
  preset.scope.ctx.systemPrompt.section({
    name: PERSONA_SUFFIX_SECTION,
    order: preset.scope.ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX'),
    text: 'PERSONA',
  })
  return { ctx, preset, agentScope }
}

/**
 * Fake Host context wiring one top-level Agent to the real agent scope, the
 * way the Host passes the live agent to every section on assembly.
 */
function host(agentScope) {
  const listeners = new Map()
  const effects = []
  let active = true
  let preset = 'standard'
  const registry = { composedPreset: () => preset }
  apply({
    logger: { warn: assert.fail, info() {} },
    get agentPresets() {
      if (!active) throw new Error('cannot get required service "agentPresets" in inactive context')
      return registry
    },
    webServer: { register: () => () => {} },
    // Language delivery is not exercised here; the projection seam is a no-op fake.
    get: (name) => (name === 'agents' ? { list: () => [] }
      : name === 'sessionProjections' ? { register: async () => ({ stateOf: () => [], dispose: async () => {} }) } : undefined),
    effect: (fn) => effects.push(fn()),
    on: (event, fn) => {
      const list = listeners.get(event) ?? []
      list.push(fn)
      listeners.set(event, list)
      return () => {}
    },
  }, { defaultGoal: 'prototype' })
  const agent = {
    id: 'communication-agent',
    session: { id: SESSION, header: {} },
    ctx: {
      get: (name) => ({ systemPrompt: agentScope.scope.ctx.systemPrompt, agentPresets: registry })[name],
      effect: (fn) => fn(),
    },
  }
  for (const fn of [...(listeners.get('agent/created') ?? [])]) fn({ agent })
  return {
    agent,
    assemble: () => agentScope.scope.ctx.systemPrompt.assemble({ scope: agentScope.key, agent }),
    preset: (value) => { preset = value },
    deactivate: () => { active = false },
    dispose: () => { active = false; effects.reverse().forEach((fn) => fn?.()) },
  }
}

test('the real assembler renders persona suffix, goal, then communication, and leaves it out on other presets', async () => {
  const h = await setup()
  const f = host(h.agentScope)
  try {
    // What the model receives: renderPrompt drops the sections that render empty.
    const prompt = async () => renderPrompt(await f.assemble())
    const communication = async () => (await f.assemble()).sections.find((section) => section.name === 'mode-mod:communication')
    await settle()
    const order = (await f.assemble()).sections.map((section) => section.name)
    assert.ok(order.indexOf(PERSONA_SUFFIX_SECTION) < order.indexOf('mode-mod:goal'), order.join(', '))
    assert.ok(order.indexOf('mode-mod:goal') < order.indexOf('mode-mod:communication'), order.join(', '))
    const rendered = await prompt()
    assert.ok(rendered.indexOf('PERSONA') < rendered.indexOf('# Rapid Prototyping'), rendered)
    assert.ok(rendered.indexOf('# Rapid Prototyping') < rendered.indexOf('## Communication'), rendered)
    // Standard carries no PTC guidance, so the communication style closes the prompt.
    assert.ok(rendered.endsWith(COMMUNICATION_TEXT), rendered)
    assert.equal((await communication()).text, COMMUNICATION_TEXT)
    assert.match(COMMUNICATION_TEXT, /^## Communication\n\nUse direct, natural, and precise language\./)

    for (const preset of ['ptc', 'cordis']) {
      f.preset(preset)
      assert.equal((await communication()).text, COMMUNICATION_TEXT)
    }
    for (const preset of ['minimal', 'web-research', 'web-research-ptc', '']) {
      f.preset(preset)
      assert.equal((await communication()).text, '', preset)
      assert.equal((await prompt()).includes('## Communication'), false, preset)
    }
    // The section reads the live agent registry, never the plugin's own context.
    f.preset('standard')
    f.deactivate()
    assert.equal((await communication()).text, COMMUNICATION_TEXT)
    // Disposing the plugin releases its registrations on the live agent scope;
    // only the registry's own rows and the stand-in persona remain.
    f.dispose()
    assert.deepEqual((await f.assemble()).sections.map((section) => section.name).filter((name) => name.startsWith('mode-mod:')), [])
  } finally {
    await settle()
    await h.ctx.fiber.dispose()
  }
})
