import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { load } from 'js-yaml'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const patchPath = join(root, 'presets/web-research.patch.yml')
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

/** The one preset declaration this patch adds. */
function declaration() {
  const docs = load(readFileSync(patchPath, 'utf8'))
  assert.ok(Array.isArray(docs), 'the patch must be a YAML sequence')
  assert.equal(docs.length, 1, 'the patch must be one YAML document')
  const rows = docs[0]?.insert
  assert.ok(Array.isArray(rows), 'the patch must insert rows')
  const preset = rows.find((row) => row.id === 'preset-web-research')
  assert.ok(preset, 'missing preset-web-research row')
  return preset
}

test('the web-research preset is declared after the shipped modes', () => {
  const preset = declaration()
  assert.equal(preset.name, '@deepseek-ai/dsh-agent-preset')
  assert.equal(preset.config.id, 'web-research')
  assert.equal(preset.config.name, '资料搜索')
  assert.equal(preset.config.order, 5)
  assert.ok(preset.config.description.trim().length > 0)
  for (const shipped of ['standard', 'ptc', 'minimal', 'cordis']) {
    assert.notEqual(preset.config.id, shipped)
  }
})

test('the preset mounts the fs row, the prompt rows, and the browser tool mask', () => {
  const preset = declaration()
  const ids = preset.config.plugins.map((plugin) => plugin.id)
  assert.deepEqual(ids, ['persona', 'tool-fs', 'compaction', 'web-research-toolset'])
  const names = preset.config.plugins.map((plugin) => plugin.name)
  assert.deepEqual(names, [
    '@deepseek-ai/dsh-persona',
    '@deepseek-ai/dsh-tool-fs',
    'cordis:group',
    '@local/dsh-mode-mod/web-research',
  ])
  // The web composition disables the shared fs rows, so the preset mounts its
  // own fs row and enables apply_patch beside read/write/edit.
  const fsRows = preset.config.plugins.filter((plugin) => plugin.name === '@deepseek-ai/dsh-tool-fs')
  assert.equal(fsRows.length, 1)
  assert.equal(fsRows[0].config.applyPatch, true)
  // No time-context row: the mode injects no clock message either.
  assert.equal(names.includes('@deepseek-ai/dsh-time-context'), false)
  // No other model-facing tool plugin (bash, search, web, skill, subagent,
  // present, goal, todo, plugin manager, PTC) may be mounted here.
  for (const name of names.filter((name) => name !== '@deepseek-ai/dsh-tool-fs')) {
    assert.equal(/tool-|command-|skill|present|subagent|workflow/.test(name), false, `tool plugin mounted: ${name}`)
  }
  const compaction = preset.config.plugins.find((plugin) => plugin.id === 'compaction')
  assert.equal(compaction.group, true)
  assert.deepEqual(compaction.config.map((row) => row.id), ['compaction-basic', 'command-compact', 'tool-result-pruner'])
})

test('the persona states the research boundaries the contract requires', () => {
  const preset = declaration()
  const persona = preset.config.plugins.find((plugin) => plugin.id === 'persona')
  const text = persona.config.prefix
  assert.match(text, /Chrome DevTools browser tools plus read, write, edit, and apply_patch/)
  assert.match(text, /Do not log in or register/)
  assert.match(text, /do not try to bypass it/)
  assert.match(text, /two independent sources/)
  assert.match(text, /Start with the conclusion/)
  assert.match(text, /cannot run commands, install software/)
  assert.equal(persona.config.complete, undefined, 'complete mode would suppress the tool guidance as well')
  // Optional runtime context is suppressed for this mode; the required working
  // directory entry stays visible so the file tools resolve paths there.
  assert.equal(persona.config.includeRuntimeContext, false)
})

test('the package ships and exports the preset and its mask module', () => {
  assert.ok(manifest.dsh.bundle.patch.includes('./presets/web-research.patch.yml'))
  assert.equal(manifest.exports['./web-research'], './lib/web-research.js')
  assert.ok(existsSync(join(root, manifest.exports['./web-research'])), 'the built mask module is missing')
  assert.ok(existsSync(patchPath))
})
