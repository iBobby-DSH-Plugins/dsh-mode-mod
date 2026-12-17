import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, ALLOWED_TOOLS, BROWSER_TOOLS, EXCLUDED_TOOLS, FILE_TOOLS } from '../lib/web-research.js'

/** Fake preset-scope context with mutable global tool and prompt registries. */
function fixture(initial, config) {
  const names = [...initial]
  const filters = []
  const lifts = []
  const warnings = []
  const handlers = new Map()
  const disposers = []
  const sections = new Map()
  const contexts = new Map()
  const guards = []
  let rootSets = 0
  const tools = {
    setRoot: () => { rootSets += 1; return () => {} },
    guard(fn) { guards.push(fn); return () => {} },
    getAll: () => names.map((name) => ({ name })),
    restrict(filter) {
      filters.push(filter)
      return () => { lifts.push(filter) }
    },
  }
  const systemPrompt = {
    getSectionOrder: () => 500,
    getContextOrder: () => 400,
    section(section) {
      sections.set(section.name, section)
      return () => { sections.delete(section.name) }
    },
    context(entry) {
      contexts.set(entry.name, entry)
      return () => { contexts.delete(entry.name) }
    },
  }
  const ctx = {
    logger: { warn(message) { warnings.push(message) }, info() {} },
    tools,
    systemPrompt,
    on(event, fn) {
      const listeners = handlers.get(event) ?? new Set()
      listeners.add(fn)
      handlers.set(event, listeners)
      return () => {
        listeners.delete(fn)
        if (listeners.size === 0) handlers.delete(event)
      }
    },
    effect(fn) { disposers.push(fn()) },
  }
  apply(ctx, config)
  return {
    names,
    filters,
    lifts,
    warnings,
    sections,
    contexts,
    guards,
    rootSets: () => rootSets,
    listeners: (event) => handlers.get(event)?.size ?? 0,
    change: () => { for (const listener of [...(handlers.get('tools/change') ?? [])]) listener() },
    assemble: async (assembly) => {
      const listeners = [...(handlers.get('system-prompt/assemble') ?? [])]
      const run = (index) => index === listeners.length
        ? Promise.resolve(assembly)
        : listeners[index](assembly, {}, () => run(index + 1))
      return run(0)
    },
    dispose: () => { for (const dispose of [...disposers].reverse()) dispose?.() },
  }
}

const BROWSER = [...BROWSER_TOOLS]
const ALLOWED = [...ALLOWED_TOOLS]

test('the allow list is exactly the 23 browser tools plus the four file tools', () => {
  assert.equal(BROWSER_TOOLS.length, 23)
  assert.equal(new Set(BROWSER_TOOLS).size, 23)
  assert.deepEqual(FILE_TOOLS, ['apply_patch', 'edit', 'read', 'write'])
  assert.equal(ALLOWED_TOOLS.length, 27)
  assert.equal(new Set(ALLOWED_TOOLS).size, 27)
  for (const excluded of EXCLUDED_TOOLS) {
    assert.equal(ALLOWED_TOOLS.includes(excluded), false)
  }
  assert.deepEqual(EXCLUDED_TOOLS, ['mcp__chrome_devtools__upload_file'])
  // Page-level script execution is part of the research surface.
  assert.equal(BROWSER_TOOLS.includes('mcp__chrome_devtools__evaluate_script'), true)
  for (const name of BROWSER_TOOLS) assert.match(name, /^mcp__chrome_devtools__/)
  for (const name of FILE_TOOLS) assert.equal(name.startsWith('mcp__'), false)
})

test('every global the allow list does not name is denied', () => {
  const f = fixture([...ALLOWED, 'mcp__codegraph__codegraph_explore', 'bash', 'glob'])
  assert.equal(f.filters.length, 1)
  assert.equal(f.filters[0].allow, undefined)
  assert.deepEqual(f.filters[0].deny, ['mcp__codegraph__codegraph_explore', 'bash', 'glob'])
})

test('the native preset owns the root and denies the reserved run_code transport', () => {
  const f = fixture(ALLOWED)
  assert.equal(f.rootSets(), 1)
  assert.equal(f.guards.length, 1)
  assert.equal(f.guards[0]({ name: 'read' }), undefined)
  assert.equal(f.guards[0]({ name: 'mcp__chrome_devtools__navigate_page' }), undefined)
  assert.match(f.guards[0]({ name: 'bash' }), /only permits its browser and file tool allow list/)
  assert.match(f.guards[0]({ name: 'run_code' }), /only permits its browser and file tool allow list/)
})

test('the file tools are never part of the deny set', () => {
  const f = fixture(['read', 'write', 'read_image', 'bash'])
  assert.deepEqual(f.filters[0].deny, ['read_image', 'bash'])
})

test('a registry that holds only allow-listed tools installs no restriction', () => {
  const f = fixture(ALLOWED)
  assert.equal(f.filters.length, 0)
  f.names.push('mcp__chrome_devtools__future_tool')
  f.change()
  assert.equal(f.filters.length, 1)
  // A new upstream browser tool stays outside the boundary until it is listed.
  assert.deepEqual(f.filters[0].deny, ['mcp__chrome_devtools__future_tool'])
})

test('the deny set changes only when a non-allow-listed global appears', () => {
  const f = fixture(['bash'])
  assert.deepEqual(f.filters[0].deny, ['bash'])
  f.names.push(...BROWSER, 'read', 'write')
  f.change()
  // Connecting the browser and exposing the file tools adds no deny entry.
  assert.equal(f.filters.length, 1)
  f.names.push('mcp__chrome_devtools__future_tool')
  f.change()
  assert.equal(f.filters.length, 2)
  assert.deepEqual(f.filters[1].deny, ['bash', 'mcp__chrome_devtools__future_tool'])
  // The replacement is installed before the previous deny mask is lifted.
  assert.equal(f.lifts.length, 1)
  assert.deepEqual(f.lifts[0].deny, ['bash'])
})

test('an empty registry installs nothing and allowed tools never add a restriction', () => {
  const f = fixture([])
  assert.equal(f.filters.length, 0)
  f.names.push(...ALLOWED)
  f.change()
  assert.equal(f.filters.length, 0)
})

test('a deny set that empties lifts the installed mask', () => {
  const f = fixture(['bash'])
  assert.equal(f.filters.length, 1)
  f.names.length = 0
  f.names.push(...ALLOWED)
  f.change()
  assert.equal(f.lifts.length, 1)
  assert.deepEqual(f.lifts[0].deny, ['bash'])
})

test('the mode shadows the resource section and every non-browser server description', () => {
  const f = fixture([
    ...ALLOWED,
    'mcp__codegraph__codegraph_explore',
    'mcp__external_subagent__sfd_subagent_spawn',
    'bash',
  ])
  assert.deepEqual([...f.sections.keys()].sort(), [
    'app:web-surface',
    'harness:identity',
    'harness:source',
    'mcp-resource-servers',
    'mcp:codegraph',
    'mcp:external_subagent',
    'ui:deliverable-file-references',
  ])
  for (const section of f.sections.values()) assert.equal(section.text, '')
  // The browser server keeps its own instructions.
  assert.equal(f.sections.has('mcp:chrome_devtools'), false)
  // File-delivery and harness-orientation guidance describe machinery this
  // mode has no tools for.
  for (const name of ['harness:identity', 'ui:deliverable-file-references', 'harness:source', 'app:web-surface']) {
    assert.equal(f.sections.has(name), true)
    assert.equal(f.sections.get(name).text, '')
  }
})

test('deployment guidance and the resource section are shadowed before any MCP server connects', () => {
  const f = fixture([])
  assert.deepEqual([...f.sections.keys()].sort(), [
    'app:web-surface',
    'harness:identity',
    'harness:source',
    'mcp-resource-servers',
    'ui:deliverable-file-references',
  ])
})

test('a server description is shadowed as soon as its tools appear, and dropped when they leave', () => {
  const f = fixture(ALLOWED)
  assert.equal(f.sections.has('mcp:codegraph'), false)
  f.names.push('mcp__codegraph__codegraph_explore')
  f.change()
  assert.equal(f.sections.has('mcp:codegraph'), true)
  f.names.length = ALLOWED.length
  f.change()
  assert.equal(f.sections.has('mcp:codegraph'), false)
})

test('the required working-directory context stays visible for file paths', () => {
  const f = fixture(ALLOWED)
  // The persona suppresses optional context; the mask no longer shadows the
  // required working directory, because the file tools resolve paths there.
  assert.equal(f.contexts.size, 0)
})

test('the preset assemble waterfall clears only the tool:subagent section text', async () => {
  const f = fixture([...ALLOWED, 'bash'])
  assert.equal(f.listeners('system-prompt/assemble'), 1)
  const assembly = {
    sections: [
      { name: 'tool:read', order: 1100, text: 'Read files with read.' },
      { name: 'tool:subagent', order: 2800, text: 'Start independent delegations together.' },
      { name: 'mcp:chrome_devtools', order: 3100, text: 'Browser instructions.' },
    ],
    contexts: [],
    variables: {},
  }
  const result = await f.assemble(assembly)
  assert.equal(result, assembly)
  assert.equal(result.sections.find(section => section.name === 'tool:subagent').text, '')
  assert.equal(result.sections.find(section => section.name === 'tool:read').text, 'Read files with read.')
  assert.equal(result.sections.find(section => section.name === 'mcp:chrome_devtools').text, 'Browser instructions.')
  f.dispose()
  assert.equal(f.listeners('system-prompt/assemble'), 0)
})

test('disposing the row lifts the mask, removes the shadows, and stops reacting to registry changes', () => {
  const f = fixture([...ALLOWED, 'mcp__codegraph__codegraph_explore'])
  f.dispose()
  assert.equal(f.lifts.length, 1)
  assert.equal(f.sections.size, 0)
  assert.equal(f.contexts.size, 0)
  assert.equal(f.listeners('system-prompt/assemble'), 0)
  f.names.push('bash')
  f.change()
  assert.equal(f.filters.length, 1)
  assert.equal(f.sections.size, 0)
})

test('a rejected mask is reported and never escapes the refresh callback', () => {
  const warnings = []
  let attempts = 0
  const handlers = new Map()
  const disposers = []
  apply({
    logger: { warn(message) { warnings.push(message) }, info() {} },
    tools: {
      setRoot: () => () => {},
      guard: () => () => {},
      getAll: () => [{ name: 'mcp__chrome_devtools__navigate_page' }, { name: 'bash' }],
      restrict() { attempts += 1; throw new Error('unknown global tool') },
    },
    systemPrompt: {
      getSectionOrder: () => 500,
      getContextOrder: () => 400,
      section: () => () => {},
      context: () => () => {},
    },
    on(event, fn) {
      handlers.set(event, fn)
      return () => { handlers.delete(event) }
    },
    effect(fn) { disposers.push(fn()) },
  })
  assert.equal(attempts, 1)
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /tool mask failed/)
  assert.doesNotThrow(() => handlers.get('tools/change')?.())
  assert.equal(attempts, 2)
  for (const dispose of [...disposers].reverse()) dispose?.()
})
