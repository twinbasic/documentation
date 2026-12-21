// What a picture shows in place of the text the IDE's page really holds, for shoot_docs.mjs: the
// page's text rewritten at the capture. The tool's folder (shot-root.mjs) and the build number
// (shot-build.mjs) are shown so.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): each function returns an
// expression for the page to evaluate.
//
// The page's rewrite takes a list of rewrites, each {pattern, shown}, applied in their order, so
// that other text a picture shows in place of the real one goes the same way: the build number
// (shot-build.mjs) is the other.
//
//   * Text: the setters of the DOM's text properties and the page's TEXTtoHTML rewrite what they are
//     given, at once, since the IDE measures a console row in the task that writes it, and a path
//     40 characters too long leaves the row a line too tall. A MutationObserver on the document
//     and on each shadow root takes what comes by any other way, and what was there before.
//     shownTextJs installs them, with the rewrites it is first given.
//   * Text boxes: a value is rewritten just before a capture and just before an SVG is read, and put
//     back after the capture (shownBoxesJs, shownBoxesBackJs), since the page can read a box back
//     and act on what it finds: a path it read from a picture's rewrite would name the folder
//     nothing may write to.

/**
 * @typedef {{pattern: RegExp, shown: string}} Rewrite  each place `pattern` (global) finds is
 *   shown as `shown`
 */

/**
 * `text` with each rewrite applied, in their order. The page runs this same source.
 *
 * @param {string} text
 * @param {Array<[RegExp, string]>} rewrites  each a pattern and what it shows
 * @returns {string}
 */
export const showAll = (text, rewrites) => rewrites.reduce((t, [p, s]) => t.replace(p, () => s), text);

const PAGE_HEAD = (rewrites) => `const rewrites = [${rewrites
  .map(
    (r) =>
      `[new RegExp(${JSON.stringify(r.pattern.source)}, ${JSON.stringify(r.pattern.flags)}), ${JSON.stringify(r.shown)}]`,
  )
  .join(", ")}];
  const showAll = ${showAll};
  const show = (text) => showAll(text, rewrites);`;

/**
 * Runs in the page: rewrites what the DOM's text setters are given from here on, every text node
 * there is, and any that comes by another way, in the document and each shadow root that has
 * appeared since. Safe to run again; the setters and TEXTtoHTML keep the rewrites of the first
 * run, so a page is given the same list every time.
 *
 * @param {Rewrite[]} rewrites
 * @returns {string}  the expression
 */
export const shownTextJs = (rewrites) => `(() => {
  ${PAGE_HEAD(rewrites)}
  if (!window.__shotShownSetters) {
    window.__shotShownSetters = true;
    const text = (v) => (typeof v === "string" ? show(v) : v);
    const setter = (proto, name) => {
      const d = Object.getOwnPropertyDescriptor(proto, name);
      Object.defineProperty(proto, name, {
        ...d,
        set(v) {
          d.set.call(this, text(v));
        },
      });
    };
    setter(Node.prototype, "textContent");
    setter(Node.prototype, "nodeValue");
    setter(CharacterData.prototype, "data");
    setter(HTMLElement.prototype, "innerText");
    setter(Element.prototype, "innerHTML");
    setter(ShadowRoot.prototype, "innerHTML");
    const createTextNode = document.createTextNode;
    document.createTextNode = function (t) {
      return createTextNode.call(this, text(t));
    };
  }
  // The DEBUG CONSOLE's lines go through this on their way to HTML, whose escapes no pattern finds.
  if (typeof window.TEXTtoHTML === "function" && !window.__shotShownHtml) {
    window.__shotShownHtml = true;
    const toHtml = window.TEXTtoHTML;
    window.TEXTtoHTML = function (t, ...rest) {
      return toHtml.call(this, typeof t === "string" ? show(t) : t, ...rest);
    };
  }
  const fix = (n) => {
    const text = show(n.data);
    if (text !== n.data) n.data = text;
  };
  const sweep = (top) => {
    const walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) fix(n);
  };
  const watched = (window.__shotShownWatched ??= new WeakSet());
  const watch = (top) => {
    if (!watched.has(top)) {
      watched.add(top);
      new MutationObserver((records) => {
        for (const r of records) {
          if (r.type === "characterData") fix(r.target);
          for (const n of r.addedNodes) {
            if (n.nodeType === Node.TEXT_NODE) fix(n);
            else if (n.nodeType === Node.ELEMENT_NODE) sweep(n);
          }
        }
      }).observe(top, { subtree: true, childList: true, characterData: true });
    }
    sweep(top);
    for (const e of top.querySelectorAll("*")) if (e.shadowRoot) watch(e.shadowRoot);
  };
  watch(document);
})()`;

/**
 * Runs in the page: rewrites each text box's value, across the shadow roots, and remembers what it
 * held for shownBoxesBackJs.
 *
 * @param {Rewrite[]} rewrites
 * @returns {string}  the expression
 */
export const shownBoxesJs = (rewrites) => `(() => {
  ${PAGE_HEAD(rewrites)}
  const held = (window.__shotShownHeld ??= new Map());
  const pass = (top) => {
    for (const e of top.querySelectorAll("input, textarea")) {
      const text = show(e.value);
      if (text === e.value) continue;
      if (!held.has(e)) held.set(e, e.value);
      e.value = text;
    }
    for (const e of top.querySelectorAll("*")) if (e.shadowRoot) pass(e.shadowRoot);
  };
  pass(document);
})()`;

/** Runs in the page: puts back what shownBoxesJs rewrote. */
export const shownBoxesBackJs = `(() => {
  const held = window.__shotShownHeld;
  if (!held) return;
  for (const [e, value] of held) e.value = value;
  held.clear();
})()`;
