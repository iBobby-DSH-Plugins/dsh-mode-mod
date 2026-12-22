# dsh-mode-mod

Supplies system-prompt presets, project-level language requirements injected as persistent context, Creator's source context, PTC call guidance, and the browser-and-file research modes 资料搜索 (native) and 资料整理 (PTC).

## Compatibility

Verified: DSH 0.3.0-rc.4 (source review and automated checks). Desktop testing is still pending.

## Features

- Choose a [development prompt](docs/development-prompts.md) in New Session or the session header. **Goal OK** marks a recommendation for sustained work. During an active Goal, the header flashes red and white once per second for a preset without this label. Change the label for any preset in Settings → System prompt management. It has no effect on execution or tools.

- Manage per-language requirement entries in Settings → 语言要求管理, then multi-select them per project beside the mode picker (new session) or in the conversation header. The selected text is injected as persistent context into every session of that project, subagents included, without changing the system prompt or waking an idle model; edits append the updated text, unselecting deletes nothing, and a project with no selection injects nothing.
- Subagents receive PTC guidance and project language requirements. Only top-level sessions receive communication guidance.
- The PTC default and maximum `run_code` timeout are one day. Inner tools keep their own deadlines.
- Standard, PTC, and Creator sessions end their system prompt with the `## Communication` style section (direct, precise language; report only material deviations) after the persona suffix. It follows the live mode, so Minimal and the research modes never show it.
- `资料搜索` and `资料整理` modes: research sessions with exactly 23 Chrome DevTools browser tools (`mcp__chrome_devtools__*`, including `evaluate_script` for page-level reads) plus the four file tools `read`, `write`, `edit`, and `apply_patch`. `upload_file` is excluded and the profiling/debugging tools are not listed; every other tool (bash, glob/grep search, web search/fetch, subagents, other MCP servers) is masked for those modes only. Their assembled prompt also clears the `tool:subagent` guidance text through the host's assembly waterfall, including the Agent-scoped `subagent` tool that `dsh-subagent` registers and that a preset shadow cannot hide; other modes keep that guidance. `资料搜索` presents them as native tools; `资料整理` uses the PTC registry, so the same tools remain callable inside `run_code`, but only eight common signatures appear in its quick reference. A short recipe shows how to transfer page data within one program and call `write` once, without sending full rows back to the model. Both reuse the profile's shared Chrome DevTools browser, mount the fs tool row themselves (the web composition disables the shared fs rows), hide the MCP resource section, non-browser MCP server descriptions, deployment file/GUI guidance, the generic harness identity line, and optional runtime/time context from their prompt (the research persona is the whole system prompt; only the working directory stays visible so file paths resolve), and answer conclusion-first with links to the pages they actually opened. The persona directs the model to return data inline from `evaluate_script` and save through the session file tools instead of Chrome MCP file arguments. The profile needs the Chrome DevTools MCP server for browsing; without it only the preset-owned file tools remain.

## Install or update

Update together with `dsh-goal-verifier` when moving from a version that provided its own prompt management. Existing prompt documents, session choices and project defaults are reused in place.

Clone this fork (`iBobby-DSH-Plugins/dsh-mode-mod`) and install the checkout into the profile you use:

```sh
dsh plugin --profile web add link:/absolute/path/to/dsh-mode-mod
```

For Desktop, first launch it once, quit it, then use its bundled CLI with `--profile desktop`. Restart the target Host and refresh its client after installing or updating. A running Host does not reload linked code merely because files changed.

## Documentation

[Behavior and development reference](docs/behavior.md) covers language requirements, persistence, API routes, Creator integration, and source-check commands. `cordis.patch.yml` owns the PTC timeout configuration; `presets/creator-cordis.patch.yml` owns the Creator overlay; `presets/web-research.patch.yml` declares the 资料搜索 preset and `src/web-research.ts` owns its preset-scope tool mask.

## License

This repository's original code and documentation are licensed under [MITNC-1.0](LICENSE).
