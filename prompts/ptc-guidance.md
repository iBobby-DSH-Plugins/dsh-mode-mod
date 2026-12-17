Tool-call argument reminder for run_code: its own `code` and `description`
arguments are both required on every run_code call itself. Nested tool calls
inside the program (for example a bash call) have their own separate
`description` arguments; supplying one there never satisfies run_code, and an
omitted top-level `description` rejects the whole call before the program runs.
Set timeouts only on individual tool calls inside run_code; omit
run_code.timeoutMs so the configured outer default applies. Inner-tool deadlines
and user cancellation still apply.
