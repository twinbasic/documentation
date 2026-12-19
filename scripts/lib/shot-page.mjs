// What shoot_docs.mjs does to the IDE's page round a capture: the page kept still, two frames
// waited for, a cut-out put on and taken off, an element's box, the mouse out of the way.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

import { QUIET_CSS } from "../svgshot/quiet.mjs";
import { IDE_SIZE } from "./shot-geometry.mjs";

// Gives the document and every shadow root in it the quiet style sheet, once each.
export const quiet = (conn) =>
  conn.evaluate(`(() => {
  const css = ${JSON.stringify(QUIET_CSS)};
  const add = (root) => {
    if (root.querySelector("#tbShotQuiet")) return;
    const s = document.createElement("style");
    s.id = "tbShotQuiet";
    s.textContent = css;
    (root.head || root).appendChild(s);
  };
  const walk = (root) => {
    add(root);
    for (const e of root.querySelectorAll("*")) if (e.shadowRoot) walk(e.shadowRoot);
  };
  walk(document);
})()`);

// A cut-out: the page's own background and everything but the `keep` selectors
// (and what is inside them) transparent. The page's default background is cleared
// too, which is what shows through at the corners. With `solid`, a CSS colour, the
// page is that colour instead and nothing is transparent: a floating panel is then
// on a plain ground of the IDE's own colour, without the shadow it casts, and the
// clip can reach beyond it to hold annotations.
const CUT_CSS = (keep, solid) =>
  `html,body,#bodyInner{background:${solid ?? "transparent"} !important;background-image:none !important}` +
  "body *{visibility:hidden !important}" +
  `${keep.map((k) => `${k},${k} *`).join(",")}{visibility:visible !important}` +
  (solid ? ".floatingPanel{box-shadow:none !important}" : "");

// Resolves once the page has drawn two more frames: a change made before it (a style
// sheet, a class, a mouse move and the hover look it ends) is then on the screen.
export const frames = (conn) =>
  conn.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))", {
    awaitPromise: true,
  });

export async function cutoutOn(conn, keep, solid = null) {
  await conn.evaluate(`(() => {
    document.getElementById("tbCut")?.remove();
    const s = document.createElement("style");
    s.id = "tbCut";
    s.textContent = ${JSON.stringify(CUT_CSS(keep, solid))};
    document.head.appendChild(s);
  })()`);
  if (!solid) await conn.send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  await frames(conn);
}

export async function cutoutOff(conn) {
  await conn.evaluate(`document.getElementById("tbCut")?.remove()`);
  await conn.send("Emulation.setDefaultBackgroundColorOverride", {});
  await frames(conn);
}

export const rectOf = (c, sel) =>
  c.evaluate(`(() => {
  const e = document.querySelector(${JSON.stringify(sel)});
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
})()`);

export const mouseMove = (c, x, y) => c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
// The page's lower left corner: no control is there, and no menu or dialog reaches it.
export const parkMouse = (c) => mouseMove(c, 2, IDE_SIZE.height - 10);
