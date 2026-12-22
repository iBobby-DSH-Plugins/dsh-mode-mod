window.__ModuleLoader__.load({
	id: "@local/dsh-mode-mod",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		// \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react = require("react");
		react = __toESM(react, 1);
		// src/client-contract.ts
		const primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		// src/errors.ts
		function errorDetails(error) {
			if (error === null || typeof error !== "object" && typeof error !== "function") return {};
			const value = error;
			return {
				...typeof value.message === "string" ? { message: value.message } : {},
				...typeof value.code === "string" ? { code: value.code } : {}
			};
		}
		// src/client/development-goals.ts
		const { useEffect: useEffect$1, useRef: useRef$1, useState: useState$1 } = react;
		const { Menu: Menu$1, IconChevronDownOutlineRegular: IconChevronDownOutlineRegular$1, IconGoalOutlineRegular } = primitives;
		const API$1 = {
			state: (sessionId) => "/api/goal-verifier/state?session=" + encodeURIComponent(sessionId),
			goal: "/api/goal-verifier/goal",
			project: "/api/goal-verifier/project",
			prompts: "/api/goal-verifier/prompts",
			prompt: "/api/goal-verifier/prompt"
		};
		function resolveApiUrl$1(path) {
			if (typeof document === "undefined") return path;
			try {
				return new URL(path.replace(/^\//, ""), document.baseURI).href;
			} catch {
				return path;
			}
		}
		async function fetchJson$1(url, init) {
			const response = await fetch(resolveApiUrl$1(url), init);
			let body = null;
			try {
				body = await response.json();
			} catch {}
			if (!response.ok) {
				const error = new Error(body && body.error || "HTTP " + response.status);
				error.status = response.status;
				throw error;
			}
			return body;
		}
		function loadState(sessionId) {
			return fetchJson$1(API$1.state(sessionId));
		}
		function post(path, sessionId, value) {
			return fetchJson$1(path, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					session: sessionId,
					value
				})
			});
		}
		function listPrompts() {
			return fetchJson$1(API$1.prompts);
		}
		const presetChanges = /* @__PURE__ */ new Set();
		function postPrompts(body, keepalive) {
			const payload = JSON.stringify(body);
			let bytes = payload.length;
			try {
				bytes = new TextEncoder().encode(payload).length;
			} catch {}
			return fetchJson$1(API$1.prompt, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: payload,
				keepalive: keepalive === true && bytes < 61440
			}).then((result) => {
				for (const refresh of presetChanges) refresh();
				return result;
			});
		}
		const LABELS_ZH$1 = {
			goal: "系统提示词预设",
			goalOkHint: "推荐用于持续执行。运行 Goal 时，未勾选的预设会在会话顶栏闪烁提醒。",
			goalWarning: "当前预设未标记 Goal OK，建议选择适合持续执行的预设。",
			none: "无预设",
			noneDesc: "不向系统提示词叠加目标文本",
			session: "本会话",
			project: "项目默认",
			globalTier: "全局默认",
			inherit: "(继承)",
			unselect: "未选择",
			setStar: "设为项目默认",
			clearStar: "取消项目默认",
			starHint: "☆ = 项目默认,不影响本会话",
			manageTitle: "系统提示词管理",
			manageIntro: "管理叠加到系统提示词上的预设。内置文本只读，自定义预设自动保存。",
			builtinGroup: "内置预设",
			customGroup: "自定义预设",
			builtinBadge: "内置 · 文本只读",
			customBadge: "自定义",
			draftBadge: "草稿",
			untitled: "未命名",
			add: "新增系统提示词",
			newTitle: "新的系统提示词",
			emptySelection: "从左侧选择一个预设，或新增一个。",
			noCustom: "还没有自定义预设。",
			titleLabel: "标题",
			titlePlaceholder: "例如：数据管道审查",
			descriptionLabel: "描述",
			descriptionPlaceholder: "一行说明，显示在预设选择器里",
			promptLabel: "系统提示词",
			promptPlaceholder: "输入要叠加到系统提示词中的完整文本…",
			draftHint: "标题和系统提示词都填写后，才会出现在会话的预设选择器中。",
			saving: "保存中…",
			dirty: "未保存",
			saveFailed: "保存失败",
			loading: "加载中…",
			loadFailed: "加载系统提示词失败。",
			retry: "重试",
			deletePreset: "删除预设",
			deleteConfirm: "确认删除这个预设？",
			deleteYes: "确认删除",
			cancel: "取消",
			deleteNotice: "预设已删除。已经使用它的会话会保留当前系统提示词，直到你为会话选择新的预设。",
			deletedSuffix: "（已删除）"
		};
		const LABELS_EN$1 = {
			goal: "System-prompt preset",
			goalOkHint: "Recommended for sustained work. Unmarked presets flash in the header during an active Goal.",
			goalWarning: "This preset lacks Goal OK. Consider a preset for sustained work.",
			none: "None",
			noneDesc: "Layer no goal text onto the system prompt",
			session: "session",
			project: "project default",
			globalTier: "global default",
			inherit: "(inherited)",
			unselect: "unselected",
			setStar: "Set as project default",
			clearStar: "Clear project default",
			starHint: "☆ = project default; does not change this session",
			manageTitle: "System prompt management",
			manageIntro: "Manage the presets layered onto the system prompt. Built-in text is read-only. Custom presets save automatically.",
			builtinGroup: "Built-in presets",
			customGroup: "Custom presets",
			builtinBadge: "Built-in · read-only text",
			customBadge: "Custom",
			draftBadge: "Draft",
			untitled: "Untitled",
			add: "Add system prompt",
			newTitle: "New system prompt",
			emptySelection: "Select a preset on the left, or add one.",
			noCustom: "No custom presets yet.",
			titleLabel: "Title",
			titlePlaceholder: "e.g. Data pipeline review",
			descriptionLabel: "Description",
			descriptionPlaceholder: "One line, shown in the preset picker",
			promptLabel: "System prompt",
			promptPlaceholder: "Enter the full text to layer onto the system prompt…",
			draftHint: "A preset appears in the session picker once both its title and system prompt are filled in.",
			saving: "Saving…",
			dirty: "Unsaved",
			saveFailed: "Save failed",
			loading: "Loading…",
			loadFailed: "Failed to load system prompt presets.",
			retry: "Retry",
			deletePreset: "Delete preset",
			deleteConfirm: "Delete this preset?",
			deleteYes: "Delete",
			cancel: "Cancel",
			deleteNotice: "Preset deleted. Sessions already using it keep their current system prompt until you choose a new preset for them.",
			deletedSuffix: " (deleted)"
		};
		function labelsFromEnvironment$1() {
			const source = typeof document !== "undefined" && document.documentElement && document.documentElement.lang || typeof navigator !== "undefined" && navigator.language || "";
			return String(source).toLowerCase().startsWith("zh") ? LABELS_ZH$1 : LABELS_EN$1;
		}
		let cachedLabels$1 = null;
		let labelVersion$1 = 0;
		const labelListeners$1 = /* @__PURE__ */ new Set();
		function activeLabels$1() {
			return cachedLabels$1 || (cachedLabels$1 = labelsFromEnvironment$1());
		}
		function refreshLabels$1() {
			const next = labelsFromEnvironment$1();
			if (next === cachedLabels$1) return;
			cachedLabels$1 = next;
			labelVersion$1 += 1;
			for (const notify of labelListeners$1) notify();
		}
		function chineseLabelsActive$1() {
			return activeLabels$1() === LABELS_ZH$1;
		}
		const L$1 = new Proxy({}, { get: (_target, key) => activeLabels$1()[key] });
		let labelObserver$1;
		function subscribeLabels$1(notify) {
			if (!labelListeners$1.size && typeof document !== "undefined" && typeof MutationObserver !== "undefined" && document.documentElement) {
				labelObserver$1 = new MutationObserver(refreshLabels$1);
				labelObserver$1.observe(document.documentElement, {
					attributes: true,
					attributeFilter: ["lang"]
				});
				refreshLabels$1();
			}
			labelListeners$1.add(notify);
			return () => {
				labelListeners$1.delete(notify);
				if (!labelListeners$1.size) {
					labelObserver$1?.disconnect();
					labelObserver$1 = void 0;
				}
			};
		}
		function labelVersionSnapshot$1() {
			return labelVersion$1;
		}
		function useLabels$1() {
			return react.useSyncExternalStore(subscribeLabels$1, labelVersionSnapshot$1, labelVersionSnapshot$1);
		}
		const ZH_GOAL_DESCRIPTIONS = {
			research: "科学研究与算法实验。",
			prototype: "快速原型与可行性验证。",
			utility: "小型脚本与个人工具。",
			"host-extension": "宿主插件与应用扩展。",
			library: "库与包的开发维护。",
			software: "完整软件功能开发。",
			"agent-runtime": "代理运行时行为调整。",
			"audit-coordinator": "配合 general-audit 技能协调软件审计。",
			"reverse-engineering": "按用户范围开展逆向分析、验证、构建与交付。"
		};
		function goalDescription(id, fallback) {
			return chineseLabelsActive$1() && ZH_GOAL_DESCRIPTIONS[id] || fallback;
		}
		function alignBesideModeControl$1(node) {
			if (!node) return;
			let el = node.parentElement;
			for (let depth = 0; el && depth < 4; depth++, el = el.parentElement) if ((typeof el.className === "string" ? el.className : "").indexOf("heroOptions") !== -1 || getComputedStyle(el).marginLeft === "auto") {
				el.style.marginLeft = "0";
				return;
			}
		}
		function tierName(state) {
			if (state.retiredGoalName) return state.retiredGoalName + L$1.deletedSuffix;
			if (state.sessionValue !== null) return state.sessionValueName ?? L$1.none;
			if (state.projectValue !== null) return (state.projectValueName ?? L$1.none) + " " + L$1.inherit;
			if (state.globalValue !== null) return (state.globalValueName ?? L$1.none) + " " + L$1.inherit;
			return L$1.none;
		}
		const STAR_PATH = "M8 1.7l1.85 3.74 4.12.6-2.99 2.91.71 4.11L8 11.08l-3.69 1.98.71-4.11-2.99-2.91 4.12-.6z";
		function StarIcon({ filled }) {
			return react.createElement("svg", {
				width: "14",
				height: "14",
				viewBox: "0 0 16 16",
				"aria-hidden": true,
				fill: filled ? "currentColor" : "none",
				stroke: filled ? "none" : "currentColor",
				strokeWidth: "1.3",
				strokeLinejoin: "round"
			}, react.createElement("path", { d: STAR_PATH }));
		}
		function menuRow$1(name, description, star, goalOk = false, custom = false) {
			return react.createElement("span", { style: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				width: "100%",
				minWidth: 0
			} }, react.createElement("span", { style: {
				display: "flex",
				flexDirection: "column",
				gap: "2px",
				flex: "1",
				maxWidth: "280px",
				minWidth: 0
			} }, react.createElement("span", { style: {
				display: "flex",
				alignItems: "center",
				gap: "6px",
				fontSize: "13px",
				lineHeight: "20px",
				color: "var(--dsw-alias-label-primary)"
			} }, react.createElement("span", {
				title: String(name),
				style: {
					minWidth: 0,
					overflow: "hidden",
					textOverflow: "ellipsis"
				}
			}, name), custom && react.createElement("span", { style: managerStyles$1.badge }, L$1.customBadge), goalOk && react.createElement("span", {
				title: L$1.goalOkHint,
				style: {
					...managerStyles$1.badge,
					color: "var(--dsw-alias-label-primary)",
					fontWeight: 500
				}
			}, "Goal OK")), react.createElement("span", { style: {
				fontSize: "12px",
				lineHeight: "16px",
				color: "var(--dsw-alias-label-caption)",
				whiteSpace: "normal"
			} }, description)), star);
		}
		const NONE_ID = "__none__";
		function activationWatcher(ctx, sessionId) {
			return (id, revision, publish) => {
				let generation = 0;
				const matches = (goal) => goal?.id === id && goal.revision === revision && goal.activation === "armed";
				const read = () => {
					const ticket = ++generation;
					publish(false);
					ctx.remote.goals.get(sessionId).then((result) => {
						if (ticket === generation) publish(result.ok && matches(result.value));
					}, () => {});
				};
				const off = ctx.remote.$on("goal/activation-changed", (event) => {
					if (event.sessionId !== sessionId) return;
					generation++;
					publish(matches(event.goal));
				});
				const reset = ctx.on("connection/reset", read);
				read();
				return () => {
					generation++;
					off();
					reset();
				};
			};
		}
		const warningStyle = `
@keyframes mode-mod-goal-warning {
  0%, 100% { background-color: #bf182a; color: white; }
  50% { background-color: white; color: #bf182a; }
}
[data-mode-mod-goal-warning] {
  animation: mode-mod-goal-warning 1s steps(1, end) infinite;
  box-shadow: inset 0 0 0 1px #bf182a;
}
@media (prefers-reduced-motion: reduce) {
  [data-mode-mod-goal-warning] { animation: none; background-color: #bf182a !important; color: white !important; }
}`;
		function DevelopmentGoalPicker({ sessionId, developmentGoals, seat, useProjection, watchActivation }) {
			useLabels$1();
			const headerSeat = seat === "header";
			const goal = useProjection?.("goal")?.goal;
			const activeId = headerSeat && goal?.phase === "active" ? goal.id : void 0;
			const revision = goal?.revision;
			const [armed, setArmed] = useState$1(void 0);
			const key = activeId && JSON.stringify([
				sessionId,
				activeId,
				revision
			]);
			useEffect$1(() => {
				setArmed(void 0);
				if (activeId && revision !== void 0 && watchActivation) return watchActivation(activeId, revision, (yes) => setArmed(yes ? key : void 0));
			}, [
				activeId,
				revision,
				key,
				watchActivation
			]);
			const [state, setState] = useState$1(null);
			const [busy, setBusy] = useState$1(false);
			const [goalOpen, setGoalOpen] = useState$1(false);
			const [hover, setHover] = useState$1(false);
			const [starHover, setStarHover] = useState$1(void 0);
			const buttonRef = useRef$1(null);
			const reloadRef = useRef$1(() => {});
			useEffect$1(() => {
				let alive = true;
				let pending = 0;
				let attempts = 0;
				let latest = 0;
				const load = () => {
					clearTimeout(pending);
					const ticket = ++latest;
					developmentGoals.load(sessionId).then((next) => {
						if (!alive || ticket !== latest) return;
						setState(next);
						if (next.known !== true && attempts < 5) pending = setTimeout(load, 700 * ++attempts);
					}).catch(() => {
						if (alive) setState((current) => current ?? { known: false });
					});
				};
				load();
				reloadRef.current = load;
				presetChanges.add(load);
				const onVisible = () => {
					if (document.visibilityState !== "hidden") load();
				};
				window.addEventListener("focus", load);
				document.addEventListener("visibilitychange", onVisible);
				return () => {
					alive = false;
					clearTimeout(pending);
					presetChanges.delete(load);
					window.removeEventListener("focus", load);
					document.removeEventListener("visibilitychange", onVisible);
				};
			}, [sessionId, developmentGoals]);
			if (state === null || state.sessionId && state.sessionId !== sessionId) return null;
			const warn = !!key && armed === key && state.known && !!state.effectiveGoal && state.goals?.some((preset) => preset.id === state.effectiveGoal && preset.goalOk === false);
			const pick = async (value) => {
				if (busy) return;
				setBusy(true);
				try {
					setState(await developmentGoals.goal(sessionId, value));
				} catch {} finally {
					setBusy(false);
				}
			};
			const runProject = async (value) => {
				if (busy) return;
				setBusy(true);
				try {
					setState(await developmentGoals.project(sessionId, value));
				} catch {} finally {
					setBusy(false);
				}
			};
			const title = state.known !== true ? L$1.goal + " · " + L$1.none : L$1.goal + " · " + L$1.session + ": " + tierName(state) + " | " + L$1.project + ": " + (state.projectValue === null ? L$1.unselect : state.projectValueName ?? L$1.none) + " | " + L$1.globalTier + ": " + (state.globalValueName ?? L$1.none) + "  ·  " + L$1.starHint;
			const triggerStyle = {
				display: "inline-flex",
				alignItems: "center",
				gap: "4px",
				minHeight: "28px",
				padding: "0 8px",
				border: "none",
				borderRadius: "var(--dsw-radius-sm)",
				background: hover || goalOpen ? "var(--dsw-alias-interactive-bg-hover)" : headerSeat ? "var(--dsw-alias-fill-tsp-secondary)" : "transparent",
				color: busy ? "var(--dsw-alias-label-quaternary)" : headerSeat && !(hover || goalOpen) ? "var(--dsw-alias-label-tertiary)" : "var(--dsw-alias-label-primary)",
				fontSize: "13px",
				lineHeight: "20px",
				fontWeight: 500,
				whiteSpace: "nowrap",
				cursor: busy ? "default" : "pointer",
				maxWidth: headerSeat ? "180px" : "min(100%, 240px)",
				marginLeft: headerSeat ? void 0 : "6px"
			};
			const trigger = react.createElement("button", {
				type: "button",
				ref: (node) => {
					buttonRef.current = node;
					if (!headerSeat) alignBesideModeControl$1(node);
				},
				onClick: () => setGoalOpen((open) => {
					if (!open) reloadRef.current();
					return !open;
				}),
				onMouseEnter: () => setHover(true),
				onMouseLeave: () => setHover(false),
				disabled: busy,
				"aria-haspopup": "menu",
				"aria-expanded": goalOpen,
				"aria-label": L$1.goal,
				"aria-description": warn ? L$1.goalWarning : void 0,
				"data-mode-mod-goal-warning": warn ? "true" : void 0,
				title: warn ? L$1.goalWarning + "\n" + title : title,
				style: triggerStyle
			}, react.createElement(IconGoalOutlineRegular, {
				key: "icon",
				size: 16
			}), react.createElement("span", {
				key: "label",
				style: {
					minWidth: 0,
					overflow: "hidden",
					textOverflow: "ellipsis",
					whiteSpace: "nowrap"
				}
			}, state.retiredGoalName ? state.retiredGoalName + L$1.deletedSuffix : state.effectiveGoalName ?? L$1.none), react.createElement("span", {
				key: "chevron",
				style: {
					flex: "none",
					display: "inline-flex",
					color: warn ? "inherit" : "var(--dsw-alias-label-caption)"
				}
			}, react.createElement(IconChevronDownOutlineRegular$1, null)), warn ? react.createElement("style", { key: "warning" }, warningStyle) : null);
			const goalIds = new Set((state.goals ?? []).map((goal) => goal.id));
			const starredValue = state.projectValue !== null && (state.projectValue === "none" || goalIds.has(state.projectValue)) ? state.projectValue : null;
			const starFor = (value, isSelected) => {
				if (headerSeat) return null;
				const starred = starredValue === value;
				return react.createElement("span", {
					"aria-label": starred ? L$1.clearStar : L$1.setStar,
					title: starred ? L$1.clearStar : L$1.setStar,
					onMouseEnter: () => setStarHover(value),
					onMouseLeave: () => setStarHover((current) => current === value ? void 0 : current),
					onClick: (event) => {
						event.stopPropagation();
						event.preventDefault();
						if (busy) return;
						runProject(starred ? null : value);
					},
					style: {
						flex: "none",
						display: "inline-flex",
						padding: "4px",
						marginLeft: "auto",
						marginRight: isSelected ? "4px" : "24px",
						cursor: busy ? "default" : "pointer",
						color: starred ? "var(--dsw-static-amber-500, var(--dsw-alias-label-primary))" : starHover === value ? "var(--dsw-alias-label-primary)" : "var(--dsw-alias-label-quaternary)"
					}
				}, react.createElement(StarIcon, { filled: starred }));
			};
			const goalItems = [{
				id: NONE_ID,
				label: menuRow$1(L$1.none, L$1.noneDesc, starFor("none", (state.effectiveGoal ?? null) === null))
			}].concat((state.goals ?? []).map((goal) => ({
				id: goal.id,
				label: menuRow$1(goal.name, goalDescription(goal.id, goal.description), starFor(goal.id, state.effectiveGoal === goal.id), goal.goalOk, goal.custom)
			})));
			return react.createElement(Menu$1, {
				open: goalOpen,
				onClose: () => setGoalOpen(false),
				items: goalItems,
				selectedId: state.retiredGoalName ? "__retired__" : state.effectiveGoal ?? NONE_ID,
				onSelect: (id) => {
					setGoalOpen(false);
					pick(id === NONE_ID ? "none" : id);
				},
				align: headerSeat ? "end" : "start",
				portal: true,
				anchor: trigger
			});
		}
		const PROMPT_LIMITS$1 = {
			title: 80,
			description: 200,
			prompt: 65536
		};
		const managerStyles$1 = {
			page: {
				display: "flex",
				flexDirection: "column",
				gap: "24px",
				minWidth: 0,
				maxWidth: "720px",
				height: "100%",
				minHeight: 0,
				boxSizing: "border-box",
				color: "var(--dsw-alias-label-primary, #0f1115)"
			},
			header: {
				display: "flex",
				flexDirection: "column",
				gap: "4px",
				flexShrink: 0
			},
			title: {
				margin: 0,
				fontSize: "16px",
				lineHeight: "24px",
				fontWeight: 500
			},
			intro: {
				margin: 0,
				fontSize: "14px",
				lineHeight: "22px",
				color: "var(--dsw-alias-label-tertiary, #81858c)"
			},
			body: {
				display: "flex",
				gap: "16px",
				alignItems: "stretch",
				flexWrap: "wrap",
				minWidth: 0,
				flex: "1 1 auto",
				minHeight: 0
			},
			list: {
				flex: "0 0 190px",
				minWidth: "160px",
				display: "flex",
				flexDirection: "column",
				minHeight: 0
			},
			listScroll: {
				display: "flex",
				flexDirection: "column",
				gap: "4px",
				flex: "1 1 auto",
				minHeight: 0,
				overflowY: "auto"
			},
			listFooter: {
				flexShrink: 0,
				paddingTop: "6px"
			},
			editor: {
				flex: "1 1 320px",
				minWidth: 0,
				display: "flex",
				flexDirection: "column",
				gap: "12px",
				minHeight: 0
			},
			preset: {
				display: "flex",
				flexDirection: "column",
				gap: "12px",
				minWidth: 0,
				flex: "1 1 auto",
				minHeight: 0
			},
			group: {
				display: "flex",
				alignItems: "center",
				gap: "6px",
				padding: "6px 8px 2px",
				fontSize: "11px",
				lineHeight: "16px",
				letterSpacing: "0.03em",
				color: "var(--dsw-alias-label-caption, #adb2b8)"
			},
			rowTitle: {
				flex: "1 1 auto",
				minWidth: 0,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: "13px",
				lineHeight: "18px",
				fontWeight: 500
			},
			rowDesc: {
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: "11px",
				lineHeight: "16px",
				color: "var(--dsw-alias-label-caption, #adb2b8)"
			},
			badge: {
				flex: "none",
				padding: "0 6px",
				borderRadius: "999px",
				fontSize: "10px",
				lineHeight: "16px",
				color: "var(--dsw-alias-label-tertiary, #81858c)",
				background: "var(--dsw-alias-bg-module-platform, #f5f6f7)"
			},
			hint: {
				fontSize: "12px",
				lineHeight: "18px",
				color: "var(--dsw-alias-label-tertiary, #81858c)"
			},
			error: {
				fontSize: "12px",
				lineHeight: "18px",
				color: "var(--dsw-alias-state-error-primary, #ec1313)"
			},
			banner: {
				fontSize: "12px",
				lineHeight: "18px",
				padding: "8px 10px",
				borderRadius: "8px",
				border: "1px solid var(--dsw-alias-border-l2, rgba(0,0,0,.1))",
				background: "var(--dsw-alias-bg-module-platform, #f5f6f7)",
				color: "var(--dsw-alias-label-secondary, #61666b)"
			},
			field: {
				display: "flex",
				flexDirection: "column",
				gap: "6px",
				minWidth: 0,
				flexShrink: 0
			},
			label: {
				fontSize: "13px",
				lineHeight: "18px",
				color: "var(--dsw-alias-label-secondary, #61666b)"
			},
			textarea: {
				boxSizing: "border-box",
				width: "100%",
				minHeight: "160px",
				maxHeight: "420px",
				padding: "10px",
				border: "1px solid transparent",
				borderRadius: "8px",
				background: "var(--dsw-alias-bg-module-platform, #f5f6f7)",
				color: "var(--dsw-alias-label-primary, #0f1115)",
				font: "inherit",
				fontSize: "13px",
				lineHeight: "20px",
				outline: "none",
				resize: "vertical",
				flexShrink: 0
			}
		};
		function promptKey(entry) {
			return entry.kind + ":" + entry.id;
		}
		function statusText$1(status, message) {
			if (status === "saving") return L$1.saving;
			if (status === "dirty") return L$1.dirty;
			if (status === "error") return message ? L$1.saveFailed + ": " + message : L$1.saveFailed;
			return null;
		}
		function PromptListRow({ entry, selected, onSelect }) {
			useLabels$1();
			const [hover, setHover] = useState$1(false);
			const draft = entry.kind === "custom" && (!entry.title.trim() || !entry.prompt.trim());
			const description = entry.kind === "builtin" ? goalDescription(entry.id, entry.description) : entry.description;
			return react.createElement("button", {
				type: "button",
				onClick: onSelect,
				onMouseEnter: () => setHover(true),
				onMouseLeave: () => setHover(false),
				title: description || entry.title || L$1.untitled,
				"aria-pressed": selected,
				style: {
					display: "flex",
					flexDirection: "column",
					alignItems: "stretch",
					gap: "2px",
					width: "100%",
					padding: "7px 9px",
					textAlign: "left",
					border: "1px solid " + (selected ? "var(--dsw-alias-border-l2, rgba(0,0,0,.1))" : "transparent"),
					borderRadius: "8px",
					background: selected || hover ? "var(--dsw-alias-interactive-bg-hover, rgba(38,49,72,.06))" : "transparent",
					color: "inherit",
					font: "inherit",
					cursor: "pointer",
					minWidth: 0
				}
			}, react.createElement("span", { style: {
				display: "flex",
				alignItems: "center",
				gap: "6px",
				minWidth: 0
			} }, react.createElement("span", { style: managerStyles$1.rowTitle }, entry.title || L$1.untitled), draft ? react.createElement("span", { style: managerStyles$1.badge }, L$1.draftBadge) : null), react.createElement("span", { style: managerStyles$1.rowDesc }, description || " "));
		}
		function PromptTextField$1({ label, value, placeholder, maxLength, readOnly, multiline, fill, onChange, onBlur }) {
			const [focused, setFocused] = useState$1(false);
			const focusStyle = focused && !readOnly ? {
				borderColor: "var(--dsw-alias-state-business-primary, #4176e6)",
				background: "var(--dsw-alias-bg-layer-1, #fff)"
			} : null;
			const base = multiline ? managerStyles$1.textarea : void 0;
			const style = Object.assign({}, base, fill && multiline ? {
				flexGrow: 1,
				flexShrink: 1,
				flexBasis: "auto",
				height: "auto",
				minHeight: "160px",
				maxHeight: "none",
				resize: "none"
			} : null, focusStyle, readOnly ? { color: "var(--dsw-alias-label-secondary, #61666b)" } : null);
			const fieldStyle = fill ? Object.assign({}, managerStyles$1.field, {
				flexGrow: 1,
				flexShrink: 1,
				flexBasis: "auto",
				minHeight: 0
			}) : managerStyles$1.field;
			const common = {
				value: value === void 0 || value === null ? "" : value,
				placeholder,
				maxLength,
				readOnly,
				"aria-label": label,
				onFocus: () => setFocused(true),
				onBlur: () => {
					setFocused(false);
					if (onBlur) onBlur();
				},
				onChange: onChange ? (event) => onChange(event.target.value) : void 0,
				style
			};
			return react.createElement("label", { style: fieldStyle }, react.createElement("span", { style: managerStyles$1.label }, label), multiline ? react.createElement("textarea", common) : react.createElement(_deepseek_ai_dsh_client_ui_primitives.Input, {
				...common,
				style: void 0
			}));
		}
		function goalOkControl(checked, change, disabled = false) {
			return react.createElement("label", { style: {
				display: "flex",
				gap: "6px",
				alignItems: "center",
				flexWrap: "wrap",
				...managerStyles$1.label
			} }, react.createElement("input", {
				type: "checkbox",
				checked,
				disabled,
				"aria-label": "Goal OK",
				onChange: (event) => change(event.target.checked)
			}), "Goal OK", react.createElement("span", { style: managerStyles$1.hint }, L$1.goalOkHint));
		}
		function BuiltinPresetView({ preset, onChange, saving }) {
			useLabels$1();
			return react.createElement("div", { style: managerStyles$1.preset }, react.createElement("div", { style: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				minWidth: 0
			} }, react.createElement("span", { style: {
				fontSize: "14px",
				lineHeight: "22px",
				fontWeight: 500,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap"
			} }, preset.title), react.createElement("span", { style: managerStyles$1.badge }, L$1.builtinBadge)), react.createElement(PromptTextField$1, {
				label: L$1.titleLabel,
				value: preset.title,
				readOnly: true
			}), react.createElement(PromptTextField$1, {
				label: L$1.descriptionLabel,
				value: goalDescription(preset.id, preset.description),
				readOnly: true
			}), goalOkControl(preset.goalOk, onChange, saving), react.createElement(PromptTextField$1, {
				label: L$1.promptLabel,
				value: preset.prompt,
				readOnly: true,
				multiline: true,
				fill: true
			}));
		}
		function CustomPresetEditor({ preset, onLocalChange, onDeleted }) {
			useLabels$1();
			const [draft, setDraft] = useState$1({
				title: preset.title,
				description: preset.description,
				prompt: preset.prompt,
				goalOk: preset.goalOk
			});
			const [status, setStatus] = useState$1("saved");
			const [message, setMessage] = useState$1("");
			const [confirming, setConfirming] = useState$1(false);
			const [deleting, setDeleting] = useState$1(false);
			const draftRef = useRef$1(draft);
			const dirtyRef = useRef$1(false);
			const aliveRef = useRef$1(true);
			const timerRef = useRef$1(null);
			const chainRef = useRef$1(Promise.resolve());
			const deletedRef = useRef$1(false);
			const flush = (keepalive) => {
				if (deletedRef.current) return;
				if (timerRef.current !== null) {
					clearTimeout(timerRef.current);
					timerRef.current = null;
				}
				if (!dirtyRef.current) return;
				dirtyRef.current = false;
				const payload = draftRef.current;
				if (aliveRef.current) setStatus("saving");
				const run = async () => {
					try {
						await postPrompts({
							action: "update",
							id: preset.id,
							preset: payload
						}, keepalive);
						if (!aliveRef.current) return;
						setStatus(dirtyRef.current ? "dirty" : "saved");
						setMessage("");
					} catch (error) {
						dirtyRef.current = true;
						if (aliveRef.current) {
							setStatus("error");
							setMessage(errorDetails(error).message ?? "");
						}
					}
				};
				chainRef.current = chainRef.current.then(run, run);
			};
			const change = (field, value) => {
				const next = Object.assign({}, draftRef.current, { [field]: value });
				draftRef.current = next;
				dirtyRef.current = true;
				setDraft(next);
				setStatus("dirty");
				onLocalChange(next);
				if (timerRef.current !== null) clearTimeout(timerRef.current);
				timerRef.current = setTimeout(() => flush(false), 500);
			};
			useEffect$1(() => {
				aliveRef.current = true;
				return () => {
					aliveRef.current = false;
					flush(true);
				};
			}, []);
			const remove = async () => {
				if (deleting) return;
				setDeleting(true);
				deletedRef.current = true;
				if (timerRef.current !== null) {
					clearTimeout(timerRef.current);
					timerRef.current = null;
				}
				try {
					onDeleted(await postPrompts({
						action: "delete",
						id: preset.id
					}));
				} catch (error) {
					deletedRef.current = false;
					setDeleting(false);
					setStatus("error");
					setMessage(errorDetails(error).message ?? "");
				}
			};
			const incomplete = !draft.title.trim() || !draft.prompt.trim();
			return react.createElement("div", { style: managerStyles$1.preset }, react.createElement("div", { style: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				minWidth: 0
			} }, react.createElement("span", { style: {
				fontSize: "14px",
				lineHeight: "22px",
				fontWeight: 500,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap"
			} }, draft.title.trim() || L$1.untitled), react.createElement("span", { style: managerStyles$1.badge }, L$1.customBadge), react.createElement("span", { style: { flex: 1 } }), react.createElement("span", {
				style: status === "error" ? managerStyles$1.error : managerStyles$1.hint,
				title: message || void 0
			}, statusText$1(status, message))), react.createElement(PromptTextField$1, {
				label: L$1.titleLabel,
				value: draft.title,
				placeholder: L$1.titlePlaceholder,
				maxLength: PROMPT_LIMITS$1.title,
				onChange: (value) => change("title", value),
				onBlur: () => flush(false)
			}), react.createElement(PromptTextField$1, {
				label: L$1.descriptionLabel,
				value: draft.description,
				placeholder: L$1.descriptionPlaceholder,
				maxLength: PROMPT_LIMITS$1.description,
				onChange: (value) => change("description", value),
				onBlur: () => flush(false)
			}), goalOkControl(draft.goalOk, (value) => {
				change("goalOk", value);
				flush(false);
			}), react.createElement(PromptTextField$1, {
				label: L$1.promptLabel,
				value: draft.prompt,
				placeholder: L$1.promptPlaceholder,
				maxLength: PROMPT_LIMITS$1.prompt,
				multiline: true,
				fill: true,
				onChange: (value) => change("prompt", value),
				onBlur: () => flush(false)
			}), incomplete ? react.createElement("div", { style: managerStyles$1.hint }, L$1.draftHint) : null, react.createElement("div", { style: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				justifyContent: "flex-end",
				flexWrap: "wrap",
				paddingTop: "2px"
			} }, confirming ? react.createElement(react.Fragment, null, react.createElement("span", { style: managerStyles$1.hint }, L$1.deleteConfirm), react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				size: "sm",
				variant: "outline",
				onClick: () => setConfirming(false),
				disabled: deleting
			}, L$1.cancel), react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				size: "sm",
				style: { color: "var(--dsw-alias-state-error-primary)" },
				onClick: remove,
				disabled: deleting
			}, deleting ? L$1.saving : L$1.deleteYes)) : react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				size: "sm",
				style: { color: "var(--dsw-alias-state-error-primary)" },
				onClick: () => setConfirming(true),
				disabled: deleting
			}, L$1.deletePreset)));
		}
		function PromptManagerSection() {
			useLabels$1();
			const [data, setData] = useState$1(null);
			const [selectedKey, setSelectedKey] = useState$1(null);
			const [loading, setLoading] = useState$1(true);
			const [error, setError] = useState$1("");
			const [notice, setNotice] = useState$1("");
			const [creating, setCreating] = useState$1(false);
			const [savingFlag, setSavingFlag] = useState$1(false);
			const setBuiltinFlag = async (id, goalOk) => {
				setSavingFlag(true);
				setError("");
				try {
					const next = await postPrompts({
						action: "set-builtin-goal-ok",
						id,
						goalOk
					});
					setData((current) => current && {
						...current,
						builtins: next.builtins
					});
				} catch (failure) {
					setError(errorDetails(failure).message || L$1.saveFailed);
				} finally {
					setSavingFlag(false);
				}
			};
			const load = () => {
				setLoading(true);
				listPrompts().then((next) => {
					setData(next);
					setError("");
				}).catch((failure) => setError(errorDetails(failure).message || L$1.loadFailed)).finally(() => setLoading(false));
			};
			useEffect$1(() => {
				load();
			}, []);
			const builtins = data ? data.builtins : [];
			const custom = data ? data.custom : [];
			const entries = builtins.map((item) => Object.assign({}, item, { kind: "builtin" })).concat(custom.map((item) => Object.assign({}, item, { kind: "custom" })));
			useEffect$1(() => {
				if (data === null) return;
				if (selectedKey !== null && entries.some((entry) => promptKey(entry) === selectedKey)) return;
				const next = custom[0] ? "custom:" + custom[0].id : builtins[0] ? "builtin:" + builtins[0].id : null;
				setSelectedKey(next);
			}, [data, selectedKey]);
			const add = async () => {
				if (creating) return;
				setCreating(true);
				setError("");
				setNotice("");
				try {
					const next = await postPrompts({
						action: "create",
						preset: {
							title: L$1.newTitle,
							description: "",
							prompt: ""
						}
					});
					setData({
						builtins: next.builtins,
						custom: next.custom
					});
					setSelectedKey("custom:" + next.createdId);
				} catch (failure) {
					setError(errorDetails(failure).message || L$1.saveFailed);
				} finally {
					setCreating(false);
				}
			};
			const handleLocalChange = (id, next) => {
				setData((current) => current === null ? current : Object.assign({}, current, { custom: current.custom.map((item) => item.id === id ? Object.assign({}, item, next) : item) }));
			};
			const handleDeleted = (response) => {
				const remaining = response.custom;
				setData({
					builtins: response.builtins,
					custom: remaining
				});
				const next = remaining[0] ? "custom:" + remaining[0].id : response.builtins[0] ? "builtin:" + response.builtins[0].id : null;
				setSelectedKey(next);
				setNotice(L$1.deleteNotice);
			};
			const selected = entries.find((entry) => promptKey(entry) === selectedKey) || null;
			return react.createElement("div", { style: managerStyles$1.page }, react.createElement("div", { style: managerStyles$1.header }, react.createElement("h2", { style: managerStyles$1.title }, L$1.manageTitle), react.createElement("p", { style: managerStyles$1.intro }, L$1.manageIntro)), error ? react.createElement("div", { style: Object.assign({}, managerStyles$1.banner, managerStyles$1.error) }, error, data === null ? react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				size: "sm",
				variant: "outline",
				onClick: load
			}, L$1.retry) : null) : null, notice ? react.createElement("div", { style: managerStyles$1.banner }, notice) : null, data === null ? react.createElement("div", { style: managerStyles$1.hint }, loading ? L$1.loading : L$1.loadFailed) : react.createElement("div", { style: managerStyles$1.body }, react.createElement("div", { style: managerStyles$1.list }, react.createElement("div", { style: managerStyles$1.listScroll }, react.createElement("div", { style: managerStyles$1.group }, L$1.builtinGroup), builtins.map((entry) => react.createElement(PromptListRow, {
				key: "builtin:" + entry.id,
				entry: Object.assign({}, entry, { kind: "builtin" }),
				selected: selectedKey === "builtin:" + entry.id,
				onSelect: () => {
					setSelectedKey("builtin:" + entry.id);
					setNotice("");
				}
			})), react.createElement("div", { style: Object.assign({}, managerStyles$1.group, { marginTop: "4px" }) }, L$1.customGroup), custom.length === 0 ? react.createElement("div", { style: Object.assign({}, managerStyles$1.hint, { padding: "2px 9px" }) }, L$1.noCustom) : custom.map((entry) => react.createElement(PromptListRow, {
				key: "custom:" + entry.id,
				entry: Object.assign({}, entry, { kind: "custom" }),
				selected: selectedKey === "custom:" + entry.id,
				onSelect: () => {
					setSelectedKey("custom:" + entry.id);
					setNotice("");
				}
			}))), react.createElement("div", { style: managerStyles$1.listFooter }, react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				variant: "outline",
				size: "sm",
				style: { width: "100%" },
				onClick: add,
				disabled: creating
			}, "+ " + L$1.add))), react.createElement("div", { style: managerStyles$1.editor }, selected === null ? react.createElement("div", { style: managerStyles$1.hint }, L$1.emptySelection) : selected.kind === "builtin" ? react.createElement(BuiltinPresetView, {
				preset: selected,
				saving: savingFlag,
				onChange: (value) => setBuiltinFlag(selected.id, value)
			}) : react.createElement(CustomPresetEditor, {
				key: "custom:" + selected.id,
				preset: selected,
				onLocalChange: (next) => handleLocalChange(selected.id, next),
				onDeleted: handleDeleted
			}))));
		}
		function registerDevelopmentGoals(ctx) {
			const face = {
				load: loadState,
				goal: (sessionId, value) => post(API$1.goal, sessionId, value),
				project: (sessionId, value) => post(API$1.project, sessionId, value)
			};
			ctx.slots.inject("conversation.hero.options", () => ctx.slots.register({
				name: "conversation.hero.options",
				id: "goal-verifier-goal-picker",
				order: 0,
				inject: (sessionId) => ({
					developmentGoals: {
						...face,
						labels: L$1
					},
					seat: "hero"
				})
			}, DevelopmentGoalPicker));
			ctx.slots.inject("conversation.session.header.actions", () => ctx.slots.register({
				name: "conversation.session.header.actions",
				id: "goal-verifier-goal-switch",
				order: 0,
				inject: (sessionId) => ({
					developmentGoals: {
						...face,
						labels: L$1
					},
					seat: "header",
					watchActivation: activationWatcher(ctx, sessionId)
				})
			}, DevelopmentGoalPicker));
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "goal-verifier-prompts",
				order: 1020,
				label: () => L$1.manageTitle
			}, PromptManagerSection));
		}
		// src/client.ts
		const { useEffect, useRef, useState } = react;
		const { Menu, IconChevronDownOutlineRegular } = primitives;
		const API = {
			languages: (sessionId) => "/api/mode-mod/languages?session=" + encodeURIComponent(sessionId),
			language: "/api/mode-mod/language",
			languageSelection: "/api/mode-mod/language-selection"
		};
		function resolveApiUrl(path) {
			if (typeof document === "undefined") return path;
			try {
				return new URL(path.replace(/^\//, ""), document.baseURI).href;
			} catch {
				return path;
			}
		}
		async function fetchJson(url, init) {
			const response = await fetch(resolveApiUrl(url), init);
			let body = null;
			try {
				body = await response.json();
			} catch {}
			if (!response.ok) {
				const error = new Error(body && body.error || "HTTP " + response.status);
				error.status = response.status;
				throw error;
			}
			return body;
		}
		function listLanguages(sessionId) {
			return fetchJson(API.languages(sessionId));
		}
		function postLanguage(body, keepalive) {
			const payload = JSON.stringify(body);
			let bytes = payload.length;
			try {
				bytes = new TextEncoder().encode(payload).length;
			} catch {}
			return fetchJson(API.language, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: payload,
				keepalive: keepalive === true && bytes < 61440
			});
		}
		function postLanguageSelection(sessionId, ids) {
			return fetchJson(API.languageSelection, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					session: sessionId,
					ids
				})
			});
		}
		function toggleLanguageSelection(ids, id) {
			return ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];
		}
		const LABELS_ZH = {
			draftBadge: "草稿",
			untitled: "未命名",
			saving: "保存中…",
			dirty: "未保存",
			saveFailed: "保存失败",
			loading: "加载中…",
			retry: "重试",
			deleteYes: "确认删除",
			cancel: "取消",
			language: "语言要求",
			languageNone: "未选择",
			languageManageHint: "条目在设置 → 语言要求管理中维护；勾选结果注入本项目所有会话（含子代理）",
			languageNoEntries: "还没有语言要求条目，请先在设置中新增。",
			languageEmptySelection: "从左侧选择一个条目，或新增一个。",
			languageLoadFailed: "加载语言要求失败。",
			languageManagerTitle: "语言要求管理",
			languageManageIntro: "语言要求全局共享。在会话中按项目多选，所选要求会加入该项目的所有会话。",
			languageGroup: "全局条目",
			languageAdd: "新增语言要求",
			languageNewTitle: "新的语言要求",
			languageTitleLabel: "名称",
			languageTitlePlaceholder: "例如：Rust",
			languageBodyLabel: "要求正文",
			languageBodyPlaceholder: "输入该语言的具体要求…",
			languageDraftHint: "名称和正文都填写后，才会出现在会话的语言要求选择器中。",
			languageDelete: "删除条目",
			languageDeleteConfirm: "确认删除这个语言要求？所有项目的勾选会一并移除，已注入的内容会保留。",
			languageDeleteNotice: "语言要求已删除。已注入到会话的内容会保留。"
		};
		const LABELS_EN = {
			draftBadge: "Draft",
			untitled: "Untitled",
			saving: "Saving…",
			dirty: "Unsaved",
			saveFailed: "Save failed",
			loading: "Loading…",
			retry: "Retry",
			deleteYes: "Delete",
			cancel: "Cancel",
			language: "Language requirements",
			languageNone: "None selected",
			languageManageHint: "Entries live in Settings → Language requirements; the selection is injected into every session of this project (subagents included)",
			languageNoEntries: "No language requirements yet. Add one in Settings.",
			languageEmptySelection: "Select an entry on the left, or add one.",
			languageLoadFailed: "Failed to load language requirements.",
			languageManagerTitle: "Language requirements",
			languageManageIntro: "Choose shared requirements per project. They apply to every session in that project.",
			languageGroup: "Shared entries",
			languageAdd: "Add language requirement",
			languageNewTitle: "New language requirement",
			languageTitleLabel: "Name",
			languageTitlePlaceholder: "e.g. Rust",
			languageBodyLabel: "Requirement",
			languageBodyPlaceholder: "Enter the requirements for this language…",
			languageDraftHint: "An entry appears in the session picker once both its name and requirement are filled in.",
			languageDelete: "Delete entry",
			languageDeleteConfirm: "Delete this language requirement? Every project selection is cleared; already injected context is kept.",
			languageDeleteNotice: "Language requirement deleted. Context already injected into sessions is kept."
		};
		function labelsFromEnvironment() {
			const source = typeof document !== "undefined" && document.documentElement && document.documentElement.lang || typeof navigator !== "undefined" && navigator.language || "";
			return String(source).toLowerCase().startsWith("zh") ? LABELS_ZH : LABELS_EN;
		}
		let cachedLabels = null;
		let labelVersion = 0;
		const labelListeners = /* @__PURE__ */ new Set();
		function activeLabels() {
			return cachedLabels || (cachedLabels = labelsFromEnvironment());
		}
		function refreshLabels() {
			const next = labelsFromEnvironment();
			if (next === cachedLabels) return;
			cachedLabels = next;
			labelVersion += 1;
			for (const notify of labelListeners) notify();
		}
		function chineseLabelsActive() {
			return activeLabels() === LABELS_ZH;
		}
		const L = new Proxy({}, { get: (_target, key) => activeLabels()[key] });
		let labelObserver;
		function subscribeLabels(notify) {
			if (!labelListeners.size && typeof document !== "undefined" && typeof MutationObserver !== "undefined" && document.documentElement) {
				labelObserver = new MutationObserver(refreshLabels);
				labelObserver.observe(document.documentElement, {
					attributes: true,
					attributeFilter: ["lang"]
				});
				refreshLabels();
			}
			labelListeners.add(notify);
			return () => {
				labelListeners.delete(notify);
				if (!labelListeners.size) {
					labelObserver?.disconnect();
					labelObserver = void 0;
				}
			};
		}
		function labelVersionSnapshot() {
			return labelVersion;
		}
		function useLabels() {
			return react.useSyncExternalStore(subscribeLabels, labelVersionSnapshot, labelVersionSnapshot);
		}
		function alignBesideModeControl(node) {
			if (!node) return;
			let el = node.parentElement;
			for (let depth = 0; el && depth < 4; depth++, el = el.parentElement) if ((typeof el.className === "string" ? el.className : "").indexOf("heroOptions") !== -1 || getComputedStyle(el).marginLeft === "auto") {
				el.style.marginLeft = "0";
				return;
			}
		}
		function menuRow(name, description) {
			return react.createElement("span", { style: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				width: "100%",
				minWidth: 0
			} }, react.createElement("span", { style: {
				display: "flex",
				flexDirection: "column",
				gap: "2px",
				flex: "1",
				maxWidth: "280px",
				minWidth: 0
			} }, react.createElement("span", { style: {
				fontSize: "13px",
				lineHeight: "20px",
				color: "var(--dsw-alias-label-primary)"
			} }, name), react.createElement("span", { style: {
				fontSize: "12px",
				lineHeight: "16px",
				color: "var(--dsw-alias-label-caption)",
				whiteSpace: "normal"
			} }, description)));
		}
		const EMPTY_LANGUAGE_ITEM = "__empty__";
		const HINT_LANGUAGE_ITEM = "__manage__";
		function LanguageIcon({ size }) {
			return react.createElement("svg", {
				width: size,
				height: size,
				viewBox: "0 0 16 16",
				"aria-hidden": true,
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.2",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}, react.createElement("path", { d: "M2.2 3.1h7.1v5.4H5.7L3.5 10.3V8.5H2.2z" }), react.createElement("path", { d: "M7.9 6h5.9v4.2h-1.2v1.3l-1.9-1.3H7.9z" }));
		}
		function languageTriggerStyle(headerSeat, active, busy) {
			return {
				display: "inline-flex",
				alignItems: "center",
				gap: "4px",
				minHeight: "28px",
				padding: "0 8px",
				border: "none",
				borderRadius: "var(--dsw-radius-sm)",
				background: active ? "var(--dsw-alias-interactive-bg-hover)" : headerSeat ? "var(--dsw-alias-fill-tsp-secondary)" : "transparent",
				color: busy ? "var(--dsw-alias-label-quaternary)" : headerSeat && !active ? "var(--dsw-alias-label-tertiary)" : "var(--dsw-alias-label-primary)",
				fontSize: "13px",
				lineHeight: "20px",
				fontWeight: 500,
				whiteSpace: "nowrap",
				cursor: busy ? "default" : "pointer",
				maxWidth: headerSeat ? "180px" : "min(100%, 240px)",
				marginLeft: headerSeat ? void 0 : "6px"
			};
		}
		function languagePreview(entry) {
			const line = entry.prompt.split("\n").map((value) => value.trim()).find((value) => value.length > 0) ?? "";
			return line.length > 88 ? line.slice(0, 87) + "…" : line;
		}
		function ModeModLanguagePicker({ sessionId, language, seat }) {
			useLabels();
			const headerSeat = seat === "header";
			const [state, setState] = useState(null);
			const [busy, setBusy] = useState(false);
			const [open, setOpen] = useState(false);
			const [hover, setHover] = useState(false);
			const reloadRef = useRef(() => {});
			useEffect(() => {
				let alive = true;
				let pending = 0;
				let attempts = 0;
				const load = () => {
					clearTimeout(pending);
					language.load(sessionId).then((next) => {
						if (!alive) return;
						setState(next);
						if (next.projectRoot === null && attempts < 5) pending = setTimeout(load, 700 * ++attempts);
					}).catch(() => {
						if (alive) setState((current) => current ?? {
							sessionId,
							projectRoot: null,
							selected: [],
							entries: []
						});
					});
				};
				load();
				reloadRef.current = load;
				const onVisible = () => {
					if (document.visibilityState !== "hidden") load();
				};
				window.addEventListener("focus", load);
				document.addEventListener("visibilitychange", onVisible);
				return () => {
					alive = false;
					clearTimeout(pending);
					window.removeEventListener("focus", load);
					document.removeEventListener("visibilitychange", onVisible);
				};
			}, [sessionId, language]);
			if (state === null) return null;
			const entries = state.entries.filter((entry) => entry.title.trim() !== "" && entry.prompt.trim() !== "");
			const selected = state.selected ?? [];
			const selectedEntries = entries.filter((entry) => selected.includes(entry.id));
			const label = selectedEntries.length === 0 ? L.language + " · " + L.languageNone : L.language + " · " + selectedEntries.length;
			const detail = selectedEntries.length === 0 ? L.languageNone : selectedEntries.map((entry) => entry.title).join(chineseLabelsActive() ? "、" : ", ");
			const title = L.language + " · " + detail + "  ·  " + L.languageManageHint;
			const toggle = async (id) => {
				if (busy) return;
				setBusy(true);
				try {
					setState(await language.selection(sessionId, toggleLanguageSelection(selected, id)));
				} catch {} finally {
					setBusy(false);
				}
			};
			const trigger = react.createElement("button", {
				type: "button",
				ref: (node) => {
					if (!headerSeat) alignBesideModeControl(node);
				},
				onClick: () => setOpen((value) => {
					if (!value) reloadRef.current();
					return !value;
				}),
				onMouseEnter: () => setHover(true),
				onMouseLeave: () => setHover(false),
				disabled: busy,
				"aria-haspopup": "menu",
				"aria-expanded": open,
				"aria-label": L.language,
				title,
				style: languageTriggerStyle(headerSeat, hover || open, busy)
			}, react.createElement(LanguageIcon, {
				key: "icon",
				size: 16
			}), react.createElement("span", {
				key: "label",
				style: {
					minWidth: 0,
					overflow: "hidden",
					textOverflow: "ellipsis",
					whiteSpace: "nowrap"
				}
			}, label), react.createElement("span", {
				key: "chevron",
				style: {
					flex: "none",
					display: "inline-flex",
					color: "var(--dsw-alias-label-caption)"
				}
			}, react.createElement(IconChevronDownOutlineRegular, null)));
			const items = entries.length === 0 ? [{
				id: EMPTY_LANGUAGE_ITEM,
				label: menuRow(L.languageNoEntries, ""),
				disabled: true
			}] : entries.map((entry) => ({
				id: entry.id,
				label: menuRow(entry.title, languagePreview(entry))
			}));
			items.push({
				id: HINT_LANGUAGE_ITEM,
				label: menuRow(L.languageManageHint, ""),
				disabled: true
			});
			return react.createElement(Menu, {
				open,
				onClose: () => setOpen(false),
				items,
				selectedIds: entries.filter((entry) => selected.includes(entry.id)).map((entry) => entry.id),
				onSelect: (id) => {
					if (id !== EMPTY_LANGUAGE_ITEM && id !== HINT_LANGUAGE_ITEM) toggle(id);
				},
				align: headerSeat ? "end" : "start",
				portal: true,
				anchor: trigger
			});
		}
		const PROMPT_LIMITS = {
			title: 80,
			prompt: 65536
		};
		const managerStyles = {
			page: {
				display: "flex",
				flexDirection: "column",
				gap: "24px",
				minWidth: 0,
				maxWidth: "720px",
				height: "100%",
				minHeight: 0,
				boxSizing: "border-box",
				color: "var(--dsw-alias-label-primary, #0f1115)"
			},
			header: {
				display: "flex",
				flexDirection: "column",
				gap: "4px",
				flexShrink: 0
			},
			title: {
				margin: 0,
				fontSize: "16px",
				lineHeight: "24px",
				fontWeight: 500
			},
			intro: {
				margin: 0,
				fontSize: "14px",
				lineHeight: "22px",
				color: "var(--dsw-alias-label-tertiary, #81858c)"
			},
			body: {
				display: "flex",
				gap: "16px",
				alignItems: "stretch",
				flexWrap: "wrap",
				minWidth: 0,
				flex: "1 1 auto",
				minHeight: 0
			},
			list: {
				flex: "0 0 190px",
				minWidth: "160px",
				display: "flex",
				flexDirection: "column",
				minHeight: 0
			},
			listScroll: {
				display: "flex",
				flexDirection: "column",
				gap: "4px",
				flex: "1 1 auto",
				minHeight: 0,
				overflowY: "auto"
			},
			listFooter: {
				flexShrink: 0,
				paddingTop: "6px"
			},
			editor: {
				flex: "1 1 320px",
				minWidth: 0,
				display: "flex",
				flexDirection: "column",
				gap: "12px",
				minHeight: 0
			},
			preset: {
				display: "flex",
				flexDirection: "column",
				gap: "12px",
				minWidth: 0,
				flex: "1 1 auto",
				minHeight: 0
			},
			group: {
				display: "flex",
				alignItems: "center",
				gap: "6px",
				padding: "6px 8px 2px",
				fontSize: "11px",
				lineHeight: "16px",
				letterSpacing: "0.03em",
				color: "var(--dsw-alias-label-secondary)"
			},
			rowTitle: {
				flex: "1 1 auto",
				minWidth: 0,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: "13px",
				lineHeight: "18px",
				fontWeight: 500
			},
			rowDesc: {
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				fontSize: "11px",
				lineHeight: "16px",
				color: "var(--dsw-alias-label-caption, #adb2b8)"
			},
			hint: {
				fontSize: "12px",
				lineHeight: "18px",
				color: "var(--dsw-alias-label-tertiary, #81858c)"
			},
			error: {
				fontSize: "12px",
				lineHeight: "18px",
				color: "var(--dsw-alias-state-error-primary, #ec1313)"
			},
			banner: {
				fontSize: "12px",
				lineHeight: "18px",
				padding: "8px 10px",
				borderRadius: "8px",
				border: "1px solid var(--dsw-alias-border-l2, rgba(0,0,0,.1))",
				background: "var(--dsw-alias-bg-module-platform, #f5f6f7)",
				color: "var(--dsw-alias-label-secondary, #61666b)"
			},
			field: {
				display: "flex",
				flexDirection: "column",
				gap: "6px",
				minWidth: 0,
				flexShrink: 0
			},
			label: {
				fontSize: "13px",
				lineHeight: "18px",
				color: "var(--dsw-alias-label-secondary, #61666b)"
			},
			textarea: {
				boxSizing: "border-box",
				width: "100%",
				minHeight: "160px",
				maxHeight: "420px",
				padding: "10px",
				border: "1px solid transparent",
				borderRadius: "8px",
				background: "var(--dsw-alias-bg-module-platform, #f5f6f7)",
				color: "var(--dsw-alias-label-primary, #0f1115)",
				font: "inherit",
				fontSize: "13px",
				lineHeight: "20px",
				outline: "none",
				resize: "vertical",
				flexShrink: 0
			}
		};
		function statusText(status, message) {
			if (status === "saving") return L.saving;
			if (status === "dirty") return L.dirty;
			if (status === "error") return message ? L.saveFailed + ": " + message : L.saveFailed;
			return null;
		}
		function PromptTextField({ label, value, placeholder, maxLength, readOnly, multiline, fill, onChange, onBlur }) {
			const [focused, setFocused] = useState(false);
			const focusStyle = focused && !readOnly ? {
				borderColor: "var(--dsw-alias-state-business-primary, #4176e6)",
				background: "var(--dsw-alias-bg-layer-1, #fff)"
			} : null;
			const base = multiline ? managerStyles.textarea : void 0;
			const style = Object.assign({}, base, fill && multiline ? {
				flexGrow: 1,
				flexShrink: 1,
				flexBasis: "auto",
				height: "auto",
				minHeight: "160px",
				maxHeight: "none",
				resize: "none"
			} : null, focusStyle, readOnly ? { color: "var(--dsw-alias-label-secondary, #61666b)" } : null);
			const fieldStyle = fill ? Object.assign({}, managerStyles.field, {
				flexGrow: 1,
				flexShrink: 1,
				flexBasis: "auto",
				minHeight: 0
			}) : managerStyles.field;
			const common = {
				value: value === void 0 || value === null ? "" : value,
				placeholder,
				maxLength,
				readOnly,
				"aria-label": label,
				onFocus: () => setFocused(true),
				onBlur: () => {
					setFocused(false);
					if (onBlur) onBlur();
				},
				onChange: onChange ? (event) => onChange(event.target.value) : void 0,
				style
			};
			return react.createElement("label", { style: fieldStyle }, react.createElement("span", { style: managerStyles.label }, label), multiline ? react.createElement("textarea", common) : react.createElement(_deepseek_ai_dsh_client_ui_primitives.Input, {
				...common,
				style: void 0
			}));
		}
		function LanguageListRow({ entry, selected, onSelect }) {
			useLabels();
			const [hover, setHover] = useState(false);
			return react.createElement("button", {
				type: "button",
				onClick: onSelect,
				onMouseEnter: () => setHover(true),
				onMouseLeave: () => setHover(false),
				title: languagePreview(entry) || entry.title || L.untitled,
				"aria-pressed": selected,
				style: {
					display: "flex",
					flexDirection: "column",
					alignItems: "stretch",
					gap: "2px",
					width: "100%",
					padding: "7px 9px",
					textAlign: "left",
					border: "1px solid " + (selected ? "var(--dsw-alias-border-l2, rgba(0,0,0,.1))" : "transparent"),
					borderRadius: "8px",
					background: selected || hover ? "var(--dsw-alias-interactive-bg-hover, rgba(38,49,72,.06))" : "transparent",
					color: "inherit",
					font: "inherit",
					cursor: "pointer",
					minWidth: 0
				}
			}, react.createElement("span", { style: {
				display: "flex",
				alignItems: "center",
				gap: "6px",
				minWidth: 0
			} }, react.createElement("span", { style: managerStyles.rowTitle }, entry.title || L.untitled)), react.createElement("span", { style: managerStyles.rowDesc }, languagePreview(entry) || " "));
		}
		function LanguageEntryEditor({ entry, queueSave, onLocalChange, onDeleted }) {
			useLabels();
			const [draft, setDraft] = useState({
				title: entry.title,
				prompt: entry.prompt
			});
			const [status, setStatus] = useState("saved");
			const [message, setMessage] = useState("");
			const [confirming, setConfirming] = useState(false);
			const [deleting, setDeleting] = useState(false);
			const draftRef = useRef(draft);
			const dirtyRef = useRef(false);
			const aliveRef = useRef(true);
			const timerRef = useRef(null);
			const deletedRef = useRef(false);
			const flush = (keepalive) => {
				if (deletedRef.current) return;
				if (timerRef.current !== null) {
					clearTimeout(timerRef.current);
					timerRef.current = null;
				}
				if (!dirtyRef.current) return;
				dirtyRef.current = false;
				const payload = draftRef.current;
				if (aliveRef.current) setStatus("saving");
				const run = async () => {
					try {
						await postLanguage({
							action: "update",
							id: entry.id,
							entry: payload
						}, keepalive);
						if (!aliveRef.current) return;
						setStatus(dirtyRef.current ? "dirty" : "saved");
						setMessage("");
					} catch (error) {
						dirtyRef.current = true;
						if (aliveRef.current) {
							setStatus("error");
							setMessage(errorDetails(error).message ?? "");
						}
					}
				};
				queueSave(run);
			};
			const change = (field, value) => {
				const next = Object.assign({}, draftRef.current, { [field]: value });
				draftRef.current = next;
				dirtyRef.current = true;
				setDraft(next);
				setStatus("dirty");
				onLocalChange(next);
				if (timerRef.current !== null) clearTimeout(timerRef.current);
				timerRef.current = setTimeout(() => flush(false), 500);
			};
			useEffect(() => {
				aliveRef.current = true;
				return () => {
					aliveRef.current = false;
					flush(true);
				};
			}, []);
			const remove = async () => {
				if (deleting) return;
				setDeleting(true);
				deletedRef.current = true;
				if (timerRef.current !== null) {
					clearTimeout(timerRef.current);
					timerRef.current = null;
				}
				try {
					onDeleted(await postLanguage({
						action: "delete",
						id: entry.id
					}));
				} catch (error) {
					deletedRef.current = false;
					setDeleting(false);
					setStatus("error");
					setMessage(errorDetails(error).message ?? "");
				}
			};
			const incomplete = !draft.title.trim() || !draft.prompt.trim();
			return react.createElement("div", { style: managerStyles.preset }, react.createElement("div", { style: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				minWidth: 0
			} }, react.createElement("span", { style: {
				fontSize: "14px",
				lineHeight: "22px",
				fontWeight: 500,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap"
			} }, draft.title.trim() || L.untitled), react.createElement("span", { style: { flex: 1 } }), react.createElement("span", {
				style: status === "error" ? managerStyles.error : managerStyles.hint,
				title: message || void 0
			}, statusText(status, message))), react.createElement(PromptTextField, {
				label: L.languageTitleLabel,
				value: draft.title,
				placeholder: L.languageTitlePlaceholder,
				maxLength: PROMPT_LIMITS.title,
				onChange: (value) => change("title", value),
				onBlur: () => flush(false)
			}), react.createElement(PromptTextField, {
				label: L.languageBodyLabel,
				value: draft.prompt,
				placeholder: L.languageBodyPlaceholder,
				maxLength: PROMPT_LIMITS.prompt,
				multiline: true,
				fill: true,
				onChange: (value) => change("prompt", value),
				onBlur: () => flush(false)
			}), incomplete ? react.createElement("div", { style: managerStyles.hint }, L.languageDraftHint) : null, react.createElement("div", { style: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				justifyContent: "flex-end",
				flexWrap: "wrap",
				paddingTop: "2px"
			} }, confirming ? react.createElement(react.Fragment, null, react.createElement("span", { style: managerStyles.hint }, L.languageDeleteConfirm), react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				size: "sm",
				variant: "outline",
				onClick: () => setConfirming(false),
				disabled: deleting
			}, L.cancel), react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				size: "sm",
				style: { color: "var(--dsw-alias-state-error-primary)" },
				onClick: remove,
				disabled: deleting
			}, deleting ? L.saving : L.deleteYes)) : react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				size: "sm",
				style: { color: "var(--dsw-alias-state-error-primary)" },
				onClick: () => setConfirming(true),
				disabled: deleting
			}, L.languageDelete)));
		}
		function LanguageManagerSection() {
			useLabels();
			const [data, setData] = useState(null);
			const [selectedId, setSelectedId] = useState(null);
			const [loading, setLoading] = useState(true);
			const [error, setError] = useState("");
			const [notice, setNotice] = useState("");
			const [creating, setCreating] = useState(false);
			const saveTails = useRef(/* @__PURE__ */ new Map());
			const queueSave = (id, run) => {
				const next = (saveTails.current.get(id) ?? Promise.resolve()).then(run, run);
				saveTails.current.set(id, next);
				const clear = () => {
					if (saveTails.current.get(id) === next) saveTails.current.delete(id);
				};
				next.then(clear, clear);
			};
			const load = () => {
				setLoading(true);
				listLanguages("").then((next) => {
					setData(next);
					setError("");
				}).catch((failure) => setError(errorDetails(failure).message || L.languageLoadFailed)).finally(() => setLoading(false));
			};
			useEffect(() => {
				load();
			}, []);
			const entries = data ? data.entries : [];
			useEffect(() => {
				if (data === null) return;
				if (selectedId !== null && entries.some((entry) => entry.id === selectedId)) return;
				setSelectedId(entries[0] ? entries[0].id : null);
			}, [data, selectedId]);
			const add = async () => {
				if (creating) return;
				setCreating(true);
				setError("");
				setNotice("");
				try {
					const next = await postLanguage({
						action: "create",
						entry: {
							title: L.languageNewTitle,
							prompt: ""
						}
					});
					setData(next);
					const created = next.entries[next.entries.length - 1];
					setSelectedId(created ? created.id : null);
				} catch (failure) {
					setError(errorDetails(failure).message || L.saveFailed);
				} finally {
					setCreating(false);
				}
			};
			const handleLocalChange = (id, next) => {
				setData((current) => current === null ? current : Object.assign({}, current, { entries: current.entries.map((entry) => entry.id === id ? Object.assign({}, entry, next) : entry) }));
			};
			const handleDeleted = (response) => {
				setData(response);
				const remaining = response.entries;
				setSelectedId(remaining[0] ? remaining[0].id : null);
				setNotice(L.languageDeleteNotice);
			};
			const selected = entries.find((entry) => entry.id === selectedId) || null;
			return react.createElement("div", { style: managerStyles.page }, react.createElement("div", { style: managerStyles.header }, react.createElement("h2", { style: managerStyles.title }, L.languageManagerTitle), react.createElement("p", { style: managerStyles.intro }, L.languageManageIntro)), error ? react.createElement("div", { style: Object.assign({}, managerStyles.banner, managerStyles.error) }, error, data === null ? react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				size: "sm",
				variant: "outline",
				onClick: load
			}, L.retry) : null) : null, notice ? react.createElement("div", { style: managerStyles.banner }, notice) : null, data === null ? react.createElement("div", { style: managerStyles.hint }, loading ? L.loading : L.languageLoadFailed) : react.createElement("div", { style: managerStyles.body }, react.createElement("div", { style: managerStyles.list }, react.createElement("div", { style: managerStyles.listScroll }, react.createElement("span", { style: managerStyles.group }, L.languageGroup), entries.length === 0 ? react.createElement("div", { style: Object.assign({}, managerStyles.hint, { padding: "2px 9px" }) }, L.languageNoEntries) : entries.map((entry) => react.createElement(LanguageListRow, {
				key: entry.id,
				entry,
				selected: selectedId === entry.id,
				onSelect: () => {
					setSelectedId(entry.id);
					setNotice("");
				}
			}))), react.createElement("div", { style: managerStyles.listFooter }, react.createElement(_deepseek_ai_dsh_client_ui_primitives.Button, {
				variant: "outline",
				size: "sm",
				style: { width: "100%" },
				onClick: add,
				disabled: creating
			}, "+ " + L.languageAdd))), react.createElement("div", { style: managerStyles.editor }, selected === null ? react.createElement("div", { style: managerStyles.hint }, L.languageEmptySelection) : react.createElement(LanguageEntryEditor, {
				key: selected.id,
				entry: selected,
				queueSave: (run) => queueSave(selected.id, run),
				onLocalChange: (next) => handleLocalChange(selected.id, next),
				onDeleted: handleDeleted
			}))));
		}
		function apply(ctx) {
			const languageFace = {
				load: listLanguages,
				selection: (sessionId, ids) => postLanguageSelection(sessionId, ids),
				entry: (body) => postLanguage(body)
			};
			ctx.slots.inject("conversation.hero.options", () => ctx.slots.register({
				name: "conversation.hero.options",
				id: "mode-mod-language-picker",
				order: 1,
				inject: (sessionId) => ({
					language: { ...languageFace },
					seat: "hero"
				})
			}, ModeModLanguagePicker));
			ctx.slots.inject("conversation.session.header.actions", () => ctx.slots.register({
				name: "conversation.session.header.actions",
				id: "mode-mod-language-switch",
				order: 1,
				inject: (sessionId) => ({
					language: { ...languageFace },
					seat: "header"
				})
			}, ModeModLanguagePicker));
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "mode-mod-languages",
				order: 1030,
				label: () => L.languageManagerTitle
			}, LanguageManagerSection));
			registerDevelopmentGoals(ctx);
		}
		const inject = [
			"slots",
			"remote",
			"remote.goals"
		];
		exports.apply = apply;
		exports.inject = inject;
		exports.toggleLanguageSelection = toggleLanguageSelection;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map