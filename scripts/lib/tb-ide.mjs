// Starting a twinBASIC IDE, reaching it over CDP, reading its build state,
// building the project it has open, and ending it. The mechanics
// scripts/tbbuild.mjs and scripts/tbrun.mjs share, and the ones the add-in
// harness in WIP.HelpAddin.md (Stage 1) is built on. Reading its DEBUG CONSOLE
// is tb-ide-console.mjs, and asking about its add-ins tb-ide-addins.mjs.
//
// Each function here was once inline in one of those two scripts, and the
// comments that explain it moved with it. See WIP.Harness.md, "Compiling a
// twinBASIC project without the IDE in front of you", for the history.

import { execFile, execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { secondsText, timeoutMs } from "./harness-settings.mjs";
import { connectBroker } from "./tb-broker.mjs";
import { attach, listen } from "./tb-cdp.mjs";
import { click, pagePicture } from "./tb-click.mjs";
import { checkDefaults, fixesWithout, installDefaultsHook } from "./tb-defaults.mjs";
import { removeTree, removeTreeAsync } from "./tb-ide-copy.mjs";
import { consoleMark, keepClears, keptClears, linesSince, readConsole } from "./tb-ide-console.mjs";
import { unsupportedIde } from "./tb-install.mjs";
import { timing, timingProject, timingsOn } from "./tb-timings.mjs";
import { sleep } from "./tb-input.mjs";
import { recordFailedWait, waitRecordLines } from "./tb-wait-record.mjs";
import { watchCompiles } from "./tb-wire.mjs";

export { sleep };

// The IDE echoes projectFilePath back with whichever separators it was given.
export const normPath = (p) => p.split("\\").join("/").toLowerCase();

/**
 * The environment variable that tells an add-in it is under test. While it is
 * set, an add-in does nothing outside the IDE: it prints each such action to
 * the DEBUG CONSOLE instead, as `open <url>` for a URL it would have opened in
 * a browser (WIP.HelpAddin.md, Stage 1 item 6). A browser started from an IDE
 * on a private desktop would open where nobody can see it and outlive the run.
 *
 * launchIde sets it to "1" for every IDE the harness starts, tbbuild's and
 * tbrun's included: any of them can load an add-in the user has installed,
 * and none has anybody watching it. Measured (P10): it reaches the
 * compiler, twinBASIC_win32_noDEP.exe, which the IDE starts as its own child,
 * and every add-in that compiler loads, including after the compiler restarts.
 */
export const ADDIN_TEST_ENV = "TB_ADDIN_TEST";

/**
 * The two command-line flags every IDE the harness starts is given (BETA 1007
 * and later; tb-install's MIN_BUILD is the oldest build the tools run).
 *
 * `--no-save-ide-settings` keeps the IDE from writing its settings to the
 * registry: its options (the theme included), panel layouts, keyboard groups,
 * the build target it remembers for a project, the licence key and agreements.
 * `--no-update-recent-files` keeps it from adding a project to the recent list.
 * They leave some writes unguarded. lib/tb-registry.mjs puts back two of them:
 * ProjectState and the `.twinproj` association the executable registers. The
 * other two happen only when the page is operated: the Window key, written when
 * an option that lives there changes, and removals from the recent list, made
 * from the start page and some error boxes. The page guards in shoot_docs,
 * svgshot/probe and test/ide block those calls.
 *
 * Never add `--reset-ide-settings` here or anywhere: it writes empty options to
 * the real registry even after `--no-save-ide-settings`.
 *
 * A flag may stand anywhere on the command line; the one positional argument is
 * the project. An unknown `--` flag is ignored, and a second positional gives a
 * modal "Bad command line syntax" box nobody can answer on a private desktop.
 */
export const IDE_FLAGS = ["--no-update-recent-files", "--no-save-ide-settings"];

/**
 * Whether the IDE goes on the user's desktop or on a private one.
 *
 * Hidden by default so an unattended run cannot take the keyboard, but the
 * private desktop also hides a wedged IDE from the person debugging it -- so
 * the choice is a switch, and TBBUILD_SHOW makes it a session-wide one rather
 * than something to remember on every invocation.
 */
export function wantShow({ show = false, hide = false } = {}) {
  return (
    show ||
    (!hide && !!process.env.TBBUILD_SHOW && !["0", "false", "no", ""].includes(process.env.TBBUILD_SHOW.toLowerCase()))
  );
}

/**
 * Kill a process and everything it started.
 *
 * An IDE showing a modal dialog ignores a normal close, and the launcher is
 * not the process that holds the compiler, so kill the tree and force it.
 * A tree kill misses a process started while it runs -- a compiler the IDE is
 * restarting after a crash, for one -- and the job tb_windows.py puts the IDE
 * in is what ends those.
 */
export function killTree(pid) {
  try {
    execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
  } catch {
    /* already gone */
  }
}

// ------------------------------------------------------------ slots and desktops

// Every private desktop, and the number each run names its folders and ids by, come from
// tbbroker (WIP.Broker.md): one broker for every tool on the machine, which makes each desktop
// once and hands it from one launch to the next. A desktop made for every launch is never freed
// by the desktop compositor, and within a day or two of tests every window on the screen lags.
// The process shares one connection to it, and a lease taken on that connection ends when it is
// released, or handed to a process and that process ends, or when this process ends.
//
// TB_BROKER=off does without it, for the one launch that cannot use it: building the broker
// (scripts/tbbroker.mjs install). Each launch then makes a desktop of its own, as before.
const NO_BROKER = process.env.TB_BROKER === "off";
let brokerConnection = null;
let noBrokerSerial = 0;

function sharedBroker() {
  if (!brokerConnection) {
    brokerConnection = connectBroker({ client: path.basename(process.argv[1] ?? "node") }).then(
      (b) => {
        // The broker went away: the next lease reconnects, and starts one if need be.
        b.onLost = () => {
          brokerConnection = null;
        };
        return b;
      },
      (e) => {
        brokerConnection = null;
        throw e;
      },
    );
  }
  return brokerConnection;
}

/**
 * A slot from the broker: a private desktop that is this run's alone while it holds it, a
 * number to name its folders, ids and work by (unique among the slots held on the machine),
 * and a port when `port` asks for one. It is held until `release()`, or until `handTo(pid)`
 * has handed it to a process and that process has ended, or until this process ends.
 *
 * @param {object} [o]
 * @param {string} [o.tag]    what it is for, shown by `tbbroker status`
 * @param {boolean} [o.port]  a port as well, chosen before it is bound (an IDE's DevTools port
 *                            is not: launchIde lets Windows pick it)
 * @returns {Promise<{slot: number, desktop: string, port: number, handTo: (pid: number) => Promise<void>, release: () => Promise<void>}>}
 *   Waits while every slot is taken.
 */
export async function leaseSlot({ tag = "", port = false } = {}) {
  if (NO_BROKER) {
    if (port) throw new Error("a port needs tbbroker, and TB_BROKER=off");
    const n = ++noBrokerSerial;
    // Far above any slot the broker hands out (32 by default), and within laneProjectId's 24 bits.
    const slot = 0x100000 + ((process.pid * 64 + n) % 0xe00000);
    const none = async () => {};
    return { slot, desktop: `tbnobroker-${process.pid}-${n}`, port: 0, handTo: none, release: none };
  }
  const b = await sharedBroker();
  const r = await b.lease({ tag, port, wait: true });
  let released = false;
  const release = async () => {
    if (released) return;
    released = true;
    await b.release(r.lease).catch(() => {
      /* the connection is gone, and the lease with it */
    });
  };
  return {
    slot: r.slot,
    desktop: r.desktop,
    port: r.port,
    release,
    async handTo(pid) {
      try {
        await b.hold(r.lease, pid);
      } catch {
        // the process has ended already, so nothing is left on the desktop to keep it for
      }
      await release();
    },
  };
}

/**
 * Start the IDE on one project, with a DevTools port open.
 *
 * The project goes on the command line, so the IDE opens it as its own first
 * act and no startup state has to be raced.
 *
 * Two things about that are easy to get wrong. `parseCommandLine()` in
 * ide/main2.js splits the command line on " " and pushes every token, so a
 * TRAILING SPACE becomes an empty second argument and the IDE refuses the
 * launch with "Bad command line syntax." PowerShell's Start-Process appends
 * exactly that space; spawn with an argv array does not. And loading the
 * project afterwards through root.loadProject works but lets the IDE's
 * no-project startup run first, which flashes the splash and the New/Open
 * Project dialog on screen before the load replaces them.
 *
 * By default the IDE goes on a private Windows desktop, where it cannot take
 * the keyboard away from whatever you are doing. It has to be a desktop and
 * not a window style: the IDE calls HostForceFocus() from its own
 * window.onload, so `start /min` was tried and does not help. It compiles
 * there exactly as it does on screen. `show` opts out, for watching it work
 * or for diagnosing the harness itself.
 *
 * @param {object} o
 * @param {string} o.exe      twinBASIC.exe
 * @param {string} [o.project]  the .twinproj to open; resolved here. Without one
 *                            the IDE starts as from its icon: the splash, then
 *                            the New / Open Project dialog, every menu in its
 *                            no-project state
 * @param {object} [o.slot]   a slot from leaseSlot that the caller holds: the IDE goes on its
 *                            desktop, and its temp folder and WebView2 profile are named by
 *                            its number. Without one the IDE gets a slot of its own, held for
 *                            as long as the IDE runs (with `keep`, past this process's end)
 * @param {number} [o.port]   a DevTools port to open; by default the IDE's WebView2 binds one
 *                            Windows picks, and the result's `port` says which
 * @param {boolean} [o.show]  on the user's desktop instead of a private one
 * @param {boolean} [o.keep]  the IDE is to outlive this Node process
 *
 * **The DevTools port is not chosen in advance.** WebView2 is given
 * `--remote-debugging-port=0` (after the IDE's own argument; the last one wins), binds a
 * port Windows picks, and writes it to `EBWebView\DevToolsActivePort` in its profile
 * folder, which is this IDE's alone: so IDEs started together never meet on a port, and
 * nor does an IDE meet a port some other program was given. A fixed port collided often,
 * since on the dev box Windows hands out any port above 1024 to whatever asks for one.
 *
 * A `port` given by the caller is refused when something already listens on it.
 * The harness attaches to whatever page answers on its port, so if another IDE
 * already holds it, that IDE is the one the harness would read and operate. An
 * IDE ended a moment ago holds its port a little longer than it lives: 13 and
 * 16 ms after shutdownIde, and once two seconds. So the port gets ten seconds to
 * come free before the launch is refused. The refusal names the process
 * listening on the port, or, when none is, the error the bind got: Windows
 * refuses a port it has reserved with EACCES.
 *
 * @param {object} [o.env]    extra environment for the IDE. ADDIN_TEST_ENV is
 *                            set to "1" unless this names it; a value of
 *                            undefined leaves a variable out altogether
 * @param {string} [o.browserArgs]  more WebView2 browser arguments, after the
 *                            DevTools ones, e.g. "--force-device-scale-factor=1"
 *                            to lay the page out at 100% whatever the display's
 *                            scaling
 * @param {string[]} [o.flags]  the IDE's own command-line flags (default IDE_FLAGS).
 *                            Only a test of the very thing a flag guards leaves
 *                            one out, and it puts back what it writes; none does now
 * @param {boolean} [o.userSettings]  the IDE keeps the user's own settings (default false:
 *                            the IDE is answered "no saved value" for its options, panel
 *                            layouts and keyboard groups, in the page only, so it runs with
 *                            the defaults; tb-defaults.mjs). Only a tool that is the user's own
 *                            IDE in all but its project passes true: try-help-addin
 * @param {string[]} [o.unfixed]  slugs of IDE_FIXES (tb-defaults.mjs) to leave out: the page
 *                            fixes every defect named there unless told otherwise. Only the
 *                            lane that asserts a defect leaves its fix out; a slug that is not
 *                            one throws. With userSettings nothing is fixed
 * @returns {Promise<{pid: number, launcher: import("node:child_process").ChildProcess | null, folders: string[], port: number | null, slot: number, desktop: string | null, hook: object | null}>}
 *   `pid` is the IDE's own. `folders` are its temp folder and WebView2 profile,
 *   which shutdownIde removes. `port` is its DevTools port, for attachIde, or
 *   null when the IDE never opened one within a minute. `desktop` is the private
 *   desktop it is on (null with `show`). Throws when a given port is taken, or
 *   when the launch fails.
 */
export async function launchIde({
  exe,
  project,
  slot = null,
  port = null,
  show = false,
  keep = false,
  env = {},
  browserArgs = "",
  flags = IDE_FLAGS,
  userSettings = false,
  unfixed = [],
}) {
  // Before anything starts: an IDE older than the flags would write the user's settings.
  const tooOld = unsupportedIde(exe);
  if (tooOld) throw new Error(tooOld);
  const fixes = fixesWithout(unfixed);
  if (port != null) await waitForPort(port);
  const t0 = Date.now();
  const own = slot ? null : await leaseSlot({ tag: `IDE ${path.basename(project || exe)}` });
  const s = slot ?? own;
  try {
    const leased = Date.now();
    const started = await startIde({
      exe,
      project,
      s,
      own,
      port,
      show,
      keep,
      env,
      browserArgs,
      flags,
      userSettings,
      fixes,
    });
    timing("launch", {
      project: project ? path.resolve(project) : null,
      leaseMs: leased - t0,
      ms: Date.now() - leased,
    });
    return started;
  } catch (e) {
    await own?.release();
    throw e;
  }
}

// launchIde once the slot is settled; `own` is the slot when it is launchIde's own to hand on.
async function startIde({ exe, project, s, own, port, show, keep, env, browserArgs, flags, userSettings, fixes }) {
  const exeWin = exe.split("/").join("\\");
  const target = project ? path.resolve(project).split("/").join("\\") : "";
  // Each IDE has a temp folder of its own, emptied at each launch in its slot
  // and removed when the IDE ends (shutdownIde).
  const ideTemp = path.join(process.env.TEMP, `tbbuild-tmp-${s.slot}`);
  // The WebView2 profile, 28 MB once the IDE has run. Emptied here as well, for
  // what a run that was killed left behind, and removed when the IDE ends
  // (shutdownIde), so that a run leaves neither folder.
  const ideProfile = path.join(process.env.TEMP, `tbbuild-wv2-${s.slot}`);
  for (const dir of [ideTemp, ideProfile]) {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // a file still held open: the IDE gets the folder as it is
    }
  }
  mkdirSync(ideTemp, { recursive: true });
  // What shutdownIde removes once the IDE is gone: only these two, which this
  // function has just made or emptied, never a folder a caller names.
  const folders = [ideTemp, ideProfile];
  const started = Date.now();
  // Node leaves out of a child's environment any variable whose value is
  // undefined, so `env` can remove one as well as set it.
  const fullEnv = {
    ...process.env,
    TEMP: ideTemp,
    TMP: ideTemp,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: [
      `--remote-debugging-port=${port ?? 0}`,
      "--remote-allow-origins=*",
      browserArgs,
    ]
      .filter(Boolean)
      .join(" "),
    WEBVIEW2_USER_DATA_FOLDER: ideProfile,
    [ADDIN_TEST_ENV]: "1",
    ...env,
  };
  const found = (pid) => (port != null ? Promise.resolve(port) : devToolsPort(ideProfile, pid, started));
  // Started before the IDE is, since main.htm commits a fraction of a second after its port file
  // is written; attachIde checks the hook ran, by the port. The hook's connection lives as long
  // as this process, so a kept IDE (`keep`) is hooked only until this process ends.
  const hook = userSettings ? null : installDefaultsHook({ profile: ideProfile, since: started, fixes, port });
  const hooked = async (pid, launcher) => {
    const p = await found(pid);
    if (hook && p) defaultsHooks.set(p, hook);
    return { pid, launcher, folders, port: p, slot: s.slot, desktop: show ? null : s.desktop, hook };
  };

  if (show) {
    const child = spawn(exeWin, [...flags, ...(target ? [target] : [])], {
      detached: true,
      stdio: "ignore",
      env: fullEnv,
    });
    // A spawn that fails is reported by an 'error' event, not a throw, and an
    // 'error' nothing listens for ends this process with exit 1, which tbbuild
    // and tbrun define as compile errors. 'spawn' says the IDE started.
    await new Promise((resolve, reject) => {
      child.once("spawn", resolve);
      child.once("error", (e) => reject(new Error(`could not start the IDE: ${e.message}`)));
    });
    child.unref();
    // The slot names its folders; the IDE outlives nothing here, so it keeps the slot.
    await own?.handTo(child.pid);
    return hooked(child.pid, null);
  }

  // lib/tb_windows.py does the Win32 calls Node cannot -- CreateDesktop,
  // CreateProcess with STARTUPINFO.lpDesktop, and a job object that ends every
  // process the IDE starts once the launcher's handle to it closes.
  //
  // How long the launcher lives is how long the IDE lives, and Node decides
  // that. Node puts the children it spawns into a kill-on-close job of its
  // own, so when this process ends -- finished, crashed, or stopped with
  // Ctrl+C -- the launcher ends too, the launcher's job closes, and the IDE
  // goes with it. That is what a run wants: before the job, a run that died
  // left its IDEs open on desktops nobody could see.
  //
  // A kept IDE is the exception, and under `keep` the launcher makes no job:
  // the IDE then escapes Node's job the way every process the launcher
  // starts does, and lives until somebody closes it. Both of the other ways
  // were measured and fail. With the job, a --keep IDE was gone before
  // anything could attach to it, because the launcher died with tbbuild and
  // took the job with it. With the launcher detached from Node instead, PowerShell, which it
  // was then, exited at once, without a pid and without a word on stderr.
  //
  // The slot goes with whichever lives as long as the IDE: the launcher, or a
  // kept IDE itself.
  let launched;
  try {
    launched = await launchOnDesktop({
      exe: exeWin,
      arg: target,
      args: flags,
      desktop: s.desktop,
      job: !keep,
      env: fullEnv,
    });
  } catch (e) {
    hook?.stop();
    // No IDE started, so nothing holds the folders and nothing else would remove them.
    for (const dir of folders) rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    throw new Error(
      `could not start the IDE on a private desktop:\n${e.message}\n(--show runs it on your own desktop instead)`,
    );
  }
  const { pid, launcher } = launched;
  await own?.handTo(keep ? pid : launcher.pid);
  return hooked(pid, launcher);
}

// The hook of each IDE launchIde started with the defaults, by its DevTools port: attachIde checks
// the IDEs it is told the port of, so no caller says whether to.
const defaultsHooks = new Map();

// The DevTools port the IDE's WebView2 opened: the first line of DevToolsActivePort in its
// profile, written once its browser process has bound the port. Only a file written since the
// launch counts, in case a folder could not be emptied. Null when the IDE ends, or a minute
// passes, without one.
async function devToolsPort(profile, pid, since) {
  const file = path.join(profile, "EBWebView", "DevToolsActivePort");
  const until = Date.now() + 60 * 1000;
  while (Date.now() < until) {
    try {
      if (statSync(file).mtimeMs >= since - 2000) {
        const n = Number(readFileSync(file, "utf8").split(/\r?\n/)[0]);
        if (Number.isInteger(n) && n > 0) return n;
      }
    } catch {
      // not written yet
    }
    try {
      process.kill(pid, 0);
    } catch {
      return null;
    }
    await sleep(100);
  }
  return null;
}

// A DevTools port the caller chose: wait up to ten seconds for it to come free (see launchIde).
async function waitForPort(port) {
  const waitFrom = Date.now();
  for (;;) {
    const code = await portTaken(port);
    if (!code) break;
    if (Date.now() - waitFrom > 10 * 1000) {
      const holder = portListeners(port);
      throw new Error(
        holder
          ? `DevTools port ${port} is in use: ${holder} listens on it. Another IDE has it, perhaps ` +
              "one another session started, and this one could be mistaken for it. Pass a different --port."
          : `DevTools port ${port} cannot be bound (${code}), though nothing listens on it: Windows ` +
              "may have reserved it (netsh int ipv4 show excludedportrange protocol=tcp). Pass a " +
              "different --port.",
      );
    }
    await sleep(100);
  }
}

/**
 * One argument as it goes into a Windows command line, quoted the way the C
 * runtime reads it back (and Node writes it): an argument with a space, a tab or
 * a quote, or an empty one, is wrapped in quotes; the backslashes before a quote,
 * and at the end of a wrapped argument, are doubled. `C:\out\` stays `C:\out\`,
 * and `C:\my out\` becomes `"C:\my out\\"`, which is what keeps the closing quote
 * from being escaped.
 */
export function quoteArg(a) {
  if (a !== "" && !/[\s"]/.test(a)) return a;
  return `"${a.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, "$1$1")}"`;
}

/**
 * Start a program on a private desktop, inside a kill-on-close job, through
 * lib/tb_windows.py. launchIde starts the IDE this way, and tbrun's --exe the
 * probe's exe, so that neither can show a window on the user's desktop.
 *
 * @param {object} o
 * @param {string} o.exe      the program, a Windows path
 * @param {string} [o.arg]    its one argument; none when empty
 * @param {string} [o.desktop]  the private desktop, from a slot the caller holds (leaseSlot).
 *                            Without one the program gets a slot of its own, held for as
 *                            long as the program runs; the result's `desktop` names it, for
 *                            desktopWindows and captureWindow. Never a name made up here:
 *                            every desktop comes from the broker
 * @param {string} [o.tag]    what a slot of its own is for, shown by `tbbroker status`
 * @param {boolean} [o.job]   false for no job, for a program that is to outlive
 *                            this Node process
 * @param {object} o.env      its whole environment
 * @param {string[]} [o.args] more arguments, after `arg`, for a program that takes
 *                            several; quoted as the C runtime reads them
 * @param {string} [o.cwd]    its working folder; the program's own folder when left out
 * @param {string} [o.stdout] a file path: the program's standard output goes there
 * @param {string} [o.stderr] the same for standard error. With either, the program's
 *                            standard input is the null device, and an output left
 *                            out goes to the null device
 * @param {"close"} [o.dialogs] look for dialog boxes the program (or anything in its
 *                            job) opens on the desktop, record each, and close it
 *                            by pressing OK, so that the program can go on
 * @param {boolean} [o.held]  the caller holds the starts (holdStarts) itself, so this one
 *                            does not wait for them
 * @returns {Promise<{pid: number, launcher: import("node:child_process").ChildProcess, desktop: string, exited: Promise<number | null>, finished: Promise<{code: number | null, dialogs: {title: string, text: string}[]}>}>}
 *   `exited` settles with the program's exit code when it ends, or null when
 *   the launcher ended without one -- killed, or failed. `finished` settles at
 *   the same time with that code and the dialogs recorded, in the order they
 *   opened (empty without `dialogs`). Throws, with the launcher's error, when
 *   the program did not start.
 */
export async function launchOnDesktop({ exe, desktop, tag, job = true, ...rest }) {
  const own = desktop ? null : await leaseSlot({ tag: tag ?? path.basename(exe) });
  let run;
  try {
    run = await startOnDesktop({ exe, desktop: desktop ?? own.desktop, job, ...rest });
  } catch (e) {
    await own?.release();
    throw e;
  }
  // The slot goes with whichever lives as long as the program: the launcher, which holds
  // its job, or the program itself when it has none.
  await own?.handTo(job ? run.launcher.pid : run.pid);
  return run;
}

const WINDOWS_PY = path.join(path.dirname(fileURLToPath(import.meta.url)), "tb_windows.py");

// The Python that runs it, $PYTHON or the one on the PATH, as the program itself: `python` can be a
// stub that starts the real one and waits for it, which costs a start and puts a process between a
// launcher and whoever ends it. Asked once.
let python = null;
function pythonExe() {
  python ??= new Promise((resolve, reject) => {
    const ask = "import sys; print(getattr(sys, '_base_executable', None) or sys.executable)";
    const named = process.env.PYTHON || "python";
    execFile(named, ["-I", "-X", "utf8", "-c", ask], { encoding: "utf8", windowsHide: true }, (e, out) => {
      if (out?.trim()) return resolve(out.trim());
      python = null;
      reject(new Error(`Python 3 is needed, as python on the PATH or named by $PYTHON: ${e?.message.trim() ?? named}`));
    });
  });
  return python;
}

/**
 * The session's system colours that differ from the ones saved in the user's profile
 * (HKCU\Control Panel\Colors), which Windows loads at sign-in and loads again at times (a wake from
 * sleep): a program can set the session's without saving them, and a program's window drawn then
 * shows them (a menu's highlight). With `putBack`, the saved ones are set again, for the session
 * only. Answers `{differed: [{name, now, saved}], putBack}`, each colour `[r, g, b]`.
 */
export async function sessionColors({ putBack = false } = {}) {
  const exe = await pythonExe();
  return new Promise((resolve, reject) => {
    execFile(
      exe,
      ["-I", "-S", WINDOWS_PY, "syscolors", putBack ? "1" : "0"],
      { encoding: "utf8", windowsHide: true },
      (e, out, err) => {
        if (e) return reject(new Error(`the system colours could not be read: ${err?.trim() || e.message}`));
        resolve(JSON.parse(out));
      },
    );
  });
}

// Starts held back while an IDE started through the pipe launcher waits to be connected to.
// Node's spawn is synchronous, and creating a process under load stood a process still for
// 10.7 s (2026-12-24). The launcher gives its client 20 s to connect, so another start's spawn
// in that window could end the IDE's start. holdStarts() waits for the starts held before it,
// then answers the function that lets the next one go; every start through startOnDesktop
// waits for the holds made before it, except one that holds them itself (`held`).
let starts = Promise.resolve();
export function holdStarts() {
  let release;
  const mine = new Promise((resolve) => {
    release = resolve;
  });
  const before = starts;
  starts = before.then(() => mine);
  return before.then(() => release);
}

async function startOnDesktop({ exe, arg = "", args, desktop, job, env, cwd, stdout, stderr, dialogs, held }) {
  if (!held) await starts;
  const spec = { exe, arg, args: args?.length ? args.map(quoteArg).join(" ") : "", desktop, job: !!job };
  Object.assign(spec, { cwd: cwd || null, stdout: stdout || null, stderr: stderr || null, dialogs: dialogs || null });
  const launcher = spawn(await pythonExe(), ["-I", "-S", WINDOWS_PY, "launch", JSON.stringify(spec)], {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
    env,
  });
  let err = "",
    out = "";
  launcher.stderr.on("data", (d) => {
    err += d;
  });
  launcher.stdout.on("data", (d) => {
    out += d;
  });
  // "close" rather than "exit": the exit line can still be in the pipe at "exit".
  const ended = new Promise((res) => launcher.on("close", res));
  const pid = await new Promise((res) => {
    launcher.stdout.on("data", () => {
      const m = /^\s*(\d+)\s*$/m.exec(out);
      if (m) res(Number(m[1]));
    });
    ended.then(() => res(null));
  });
  if (!pid) throw new Error(err.trim());
  const finished = ended.then(() => {
    const m = /^exit (-?\d+)\s*$/m.exec(out);
    const found = [];
    for (const d of out.matchAll(/^dialog ([A-Za-z0-9+/=]+)\s*$/gm)) {
      try {
        const { title, text } = JSON.parse(Buffer.from(d[1], "base64").toString("utf8"));
        found.push({ title: String(title ?? ""), text: String(text ?? "") });
      } catch {
        // a line the launcher did not finish writing
      }
    }
    return { code: m ? Number(m[1]) : null, dialogs: found };
  });
  const exited = finished.then((f) => f.code);
  return { pid, launcher, desktop, exited, finished };
}

// scripts/lib/tb_windows.py, which answers requests about the windows of private desktops: one for
// this process, started at the first request, since a start takes 0.2 s and a request a few
// milliseconds. It ends when this process does, whose end of its standard input closes then, and
// it keeps this process alive only while a request waits. One that ends early fails what waits,
// and the next request starts another.
let windowServer = null;

function startWindowServer(exe) {
  const helper = spawn(exe, ["-I", "-S", WINDOWS_PY], {
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });
  const server = { waiting: new Map(), serial: 0, request: null };
  const parts = [helper, helper.stdin, helper.stdout, helper.stderr];
  const hold = () => {
    for (const p of parts) server.waiting.size ? p.ref() : p.unref();
  };
  let out = "",
    err = "";
  const ended = (why) => {
    if (windowServer === server) windowServer = null;
    for (const { reject } of server.waiting.values()) reject(new Error(why));
    server.waiting.clear();
  };
  helper.stdout.setEncoding("utf8");
  helper.stdout.on("data", (d) => {
    out += d;
    for (let at = out.indexOf("\n"); at >= 0; at = out.indexOf("\n")) {
      const [id, how, ...rest] = out.slice(0, at).split("\t");
      out = out.slice(at + 1);
      const asked = server.waiting.get(Number(id));
      if (!asked) continue;
      server.waiting.delete(Number(id));
      try {
        const answer = JSON.parse(rest.join("\t"));
        if (how === "ok") asked.resolve(answer);
        else asked.reject(new Error(answer));
      } catch (e) {
        asked.reject(new Error(`no JSON in the answer: ${e.message}`));
      }
    }
    hold();
  });
  helper.stderr.on("data", (d) => {
    err += d;
  });
  // a write to a server that has ended: "close" says why
  helper.stdin.on("error", () => {});
  helper.on("error", (e) => ended(e.message));
  helper.on("close", (code) => ended(err.trim() || `the window helper ended with exit code ${code}`));
  server.request = (fields) =>
    new Promise((resolve, reject) => {
      const id = ++server.serial;
      server.waiting.set(id, { resolve, reject });
      hold();
      helper.stdin.write(`${[id, ...fields].join("\t")}\n`);
    });
  return server;
}

// One request about the windows of `desktop`: the answer's JSON, or its error thrown.
async function onDesktopWindows(desktop, ...fields) {
  const exe = await pythonExe();
  windowServer ??= startWindowServer(exe);
  try {
    return await windowServer.request([desktop, ...fields]);
  } catch (e) {
    throw new Error(`the windows of desktop ${desktop}: ${e.message}`);
  }
}

/**
 * The windows on a private desktop that launchOnDesktop or launchIde started a program on (the
 * `desktop` each returns) while the program runs: every top-level window, and with `children`
 * the child windows of each visible one, as tb_windows.py describes them. A desktop is leased
 * to one run at a time, so every window on it is the program's or a process it started.
 *
 * @param {string} desktop
 * @param {object} [o]
 * @param {boolean} [o.children]
 * @returns {Promise<{hwnd: number, depth: number, class: string, title: string, pid: number, exe: string, visible: boolean, style: number, exStyle: number, owner: number, dpi: number, rect: number[]}[]>}
 *   `rect` is [left, top, right, bottom] in physical pixels; `depth` 1 for a child
 */
export function desktopWindows(desktop, { children = false } = {}) {
  return onDesktopWindows(desktop, "list", children ? 1 : 0);
}

/**
 * A picture of one window on a private desktop, written as a PNG file: PrintWindow, which
 * draws a window whether or not its desktop is the one on screen, with PW_RENDERFULLCONTENT
 * by default (`flags` 2), the only way it holds what a WebView2 draws. Its frame is as the
 * system draws it and its size the window's in physical pixels, at the desktop's DPI.
 *
 * The picture is not a page's, so the visible-text check of shoot_docs does not cover it:
 * `texts` holds the window's title and its child windows' texts, which the caller searches
 * for the Windows user name. Text a window draws itself (a WebView2's page, an owner-drawn
 * control) is not among them.
 *
 * @param {string} desktop
 * @param {number} hwnd   from desktopWindows
 * @param {string} file   the PNG file to write
 * @param {object} [o]
 * The picture includes the invisible resize borders of a Windows 10 frame: `frame` is the
 * visible frame in it (DWMWA_EXTENDED_FRAME_BOUNDS) and `client` the client area, each
 * [left, top, right, bottom] in the picture's pixels. With PW_CLIENTONLY (1) the client area
 * is drawn at the picture's top left. `layered` is a layered window's [colour key as a
 * COLORREF, alpha, LWA_ flags], else null: PW_RENDERFULLCONTENT draws the key colour's pixels
 * black and every pixel opaque, and flags 1 draws them in the key colour. `active` says whether
 * its caption is drawn as the active window's (WS_ACTIVECAPTION). `carets` is where the text
 * caret of the window's thread is, when it is in the window: a list of [left, top, right,
 * bottom] in the picture's pixels, empty for none. The caret blinks, so the picture has it on or
 * off by chance (an automatic allowance of shoot_docs, owner 2026-12-21).
 *
 * @param {number} [o.flags]  PrintWindow's flags (default 2)
 * @returns {Promise<{width: number, height: number, dpi: number, frame: number[], client: number[], layered: number[] | null, active: boolean, texts: string[], carets: number[][]}>}
 */
export function captureWindow(desktop, hwnd, file, { flags = 2, active = false } = {}) {
  return onDesktopWindows(desktop, "capture", hwnd, flags, active ? 1 : 0, path.resolve(file));
}

/**
 * Posts a message to a window on a private desktop (PostMessage). A key pressed on a desktop
 * that is not on screen reaches no window, so this is how a window's own menu is opened there:
 * WM_SYSCOMMAND (0x112) with SC_KEYMENU (0xF100) and a letter as lParam, as Alt and the letter
 * do. The menu is then a top-level window of class #32768 on the desktop.
 *
 * @param {string} desktop
 * @param {number} hwnd   from desktopWindows
 * @param {number} msg
 * @param {number} [wParam]
 * @param {number} [lParam]
 * @returns {Promise<{posted: true}>}
 */
export function postWindowMessage(desktop, hwnd, msg, wParam = 0, lParam = 0) {
  return onDesktopWindows(desktop, "post", hwnd, msg, wParam, lParam);
}

/**
 * Has a window on a private desktop and its children draw themselves again (RedrawWindow), once
 * they have handled what was posted to them: a changed state that a control does not draw by itself
 * is then in the next capture.
 *
 * @param {string} desktop
 * @param {number} hwnd   from desktopWindows
 * @returns {Promise<{redrawn: true}>}
 */
export function redrawWindow(desktop, hwnd) {
  return onDesktopWindows(desktop, "redraw", hwnd);
}

/**
 * Makes a window on a private desktop the active window there, as a click on it does: a
 * program started on a desktop that is not on screen can be left with its caption drawn
 * inactive. Its thread's input is attached to the caller's for SetForegroundWindow,
 * SetActiveWindow and SetFocus.
 *
 * @param {string} desktop
 * @param {number} hwnd   from desktopWindows
 * @returns {Promise<{active: boolean}>}  whether its caption is then drawn active
 */
export function activateWindow(desktop, hwnd) {
  return onDesktopWindows(desktop, "activate", hwnd);
}

/**
 * What the thread of a window on a private desktop is doing, for a failure to say: its GUI
 * state (GetGUIThreadInfo; `flags` 4 is a menu's loop), whether the window is enabled and taken
 * for hung, and whether the thread answers a message within 2 s. Changes nothing.
 *
 * @param {string} desktop
 * @param {number} hwnd   from desktopWindows
 * @returns {Promise<{gui: {flags: number, active: number, focus: number, capture: number,
 *   menuOwner: number} | null, enabled: boolean, hung: boolean, answered: boolean, answerMs: number}>}
 */
export function windowThreadState(desktop, hwnd) {
  return onDesktopWindows(desktop, "state", hwnd);
}

/**
 * What a tool prints under --keep: the kept IDE's pid, and the commands that end
 * it with every process it started (/T takes the compiler and the rest of its
 * tree), in each shell's spelling; Git Bash would read /PID as a path.
 */
export function keptIdeLines(pid) {
  return [
    `ide-pid: ${pid}`,
    "to end the IDE and every process it started:",
    `  cmd or PowerShell:  taskkill /PID ${pid} /T /F`,
    `  Git Bash:           taskkill //PID ${pid} //T //F`,
  ];
}

/**
 * End an IDE started by launchIde, and the launcher holding its desktop, and
 * wait until the IDE's process is gone.
 *
 * The wait is for whatever runs next. The IDE writes its project state to the
 * registry while it runs, and taskkill only asks for the
 * end of a process: tidying the registry before the process has actually gone
 * could lose to one last write. It is normally over in well under a second,
 * and it gives up after five.
 *
 * Once the process is gone its temp folder and WebView2 profile are removed
 * (`ide.folders`, which launchIde made): without that every run left both under
 * %TEMP%, 28 MB of profile for each IDE. A process still alive keeps
 * its folders, since they are in use. A folder that cannot be removed is
 * reported on stderr and left; launchIde empties it when the slot is next used.
 */
export function shutdownIde(ide) {
  if (!ide) return;
  killTree(ide.pid);
  ide.hook?.stop();
  // The launcher holds the private desktop open and the only handle to the
  // IDE's job. It exits once the IDE does, but do not wait on that: killing it
  // closes the job, which ends anything the tree kill missed.
  try {
    ide.launcher?.kill();
  } catch {
    /* already gone */
  }
  if (!waitForExit(ide.pid, 5000)) return;
  for (const dir of ide.folders ?? []) {
    try {
      removeTree(dir);
    } catch (e) {
      console.error(`could not remove ${dir}: ${e.code ?? e.message}`);
    }
  }
}

/**
 * shutdownIde without blocking the event loop, for a caller that ends an IDE
 * while other work is going on in the same process. shutdownIde's `taskkill` and
 * its wait each hold the process still, up to five seconds for the wait, and
 * with four builds at once that is four lanes' CDP timers running out while
 * their answers sit unread in a socket. The sync version stays for the paths
 * that end in process.exit(), where nothing else is waiting.
 */
export async function shutdownIdeAsync(ide) {
  if (!ide) return;
  await new Promise((resolve) => {
    execFile("taskkill", ["/PID", String(ide.pid), "/T", "/F"], { windowsHide: true }, () => resolve());
  });
  ide.hook?.stop();
  try {
    ide.launcher?.kill();
  } catch {
    /* already gone */
  }
  const until = Date.now() + 5000;
  for (;;) {
    try {
      process.kill(ide.pid, 0);
    } catch {
      break;
    }
    if (Date.now() >= until) return;
    await sleep(100);
  }
  // The folders go as shutdownIde's do, with its own reasons.
  await Promise.all(
    (ide.folders ?? []).map((dir) =>
      removeTreeAsync(dir).catch((e) => {
        console.error(`could not remove ${dir}: ${e.code ?? e.message}`);
      }),
    ),
  );
}

/**
 * Block until a process has exited, or the time runs out.
 *
 * Synchronous on purpose: shutdown runs on paths that end in process.exit().
 *
 * @returns {boolean} true if the process is gone
 */
export function waitForExit(pid, timeoutMs) {
  const until = Date.now() + timeoutMs;
  const cell = new Int32Array(new SharedArrayBuffer(4));
  while (Date.now() < until) {
    // Signal 0 tests whether the process exists; it throws once it does not.
    try {
      process.kill(pid, 0);
    } catch {
      return true;
    }
    Atomics.wait(cell, 0, 0, 100);
  }
  return false;
}

/**
 * Attach to the IDE's page once its DevTools port answers; null if it never does.
 *
 * The connection records and dismisses every javascript dialog the page opens,
 * in `c.dialogs` as `{type, message, at}`. The IDE calls `alert()` from 37
 * places in BETA 1010 (main.js and main2.js), and never `confirm()` or `prompt()`. An alert blocks the
 * page until it is answered, which on a private desktop nobody can do: every
 * later call on the connection would time out. An alert is accepted, since it has only the
 * one button; a confirm or a prompt, which only an add-in could open, is
 * cancelled. CDP reports dialogs only once `Page.enable` has been sent, and
 * until this function sent it, `tbbuild`'s list of dialogs could never fill.
 *
 * **A dialog that opened before this attached cannot be answered.** Measured:
 * `Page.enable` got no answer while it was open, the new connection was told
 * of no dialog, and `Page.handleJavaScriptDialog` replied "No dialog is
 * showing" while the page stayed blocked. The IDE's own candidates are its
 * "IDE startup failure" alert and "Bad command line syntax.", which
 * launchIde's single argument never provokes. Such a page is marked
 * `c.pageBlocked`, and waitForCompile passes that on, so the failure names the
 * likely cause; `--show` puts the dialog where a person can read it.
 *
 * `c.wire` follows the page's compiles from its own traffic, through CDP's
 * Network domain (tb-wire.mjs), so that waitForCompile can tell when a compile
 * has ended without waiting for the status bar to stay still. A page that did
 * not answer `Page.enable` would not answer `Network.enable` either, and it
 * gets none.
 */
export async function attachIde(port, { timeout = 60 * 1000 } = {}) {
  // launchIde's port is null when the IDE never opened one.
  if (!port) return null;
  for (const until = Date.now() + timeout; Date.now() < until; ) {
    let c;
    try {
      c = await attach(port);
    } catch {
      // still starting
      await sleep(100);
      continue;
    }
    c.dialogs = [];
    c.pageBlocked = false;
    const hook = defaultsHooks.get(port);
    await listen(c, "Page.javascriptDialogOpening", ({ type, message }) => {
      c.dialogs.push({ type, message, at: Date.now() });
      c.send("Page.handleJavaScriptDialog", { accept: type === "alert" || type === "beforeunload" }).catch(() => {
        /* already answered, or the page is gone */
      });
    });
    try {
      await c.send("Page.enable");
    } catch {
      c.pageBlocked = true;
    }
    // A blocked page answers nothing, the hook's marker included.
    if (hook && !c.pageBlocked) await checkDefaults(c, hook);
    c.wire = null;
    if (!c.pageBlocked) {
      const wire = watchCompiles(c);
      try {
        await c.send("Network.enable");
        c.wire = wire;
      } catch {
        /* waitForCompile falls back to the status bar alone */
      }
    }
    return c;
  }
  return null;
}

// Whether something already listens on a loopback port. A DevTools server
// binds 127.0.0.1, so binding it ourselves for a moment is the test. Resolves
// to the bind's error code, or null when the port is free: a port Windows has
// reserved refuses the bind with EACCES though nothing listens on it.
export const portTaken = (port) =>
  new Promise((resolve) => {
    const s = net.createServer();
    s.once("error", (e) => resolve(e.code ?? "an error"));
    s.once("listening", () => s.close(() => resolve(null)));
    s.listen(port, "127.0.0.1");
  });

// The processes listening on a port launchIde was refused, for its message,
// as netstat and tasklist name them: "pid 1234 (name.exe)". Null when none
// does. When netstat itself fails, that is said instead.
function portListeners(port) {
  const opts = { encoding: "utf8", windowsHide: true, timeout: 10 * 1000 };
  let pids;
  try {
    pids = [
      ...new Set(
        execFileSync("netstat", ["-ano", "-p", "TCP"], opts)
          .split(/\r?\n/)
          .map((l) => l.trim().split(/\s+/))
          .filter((f) => f[3] === "LISTENING" && f[1]?.endsWith(`:${port}`))
          .map((f) => f[4]),
      ),
    ];
  } catch (e) {
    return `a process netstat could not name (${e.code ?? e.message.split("\n")[0]})`;
  }
  if (!pids.length) return null;
  return pids
    .map((pid) => {
      try {
        const row = execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], opts).trim();
        const image = /^"([^"]+)"/.exec(row)?.[1];
        return image ? `pid ${pid} (${image})` : `pid ${pid}`;
      } catch {
        return `pid ${pid}`;
      }
    })
    .join(" and ");
}

// Counts and rows are read in ONE evaluate. Read separately they raced: a run
// reported two diagnostics beside a zero error count, because the background
// compile finished between the two calls.
//
// `crash` reads the DEBUG CONSOLE, and it is not an extra: the status-bar watch
// in waitForCompile MISSES a compiler crash, which is the worst failure the
// harness has, because a crashed compile reports zero of everything and exits 0.
// Measured on a 275-file project -- twice, reproducibly -- against quarters of
// the same project that reported 129, 0, 294 and 448 errors. The IDE writes
// "NATIVE EXCEPTION: ACCESS_VIOLATION" and "restarting from MEMORY" to the
// console, restarts the compiler three times, and then leaves the status at
// OPERATIONAL with the counters at zero, which is byte-identical to a clean
// build. The status does flap to UNAVAILABLE on the way, but the whole
// crash-restart cycle takes about 1.3 s and the loop samples at 1 Hz, so
// `drops` never reaches its threshold. The console is the only record that
// cannot be missed by sampling: nothing removes an entry from it.
const CRASH_JS = `(() => {
    if (typeof debugConsoleContent === "undefined" || !debugConsoleContent ||
        !debugConsoleContent.dataNodes) return null;
    let n = 0; const files = [];
    for (const entry of debugConsoleContent.dataNodes) {
      if (entry.indexOf("NATIVE EXCEPTION") >= 0) n++;
      const m = /ParsingFileStart, ([^<\\s]+)/.exec(entry);
      if (m && files.indexOf(m[1]) < 0) files.push(m[1]);
    }
    return n ? { n: n, files: files } : null;
  })()`;

const BUILD_STATE_JS = `JSON.stringify({
  st: document.getElementById("compilerStatus")?.textContent ?? "",
  e: document.getElementById("errorCount")?.textContent ?? "",
  w: document.getElementById("warningCount")?.textContent ?? "",
  h: document.getElementById("hintCount")?.textContent ?? "",
  i: document.getElementById("infoCount")?.textContent ?? "",
  p: typeof projectFilePath !== "undefined" ? projectFilePath : null,
  // Safe Mode: the IDE sets the build box to nocompile itself after four
  // compiler restarts in a minute, and the compiler it then starts compiles
  // nothing, so the status and the counts stand still as a settled compile does.
  safe: typeof buildConfigSelector !== "undefined" && !!buildConfigSelector &&
    buildConfigSelector.value === "nocompile",
  // The files waitForCompile waits for c.wire to see: every .twin file outside
  // References (1) and Packages (7). A package the compiler loaded from its
  // cache publishes once, at load, so its files cannot be waited for; one a
  // compile reaches (Generics' Tuple.twin) may publish again in it.
  src: (() => {
    if (typeof fs === "undefined" || !fs || !fs.tree || !fs.tree.rootFolder) return null;
    const root = fs.tree.rootFolder;
    if (!root.entries || !Object.keys(root.entries).length) return null;
    const out = [];
    root.enumerateContent(true, (n) => {
      if (n.isFolder) return n.specialItemId === 1 || n.specialItemId === 7 ? -2 : true;
      if (String(n.name).toLowerCase().endsWith(".twin")) out.push("twinbasic:" + n.getFullPath());
      return true;
    });
    return out;
  })(),
  crash: ${CRASH_JS},
  rows: (() => {
    const out = [];
    if (typeof problemsPanel === "undefined" || !problemsPanel) return out;
    const d = problemsPanel.tree.view.data;
    if (typeof PROBLEMSPANEL_CUSTOMPROPERTY_TYPE === "undefined") {
      // Older/newer IDE without the constants: fall back to the IDE's own
      // helper, with its "errors only" flag OFF so warnings still appear.
      let t = 1;
      while (true) {
        t = d.getNextVisibleNode2(t, false, true);
        if (!t) break;
        const n = generateCopyPasteTextForProblem(d.generateNodeInfo(t), false);
        if (n) out.push(n);
      }
      return out;
    }
    // The panel hides hints and info by default (hideGroup3/hideGroup4 are
    // true), so they are not in the walk at all. Clear all four, walk, and put
    // them back -- this whole function is one synchronous evaluate, so the IDE
    // never renders the intermediate state.
    const saved = [d.hideGroup1, d.hideGroup2, d.hideGroup3, d.hideGroup4];
    d.hideGroup1 = d.hideGroup2 = d.hideGroup3 = d.hideGroup4 = false;
    try {
      // LSP DiagnosticSeverity: 1 Error, 2 Warning, 3 Information, 4 Hint --
      // which is what the compiler's language socket speaks. 3 and 4 are the
      // opposite way round from the status bar's hint-then-info column order,
      // and guessing from that order got them backwards. No backticks in any
      // comment here: this block is inside a template literal, and one
      // truncates the whole evaluate string. Measured by forcing
      // TB0013 into project.warnings.hints (status bar "2 hint(s)", severity 4)
      // and then into .info (status bar "2 info", severity 3).
      const LABEL = { 1: "{ERROR}", 2: "{WARNING}", 3: "{INFO}", 4: "{HINT}" };
      let t = 1;
      while (true) {
        t = d.getNextVisibleNode2(t, false, true);
        if (!t) break;
        const o = d.generateNodeInfo(t);
        if (!o) continue;
        // Type 0 is the per-file header row, which carries no diagnostic.
        if (o.getCustomData(PROBLEMSPANEL_CUSTOMPROPERTY_TYPE)
            !== PROBLEMSPANEL_CUSTOMPROPERTY_TYPE1_DIAGNOSTIC) continue;
        const url = o.getParentNodeInfo
          ? (o.getParentNodeInfo() || {}).getCustomData(
              PROBLEMSPANEL_CUSTOMPROPERTY_TYPE0_FILEHEADER_URL) : "";
        const sev = o.getCustomData(PROBLEMSPANEL_CUSTOMPROPERTY_TYPE1_DIAGNOSTIC_SEVERITY);
        const ln = o.getCustomData(PROBLEMSPANEL_CUSTOMPROPERTY_TYPE1_DIAGNOSTIC_LINENUM);
        const ch = o.getCustomData(PROBLEMSPANEL_CUSTOMPROPERTY_TYPE1_DIAGNOSTIC_CHARNUM);
        out.push((LABEL[sev] || ("{SEVERITY" + sev + "}")) + " " + (url || "") +
          " [" + (ln + 1) + "," + (ch + 1) + "]: " + o.getCaption());
      }
    } finally {
      d.hideGroup1 = saved[0]; d.hideGroup2 = saved[1];
      d.hideGroup3 = saved[2]; d.hideGroup4 = saved[3];
    }
    return out;
  })() })`;

/** One sample of the status bar, the diagnostics and the crash record, as a JSON string. */
export const readBuildState = (c, o) => c.evaluate(BUILD_STATE_JS, o);

/**
 * Whether the compiler has crashed since the DEBUG CONSOLE was last cleared:
 * null, or `{ n, files }` --- how many "NATIVE EXCEPTION" entries, and the files
 * the thread dumps name as being parsed. An add-in runs inside the compiler's
 * process, so a crash ends whatever it was doing, and a scenario that saw one
 * has not tested what it meant to.
 */
export const readCrash = (c) => c.evaluate(CRASH_JS);

/**
 * Wait for a crash record to name the file being parsed, and return it as it
 * then stands: named, or as it was if no name came within `timeout` ms.
 *
 * The IDE's FIRST exception entry carries no thread dump, and the dump is what
 * names the file. Only a compiler started in TRACE-MODE writes one, and the
 * IDE switches that on in answer to the first exception, so the name arrives
 * with the SECOND crash, once the restarted compiler reaches the same file.
 * Reporting the crash without that name is a correct result nobody can act on.
 *
 * Poll, not a fixed sleep. Against the crash fixture the second crash came 1.6
 * to 1.9 s after the first on an idle machine, but up to 3.0 s with four IDEs
 * compiling at once, as check_examples runs them; replayed over those runs,
 * one re-read after a fixed 2 s missed the name 31% of the time. Five seconds
 * covers the slowest one measured with 2 s to spare.
 *
 * @param {object} c                  a tb-cdp connection
 * @param {{n: number, files: string[]}} crash  a record readCrash returned
 */
export async function awaitCrashName(c, crash, { timeout = 5000 } = {}) {
  const until = Date.now() + timeout;
  while (!crash.files?.length && Date.now() < until) {
    await sleep(250);
    try {
      crash = (await readCrash(c)) ?? crash;
    } catch {
      /* keep what we have */
    }
  }
  return crash;
}

// How long a compile that the wire saw end must stay the latest one before
// waitForCompile believes it. Every keystroke starts a compile a few ms after
// it, so a wait that begins just after an edit could otherwise take the compile
// before the edit's for the answer.
const EARLY_QUIET_MS = 300;

// The status bar's column of each problems-panel label, in the order of the
// counts the wire keeps (errors, warnings, hints, infos).
const ROW_LABEL_COLUMN = { "{ERROR}": 0, "{WARNING}": 1, "{HINT}": 2, "{INFO}": 3 };

/**
 * The panel rows that are not in a file the wire waits for. `src` in
 * BUILD_STATE_JS leaves out References and Packages, whose files may never
 * publish in a given compile (a package loaded from the compiler's cache
 * publishes once, at load), yet the panel and the status bar count what an
 * embedded package has wrong with itself. The wire counts only the files of
 * `src` (tb-wire.mjs, check), and those rows are the difference, whether or
 * not the compile also published the package file again.
 *
 * A row that does not read as `{LABEL} <path> [line,col]: text`, or whose label
 * is unknown, is not counted here: the sample then has a row more than the
 * wire's total explains, and does not agree. So does a row of a listed file
 * whose path was read differently.
 *
 * @param {string[]} rows  the sample's rows (readBuildState)
 * @param {string[]} src   the files the wire reports on, as `twinbasic:<path>`
 * @returns {{n: number, counts: number[]}}
 */
export function unlistedRows(rows, src) {
  const listed = new Set(src.map((u) => u.replace(/^twinbasic:/, "").toLowerCase()));
  const counts = [0, 0, 0, 0];
  let n = 0;
  for (const r of rows) {
    const m = /^(\{[A-Z]+\}) (.*?) \[\d+,\d+\]: /.exec(r);
    if (!m || !(m[1] in ROW_LABEL_COLUMN) || listed.has(m[2].toLowerCase())) continue;
    counts[ROW_LABEL_COLUMN[m[1]]]++;
    n++;
  }
  return { n, counts };
}

/**
 * Wait for the project to open and its compile to settle.
 *
 * twinBASIC runs the compiler in the same process as user code, so a project
 * can take it down; the IDE then restarts it, three times, before giving up.
 * Watching the status leave OPERATIONAL after it has reached it turns that
 * from a silent two-minute wait into a reported result -- but only when the
 * sampling happens to catch it, which is why BUILD_STATE_JS reads the console
 * too, and that is what actually decides a crash.
 *
 * The wait ends when the sample has stood still for five seconds, or sooner
 * when `c.wire` has seen the compile end and the sample agrees with it: the
 * same counts, and a row for each. The rows of files the wire does not wait
 * for, an embedded package's own errors, are added to the wire's counts
 * (unlistedRows), and the sample must then stand unchanged for the quiet
 * period as well, since nothing else vouches that they have all arrived. The
 * quiet period runs from when the agreeing sample was read, not asked for, and
 * a later publish of the compile, of any file, starts it again. A
 * compile the wire had already seen end when the wait began does not count. A wait that follows an action --- an
 * Apply, an edit --- could otherwise begin before the action's compile and
 * take the one before it, so it waits for a newer compile, or for the sample
 * to stand still.
 *
 * @param {object} c                  a tb-cdp connection
 * @param {object} o
 * @param {string} o.project          the project the IDE was started on. It is
 *   resolved before comparing, because the IDE echoes the resolved path it was
 *   given: compared as typed, a relative path never matched, and the IDE was
 *   never reported open.
 * @param {number} [o.timeout]        milliseconds for the compile phase, from the
 *   project reported open to the compile settled (default: test/harness.json's
 *   `compile`, or TB_COMPILE_TIMEOUT). The wait for the project to be reported
 *   open, from the call, is the file's `projectOpen`, which has no override.
 * @param {number} [o.recordMs]       milliseconds to follow the IDE after a limit
 *   ended the wait, for `record` (default: tb-wait-record.mjs's)
 * @param {object} [o.since]          `c.wire.mark()` taken before the action whose compile
 *   is waited for, in place of the mark the wait takes as it begins. After a restart of the
 *   compiler, awaitNewCompiler sees the new pid up to 250 ms late, and the new compiler's
 *   compile of a small project can have ended by then: marked as the wait began, that compile
 *   did not count, and the wait stood still for five seconds (troubleshooting's restarts
 *   through a launcher's pipe, every time, 2026-12-21)
 * @returns {Promise<{loaded: boolean, crash: object | null, safe: boolean, drops: number,
 *                    last: string | null, blocked: boolean, early: boolean,
 *                    timedOut: "projectOpen" | "compile" | null, limitMs: number,
 *                    record: object | null}>}
 *   `safe` is true when the IDE had fallen into Safe Mode; `last` is the final sample, as the JSON string readBuildState returned;
 *   `blocked` is attachIde's `pageBlocked`; `early` is true when `c.wire` saw
 *   the compile end and the sample agreed with it, and false when the sample
 *   stood still for five seconds instead; `timedOut` names the phase whose
 *   limit ended the wait, and `limitMs` is that limit; `record` is then what the
 *   IDE was doing and whether it finished afterwards (recordFailedWait in
 *   tb-wait-record.mjs), which compileOutcome prints and which changes no verdict
 */
export async function waitForCompile(c, { project, timeout = timeoutMs("compile"), recordMs, since }) {
  const want = normPath(path.resolve(project));
  const openLimit = timeoutMs("projectOpen");
  const t0 = Date.now();
  const wire = c.wire ?? null;
  const before = wire ? (since ?? wire.mark()) : undefined;
  let last = null,
    stableSince = 0,
    loaded = false,
    seenUp = false,
    drops = 0,
    crash = null,
    safe = false,
    agreed = null,
    early = false,
    check = null;
  // For tb-timings.mjs only: when the project was reported open, and why the wait ended.
  let loadedAt = null,
    ended = "timeout";
  // For the record of a wait that met its limit.
  const samples = { read: 0, failed: 0, slowestMs: 0, last: null, lastAt: null };
  timingProject(c, path.resolve(project));
  // Samples come once a second, as they always have, and only those count a
  // drop of the status: a sample taken early, because the wire saw a compile
  // end, could otherwise count one flap twice. Standing still is measured in
  // time, not in samples, for the same reason.
  let due = t0 + 1000;
  let next = due;
  // The phase's deadline: projectOpen from the call until the project is
  // reported open, then compile from that moment.
  const deadline = () => (loadedAt === null ? t0 + openLimit : loadedAt + timeout);
  while (Date.now() < deadline()) {
    const ms = Math.max(0, Math.min(next, deadline()) - Date.now());
    await (wire ? wire.changed(ms) : sleep(ms));
    const asked = Date.now();
    const scheduled = asked >= due;
    if (scheduled) due = asked + 1000;
    next = due;
    let s;
    try {
      s = await readBuildState(c);
    } catch {
      samples.failed++;
      samples.slowestMs = Math.max(samples.slowestMs, Date.now() - asked);
      continue;
    }
    // The sample is known only now. The evaluate can take half a second while
    // the page compiles (Generics on BETA 1042: 480 ms), and the wire goes on
    // hearing the compile meanwhile; an agreement timed from before it was
    // older than the quiet period the moment it was seen, and the wait ended
    // 10 ms after the compile's last publish, with no quiet at all.
    const now = Date.now();
    samples.read++;
    samples.slowestMs = Math.max(samples.slowestMs, now - asked);
    samples.last = s;
    samples.lastAt = asked;
    const v = JSON.parse(s);
    if (!loaded) {
      if (v.p && normPath(v.p) === want) {
        loaded = true;
        loadedAt = asked;
      } else continue;
    }
    if (v.crash) {
      // Caught on sight, but reported with the file the compiler died parsing,
      // which only a later crash names -- see awaitCrashName.
      crash = await awaitCrashName(c, v.crash);
      ended = "crash";
      break;
    }
    if (v.safe) {
      safe = true;
      last = s;
      ended = "safe";
      break;
    }
    const up = v.st === "tB Services: OPERATIONAL";
    if (up) seenUp = true;
    else if (seenUp && scheduled && ++drops >= 2) {
      ended = "drops";
      break;
    }
    if (wire) {
      // The wire's compile ends with its last source file, and the sample must
      // show the same counts before it is believed: the page draws a little
      // behind its traffic. Then the compile must still be the latest after
      // EARLY_QUIET_MS, since each keystroke starts a compile of its own.
      wire.expect(v.src);
      let w = wire.check(v.src);
      if (w && before.done && w.seq <= before.seq) w = null;
      const counts = [v.e, v.w, v.h, v.i].map(Number);
      // What the wire cannot see, the rows of an embedded package's own files.
      const extra = w ? unlistedRows(v.rows, v.src) : null;
      const total = w ? w.counts.reduce((a, b) => a + b, 0) + extra.n : -1;
      // For tb-timings.mjs: the latest comparison, which says why a wait that
      // stood still never agreed with the wire.
      if (w) check = { wire: w.counts, unlisted: extra.counts, page: counts, rows: v.rows.length, total };
      if (up && w && w.counts.every((n, k) => n + extra.counts[k] === counts[k]) && v.rows.length === total) {
        // With rows of the wire's blind spot, the quiet is the sample's too.
        // A later publish in the same compile, of a file the page does not
        // list, starts the quiet period again, as tblaunch's settle does.
        if (agreed?.seq !== w.seq || agreed.last !== w.last || (extra.n > 0 && agreed.s !== s))
          agreed = { seq: w.seq, last: w.last, at: now, s };
        else if (now - agreed.at >= EARLY_QUIET_MS) {
          last = s;
          early = true;
          ended = "early";
          break;
        }
        next = Math.min(next, agreed.at + EARLY_QUIET_MS);
      } else {
        agreed = null;
        // The wire has the compile and the page has yet to show it (the status,
        // the counts, the rows), or has yet to list its files: look again soon.
        const at = w ? w.at : v.src ? null : wire.lastAt();
        if (at && now - at < 2000) next = Math.min(next, now + 50);
      }
    }
    if (!up || s !== last) stableSince = now;
    else if (now - stableSince >= 5000) {
      ended = "still";
      break;
    }
    last = s;
  }
  const timedOut = ended !== "timeout" ? null : loadedAt === null ? "projectOpen" : "compile";
  const limitMs = timedOut === "projectOpen" ? openLimit : timeout;
  const doneAt = Date.now();
  const record = timedOut
    ? await recordFailedWait(c, {
        t0,
        openedAt: loadedAt,
        samples,
        before,
        read: readBuildState,
        isProject: (p) => normPath(p) === want,
        afterMs: recordMs,
      })
    : null;
  if (timingsOn) {
    // The compile as the wire saw it, and as the samples did: `settledAt` is
    // when the sample first showed the final state (for a wait that ended by
    // standing still) or when the wire and the sample first agreed (early).
    const history = wire?.compiles() ?? [];
    const w = history.at(-1) ?? null;
    const settledAt = ended === "early" ? agreed?.at : ended === "still" ? stableSince : null;
    let counts = null;
    try {
      const v = JSON.parse(last ?? "null");
      if (v) counts = [v.e, v.w, v.h, v.i].map(Number);
    } catch {
      /* no sample */
    }
    timing(
      "compile",
      {
        ended,
        timedOut,
        projectOpen: openLimit,
        timeout,
        waitMs: doneAt - t0,
        loadMs: loadedAt === null ? null : loadedAt - t0,
        settleMs: settledAt == null || loadedAt === null ? null : settledAt - loadedAt,
        wireSeq: w?.seq ?? null,
        wireMs: w?.started && w?.ended ? w.ended - w.started : null,
        wireStartFromWait: w?.started ? w.started - t0 : null,
        wireFiles: w?.files ?? null,
        // Every compile the wire saw, as [seq, start from the wait's start, ms, files].
        wire: history.map((h) => [h.seq, h.started - t0, h.ended === null ? null : h.ended - h.started, h.files]),
        drops,
        counts,
        // The latest sample the wire's compile was compared with: the wire's
        // counts (the listed files), the rows of the other files, the page's
        // counts, its rows and the total they should come to. Null when the
        // wire never had a complete compile.
        check,
        record,
      },
      c,
    );
  }
  return { loaded, crash, safe, drops, last, blocked: !!c.pageBlocked, early, timedOut, limitMs, record };
}

// The file a panel row names: `{ERROR} twinbasic:/P/Sources/a.twin [3,1]: ...`, the text between the label and
// the position. Null for a row of another shape (the IDE's own copy helper, on an IDE without the constants).
const ROW_FILE_RE = /^\{[A-Z0-9]+\} (\S.*?) \[\d+,\d+\]: /;

/**
 * The rows with every run of files that share a base name in the order of their full names. The problems panel
 * lists files by base name, and puts a file whose name equals one it already holds before it, so two files of
 * one name (a package embedded twice: WinReg's two copies of WinDevLib) come in the order their diagnostics
 * reached the IDE, which another client of the compiler (tblaunch) cannot see. Every other row keeps the
 * panel's order, and a file's rows stay together and in order. tblaunch applies the same rule (its contract,
 * version 20), so that both tools list such rows alike.
 * @param {string[]} rows
 * @returns {string[]}
 */
export function orderSameNamedFiles(rows) {
  const groups = [];
  for (const row of rows) {
    const file = ROW_FILE_RE.exec(row)?.[1] ?? null;
    const last = groups.at(-1);
    if (last && file !== null && last.file === file) last.rows.push(row);
    else groups.push({ file, base: file === null ? null : file.slice(file.lastIndexOf("/") + 1), rows: [row] });
  }
  const out = [];
  for (let i = 0; i < groups.length; ) {
    let j = i + 1;
    if (groups[i].base !== null) while (j < groups.length && groups[j].base === groups[i].base) j++;
    const run = groups.slice(i, j).sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
    for (const g of run) out.push(...g.rows);
    i = j;
  }
  return out;
}

/**
 * Turn what waitForCompile saw into diagnostics, or into the reason there are none.
 *
 * @param {object} waited      waitForCompile's result
 * @param {object} o
 * @param {string} o.name      the project as the caller should name it in a message
 * @returns {{ok: true, rows: string[], counts: number[]}
 *   | {ok: false, code: number, message: string, crashFiles?: string[]}}
 *   `counts` is errors, warnings, hints, infos. `code` is 4 for a compiler
 *   crash and 3 for a compile that never settled. For a crash `crashFiles` names,
 *   as the array `message` prints on its `last parsing:` line, the files the
 *   compiler died parsing.
 */
export function compileOutcome(
  { loaded, crash, safe, drops, last, blocked, timedOut = null, limitMs, record = null },
  { name },
) {
  const recorded = record ? `\n${waitRecordLines(record).join("\n")}` : "";
  // A crash is reported by the file the compiler died parsing, because in a batch
  // of generated probes that name is the whole answer: it says which sample to
  // take out, and a caller bisecting the batch has somewhere to start.
  if (crash) {
    return {
      ok: false,
      code: 4,
      message:
        `the compiler crashed ${crash.n}x -- this project takes it down` +
        (crash.files?.length ? `\nlast parsing: ${crash.files.join(", ")}` : "") +
        "\n(read the IDE's DEBUG CONSOLE with --keep for the exception detail)",
      crashFiles: crash.files ?? [],
    };
  }
  if (safe) {
    return {
      ok: false,
      code: 4,
      message:
        "the compiler crashed in a loop and the IDE fell into Safe Mode -- this project takes it down" +
        "\n(read the IDE's DEBUG CONSOLE with --keep for the exception detail)",
    };
  }
  if (drops >= 2) {
    return {
      ok: false,
      code: 4,
      message: `the compiler restarted ${drops}x -- this project crashes it\nlast status: ${last}`,
    };
  }
  if (!loaded) {
    return {
      ok: false,
      code: 3,
      message:
        `the IDE never reported ${name} as open` +
        (timedOut === "projectOpen" ? ` within ${secondsText(limitMs)} (test/harness.json's projectOpen)` : "") +
        (blocked
          ? "\nIts page did not answer when the harness attached. A dialog it opened before then " +
            "is the likely cause, and one cannot be answered over CDP; --show puts it on screen."
          : "") +
        recorded,
    };
  }
  // A compile still moving at its limit is a timeout, whatever its last sample said.
  if (timedOut === "compile") {
    return {
      ok: false,
      code: 3,
      message:
        `timeout: the compile of ${name} did not settle within ${secondsText(limitMs)} of the project opening ` +
        "(test/harness.json's compile; --compile-timeout or TB_COMPILE_TIMEOUT overrides it)" +
        recorded,
    };
  }

  const final = JSON.parse(last ?? "{}");
  const rows = orderSameNamedFiles(
    (final.rows ?? []).map((r) =>
      r
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    ),
  );
  const counts = ["e", "w", "h", "i"].map((k) => Number(final[k] ?? 0));

  // A row count that disagrees with the status bar means the compile was still
  // moving when the sample was taken. Refuse rather than report either number.
  //
  // This invariant was unsatisfiable for two years on any project with a warning.
  // The walk passed the IDE's copy helper its "errors only" flag -- the helper is
  // `if (t && severity !== 1) return;` -- and the panel hides hints and info by
  // default, so `rows` could only ever hold errors while `counts` held all four.
  // A project with 0 errors and 2 warnings read as "0 rows against 0/2/0/0" and
  // exited 3, which looks exactly like a compile that never settled. The walk
  // now reads severity from the panel's own node data instead, so the two
  // sides count the same things and a real race is again the only way to trip it.
  if (counts.reduce((a, b) => a + b, 0) !== rows.length) {
    return {
      ok: false,
      code: 3,
      message: `unsettled: ${rows.length} rows against ${counts.join("/")} in the status bar`,
    };
  }
  return { ok: true, rows, counts };
}

/** The last line of a diagnostics report. */
export const summaryLine = (counts) =>
  `--- ${counts[0]} error(s), ${counts[1]} warning(s), ${counts[2]} hint(s), ${counts[3]} info`;

/** The build targets the toolbar's build configuration box offers, besides safe mode. */
export const TARGETS = ["win32", "win64"];

// The box, and the pid of the compiler the page is talking to: switching the
// target restarts the compiler, and a new pid is how to tell that it has.
const TARGET_JS = `(() => {
  if (typeof buildConfigSelector === "undefined" || !buildConfigSelector) return null;
  return JSON.stringify({
    value: buildConfigSelector.value,
    options: Array.from(buildConfigSelector.options, (o) => o.value),
    pid: typeof g_CurrentCompilerProcessId === "undefined" ? null : g_CurrentCompilerProcessId,
  });
})()`;

/**
 * Make the project's build target `arch`, win32 or win64, and wait for the
 * compile under it to settle.
 *
 * A project opens in the target the IDE remembers for its path
 * (IDESettings\targetArchitectureMemory), and in win32, the box's first
 * option, when it remembers none. The harness's IDEs never write that value
 * (IDE_FLAGS), but they read the one the user's own IDE wrote, and a named
 * project --- tbbuild on one of the user's own --- may have an entry there. So
 * a caller that means a target sets it, even win32: otherwise that entry
 * decides the build, and nothing says so.
 *
 * The switch is the IDE's own tbBuild_SwitchToWin64 and tbBuild_SwitchToWin32
 * commands: set the box, call its onchange. That handler,
 * changedActiveBuildConfig, saves the target for the project's path and calls
 * restartCompilerSafely, which kills the compiler; the new one is the target's
 * own, twinBASIC_win64_noDEP.exe for win64, and it compiles the project again.
 * Measured: the status bar stays OPERATIONAL for about 250 ms
 * after the switch, and is down for about a second after that until the new
 * compiler's pid appears. waitForCompile started straight away can count that
 * as the compiler going down twice and report a crash, so the restart is waited
 * for by the pid, not by the clock.
 *
 * @param {object} c                  a tb-cdp connection
 * @param {string} arch               "win32" or "win64"
 * @param {object} o                  as for waitForCompile
 * @returns {Promise<{from: string, waited: object | null}>} `from` is the target
 *   the project opened in; `waited` is waitForCompile's result for the compile
 *   under `arch`, or null when the project was in `arch` already
 */
export async function setBuildTarget(c, arch, { project, timeout }) {
  const read = async () => JSON.parse((await c.evaluate(TARGET_JS)) ?? "null");
  const before = await read();
  if (!before) throw new Error("this IDE has no build configuration box (buildConfigSelector)");
  if (!before.options.includes(arch)) {
    throw new Error(`the build configuration box offers ${before.options.join(", ")}, not ${arch}`);
  }
  if (before.value === arch) {
    timing("target", { arch, from: before.value, restartMs: null }, c);
    return { from: before.value, waited: null };
  }
  if (!before.pid) throw new Error("the IDE has no compiler process to restart for another target");
  const t0 = Date.now();
  const since = c.wire?.mark();
  await c.evaluate(`buildConfigSelector.value = ${JSON.stringify(arch)}; buildConfigSelector.onchange()`);
  await awaitNewCompiler(c, before.pid, { why: `switching the build target to ${arch}` });
  timing("target", { arch, from: before.value, restartMs: Date.now() - t0 }, c);
  const now = await read();
  if (now?.value !== arch) throw new Error(`the build target went back to ${now?.value} after the switch`);
  return { from: before.value, waited: await waitForCompile(c, { project, timeout, since }) };
}

/** The process id of the compiler the page is talking to, or null while there is none. */
export const compilerPid = (c) =>
  c.evaluate("typeof g_CurrentCompilerProcessId === 'undefined' ? null : g_CurrentCompilerProcessId || null");

/**
 * Wait until the page is talking to a compiler other than the one whose
 * process id was `before`, and return the new one's id.
 *
 * Whatever restarts the compiler --- a switch of build target, the toolbar's
 * restart button --- ends its process and starts another, so a new id is the
 * sign that it has happened. The status bar is not: it stays OPERATIONAL for
 * about 250 ms after a switch (see setBuildTarget).
 *
 * @param {object} c                  a tb-cdp connection
 * @param {number} before             the id of the compiler being replaced
 * @param {object} [o]
 * @param {string} [o.why]            what restarted it, for the message
 * @param {number} [o.timeout]        milliseconds (default 60000)
 */
export async function awaitNewCompiler(c, before, { why = "restarting it", timeout = 60 * 1000 } = {}) {
  const t0 = Date.now();
  for (;;) {
    await sleep(250);
    let pid = null;
    try {
      pid = await compilerPid(c);
    } catch {
      /* the page is busy with the restart */
    }
    if (pid && pid !== before) return pid;
    if (Date.now() - t0 > timeout) {
      throw new Error(`the compiler did not restart within ${timeout / 1000} s of ${why}`);
    }
  }
}

// The build log, in the compiler's own words (its strings, BETA 1010). A build
// writes "[BUILD] Starting..." to the DEBUG CONSOLE, and a binary ends with
// "[LINKER] SUCCESS created output file '<path>'" or with one of some twenty
// failure lines: "[LINKER] FAILED ...", "[BUILD] FAILED ...", "[BUILD] ERROR
// ...", "[BUILD] failed" and "[LINKER] compilation (codegen) error ...".
// A package writes "[BUILD] Creating TWINPACK file '<path>'" and then
// "[BUILD] successful."; it fails with "[BUILD] FAILED to create
// output file", "[BUILD] FAILED to write to output file" or "[BUILD] failed".
// The success line is matched whole: "[BUILD] successfully built Fusion server
// file" is another line.
const BUILD_START = "[BUILD] Starting...";
// A [RunAfterBuild] Sub's run starting, after the link.
const EXECUTING = /^\[BUILD\] Executing '/;
// How long a build that has linked is given to say "[BUILD] Executing", when the
// caller does not say whether the project has a [RunAfterBuild] Sub. It follows
// the link line in the same read on BETA 1010; a poll's worth of the harness's
// own, not a phase of test/harness.json.
const RUN_GRACE_MS = 1000;
const BUILD_OK = /^\[LINKER\] SUCCESS created output file '(.+)'$/;
const PACKAGE_FILE = /^\[BUILD\] Creating TWINPACK file '(.+)'$/;
const PACKAGE_OK = "[BUILD] successful.";
// LLVM's refusal of a procedure, with or without an "[LLVM] " prefix: "LLVM
// compilation error in 'Probe.Stopper': Unable to compile due to use of datatype
// that is not yet supported for LLVM compilation", and "[LLVM] codegen error
// occurred when compiling 'Bitmap.New': Call parameter type does not match
// function signature!" (BETA 1010; the second is written when a [RunAfterBuild]
// run compiles a procedure it calls, after which the run stops). It fails the build
// wherever it is printed, before [LINKER] SUCCESS or after [BUILD] Executing,
// even when an exe was linked (test/harness.md).
export const LLVM_REFUSAL = /^(?:\[LLVM\] )?(?:LLVM compilation error in |codegen error occurred when compiling )'/;
// Every line that fails a build, LLVM_REFUSAL's included.
export const BUILD_FAILED =
  /^\[(?:LINKER|BUILD)\] (?:FAILED|ERROR|failed)\b|^\[LINKER\] compilation \(codegen\) error|^(?:\[LLVM\] )?(?:LLVM compilation error in |codegen error occurred when compiling )'/;
// A compiler that crashes while building -- as one did under LLVM --
// writes "<n> <time> NATIVE EXCEPTION: ..." and then restarts, and the build
// never reports again. The line carries the console's own prefix, so it is not
// anchored.
const BUILD_CRASHED = /\bNATIVE EXCEPTION:/;

/**
 * Whether the IDE's licence lets a project compile user code with LLVM.
 *
 * A Community licence ignores the LLVM settings and a Personal one applies them
 * only to the built-in packages (docs/LLVM/Getting-Started.md), so on either an
 * LLVM run measures the default compiler and says nothing. The status bar's
 * compilerLicence holds one of four "<NAME> EDITION" strings once the IDE knows
 * (ide/main.js, BETA 1010), and "tB Licence: ..." until then, so it is polled.
 *
 * @param {object} c                  a tb-cdp connection
 * @param {object} [o]
 * @param {number} [o.timeout]        milliseconds to wait for the licence (default 15000)
 * @returns {Promise<{licence: string | null, refusal: string | null}>} `refusal`
 *   is null when LLVM may be used, and otherwise the sentence saying why not
 */
export async function llvmLicence(c, { timeout = 15 * 1000 } = {}) {
  let licence = null;
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    licence = await c
      .evaluate("typeof compilerLicence === 'undefined' || !compilerLicence ? null : compilerLicence.innerText")
      .catch(() => null);
    if (/ EDITION$/.test(licence ?? "")) break;
    licence = null;
    await sleep(250);
  }
  if (!licence)
    return { licence, refusal: "the IDE never showed its licence, so an LLVM run could not be checked for one." };
  if (/^(?:COMMUNITY|PERSONAL) /.test(licence)) {
    return {
      licence,
      refusal:
        `this IDE has a ${licence.toLowerCase()} licence, which does not compile user code with LLVM, ` +
        "so the run would measure the default compiler. An LLVM run needs a Professional or Ultimate licence.",
    };
  }
  return { licence, refusal: null };
}

/**
 * The console's lines since `mark`, with what any clear since then erased put
 * back in front: the first clear's record from the mark's entry count on, each
 * later record whole, then the console as it is. `clearsBefore` is how many
 * clears were on record at the mark, or null when no record is kept.
 */
async function buildLines(c, mark, clearsBefore) {
  const kept = clearsBefore === null ? [] : ((await keptClears(c)) ?? []).slice(clearsBefore);
  if (!kept.length) return linesSince(c, mark);
  const split = (text) => text.split("\n").map((l) => l.trim());
  return [...split(kept[0]).slice(mark.n), ...kept.slice(1).flatMap(split), ...split((await readConsole(c)) ?? "")];
}

/**
 * What a build log that has linked says so far, or null before the link line:
 * "refused" for an LLVM refusal anywhere in it (test/harness.md), "ran" when a
 * line other than a refusal follows "[BUILD] Executing '...'" (the run's
 * compile is done), "executing" when nothing does yet, and "linked" when no
 * Executing line has come. buildProject's reading, apart for its probes.
 * @param {string[]} log  the console from "[BUILD] Starting..." on
 * @returns {"refused" | "ran" | "executing" | "linked" | null}
 */
export function linkedLog(log) {
  if (!log.some((l) => BUILD_OK.test(l))) return null;
  if (log.some((l) => LLVM_REFUSAL.test(l))) return "refused";
  const exec = log.findIndex((l) => EXECUTING.test(l));
  if (exec < 0) return "linked";
  return log.slice(exec + 1).some((l) => l.trim()) ? "ran" : "executing";
}

/**
 * Press the toolbar's Build button once the IDE will take the press.
 *
 * Two things in the IDE's page (ide/main.js) make an early press fail. The
 * licence: tbBuild_Start waits about five seconds for `licenceIsSet`, which is
 * reset on every connection to the compiler and set when the compiler answers
 * the key's validation, and then writes "[BUILD] failed due to licence error"
 * and builds nothing. And #appOverlay: a transparent element over the whole
 * page, shown while `lockUICount` is above zero, which a modal dialog raises --
 * the "Compiling..." and project-loading progress dialogs among them -- and an
 * open menu; the click then finds the button's centre covered. So this waits
 * up to `timeout` for the licence to be set and the overlay to be down. A
 * licence still not set then throws, with a picture of the page; an overlay
 * still up is left to click, whose error names what covers the button and
 * saves a picture. An IDE without either global is taken to be ready.
 *
 * @param {object} c  a tb-cdp connection
 * @param {object} [o]
 * @param {number} [o.timeout]  milliseconds (default 60000)
 */
export async function pressBuild(c, { timeout = 60 * 1000 } = {}) {
  const until = Date.now() + timeout;
  let state;
  for (;;) {
    state = await c.evaluate(`({
      licence: typeof licenceIsSet === "undefined" || licenceIsSet === true,
      unlocked: typeof lockUICount === "undefined" || !(lockUICount > 0),
    })`);
    if ((state.licence && state.unlocked) || Date.now() >= until) break;
    await sleep(100);
  }
  if (!state.licence) {
    throw new Error(
      `cannot build: the compiler had not answered the licence key's validation after ` +
        `${Math.round(timeout / 1000)} s (licenceIsSet is still false)${await pagePicture(c)}`,
    );
  }
  await click(c, "buildIcon");
}

/**
 * Build the open project, as the toolbar's Build button does, and wait for the
 * build log to say how it went.
 *
 * A binary, an EXE or a DLL, has succeeded when its log shows the linker's
 * SUCCESS line and no LLVM refusal, and a package when its log names the
 * TWINPACK file and then says the build was successful. An LLVM refusal
 * (LLVM_REFUSAL) anywhere in the log fails the build, linked or not
 * (test/harness.md): the log is read whole on every pass, so the lines printed
 * before the link line are in the same read as it.
 *
 * A project with a [RunAfterBuild] Sub goes on after the link: "[BUILD]
 * Executing '...'", and then the compiler compiles the code the Sub reaches for
 * its own run, which is where LLVM refuses what only that run calls. So once
 * linked, the wait follows that compile: it ends failed at an LLVM refusal after
 * Executing, and succeeded at the run's first other output, after the run's
 * quiet period (`compilerRunQuiet`) or at its limit (`compilerRun`), both
 * counted from Executing. `followRun` says whether to wait for Executing: true
 * waits for it within the build's limit, false returns at the link line, and by
 * default it is waited for RUN_GRACE_MS after the link. captureRun, which runs
 * the Sub to its end, is unchanged by this: it presses Build itself.
 *
 * @param {object} c                  a tb-cdp connection
 * @param {object} [o]
 * @param {number} [o.timeout]        milliseconds, from the press to the build's
 *   end (default: test/harness.json's `build`, or TB_BUILD_TIMEOUT)
 * @param {boolean} [o.followRun]     whether the project has a [RunAfterBuild] Sub
 *   whose compile to follow; unknown by default
 * @param {number} [o.runMs]          the run's limit from Executing (default: compilerRun)
 * @param {number} [o.quietMs]        the run's quiet period (default: compilerRunQuiet)
 * @returns {Promise<{ok: boolean, file?: string, message?: string, log: string[]}>}
 *   `file` is the path the log says the build created; `log` is the console
 *   from the build's first line on
 */
export async function buildProject(
  c,
  {
    timeout = timeoutMs("build"),
    followRun,
    runMs = timeoutMs("compilerRun"),
    quietMs = timeoutMs("compilerRunQuiet"),
  } = {},
) {
  const mark = await consoleMark(c);
  if (!mark) {
    return {
      ok: false,
      log: [],
      message: "no debugConsoleContent.dataNodes in this IDE, " + "so the build log cannot be read",
    };
  }
  // A [RunAfterBuild] procedure runs during the build, and its Debug.Cls would
  // erase the log being read; what each clear erases is kept, and the clears
  // already on record before this build are not this build's.
  const keeping = await keepClears(c).catch(() => false);
  const clearsBefore = keeping ? ((await keptClears(c)) ?? []).length : 0;
  const tPress = Date.now();
  try {
    await pressBuild(c);
  } catch (e) {
    timing("build", { ended: "press", pressMs: Date.now() - tPress }, c);
    return { ok: false, log: [], message: e.message };
  }
  const t0 = Date.now();
  let log = [],
    failedAt = 0,
    startAt = null,
    linkedAt = null,
    execAt = null,
    lastChange = null,
    lastLength = 0;
  // For tb-timings.mjs: from the press to the build's first line, and from there to its end.
  const note = (ended) =>
    timing(
      "build",
      {
        ended,
        timeout,
        pressMs: t0 - tPress,
        startMs: startAt === null ? null : startAt - t0,
        buildMs: startAt === null ? null : Date.now() - startAt,
      },
      c,
    );
  // The limit of what is being waited for: the build until it links; then
  // Executing, within the build's limit or the grace after the link; then the
  // run's compile, from Executing.
  const deadline = () =>
    execAt !== null
      ? Math.min(execAt + runMs, Math.max(execAt, lastChange) + quietMs)
      : linkedAt === null || followRun === true
        ? t0 + timeout
        : followRun === false
          ? linkedAt
          : Math.min(t0 + timeout, linkedAt + RUN_GRACE_MS);
  for (;;) {
    // A poll never sleeps past the limit, so a short one is met as given.
    await sleep(Math.min(250, Math.max(0, deadline() - Date.now())));
    if (Date.now() >= deadline() && linkedAt === null) break;
    const lines = await buildLines(c, mark, keeping ? clearsBefore : null);
    const start = lines.indexOf(BUILD_START);
    if (start < 0) continue;
    startAt ??= Date.now();
    log = lines.slice(start);
    if (log.length !== lastLength) {
      lastLength = log.length;
      lastChange = Date.now();
    }
    const ok = log.map((l) => BUILD_OK.exec(l)).find(Boolean);
    const linked = linkedLog(log);
    if (linked === "refused") {
      note("refused");
      return { ok: false, file: ok[1], message: log.find((l) => LLVM_REFUSAL.test(l)), log };
    }
    if (linked) {
      linkedAt ??= Date.now();
      if (linked !== "linked") execAt ??= Date.now();
      if (linked === "ran") {
        note("ran");
        return { ok: true, file: ok[1], log };
      }
      if (Date.now() >= deadline()) {
        note(execAt === null ? "linked" : "run-quiet");
        return { ok: true, file: ok[1], log };
      }
      continue;
    }
    const pkg = log.findIndex((l) => PACKAGE_FILE.test(l));
    if (pkg >= 0 && log.includes(PACKAGE_OK, pkg)) {
      note("package");
      return { ok: true, file: PACKAGE_FILE.exec(log[pkg])[1], log };
    }
    // Not every such line need end the build -- the strings include "[BUILD]
    // failed to use project.iconForm setting", and whether a build goes on
    // after that one has not been seen -- so one decides only after two
    // seconds with no success line after it.
    const failed = (l) => BUILD_FAILED.test(l) || BUILD_CRASHED.test(l);
    if (!failedAt && log.some(failed)) failedAt = Date.now();
    if (failedAt && Date.now() - failedAt > 2000) {
      note("failed");
      return { ok: false, message: log.find(failed), log };
    }
  }
  note("timeout");
  return {
    ok: false,
    log,
    timedOut: true,
    message:
      (log.length
        ? `timeout: the build started and did not end within ${secondsText(timeout)}`
        : `timeout: the build did not start within ${secondsText(timeout)} -- is a dialog open? A template ` +
          "buildPath opens a Save dialog, which the private desktop hides") +
      " (test/harness.json's build; --build-timeout or TB_BUILD_TIMEOUT overrides it)",
  };
}
