// Unit tests for scripts/lib/tb-automation.mjs, the client of the IDE automation protocol, with no
// IDE: the forms its compileProject gives a compile's answer in, which must be the CDP code's (the
// sweep sorts rows by them), its arguments' template, and the pipe client against a stand-in
// server on a pipe of the test's own.
//
// Runs with a bare `node --test test/tb-automation.test.mjs`: no tree, no IDE, no exe. Off Windows
// the pipe client's tests are skipped and the rest run.

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import net from "node:net";
import { describe, test } from "node:test";
import {
  TBLAUNCH_ARGS,
  connect,
  countsOf,
  ideArgs,
  pipePath,
  rowText,
  sameProject,
} from "../scripts/lib/tb-automation.mjs";

describe("the forms of a compile's answer", () => {
  test("a row is the problems panel's: the code before the message, whitespace collapsed", () => {
    const p = {
      severity: 1,
      file: "/Sources/S000004.twin",
      line: 3,
      column: 5,
      code: "TB5182",
      message: "Syntax error.  No handler for\tthis symbol ",
    };
    assert.equal(rowText(p), "{ERROR} /Sources/S000004.twin [3,5]: TB5182 Syntax error. No handler for this symbol");
  });

  test("a row with no code is the message alone, and each severity has its label", () => {
    const row = (severity) => rowText({ severity, file: "/a.twin", line: 1, column: 1, message: "m" });
    assert.deepEqual([1, 2, 3, 4, 9].map(row), [
      "{ERROR} /a.twin [1,1]: m",
      "{WARNING} /a.twin [1,1]: m",
      "{INFO} /a.twin [1,1]: m",
      "{HINT} /a.twin [1,1]: m",
      "{SEVERITY9} /a.twin [1,1]: m",
    ]);
  });

  test("counts are in the CDP code's order: errors, warnings, hints, infos", () => {
    assert.deepEqual(countsOf({ infos: 4, hints: 3, warnings: 2, errors: 1 }), [1, 2, 3, 4]);
  });
});

describe("the IDE's arguments", () => {
  const fill = { pipe: "P", profile: "C:\\prof", project: "C:\\work\\b0" };

  test("tblaunch's template is filled in place", () => {
    assert.deepEqual(ideArgs(TBLAUNCH_ARGS, fill), [
      "ide",
      "C:\\work\\b0",
      "--automation",
      "P",
      "--profile",
      "C:\\prof",
    ]);
  });

  test("a template without {project} gets the project first", () => {
    assert.deepEqual(ideArgs(["--automation", "{pipe}"], fill), ["C:\\work\\b0", "--automation", "P"]);
  });

  test("a project is matched by name, in any case, with or without its extension", () => {
    assert.ok(sameProject("C:\\Users\\x\\AppData\\Local\\tblaunch\\trees\\B0.twinproj", "C:\\work\\b0"));
    assert.ok(sameProject("C:\\work\\b0", "C:\\work\\b0"));
    assert.ok(!sameProject("C:\\work\\b1", "C:\\work\\b0"));
  });
});

// The pipes are Windows named pipes. Elsewhere (CI runs on Linux) Node would read the name as a
// Unix socket's path and make the socket in the working folder, which tests nothing about the pipe.
describe("the pipe client", { skip: process.platform !== "win32" && "named pipes are Windows'" }, () => {
  // A server that sends `hello`, answers each request with its method and params, and sends an
  // event before the answer to `later`, so that the client has to keep the two apart.
  async function server() {
    const name = `tbdocs-test-${process.pid}-${randomBytes(4).toString("hex")}`;
    const srv = net.createServer((sock) => {
      sock.setEncoding("utf8");
      sock.write(`${JSON.stringify({ event: "hello", params: { capabilities: ["x"] } })}\n`);
      let buf = "";
      sock.on("data", (d) => {
        buf += d;
        for (let at = buf.indexOf("\n"); at >= 0; at = buf.indexOf("\n")) {
          const req = JSON.parse(buf.slice(0, at));
          buf = buf.slice(at + 1);
          if (req.method === "later") sock.write(`${JSON.stringify({ event: "tick", params: { n: 1 } })}\n`);
          if (req.method === "bye") {
            sock.end();
            continue;
          }
          // Two lines in one write, the second unfinished until the next.
          const answer = JSON.stringify({ id: req.id, result: { method: req.method, params: req.params ?? null } });
          sock.write(`${answer.slice(0, 5)}`);
          setTimeout(() => sock.write(`${answer.slice(5)}\n`), 5);
        }
      });
    });
    await new Promise((resolve) => srv.listen(pipePath(name), resolve));
    return { name, close: () => new Promise((resolve) => srv.close(resolve)) };
  }

  test("reads the hello, answers requests by id, and keeps events for whoever waits for them", async () => {
    const s = await server();
    const c = await connect(s.name, { timeout: 5000 });
    try {
      const hello = await c.event("hello", { timeout: 2000 });
      assert.deepEqual(hello.params.capabilities, ["x"]);
      const a = await c.request("echo", { v: 1 }, { timeout: 2000 });
      assert.deepEqual(a.result, { method: "echo", params: { v: 1 } });
      const b = await c.request("later", undefined, { timeout: 2000 });
      assert.equal(b.result.method, "later");
      // The event came before the answer, and is still there to be taken, once.
      const tick = await c.event("tick", { timeout: 2000 });
      assert.equal(tick.params.n, 1);
      await assert.rejects(c.event("tick", { timeout: 100 }), /did not come within 100 ms/);
    } finally {
      c.close();
      await s.close();
    }
  });

  test("a wait ends with an error when the pipe closes", async () => {
    const s = await server();
    const c = await connect(s.name, { timeout: 5000 });
    try {
      c.send({ id: 99, method: "bye" });
      await assert.rejects(c.event("never", { timeout: 5000 }), /the pipe closed before the event never came/);
      assert.ok(c.closed);
    } finally {
      c.close();
      await s.close();
    }
  });

  test("connecting to a pipe that never appears fails after its timeout", async () => {
    const started = Date.now();
    await assert.rejects(connect(`tbdocs-test-none-${randomBytes(4).toString("hex")}`, { timeout: 300 }), {
      code: "ENOENT",
    });
    assert.ok(Date.now() - started >= 250);
  });
});
