// When a key opens the completion list, the IDE asks the compiler for the list at once and sends
// the edit that key made a moment later (ourChangeContentHandler sends it from a setTimeout(0)).
// The request names the version of the text the edit makes, and the compiler holds it until that
// edit has come. When the two reach the compiler together, it answers now and then without the
// edit: after "InStr(" that is the list of every name in scope, some 1,500 entries, where the
// list for the new text has one. The first pair a compiler gets is answered so nearly every time.
//
// The scenario is a second client of the compiler's, beside the page, so that it decides what
// reaches the compiler together: it sends the request and the edit the page sends for a "(" typed
// after "i = InStr", in one write or 20 ms apart, turn about, and puts the text back after each.
//
// The test not named `control` asserts bugs/completion-with-edit-wrong-list. If it fails after an
// IDE update, the compiler has changed: remove the entry in BUGS-TO-REPORT.md, and then this file
// and its project.
//
// Run it with ide-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import net from "node:net";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { sleep } from "../../scripts/lib/tb-ide.mjs";
import { openFile } from "../../scripts/lib/tb-operate.mjs";
import { scenario } from "../addin/scenario.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.join(HERE, "probes", "completion-before-edit");
const FILE = "/CompletionBeforeEditProbe/Sources/Startup.twin";
const AFTER = "Dim i As Long";
const ADDED = "        i = InStr(";
const TRIES = 40;
const APART_MS = 20;
const ANSWER_MS = 20 * 1000;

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

// A client on a socket of its own, so that what one write holds is the scenario's to say.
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
      waiting.get(id)?.(text);
      waiting.delete(id);
    }
  });
  return {
    send: (bytes) => sock.write(bytes),
    close: () => sock.destroy(),
    // The answer to the message of this id, or a throw after ANSWER_MS without one.
    answer: (id, what) =>
      new Promise((ok, no) => {
        const limit = setTimeout(
          () => no(failed ?? new Error(`the compiler did not answer ${what} in ${ANSWER_MS / 1000} s`)),
          ANSWER_MS,
        );
        waiting.set(String(id), (text) => {
          clearTimeout(limit);
          ok(text);
        });
      }),
  };
}

const entries = (answer) => (answer.match(/"l":/g) || []).length;

scenario("a completion request that reaches the compiler together with its edit", (lane) => {
  let ws;
  let tries;
  let forOld;
  let forNew;

  before(async () => {
    const c = await lane.open(PROJECT);
    await openFile(c, FILE);
    const url = await c.evaluate("lspSocket.webSocket?.url");
    assert.match(url ?? "", /^ws:\/\/localhost:\d+\//, "the page's connection to the compiler has no address");
    const original = await c.evaluate("editor.getModel().getValue()");
    const eol = original.includes("\r\n") ? "\r\n" : "\n";
    const lines = original.split(eol);
    const at = lines.findIndex((l) => l.trim() === AFTER) + 1; // the added line, counted from 0
    assert.ok(at > 0, `${FILE} has no line "${AFTER}"`);
    const changed = [...lines.slice(0, at), ADDED, ...lines.slice(at)].join(eol);

    ws = await connect(url);
    let id = 100000;
    // The edit as the page sends it: the whole new text after its header.
    const edit = (version, text) => {
      const json = JSON.stringify({
        id: ++id,
        method: "textDocument/didChangeV2",
        params: {
          textDocument: { uri: `twinbasic:${FILE}`, version },
          contentChanges: "",
          isActiveEditor: true,
          caretColumn: ADDED.length + 1,
          caretLine: at + 1,
          activeDebugLines: [],
        },
      });
      return { id, bytes: frame(`:${Buffer.byteLength(json)},${json}${text}`) };
    };
    // The request the page sends when "(" is typed at the end of the added line.
    const completion = (version) => {
      const json = JSON.stringify({
        id: ++id,
        method: "textDocument/completion",
        params: {
          textDocument: { uri: FILE, version },
          position: { line: at, character: ADDED.length },
          context: { triggerCharacter: "(" },
          origCaretLine: at + 1,
          origCaretColumn: ADDED.length + 1,
        },
      });
      return { id, bytes: frame(json) };
    };
    const sendEdit = async (version, text) => {
      const e = edit(version, text);
      const got = ws.answer(e.id, "an edit");
      ws.send(e.bytes);
      await got;
    };
    const ask = async (version) => {
      const q = completion(version);
      const got = ws.answer(q.id, "a completion request");
      ws.send(q.bytes);
      return entries(await got);
    };

    // Versions far above the page's own, which starts at 1.
    let version = 50000;
    tries = [];
    for (let n = 1; n <= TRIES; n++) {
      const together = n % 2 === 1;
      version += 2;
      const q = completion(version);
      const e = edit(version, changed);
      const gotList = ws.answer(q.id, "a completion request");
      const gotEdit = ws.answer(e.id, "an edit");
      if (together) ws.send(Buffer.concat([q.bytes, e.bytes]));
      else {
        ws.send(q.bytes);
        await sleep(APART_MS);
        ws.send(e.bytes);
      }
      const [list] = await Promise.all([gotList, gotEdit]);
      tries.push({ n, together, entries: entries(list) });
      await sendEdit(version + 1, original);
    }
    // What each text's list holds, asked for with no edit on its way.
    version += 2;
    await sendEdit(version, changed);
    forNew = await ask(version);
    await sendEdit(version + 1, original);
    forOld = await ask(version + 1);
    ws.close();
    const said = (which) =>
      tries
        .filter((t) => t.together === which)
        .map((t) => t.entries)
        .join(" ");
    console.log(`the list for the new text has ${forNew} entries, the one for the old text ${forOld}`);
    console.log(`entries answered, sent together: ${said(true)}`);
    console.log(`entries answered, sent ${APART_MS} ms apart: ${said(false)}`);
  });

  test("control: sent before its edit, every request is answered with the new text's list", () => {
    const apart = tries.filter((t) => !t.together);
    assert.deepEqual(
      apart.filter((t) => t.entries !== forNew),
      [],
    );
  });

  test("sent together with its edit, a request is answered with another list than the new text's", () => {
    const together = tries.filter((t) => t.together);
    const wrong = together.filter((t) => t.entries !== forNew);
    assert.ok(wrong.length > 0, `all ${together.length} were answered with the new text's list`);
    // The wrong list is the one of every name in scope, far longer than either text's own.
    for (const t of wrong) assert.ok(t.entries > 10 * Math.max(forNew, forOld), JSON.stringify(t));
  });
});
