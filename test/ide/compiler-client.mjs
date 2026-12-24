// A client of the compiler's language connection beside the page's, for the lanes that decide what
// reaches the compiler and in what order (completion-before-edit, folding-before-breakpoint). It is a
// plain socket, so that what one write holds is the lane's to say: `frame` makes a client frame of a
// message's text, and `send` writes the bytes it is given in one write.
//
// connect() returns once the compiler has answered the upgrade, and not before. A frame written before
// the answer can reach the compiler in the same read as the upgrade request, and the compiler then drops
// it now and then: a lane's first change went unanswered that way in 4 runs of 15 where the two reached
// the compiler together (BETA 1064). RFC 6455 4.1 has a client wait for the answer.

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import net from "node:net";

// How long a message's answer, and the upgrade's, is waited for.
export const ANSWER_MS = 20 * 1000;

/** A masked text frame of `text`, which must be under 64 KB. */
export function frame(text) {
  const payload = Buffer.from(text, "utf8");
  const n = payload.length;
  assert.ok(n < 65536, "a message over 64 KB");
  const head = n < 126 ? Buffer.from([0x81, 0x80 | n]) : Buffer.from([0x81, 0x80 | 126, n >> 8, n & 255]);
  const mask = randomBytes(4);
  const body = Buffer.alloc(n);
  for (let i = 0; i < n; i++) body[i] = payload[i] ^ mask[i & 3];
  return Buffer.concat([head, mask, body]);
}

/**
 * A connection to the address `url` (the page's own, `lspSocket.webSocket.url`), upgraded.
 *
 * Returns { send(bytes), close(), answer(id, what, { ms, orNull }), late(id) }. `answer` is the text of
 * the message whose id is `id`, once it comes; after `ms` without it, null when `orNull` is true and
 * otherwise a throw that names `what`. `late` is the text of an answer that came after its wait ended.
 */
export async function connect(url) {
  const u = new URL(url);
  const sock = net.connect(Number(u.port), "127.0.0.1");
  await new Promise((ok, no) => {
    sock.once("connect", ok);
    sock.once("error", no);
  });
  sock.setNoDelay(true);
  let buf = Buffer.alloc(0);
  let upgraded = false;
  let failed = null;
  let fragments = [];
  const waiting = new Map();
  const late = new Map();
  let upgrade;
  const upgradedNow = new Promise((ok, no) => {
    upgrade = { ok, no };
  });
  sock.on("error", (e) => {
    failed = e;
    upgrade.no(e);
  });
  sock.on("close", () => upgrade.no(failed ?? new Error("the compiler closed the connection before upgrading it")));
  sock.on("data", (d) => {
    buf = Buffer.concat([buf, d]);
    if (!upgraded) {
      const end = buf.indexOf("\r\n\r\n");
      if (end < 0) return;
      if (!/^HTTP\/1\.1 101/.test(buf.subarray(0, end).toString())) {
        failed = new Error("the compiler refused the connection");
        upgrade.no(failed);
        return;
      }
      upgraded = true;
      buf = buf.subarray(end + 4);
      upgrade.ok();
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
  sock.write(
    `GET ${u.pathname} HTTP/1.1\r\nHost: localhost:${u.port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
      `Sec-WebSocket-Key: ${randomBytes(16).toString("base64")}\r\nSec-WebSocket-Version: 13\r\n\r\n`,
  );
  let limit;
  try {
    await Promise.race([
      upgradedNow,
      new Promise((_, no) => {
        limit = setTimeout(
          () => no(new Error(`the compiler did not upgrade the connection in ${ANSWER_MS / 1000} s`)),
          ANSWER_MS,
        );
      }),
    ]);
  } catch (e) {
    sock.destroy();
    throw e;
  } finally {
    clearTimeout(limit);
  }
  return {
    send: (bytes) => sock.write(bytes),
    close: () => sock.destroy(),
    late: (id) => late.get(String(id)),
    answer: (id, what, { ms = ANSWER_MS, orNull = false } = {}) =>
      new Promise((ok, no) => {
        const timer = setTimeout(() => {
          waiting.delete(String(id));
          if (failed) no(failed);
          else if (orNull) ok(null);
          else no(new Error(`the compiler did not answer ${what} in ${ms / 1000} s`));
        }, ms);
        waiting.set(String(id), (text) => {
          clearTimeout(timer);
          ok(text);
        });
      }),
  };
}
