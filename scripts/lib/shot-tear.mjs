// A menu shown torn, for shoot_docs.mjs: the open drop-down with the rows between two of its
// items left out and a zig-zag tear in their place, and cut off below a third item by another
// tear, so that a picture of one item of a long menu is short. The owner's choices are in
// WIP.Screenshots.md (Annotations).
//
//     const { bottom } = await tearMenu(conn, { from: "PROJECT EXPLORER", to: "DIAGNOSTICS", end: "TOOLBAR" });
//     ... capture down to `bottom` ...
//     await untearMenu(conn);
//
// And any part of the window, a panel of many like rows, cut off below `y` by one such tear
// (Sample 14's list):
//
//     const bottom = await tearBelow(conn, { x0, x1, y });
//     ... capture down to `bottom`, as a cut-out (`keep`), so that below the teeth is nothing ...
//     await untearMenu(conn);
//
// Each tear is cut through a row of text, OFF px from the middle of the row away from what is
// kept, so that its teeth show in every theme: the menus are near white in each, and a tear
// through the space between two rows reads as no more than a gap in the border. The rows
// between `from` and `to` are hidden and `to` is moved up, so that the two cuts of the tear are
// DEPTH + GAP apart. The tears are cut by a CSS mask on the body, which the IDE sizes to the
// whole window, rather than on the menu: a mask shows nothing outside its own element's border
// box, and the menu's 1 px outline lies outside the menu's. svgshot draws the mask as an SVG
// <mask> (scripts/svgshot/bench/torn-menu.html holds the idiom).

// CSS px: a tooth DEPTH deep from peak to peak and TOOTH wide, the tear GAP wide, each cut OFF
// from the middle of its row; the band reaches MARGIN past each side of the menu, past its outline.
const DEPTH = 4;
const TOOTH = 10;
const GAP = 6;
const OFF = 3;
const MARGIN = 2;

// The attribute that marks what tearMenu changed, so that untearMenu puts back only that.
const MARK = "data-tb-shot-torn";

// Page code the tears share: ZIG_JS wants x0 and x1 (CSS px), and MASK_JS the path `d` of what is
// shown, in a W by H body.
const CONSTS_JS = `const DEPTH = ${DEPTH}, TOOTH = ${TOOTH}, GAP = ${GAP}, OFF = ${OFF}, MARGIN = ${MARGIN};`;
const ZIG_JS = `
  // a zig-zag from x0 to x1 about y, its first point a peak, every tear in phase
  const zig = (y) => {
    const pts = [];
    for (let i = 0; ; i++) {
      const x = Math.min(x0 + (i * TOOTH) / 2, x1);
      pts.push([x, y + (i % 2 ? DEPTH / 2 : -DEPTH / 2)]);
      if (x >= x1) return pts;
    }
  };
  const ring = (pts) => "M" + pts.map(([x, y]) => x + " " + y).join("L") + "Z";
  const W = document.body.clientWidth, H = document.body.clientHeight;
`;
const MASK_JS = `
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><path fill-rule="evenodd" d="' + d + '"/></svg>';
  const s = document.body.style;
  s.maskImage = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  s.maskSize = W + "px " + H + "px";
  s.maskRepeat = "no-repeat";
`;

const TEAR_JS = (from, to, end) => `(() => {
  ${CONSTS_JS}
  const menu = document.getElementById("contextMenu");
  const rows = [...menu.children];
  const find = (text) => {
    const i = rows.findIndex((e) => e.innerText.trim().split(/\\n|\\t|\\s{2,}/)[0].trim() === text);
    if (i < 0) throw new Error("the menu has no item " + text + ": " + JSON.stringify(rows.map((e) => e.innerText.trim())));
    return i;
  };
  const a = find(${JSON.stringify(from)});
  const b = find(${JSON.stringify(to)});
  const z = find(${JSON.stringify(end)});
  if (!(a < b && b < z)) throw new Error("the tear's items are not in the menu's order");
  for (const e of rows.slice(a + 1, b)) {
    e.setAttribute(${JSON.stringify(MARK)}, e.style.display);
    e.style.display = "none";
  }
  const mid = (e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
  const top = rows[a];
  const below = rows[b];
  below.setAttribute(${JSON.stringify(MARK)}, "");
  below.dataset.tbShotTornMargin = below.style.marginTop;
  const now = mid(below) - OFF - (mid(top) + OFF);
  below.style.marginTop = (parseFloat(getComputedStyle(below).marginTop) + DEPTH + GAP - now) + "px";
  const m = menu.getBoundingClientRect();
  const x0 = m.left - MARGIN, x1 = m.right + MARGIN;
  ${ZIG_JS}
  const y1 = mid(top) + OFF;
  const y3 = mid(rows[z]) + OFF;
  const d = "M0 0H" + W + "V" + H + "H0Z" +
    ring([...zig(y1), ...zig(y1 + DEPTH + GAP).reverse()]) +
    ring([...zig(y3), [x1, H], [x0, H]]);
  ${MASK_JS}
  return { bottom: y3 + DEPTH / 2 };
})()`;

const BELOW_JS = (x0, x1, y) => `(() => {
  ${CONSTS_JS}
  const x0 = ${x0} - MARGIN, x1 = ${x1} + MARGIN, y = ${y};
  ${ZIG_JS}
  const d = "M0 0H" + W + "V" + H + "H0Z" + ring([...zig(y), [x1, H], [x0, H]]);
  ${MASK_JS}
  return y + DEPTH / 2;
})()`;

const UNTEAR_JS = `(() => {
  for (const e of document.querySelectorAll("[${MARK}]")) {
    if ("tbShotTornMargin" in e.dataset) {
      e.style.marginTop = e.dataset.tbShotTornMargin;
      delete e.dataset.tbShotTornMargin;
    } else e.style.display = e.getAttribute(${JSON.stringify(MARK)});
    e.removeAttribute(${JSON.stringify(MARK)});
  }
  const s = document.body.style;
  s.maskImage = s.maskSize = s.maskRepeat = "";
})()`;

// Tears the open drop-down between the items `from` and `to` and cuts it off through `end`,
// each named by its text without its key. Returns the lowest point of the picture, in CSS px.
export const tearMenu = (conn, { from, to, end }) => conn.evaluate(TEAR_JS(from, to, end));

// Cuts off what is between `x0` and `x1` below `y`, all in CSS px: a `y` a few px below the middle of
// a row of text, as tearMenu's cuts are. Returns the lowest point of the picture, in CSS px.
export const tearBelow = (conn, { x0, x1, y }) => conn.evaluate(BELOW_JS(x0, x1, y));

// Puts the menu and the body back, whether or not a tear is there.
export const untearMenu = (conn) => conn.evaluate(UNTEAR_JS);
