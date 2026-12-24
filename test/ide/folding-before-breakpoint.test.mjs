// A request for a file's folding ranges names a version of the file (docVersion), and the compiler
// holds it until the change that makes that version has come. A change that carries text ends
// the wait. A change that carries only breakpoints does not: the request stays unanswered, and
// the next change with text ends it with no result.
//
// The IDE sends such a change when a breakpoint is set in a file that has not been edited since
// it was opened: the file's version goes from 0 to 2, and the change names 2 and carries no text
// (ourChangeContentHandler, called with the breakpoints alone). It sends the change from a
// setTimeout(0), and Monaco's folding provider asks from a timer of its own some 200 to 500 ms
// after a file is opened, so a breakpoint set in that time can have the request leave first. The
// page then has no folding ranges for the file until the next edit asks again.
//
// The scenario first records what the page itself sends for a file opened and a breakpoint set.
// Then it is a second client of the compiler's, beside the page, so that it decides the order:
// it sends the folding request and the change 20 ms apart, the request first or the change
// first, turn about, and beside them the request before an edit with text.
//
// The test not named `control` asserts bugs/folding-before-breakpoint-unanswered. If it
// fails after an IDE update, the compiler has changed: remove the entry in BUGS-TO-REPORT.md,
// and then this file and its project.
//
// Run it with ide-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import net from "node:net";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { sleep } from "../../scripts/lib/tb-ide.mjs";
import { openFile, pressKey, setCursor, waitFor } from "../../scripts/lib/tb-operate.mjs";
import { scenario } from "../addin/scenario.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.join(HERE, "probes", "folding-before-breakpoint");
const FILE = "/FoldingBeforeBreakpointProbe/Sources/Startup.twin";
const MARKED = "Debug.Print i";
const WAYS = ["change first", "request first", "request before text"];
const TRIES = 8 * WAYS.length;
const APART_MS = 20;
const ANSWER_MS = 20 * 1000;
// How long a folding request is waited for before it is counted as unanswered; the first one
// sent before its breakpoint change is given LONG_MS.
const UNANSWERED_MS = 2 * 1000;
const LONG_MS = 10 * 1000;

// Records in __sent each message the page sends the compiler on the language connection: the
// method, the version it names, whether it carries text, its breakpoints, and whether it was
// answered.
const RECORD_JS = `(() => {
  const sent = (window.__sent = []);
  for (const kind of ["request", "event"]) {
    const send = lspSocket[kind].bind(lspSocket);
    lspSocket[kind] = (method, params, done) => {
      const row = {
        method,
        version: params?.textDocument?.version ?? params?.docVersion,
        text: params && "contentChanges" in params ? (params.contentChanges === null ? "none" : "whole") : undefined,
        breakpoints: params?.simpleBreakpoints,
        answered: false,
      };
      sent.push(row);
      return send(method, params, done && ((a) => {
        row.answered = true;
        return done(a);
      }));
    };
  }
})()`;
// The answered rows of one method, as JSON, or "" while there are fewer than `n`.
const ANSWERED_JS = (method, n) => `(() => {
  const rows = __sent.filter((r) => r.method === ${JSON.stringify(method)} && r.answered);
  return rows.length >= ${n} ? JSON.stringify(rows) : "";
})()`;

function frame(text) {
  const payload = Buffer.from(text, "utf8");
  const n = payload.length;
  assert.ok(n < 65536, "a message over 64 KB");
  const head = n < 126 ? Buffer.from([0x81, 0x80 | n]) : Buffer.from([0x81, 0x80 | 126, n >> 8, n & 255]);
  const mask = randomBytes(4);
  const body = Buffer.alloc(n);
  for (let i = 0; i < n; i++) body[i] = payload[i] ^ mask[i & 3];
  return Buffer.concat([head, mask, body]);
}

// How many ranges an answer holds: -1 for no answer, -2 for an answer with no result.
const ranges = (answer) =>
  answer === null ? -1 : /"result":\[/.test(answer) ? (answer.match(/"startLine":/g) || []).length : -2;

// A client on a socket of its own, so that the order of what reaches the compiler is the scenario's to say.
async function connect(url) {
  const u = new URL(url);
  const sock = net.connect(Number(u.port), "127.0.0.1");
  await new Promise((ok, no) => {
    sock.once("connect", ok);
    sock.once("error", no);
  });
  sock.setNoDelay(true);
  sock.write(
    `GET ${u.pathname} HTTP/1.1\r\nHost: localhost:${u.port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
      `Sec-WebSocket-Key: ${randomBytes(16).toString("base64")}\r\nSec-WebSocket-Version: 13\r\n\r\n`,
  );
  let buf = Buffer.alloc(0);
  let upgraded = false;
  let failed = null;
  let fragments = [];
  const waiting = new Map();
  const late = new Map();
  sock.on("error", (e) => {
    failed = e;
  });
  sock.on("data", (d) => {
    buf = Buffer.concat([buf, d]);
    if (!upgraded) {
      const end = buf.indexOf("\r\n\r\n");
      if (end < 0) return;
      if (!/^HTTP\/1\.1 101/.test(buf.subarray(0, end).toString())) {
        failed = new Error("the compiler refused the connection");
        return;
      }
      upgraded = true;
      buf = buf.subarray(end + 4);
    }
    for (;;) {
      if (buf.length < 2) return;
      let n = buf[1] & 127;
      let at = 2;
      if (n === 126) {
        if (buf.length < 4) return;
        n = buf.readUInt16BE(2);
        at = 4;
      } else if (n === 127) {
        if (buf.length < 10) return;
        n = Number(buf.readBigUInt64BE(2));
        at = 10;
      }
      if (buf.length < at + n) return;
      const fin = (buf[0] & 128) !== 0;
      const op = buf[0] & 15;
      fragments.push(buf.subarray(at, at + n));
      buf = buf.subarray(at + n);
      if (op >= 8) fragments = [];
      if (op >= 8 || !fin) continue;
      const text = Buffer.concat(fragments).toString("utf8");
      fragments = [];
      const id = /"id":"?(\d+)/.exec(text.slice(0, 120))?.[1];
      if (waiting.has(id)) waiting.get(id)(text);
      else if (id) late.set(id, text);
      waiting.delete(id);
    }
  });
  return {
    send: (bytes) => sock.write(bytes),
    close: () => sock.destroy(),
    // The answer that came for this id after its wait had ended, or undefined.
    late: (id) => late.get(String(id)),
    // The answer to the message of this id. After `ms` without one: null when `orNull`, else a throw.
    answer: (id, what, { ms = ANSWER_MS, orNull = false } = {}) =>
      new Promise((ok, no) => {
        const limit = setTimeout(() => {
          waiting.delete(String(id));
          if (failed) no(failed);
          else if (orNull) ok(null);
          else no(new Error(`the compiler did not answer ${what} in ${ms / 1000} s`));
        }, ms);
        waiting.set(String(id), (text) => {
          clearTimeout(limit);
          ok(text);
        });
      }),
  };
}

scenario("a folding request that reaches the compiler before a breakpoint change with no text", (lane) => {
  let ws;
  let opened;
  let pageChange;
  let tries;
  let fileRanges;

  before(async () => {
    const c = await lane.open(PROJECT);

    // What the page sends: the folding request of a file just opened, then the change a
    // breakpoint makes, set and taken out again.
    await c.evaluate(RECORD_JS);
    await openFile(c, FILE);
    const asked = await waitFor(c, (cc) => cc.evaluate(ANSWERED_JS("textDocument/foldingRange", 1)), {
      timeout: 10000,
      interval: 50,
    });
    assert.ok(asked, "the page asked for no folding ranges within 10 s of opening the file");
    opened = JSON.parse(asked)[0];
    const original = await c.evaluate("editor.getModel().getValue()");
    const eol = original.includes("\r\n") ? "\r\n" : "\n";
    const marked = original.split(eol).findIndex((l) => l.trim() === MARKED) + 1;
    assert.ok(marked > 0, `${FILE} has no line "${MARKED}"`);
    for (const n of [1, 2]) {
      await setCursor(c, marked, 9);
      await pressKey(c, "F9");
      const changes = await waitFor(c, (cc) => cc.evaluate(ANSWERED_JS("textDocument/didChangeV2", n)), {
        timeout: 10000,
        interval: 50,
      });
      assert.ok(changes, `the page sent no change within 10 s of F9 (${n})`);
      if (n === 1) pageChange = JSON.parse(changes)[0];
    }
    console.log(`the page's folding request after opening the file: ${JSON.stringify(opened)}`);
    console.log(`the page's change for a breakpoint set in it: ${JSON.stringify(pageChange)}`);

    const url = await c.evaluate("lspSocket.webSocket?.url");
    assert.match(url ?? "", /^ws:\/\/localhost:\d+\//, "the page's connection to the compiler has no address");
    ws = await connect(url);
    let id = 200000;
    // A change as the page sends it: its header, and after it the whole text when it has one.
    const change = (version, { text = null, breakpoints } = {}) => {
      const json = JSON.stringify({
        id: ++id,
        method: "textDocument/didChangeV2",
        params: {
          textDocument: { uri: `twinbasic:${FILE}`, version },
          contentChanges: text === null ? null : "",
          simpleBreakpoints: breakpoints,
          isActiveEditor: true,
          caretColumn: 9,
          caretLine: marked,
          activeDebugLines: [],
        },
      });
      return { id, bytes: frame(`:${Buffer.byteLength(json)},${json}${text ?? ""}`) };
    };
    // The request Monaco's folding provider sends for the file at this version.
    const folding = (version) => {
      const json = JSON.stringify({
        id: ++id,
        method: "textDocument/foldingRange",
        params: { textDocument: { uri: `twinbasic:${FILE}` }, docVersion: version },
      });
      return { id, bytes: frame(json) };
    };
    const sendChange = async (version, what) => {
      const m = change(version, what);
      const got = ws.answer(m.id, "a change");
      ws.send(m.bytes);
      await got;
    };

    // Versions far above the page's own. What the file's answer holds, asked for with nothing
    // on its way.
    let version = 60000;
    await sendChange(version, { text: original });
    const plain = folding(version);
    const gotPlain = ws.answer(plain.id, "a folding request");
    ws.send(plain.bytes);
    fileRanges = ranges(await gotPlain);

    tries = [];
    for (let n = 1; n <= TRIES; n++) {
      const way = WAYS[(n - 1) % WAYS.length];
      version += 2;
      const q = folding(version);
      const m =
        way === "request before text"
          ? change(version, { text: original })
          : change(version, { breakpoints: [marked] });
      const ms = way === "request first" && n <= WAYS.length ? LONG_MS : UNANSWERED_MS;
      const gotRanges = ws.answer(q.id, "a folding request", { ms, orNull: true });
      const gotChange = ws.answer(m.id, "a change");
      ws.send(way === "change first" ? m.bytes : q.bytes);
      await sleep(APART_MS);
      ws.send(way === "change first" ? q.bytes : m.bytes);
      const [answer] = await Promise.all([gotRanges, gotChange]);
      // An edit with text, and the breakpoint taken out: what the unanswered request gets then.
      await sendChange(version + 1, { text: original });
      await sendChange(version + 1, { breakpoints: [] });
      const after = ws.late(q.id);
      tries.push({
        n,
        way,
        ranges: ranges(answer),
        waited: answer === null ? ms : 0,
        afterText: after === undefined ? "nothing" : ranges(after),
      });
    }
    ws.close();
    console.log(`the file has ${fileRanges} folding ranges`);
    for (const way of WAYS) {
      const of = tries.filter((t) => t.way === way);
      console.log(`ranges answered, ${way}: ${of.map((t) => t.ranges).join(" ")}`);
    }
    const unanswered = tries.filter((t) => t.ranges === -1);
    console.log(
      `unanswered after ${[...new Set(unanswered.map((t) => t.waited / 1000))].join(" and ")} s: ${unanswered.length}`,
    );
    console.log(`  what each got once an edit with text came: ${unanswered.map((t) => t.afterText).join(" ")}`);
  });

  test("control: a breakpoint set in a file just opened raises its version in a change with no text", () => {
    assert.equal(pageChange.text, "none", JSON.stringify(pageChange));
    assert.equal(pageChange.breakpoints?.length, 1, JSON.stringify(pageChange));
    assert.ok(pageChange.version > opened.version, `${pageChange.version} after ${opened.version}`);
  });

  test("control: sent after the breakpoint change, every folding request is answered", () => {
    assert.deepEqual(
      tries.filter((t) => t.way === "change first" && t.ranges !== fileRanges),
      [],
    );
  });

  test("control: sent before an edit with text, every folding request is answered once the edit has come", () => {
    assert.deepEqual(
      tries.filter((t) => t.way === "request before text" && t.ranges !== fileRanges),
      [],
    );
  });

  test("sent before the breakpoint change that makes its version, a folding request is never answered with ranges", () => {
    const first = tries.filter((t) => t.way === "request first");
    // No answer when the change comes, and one with no result when an edit with text comes.
    assert.deepEqual(
      first.filter((t) => t.ranges !== -1 || t.afterText !== -2),
      [],
    );
  });
});
