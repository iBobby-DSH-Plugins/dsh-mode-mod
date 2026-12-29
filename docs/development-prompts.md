# Development prompts

The picker controls one system-prompt section. It operates independently of the native agent preset and of the automatic verifier. A preset never creates a persistent task or grants tool access.

## Selection and storage

The built-in IDs are `research`, `prototype`, `utility`, `host-extension`, `library`, `software`, `agent-runtime`, `audit-coordinator` and `reverse-engineering`. Their editable source is in `prompts/*.md`. Create, edit and delete additional entries in **Plugins → My Plugins → Modes & Prompts → Settings → System prompt management**. Drafts only become selectable once the title and body both contain text. Edits save after a short debounce, on blur and when the editor unmounts.

**Goal OK** is a recommendation shown in both pickers. Only custom presets allow editing this flag. Existing built-in overrides from earlier versions remain effective and read-only. It defaults to off for Research and Prototype, whose instructions allow stopping at an experimental conclusion, and on for the other built-ins. New and legacy custom entries default to off. Custom rows retain a separate badge even when their name matches a built-in. While the session Goal is active and armed, the header button for an unmarked selection alternates red and white every half second. Reduced motion uses a steady red warning. The tooltip explains how to choose another preset. No preset, an unknown selection, a paused, disarmed, blocked or finished Goal, and the New Session picker show no warning. The flag never reaches a model or changes permissions, selection or Goal activation.

Mode Mod stores new documents under `$DSH_HOME/plugin/data/mode-mod/`. For each filename already present under `$DSH_HOME/plugin/data/goal-verifier/`, it keeps using that file for both reads and writes. This preserves IDs, stars, explicit None and retired prompts without copying data. If both files exist, the goal-verifier copy takes precedence. The global `defaultGoal` setting now belongs to the `mode-mod` row and defaults to `prototype`. Move any custom global override to that row when upgrading.

| File | Contents |
| --- | --- |
| `custom-system-prompts.json` | Editable prompts with stable IDs, titles, descriptions, bodies, goalOk flags and built-in flag overrides |
| `project-system-prompt-preset.json` | Defaults set by the star in New Session, keyed by the closest Git root or the working directory |
| `session-goal-overrides.json` | Session selections and retired text for deleted prompts |

The session selection wins over the longest matching project path, followed by the global `defaultGoal` setting. An absent selection inherits. Choosing **None** blocks inheritance. The first assembly pins the inherited value, so later changes to a project default cannot move an existing conversation. A seeded fork owns its own selection. Subagents receive no development section.

## Editing built-in prompts

Built-in presets and the active-preset header are static Markdown files under `prompts/`. Names use lowercase kebab-case. Run `pnpm prompts:format` to wrap plain paragraphs and list continuations to 80 columns. The formatter preserves blank lines, headings, lists and code blocks; a trailing backslash marks a required single line break. Run `pnpm build:runtime` afterwards. The build maps each `name.md` to `__PROMPT_NAME__` and removes soft wraps and the trailing backslash markers before embedding the text. `src/prompt-globals.d.ts` declares the compile-time prompt names. Runtime user-authored preset and prompt data are unchanged.

## Changing an active session

The conversation header switches the current session without changing the project default. The Host renders `goal-verifier:goal` immediately after the persona suffix. A change takes effect on the next assembly through DSH's ordinary prompt updates. A switch to another preset adds a persistent `# Active Development Preset` header to clarify what supersedes earlier guidance. Repeated assembly with an unchanged selection produces identical text.

Deleting a custom preset clears project defaults and session selections pointing to it. Affected sessions retain the previously rendered text under `retired` until an explicit new selection. Editing a preset in place changes its text on the next assembly. Built-in prompt text is read-only.

## Local owner API

Mode Mod retains the original API routes for compatibility. The web Host serves authenticated, loopback-only routes under `/api/goal-verifier/`. The picker reads `GET state?session=<id>` and writes `POST goal` or `POST project` with `{ session, value }`. Pass a preset ID, `"none"` or `null` to inherit. The settings page uses `GET prompts` and `POST prompt` with the actions `create`, `update` and `delete`. Custom fields include a boolean `goalOk`. The endpoint rejects changes to built-in presets, including the retired `set-builtin-goal-ok` action.
