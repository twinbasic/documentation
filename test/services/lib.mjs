// What build.mjs and run.mjs share: the folder they work in, how a program of the kit is
// started, and the record of a check. See README.md beside this file.
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { killTree, launchOnDesktop } from "../../scripts/lib/tb-ide.mjs";

/** The folder the kit builds into and runs from, unless --dir names another. */
export const DEFAULT_DIR = path.join(os.tmpdir(), "tb-services-check");

/** The programs build.mjs makes, by their file names in <dir>\bin. */
export const EXES = {
  first: "FirstService_win32.exe",
  sample21: "Sample21_win32.exe",
  sample22: "Sample22_win32.exe",
  errorProbe: "ErrorProbe_win32.exe",
};

/** Every service the kit installs, and the event-log sources Sample 22 registers. */
export const SERVICES = ["tbFirstService", "TBSERVICE000", "TBSERVICE001", "TBSERVICE002", "tbErrorProbe"];
export const EVENTLOG_KEY = "HKLM\\SYSTEM\\CurrentControlSet\\Services\\EventLog\\Application";
export const SOURCES = ["TBSERVICE001", "TBSERVICE002"];

/**
 * Starts one of the kit's programs on a private desktop with one argument, and waits for it
 * to end: {code, dialogs, timedOut}. Every message box it opens is recorded, with its text,
 * and closed, so that the program goes on. The argument goes in `args`, not `arg`: the
 * launcher puts `arg` in quotes, and Command$ would return `"-install"` with them, where a
 * person typing the switch at a prompt gives `-install`.
 */
export async function runExe(exe, arg = "", { timeoutMs = 60_000 } = {}) {
  const args = arg ? [arg] : [];
  const run = await launchOnDesktop({ exe, args, env: process.env, dialogs: "close", tag: "services-check" });
  let timer;
  const timeout = new Promise((res) => {
    timer = setTimeout(() => res(null), timeoutMs);
  });
  const done = await Promise.race([run.finished, timeout]);
  clearTimeout(timer);
  if (done) return { code: done.code, dialogs: done.dialogs, timedOut: false };
  killTree(run.pid);
  const after = await run.finished;
  return { code: after.code, dialogs: after.dialogs, timedOut: true };
}

/** A console program of Windows, such as sc.exe: {code, out}. Its input is the null device. */
export function tool(exe, args) {
  const r = spawnSync(exe, args, { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  return { code: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

/** The checks of one run, and where they are written. */
export class Report {
  constructor(file) {
    this.file = file;
    this.checks = [];
  }

  /**
   * Records one check. `ok` is true or false for a check with an expected value, and null
   * for an observation: what happened, for a page that says what happens.
   */
  add(id, page, claim, ok, got) {
    const rec = { id, page, claim, ok, got };
    this.checks.push(rec);
    const mark = ok === null ? "INFO" : ok ? "PASS" : "FAIL";
    console.log(`${mark}  ${id}  ${claim}`);
    const shown = typeof got === "string" ? got : JSON.stringify(got);
    for (const line of String(shown).trim().split(/\r?\n/)) console.log(`        ${line}`);
    this.save();
    return ok;
  }

  save() {
    mkdirSync(path.dirname(this.file), { recursive: true });
    writeFileSync(this.file, `${JSON.stringify(this.checks, null, 2)}\n`, "utf8");
  }

  get failed() {
    return this.checks.filter((c) => c.ok === false);
  }
}

export const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
