import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import yaml from 'js-yaml'
import { COMMUNICATION_TEXT, PTC_GUIDANCE_TEXT, RESEARCH_PTC_GUIDANCE_TEXT } from '../lib/guidance.js'
import { promptDefines, reflow } from '../scripts/prompt-markdown.mjs'
import { renderResearchPreset } from '../scripts/research-preset.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = name => readFileSync(join(root, name), 'utf8')
const prompts = {
  __PROMPT_PTC_GUIDANCE__: { file: 'prompts/ptc-guidance.md', exportName: 'PTC_GUIDANCE_TEXT' },
  __PROMPT_COMMUNICATION__: { file: 'prompts/communication.md', exportName: 'COMMUNICATION_TEXT' },
  __PROMPT_RESEARCH_PTC_GUIDANCE__: { file: 'prompts/research-ptc-guidance.md', exportName: 'RESEARCH_PTC_GUIDANCE_TEXT' },
  __PROMPT_RESEARCH_PERSONA__: { file: 'prompts/research-persona.md' },
}
const guidance = { PTC_GUIDANCE_TEXT, COMMUNICATION_TEXT, RESEARCH_PTC_GUIDANCE_TEXT }
const compiled = name => reflow(read(name)).trimEnd()

test('prompt templates are 80-column Markdown and reflow without changing compiled text', () => {
  for (const { file } of Object.values(prompts)) {
    const source = read(file)
    assert.equal(reflow(source, 80), source, `${file} is not wrapped at 80 columns; run pnpm prompts:format`)
    for (const [index, line] of source.split('\n').entries()) {
      assert.ok(line.length <= 80, `${file}:${index + 1} exceeds 80 columns (${line.length})`)
    }
    assert.equal(reflow(reflow(source, 80)), reflow(source), `${file} does not round-trip through soft wrapping`)
  }
})

test('compiled guidance exports and defines use the reflowed Markdown templates', () => {
  const definitions = promptDefines()
  for (const [define, { file, exportName }] of Object.entries(prompts)) {
    const expected = compiled(file)
    assert.equal(JSON.parse(definitions[define]), expected, define)
    if (exportName) assert.equal(guidance[exportName], expected, exportName)
  }
  assert.equal(PTC_GUIDANCE_TEXT.includes('\n'), false, 'the PTC reminder must remain one paragraph')
  assert.equal(COMMUNICATION_TEXT.split('\n').length, 3, 'the heading and its paragraph stay separate')
  assert.equal(RESEARCH_PTC_GUIDANCE_TEXT.split('\n').length, 7, 'each recipe bullet stays on its own line')
  for (const line of RESEARCH_PTC_GUIDANCE_TEXT.split('\n').slice(1)) assert.match(line, /^- /)
})

test('compiled prompts retain their key contract phrases', () => {
  assert.match(PTC_GUIDANCE_TEXT, /`code` and `description` arguments are both required/)
  assert.match(PTC_GUIDANCE_TEXT, /omit run_code\.timeoutMs/)
  assert.match(COMMUNICATION_TEXT, /^## Communication\n\nUse direct, natural, and precise language\./)
  assert.match(RESEARCH_PTC_GUIDANCE_TEXT, /single tools\.write call/)
  assert.match(RESEARCH_PTC_GUIDANCE_TEXT, /Do not log the full rows/)
  const persona = JSON.parse(promptDefines().__PROMPT_RESEARCH_PERSONA__)
  assert.match(persona, /## Files\n/)
  assert.match(persona, /Do not use Chrome DevTools file arguments to save results\./)
  assert.match(persona, /Start with the conclusion/)
})

test('both research presets carry the persona compiled from Markdown', () => {
  const source = read('presets/web-research.patch.yml')
  const rows = yaml.load(source)[0].insert
  const persona = compiled('prompts/research-persona.md')
  assert.equal(persona, JSON.parse(promptDefines().__PROMPT_RESEARCH_PERSONA__))
  for (const id of ['preset-web-research', 'preset-web-research-ptc']) {
    const row = rows.find(candidate => candidate.id === id)
    const prefix = row.config.plugins.find(plugin => plugin.id === 'persona').config.prefix
    assert.equal(prefix, persona, id)
  }
  assert.equal(renderResearchPreset(source, persona), source, 'stale generated persona; run pnpm build:runtime')
})

test('rendering replaces only the anchored persona block and keeps its alias', () => {
  const source = [
    'plugins:',
    '  - id: persona',
    '    config:',
    '      prefix: &research-persona |-',
    '        stale text',
    '      includeRuntimeContext: false',
    '  - id: sibling',
    '    config:',
    '      prefix: *research-persona',
    '',
  ].join('\n')
  const persona = 'First paragraph.\n\n## Heading\n- Item with `code`.'
  const rendered = renderResearchPreset(source, persona)
  assert.deepEqual(yaml.load(rendered), {
    plugins: [
      { id: 'persona', config: { prefix: persona, includeRuntimeContext: false } },
      { id: 'sibling', config: { prefix: persona } },
    ],
  })
  assert.equal(rendered.endsWith('\n'), true)
  assert.doesNotMatch(rendered, /stale text/)
})

test('the Creator source-context suffix stays folded within 80 columns', () => {
  const source = read('presets/creator-cordis.patch.yml')
  const schema = yaml.DEFAULT_SCHEMA.extend(new yaml.Type('tag:yaml.org,2002:js', {
    kind: 'scalar',
    construct: expression => ({ $js: expression }),
  }))
  const config = yaml.load(source, { schema })[0].config.plugins.find(plugin => plugin.id === 'persona').config
  assert.match(config.suffix, /deepseek-harness/)
  assert.match(config.suffix, /Do not use sectioned-feature-development unless user asks\./)
  const lines = source.split('\n')
  const start = lines.findIndex(line => line.trim() === 'suffix: >-')
  assert.ok(start >= 0, 'missing folded Creator suffix')
  let end = start + 1
  while (end < lines.length && /^ {12}\S/.test(lines[end])) end += 1
  assert.ok(end > start + 1, 'missing Creator suffix content')
  for (let index = start; index < end; index += 1) {
    assert.ok(lines[index].length <= 80, `presets/creator-cordis.patch.yml:${index + 1} exceeds 80 columns`)
  }
})

test('the Creator plan-mode prompt stays folded within 80 columns with the same text', () => {
  const source = read('presets/creator-cordis.patch.yml')
  const schema = yaml.DEFAULT_SCHEMA.extend(new yaml.Type('tag:yaml.org,2002:js', {
    kind: 'scalar',
    construct: expression => ({ $js: expression }),
  }))
  const config = yaml.load(source, { schema })[0].config.plugins.find(plugin => plugin.id === 'planning').config[0].config
  assert.match(config.section, /^You are in plan mode\./)
  assert.match(config.section, /Do not use todo_write/)
  assert.match(config.section, /\n\nExplore first\./)
  assert.match(config.section, /\n\nWhen ready, call exit_plan_mode/)
  assert.equal(config.section.endsWith('implementation.\n'), true)
  const lines = source.split('\n')
  const start = lines.findIndex(line => line.trim() === 'section: >+')
  assert.ok(start >= 0, 'missing folded plan-mode section')
  let end = start + 1
  while (end < lines.length && (lines[end].trim() === '' || /^ {16}\S/.test(lines[end]))) end += 1
  assert.ok(end > start + 1, 'missing plan-mode section content')
  for (let index = start; index < end; index += 1) {
    assert.ok(lines[index].length <= 80, `presets/creator-cordis.patch.yml:${index + 1} exceeds 80 columns`)
  }
})

test('all development presets and the switch header are built from Markdown', async () => {
  const { ACTIVE_PRESET_HEADER, GOALS, loadGoalTexts } = await import('../lib/presets.js')
  const texts = loadGoalTexts()
  assert.equal(ACTIVE_PRESET_HEADER, compiled('prompts/active-preset-header.md'))
  assert.equal(new Set(GOALS.map(goal => goal.id)).size, 9)
  for (const goal of GOALS) {
    assert.equal(typeof goal.goalOk, 'boolean')
    assert.equal(goal.file, goal.id + '.md')
    const source = read('prompts/' + goal.file)
    assert.equal(reflow(source, 80), source)
    assert.equal(texts[goal.id], reflow(source).trim())
  }
  assert.match(texts['audit-coordinator'], /general-audit/)
})
