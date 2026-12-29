// The Node hosts the axe-compat probes run axe in, and the patches each needs.
// WIP.AxeCompat.md has what they found.
//
// jsdom and happy-dom are not dependencies of this repository. Install them
// into a folder of their own under %TEMP%, outside the checkout:
//
//   npm install --prefix "%TEMP%\axe-compat-deps" jsdom@31.3.0 happy-dom@21.0.4
//
// openHost(name, filePath, viewport, { patch }) -> { window, close, errors }
// loads one page of the offline tree with its stylesheets and scripts, with
// the scan's blocked requests blocked, and waits for `load`.

import { createRequire } from "node:module";
import { join } from "node:path";
import { BLOCKED_REQUESTS, DEFAULT_ROOT_DIR } from "../../scripts/lib/axe-scan.mjs";

export const DEPS = join(process.env.TEMP, "axe-compat-deps", "node_modules");
const req = createRequire(join(DEPS, "x.js"));
export const requireDep = req;

const blocked = (url) => BLOCKED_REQUESTS.some((re) => re.test(url));

/**
 * The jsdom patches, applied before the page parses. Each is a jsdom defect
 * or gap this site meets; WIP.AxeCompat.md says how each was found.
 */
export function patchJsdomWindow(window) {
  // just-the-docs.js scrolls the active nav link into view and then removes
  // its href. jsdom has no scrollIntoView, so the script throws there and
  // skips the rest: the active link keeps its href, and link-name counts one
  // node more than Chromium on every page.
  window.Element.prototype.scrollIntoView = () => {};
  // jsdom implements `disabled` on <style> but not on <link> (its own TODO in
  // HTMLLinkElement-impl.js), so the head-nav fallback sheet just-the-docs.js
  // switches off stays on, and 1,998 nav links get a background-image
  // Chromium does not give them. Forward it to the sheet, remembering it
  // until the sheet has loaded: jsdom loads <link> sheets asynchronously.
  const flags = new WeakMap();
  Object.defineProperty(window.HTMLLinkElement.prototype, "disabled", {
    configurable: true,
    get() {
      return this.sheet ? this.sheet.disabled : (flags.get(this) ?? false);
    },
    set(v) {
      flags.set(this, !!v);
      if (this.sheet) this.sheet.disabled = !!v;
      else this.addEventListener("load", () => this.sheet && (this.sheet.disabled = flags.get(this)), { once: true });
    },
  });
}

async function openJsdom(filePath, vp, { patch = true } = {}) {
  const { JSDOM, requestInterceptor, VirtualConsole } = req("jsdom");
  // jsdom's screen is a constant 1024x768 that the window, media queries and
  // viewport units all read through this module's property.
  const env = req("jsdom/lib/jsdom/living/window/environment.js");
  const size = { width: vp.width, height: vp.height };
  env.getScreenSize = (w) => (w?._document._isDestroyed ? env.emptySize : size);
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (e) => errors.push(String(e.message ?? e).slice(0, 200)));
  const dom = await JSDOM.fromFile(join(DEFAULT_ROOT_DIR, filePath), {
    resources: {
      interceptors: [requestInterceptor((request) => (blocked(request.url) ? new Response("") : undefined))],
    },
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      if (patch) patchJsdomWindow(window);
    },
  });
  await new Promise((res) => {
    if (dom.window.document.readyState === "complete") res();
    else dom.window.addEventListener("load", res);
  });
  return { window: dom.window, close: () => dom.window.close(), errors };
}

// happy-dom loads neither stylesheets nor scripts unless told to, and maps a
// URL prefix to a folder with its "virtual servers". It was ~47 s an audit
// against jsdom's ~5, so it was measured on one page only.
async function openHappy(filePath, vp) {
  const { Browser, Response } = req("happy-dom");
  const errors = [];
  const browser = new Browser({
    settings: {
      viewport: { width: vp.width, height: vp.height },
      enableJavaScriptEvaluation: true,
      enableCSSFileLoading: true,
      suppressInsecureJavaScriptEnvironmentWarning: true,
      fetch: {
        virtualServers: [{ url: "https://docs.local/", directory: DEFAULT_ROOT_DIR }],
        interceptor: {
          beforeAsyncRequest: async ({ request }) =>
            blocked(request.url) ? new Response("", { status: 200 }) : undefined,
          beforeSyncRequest: ({ request }) =>
            blocked(request.url) ? { status: 200, body: Buffer.alloc(0), headers: {} } : undefined,
        },
      },
      errorCapture: "processLevel",
    },
    console: { log() {}, warn() {}, info() {}, debug() {}, error: (...a) => errors.push(a.join(" ").slice(0, 200)) },
  });
  const page = browser.newPage();
  await page.goto("https://docs.local" + filePath);
  await page.waitUntilComplete();
  return { window: page.mainFrame.window, close: () => browser.close(), errors };
}

export function openHost(name, filePath, vp, opts) {
  if (name === "jsdom") return openJsdom(filePath, vp, opts);
  if (name === "happy-dom") return openHappy(filePath, vp, opts);
  throw new Error(`host: jsdom or happy-dom, not ${name}`);
}

/**
 * Replace window.getComputedStyle with one that computes each element's
 * style once: axe does not change the DOM while it runs, and jsdom recomputes
 * the cascade on every read. Brought jsdom's axe.run to Chromium's time on
 * Dim + Pipeline-Stages (32.4 s against 33.2 s; 38.0 s without).
 */
export function freezeStyles(window) {
  const orig = window.getComputedStyle.bind(window);
  const memo = new WeakMap();
  window.getComputedStyle = (el, pseudo) => {
    let m = memo.get(el);
    if (!m) memo.set(el, (m = new Map()));
    const k = pseudo ?? "";
    let cs = m.get(k);
    if (!cs) {
      const live = orig(el, pseudo);
      const snap = {};
      const base = { getPropertyValue: (p) => (p in snap ? snap[p] : (snap[p] = live.getPropertyValue(p))) };
      cs = new Proxy(base, {
        get: (t, p) => (p in t ? t[p] : typeof p === "string" ? (snap[p] ??= live[p]) : undefined),
      });
      m.set(k, cs);
    }
    return cs;
  };
}
