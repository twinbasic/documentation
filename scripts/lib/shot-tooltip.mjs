// A replica of the Windows tooltip of an element of the IDE's page, drawn in the page, for
// shoot_docs.mjs.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

// A badge's tooltip is its plain HTML `title`, which WebView2 draws as a native Windows tooltip
// on a real mouse hover and in no other way: no capture holds it, and no mouse the tool can
// move reaches a private desktop (WIP.Screenshots.md, Special IDE states). So it is drawn in the page, as
// a replica of Windows 10's tooltip holding the badge's own title, read from the IDE: the
// owner's decision (2026-10-10). The look is calibrated against the pictures taken by hand in
// January: Segoe UI 9 pt (12 px) in #242424 on white, a 1 px #242424 border, 16 px lines, 7 px
// of padding at the sides, 3 above and 4 below, the box a whole number of pixels wide. It does
// not follow the IDE's theme, so the Light pass takes the dark pass's picture and keeps no file
// of its own. It is placed as Windows places a tooltip by the cursor, which is taken to be at
// the badge's middle: its left edge at the cursor, 21 px below it, or above the badge when it
// would not fit below (the status bar is at the bottom of the window), and inside the window.
const TOOLTIP_ID = "tbShotTooltip";
const TOOLTIP_CSS =
  "all:initial;position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;" +
  "border:1px solid #242424;background:#fff;color:#242424;white-space:pre-line;" +
  "font:12px/16px 'Segoe UI',sans-serif;padding:3px 7px 4px 7px;display:block";

// Puts the replica of the tooltip of the element `sel` into the page; returns its text and
// its rectangle in CSS pixels. Throws when the element has no title.
export async function tooltipOn(c, sel) {
  const r = await c.evaluate(`(() => {
    const badge = document.querySelector(${JSON.stringify(sel)});
    if (!badge) return { error: "no such element" };
    const text = badge.title;
    if (!text) return { error: "the element has no title" };
    document.getElementById(${JSON.stringify(TOOLTIP_ID)})?.remove();
    const e = document.createElement("div");
    e.id = ${JSON.stringify(TOOLTIP_ID)};
    e.style.cssText = ${JSON.stringify(TOOLTIP_CSS)};
    e.textContent = text;
    document.body.appendChild(e);
    e.style.left = "0px";
    e.style.top = "0px";
    e.style.width = Math.ceil(e.getBoundingClientRect().width) + "px";
    const t = e.getBoundingClientRect();
    const b = badge.getBoundingClientRect();
    const cursor = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const left = Math.max(0, Math.min(window.innerWidth - t.width, Math.round(cursor.x)));
    const below = Math.round(cursor.y) + 21;
    const top = below + t.height <= window.innerHeight ? below : Math.round(b.y) - t.height - 2;
    e.style.left = left + "px";
    e.style.top = top + "px";
    const f = e.getBoundingClientRect();
    return { text, rect: { x: f.x, y: f.y, width: f.width, height: f.height } };
  })()`);
  if (r.error) throw new Error(`the tooltip of ${sel}: ${r.error}`);
  return r;
}

export const tooltipOff = (c) => c.evaluate(`document.getElementById(${JSON.stringify(TOOLTIP_ID)})?.remove()`);
