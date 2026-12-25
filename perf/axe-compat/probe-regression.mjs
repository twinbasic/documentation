// Does a host catch a known defect? Injects a CSS regression into one page in
// Chromium and in jsdom (patched) and runs the named rules on the page as
// built and as regressed.
//
// Usage (from the repo root; MSYS_NO_PATHCONV=1 in Git Bash):
//   node perf/axe-compat/probe-regression.mjs /FAQ.html light mobile \
//        ".main-content summary { min-height: 0 !important; }" target-size
// On 2026-12-25: Chromium 14 violations when regressed; jsdom passes all 39.
import { DEFAULT_ROOT_DIR, getScheme, gotoPage, newAuditPage, readAxeSource, runAxe, VIEWPORTS } from "../../scripts/lib/axe-scan.mjs";
import { withBrowser } from "../../scripts/lib/browser.mjs";
import { openHost } from "./hosts.mjs";

const [filePath, theme, vpName, css, rulesArg] = process.argv.slice(2);
const vp = VIEWPORTS[vpName];
const prod = getScheme("production");
const axeSource = readAxeSource({ minified: false, patches: prod.patches });
const opts = { runOnly: { type: "rule", values: rulesArg.split(",") } };
const report = (host, label, r) =>
  console.log(
    `${host.padEnd(8)} ${label.padEnd(9)} ` +
      ["violations", "incomplete", "passes"]
        .map((k) => `${k} ${r[k].map((g) => `${g.id}:${g.nodes.length}`).join(",") || "-"}`)
        .join("  "),
  );

async function inChromium(inject) {
  let r;
  await withBrowser(async (browser) => {
    const page = await newAuditPage(browser);
    await page.setViewport(vp);
    await gotoPage(page, { rootDir: DEFAULT_ROOT_DIR, filePath, theme });
    if (inject) await page.addStyleTag({ content: css });
    r = (await runAxe(page, { axeSource, runOptions: opts })).results;
  });
  return r;
}

async function inJsdom(inject) {
  const { window, close } = await openHost("jsdom", filePath, vp);
  const d = window.document;
  d.documentElement.setAttribute("data-theme", theme);
  if (inject) {
    const s = d.createElement("style");
    s.textContent = css;
    d.head.appendChild(s);
  }
  window.eval(axeSource);
  const r = await window.axe.run(d, opts);
  await close();
  return r;
}

for (const inject of [false, true]) {
  const label = inject ? "regressed" : "as built";
  report("chromium", label, await inChromium(inject));
  report("jsdom", label, await inJsdom(inject));
}
