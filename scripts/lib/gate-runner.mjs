// What scripts/run_gates.mjs is made of: which gates it runs and in what order
// it starts them (planGates), and running them on a number of lanes at once,
// each gate's output kept until it ends (runGates).
//
// Every export here does its work when called, never on import.

import { spawn, spawnSync } from "node:child_process";

/**
 * The gates to run, from `gates` (gate-roster.mjs's setGates, for the sets
 * chosen): `pre`, the preconditions, run first and alone, in the order
 * `preconditions` names them; and `rest`, the others, started in the order
 * `first` names them and then in the list's order. A name in either list that
 * is not among `known`, the names of every gate of every set, is an error: a
 * stale name would otherwise stop doing its work without a word. A known name
 * whose set was not chosen is passed over.
 */
export function planGates(gates, { preconditions = [], first = [], known = gates.map((g) => g.script) } = {}) {
  for (const name of [...preconditions, ...first]) {
    if (!known.includes(name)) throw new Error(`run_gates names ${name}, which no set of gates.mjs lists`);
  }
  const byName = new Map(gates.map((g) => [g.script, g]));
  const pre = preconditions.filter((n) => byName.has(n)).map((n) => byName.get(n));
  const early = first.filter((n) => !preconditions.includes(n) && byName.has(n)).map((n) => byName.get(n));
  const taken = new Set([...pre, ...early]);
  return { pre, rest: [...early, ...gates.filter((g) => !taken.has(g))] };
}

// Ends a gate's process and every process it started. On Windows, taskkill
// with /T ends the tree by its root's pid. Elsewhere the gate leads a process
// group of its own (detached), which a negative pid names whole.
function killTree(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
  } else {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // already gone
    }
  }
}

/**
 * Runs `gates`, each `{script, argv}`, as `node <argv...>` in `cwd`, at most
 * `jobs` at a time, starting them in the order given. A gate's stdout and
 * stderr are kept together, in the order they arrive, and handed to
 * `onFinish(result)` when it ends, so that what it printed is never mixed
 * with another gate's. A gate still running after `timeoutMs` is ended, with
 * the processes it started, and counts as failed.
 *
 * A result is `{gate, code, signal, timedOut, ms, output, ok}`. Resolves to
 * the results in the order the gates ended. `stop()` on the returned handle
 * ends every running gate and starts no other.
 */
export function runGates(gates, { jobs, timeoutMs, cwd, env = process.env, onFinish = () => {} }) {
  const queue = [...gates];
  const running = new Set();
  const results = [];
  let stopped = false;
  let finish;
  const done = new Promise((resolve) => {
    finish = resolve;
  });

  const startNext = () => {
    while (!stopped && running.size < jobs && queue.length) start(queue.shift());
    if (!running.size && (stopped || !queue.length)) finish(results);
  };

  function start(gate) {
    const began = performance.now();
    const child = spawn(process.execPath, gate.argv, {
      cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      detached: process.platform !== "win32",
      windowsHide: true,
    });
    const chunks = [];
    child.stdout.on("data", (c) => chunks.push(c));
    child.stderr.on("data", (c) => chunks.push(c));
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, timeoutMs);
    const entry = { child, timer };
    running.add(entry);
    let ended = false;
    const end = (code, signal, error) => {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      running.delete(entry);
      let output = Buffer.concat(chunks).toString("utf8");
      if (error) output += `${output && !output.endsWith("\n") ? "\n" : ""}run_gates: ${error.message}\n`;
      const result = {
        gate,
        code,
        signal,
        timedOut,
        ms: performance.now() - began,
        output,
        ok: code === 0 && !timedOut && !error,
      };
      results.push(result);
      onFinish(result);
      startNext();
    };
    // `close` comes once both pipes are drained, so the output is whole.
    child.on("close", (code, signal) => end(code, signal, null));
    child.on("error", (err) => end(null, null, err));
  }

  startNext();
  return {
    done,
    stop() {
      stopped = true;
      for (const { child } of running) killTree(child);
    },
  };
}
