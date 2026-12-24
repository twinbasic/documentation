// A second way to start and reach a twinBASIC IDE: a launcher program starts the install's IDE and
// opens a named pipe, and the connection goes through the pipe instead of a DevTools port.
// launchIde and attachIde here give what tb-ide.mjs's give: a run that shutdownIdeAsync ends, and
// a connection with send, evaluate, on, onClose, close, dialogs, pageBlocked and wire, which every
// tool built on attachIde's connection takes. tb-lane.mjs picks this way when a lane is given the
// launcher (`pipeLauncher`); tb-ide.mjs knows nothing of it.
//
// The launcher's client module is not in this repository. It is loaded from the path in
// PIPE_CLIENT_ENV, and a lane given the launcher refuses to start without it.
//
// What differs from a DevTools port:
//
// - The page is loaded only when asked. attachIde puts in the script that makes the IDE's settings
//   the defaults (tb-defaults.mjs), and the watch on the page's sockets, before it asks, so there is
//   no hook to race the page, no second connection and no reload.
// - `on` delivers only the protocol events subscribed to: the client subscribes at the start to
//   those attachIde and tb-wire.mjs listen for, and `c.subscribe(name)` adds one. **Every
//   listener for protocol events goes through `listen` (tb-cdp.mjs)**, which asks for its events
//   and gives them up again; one added with `c.on` alone hears nothing, and no error says so.
// - **`close()` ends the IDE**, every process it started with it. Lane.closeProject closes the
//   connection and then ends the IDE, so nothing there changes.
// - `c.events(since)`, `c.seq()` and `c.onEvent(f)` give what the launcher tells of the IDE (its
//   compiles, builds and console). Over a port `c.events` is undefined, so a caller can ask.
// - An error the launcher answers is an Error with a `.code`; a protocol error's text is the
//   launcher's, not the port's JSON. Match on `.code`, never on the text.
// - Nothing else can attach: the IDE has no DevTools port, so a page of its own (the Webpage pane,
//   an add-in's window) cannot be reached. Such a setup stays on the port.
// - The run's `pid` is the launcher's; ending it by pid ends the IDE, its page server, its WebView2
//   and every compiler, which are in its job.

import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { listen } from "./tb-cdp.mjs";
import { hookSource, fixesWithout } from "./tb-defaults.mjs";
import { ADDIN_TEST_ENV, holdStarts, IDE_FLAGS, launchOnDesktop, leaseSlot, sleep } from "./tb-ide.mjs";
import { unsupportedIde } from "./tb-install.mjs";
import { timing } from "./tb-timings.mjs";
import { watchCompiles } from "./tb-wire.mjs";

/** The environment variable that names the launcher's client module, a file path. */
export const PIPE_CLIENT_ENV = "TB_PIPE_CLIENT";

/**
 * Why the pipe launcher cannot be used, or null when it can: `launcher` is the program, and the
 * client module is named by PIPE_CLIENT_ENV. For a tool's option to refuse before anything starts.
 *
 * @param {string} launcher
 * @returns {string | null}
 */
export function pipeRefusal(launcher) {
  if (!launcher) return "no launcher named";
  if (!process.env[PIPE_CLIENT_ENV]) return `${PIPE_CLIENT_ENV} names no client module for the launcher`;
  return null;
}

let client = null;
// The launcher's client: connectControl and controlName, and nothing else of it.
function loadClient() {
  const file = process.env[PIPE_CLIENT_ENV];
  if (!file) throw new Error(`${PIPE_CLIENT_ENV} names no client module for the pipe launcher`);
  client ??= import(pathToFileURL(path.resolve(file)).href).then(({ connectControl, controlName }) => {
    if (typeof connectControl !== "function" || typeof controlName !== "function") {
      throw new Error(`${file} (${PIPE_CLIENT_ENV}) has no connectControl and controlName`);
    }
    return { connectControl, controlName };
  });
  return client;
}

// The IDEs launchIde started and attachIde has not yet taken, by their pipe's name.
const started = new Map();

// Runs in the page: whether its document is main.htm yet, and whether the defaults script ran in it.
const LOOK = "({ main: /main\\.htm$/i.test(location.pathname), ran: !!window.__tbDefaults })";

// How long attachIde waits for the page to load main.htm.
const MAIN_LIMIT = 60 * 1000;

/**
 * Start the IDE through the pipe launcher, on a private desktop, and connect to its pipe. The page
 * is not loaded yet: attachIde loads it.
 *
 * Takes launchIde's options (tb-ide.mjs) and `launcher`, the launcher program. `show`, `keep` and
 * `port` are refused: the IDE is always on a private desktop, ends with this process, and has no
 * DevTools port.
 *
 * @param {object} o
 * @param {string} o.launcher  the launcher program
 * @param {string} o.exe       the install's twinBASIC.exe, whose page, page server and compilers it uses
 * @returns {Promise<{pid: number, launcher: import("node:child_process").ChildProcess, folders: string[], port: string, slot: number, desktop: string, hook: null, exited: Promise<number | null>, finished: Promise<object>}>}
 *   launchIde's result; `port` is the pipe's name, which attachIde takes
 */
export async function launchIde({
  launcher,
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
  if (show) throw new Error("an IDE started through the pipe launcher is never shown: leave out --show");
  if (keep) throw new Error("an IDE started through the pipe launcher ends with this process: it cannot be kept");
  if (port != null) throw new Error("an IDE started through the pipe launcher has no DevTools port");
  const tooOld = unsupportedIde(exe);
  if (tooOld) throw new Error(tooOld);
  const fixes = fixesWithout(unfixed);
  const { connectControl, controlName } = await loadClient();
  const t0 = Date.now();
  const own = slot ? null : await leaseSlot({ tag: `IDE ${path.basename(project || exe)} (pipe)` });
  const s = slot ?? own;
  const leased = Date.now();
  // The folders launchIde gives an IDE in this slot, emptied first and removed when it ends.
  const temp = path.join(process.env.TEMP, `tbbuild-tmp-${s.slot}`);
  const profile = path.join(process.env.TEMP, `tbbuild-wv2-${s.slot}`);
  // without blocking: another IDE of this process may be waiting to be connected to meanwhile
  for (const dir of [temp, profile]) {
    try {
      await rm(dir, { recursive: true, force: true });
    } catch {
      // a file still held open: the IDE gets the folder as it is
    }
  }
  await mkdir(temp, { recursive: true });
  const folders = [temp, profile];
  const full = { ...process.env, TEMP: temp, TMP: temp, [ADDIN_TEST_ENV]: "1", ...env };
  // The launcher gives the WebView2 its profile (--udf) and opens no DevTools port.
  delete full.WEBVIEW2_USER_DATA_FOLDER;
  delete full.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS;
  if (browserArgs) full.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = browserArgs;
  const name = controlName();
  const exeWin = exe.split("/").join("\\");
  const args = [
    "ide",
    ...(project ? [path.resolve(project).split("/").join("\\")] : []),
    "--ide",
    exeWin,
    "--udf",
    profile,
    ...flags,
    "--control",
    name,
  ];
  let run = null;
  // What is known of the launcher's end when a start fails: whether `exited` had settled, and
  // with what (the exit code, or null for a launcher that ended without one).
  let ended = false;
  let code;
  // No other start of this process spawns between this launcher's start and its connection
  // (holdStarts, tb-ide.mjs): the launcher gives its client 20 s.
  let letGo = null;
  try {
    letGo = await holdStarts();
    run = await launchOnDesktop({
      exe: path.resolve(launcher).split("/").join("\\"),
      args,
      desktop: s.desktop,
      env: full,
      held: true,
    });
    run.exited.then((v) => {
      code = v;
      ended = true;
    });
    const c = await connectControl(name, { over: () => ended });
    letGo();
    started.set(name, { c, fixes, userSettings });
    await own?.handTo(run.launcher.pid);
    timing("launch", {
      project: project ? path.resolve(project) : null,
      leaseMs: leased - t0,
      ms: Date.now() - leased,
    });
    return {
      pid: run.pid,
      launcher: run.launcher,
      folders,
      port: name,
      slot: s.slot,
      desktop: s.desktop,
      hook: null,
      exited: run.exited,
      finished: run.finished,
    };
  } catch (e) {
    letGo?.();
    // Give a settling `exited` one turn, so a launcher that has just ended is reported as ended.
    if (run && !ended) await Promise.race([run.exited, new Promise((r) => setTimeout(r, 50))]);
    const end = !run
      ? "the launcher was not started"
      : ended
        ? `the launcher had ended, exit code ${code === null ? "null (none: killed or failed)" : code}`
        : "the launcher had not ended";
    try {
      run?.launcher.kill();
    } catch {
      /* already gone */
    }
    await own?.release();
    throw new Error(`could not start the IDE through the pipe launcher:\n${e.message}\n(${end})`);
  }
}

/**
 * The connection to an IDE launchIde started, with its page loaded: the defaults script and the
 * watch on the page's sockets are put in first. Null for a name launchIde did not give, or one
 * already attached.
 *
 * As tb-ide.mjs's attachIde, every javascript dialog the page opens is recorded in `c.dialogs` and
 * answered, and `c.wire` follows the page's compiles. `c.pageBlocked` is false: a dialog cannot
 * open before the page is loaded, and the connection listens for one from the start.
 *
 * @param {string} name  the pipe's name, launchIde's `port`
 */
export async function attachIde(name) {
  const { c, fixes, userSettings } = started.get(name) ?? {};
  if (!c) return null;
  started.delete(name);
  c.dialogs = [];
  c.pageBlocked = false;
  await listen(c, "Page.javascriptDialogOpening", ({ type, message }) => {
    c.dialogs.push({ type, message, at: Date.now() });
    c.send("Page.handleJavaScriptDialog", { accept: type === "alert" || type === "beforeunload" }).catch(() => {
      /* already answered, or the page is gone */
    });
  });
  c.wire = watchCompiles(c);
  await c.send("Page.enable");
  await c.send("Network.enable");
  if (!userSettings) await c.send("Page.addScriptToEvaluateOnNewDocument", { source: hookSource(fixes) });
  await c.request("load");
  let seen = null;
  let lastError = null;
  for (const until = Date.now() + MAIN_LIMIT; !seen?.main && Date.now() < until; ) {
    seen = await c.evaluate(LOOK).catch((e) => {
      lastError = e.message;
      return null;
    });
    if (!seen?.main) await sleep(20);
  }
  if (!seen?.main) {
    throw new Error(
      `the IDE's page never loaded main.htm in ${MAIN_LIMIT / 1000} s${lastError ? `: ${lastError}` : ""}`,
    );
  }
  if (!userSettings && !seen.ran) {
    throw new Error(
      "the IDE's settings were not made the defaults: the script put in before the page loaded did not run " +
        "(it would have the user's settings; userSettings: true is the opt-out)",
    );
  }
  return c;
}
