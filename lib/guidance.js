// src/guidance.ts
/** The guidance text, one paragraph, placed beside the PTC SDK bindings. */
const PTC_GUIDANCE_TEXT = "Tool-call argument reminder for run_code: its own `code` and `description` arguments are both required on every run_code call itself. Nested tool calls inside the program (for example a bash call) have their own separate `description` arguments; supplying one there never satisfies run_code, and an omitted top-level `description` rejects the whole call before the program runs. Set timeouts only on individual tool calls inside run_code; omit run_code.timeoutMs so the configured outer default applies. Inner-tool deadlines and user cancellation still apply.";
/**
* Built-in coding presets that carry the communication-style section: the
* shipped standard and ptc presets and Creator (cordis). The minimal preset is
* a complete persona (its assembly keeps only the persona prefix) and the
* research presets have their own whole persona, so neither is listed.
*/
const COMMUNICATION_PRESETS = /* @__PURE__ */ new Set([
	"standard",
	"ptc",
	"cordis"
]);
/**
* Communication style for the built-in coding modes, one section right after
* the persona suffix of each top-level agent.
*/
const COMMUNICATION_TEXT = "## Communication\n\nUse direct, natural, and precise language. Avoid repetition, filler, unnecessary contrasts, and excessive qualifications. Omit irrelevant information and treat what the user can reasonably infer from the task, context, established rules, and normal expectations as implicit, including routine compliance and expected non-actions. Explicitly report material deviations from those expectations and information necessary to understand, evaluate, verify, or act on the result. Minimize cognitive load without sacrificing technical precision, necessary detail, or work quality.";
/**
* The communication-style text for one preset.
* @param preset - the agent's composed preset id.
* @returns the text for a built-in coding preset, or empty text.
*/
function communicationPromptFor(preset) {
	return preset !== void 0 && COMMUNICATION_PRESETS.has(preset) ? COMMUNICATION_TEXT : "";
}
/**
* Preset ids whose composition presents PTC and carries the generic run_code
* argument reminder.
*/
const PTC_PRESETS = /* @__PURE__ */ new Set(["ptc", "cordis"]);
/** The research PTC preset; it trades the generic reminder for the recipe below. */
const RESEARCH_PTC_PRESET = "web-research-ptc";
/**
* Short recipe for 资料整理: the mode exists to move page data into files, so
* it gets the one pattern that matters instead of the full PTC syntax
* reminder. Keep this text tight — a small model reads it alongside the SDK.
*/
const RESEARCH_PTC_GUIDANCE_TEXT = "PTC recipe for this mode: keep one run_code program per task.\n- Only run_code is directly callable; call the browser and file tools inside it as tools.<name>(args).\n- Extract page rows with tools.mcp__chrome_devtools__evaluate_script and keep them in a program variable.\n- Loop the pages, accumulate everything in that variable, then save once with a single tools.write call at the end; a relative path such as \"out.csv\" lands in the session working directory.\n- Pass data inside the program. Do not log the full rows or retype them into later calls; log at most a count or a tiny sample.\n- One simple program that extracts, accumulates, and writes is enough; complex PTC is not needed.\n- `code` and `description` are both required on run_code. Put timeouts on individual tool calls and omit run_code.timeoutMs.";
/**
* The PTC guidance text for one preset.
* @param preset - the agent's composed preset id.
* @returns the research recipe, the generic reminder, or empty text.
*/
function ptcGuidanceFor(preset) {
	if (preset === "web-research-ptc") return RESEARCH_PTC_GUIDANCE_TEXT;
	return preset !== void 0 && PTC_PRESETS.has(preset) ? PTC_GUIDANCE_TEXT : "";
}
export { COMMUNICATION_PRESETS, COMMUNICATION_TEXT, PTC_GUIDANCE_TEXT, PTC_PRESETS, RESEARCH_PTC_GUIDANCE_TEXT, RESEARCH_PTC_PRESET, communicationPromptFor, ptcGuidanceFor };

//# sourceMappingURL=guidance.js.map