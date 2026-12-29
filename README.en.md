# Modes & Prompts

[简体中文](README.md) · English

Save project language requirements and switch between system prompts and research modes.

DSH 0.4.0-rc.1 verified by source review, automated checks and isolated Web loading. Desktop testing on this version is pending.

Plugin Node.js range `^22.19.0 || >=24.0.0`

## Install and use

In DSH Desktop, open Plugins → Add plugin → Git repository and paste this URL. Quit and reopen DSH after installation.

```text
https://github.com/iBobby-DSH-Plugins/dsh-mode-mod.git
```

Pick a prompt preset when starting a session or in its header. During an active Goal, presets without **Goal OK** flash red and white. Built-in flags are read-only. Change custom flags in Plugins → My Plugins → Modes & Prompts → Settings → System prompt management.

![Goal OK in the preset editor](https://raw.githubusercontent.com/iBobby-DSH-Plugins/dsh-mode-mod/main/docs/images/goal-presets.webp)

Project language requirements and default goals follow the current local worktree. Pinned session goals stay unchanged.

## Beyond the mode picker

| Scope | Usage |
|---|---|
| Session | Choose a development prompt alongside the DSH mode. Goal OK is advisory and does not decide when to stop. |
| Project | Define language requirements and select several for a project. They also apply to subagents. |
| Research | 资料搜索 calls browser and file tools directly. 资料整理 uses PTC. Browser actions require Chrome DevTools MCP. |

When migrating from versions that managed prompts inside Goal, update both plugins together. Existing prompts and selections carry over.

[Development prompts](https://github.com/iBobby-DSH-Plugins/dsh-mode-mod/blob/main/docs/development-prompts.md) · [Behavior and configuration](https://github.com/iBobby-DSH-Plugins/dsh-mode-mod/blob/main/docs/behavior.md)

## Sources and licensing

Original code and documentation by iBobby use [MITNC-1.0](LICENSE).
