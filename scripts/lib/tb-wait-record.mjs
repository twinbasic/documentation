// What an IDE was doing when waitForCompile (tb-ide.mjs) gave up on it, and
// whether it finished afterwards.
//
// The limits are seconds on the clock, so a wait that meets one says nothing of
// why: an IDE starved of CPU and one that is stuck fail alike. The record tells
// them apart after the event. It decides nothing: the wait has failed, and stays
// failed, whatever is read here.

import { secondsText } from "./harness-settings.mjs";

// How long the IDE is followed after the limit. It costs a stuck IDE's run this
// much, and a slow one's only until its compile has finished.
const AFTER_MS = 10 * 1000;
const POLL_MS = 1000;
// One read's limit. A blocked page must not hold the record for the connection's
// own 30 s.
const READ_MS = 2000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * One sample, readBuildState's JSON string, reduced to what tells slow from
 * stuck. It holds no path: a message can end up in a committed file, and a
 * project's path can hold a user name.
 *
 * @param {string} json
 * @param {(p: string) => boolean} isProject  whether a reported path is the project's
 */
export function sampleState(json, isProject) {
  const v = JSON.parse(json);
  return {
    status: v.st,
    project: !v.p ? "none" : isProject(v.p) ? "open" : "another",
    files: v.src?.length ?? null,
    counts: [v.e, v.w, v.h, v.i].map(Number),
    rows: v.rows?.length ?? 0,
  };
}

/**
 * Follow the IDE for a while after a limit ended the wait, and say what was seen.
 * Every time is in milliseconds from the start of the wait. It never throws.
 *
 * @param {object} c                  the tb-cdp connection, with attachIde's `wire`
 * @param {object} o
 * @param {number} o.t0               when the wait began
 * @param {number | null} o.openedAt  when the project was reported open
 * @param {{read: number, failed: number, slowestMs: number, last: string | null, lastAt: number | null}} o.samples
 *   the wait's own samples: how many came back, how many did not, the longest one
 *   took either way, and the last that came back
 * @param {{seq: number, done: boolean}} [o.before]  the wire's mark when the wait began: a
 *   compile that had ended by then is not the one waited for
 * @param {(c: object, o: object) => Promise<string>} o.read  readBuildState
 * @param {(p: string) => boolean} o.isProject
 * @param {number} [o.afterMs]        how long to follow the IDE
 */
export async function recordFailedWait(c, { t0, openedAt, samples, before, read, isProject, afterMs = AFTER_MS }) {
  const wire = c.wire ?? null;
  const endedAt = Date.now();
  const look = async () => {
    const asked = Date.now();
    const seen = { at: asked - t0, ms: 0, state: null, error: null, finished: false };
    try {
      const json = await read(c, { timeout: READ_MS });
      seen.state = sampleState(json, isProject);
      const w = wire?.check(JSON.parse(json).src);
      const { status, project, counts, rows } = seen.state;
      seen.finished =
        status === "tB Services: OPERATIONAL" &&
        project === "open" &&
        !!w &&
        !(before?.done && w.seq <= before.seq) &&
        counts.reduce((a, b) => a + b, 0) === rows;
    } catch (e) {
      seen.error = String(e?.message ?? e).split("\n")[0];
    }
    seen.ms = Date.now() - asked;
    return seen;
  };
  const first = await look();
  let later = null;
  for (let s = first; !s.finished && !/connection (is )?closed/.test(s.error ?? ""); ) {
    if (Date.now() - endedAt + POLL_MS > afterMs) break;
    await sleep(POLL_MS);
    s = later = await look();
  }
  let last = null;
  try {
    if (samples.last !== null) last = { at: samples.lastAt - t0, state: sampleState(samples.last, isProject) };
  } catch {
    /* no sample that reads */
  }
  return {
    endedMs: endedAt - t0,
    openedMs: openedAt === null ? null : openedAt - t0,
    samples: { read: samples.read, failed: samples.failed, slowestMs: samples.slowestMs },
    last,
    first,
    later,
    finished: (later ?? first).finished,
    // Null when the page's traffic could not be followed, which is not "no compile".
    compiles: wire
      ? wire.compiles().map((k) => ({
          at: k.started - t0,
          ms: k.ended === null ? null : k.ended - k.started,
          files: k.files,
        }))
      : null,
  };
}

const PROJECT_TEXT = { none: "no project reported open", open: "the project open", another: "another project open" };

const stateText = ({ status, project, files, counts, rows }) =>
  `${status || "no status"}, ${PROJECT_TEXT[project]}, ` +
  `${files === null ? "its files not listed" : `${files} source file(s) listed`}, ` +
  `counts ${counts.join("/")}, ${rows} row(s)`;

const seenText = ({ ms, state, error }) =>
  state ? `${stateText(state)} (read in ${secondsText(ms)})` : `not read: ${error}`;

/**
 * The record as lines for a failure message.
 * @param {Awaited<ReturnType<typeof recordFailedWait>>} r
 * @returns {string[]}
 */
export function waitRecordLines(r) {
  const at = (ms) => `at ${secondsText(ms)}`;
  const end = r.later ?? r.first;
  return [
    `what the IDE did, in seconds from the start of the wait, which ended ${at(r.endedMs)}:`,
    `  samples: ${r.samples.read} read, ${r.samples.failed} failed, the slowest ${secondsText(r.samples.slowestMs)}; ` +
      (r.openedMs === null ? "the project not reported open" : `the project reported open ${at(r.openedMs)}`),
    `  last sample of the wait${r.last ? `, ${at(r.last.at)}: ${stateText(r.last.state)}` : ": none"}`,
    `  after the limit, ${at(r.first.at)}: ${seenText(r.first)}`,
    ...(r.later ? [`  later, ${at(r.later.at)}: ${seenText(r.later)}`] : []),
    `  compiles: ${
      r.compiles === null
        ? "unknown, the page's traffic was not followed"
        : r.compiles
            .map(
              (k) =>
                `${at(k.at)}, ${k.ms === null ? "no diagnostics yet" : `${secondsText(k.ms)} to the last of ${k.files} file(s)`}`,
            )
            .join("; ") || "none seen"
    }`,
    r.finished
      ? `  the compile had finished ${at(end.at)}: the IDE was slow, not stuck`
      : `  the compile was not seen to finish by ${secondsText(end.at)}`,
  ];
}
