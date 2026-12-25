// The production scan under Chromium, reduced per rule (summarize.mjs): the
// baseline compare.mjs holds a Node host's results against.
//
// Usage (from the repo root; build.bat first):
//   node perf/axe-compat/collect-chromium.mjs perf/results/chromium.json
import { writeFileSync } from "node:fs";
import { buildMatrix, getScheme, newAuditPage, readAxeSource, runMatrix } from "../../scripts/lib/axe-scan.mjs";
import { withBrowser } from "../../scripts/lib/browser.mjs";
import { summarize } from "./summarize.mjs";

const prod = getScheme("production");
const out = [];
const t0 = Date.now();
await withBrowser(async (browser) => {
  const page = await newAuditPage(browser);
  await runMatrix(page, {
    matrix: buildMatrix(),
    axeSource: readAxeSource({ minified: false, patches: prod.patches }),
    runOptions: prod.runOptions,
    onAudit({ label, filePath, theme, viewport, state, results, timings }) {
      out.push({ label, filePath, theme, viewport, state, ms: timings.run, ...summarize(results) });
      process.stdout.write(".");
    },
  });
});
console.log(`\n${out.length} audits in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
