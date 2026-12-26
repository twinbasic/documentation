// Minimal Chrome DevTools Protocol client over Node's global WebSocket.
//
// Deliberately not puppeteer, for one reason that matters here: a pending
// javascript dialog blocks the renderer, and puppeteer's connect() handshake
// talks to the renderer, so it hangs on exactly the IDE state you most need to
// recover from. Browser-process commands -- `Page.handleJavaScriptDialog`
// among them -- keep working on a raw connection.
//
// Used by scripts/lib/tb-ide.mjs. See WIP.Harness.md, "Compiling a twinBASIC
// project without the IDE in front of you".

/**
 * Attach to a DevTools page target.
 *
 * Every call has a time limit. A page blocked by a javascript dialog, or inside
 * a synchronous host call, never answers `Runtime.evaluate` or an input event,
 * and without a limit the caller waits forever, with nothing on screen to say
 * why. A call that runs out rejects with a sentence saying so; a connection
 * that closes rejects everything still waiting on it at once.
 *
 * @param {number} port  the --remote-debugging-port the target was started with
 * @param {string} match substring the target URL must contain
 * @param {object} [o]
 * @param {number} [o.timeout]  milliseconds a call may take (default 30000); one
 *                              call can pass its own
 * @param {string} [o.type]     the target's type (default "page"); "iframe" is a
 *                              frame of another site, which has a target of its own
 */
export async function attach(port, match = "main.htm", { timeout = 30 * 1000, type = "page" } = {}) {
  const list = await (
    await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(10 * 1000) })
  ).json();
  const t = list.find((x) => x.type === type && x.url.includes(match));
  if (!t) throw new Error(`no ${type} target matching ${JSON.stringify(match)} on port ${port}`);
  return { url: t.url, ...(await connect(t.webSocketDebuggerUrl, { timeout, what: `port ${port}` })) };
}

/**
 * Connect to a DevTools websocket: a page's, or the browser's own (the path on the
 * second line of `DevToolsActivePort`), where `send` takes a `sessionId` to talk to a
 * target the connection attached to. The time limits are those of `attach`.
 *
 * @param {string} wsUrl  the `ws://` address
 * @param {object} [o]
 * @param {number} [o.timeout]  milliseconds a call may take (default 30000)
 * @param {string} [o.what]     what the socket is for, in the message when it does not open
 */
export async function connect(wsUrl, { timeout = 30 * 1000, what = wsUrl } = {}) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    const timer = setTimeout(() => rej(new Error(`the DevTools socket on ${what} did not open`)), 10 * 1000);
    ws.onopen = () => {
      clearTimeout(timer);
      res();
    };
    ws.onerror = (e) => {
      clearTimeout(timer);
      rej(e);
    };
  });

  let id = 0;
  const pending = new Map();
  const listeners = [];
  const closeListeners = [];
  ws.onmessage = (ev) => {
    // A frame that is not JSON is dropped. It is an event callback, so a throw
    // here is an uncaught exception, which ends the whole process -- once a tool
    // builds in-process, every lane's build and not one child's. A request it
    // was the answer to times out through its own timer.
    let m;
    try {
      m = JSON.parse(ev.data);
    } catch {
      return;
    }
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
    } else if (m.method) {
      // a copy: a listener may remove itself, or another, while the event is delivered
      for (const l of [...listeners]) l(m);
    }
  };
  ws.onclose = () => {
    for (const { rej } of pending.values()) rej(new Error("the DevTools connection closed"));
    pending.clear();
    for (const l of closeListeners) l();
  };

  const send = (method, params = {}, { timeout: ms = timeout, sessionId } = {}) =>
    new Promise((res, rej) => {
      // A WebSocket that is closing or closed discards what it is sent and does
      // not throw, so the call would wait out its whole timeout.
      if (ws.readyState !== WebSocket.OPEN) {
        rej(new Error("the DevTools connection is closed"));
        return;
      }
      const i = ++id;
      const timer = setTimeout(() => {
        pending.delete(i);
        rej(
          new Error(
            `${method} had no answer in ${ms / 1000} s -- the page may be blocked ` +
              "by a javascript dialog or a synchronous host call",
          ),
        );
      }, ms);
      timer.unref?.();
      pending.set(i, {
        res: (v) => {
          clearTimeout(timer);
          res(v);
        },
        rej: (e) => {
          clearTimeout(timer);
          rej(e);
        },
      });
      try {
        ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
      } catch {
        pending.delete(i);
        clearTimeout(timer);
        rej(new Error("the DevTools connection is closed"));
      }
    });

  const evaluate = async (expression, { awaitPromise = false, timeout: ms = timeout } = {}) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise }, { timeout: ms });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description ?? JSON.stringify(r.exceptionDetails));
    }
    return r.result.value;
  };

  return {
    send,
    evaluate,
    // Returns what removes `fn`; listen() is how a caller listens for protocol events.
    on: (fn) => {
      listeners.push(fn);
      return () => {
        const at = listeners.indexOf(fn);
        if (at >= 0) listeners.splice(at, 1);
      };
    },
    onClose: (fn) => closeListeners.push(fn),
    close: () => ws.close(),
  };
}

/**
 * Listen for protocol events on a connection (attach, connect). Every listener for protocol
 * events goes through this, never through `c.on` alone: a connection that delivers only the
 * events asked for, as the IDE automation protocol's does (WIP.md, "The IDE automation
 * protocol"), gives a listener that did not ask nothing, with no error to say so.
 * test/listen.test.mjs refuses an event name compared outside it.
 *
 * A name is asked for (`c.subscribe`) when its first listener on the connection is added, and
 * given up (`c.unsubscribe`) when its last one is removed; a connection without them, a DevTools
 * one, delivers every event of an enabled domain anyway. The domain still has to be enabled
 * (`Network.enable`, `Fetch.enable`, ...), as before.
 *
 * @param {object} c  the connection
 * @param {string | string[]} names  the events, e.g. "Input.dragIntercepted"
 * @param {(params: object, method: string) => void} f  called with each one's params and name
 * The listener is added, and every request for a name sent, before this returns its promise: a
 * caller that cannot wait (watchCompiles) still hears every event of a domain it enables
 * afterwards, on a connection that answers requests in the order they were sent.
 *
 * @returns {Promise<() => Promise<void>>}  what stops the listener, once the names are asked for;
 *   a second call does nothing
 */
export async function listen(c, names, f) {
  const list = [...new Set([names].flat())];
  const counts = (c.__listening ??= new Map());
  const asked = [];
  for (const n of list) {
    const k = counts.get(n) ?? 0;
    counts.set(n, k + 1);
    if (k === 0 && c.subscribe) asked.push(c.subscribe(n));
  }
  const wanted = new Set(list);
  const remove = c.on((m) => {
    if (wanted.has(m.method)) f(m.params, m.method);
  });
  await Promise.all(asked);
  let stopped = false;
  return async () => {
    if (stopped) return;
    stopped = true;
    remove?.();
    for (const n of list) {
      const k = counts.get(n) - 1;
      if (k > 0) {
        counts.set(n, k);
        continue;
      }
      counts.delete(n);
      // a closed connection has nothing left to give up
      await c.unsubscribe?.(n)?.catch(() => {});
    }
  };
}
