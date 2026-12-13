/**
 * Model-facing prompt guidance. The PTC section is a system-prompt section the host
 * half (src/index.ts) injects on every agent whose live composition presents
 * PTC, placed right after the tools SDK bindings. Presets ptc and cordis carry
 * the generic run_code argument reminder; the research PTC preset carries a
 * short data-writing recipe instead. The communication section is the
 * Communication style paragraph, injected on each top-level agent whose live
 * composition is a built-in coding preset (standard, ptc, cordis) right after
 * the goal section.
 *
 * It reminds the model that the run_code tool's own `description` argument is
 * required on every run_code call: nested tool calls inside the program carry
 * their own `description` arguments and do not satisfy it. This is the
 * confusion behind repeated `invalid arguments: missing required property
 * "description"` rejections (the nested bash call had one; run_code itself
 * did not), so the text names the exact distinction.
 *
 * The create_goal policy lives in that tool’s model-facing description instead
 * of a separate prompt section.
 * @module @local/dsh-mode-mod/guidance
 */

import { NativeToolRegistry } from '@deepseek-ai/dsh-tools/pipeline'
import { bindScopeParent, createScope, scopeOf, scopeParentOf } from '@deepseek-ai/dsh-scope'
import type { Context } from '@deepseek-ai/cordis'
import type { ToolDefinition } from '@deepseek-ai/dsh-tools'
import type { Agent, HostContext } from './host-contract.js'

/** The guidance text, one paragraph, placed beside the PTC SDK bindings. */
export const PTC_GUIDANCE_TEXT = 'Tool-call argument reminder for run_code: its own '
  + '`code` and `description` arguments are both required on every run_code call '
  + 'itself. Nested tool calls inside the program (for example a bash call) have their own '
  + 'separate `description` arguments; supplying one there never satisfies run_code, and '
  + 'an omitted top-level `description` rejects the whole call before the program runs. '
  + 'Set timeouts only on individual tool calls inside run_code; omit run_code.timeoutMs '
  + 'so the configured outer default applies. Inner-tool deadlines and user cancellation still apply.'

/**
 * Built-in coding presets that carry the communication-style section: the
 * shipped standard and ptc presets and Creator (cordis). The minimal preset is
 * a complete persona (its assembly keeps only the persona prefix) and the
 * research presets have their own whole persona, so neither is listed.
 */
export const COMMUNICATION_PRESETS: ReadonlySet<string> = new Set(['standard', 'ptc', 'cordis'])

/**
 * Communication style for the built-in coding modes, one section right after
 * the goal section (so after the persona suffix) of each top-level agent.
 */
export const COMMUNICATION_TEXT = [
  '## Communication',
  '',
  'Use direct, natural, and precise language. Avoid repetition, filler, unnecessary contrasts, and excessive qualifications. Omit irrelevant information and treat what the user can reasonably infer from the task, context, established rules, and normal expectations as implicit, including routine compliance and expected non-actions. Explicitly report material deviations from those expectations and information necessary to understand, evaluate, verify, or act on the result. Minimize cognitive load without sacrificing technical precision, necessary detail, or work quality.',
].join('\n')

/**
 * The communication-style text for one preset.
 * @param preset - the agent's composed preset id.
 * @returns the text for a built-in coding preset, or empty text.
 */
export function communicationPromptFor(preset: string | undefined): string {
  return preset !== undefined && COMMUNICATION_PRESETS.has(preset) ? COMMUNICATION_TEXT : ''
}

/**
 * Preset ids whose sessions are the browser/file research modes. Both are
 * research for goal-description purposes: their masks hide `create_goal`.
 */
export const RESEARCH_PRESETS: ReadonlySet<string> = new Set(['web-research', 'web-research-ptc'])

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
export const RESEARCH_PTC_GUIDANCE_TEXT = [
  'PTC recipe for this mode: keep one run_code program per task.',
  '- Only run_code is directly callable; call the browser and file tools inside it as tools.<name>(args).',
  '- Extract page rows with tools.mcp__chrome_devtools__evaluate_script and keep them in a program variable.',
  '- Loop the pages, accumulate everything in that variable, then save once with a single tools.write call at the end; a relative path such as "out.csv" lands in the session working directory.',
  '- Pass data inside the program. Do not log the full rows or retype them into later calls; log at most a count or a tiny sample.',
  '- One simple program that extracts, accumulates, and writes is enough; complex PTC is not needed.',
  '- `code` and `description` are both required on run_code. Put timeouts on individual tool calls and omit run_code.timeoutMs.',
].join('\n')

/**
 * The PTC guidance text for one preset.
 * @param preset - the agent's composed preset id.
 * @returns the research recipe, the generic reminder, or empty text.
 */
export function ptcGuidanceFor(preset: string | undefined): string {
  if (preset === RESEARCH_PTC_PRESET) return RESEARCH_PTC_GUIDANCE_TEXT
  return preset !== undefined && PTC_PRESETS.has(preset) ? PTC_GUIDANCE_TEXT : ''
}

const CREATE_GOAL = 'create_goal'
export const CREATE_GOAL_DESCRIPTION = 'Create a persistent goal only when the user explicitly asks you to '
  + 'keep working across turns or to enable a "goal" or "目标". Complexity or multiple steps alone do not qualify.'

/** Bind a description-only shadow to each Agent that inherits the native tool. */
export function installGoalDescription(ctx: HostContext): () => void {
  const agents = new Map<Agent, { refresh(): void; detach(): void }>()
  let syncing = false
  let dirty = false
  const sync = () => {
    dirty = true
    if (syncing) return
    syncing = true
    try {
      // Our own registrations emit tools/change synchronously. Recheck after
      // that pass instead of reentering while an exact disposer is in flight.
      while (dirty) {
        dirty = false
        for (const entry of agents.values()) entry.refresh()
      }
    } finally { syncing = false }
  }
  const attach = (agent: Agent) => {
    if (agents.has(agent)) return
    const tools = agent.ctx.get('tools')
    const scope = scopeOf(agent.ctx as unknown as Context)
    if (tools === undefined || scope !== agent) return
    const dispose = agent.ctx.effect(() => {
      const probe = {}
      // Own registrations are exempt from masks. In a lookup-only child view
      // this shadow is inherited, so the Agent's whole mask chain applies.
      bindScopeParent(probe, scope)
      // A native registry in a private scope sees the underlying registrations
      // even when the Agent's selected PTC root exposes only run_code.
      const view = createScope(agent.ctx as unknown as Context, {})
      const registrations = new NativeToolRegistry()
      view.ctx.tools.setRoot(registrations)
      let shadow: { source: ToolDefinition; tool: ToolDefinition; release: () => void } | undefined
      const release = () => {
        const current = shadow
        shadow = undefined
        current?.release()
      }
      const refresh = () => {
        // Start outside the Agent's own layer so the shadow cannot select itself.
        const source = registrations.get(CREATE_GOAL, scopeParentOf(scope))
        const visible = registrations.get(CREATE_GOAL, probe)
        const research = RESEARCH_PRESETS.has(agent.ctx.get('agentPresets')?.composedPreset(agent.ctx) ?? '')
        if (shadow !== undefined) {
          if (!research && source === shadow.source && visible === shadow.tool) return
          release()
          return // tools/change schedules another pass with the shadow removed.
        }
        if (research || source === undefined || source.description === CREATE_GOAL_DESCRIPTION
          || visible !== source || registrations.get(CREATE_GOAL, scope) !== source) return
        const tool = { ...source, description: CREATE_GOAL_DESCRIPTION }
        try {
          shadow = { source, tool, release: tools.register(tool) }
        } catch (error) {
          ctx.logger.warn('mode-mod: could not replace create_goal description: ' + String(error))
        }
      }
      const detach = () => { agents.delete(agent); release(); void view.dispose() }
      agents.set(agent, { refresh, detach: () => { detach(); void dispose() } })
      sync()
      // Dispose through the Agent fiber even if the Host plugin outlives it.
      return detach
    }, 'mode-mod: create_goal description')
  }
  const offChange = ctx.on('tools/change', sync)
  const offCreated = ctx.on('agent/created', ({ agent }) => { attach(agent) })
  for (const agent of ctx.get('agents')?.list() ?? []) attach(agent)
  return () => {
    offCreated?.()
    offChange?.()
    // Refreshers own no additional fibers, but the exact registration must
    // also be released when this plugin unloads with Agents still alive.
    for (const entry of agents.values()) entry.detach()
  }
}
