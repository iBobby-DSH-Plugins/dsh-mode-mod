// Generate the research persona block from prompts/research-persona.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promptDefines } from './prompt-markdown.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))

/** The research preset whose anchored persona block is generated. */
export const researchPresetPath = join(root, 'presets/web-research.patch.yml')

/**
 * Replace only the anchored block scalar with the compiled persona text.
 * The second preset keeps its alias to that anchor.
 */
export function renderResearchPreset(source, persona) {
  if (persona.length === 0) throw new Error('research persona prompt is empty')
  const lines = source.replaceAll('\r\n', '\n').split('\n')
  const anchor = /^(\s*)prefix: &research-persona \|-\s*$/
  const starts = lines.flatMap((line, index) => anchor.test(line) ? [index] : [])
  if (starts.length !== 1) throw new Error('research preset needs exactly one anchored persona block')
  const start = starts[0]
  const contentIndent = lines[start].match(anchor)[1] + '  '
  let end = start + 1
  while (end < lines.length && (lines[end].trim() === '' || lines[end].startsWith(contentIndent))) end += 1
  const block = persona.replaceAll('\r\n', '\n').split('\n').map(line => line === '' ? '' : contentIndent + line)
  return [...lines.slice(0, start + 1), ...block, ...lines.slice(end)].join('\n')
}

/** Regenerate presets/web-research.patch.yml from the compiled persona prompt. */
export function generateResearchPreset() {
  const definitions = promptDefines()
  const encoded = definitions.__PROMPT_RESEARCH_PERSONA__
  if (encoded === undefined) throw new Error('missing prompts/research-persona.md')
  const persona = JSON.parse(encoded)
  const source = readFileSync(researchPresetPath, 'utf8')
  writeFileSync(researchPresetPath, renderResearchPreset(source, persona))
  return persona
}
