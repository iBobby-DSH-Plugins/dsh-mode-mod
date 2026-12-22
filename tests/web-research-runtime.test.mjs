import assert from 'node:assert/strict'
import test from 'node:test'
import SessionStore from '@deepseek-ai/dsh-session-store'
import SessionData from '@deepseek-ai/dsh-session-data-persisted'
import SessionProjections from '@deepseek-ai/dsh-session-projection'
import { Context } from '@deepseek-ai/cordis'
import { createScope, bindScopeParent } from '@deepseek-ai/dsh-scope'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import Tools from '@deepseek-ai/dsh-tools'
import * as NativeRegistry from '@deepseek-ai/dsh-tool-registry-native'
import * as PtcRegistry from '@deepseek-ai/dsh-tool-registry-ptc'
import LlmRuntime, { LlmAdapter } from '@deepseek-ai/dsh-llm'
import { ToolStep } from '@deepseek-ai/dsh-tools/pipeline'
import * as Research from '../lib/web-research.js'

// Real registries/assembler/LLM service; only the remote model is scripted.
// Parent rebind uses the same native scope mechanism as agentPresets.recompose.
async function setup() {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(SessionData)
  await ctx.plugin(SessionProjections)
  await ctx.plugin(SystemPrompt, {})
  await ctx.plugin(Tools)
  await ctx.plugin(NativeRegistry)
  await ctx.plugin(LlmRuntime)
  const captured = []
  class Capture extends LlmAdapter {
    async *stream(options) { captured.push(options); yield { type: 'text-delta', text: 'ok' } }
  }
  ctx.llm.registerAdapter(['fixture'], new Capture())
  const mint = async (key, parent) => {
    let scope
    await ctx.plugin(Object.assign(inner => { scope = createScope(inner, key) }, { inject: ['tools', 'systemPrompt'] }))
    const binding = parent === undefined ? undefined : bindScopeParent(key, parent)
    key.ctx = scope.ctx
    return { scope, key, binding }
  }
  const standard = await mint({ id: 'standard' })
  const research = await mint({ id: 'web-research' })
  await research.scope.ctx.plugin(Research)
  const assemble = async agent => {
    const signal = new AbortController().signal
    const toolStep = ToolStep.capture(ctx.tools, agent)
    return ctx.systemPrompt.assemble({ scope: agent, toolStep, signal })
  }
  const names = async agent => {
    const { tools } = await assemble(agent)
    // Same assembled schemas supplied at the Agent request boundary; capture
    // the actual options arriving at LlmAdapter.stream, not raw registry.schemas.
    const signal = new AbortController().signal
    for await (const _ of ctx.llm.stream({ provider: 'fixture', model: 'model', messages: [], tools, signal })) { /* consume */ }
    return (captured.at(-1).tools ?? []).map(tool => tool.name)
  }
  const tool = (name, body = () => name) => ({
    name, description: name, parameters: { type: 'object', properties: {} },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
    execute: async () => body(),
  })
  return { ctx, standard, research, mint, assemble, names, tool, captured }
}

const sdk = assembly => assembly.sections.find(section => section.name === 'tools:sdk')?.text

test('the compact research SDK replaces only the PTC research prompt and follows the resolved tool set', async () => {
  const h = await setup()
  try {
    // Real PTC root and prompt assembler; no program is run in this test.
    h.ctx.provide('ptcRuntime', { language: 'typescript', programFormat: 'function-body' })
    const ordinaryPtc = await h.mint({ id: 'ptc' })
    const researchPtc = await h.mint({ id: 'web-research-ptc' })
    await ordinaryPtc.scope.ctx.plugin(PtcRegistry)
    const mask = await researchPtc.scope.ctx.plugin(Research, { ptc: true })
    const agent = await h.mint({ id: 'research-agent' }, researchPtc.key)
    const other = await h.mint({ id: 'other-agent' }, ordinaryPtc.key)
    h.ctx.tools.register(h.tool('read'))
    h.ctx.tools.register(h.tool('write'))
    assert.doesNotMatch(sdk(await h.assemble(agent.key)), /chrome_devtools/)

    // Simulate the browser connecting and exposing the registered tool set.
    for (const name of Research.ALLOWED_TOOLS.filter(name => !['read', 'write'].includes(name))) {
      const tool = h.tool(name)
      const evaluate = name.endsWith('__evaluate_script')
      if (evaluate || name.endsWith('__take_snapshot')) {
        tool.parameters = {
          type: 'object', properties: { pageId: { type: 'number' } }, ...(evaluate ? { required: ['pageId'] } : {}),
        }
      }
      h.ctx.tools.register(tool)
    }
    h.ctx.tools.register(h.tool('bash'))
    agent.scope.ctx.tools.register(h.tool('subagent'))
    const restricted = await h.mint({ id: 'research-without-script' }, researchPtc.key)
    restricted.scope.ctx.tools.restrict({ deny: ['mcp__chrome_devtools__evaluate_script'] })
    assert.doesNotMatch(sdk(await h.assemble(restricted.key)), /evaluate_script/)

    const compact = await h.assemble(agent.key)
    assert.deepEqual(compact.tools.map(tool => tool.name), ['run_code'])
    assert.equal(compact.sections.filter(section => section.name === 'tools:sdk').length, 1)
    assert.match(compact.sections.find(section => section.name === 'tools:ptc-only').text, /only tool you can call directly/)
    assert.match(sdk(compact), /evaluate_script: .*function: string; pageId: number/)
    assert.match(sdk(compact), /take_snapshot: .*pageId\?: number/)
    assert.doesNotMatch(sdk(compact), /navigate_page: .*pageId/)
    assert.match(sdk(compact), /write: .*file_path: string; content: string/)
    assert.match(sdk(compact), /fenced json block/)
    assert.equal([...sdk(compact).matchAll(/^  \w+: \(args:/gm)].length, 8)
    assert.doesNotMatch(sdk(compact), /subagent|bash|take_screenshot|apply_patch/)

    const full = sdk(await h.assemble(other.key))
    assert.match(full, /take_screenshot/)
    assert.match(full, /bash:/)
    assert.ok(sdk(compact).length < full.length / 2)
    agent.binding.rebind(h.research.key)
    const native = await h.assemble(agent.key)
    assert.equal(sdk(native), undefined)
    assert.deepEqual(native.tools.map(tool => tool.name).sort(), [...Research.ALLOWED_TOOLS].sort())
    agent.binding.rebind(ordinaryPtc.key)
    assert.match(sdk(await h.assemble(agent.key)), /subagent:/)
    assert.match(sdk(await h.assemble(agent.key)), /take_screenshot/)
    agent.binding.rebind(researchPtc.key)
    assert.equal(sdk(await h.assemble(agent.key)), sdk(compact))
    await mask.dispose()
    await assert.rejects(h.assemble(agent.key), /registry/i)
  } finally { await h.ctx.fiber.dispose() }
})

test('final model tools stay inside the browser-plus-file allow list for initial research, recompose, nested and late owned tools', async () => {
  const h = await setup()
  try {
    h.ctx.tools.register(h.tool('bash'))
    h.ctx.tools.register(h.tool('read'))
    const ordinary = await h.mint({ id: 'ordinary-fork' }, h.standard.key)
    ordinary.scope.ctx.tools.register(h.tool('subagent'))
    ordinary.scope.ctx.tools.register(h.tool('list_subagent_profiles'))
    assert.deepEqual((await h.names(ordinary.key)).sort(), ['bash', 'list_subagent_profiles', 'read', 'subagent'])

    // Move a live Agent between preset parents; its own profile tools persist.
    ordinary.binding.rebind(h.research.key)
    // The globally registered read tool is inside the mode's allow list; the
    // inherited subagent tools and the late Agent-owned tool are not.
    assert.deepEqual(await h.names(ordinary.key), ['read'])
    ordinary.scope.ctx.tools.register(h.tool('late_owned_tool'))
    assert.deepEqual(await h.names(ordinary.key), ['read'])

    const initial = await h.mint({ id: 'initial-research' }, h.research.key)
    initial.scope.ctx.tools.register(h.tool('subagent'))
    assert.deepEqual(await h.names(initial.key), ['read'])
    const nested = await h.mint({ id: 'nested-session' }, initial.key)
    nested.scope.ctx.tools.register(h.tool('nested_owned_tool'))
    assert.deepEqual(await h.names(nested.key), ['read'])

    // read is already registered above; the rest of the allow list and the
    // excluded browser tools arrive as if the MCP server had just connected.
    for (const name of [...Research.ALLOWED_TOOLS, ...Research.EXCLUDED_TOOLS]) {
      if (name === 'read') continue
      h.ctx.tools.register(h.tool(name))
    }
    assert.deepEqual((await h.names(ordinary.key)).sort(), [...Research.ALLOWED_TOOLS].sort())
    assert.deepEqual((await h.names(nested.key)).sort(), [...Research.ALLOWED_TOOLS].sort())

    // An allowed browser tool registered in the Agent's own layer also works.
    initial.scope.ctx.tools.register(h.tool(Research.BROWSER_TOOLS[0]))
    assert.equal((await h.names(initial.key)).includes(Research.BROWSER_TOOLS[0]), true)
    // File tools registered in the Agent's own layer are part of the boundary too.
    initial.scope.ctx.tools.register(h.tool(Research.FILE_TOOLS[0]))
    assert.equal((await h.names(initial.key)).includes(Research.FILE_TOOLS[0]), true)

    ordinary.binding.rebind(h.standard.key)
    const restored = await h.names(ordinary.key)
    for (const name of ['bash', 'read', 'subagent', 'list_subagent_profiles', 'late_owned_tool']) assert.equal(restored.includes(name), true)
    // Simultaneously open nested research remains restricted.
    assert.deepEqual((await h.names(nested.key)).sort(), [...Research.ALLOWED_TOOLS].sort())
  } finally { await h.ctx.fiber.dispose() }
})

test('preset-scope fs tools stay visible under the deny mask', async () => {
  const h = await setup()
  try {
    h.ctx.tools.register(h.tool('mcp__chrome_devtools__navigate_page'))
    h.ctx.tools.register(h.tool('bash'))
    // The host mounts the preset's own rows in the preset scope, exactly like
    // the tool-fs row this preset declares; those registrations are inherited
    // by its agents and restrictions reach them.
    h.research.scope.ctx.tools.register(h.tool('read'))
    h.research.scope.ctx.tools.register(h.tool('write'))
    h.research.scope.ctx.tools.register(h.tool('glob'))
    const agent = await h.mint({ id: 'file-research' }, h.research.key)
    assert.deepEqual((await h.names(agent.key)).sort(), ['mcp__chrome_devtools__navigate_page', 'read', 'write'])
  } finally { await h.ctx.fiber.dispose() }
})

test('native execution guard blocks undeclared owned calls and is removed by preset rebind', async () => {
  const h = await setup()
  try {
    const ordinary = await h.mint({ id: 'fork' }, h.research.key)
    let runs = 0
    ordinary.scope.ctx.tools.register(h.tool('subagent', () => { runs += 1; return 'ran' }))
    const execute = () => h.ctx.tools.execute({ agent: ordinary.key, signal: new AbortController().signal,
      calls: [{ type: 'tool-call', id: 'call', name: 'subagent', arguments: '{}' }] })
    assert.equal((await execute()).results[0].result.isError, true)
    assert.equal(runs, 0)
    ordinary.binding.rebind(h.standard.key)
    assert.equal((await execute()).results[0].result.isError, false)
    assert.equal(runs, 1)
  } finally { await h.ctx.fiber.dispose() }
})

// A tool's guidance registers a same-named section in the registering scope.
// dsh-subagent registers this per-Agent tool, so a preset-scope shadow cannot
// replace its tool:subagent section; the research row must clear the assembled
// text through the real host waterfall in both modes.
function guidedSubagent(h) {
  return {
    ...h.tool('subagent'),
    guidance: {
      section: 'tool:subagent',
      order: 'TOOL_SUBAGENT',
      text: 'Start independent delegations together; coordinate edits and collect results.',
    },
  }
}

test('both research presets clear Agent-owned tool:subagent guidance through the real assembly waterfall', async () => {
  const h = await setup()
  try {
    h.ctx.provide('ptcRuntime', { language: 'typescript', programFormat: 'function-body' })
    const ordinaryPtc = await h.mint({ id: 'ordinary-ptc' })
    await ordinaryPtc.scope.ctx.plugin(PtcRegistry)
    const ptcResearch = await h.mint({ id: 'web-research-ptc' })
    await ptcResearch.scope.ctx.plugin(Research, { ptc: true })

    const standard = await h.mint({ id: 'guided-standard' }, h.standard.key)
    const native = await h.mint({ id: 'guided-native' }, h.research.key)
    const ptcAgent = await h.mint({ id: 'guided-ptc' }, ptcResearch.key)
    const ordinaryPtcAgent = await h.mint({ id: 'guided-ordinary-ptc' }, ordinaryPtc.key)
    // Register only in each Agent's own scope; the preset does not own these.
    standard.scope.ctx.tools.register(guidedSubagent(h))
    native.scope.ctx.tools.register(guidedSubagent(h))
    ptcAgent.scope.ctx.tools.register(guidedSubagent(h))
    ordinaryPtcAgent.scope.ctx.tools.register(guidedSubagent(h))

    for (const a of [standard, native, ptcAgent]) {
      a.scope.ctx.tools.register(h.tool('cua_run_code'))
      a.scope.ctx.systemPrompt.section({ name: 'computer-use:dsh-cua', order: 3000, text: 'Desktop controls' })
    }
    const cuaText = async key => (await h.assemble(key)).sections.find(s => s.name === 'computer-use:dsh-cua')?.text
    assert.equal(await cuaText(standard.key), 'Desktop controls')
    assert.equal(await cuaText(native.key), '')
    assert.equal(await cuaText(ptcAgent.key), '')
    assert.ok(!(await h.names(native.key)).includes('cua_run_code'))
    const subagentText = async (key) => (await h.assemble(key)).sections
      .find(section => section.name === 'tool:subagent')?.text
    assert.match(await subagentText(standard.key), /independent delegations/)
    assert.match(await subagentText(ordinaryPtcAgent.key), /independent delegations/)
    assert.equal(await subagentText(native.key), '')
    assert.equal(await subagentText(ptcAgent.key), '')

    // The preset-scoped waterfall listener reaches descendant Agent scopes too.
    const nested = await h.mint({ id: 'guided-nested' }, native.key)
    nested.scope.ctx.tools.register(guidedSubagent(h))
    assert.equal(await subagentText(nested.key), '')

    // Rebinding away from the research preset restores the Agent-owned text;
    // binding back suppresses it again.
    native.binding.rebind(h.standard.key)
    assert.equal(await cuaText(native.key), 'Desktop controls')
    assert.match(await subagentText(native.key), /independent delegations/)
    native.binding.rebind(h.research.key)
    assert.equal(await subagentText(native.key), '')
  } finally { await h.ctx.fiber.dispose() }
})
