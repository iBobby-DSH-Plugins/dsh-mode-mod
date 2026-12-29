import { projectCwd } from "./host-contract.js";
import { installDevelopmentGoals } from "./development-goals.js";
import { jsonResponse, readJsonBody } from "./http.js";
import { errorDetails } from "./errors.js";
import { randomUUID } from "node:crypto";
import { communicationPromptFor, ptcGuidanceFor } from "./guidance.js";
import { clearLanguageSelections, createLanguageEntry, deleteLanguageEntry, readLanguageEntries, readLanguageProjects, resolveProjectRoot, setProjectLanguages, updateLanguageEntry } from "./store.js";
// src/index.ts
/** Stable Cordis plugin name (matches the bundle patch insert id). */
const name = "mode-mod";
/** The preset registry reads composition; the web server mounts the API; the registry lists agents for reconciliation; the projection registry maintains delivered-marker state. */
const inject = [
	"agentPresets",
	"agents",
	"sessionProjections"
];
/**
* Source kind carried by every injected language-requirement message. It is
* the structural identity the dedupe predicate scans for in history and in
* the live inbox; the body content is never compared.
*/
const LANGUAGE_SOURCE_KIND = "mode-mod-language";
/** An entry is deliverable once both its title and its body are non-empty. */
function deliverableLanguageEntry(entry) {
	return entry.title.trim() !== "" && entry.prompt.trim() !== "";
}
/**
* The model-facing body of one injected requirement. The heading is a stable
* product string, so an unchanged entry keeps the same content across
* restarts; only the entry body follows the user's edits.
* @param entry - the live entry row.
* @returns the message text.
*/
function languageRequirementText(entry) {
	return "# Project language requirement: " + entry.title.trim() + "\n\n" + entry.prompt.trim();
}
/**
* Structurally construct one durable user message. Every delivery uses a fresh
* message identity; the source carries the dedupe identity (entry id plus
* delivery id) and a display line.
* @param entry - the entry to inject.
* @returns a message accepted by the Host inbox.
*/
function createLanguageMessage(entry) {
	return {
		id: randomUUID(),
		role: "user",
		content: [{
			type: "text",
			text: languageRequirementText(entry)
		}],
		source: {
			kind: LANGUAGE_SOURCE_KIND,
			entryId: entry.id,
			deliveryId: entry.deliveryId,
			title: entry.title.trim()
		}
	};
}
/**
* Read the dedupe identity out of an arbitrary message-shaped value.
* @param message - a history event payload or an inbox item.
* @returns "entryId:deliveryId", or undefined for anything this engine did not create.
*/
function languageMessageKey(message) {
	if (message === null || typeof message !== "object") return void 0;
	const source = message.source;
	if (source === null || typeof source !== "object") return void 0;
	const record = source;
	if (record.kind !== LANGUAGE_SOURCE_KIND) return void 0;
	const entryId = record.entryId;
	const deliveryId = record.deliveryId;
	if (typeof entryId !== "string" || typeof deliveryId !== "string") return void 0;
	return entryId + ":" + deliveryId;
}
/**
* Projection key owning the per-session delivered-marker state. It is
* host-only (no wire view), so it never reaches a client snapshot.
*/
const DELIVERED_LANGUAGES_PROJECTION = "mode-mod-delivered-languages";
/**
* Structural state schema: the Host passes a schema object and only `parse`
* is consulted at runtime. A persisted or hand-edited value is reduced to the
* marker array this unit owns; anything malformed folds as the empty set.
*/
const DELIVERED_LANGUAGE_MARKERS_SCHEMA = { parse(value) {
	if (!Array.isArray(value)) return [];
	const markers = [];
	for (const marker of value) {
		if (typeof marker !== "string" || markers.includes(marker)) continue;
		markers.push(marker);
	}
	return markers;
} };
/**
* Pure projection transition: one committed event → the delivered-marker set.
* Only this engine's own injected user messages change it; every other event
* (and a repeat of a marker) keeps the exact reference, so the framework
* records no change.
* @param state - the markers covering all prior events.
* @param event - the next committed session event.
* @returns the next state, or the same reference when uninterested.
*/
function foldDeliveredLanguageMarker(state, event) {
	if (event?.type === "workspace-root/change") return [];
	if (event?.type !== "user/message") return state;
	const marker = languageMessageKey(event.data);
	if (marker === void 0 || state.includes(marker)) return state;
	return [...state, marker];
}
/**
* Scan the live durable inbox (both pending lists) for requirement markers.
* @param inbox - the agent's inbox, when the Host exposes one.
* @returns the set of "entryId:deliveryId" markers still pending.
*/
function languagePendingKeys(inbox) {
	const keys = /* @__PURE__ */ new Set();
	for (const message of [...inbox?.nextStep ?? [], ...inbox?.nextTurn ?? []]) {
		const key = languageMessageKey(message);
		if (key !== void 0) keys.add(key);
	}
	return keys;
}
/** Loopback + same-origin browser markers, mirroring the host /api trust model. */
function isLocalBrowserRequest(req) {
	const address = req.socket?.remoteAddress;
	if (address !== "127.0.0.1" && address !== "::1" && address !== "::ffff:127.0.0.1") return false;
	const host = req.headers?.host;
	if (typeof host !== "string") return false;
	let hostname;
	try {
		hostname = new URL("http://" + host).hostname;
	} catch {
		return false;
	}
	if (hostname !== "127.0.0.1" && hostname !== "localhost" && hostname !== "[::1]") return false;
	if (req.headers["sec-fetch-site"] === "cross-site") return false;
	const origin = req.headers.origin;
	if (origin === void 0) return true;
	try {
		return new URL(origin).hostname === hostname;
	} catch {
		return false;
	}
}
async function readJsonBody$1(req, limit = 16384) {
	const result = await readJsonBody(req, limit);
	if (!result.ok) throw Object.assign(new Error(result.error), { code: result.status === 413 ? "body-too-large" : "invalid-body" });
	if (!result.value || typeof result.value !== "object" || Array.isArray(result.value)) throw new Error("invalid body");
	return result.value;
}
function apply(ctx, config = {}) {
	const developmentRoutes = installDevelopmentGoals(ctx, { defaultGoal: config.defaultGoal ?? "prototype" });
	const sessions = /* @__PURE__ */ new Map();
	/** Global entry checklist; hydrated at boot and replaced by every mutation. */
	let languageEntries = {
		version: 1,
		entries: []
	};
	/** Per-project multi-selection; hydrated at boot and replaced by every mutation. */
	let languageProjects = {
		version: 1,
		projects: {}
	};
	const languageHydration = Promise.all([readLanguageEntries(), readLanguageProjects()]).then(([entries, projects]) => {
		languageEntries = entries;
		languageProjects = projects;
	}).catch((error) => {
		ctx.logger.warn("mode-mod: reading language requirements failed: " + (errorDetails(error).message ?? error));
	});
	/**
	* Ready handle of the delivered-marker projection. Registration is
	* asynchronous, so every delivery decision awaits `projectionReady` first;
	* a decision never reads the projection before the handle exists.
	*/
	let deliveredMarkers;
	let settleProjectionReady = () => {};
	const projectionReady = new Promise((resolve) => {
		settleProjectionReady = resolve;
	});
	ctx.effect(() => {
		const projections = ctx.get("sessionProjections");
		if (projections === void 0) {
			ctx.logger.warn("mode-mod: sessionProjections service unavailable; language delivery is skipped");
			settleProjectionReady();
			return () => {};
		}
		let released = false;
		projections.register({
			key: DELIVERED_LANGUAGES_PROJECTION,
			stateVersion: 1,
			stateSchema: DELIVERED_LANGUAGE_MARKERS_SCHEMA,
			init: () => [],
			apply: foldDeliveredLanguageMarker
		}).then((handle) => {
			if (released) {
				handle.dispose();
				return;
			}
			deliveredMarkers = handle;
		}).catch((error) => {
			ctx.logger.warn("mode-mod: registering the delivered-language projection failed: " + (errorDetails(error).message ?? error));
		}).finally(() => {
			settleProjectionReady();
		});
		return () => {
			released = true;
			const handle = deliveredMarkers;
			deliveredMarkers = void 0;
			if (handle !== void 0) handle.dispose();
		};
	}, "mode-mod: delivered-language projection");
	const makeWriteChain = () => {
		let tail = Promise.resolve();
		return (fn) => {
			const run = tail.then(fn);
			tail = run.catch(() => {});
			return run;
		};
	};
	/** Entry and selection documents are read-modify-write: run each chain one call at a time. */
	const writeLanguageEntriesDoc = makeWriteChain();
	const writeLanguageProjectsDoc = makeWriteChain();
	/** Every live agent (subagents included) by session id: the language delivery targets. */
	const languageAgents = /* @__PURE__ */ new Map();
	/** Running at load: pre-instance claims are unknowable until the next idle transition. */
	const languageAwaitingIdle = /* @__PURE__ */ new Set();
	/**
	* Claimed requirement deliveries by session and message id. A fork may
	* inherit the same pending message id. A claim moves the message out
	* of the pending inbox before the asynchronous step preparation admits it to
	* history, so this window is the third dedupe state. An entry clears when the
	* matching user/message lands; a turn ending (including cancellation) clears
	* whatever never landed, releasing the suppression for self-healing.
	*/
	const languageClaims = /* @__PURE__ */ new Map();
	const languageClaimId = (sessionId, messageId) => JSON.stringify([sessionId, messageId]);
	/** One serialized delivery pass per session, so concurrent triggers cannot double-enqueue. */
	const languageDeliveryTails = /* @__PURE__ */ new Map();
	const languageRootOf = (agent) => {
		const cwd = projectCwd(ctx, agent);
		return cwd === void 0 ? void 0 : resolveProjectRoot(cwd);
	};
	const claimedKeysFor = (sessionId) => {
		const keys = /* @__PURE__ */ new Set();
		for (const claim of languageClaims.values()) if (claim.agentId === sessionId) keys.add(claim.key);
		return keys;
	};
	/** Share ordering and deduplication between first input and mid-turn changes. */
	const missingLanguages = (agent, batch = [], handoff) => {
		const root = languageRootOf(agent);
		if (root === void 0 || deliveredMarkers === void 0) return [];
		const selected = languageProjects.projects[root] ?? [];
		if (selected.length === 0) return [];
		const known = languagePendingKeys(agent.inbox);
		for (const key of claimedKeysFor(agent.session.id)) known.add(key);
		if (handoff === void 0) for (const key of deliveredMarkers.stateOf(agent.session)) known.add(key);
		for (const message of [...handoff ?? [], ...batch]) {
			const key = languageMessageKey(message);
			if (key !== void 0) known.add(key);
		}
		const byId = new Map(languageEntries.entries.map((entry) => [entry.id, entry]));
		return selected.flatMap((id) => {
			const entry = byId.get(id);
			if (!entry || !deliverableLanguageEntry(entry)) return [];
			const key = entry.id + ":" + entry.deliveryId;
			if (known.has(key)) return [];
			known.add(key);
			return [createLanguageMessage(entry)];
		});
	};
	const deliverLanguages = async (agent) => {
		await languageHydration;
		await projectionReady;
		if (languageAgents.get(agent.session.id) !== agent || languageAwaitingIdle.has(agent.session.id)) return;
		if (agent.status !== "running" || typeof agent.send !== "function") return;
		for (const message of missingLanguages(agent)) {
			if (agent.status !== "running") break;
			agent.send(message, "next-step", false);
		}
	};
	const trackLanguageClaim = (agent, message) => {
		const key = languageMessageKey(message);
		if (key !== void 0) languageClaims.set(languageClaimId(agent.session.id, message.id), {
			agentId: agent.session.id,
			key
		});
	};
	ctx.on("agent/pre-step", async ({ agent, messages, step }, next) => {
		const decision = await next();
		if (decision.kind !== "enter" || step !== 1 || messages.length === 0) return decision;
		if (!decision.messages.some((message) => message.source?.kind !== "runtime-context" && message.source?.kind !== LANGUAGE_SOURCE_KIND)) return decision;
		await languageHydration;
		await projectionReady;
		try {
			const current = messages.some((message) => message.source?.kind === "goal") ? agent.session.deriveMessages() : void 0;
			const handoff = current?.at(-1)?.source?.kind === "compact-checkpoint" ? current : void 0;
			const additions = missingLanguages(agent, decision.messages, handoff);
			if (!additions.length) return decision;
			for (const message of additions) trackLanguageClaim(agent, message);
			return {
				...decision,
				messages: handoff ? [...decision.messages, ...additions] : [...additions, ...decision.messages]
			};
		} catch (error) {
			ctx.logger.warn("mode-mod: preparing language requirements failed: " + (errorDetails(error).message ?? error));
			return decision;
		}
	});
	/** Withdraw legacy quiet deliveries without disturbing other pending work or committed history. */
	const withdrawIdleLanguages = (agent) => {
		const inbox = agent.inbox;
		if (!inbox || agent.status !== "idle") return;
		for (const message of [...inbox.nextStep, ...inbox.nextTurn ?? []]) {
			if (agent.status !== "idle") break;
			if (languageMessageKey(message) === void 0) continue;
			try {
				inbox.remove(message.id);
			} catch (error) {
				ctx.logger.warn("mode-mod: withdrawing queued language requirement failed: " + (errorDetails(error).message ?? error));
			}
		}
	};
	/** Serialize delivery of changes made during a running turn. */
	const queueLanguageDelivery = (agent, reason) => {
		if (agent.status !== "running") {
			withdrawIdleLanguages(agent);
			return;
		}
		const sessionId = agent.session.id;
		const run = (languageDeliveryTails.get(sessionId) ?? Promise.resolve()).then(() => deliverLanguages(agent)).catch((error) => {
			ctx.logger.warn("mode-mod: language delivery for " + sessionId + " (" + reason + ") failed: " + (errorDetails(error).message ?? error));
		});
		languageDeliveryTails.set(sessionId, run);
		run.finally(() => {
			if (languageDeliveryTails.get(sessionId) === run) languageDeliveryTails.delete(sessionId);
		});
		return run;
	};
	/** Reconcile live agents whose session resolves to one project root. */
	const deliverLanguagesInProject = (root) => {
		for (const agent of languageAgents.values()) if (languageRootOf(agent) === root) queueLanguageDelivery(agent, "project selection");
	};
	/** Reconcile projects that select an edited entry. */
	const deliverEditedLanguage = (entryId) => {
		for (const agent of languageAgents.values()) {
			const root = languageRootOf(agent);
			if (root === void 0) continue;
			if ((languageProjects.projects[root] ?? []).includes(entryId)) queueLanguageDelivery(agent, "entry edit");
		}
	};
	const isTopLevel = (header) => header.origin !== "subagent" && (header.parentSession === void 0 || header.isSeeded === true && (header.delegationDepth ?? 0) === 0);
	ctx.effect(() => {
		const sectionDisposers = /* @__PURE__ */ new Set();
		const sectionFor = (agent, prompt, section, label) => agent.ctx.effect(() => {
			const unregister = prompt.section(section);
			const dispose = () => {
				if (!sectionDisposers.delete(dispose)) return;
				unregister();
			};
			sectionDisposers.add(dispose);
			return dispose;
		}, label);
		const register = (agent) => {
			const prompt = agent.ctx.get("systemPrompt");
			if (prompt === void 0) {
				ctx.logger.warn("mode-mod: systemPrompt service unavailable; sections skipped for " + agent.id);
				return;
			}
			if (isTopLevel(agent.session.header)) {
				sessions.set(agent.session.id, {
					agent,
					get cwd() {
						return projectCwd(ctx, agent);
					}
				});
				sectionFor(agent, prompt, {
					name: "mode-mod:communication",
					order: prompt.getSectionOrder("DEPLOYMENT_PERSONA_SUFFIX") + 2,
					text: (context) => {
						const target = context?.agent ?? agent;
						return communicationPromptFor(target.ctx.get("agentPresets")?.composedPreset(target.ctx));
					}
				}, "mode-mod: communication section");
			}
			sectionFor(agent, prompt, {
				name: "mode-mod:ptc-guidance",
				order: prompt.getSectionOrder("TOOLS_SDK") + 1,
				text: (context) => {
					const target = context?.agent ?? agent;
					return ptcGuidanceFor(target.ctx.get("agentPresets")?.composedPreset(target.ctx));
				}
			}, "mode-mod: guidance section");
		};
		const attempt = (agent) => {
			try {
				register(agent);
			} catch (error) {
				ctx.logger.warn("mode-mod: per-agent sections failed for " + agent.id + ": " + (errorDetails(error).message ?? error));
			}
		};
		const offCreated = ctx.on("agent/created", ({ agent }) => {
			attempt(agent);
		});
		const offDisposed = ctx.on("agent/disposed", ({ agent }) => {
			sessions.delete(agent.session.id);
		});
		for (const agent of ctx.get("agents")?.list?.() ?? []) attempt(agent);
		return () => {
			offCreated?.();
			offDisposed?.();
			for (const dispose of sectionDisposers) dispose();
			sessions.clear();
		};
	}, "mode-mod: agent sections");
	ctx.effect(() => {
		const register = (agent) => {
			languageAgents.set(agent.session.id, agent);
			return queueLanguageDelivery(agent, "agent/created");
		};
		const offCreated = ctx.on("agent/created", ({ agent }) => register(agent));
		const offDisposed = ctx.on("agent/disposed", ({ agent }) => {
			languageAgents.delete(agent.session.id);
			languageAwaitingIdle.delete(agent.session.id);
			for (const [messageId, claim] of languageClaims) if (claim.agentId === agent.session.id) languageClaims.delete(messageId);
		});
		const offStatus = ctx.on("agent/status", ({ agent, status }) => {
			if (status !== "idle") return;
			languageAwaitingIdle.delete(agent.session.id);
			for (const [messageId, claim] of languageClaims) if (claim.agentId === agent.session.id) languageClaims.delete(messageId);
			withdrawIdleLanguages(agent);
		});
		const offClaimed = ctx.on("agent/inbox/claimed", ({ agent, message }) => trackLanguageClaim(agent, message));
		const offSession = ctx.on("session/event", (session, event) => {
			if (event?.type === "workspace-root/change") {
				const agent = languageAgents.get(session.id);
				const inbox = agent?.inbox;
				if (inbox) {
					for (const item of [...inbox.nextStep, ...inbox.nextTurn ?? []]) if (languageMessageKey(item)) inbox.remove(item.id);
				}
				if (agent) queueLanguageDelivery(agent, "workspace change");
				return;
			}
			if (event?.type !== "user/message") return;
			if (languageMessageKey(event.data) === void 0) return;
			languageClaims.delete(languageClaimId(session.id, event.data.id));
		});
		for (const agent of ctx.get("agents")?.list?.() ?? []) {
			if (agent.status === "running") {
				languageAgents.set(agent.session.id, agent);
				languageAwaitingIdle.add(agent.session.id);
				continue;
			}
			register(agent);
		}
		return () => {
			offCreated?.();
			offDisposed?.();
			offStatus?.();
			offClaimed?.();
			offSession?.();
			languageAgents.clear();
			languageAwaitingIdle.clear();
			languageClaims.clear();
			languageDeliveryTails.clear();
		};
	}, "mode-mod: language delivery");
	ctx.inject(["webServer"], (web) => web.effect(() => {
		/**
		* Describe the global entries plus one session's project selection.
		* @param record - the live session record, when there is one.
		* @param sessionId - the session the caller asked about ('' for the manager).
		* @returns the JSON body shared by every language route.
		*/
		const languagePayload = (record, sessionId) => {
			const root = record?.cwd === void 0 ? void 0 : resolveProjectRoot(record.cwd);
			const known = new Set(languageEntries.entries.map((entry) => entry.id));
			return {
				sessionId,
				projectRoot: root ?? null,
				selected: root === void 0 ? [] : [...languageProjects.projects[root] ?? []].filter((id) => known.has(id)),
				entries: languageEntries.entries.map(({ deliveryId, ...entry }) => entry)
			};
		};
		/**
		* Parse the optional session from a GET URL.
		* @param req - the incoming request.
		* @returns the session id, or ''.
		*/
		const sessionFromUrl = (req) => {
			try {
				return new URL(req.url ?? "/", "http://mode-mod.local").searchParams.get("session") ?? "";
			} catch {
				return "";
			}
		};
		const endpoints = [
			{
				method: "GET",
				path: "/api/mode-mod/languages",
				handler: async (req, res) => {
					await languageHydration;
					const sessionId = sessionFromUrl(req);
					jsonResponse(res, 200, languagePayload(sessions.get(sessionId), sessionId));
				}
			},
			{
				method: "POST",
				path: "/api/mode-mod/language",
				handler: async (req, res) => {
					let body;
					try {
						body = await readJsonBody$1(req, 262144);
					} catch (error) {
						jsonResponse(res, errorDetails(error).code === "body-too-large" ? 413 : 400, { error: "invalid body" });
						return;
					}
					const action = body?.action;
					const id = typeof body?.id === "string" ? body.id : "";
					const sessionId = typeof body?.session === "string" ? body.session : "";
					await languageHydration;
					try {
						if (action === "create") {
							const { doc, entry } = await writeLanguageEntriesDoc(() => createLanguageEntry(body.entry ?? {}));
							languageEntries = doc;
							ctx.logger.info("mode-mod: created language entry " + entry.id);
							jsonResponse(res, 200, languagePayload(sessions.get(sessionId), sessionId));
							return;
						}
						if (action === "update") {
							if (id === "") {
								jsonResponse(res, 400, { error: "missing entry id" });
								return;
							}
							const outcome = await writeLanguageEntriesDoc(() => updateLanguageEntry(id, body.entry ?? {}));
							languageEntries = outcome.doc;
							if (outcome.bodyChanged) deliverEditedLanguage(outcome.entry.id);
							ctx.logger.info("mode-mod: updated language entry " + outcome.entry.id);
							jsonResponse(res, 200, languagePayload(sessions.get(sessionId), sessionId));
							return;
						}
						if (action === "delete") {
							if (id === "") {
								jsonResponse(res, 400, { error: "missing entry id" });
								return;
							}
							const outcome = await writeLanguageEntriesDoc(async () => {
								const removed = await deleteLanguageEntry(id);
								languageEntries = removed.doc;
								const projects = await writeLanguageProjectsDoc(() => clearLanguageSelections(id));
								return {
									doc: removed.doc,
									projects
								};
							});
							languageEntries = outcome.doc;
							languageProjects = outcome.projects;
							ctx.logger.info("mode-mod: deleted language entry " + id);
							jsonResponse(res, 200, languagePayload(sessions.get(sessionId), sessionId));
							return;
						}
						jsonResponse(res, 400, { error: "unknown action" });
					} catch (error) {
						const status = errorDetails(error).code === "validation" ? 400 : errorDetails(error).code === "not-found" ? 404 : 500;
						jsonResponse(res, status, { error: errorDetails(error).message ?? String(error) });
					}
				}
			},
			{
				method: "POST",
				path: "/api/mode-mod/language-selection",
				handler: async (req, res) => {
					let body;
					try {
						body = await readJsonBody$1(req);
					} catch {
						jsonResponse(res, 400, { error: "invalid body" });
						return;
					}
					await languageHydration;
					const sessionId = typeof body.session === "string" ? body.session : "";
					const record = sessions.get(sessionId);
					if (record === void 0 || record.cwd === void 0) {
						jsonResponse(res, 404, { error: "unknown session" });
						return;
					}
					if (!Array.isArray(body.ids)) {
						jsonResponse(res, 400, { error: "ids must be an array" });
						return;
					}
					const selectable = new Set(languageEntries.entries.filter(deliverableLanguageEntry).map((entry) => entry.id));
					for (const id of body.ids) if (typeof id !== "string" || !selectable.has(id)) {
						jsonResponse(res, 400, {
							error: "unknown language entry",
							value: id ?? null
						});
						return;
					}
					const root = resolveProjectRoot(record.cwd);
					const requested = body.ids;
					try {
						let applied = false;
						await writeLanguageProjectsDoc(async () => {
							const current = new Set(languageEntries.entries.filter(deliverableLanguageEntry).map((entry) => entry.id));
							const ids = requested.filter((id) => typeof id === "string" && current.has(id));
							if (ids.length !== requested.length) return;
							languageProjects = await setProjectLanguages(root, ids);
							applied = true;
						});
						if (!applied) {
							jsonResponse(res, 400, { error: "unknown language entry" });
							return;
						}
						deliverLanguagesInProject(root);
						ctx.logger.info("mode-mod: project " + root + " language requirements -> " + (body.ids.length === 0 ? "none" : body.ids.join(", ")));
						jsonResponse(res, 200, languagePayload(record, sessionId));
					} catch (error) {
						jsonResponse(res, 500, {
							error: "write failed",
							detail: errorDetails(error).message ?? String(error)
						});
					}
				}
			},
			...developmentRoutes
		];
		const disposers = [];
		const release = () => {
			for (const dispose of disposers.splice(0)) dispose();
		};
		try {
			for (const route of endpoints) disposers.push(web.webServer.register({
				kind: "exact",
				auth: "required",
				path: route.path,
				handler: async (req, res, peer) => {
					if (peer?.principal.kind !== "owner" || !isLocalBrowserRequest(req)) {
						jsonResponse(res, 403, { error: "forbidden" });
						return;
					}
					if (req.method !== route.method) {
						res.writeHead(405, { allow: route.method });
						res.end();
						return;
					}
					await route.handler(req, res);
				}
			}));
		} catch (error) {
			release();
			throw error;
		}
		return release;
	}, "mode-mod: routes"));
}
export { apply, inject, name };

//# sourceMappingURL=index.js.map