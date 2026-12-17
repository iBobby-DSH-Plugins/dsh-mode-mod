/**
 * Model-facing prompt guidance. The PTC section is a system-prompt section the host
 * half (src/index.ts) injects on every agent whose live composition presents
 * PTC, placed right after the tools SDK bindings. Presets ptc and cordis carry
 * the generic run_code argument reminder; the research PTC preset carries a
 * short data-writing recipe instead. The communication section is the
 * Communication style paragraph, injected on each top-level agent whose live
 * composition is a built-in coding preset (standard, ptc, cordis) after the persona suffix.
 *
 * It reminds the model that the run_code tool's own `description` argument is
 * required on every run_code call: nested tool calls inside the program carry
 * their own `description` arguments and do not satisfy it. This is the
 * confusion behind repeated `invalid arguments: missing required property
 * "description"` rejections (the nested bash call had one; run_code itself
 * did not), so the text names the exact distinction.
 *
 * @module @local/dsh-mode-mod/guidance
 */

// Static prompt text lives in prompts/*.md; tsdown define bundles the reflowed text.
declare const __PROMPT_PTC_GUIDANCE__: string
declare const __PROMPT_COMMUNICATION__: string
declare const __PROMPT_RESEARCH_PTC_GUIDANCE__: string

/** The guidance text, one paragraph, placed beside the PTC SDK bindings. */
export const PTC_GUIDANCE_TEXT = __PROMPT_PTC_GUIDANCE__

/**
 * Built-in coding presets that carry the communication-style section: the
 * shipped standard and ptc presets and Creator (cordis). The minimal preset is
 * a complete persona (its assembly keeps only the persona prefix) and the
 * research presets have their own whole persona, so neither is listed.
 */
export const COMMUNICATION_PRESETS: ReadonlySet<string> = new Set(['standard', 'ptc', 'cordis'])

/**
 * Communication style for the built-in coding modes, one section right after
 * the persona suffix of each top-level agent.
 */
export const COMMUNICATION_TEXT = __PROMPT_COMMUNICATION__

/**
 * The communication-style text for one preset.
 * @param preset - the agent's composed preset id.
 * @returns the text for a built-in coding preset, or empty text.
 */
export function communicationPromptFor(preset: string | undefined): string {
  return preset !== undefined && COMMUNICATION_PRESETS.has(preset) ? COMMUNICATION_TEXT : ''
}

/**
 * Preset ids whose composition presents PTC and carries the generic run_code
 * argument reminder.
 */
export const PTC_PRESETS: ReadonlySet<string> = new Set(['ptc', 'cordis'])

/** The research PTC preset; it trades the generic reminder for the recipe below. */
export const RESEARCH_PTC_PRESET = 'web-research-ptc'

/**
 * Short recipe for 资料整理: the mode exists to move page data into files, so
 * it gets the one pattern that matters instead of the full PTC syntax
 * reminder. Keep this text tight — a small model reads it alongside the SDK.
 */
export const RESEARCH_PTC_GUIDANCE_TEXT = __PROMPT_RESEARCH_PTC_GUIDANCE__

/**
 * The PTC guidance text for one preset.
 * @param preset - the agent's composed preset id.
 * @returns the research recipe, the generic reminder, or empty text.
 */
export function ptcGuidanceFor(preset: string | undefined): string {
  if (preset === RESEARCH_PTC_PRESET) return RESEARCH_PTC_GUIDANCE_TEXT
  return preset !== undefined && PTC_PRESETS.has(preset) ? PTC_GUIDANCE_TEXT : ''
}
