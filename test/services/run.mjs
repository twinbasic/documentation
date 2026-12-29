// Installs, starts, controls and removes the services that build.mjs built, and checks what
// the service pages say about a running service. Run it from a command prompt started as
// administrator, after build.mjs. See README.md.
//
//   node test/services/run.mjs [--dir <folder>]
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../../modules/twinDocs/lib/cli.mjs";
import { DEFAULT_DIR, EVENTLOG_KEY, Report, runExe, SERVICES, SOURCES, sleep, tool } from "./lib.mjs";

const USAGE = `usage: node test/services/run.mjs [--dir <folder>] [-h, --help]

Run it as administrator, after build.mjs. Installs the services of the programs build.mjs
built, starts, pauses, stops and removes them, talks to Sample 22's services over their
named pipes, reads the event logs, and checks each statement of the service pages about a
running service. Writes the checks to <folder>\\report.json.

Before it starts, it refuses to run if any of its services or event-log sources exists
already, so that it removes nothing of yours. When it ends, by success, failure or Ctrl+C,
it stops and removes every service it installed and deletes the event-log sources Sample
22 registered. The entries the services wrote to the Application and System logs stay.

  --dir <folder>  the folder build.mjs built into (default ${DEFAULT_DIR})
  -h, --help      print this text and exit

Exit codes:
  0  every check passed
  1  a check failed
  2  the command line was refused, the prompt is not elevated, nothing was built, or a
     service or event-log source of the kit exists already`;

exitOnCrash();
const { values } = withUsageError(
  () =>
    parseCli(process.argv.slice(2), {
      options: { dir: { type: "string" }, help: { type: "boolean", short: "h" } },
      stopAt: ["help"],
    }),
  { format: (err) => `${err.message}\n${USAGE}` },
);
if (values.help) printHelpAndExit(USAGE);

const dir = path.resolve(values.dir ?? DEFAULT_DIR);
const refuse = (message) => {
  console.error(`run.mjs: ${message}`);
  process.exit(2);
};
const manifestFile = path.join(dir, "manifest.json");
if (!existsSync(manifestFile)) refuse(`nothing built in ${dir}: run build.mjs first`);
const { beta, exes } = JSON.parse(readFileSync(manifestFile, "utf8"));

// ---- What Windows says ----------------------------------------------------------------

const sc = (...args) => tool("sc.exe", args);

/** The state of a service from sc queryex: {exists, state, exitCode, pid}. */
function query(name) {
  const r = sc("queryex", name);
  if (/1060/.test(r.out) && r.code !== 0) return { exists: false };
  return {
    exists: true,
    state: /STATE\s*:\s*\d+\s+(\w+)/.exec(r.out)?.[1],
    exitCode: Number(/WIN32_EXIT_CODE\s*:\s*(-?\d+)/.exec(r.out)?.[1]),
    pid: Number(/PID\s*:\s*(\d+)/.exec(r.out)?.[1]),
  };
}

/** Waits until the service is in one of the states, or gone: {state, ms}, state null on time out. */
async function waitFor(name, states, timeoutMs) {
  const start = Date.now();
  for (;;) {
    const q = query(name);
    const s = q.exists ? q.state : "GONE";
    if (states.includes(s)) return { state: s, ms: Date.now() - start, ...q };
    if (Date.now() - start > timeoutMs) return { state: null, last: s, ms: Date.now() - start, ...q };
    await sleep(200);
  }
}

const pipeNames = () => readdirSync("\\\\.\\pipe\\");
async function waitForPipe(name, present, timeoutMs) {
  const start = Date.now();
  while (pipeNames().includes(name) !== present) {
    if (Date.now() - start > timeoutMs) return false;
    await sleep(200);
  }
  return true;
}

/**
 * Sends one request to a pipe of Sample 22 and returns what came back within the time, as
 * the UTF-16 text of its bytes, in which a PropertyBag keeps its names and strings.
 */
function ask(pipe, requestHex, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const chunks = [];
    const socket = net.connect(`\\\\.\\pipe\\${pipe}`);
    const done = (why) => {
      socket.destroy();
      const buf = Buffer.concat(chunks);
      resolve({ why, bytes: buf.length, text: buf.toString("utf16le").replace(/[^\x20-\x7e]+/g, " ") });
    };
    const timer = setTimeout(() => done("timeout"), timeoutMs);
    socket.on("connect", () => socket.write(Buffer.from(requestHex, "hex")));
    socket.on("data", (d) => {
      chunks.push(d);
      // a reply is one message: allow a moment for the rest of it, then stop
      setTimeout(() => {
        clearTimeout(timer);
        done("reply");
      }, 300);
    });
    socket.on("error", (e) => {
      clearTimeout(timer);
      resolve({ why: `error ${e.code}`, bytes: 0, text: "" });
    });
    socket.on("close", () => {
      clearTimeout(timer);
      if (!chunks.length) resolve({ why: "closed", bytes: 0, text: "" });
    });
  });
}

// PropertyBag.Contents of a bag with CommandID (and Data) written, as twinBASIC makes it.
const REQUEST = {
  WHAT_IS_YOUR_NAME:
    "93B200004C00000008000900BC3406EE0000000063006F006D006D0061006E006400690064001100000057004800410054005F00490053005F0059004F00550052005F004E0041004D004500",
  QUIT: "93B200003400000008000900BC3406EE0000000063006F006D006D0061006E006400690064000400000051005500490054000000",
  CALCULATE_MD5_Hello:
    "93B200006800000008000900BC3406EE3C00000063006F006D006D0061006E006400690064000D000000430041004C00430055004C004100540045005F004D00440035000800040060B20E84C4FFFFFF640061007400610005000000480065006C006C006F000000",
};

const regQuery = (key) => tool("reg.exe", ["query", key]);
const regExists = (key) => regQuery(key).code === 0;

/** Events of one provider in one log since the run began, as wevtutil renders them. */
function events(log, provider, since) {
  const q = `*[System[Provider[@Name='${provider}'] and TimeCreated[@SystemTime>='${since}']]]`;
  return tool("wevtutil.exe", ["qe", log, `/q:${q}`, "/f:text", "/rd:false"]).out;
}
const eventBlocks = (text) => text.split(/^Event\[\d+\]:?\s*$/m).filter((b) => b.trim());

// ---- Before anything is installed ------------------------------------------------------

if (tool("net.exe", ["session"]).code !== 0) refuse("this prompt is not elevated: start it with Run as administrator");
const present = SERVICES.filter((s) => query(s).exists);
const sources = SOURCES.filter((s) => regExists(`${EVENTLOG_KEY}\\${s}`));
if (present.length || sources.length) {
  refuse(
    `these exist already, and run.mjs removes what it installs, so it will not run:\n` +
      [...present.map((s) => `  service ${s}`), ...sources.map((s) => `  event-log source ${EVENTLOG_KEY}\\${s}`)].join(
        "\n",
      ),
  );
}

const since = new Date(Date.now() - 1000).toISOString();
const report = new Report(path.join(dir, "report.json"));
console.log(`checking the programs of BETA ${beta} in ${dir}\n`);

// Removes everything the run installed, whatever state it is in.
async function cleanUp() {
  for (const name of SERVICES) {
    const q = query(name);
    if (!q.exists) continue;
    if (q.state !== "STOPPED") {
      sc("stop", name);
      const w = await waitFor(name, ["STOPPED", "GONE"], 10_000);
      if (!w.state && q.pid) tool("taskkill.exe", ["/PID", String(q.pid), "/F"]);
    }
    sc("delete", name);
  }
  for (const s of SOURCES) tool("reg.exe", ["delete", `${EVENTLOG_KEY}\\${s}`, "/f"]);
}
let cleaning = false;
process.on("SIGINT", async () => {
  if (cleaning) return;
  cleaning = true;
  console.log("\nstopped: removing what was installed...");
  await cleanUp();
  process.exit(1);
});

const FIRST = "Tutorials/Services/First-Service.md";
const S21 = "Tutorials/Samples/Windows-Service-Simple.md";
const S22 = "Tutorials/Samples/Windows-Service-Complex.md";
const DEBUG = "Tutorials/Services/Debugging.md";
const noDialog = (r) => !r.timedOut && r.dialogs.length === 0;

try {
  // ---- A first service ------------------------------------------------------------------
  const log = path.join(dir, "bin", "heartbeat.log");
  rmSync(log, { force: true });

  let r = await runExe(exes.first, "-install");
  report.add("first.install", FIRST, "-install, as administrator, says nothing and succeeds", noDialog(r), r);
  const qc = sc("qc", "tbFirstService").out;
  report.add(
    "first.qc",
    FIRST,
    "sc qc: BINARY_PATH_NAME is the quoted EXE path with -service, DEMAND_START, WIN32_OWN_PROCESS, LocalSystem",
    qc.includes(`"${exes.first}" -service`) &&
      /START_TYPE\s*:\s*3\s+DEMAND_START/.test(qc) &&
      /TYPE\s*:\s*10\s+WIN32_OWN_PROCESS/.test(qc) &&
      /SERVICE_START_NAME\s*:\s*LocalSystem/.test(qc),
    qc,
  );
  const desc = sc("qdescription", "tbFirstService").out;
  report.add(
    "first.description",
    FIRST,
    "the description is the configuration's",
    desc.includes("twinBASIC tutorial: writes a line to heartbeat.log every five seconds"),
    desc,
  );

  sc("start", "tbFirstService");
  let w = await waitFor("tbFirstService", ["RUNNING"], 15_000);
  report.add("first.start", FIRST, "sc start: the service reaches RUNNING", w.state === "RUNNING", w);
  await sleep(11_500);
  const lines = existsSync(log) ? readFileSync(log, "utf8").trim().split(/\r?\n/) : [];
  report.add(
    "first.log",
    FIRST,
    "heartbeat.log beside the EXE: started, then a beat every five seconds",
    lines[0]?.endsWith("  started") && lines[1]?.endsWith("  beat 1") && lines[2]?.endsWith("  beat 2"),
    lines,
  );
  const stop = sc("stop", "tbFirstService");
  w = await waitFor("tbFirstService", ["STOPPED"], 10_000);
  const after = existsSync(log) ? readFileSync(log, "utf8").trim().split(/\r?\n/) : [];
  report.add("first.stop-output", FIRST, "what sc stop prints (STOP_PENDING or STOPPED)", null, stop.out);
  report.add(
    "first.stop",
    FIRST,
    "sc stop: the service stops within a moment, with exit code 0, and the log ends with stopped",
    w.state === "STOPPED" && w.ms < 3000 && w.exitCode === 0 && after.at(-1)?.endsWith("  stopped"),
    { ...w, last: after.at(-1) },
  );

  // Removed while it runs.
  sc("start", "tbFirstService");
  await waitFor("tbFirstService", ["RUNNING"], 15_000);
  r = await runExe(exes.first, "-uninstall");
  const whileRunning = query("tbFirstService");
  report.add(
    "first.uninstall-running",
    FIRST,
    "-uninstall while the service runs says nothing, and the service keeps running",
    noDialog(r) && whileRunning.state === "RUNNING",
    { run: r, query: whileRunning },
  );
  r = await runExe(exes.first, "-install");
  const qcMarked = sc("qc", "tbFirstService").out;
  report.add(
    "first.install-marked",
    FIRST,
    "-install while the service is marked for deletion says nothing; sc qc shows DISABLED",
    noDialog(r) && /START_TYPE\s*:\s*4\s+DISABLED/.test(qcMarked),
    { run: r, query: query("tbFirstService"), qc: qcMarked },
  );
  sc("stop", "tbFirstService");
  w = await waitFor("tbFirstService", ["STOPPED", "GONE"], 10_000);
  await sleep(1000);
  report.add(
    "first.marked-gone",
    FIRST,
    "after the stop, the service is gone: the -install before installed nothing",
    !query("tbFirstService").exists,
    { wait: w, query: query("tbFirstService") },
  );
  if (query("tbFirstService").exists) await runExe(exes.first, "-uninstall");

  r = await runExe(exes.first, "-install");
  r = await runExe(exes.first, "-uninstall");
  const gone = sc("query", "tbFirstService");
  report.add(
    "first.uninstall",
    FIRST,
    "-uninstall of a stopped service says nothing, and sc query then answers 1060",
    noDialog(r) && /1060/.test(gone.out),
    { run: r, query: gone.out },
  );
  rmSync(log, { force: true });

  // ---- Sample 21 ------------------------------------------------------------------------
  r = await runExe(exes.sample21, "-install");
  report.add(
    "s21.install",
    S21,
    "Services.InstallAll registers TBSERVICE000",
    noDialog(r) && query("TBSERVICE000").exists,
    r,
  );
  r = await runExe(exes.sample21, "-install");
  report.add(
    "s21.install-twice",
    S21,
    "installing a service that exists replaces it, so installing twice is safe",
    noDialog(r) && query("TBSERVICE000").exists,
    r,
  );
  const qc21 = sc("qc", "TBSERVICE000").out;
  report.add(
    "s21.qc",
    S21,
    "on demand, own process, the EXE with -startService",
    qc21.includes(`"${exes.sample21}" -startService`) && /DEMAND_START/.test(qc21) && /WIN32_OWN_PROCESS/.test(qc21),
    qc21,
  );
  sc("start", "TBSERVICE000");
  w = await waitFor("TBSERVICE000", ["RUNNING"], 15_000);
  const ran = await waitFor("TBSERVICE000", ["STOPPED"], 30_000);
  report.add(
    "s21.fifteen-seconds",
    S21,
    "the service runs, waits 15 seconds, and stops by itself",
    w.state === "RUNNING" && ran.state === "STOPPED" && ran.ms > 13_000 && ran.ms < 18_000,
    { running: w, stopped: ran },
  );
  sc("start", "TBSERVICE000");
  await waitFor("TBSERVICE000", ["RUNNING"], 15_000);
  await sleep(2000);
  sc("stop", "TBSERVICE000");
  w = await waitFor("TBSERVICE000", ["STOPPED"], 10_000);
  report.add(
    "s21.stop-early",
    S21,
    "stopping it earlier works; the flag is seen within about a second",
    w.state === "STOPPED" && w.ms < 2500,
    w,
  );
  tool("sc.exe", ["delete", "TBSERVICE000"]);
  report.add(
    "s21.sc-delete",
    S21,
    "sc delete TBSERVICE000 removes it",
    !query("TBSERVICE000").exists,
    query("TBSERVICE000"),
  );

  // ---- Sample 22 ------------------------------------------------------------------------
  r = await runExe(exes.sample22, "-install");
  const q1 = sc("qc", "TBSERVICE001").out;
  const q2 = sc("qc", "TBSERVICE002").out;
  report.add(
    "s22.install",
    S22,
    "Install registers both services, sharing a process, on demand",
    noDialog(r) && /WIN32_SHARE_PROCESS/.test(q1) && /WIN32_SHARE_PROCESS/.test(q2) && /DEMAND_START/.test(q2),
    { run: r, qc1: q1, qc2: q2 },
  );
  const key1 = regQuery(`${EVENTLOG_KEY}\\TBSERVICE001`);
  report.add(
    "s22.register-001",
    S22,
    "Install for TBSERVICE001 registers its event-log source, pointing at the EXE",
    key1.code === 0 && key1.out.includes(exes.sample22) && /CategoryCount\s+REG_DWORD\s+0x1\b/.test(key1.out),
    key1.out,
  );
  report.add(
    "s22.no-register-002",
    S22,
    "nothing registers TBSERVICE002's source",
    !regExists(`${EVENTLOG_KEY}\\TBSERVICE002`),
    regQuery(`${EVENTLOG_KEY}\\TBSERVICE002`).out,
  );

  // No password.
  const nopw = sc("start", "TBSERVICE001");
  w = await waitFor("TBSERVICE001", ["STOPPED"], 15_000);
  report.add(
    "s22.no-password",
    S22,
    "started with no arguments, TBSERVICE001 stops at once with exit code &H12345678",
    w.state === "STOPPED" && w.exitCode === 0x12345678,
    { start: nopw.out, wait: w },
  );

  // With the password from sc, as from the Services application's Start parameters.
  sc("start", "TBSERVICE001", "MySecretPassword");
  w = await waitFor("TBSERVICE001", ["RUNNING"], 15_000);
  report.add(
    "s22.password",
    S22,
    "started with the argument MySecretPassword from sc start, TBSERVICE001 runs and opens its pipe",
    w.state === "RUNNING" && (await waitForPipe("WaynesPipe_TBSERVICE001", true, 5000)),
    w,
  );
  sc("start", "TBSERVICE002");
  const w2 = await waitFor("TBSERVICE002", ["RUNNING"], 15_000);
  report.add(
    "s22.shared-process",
    S22,
    "TBSERVICE002 runs in the same process as TBSERVICE001, and opens its own pipe",
    w2.state === "RUNNING" &&
      w2.pid === query("TBSERVICE001").pid &&
      (await waitForPipe("WaynesPipe_TBSERVICE002", true, 5000)),
    { s1: query("TBSERVICE001"), s2: w2 },
  );

  let a = await ask("WaynesPipe_TBSERVICE001", REQUEST.WHAT_IS_YOUR_NAME);
  report.add(
    "s22.ask-name-001",
    S22,
    "WHAT_IS_YOUR_NAME to TBSERVICE001: the reply's ResponseCommandID and ResponseData",
    /WHAT_IS_YOUR_NAME/.test(a.text) && /TBSERVICE001/.test(a.text),
    a,
  );
  a = await ask("WaynesPipe_TBSERVICE002", REQUEST.WHAT_IS_YOUR_NAME);
  report.add("s22.ask-name-002", S22, "WHAT_IS_YOUR_NAME to TBSERVICE002", /TBSERVICE002/.test(a.text), a);
  a = await ask("WaynesPipe_TBSERVICE001", REQUEST.CALCULATE_MD5_Hello);
  report.add(
    "s22.ask-md5",
    S22,
    "CALCULATE_MD5 of Hello: the sample's wrong digest, which the page gives (the MD5 is 8b1a9953...)",
    /CALCULATE_MD5/.test(a.text) && /bd18c1af56d5ab9fe86c9a48114aae58/i.test(a.text),
    a,
  );

  // Pause and continue.
  const pause = sc("pause", "TBSERVICE002");
  w = await waitFor("TBSERVICE002", ["PAUSED"], 10_000);
  report.add("s22.pause", S22, "sc pause TBSERVICE002: PAUSED", w.state === "PAUSED", { pause: pause.out, wait: w });
  report.add(
    "s22.paused-pipe",
    S22,
    "while paused, is the pipe still listed? (a client had connected before: WIP.BugHunt.md)",
    null,
    pipeNames().includes("WaynesPipe_TBSERVICE002"),
  );
  a = await ask("WaynesPipe_TBSERVICE002", REQUEST.WHAT_IS_YOUR_NAME, 3000);
  report.add("s22.paused-no-answer", S22, "while paused, the service answers no request", a.why !== "reply", a);
  sc("continue", "TBSERVICE002");
  w = await waitFor("TBSERVICE002", ["RUNNING"], 10_000);
  await waitForPipe("WaynesPipe_TBSERVICE002", true, 5000);
  await sleep(500);
  a = await ask("WaynesPipe_TBSERVICE002", REQUEST.WHAT_IS_YOUR_NAME);
  report.add(
    "s22.continue",
    S22,
    "sc continue: RUNNING again, and the service answers again",
    w.state === "RUNNING" && /TBSERVICE002/.test(a.text),
    { wait: w, ask: a },
  );
  const pause1 = sc("pause", "TBSERVICE001");
  report.add(
    "s22.no-pause-001",
    S22,
    "TBSERVICE001 does not accept a pause (error 1052)",
    pause1.code !== 0 && /1052/.test(pause1.out),
    pause1.out,
  );

  // QUIT ends TBSERVICE001's message loop.
  a = await ask("WaynesPipe_TBSERVICE001", REQUEST.QUIT, 2000);
  w = await waitFor("TBSERVICE001", ["STOPPED"], 10_000);
  report.add(
    "s22.quit",
    S22,
    "QUIT from a client ends TBSERVICE001's loop, and the service stops; TBSERVICE002 runs on",
    w.state === "STOPPED" && query("TBSERVICE002").state === "RUNNING",
    { ask: a, wait: w, s2: query("TBSERVICE002") },
  );
  sc("stop", "TBSERVICE002");
  w = await waitFor("TBSERVICE002", ["STOPPED"], 10_000);
  report.add("s22.stop-002", S22, "sc stop TBSERVICE002 stops it", w.state === "STOPPED", w);

  // The event log.
  await sleep(1000);
  const ev1 = events("Application", "TBSERVICE001", since);
  const ev2 = events("Application", "TBSERVICE002", since);
  report.add(
    "s22.events-001",
    S22,
    "TBSERVICE001's entries show the message table's text: TBSERVICE001 service started, Information",
    /TBSERVICE001 service started/.test(ev1) && /Level: Information/.test(ev1),
    eventBlocks(ev1).slice(0, 3).join("\n----\n"),
  );
  report.add(
    "s22.events-password",
    S22,
    "the start with no password wrote an Error entry: Incorrect password service startup failed",
    /Level: Error/.test(ev1) && /Incorrect password service startup failed/.test(ev1),
    eventBlocks(ev1)
      .filter((b) => /Level: Error/.test(b))
      .join("\n----\n"),
  );
  report.add(
    "s22.events-002",
    S22,
    "TBSERVICE002's entries, from a source nobody registered: no message text",
    ev2.length > 0 && !/TBSERVICE002 service started/.test(ev2),
    eventBlocks(ev2).slice(0, 2).join("\n----\n"),
  );
  const scm = eventBlocks(events("System", "Service Control Manager", since)).filter((b) =>
    /TBSERVICE00|tbFirstService|tbErrorProbe/i.test(b),
  );
  const ids = scm.map((b) => /Event ID: (\d+)/.exec(b)?.[1]);
  report.add(
    "s22.scm-events",
    DEBUG,
    "the SCM wrote 7045 for each install and 7023 (%%305419896) for TBSERVICE001's refused start, nothing else",
    ids.length > 0 &&
      ids.every((id) => id === "7045" || id === "7023") &&
      scm.some((b) => /Event ID: 7023/.test(b) && /TBSERVICE001/.test(b) && /%%305419896/.test(b)),
    scm.map((b) => b.replace(/\r/g, "").split("\n").slice(0, 18).join("\n")).join("\n----\n"),
  );

  // Uninstall, as the form's two buttons do it.
  r = await runExe(exes.sample22, "-uninstall");
  report.add(
    "s22.uninstall",
    S22,
    "Uninstall removes both services",
    noDialog(r) && !query("TBSERVICE001").exists && !query("TBSERVICE002").exists,
    r,
  );
  report.add(
    "s22.registrations-stay",
    S22,
    "after Uninstall, TBSERVICE001's registration stays, and TBSERVICE002's now exists",
    regExists(`${EVENTLOG_KEY}\\TBSERVICE001`) && regExists(`${EVENTLOG_KEY}\\TBSERVICE002`),
    null,
  );
  const del1 = tool("reg.exe", ["delete", `${EVENTLOG_KEY}\\TBSERVICE001`, "/f"]);
  const del2 = tool("reg.exe", ["delete", `${EVENTLOG_KEY}\\TBSERVICE002`, "/f"]);
  report.add(
    "s22.reg-delete",
    S22,
    "reg delete removes the two registrations",
    del1.code === 0 && del2.code === 0 && !SOURCES.some((s) => regExists(`${EVENTLOG_KEY}\\${s}`)),
    { del1: del1.out, del2: del2.out },
  );

  // ---- An unhandled error in a service ---------------------------------------------------
  const probeLog = path.join(dir, "bin", "probe.log");
  rmSync(probeLog, { force: true });
  r = await runExe(exes.errorProbe, "-install");
  sc("start", "tbErrorProbe");
  w = await waitFor("tbErrorProbe", ["RUNNING", "STOPPED"], 15_000);
  await sleep(10_000);
  const afterError = query("tbErrorProbe");
  const pidAlive = afterError.pid
    ? /\d/.test(tool("tasklist.exe", ["/FI", `PID eq ${afterError.pid}`, "/NH"]).out)
    : false;
  const probeLines = existsSync(probeLog) ? readFileSync(probeLog, "utf8").trim().split(/\r?\n/) : [];
  report.add(
    "error.state",
    DEBUG,
    "an unhandled error in EntryPoint after RUNNING: ten seconds later still RUNNING, the process alive, no line after the error",
    afterError.state === "RUNNING" && pidAlive && probeLines.at(-1) === "raising",
    { install: r, first: w, after: afterError, pidAlive, log: probeLines },
  );
  report.add(
    "error.curdir",
    FIRST,
    "the SCM starts a service in the System32 folder; App.Path is the EXE's folder",
    /^curdir: .*\\system32$/i.test(probeLines.find((l) => l.startsWith("curdir:")) ?? "") &&
      probeLines.includes(`app.path: ${path.dirname(exes.errorProbe)}`),
    probeLines,
  );
  const stopProbe = sc("stop", "tbErrorProbe");
  w = await waitFor("tbErrorProbe", ["STOPPED"], 15_000);
  report.add(
    "error.stop",
    DEBUG,
    "sc stop after the unhandled error reaches ChangeState, whose own report stops the service",
    w.state === "STOPPED" && /control 1/.test(existsSync(probeLog) ? readFileSync(probeLog, "utf8") : ""),
    { stop: stopProbe.out, wait: w, log: existsSync(probeLog) ? readFileSync(probeLog, "utf8") : "" },
  );
  if (w.state !== "STOPPED" && afterError.pid) tool("taskkill.exe", ["/PID", String(afterError.pid), "/F"]);
  await waitFor("tbErrorProbe", ["STOPPED"], 10_000);
  const probeEvents = eventBlocks(events("System", "Service Control Manager", since)).filter((b) =>
    /tbErrorProbe/i.test(b),
  );
  report.add(
    "error.scm-events",
    DEBUG,
    "about tbErrorProbe the SCM wrote only its 7045: nothing for the unhandled error",
    probeEvents.length > 0 && probeEvents.every((b) => /Event ID: 7045/.test(b)),
    probeEvents.map((b) => /Event ID: \d+/.exec(b)?.[0]).join(", "),
  );
  await runExe(exes.errorProbe, "-uninstall");
  rmSync(probeLog, { force: true });
} finally {
  cleaning = true;
  await cleanUp();
  const left = SERVICES.filter((s) => query(s).exists);
  const leftKeys = SOURCES.filter((s) => regExists(`${EVENTLOG_KEY}\\${s}`));
  report.add(
    "cleanup",
    "-",
    "every service and event-log source of the run is removed",
    !left.length && !leftKeys.length,
    { services: left, sources: leftKeys },
  );
}

console.log(`\nwritten to ${report.file}`);
if (report.failed.length) {
  console.log(`failed: ${report.failed.map((c) => c.id).join(", ")}`);
  process.exit(1);
}
console.log("every check passed");
