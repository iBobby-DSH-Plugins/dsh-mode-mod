// src/host-contract.ts
/** Resolve project settings against the live local checkout, never a remote mirror. */
function projectCwd(ctx, agent) {
	const directory = ctx.get("workingDirectory");
	if (!directory?.get) return agent.session.header.cwd;
	if (directory.host?.(agent.session)) return void 0;
	return directory.get(agent.session);
}
export { projectCwd };

//# sourceMappingURL=host-contract.js.map