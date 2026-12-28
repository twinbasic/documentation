// The IDE automation protocol's client (tbIDEAutomation's spec/SPEC.md), and a compileProject
// over it that answers as lib/tb-build.mjs's compileProject answers over CDP.
//
// The protocol is how the tools are to operate the IDE once it no longer runs in WebView2 (WIP.md,
// The IDE automation protocol): a named pipe, one JSON object per line. Each tool is ported to it
// in turn, behind a flag, until its runs agree with its CDP runs. sweep_attributes.mjs is the
// first, because it reaches the IDE only through compileProject, and only for the compile.
//
// Both parts were taken over from tbIDEAutomation at 0.34.0 (commit 7f47adb): the client from
// test/conformance/lib/client.mjs, compileProject from port/protocol-build.mjs, whose
// port/compare.mjs found it answering as the CDP code does on batches of the sweep's probes.
// They are copies, not imports, so that no tool here reads another checkout.
//
// What compileProject does, against SPEC.md:
//
//   * starts the IDE through launchOnDesktop, on the caller's slot's desktop or on one leased for
//     the call, with its arguments' template filled ({pipe}, {profile}, {project});
//   * configure {}, then subscribes to compile.ended and, when the IDE lists them, the crash
//     events, before `ready`, so that a crash in the first compile is not missed;
//   * `ready {project}` is the project open (the CDP code's projectOpen phase);
//   * the first compile.ended, the compile the project opened with, within the compile's limit;
//   * compiler.setTarget {target: arch}, which answers once the compile under that target has
//     ended, the current target included, within a limit of its own: over CDP the switch's compile
//     has its own limit too, after up to a minute for the compiler's restart. Taken over, the port
//     gave both compiles one limit, and a batch of 400 probes switched to win64 did not compile
//     within it where it did over CDP. Then wait.idle for the compiler, when the IDE lists it;
//   * the rows and counts of the last compile.ended of that compiler, in the forms the CDP code
//     reads from the problems panel and the status bar (rowText, countsOf);
//   * compiler.crashed and compiler.safeMode are code 4, with the crashes' files as crashFiles;
//   * quit, and the IDE ended by its pid if it has not gone within END_MS.
//
// What the CDP code needs and this does not: attachIde, sampling the status bar, awaitNewCompiler.
// What it does not do is the caller's, as for tb-build.mjs: the registry tidy (startTidy /
// finishTidy), which still applies, since the IDE under the protocol writes its project state as
// over CDP. tblaunch keeps its own state in --profile, which this makes and deletes; the packed
// copies it makes of a folder (%LOCALAPPDATA%\tblaunch\trees\) are tblaunch's to manage.
//
// Codes are tbbuild's: 0 clean, 1 errors, 2 the IDE could not be started or does not serve what
// this needs, 3 the project never opened or the compile did not end within the limit, 4 the
// project crashes the compiler. Build and run (code 5, `build`, `run`) are not ported: the sweep
// uses neither. Code 4 over the protocol has been met only for a compiler ended by test.killCompiler
// (through onReady), not yet for a probe that crashes it.

import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { killTree, launchOnDesktop } from "./tb-ide.mjs";

// ------------------------------------------------------------------ the client

export const pipePath = (name) => `\\\\.\\pipe\\${name}`;

/** Connects to the pipe, trying again while it does not exist yet, until `timeout`. */
export async function connect(name, { timeout = 20000 } = {}) {
  const deadline = Date.now() + timeout;
  for (;;) {
    try {
      return new Client(await openPipe(pipePath(name)));
    } catch (e) {
      if (e.code !== "ENOENT" || Date.now() >= deadline) throw e;
      await sleep(50);
    }
  }
}

function openPipe(p) {
  return new Promise((resolve, reject) => {
    const sock = net.connect(p);
    sock.once("connect", () => {
      sock.removeListener("error", reject);
      resolve(sock);
    });
    sock.once("error", reject);
  });
}

/**
 * One connection. Every line read is kept in `log`, in order; `take` gives each one out once, to
 * the first wait it fits, so that answers and events can be read in any order.
 */
export class Client {
  constructor(sock) {
    this.sock = sock;
    this.log = [];
    this.raw = [];
    this.taken = new Set();
    this.closed = false;
    this.waiters = new Set();
    this.serial = 0;
    let buf = "";
    sock.setEncoding("utf8");
    sock.on("data", (d) => {
      buf += d;
      for (let at = buf.indexOf("\n"); at >= 0; at = buf.indexOf("\n")) {
        const line = buf.slice(0, at);
        buf = buf.slice(at + 1);
        this.raw.push(line);
        this.log.push(JSON.parse(line));
      }
      this.wake();
    });
    sock.on("error", () => {});
    this.ended = new Promise((resolve) =>
      sock.on("close", () => {
        this.closed = true;
        this.wake();
        resolve();
      }),
    );
  }

  wake() {
    for (const w of [...this.waiters]) w();
  }

  /** The first message not taken yet that `fits`, taken; waits up to `timeout` for one to come. */
  async take(fits, { timeout = 10000, what = "a line" } = {}) {
    const deadline = Date.now() + timeout;
    for (;;) {
      const i = this.log.findIndex((m, n) => !this.taken.has(n) && fits(m));
      if (i >= 0) {
        this.taken.add(i);
        return this.log[i];
      }
      if (this.closed) throw new Error(`the pipe closed before ${what} came; read: ${this.raw.join(" | ")}`);
      const left = deadline - Date.now();
      if (left <= 0) throw new Error(`${what} did not come within ${timeout} ms; read: ${this.raw.join(" | ")}`);
      await new Promise((resolve) => {
        const w = () => {
          this.waiters.delete(w);
          clearTimeout(t);
          resolve();
        };
        const t = setTimeout(w, left);
        this.waiters.add(w);
      });
    }
  }

  event(name, o = {}) {
    return this.take((m) => m.event === name, { what: `the event ${name}`, ...o });
  }

  send(obj) {
    this.sock.write(`${JSON.stringify(obj)}\n`);
  }

  /** Sends a request and answers its answer, {id, result} or {id, error}. */
  async request(method, params, { id = ++this.serial, timeout = 10000 } = {}) {
    const req = { id, method };
    if (params !== undefined) req.params = params;
    this.send(req);
    return this.take((m) => "id" in m && isDeepStrictEqual(m.id, id) && !("method" in m), {
      timeout,
      what: `the answer to ${method}`,
    });
  }

  close() {
    this.sock.destroy();
  }
}

// ------------------------------------------------------------------ compileProject

/** The names this needs the IDE to list in hello. */
export const NEEDS = ["configure", "subscribe", "quit", "compiler.setTarget", "compile.ended"];
/** The names used when the IDE lists them: an IDE whose compiler cannot crash need not raise the crash events. */
export const USES = ["compiler.crashed", "compiler.safeMode", "wait.idle", "compiler.get"];

/** tblaunch's arguments' template, the IDE's being `ide`. */
export const TBLAUNCH_ARGS = ["ide", "{project}", "--automation", "{pipe}", "--profile", "{profile}"];

const READY_MS = 60000;
const END_MS = 30000;
const DEFAULT_COMPILE_MS = 120000;
// What the CDP code allows a compiler's restart, after a switch of target, before its compile's own
// limit starts (awaitNewCompiler in tb-ide.mjs).
const RESTART_MS = 60000;
// After a crash, how long to collect further crashes and Safe Mode before answering: each crashed
// event names its own file.
const CRASH_SETTLE_MS = 1500;
// After wait.idle has ended at once on a compiler that stopped, how long its crash event has to
// come before the stop is answered as one with no crash.
const CRASH_WAIT_MS = 10000;

const LABEL = { 1: "{ERROR}", 2: "{WARNING}", 3: "{INFO}", 4: "{HINT}" };

/**
 * A Problem as the CDP code reads the problems panel's row: `{ERROR} file [line,column]: TB5182
 * message`. The panel puts the code before the message, with a space; the CDP code collapses each
 * run of whitespace in the row to one space (compileOutcome), and the compiler's messages hold
 * some ("Syntax error.  No handler for this symbol").
 */
export function rowText(p) {
  const text = `${p.code ? `${p.code} ` : ""}${p.message}`.replace(/\s+/g, " ").trim();
  return `${LABEL[p.severity] ?? `{SEVERITY${p.severity}}`} ${p.file} [${p.line},${p.column}]: ${text}`;
}

/** Counts in the CDP code's order: errors, warnings, hints, infos. */
export const countsOf = (c) => [c.errors, c.warnings, c.hints, c.infos];

/** The IDE's arguments: the template's {pipe}, {profile} and {project} filled, the project first when it holds none. */
export function ideArgs(template, { pipe, profile, project }) {
  const placed = template.some((a) => a.includes("{project}"));
  const args = template.map((a) =>
    a.replaceAll("{pipe}", pipe).replaceAll("{profile}", profile).replaceAll("{project}", project),
  );
  if (!placed) args.unshift(project);
  return args;
}

// Whether `ready`'s project is the one given. tblaunch packs a folder it is given into a cache of
// its own and names the packed file, so the two are compared by name, the extension dropped. Which
// name `ready` gives is a question for tblaunch's contract, and may change.
// The paths are the IDE's, so Windows paths wherever this runs: path.win32, or on Linux (CI) a
// backslash would not end a folder's name.
const projectName = (p) => path.win32.basename(p, path.win32.extname(p)).toLowerCase();
export const sameProject = (a, b) => projectName(a) === projectName(b);

/**
 * @param {object} o
 * @param {string} o.project   the project: a folder as tblaunch unpacks one, or a packed .twinproj, as the IDE opens it
 * @param {{exe: string, args?: string[]}} o.ide  the IDE and its arguments' template (SPEC.md section 1's by default)
 * @param {object} [o.slot]    the caller's slot (leaseSlot in tb-ide.mjs), whose desktop the IDE goes on
 * @param {string} [o.arch]    win32 or win64 (default win32)
 * @param {number} [o.timeout] ms for the compile, from ready to the compile ended
 * @param {(c: Client, caps: Set<string>) => Promise<void>} [o.onReady]  called once the opening
 *   compile has ended, before setTarget: for a test that acts on the IDE then (test.killCompiler)
 * @returns {Promise<{code: number, message: string, rows: string[], counts: number[], crashFiles: string[],
 *   arch: string, idePid: number | null, opened: boolean, how: "protocol", problems: object[], exit: number | null}>}
 *   as tb-build.mjs's compileProject's result; `problems` are the rows as the protocol gives them,
 *   and `exit` the IDE's exit code
 */
export async function compileProject({
  project,
  ide,
  slot = null,
  arch = "win32",
  timeout = DEFAULT_COMPILE_MS,
  onReady = null,
}) {
  const pipe = `tbdocs-${process.pid}-${randomBytes(4).toString("hex")}`;
  const profile = mkdtempSync(path.join(tmpdir(), "tbdocs-automation-profile-"));
  const template = ide.args ?? ["--automation", "{pipe}", "--profile", "{profile}"];
  let run = null;
  let c = null;
  let opened = false;
  let exit = null;
  const result = (code, fields = {}) => ({
    code,
    message: "",
    rows: [],
    counts: [0, 0, 0, 0],
    crashFiles: [],
    arch,
    idePid: run?.pid ?? null,
    opened,
    how: "protocol",
    problems: [],
    ...fields,
    get exit() {
      return exit;
    },
  });
  try {
    try {
      run = await launchOnDesktop({
        exe: ide.exe,
        args: ideArgs(template, { pipe, profile, project: path.resolve(project) }),
        desktop: slot?.desktop,
        tag: "tb-automation",
        dialogs: "close",
      });
      c = await connect(pipe);
    } catch (e) {
      return result(2, { message: `the IDE could not be started: ${e.message}` });
    }
    const hello = await c.event("hello", { timeout: READY_MS }).catch(() => null);
    if (!hello) return result(2, { message: "the IDE sent no hello" });
    const caps = new Set(hello.params.capabilities);
    const missing = NEEDS.filter((n) => !caps.has(n));
    if (missing.length) return result(2, { message: `the IDE does not serve ${missing.join(", ")}` });

    const configured = await c.request("configure", {}, { timeout: READY_MS });
    if (!configured.result) return result(2, { message: `configure: ${JSON.stringify(configured.error)}` });
    const sub = await c.request("subscribe", {
      events: ["compile.ended", ...["compiler.crashed", "compiler.safeMode"].filter((n) => caps.has(n))],
    });
    if (!sub.result) return result(2, { message: `subscribe: ${JSON.stringify(sub.error)}` });

    // Everything below races the crash and Safe Mode events.
    const crashed = c
      .take((m) => m.event === "compiler.crashed" || m.event === "compiler.safeMode", {
        timeout: READY_MS + 2 * timeout + RESTART_MS + 60000,
        what: "a crash",
      })
      .catch(() => null);
    const timedOut = `timeout: the compile of ${project} did not end within ${timeout / 1000} s of the project opening`;
    const switchTimedOut = `timeout: the compile of ${project} for ${arch} did not end within ${timeout / 1000} s of the compiler's restart`;
    const outcome = await Promise.race([
      crashed.then((m) => (m ? { crash: m } : new Promise(() => {}))),
      (async () => {
        const ready = await c.event("ready", { timeout: READY_MS }).catch(() => null);
        if (!ready)
          return { code: 3, message: `the IDE never reported ${project} as open within ${READY_MS / 1000} s` };
        opened = !!ready.params.project && sameProject(ready.params.project, project);
        if (!opened)
          return { code: 3, message: `the IDE opened ${ready.params.project ?? "no project"}, not ${project}` };
        // The compile the project opened with has a limit of its own, as over CDP (waitForCompile),
        // and the compile under the target another (setBuildTarget's), after a restart the CDP
        // code allows up to RESTART_MS for: one limit for both would give a large project switched
        // to win64 half the time it has over CDP. The event stays in the log for the rows below.
        const first = await c.event("compile.ended", { timeout }).catch(() => null);
        if (!first) return { code: 3, message: timedOut };
        if (onReady) await onReady(c, caps);
        const limit = timeout + RESTART_MS;
        const t = await c
          .request("compiler.setTarget", { target: arch, timeout: limit }, { timeout: limit + 5000 })
          .catch(() => null);
        if (!t) return { code: 3, message: switchTimedOut };
        if (!t.result) {
          if (t.error?.code === "timeout") return { code: 3, message: switchTimedOut };
          return { code: 2, message: `compiler.setTarget: ${JSON.stringify(t.error)}` };
        }
        if (caps.has("wait.idle")) {
          const asked = Date.now();
          const w = await c
            .request("wait.idle", { for: ["compiler"], timeout }, { timeout: timeout + 5000 })
            .catch(() => null);
          if (!w?.result?.idle) {
            // A compiler that is down or in Safe Mode ends the wait at once (SPEC.md section 6):
            // a crash after setTarget answered. Its event may still be on its way, and the race
            // above takes it if it comes within CRASH_WAIT_MS; only a stop with no crash reported
            // is answered here. Without the wait this read as a timeout, code 3, where CDP gives 4.
            if (w?.result && Date.now() - asked < timeout) {
              await sleep(CRASH_WAIT_MS);
              const g = caps.has("compiler.get")
                ? (await c.request("compiler.get", {}).catch(() => null))?.result
                : null;
              return {
                code: 3,
                message: `the compiler stopped (${g?.state ?? "its state unknown"}) and no crash was reported: ${JSON.stringify(w)}`,
              };
            }
            return {
              code: 3,
              message: `timeout: the compiler was not idle within ${timeout / 1000} s: ${JSON.stringify(w)}`,
            };
          }
        }
        return { pid: t.result.pid };
      })(),
    ]);

    if (outcome.crash) {
      await sleep(CRASH_SETTLE_MS);
      const crashes = c.log.filter((m) => m.event === "compiler.crashed");
      const files = crashes.map((m) => m.params.file).filter(Boolean);
      const safe = c.log.some((m) => m.event === "compiler.safeMode");
      return result(4, {
        message:
          (safe
            ? "the compiler crashed in a loop and the IDE fell into Safe Mode -- this project takes it down"
            : `the compiler crashed ${crashes.length}x -- this project takes it down`) +
          (files.length ? `\nlast parsing: ${files.join(", ")}` : ""),
        crashFiles: [...new Set(files)],
      });
    }
    if (outcome.code !== undefined) return result(outcome.code, { message: outcome.message });

    // The last compile of the compiler setTarget answered with: its rows are the compile's whole
    // answer, whatever the problems view's filters hide.
    const ended = c.log
      .filter((m) => m.event === "compile.ended" && (outcome.pid == null || m.params.pid === outcome.pid))
      .at(-1);
    if (!ended) return result(3, { message: `no compile.ended came for the compiler ${outcome.pid}` });
    const problems = ended.params.rows;
    const counts = countsOf(ended.params.counts);
    const rows = problems.map(rowText);
    if (counts.reduce((a, b) => a + b, 0) !== rows.length)
      return result(3, { message: `unsettled: ${rows.length} rows against ${counts.join("/")} in the counts` });
    return result(counts[0] > 0 ? 1 : 0, { rows, counts, problems });
  } finally {
    if (c && !c.closed) {
      await c.request("quit", { code: 0 }, { timeout: 5000 }).catch(() => null);
      c.close();
    }
    if (run) {
      exit = await Promise.race([run.exited, sleep(END_MS).then(() => null)]);
      if (exit === null) killTree(run.pid);
      await Promise.race([run.finished.catch(() => null), sleep(10000)]);
    }
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
    } catch {
      // left in the temp folder
    }
  }
}
