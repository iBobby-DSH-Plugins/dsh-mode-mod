PTC recipe for this mode: keep one run_code program per task.
- Only run_code is directly callable; call the browser and file tools inside it
  as tools.<name>(args).
- Extract page rows with tools.mcp__chrome_devtools__evaluate_script and keep
  them in a program variable.
- Loop the pages, accumulate everything in that variable, then save once with a
  single tools.write call at the end; a relative path such as "out.csv" lands in
  the session working directory.
- Pass data inside the program. Do not log the full rows or retype them into
  later calls; log at most a count or a tiny sample.
- One simple program that extracts, accumulates, and writes is enough; complex
  PTC is not needed.
- `code` and `description` are both required on run_code. Put timeouts on
  individual tool calls and omit run_code.timeoutMs.
