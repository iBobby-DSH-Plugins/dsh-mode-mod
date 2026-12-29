# 模式与提示词预设

简体中文 · [English](https://github.com/iBobby-DSH-Plugins/dsh-mode-mod/blob/main/README.en.md)

为不同项目保存语言要求，按任务切换系统提示词和资料研究模式。

已验证 DSH 0.4.0-rc.1 的源码、自动化检查及隔离 Web 加载，尚未在该版 Desktop 实测。

插件声明的 Node.js 版本范围 `^22.19.0 || >=24.0.0`

## 安装与使用

在 DSH Desktop 的「插件 → 添加插件 → Git 仓库」中粘贴以下地址，安装后完全退出并重新打开 DSH。

```text
https://github.com/iBobby-DSH-Plugins/dsh-mode-mod.git
```

在新会话或会话顶部选择提示词预设。运行 Goal 时，未标记 **Goal OK** 的预设会红白闪烁提醒。内置预设的标记只读。自定义预设可在「插件 → 我的 → 模式与提示词预设 → 设置 → 系统提示词管理」调整标记。

![预设编辑器中的 Goal OK 选项](https://raw.githubusercontent.com/iBobby-DSH-Plugins/dsh-mode-mod/main/docs/images/goal-presets.webp)

切换工作树后，项目语言要求和默认目标按当前本地目录读取与设置。已固定的会话目标保持不变。

## 模式之外还能选什么？

| 范围 | 用法 |
|---|---|
| 会话 | 保留 DSH 模式选择，另选开发提示词。Goal OK 只作提醒，不决定目标何时结束。 |
| 项目 | 在语言要求管理中创建规则，按项目多选，子代理也会收到。 |
| 资料研究 | 「资料搜索」直接调用浏览器和文件工具，「资料整理」通过 PTC 调用。浏览器操作需配置 Chrome DevTools MCP。 |

从旧版 Goal 预设管理迁移时同时更新两个插件。已有预设和选择会保留。

[开发预设](https://github.com/iBobby-DSH-Plugins/dsh-mode-mod/blob/main/docs/development-prompts.md) · [行为与配置](https://github.com/iBobby-DSH-Plugins/dsh-mode-mod/blob/main/docs/behavior.md)

## 来源与许可

iBobby 的原创代码和文档采用 [MITNC-1.0](LICENSE)。
