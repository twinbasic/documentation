// The production scan under a Node DOM (jsdom or happy-dom), reduced per rule
// exactly as collect-chromium.mjs reduces it. See hosts.mjs for installing the
// hosts.
//
// Usage (from the repo root; in Git Bash set MSYS_NO_PATHCONV=1, or /tB/...
// is rewritten into a Windows path):
//   node perf/axe-compat/collect-dom.mjs jsdom perf/results/jsdom.json
//        [--pages /a.html,/b.html] [--no-patch] [--memo-style]
//
//   --no-patch     run jsdom as it ships (hosts.mjs: patchJsdomWindow)
//   --memo-style   compute each element's style once during axe.run
import { writeFileSync } from "node:fs";
import { buildMatrix, getScheme, PAGE_STATES, readAxeSource, SAMPLE_PAGES, VIEWPORTS } from "../../scripts/lib/axe-scan.mjs";
import { freezeStyles, openHost } from "./hosts.mjs";
import { summarize } from "./summarize.mjs";

const [host, outFile, ...rest] = process.argv.slice(2);
const pages = rest.includes("--pages") ? rest[rest.indexOf("--pages") + 1].split(",") : SAMPLE_PAGES;
const prod = getScheme("production");
const axeSource = readAxeSource({ minified: false, patches: prod.patches });

const matrix = buildMatrix({ pages });
const out = [];
const t0 = Date.now();
for (const entry of matrix) {
  const t = Date.now();
  const { window, close, errors } = await openHost(host, entry.filePath, VIEWPORTS[entry.viewport], {
    patch: !rest.includes("--no-patch"),
  });
  const loadMs = Date.now() - t;
  window.document.documentElement.setAttribute("data-theme", entry.theme);
  const stateResult = entry.state ? window.eval(`(${PAGE_STATES[entry.state]})()`) : null;
  window.eval(axeSource);
  if (rest.includes("--memo-style")) freezeStyles(window);
  const tr = Date.now();
  let results;
  try {
    results = await window.axe.run(window.document, prod.runOptions);
  } catch (e) {
    console.log(`\n${entry.label}: axe threw ${e.stack}`);
    await close();
    continue;
  }
  out.push({
    label: entry.label,
    filePath: entry.filePath,
    theme: entry.theme,
    viewport: entry.viewport,
    state: entry.state,
    stateResult,
    loadMs,
    ms: Date.now() - tr,
    errors: [...new Set(errors)].slice(0, 10),
    ...summarize(results),
  });
  await close();
  process.stdout.write(".");
}
console.log(`\n${out.length} audits in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
writeFileSync(outFile, JSON.stringify(out, null, 1));
