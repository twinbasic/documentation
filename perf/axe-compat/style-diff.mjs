// How close is jsdom's getComputedStyle to Chromium's, for the properties axe
// reads? Dumps them for every element (and generated ::before/::after) of one
// page at one theme and viewport in both hosts, normalises colours and
// numbers, and lists the differences by property.
//
// Usage (from the repo root; MSYS_NO_PATHCONV=1 in Git Bash):
//   node perf/axe-compat/style-diff.mjs /tB/Core/Dim.html dark mobile [--show N] [--no-patch]
import { DEFAULT_ROOT_DIR, gotoPage, newAuditPage, VIEWPORTS } from "../../scripts/lib/axe-scan.mjs";
import { withBrowser } from "../../scripts/lib/browser.mjs";
import { openHost } from "./hosts.mjs";

const [filePath, theme, vpName, ...rest] = process.argv.slice(2);
const show = rest.includes("--show") ? Number(rest[rest.indexOf("--show") + 1]) : 8;
const vp = VIEWPORTS[vpName];

// Every property axe-core 4.13 reads through getPropertyValue (grep the
// bundle for getPropertyValue / getComputedStylePropertyValue), the
// longhands of its shorthands, and a few that decide geometry.
const PROPS = `display position visibility pointer-events font-size width opacity height overflow-x overflow-y
mix-blend-mode background-image background-color clip-path z-index text-decoration-line font-weight font-family
float color clip will-change white-space transform text-shadow text-indent perspective padding-top padding-right
padding-left padding-bottom mask-image isolation font-style filter direction content-visibility content contain
-webkit-text-stroke-width -webkit-text-fill-color line-height border-top-width margin-top`
  .split(/\s+/)
  .filter(Boolean);

// Runs in the page: one record per element and per generated pseudo-element.
function dump(props) {
  const out = [];
  const els = document.querySelectorAll("*");
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    for (const pseudo of [null, "::before", "::after"]) {
      const cs = getComputedStyle(el, pseudo);
      if (pseudo && (cs.content === "none" || cs.content === "normal" || cs.content === "")) continue;
      const rec = {};
      for (const p of props) rec[p] = cs.getPropertyValue(p);
      out.push({ key: `${i}:${el.tagName.toLowerCase()}${pseudo ?? ""}`, rec });
    }
  }
  return out;
}

// Colours to rgba(), lengths to 2 decimals, so representation is not a diff.
function norm(v) {
  v = String(v).trim();
  const hex = v.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    const a = h.length === 8 ? +(n(6) / 255).toFixed(2) : 1;
    return `rgba(${n(0)}, ${n(2)}, ${n(4)}, ${a})`;
  }
  v = v.replace(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/g, "rgba($1, $2, $3, 1)");
  v = v.replace(
    /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/g,
    (_, r, g, b, a) => `rgba(${r}, ${g}, ${b}, ${+(+a).toFixed(2)})`,
  );
  v = v.replace(/(\d+\.\d+)px/g, (_, n) => `${+(+n).toFixed(2)}px`);
  if (v === "transparent") v = "rgba(0, 0, 0, 0)";
  return v;
}

let chrome;
await withBrowser(async (browser) => {
  const page = await newAuditPage(browser);
  await page.setViewport(vp);
  await gotoPage(page, { rootDir: DEFAULT_ROOT_DIR, filePath, theme });
  chrome = await page.evaluate(dump, PROPS);
});

const { window, close, errors } = await openHost("jsdom", filePath, vp, { patch: !rest.includes("--no-patch") });
window.document.documentElement.setAttribute("data-theme", theme);
const t = Date.now();
const jsd = window.eval(`(${dump})(${JSON.stringify(PROPS)})`);
const jsdMs = Date.now() - t;
await close();

const J = new Map(jsd.map((r) => [r.key, r.rec]));
const C = new Map(chrome.map((r) => [r.key, r.rec]));
console.log(`${filePath} [${theme}, ${vpName}]: chromium ${C.size} records, jsdom ${J.size} (dumped in ${jsdMs} ms)`);
for (const e of new Set(errors)) console.log(`  [jsdom] ${e}`);
const onlyC = [...C.keys()].filter((k) => !J.has(k));
const onlyJ = [...J.keys()].filter((k) => !C.has(k));
if (onlyC.length) console.log(`  only in chromium: ${onlyC.length}, e.g. ${onlyC.slice(0, 6).join(" ")}`);
if (onlyJ.length) console.log(`  only in jsdom: ${onlyJ.length}, e.g. ${onlyJ.slice(0, 6).join(" ")}`);
const perProp = {};
for (const [k, c] of C) {
  const j = J.get(k);
  if (!j) continue;
  for (const p of PROPS) {
    const a = norm(c[p]);
    const b = norm(j[p]);
    const s = (perProp[p] ??= { n: 0, diff: 0, ex: new Map() });
    s.n++;
    if (a !== b) {
      s.diff++;
      const ek = `${a}  ->  ${b}`;
      if (!s.ex.has(ek)) s.ex.set(ek, { count: 0, key: k });
      s.ex.get(ek).count++;
    }
  }
}
for (const p of PROPS) {
  const s = perProp[p];
  if (!s?.diff) continue;
  console.log(`  ${p}: ${s.diff}/${s.n} differ`);
  const ex = [...s.ex.entries()].sort((x, y) => y[1].count - x[1].count).slice(0, show);
  for (const [e, { count, key }] of ex) console.log(`      ${String(count).padStart(5)}x  ${e}   (first ${key})`);
}
console.log(`  identical on every element: ${PROPS.filter((p) => !perProp[p]?.diff).join(" ")}`);
