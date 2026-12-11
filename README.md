# dsh-mode-mod

Adds a separate system-prompt preset picker to DeepSeek Harness. Seven development goals and custom prompts can be selected independently of the native agent mode. The plugin also supplies project-level language requirements injected as persistent context, Creator's source context, PTC call guidance, and the browser-and-file research modes 资料搜索 (native) and 资料整理 (PTC).

## Compatibility

Verified: DSH 0.2.2-rc.2 (source review, focused automated checks and Web acceptance with all 14 local plugins). Web checks covered Creator persona/PTC, Utility goal selection independent of Standard mode, and an empty research model-tool request without a browser MCP server after cold restore. The research browser backend then moved from Playwright MCP to Chrome DevTools MCP; its allow list is covered by automated regressions. An isolated Host smoke test on DSH 0.2.2-rc.5 with Chrome DevTools MCP 1.15.0 verified both the single-program, single-write PTC flow and native browsing/file tools. This is separate from Web/Desktop interaction or live model testing.

## Features

- Choose a goal beside the mode picker, in a new session or an existing conversation.
- Session choices persist; new sessions inherit the project default, then the global default. “None” explicitly disables a goal.
- Manage custom prompts in Settings → 系统提示词管理.
- Manage per-language requirement entries in Settings → 语言要求管理, then multi-select them per project beside the mode picker (new session) or in the conversation header. The selected text is injected as persistent context into every session of that project, subagents included, without changing the system prompt or waking an idle model; edits append the new version, unselecting deletes nothing, and a project with no selection injects nothing.
- Ordinary forks own their goal selection. Subagents receive PTC guidance but no goal or communication section.
- The PTC default and maximum `run_code` timeout are one day. Inner tools keep their own deadlines.
- Standard, PTC, and Creator sessions end their system prompt with the `## Communication` style section (direct, precise language; report only material deviations) right after the goal. It follows the live mode, so Minimal and the research modes never show it.
- `资料搜索` and `资料整理` modes: research sessions with exactly 23 Chrome DevTools browser tools (`mcp__chrome_devtools__*`, including `evaluate_script` for page-level reads) plus the four file tools `read`, `write`, `edit`, and `apply_patch`. `upload_file` is excluded and the profiling/debugging tools are not listed; every other tool (bash, glob/grep search, web search/fetch, subagents, other MCP servers) is masked for those modes only. `资料搜索` presents them as native tools; `资料整理` enables the PTC executor, so the same tools remain callable inside `run_code`, but only eight common signatures appear in its quick reference. A short recipe shows how to transfer page data within one program and call `write` once, without sending full rows back to the model. Both reuse the profile's shared Chrome DevTools browser, mount the fs tool row themselves (the web composition disables the shared fs rows), hide the MCP resource section, non-browser MCP server descriptions, deployment file/GUI guidance, the generic harness identity line, and optional runtime/time context from their prompt (the research persona is the whole system prompt; only the working directory stays visible so file paths resolve), and answer conclusion-first with links to the pages they actually opened. The persona directs the model to return data inline from `evaluate_script` and save through the session file tools instead of Chrome MCP file arguments. The profile needs the Chrome DevTools MCP server for browsing; without it only the preset-owned file tools remain.

## Install or update

Clone this fork (`iBobby-DSH-Plugins/dsh-mode-mod`) and install the checkout into the profile you use:

```sh
dsh plugin --profile web add link:/absolute/path/to/dsh-mode-mod
```

For Desktop, first launch it once, quit it, then use its bundled CLI with `--profile desktop`. Restart the target Host and refresh its client after installing or updating. A running Host does not reload linked code merely because files changed.

## Documentation

[Behavior and development reference](docs/behavior.md) covers selection and deletion effects, persistence, API routes, Creator integration, and source-check commands. `cordis.patch.yml` owns the PTC timeout configuration; `presets/creator-cordis.patch.yml` owns the Creator overlay; `presets/web-research.patch.yml` declares the 资料搜索 preset and `src/web-research.ts` owns its preset-scope tool mask.
