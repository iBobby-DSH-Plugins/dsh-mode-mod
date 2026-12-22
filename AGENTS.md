# dsh-mode-mod development

This project provides project language requirements, PTC and communication guidance, the Creator overlay and the browser-plus-file 资料搜索 / 资料整理 modes. Preserve native preset selection and DSH product sources.

Own [development prompts](docs/development-prompts.md), the picker, settings, API and storage here. Root sessions and seeded forks have independent selections. Subagents do not receive this section. Goal execution, verification and tool descriptions belong to dsh-goal-enhancer.

- Creator may differ from the matching release Cordis preset only by the source-context persona suffix and the native PTC registry insertion. Preserve conditional expressions and all other rows; validate changes with `node tools/verify-template.mjs <release-checkout>`.
- PTC timeout settings belong in `cordis.patch.yml`; guidance must describe the installed configuration and preserve independent inner-tool deadlines.
- The `资料搜索` (native) and `资料整理` (PTC) modes are preset overlays in `presets/web-research.patch.yml`; their tool and MCP-prompt boundary is the preset-scope mask in `src/web-research.ts`, not prompt text. The mask row with `ptc: true` mounts `PtcToolRegistry` from `@deepseek-ai/dsh-tool-registry-ptc` (no native root, `run_code` admitted through the guard). Keep the allow list exact (23 browser tools including `evaluate_script`, plus the four file tools `read`/`write`/`edit`/`apply_patch`; never re-add `upload_file`), keep the `mcp-resource-servers` / non-browser `mcp:<server>` / harness-identity / file-reference / harness-source / web-surface shadows, and keep the runtime-context policy (persona suppression; only the `working-directory:current` entry stays visible so file paths resolve). Verify other modes keep their full tool lists, sections, and context injections.
- Keep Host storage/API work and browser presentation in their existing owners. Dispose agent-scoped prompt providers and UI registrations with their scopes.
- Use `pnpm test` for candidate-built regressions. For Host/preset changes use the intended release source; report source/automated checks separately from live model and Desktop results.

[README](README.md) owns the human entry and installation. [Behavior](docs/behavior.md) owns detailed runtime semantics, persistence, API and development commands. Configuration values remain in their source files.

共同构建与交付合同见[统一规范](../docs/plugin-development.md)；`src/` 是运行逻辑编辑源，`lib/` 由构建生成。具体维护命令由本项目开发文档拥有。
