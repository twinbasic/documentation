// shoot_docs.mjs --drover started by a person or by the screenshot review tool rather than by
// Drover (WIP.Screenshots.md, The tool): the process takes no picture itself. It runs
// jobs/shots.job.json through Drover (lib/lanes.mjs), whose process is shoot_docs.mjs again,
// started by Drover and speaking Droverish, and stands in for it to whoever started it:
//
//   * what the inner process prints comes out on this one's stdout as it was printed, its
//     @@shot-event records included, from Drover's --echo json (job-file.md section 11);
//   * each `stop` line on this one's stdin goes to Drover's: the first stops the job gracefully,
//     the second ends it at once, each process given its `leave` (sections 10 and 6h);
//   * a job stopped leaves pictures the inner process never reports: those of units never started,
//     of which it knows nothing, and, when the job was ended at once, those of the units it cut
//     short, since Drover takes nothing a process says while it leaves. Each is reported `skipped`
//     here, as a run that is not under Drover reports it, and the run's summary is held back until
//     then and marked stopped; one ended at once has none of its own, and gets one saying so.
//   * Drover's output is read unbuffered (PYTHONUNBUFFERED, lib/lanes.mjs): in release 0.19.0 it
//     is flushed in blocks otherwise, and a `stop` sent on a line that arrived late acts too late.
//
// So the review tool, the terminal that follows a run and Ctrl+C treat a run under Drover as any
// other. The command line goes to the inner process in SHOOT_DOCS_ARGS, not as the job's
// parameters: those would key Warden's history of every unit by the run's selection.

import { parseRecord, recordLine, STOP_LINE } from "./record-lines.mjs";

/** The variable the inner process finds its command line in, a JSON array. */
export const ARGS_VARIABLE = "SHOOT_DOCS_ARGS";

/** What the job file's one process is named, the namespace of its units' names. */
export const PROCESS = "shoot_docs";

const EVENT = "shot-event";

/**
 * The exit code of a run under Drover: the inner process's own, from its summary (`own`, or null
 * when it gave none), against Drover's `code`: 0 all passed, 1 a unit failed or was not run, 5
 * stopped on request, anything else a fault of the job or its Warden.
 */
export function exitOf(code, own) {
  if (code === 0 || code === 5) return own ?? (code === 0 ? 0 : 1);
  if (code === 1) return Math.max(own ?? 1, 1);
  return Math.max(own ?? 2, 2);
}

/**
 * Relays a Drover run (`child`, as startDroverRun returns it) as this process's own output:
 * `print(line)` for a line of stdout, `printErr(line)` for one of stderr; `stdin`, this process's
 * stdin, passes each `stop` line on. Resolves to the run's exit code (exitOf).
 */
export function relayDrover(child, { print, printErr, stdin }) {
  let run = null; // the inner process's `run` event: its jobs and their pictures
  const reported = new Set(); // the pictures a verdict, a failure or a skip was reported for
  let summary = null;
  let stops = 0;
  let end = null;
  const take = (line) => {
    let o;
    try {
      o = JSON.parse(line);
    } catch {
      print(line);
      return;
    }
    if (o.t === "out") {
      const record = (() => {
        try {
          return parseRecord(o.text, [EVENT]);
        } catch {
          return null;
        }
      })();
      // a copy Drover starts afresh, after one was cut short, says the run again: once is enough
      if (record?.value.type === "run") {
        if (run) return;
        run = record.value;
      }
      if (record?.value.type === "summary") {
        summary = record.value;
        return;
      }
      if (["picture", "failed", "skipped"].includes(record?.value.type)) reported.add(record.value.out);
      print(o.text);
    } else if (o.t === "say") print(o.text);
    else if (o.t === "end") end = o;
  };
  let rest = "";
  child.stdout.on("data", (d) => {
    const lines = (rest + d).split("\n");
    rest = lines.pop();
    for (const line of lines) if (line.trim()) take(line.replace(/\r$/, ""));
  });
  let errRest = "";
  child.stderr.on("data", (d) => {
    const lines = (errRest + d).split("\n");
    errRest = lines.pop();
    for (const line of lines) printErr(line.replace(/\r$/, ""));
  });
  let inRest = "";
  const passStop = (d) => {
    const lines = (inRest + d).split("\n");
    inRest = lines.pop();
    for (const line of lines)
      if (line.replace(/\r$/, "").trim() === STOP_LINE && child.stdin?.writable) {
        stops++;
        child.stdin.write(`${STOP_LINE}\n`);
      }
  };
  stdin?.on("data", passStop);
  return new Promise((resolve) => {
    child.on("close", (exit) => {
      stdin?.off("data", passStop);
      stdin?.pause?.();
      if (rest.trim()) take(rest);
      if (errRest) printErr(errRest);
      // A stop leaves pictures untaken that the inner process never reports: those of the jobs it
      // left unstarted, and, when a second stop ended the job at once, those of the jobs it cut
      // short, since what a process says while it leaves is not taken (job-file.md section 6h).
      // Each is reported skipped, as a run not under Drover reports it.
      const stopped = stops > 0 || end?.code === 5;
      if (stopped && run)
        for (const job of run.jobs ?? [])
          for (const out of job.pictures ?? [])
            if (!reported.has(out)) print(recordLine(EVENT, { type: "skipped", job: job.name, out }));
      const code = exitOf(end?.code ?? exit, summary?.exit ?? null);
      if (summary) print(recordLine(EVENT, { ...summary, stopped: summary.stopped || stopped }));
      else if (stopped)
        // ended at once: the inner process's own summary was not taken; it put back what the run
        // changed within its `leave`, and its journal covers it if it could not
        print(
          recordLine(EVENT, {
            type: "summary",
            stopped: true,
            problems: ["the run was ended at once: its own summary was not received"],
            exit: code,
          }),
        );
      resolve(code);
    });
  });
}
