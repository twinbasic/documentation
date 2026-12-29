// Unit tests for listen (scripts/lib/tb-cdp.mjs), through which every listener for an IDE's
// protocol events goes, and a check that none goes around it.
//
// The IDE automation protocol (WIP.md) delivers only the events a connection asked for. A
// listener added with `c.on` alone works over a DevTools port and would hear nothing there, with
// no error to say so, so the check refuses an event's name compared anywhere but in listen's
// callers' own names.
//
// Runs with a bare `node --test test/listen.test.mjs`: no tree, no IDE.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { listen } from "../scripts/lib/tb-cdp.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// A connection that delivers only what it was asked for: `on` returns a remover, and subscribe and
// unsubscribe are recorded. `asks: false` is a DevTools connection, which has neither.
function fakeConnection({ asks = true } = {}) {
  const listeners = [];
  const calls = [];
  const c = {
    calls,
    on(f) {
      listeners.push(f);
      return () => {
        const at = listeners.indexOf(f);
        if (at >= 0) listeners.splice(at, 1);
      };
    },
    emit(method, params = {}) {
      for (const f of [...listeners]) f({ method, params });
    },
    listening: () => listeners.length,
  };
  if (asks) {
    c.subscribe = async (name) => {
      calls.push(["subscribe", name]);
      return null;
    };
    c.unsubscribe = async (name) => {
      calls.push(["unsubscribe", name]);
      return null;
    };
  }
  return c;
}

describe("listen", () => {
  test("asks for each name once, and gives it up when its last listener goes", async () => {
    const c = fakeConnection();
    const a = [];
    const b = [];
    const offA = await listen(c, ["X.one", "X.two"], (p, m) => a.push([m, p.n]));
    const offB = await listen(c, "X.one", (p) => b.push(p.n));
    assert.deepEqual(c.calls, [
      ["subscribe", "X.one"],
      ["subscribe", "X.two"],
    ]);
    c.emit("X.one", { n: 1 });
    c.emit("X.two", { n: 2 });
    c.emit("X.three", { n: 3 });
    assert.deepEqual(a, [
      ["X.one", 1],
      ["X.two", 2],
    ]);
    assert.deepEqual(b, [1]);
    await offA();
    assert.deepEqual(c.calls.slice(2), [["unsubscribe", "X.two"]]);
    c.emit("X.one", { n: 4 });
    assert.deepEqual(b, [1, 4]);
    assert.equal(a.length, 2);
    await offB();
    await offB();
    assert.deepEqual(c.calls.slice(3), [["unsubscribe", "X.one"]]);
    assert.equal(c.listening(), 0);
  });

  test("adds its listener and sends its requests before it returns", () => {
    const c = fakeConnection();
    const seen = [];
    const pending = listen(c, ["X.one", "X.two"], (p) => seen.push(p.n));
    // nothing awaited yet: an event of a domain enabled now is heard
    assert.deepEqual(
      c.calls.map(([, n]) => n),
      ["X.one", "X.two"],
    );
    c.emit("X.one", { n: 1 });
    assert.deepEqual(seen, [1]);
    return pending;
  });

  test("works on a connection with no subscribe or unsubscribe", async () => {
    const c = fakeConnection({ asks: false });
    const seen = [];
    const off = await listen(c, "X.one", (p) => seen.push(p.n));
    c.emit("X.one", { n: 1 });
    await off();
    c.emit("X.one", { n: 2 });
    assert.deepEqual(seen, [1]);
  });

  test("a failed unsubscribe, on a closed connection, is not an error", async () => {
    const c = fakeConnection();
    c.unsubscribe = async () => {
      throw new Error("the connection is closed");
    };
    const off = await listen(c, "X.one", () => {});
    await off();
  });
});

// The files the check reads: the tooling's JavaScript, not what is vendored or installed.
const TREES = ["scripts", "test", "lib", "builder", "book", "plugins", "eval", "wisdom", "indexer"];
const SKIP = new Set(["node_modules", "llvm-cache", "ide-js"]);

// Files that compare the names of protocol *commands* a fake page was sent, which no listener
// receives, and the reason each is allowed.
const ALLOWED = new Map([
  ["test/ide-folders.test.mjs", "its fake page records the commands checkDefaults sends"],
  ["test/svgshot.test.mjs", "its fake page answers the commands the capture sends"],
]);

// A `.method` compared, equal or not, with an event's name ("Domain.event"): what a listener for
// protocol events written around listen tests.
const COMPARED = /\.method\s*[!=]==?\s*["'`][A-Z][A-Za-z]*\.[a-z][A-Za-z]*["'`]/;

function* sources(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* sources(p);
    else if (/\.m?js$/.test(e.name)) yield p;
  }
}

test("every listener for protocol events goes through listen", () => {
  const found = [];
  for (const tree of TREES) {
    let files;
    try {
      files = [...sources(path.join(ROOT, tree))];
    } catch {
      continue; // a tree a checkout does not have
    }
    for (const file of files) {
      const rel = path.relative(ROOT, file).split(path.sep).join("/");
      if (ALLOWED.has(rel)) continue;
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (COMPARED.test(line)) found.push(`${rel}:${i + 1}: ${line.trim()}`);
        });
    }
  }
  assert.deepEqual(
    found,
    [],
    "a protocol event's name compared outside listen (scripts/lib/tb-cdp.mjs): on a connection " +
      "that delivers only what was asked for, such a listener hears nothing. Use listen(c, name, f) instead",
  );
});
