# Presets, persistence and Host integration

## What it does

1. **run_code guidance, host-injected** (`src/guidance.ts`) — one
   system-prompt section after the tools SDK bindings reminding the model
   that `run_code`'s own `description` argument is required and nested
   tool-call descriptions do not satisfy it. Injected on every agent —
   subagents included — whose live composition presents PTC (presets
   `ptc` and `cordis`).
2. **Communication style, host-injected** (`src/guidance.ts`) — the
   `## Communication` paragraph as one system-prompt section
   (`mode-mod:communication`) registered through each TOP-LEVEL agent's own
   context after the persona suffix, rendered
   only while the live composition is one of the built-in coding presets:
   `standard`, `ptc`, and `cordis`. It follows preset switches the same way
   the guidance does: on any other preset it renders empty text and the
   renderer leaves it out. Minimal is a complete persona (its assembly keeps
   only the persona prefix), so it cannot carry the section and is not listed;
   the research presets keep their whole research persona, and subagents
   omit the communication section.
3. **Creator mode** — the former `dsh-creator-source-context` override of
   `preset-cordis`: the source-reference persona suffix and PTC tool
   presentation. `tools/verify-template.mjs` compares the overlay with the selected checkout; the repository development instructions own its allowed differences.
4. **资料搜索 mode (browser plus file research)** — `presets/web-research.patch.yml`
   inserts `preset-web-research` (id `web-research`, order 6, display name
   资料搜索). The preset mounts a research persona, the standard compaction
   group, the file tool row, and this package's `web-research-toolset` row
   (`src/web-research.ts`). The web composition disables the shared fs root
   rows, so the preset mounts `@deepseek-ai/dsh-tool-fs` itself with
   `applyPatch: true`; that row supplies read/write/edit/apply_patch in the
   preset scope, where the mask allow list keeps them. It mounts no
   time-context row, so no clock reading is injected either.
   That row registers a deny mask in the PRESET scope, which every agent of the
   preset inherits: every global tool outside the allow list is denied. The
   allow list itself is exactly the 23 Chrome DevTools browser tools
   (`mcp__chrome_devtools__*` minus `upload_file`) plus the four file tools
   (`read`, `write`, `edit`, `apply_patch`), and the preset mounts
   `@deepseek-ai/dsh-tool-fs` itself because the web composition disables the
   shared fs root rows. The registry filters both lookup and enumeration,
   while a scoped guard rejects calls outside the allow list. Local uploads stay out; page-level JavaScript is available
   through `evaluate_script`. The profiling/debugging tools (performance
   traces, heap snapshots, screencast, logpoints, Lighthouse, CSS inspection)
   are not listed either: a research session can navigate, read, interact, run
   page script, and save or revise files, but it cannot run shell commands or
   local code. The persona also states the file channel explicitly: the
   browser tool file arguments are not the mode's save channel. Return browser
   results inline and save them through the session's file tools inside the
   working directory. Report denied writes instead of probing other locations.
   The sibling preset `web-research-ptc` (资料整理, order 7) mounts the same
   persona text, fs row, compaction group, and mask. With `ptc: true` the mask
   mounts the host's `PtcToolRegistry` from `@deepseek-ai/dsh-tool-registry-ptc`.
   The guard admits `run_code` and the 27 permitted bindings. The registry
   renders a TypeScript quick reference from the current step's bindings:
   the six Chrome tools list_pages/new_page/select_page/navigate_page/evaluate_script/
   take_snapshot, plus read/write. It omits tools not admitted to the current
   step and takes pageId presence and optionality from each Chrome tool's live
   schema. Other common arguments are curated and should be checked against
   Chrome MCP and file-tool schemas when upgrading. The renderer leaves tool
   bindings, approval, and other modes untouched; it stops applying on a
   switch away from the preset.
   The short data-writing recipe tells the model to keep one program: extract
   with `evaluate_script`, parse the JSON fenced in the MCP text result, collect
   page data in variables, call `tools.write` once at the end, and return only
   a count or small sample rather than sending full rows through the model.
   Every other inherited global capability — bash/PowerShell, glob/grep
   search, PTC `run_code`, web search/fetch, subagent/workflow, skills,
   todo, present, plugin manager, MCP resource helpers, codegraph,
   external_subagent — is masked for these sessions only; other modes keep
   their full tool lists. The native and PTC registries filter the included source
   so even Agent-owned registrations must pass the same allow list. A preset-owned monotonic guard rejects calls outside that allow
   list, including Agent-owned tools registered after the preset mounts. Native code
   still owns execution, approval, scheduling, cancellation and results. Scope
   rebind on preset switching selects/restores the corresponding registry and
   guard without changing the Agent-owned registrations. Because the
   profile's Chrome DevTools MCP row can register after the bundle patch, the
   mask recomputes on `tools/change`: a newly connected server's
   non-allow-listed names join the deny set, and a deny set that empties lifts
   the mask. Allow-listed names are never denied, so the file tools stay
   available before the browser connects. A new upstream browser tool stays
   outside the boundary until it is added to the allow list, so an upgrade
   cannot silently widen the mode. The same row
   shadows MCP prompt text the mode cannot use: the shared
   `mcp-resource-servers` section (it advertises resource tools this mode
   masks) and every non-browser server's `mcp:<server>` instruction section,
   so codegraph/external_subagent descriptions never enter the research
   system prompt. It also shadows `ui:deliverable-file-references` (desktop
   present/file-link guidance; this mode has no present tool), `harness:source`,
   and `app:web-surface` (the checkout and Web GUI developer orientation),
   since a research session never presents deliverables through the desktop
   surface or extends DSH. It also shadows `harness:identity`, the generic "You are an
   AI agent powered by DeepSeek Harness" opener, so the research persona is the
   mode's whole system prompt. The Chrome DevTools server's own instructions
   stay visible, and other modes keep every section unchanged.
   Prompt text a plugin registers on the **agent** scope cannot be shadowed
   from a preset scope: the nearest scope wins, and re-registering the same
   name in that scope is a duplicate error. The research row therefore also
   registers a preset-scoped `system-prompt/assemble` waterfall listener that
   clears the effective `tool:subagent` section's `text` for every
   assembly whose scope descends from this preset, after the host assembles
   its sections. This covers both the built-in delegation tools and the
   Agent-owned `subagent` tool that `dsh-subagent` registers in the Agent's
   own scope; a same-name preset shadow cannot hide that nearer registration.
   The listener changes only this section's text, leaves the tool declarations
   and other sections untouched, and stops applying for other modes or after
   the Agent leaves the preset or the row is disposed. `dsh-subagent` publishes
   its named-profile catalog as an optional context entry
   (`dsh-subagent:profiles`), not a section, so `includeRuntimeContext: false`
   suppresses it in bulk here. Apart from the `tool:subagent` listener, the
   preset-scope empty shadows still cannot hide agent-scope sections. A preset
   restriction likewise cannot name agent-owned tools: the compact SDK omits
   them unless they are among its eight names, the native registry filters by
   the allow list, and the guard denies any call outside the allow list in
   both modes.
   The persona sets `includeRuntimeContext: false`, which suppresses every
   optional runtime-context entry (sandbox policy, approval policy, checkout,
   GUI URL); the required `working-directory:current` entry stays visible
   because the file tools resolve relative paths against it. A research turn
   therefore carries the working directory but no other runtime context and
   no time-context message; other modes keep everything. Switching into the
   mode clears an earlier retained snapshot through the harness's own
   "context cleared" update.
   The browser is the shared profile-level Chrome DevTools server: same Chrome
   profile, tabs, and login state as other sessions, no second browser and no
   plugin-owned persistence. File editing comes from the preset's own fs row
   (the same `read`/`write`/`edit`/`apply_patch` implementations as every
   other preset, so the harness sandbox and approval policy still apply); the
   persona fixes the research contract —
   search interaction only; no login/registration, non-search form
   submission, purchase, posting, deletion, messaging, or account changes; on
   login walls, paywalls, or CAPTCHAs, switch sources and say what was
   unavailable; answers are conclusion-first with links to pages actually
   opened and a source list, cross-checking key facts where feasible. A
   profile without the Chrome DevTools MCP row has no browser tools; its
   preset-owned file tools are still available, with no capability fallback.
5. **Project language requirements (context injection)** — the user’s per-language requirements move
   out of hand-maintained `AGENTS.md` files into a plugin-managed checklist:
   - **Entries** are global
     (`$DSH_HOME/plugin/data/mode-mod/language-requirements.json`, atomic
     writes, ids `lang-<12 hex>`), each a name plus a multi-line requirement
     body. There are no built-in entries. Settings → 语言要求管理 adds, edits
     and deletes them; edits auto-save (no Save button) and an entry joins the
     picker once both its name and body are non-empty. A changed body gets a fresh internal delivery ID. There is no edit counter or revision history. Saving unchanged text or renaming an entry keeps its delivery ID.
   - **Selection is project-level only**
     (`project-language-requirements.json`, absolute git-root keys,
     resolved by `resolveProjectRoot`).
     There is no session tier and no global default. The New Session seat and
     the in-session header seat are two registrations of one multi-select
     component over the same backend route; the menu stays open while rows
     toggle and every selected row keeps its check.
   - **Injection is a persistent user message, never a system-prompt section**:
     role `user`, a fresh message identity, source kind
     `mode-mod-language` carrying `entryId`, `entryVersion` and the entry
     name, and the requirement text as content. It is delivered through the
     single Host verb `send(message, 'next-step', false)` — the harness
     `inject()`: a busy agent claims it at its nearest later step boundary; an
     idle agent keeps it durably pending without waking the driver, and the
     next waking message's turn claims all next-step input before its own
     next-turn item, so the requirement enters the same step ahead of the user
     message at no extra model call. `followup`/`steer` and next-turn delivery
     are never used, and no prompt section is added or modified anywhere.
   - **Coverage and dedupe.** Every agent is covered, subagents included. A new
     or resumed agent is reconciled on creation; agents that predate a hot
     reload are reconciled through the live agent registry. Delivery is
     suppressed when the host-only session projection
     `mode-mod-delivered-languages` already holds `(entryId, deliveryId)`, when
     the live inbox still pends it, or when a claim for it is unresolved —
     claimed into an open turn but not yet admitted to history. The projection
     is a pure synchronous fold over committed session events: its first read
     of a session cold-folds the full stored log (including a fork's
     inherited prefix), and the registry then keeps it current as events
     commit, so a plugin reload over an existing session deduplicates without
     rescanning history. Registration is awaited at plugin load, and a
     delivery decision never reads the projection before that registration
     has settled. A reconciliation inside a claim window defers instead of
     re-enqueueing; a turn that ends without admitting the claim (a rejected
     step, or an inbox cleared by cancellation) releases the suppression, and
     the next idle transition restores the project requirement. A running
     agent reconciled at plugin load waits for its next idle transition,
     because a claim that predates the plugin instance cannot be reconstructed
     from the log. Cancellation can therefore never mark a lost injection as
     delivered.
   - **Changes.** Removing a selection delivers nothing and deletes nothing;
     re-selecting an entry whose delivery ID is already in a session's history
     delivers nothing there, while a session that never received it still does;
     editing a body delivers the updated text to every live session of a
     project that selects the entry (append-only: the old text stays); deleting
     an entry clears it from every project selection and keeps injected
     history. A project with no selection injects nothing.
   - A Goal handoff replaces the working history. On that fresh step the plugin
     restores only the current project selections missing from the new context.
     This does not wake a session or replay formerly selected text.
   - Served by `GET /api/mode-mod/languages`,
     `POST /api/mode-mod/language` (create/update/delete) and
     `POST /api/mode-mod/language-selection` (replace one project's selection),
     loopback + same-origin only. Both documents are atomic and a malformed
     file reads as empty; the selection API rejects ids that are unknown or not
     yet complete.


## Behavior notes

- The 资料搜索 mask is preset-scoped: it never changes another mode's tool
  list, and switching a session away from the mode lifts it when the agent's
  scope parent rebinds to the new preset.
- Language requirements also cover subagents
  (`origin: "subagent"`): every live agent of a project is a delivery target,
  so a spawned subagent's first turn carries the project's current selection.

The PTC default and maximum timeout are one day, configured by the `ptc-runtime` override in `cordis.patch.yml`. PTC and Creator guidance tells the agent to set timeouts on individual tool calls and omit `run_code.timeoutMs`, preserving the configured outer default. Inner-tool deadlines and user cancellation still apply. A running Host needs a restart to load changes to a linked plugin.


## Development and source checks

From a checkout of this fork:

```sh
pnpm install --frozen-lockfile
pnpm check
node tools/verify-template.mjs /absolute/path/to/deepseek-harness
```

Use the DSH 0.3.0-rc.2 checkout for template comparison. The verifier parses conditional expressions without evaluating them and checks that Creator adds exactly one enabled PTC root.

The default mode for a profile is configured by `agent-preset-registry`. Installation and updates use the [README](../README.md).

### Source and delivery

Edit `src/*.ts`; `pnpm build:runtime` regenerates the committed Host modules and wrapped Client in `lib/`, with maps. Static model-facing prompts live in lowercase kebab-case Markdown files under `prompts/`: `ptc-guidance.md`, `communication.md`, `research-ptc-guidance.md`, and `research-persona.md`. `pnpm prompts:format` wraps paragraphs and list continuations to 80 columns. Ordinary adjacent body lines are soft wraps that the build joins; blank lines, headings, lists, and literal blocks stay structural. A trailing backslash marks an intentional single line break and is removed from the compiled text. The build passes `promptDefines()` to tsdown `define` for `src/guidance.ts` and regenerates the anchored persona scalar in `presets/web-research.patch.yml` from `research-persona.md`; both research presets keep sharing it. Dynamic user-entered text such as language-requirement bodies is never reformatted. The Creator overlay keeps its source-context suffix and plan-mode section in native folded YAML within 80 columns, with the same parsed values as the shipped template. The API's pure data types live in `src/protocol.ts`; Host and Client have separate type configurations. Locale, icon and the three patch files remain package-root resources.

Use the pinned pnpm version and Node 22.19+ on the Node 22 line or Node 24.11+ for development tools. `pnpm typecheck` checks both environments. `pnpm test` builds a temporary candidate and runs Host, Client and template regressions. `pnpm check:dist` rebuilds without replacing working lib, compares the full generated set (including the generated research persona and compiled prompt text), checks the packed entries/maps/resources and installs the tarball in a temporary project. `pnpm check` reuses one candidate build for tests and distribution checks. Installation loads committed JS and never compiles TS or writes a daily Profile during checks.


Run `node --test tests/web-research-runtime.test.mjs tests/web-research.test.mjs` after `pnpm build:runtime` for the research boundary. The tests capture adapter tools, exercise scope changes and late registrations, and validate prompt assembly against the current PTC step. The runtime fixture does not execute a browser program.
