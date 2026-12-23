// Which faces the book sets its text in, as Chromium resolves print.css: the characters set
// in each family, style and weight, and the sizes each is set at. This is the list of static
// font instances a PDF writer has to embed. paged.js is not loaded: the cascade does not
// depend on where the pages break. Run build.bat first, then:
//   node perf/census-faces.mjs docs/_site-pdf/book.html [--json out.json]
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { LAUNCH_ARGS, withBrowser } from "../scripts/lib/browser.mjs";

const input = process.argv[2];
const jsonAt = process.argv.indexOf("--json");
const jsonPath = jsonAt > 0 ? process.argv[jsonAt + 1] : null;
if (!input) {
  console.error("usage: node perf/census-faces.mjs <book.html> [--json out.json]");
  process.exit(2);
}

const census = await withBrowser(
  async (browser) => {
    const page = await browser.newPage();
    page.setDefaultTimeout(0);
    await page.emulateMediaType("print");
    // Chromium prints in the light scheme whatever the machine's is; without this the
    // census of a machine in dark mode counts the dark palette's oblique string literals.
    await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
    await page.goto(pathToFileURL(resolve(input)).href, { waitUntil: "load" });
    return page.evaluate(() => {
      const faces = {};
      const styles = new Map();
      const styleOf = (el) => {
        let s = styles.get(el);
        if (s === undefined) {
          if (!el.checkVisibility()) s = null;
          else {
            const cs = getComputedStyle(el);
            const px = parseFloat(cs.fontSize);
            s =
              px === 0
                ? null
                : {
                    face: `${cs.fontFamily.split(",")[0].replace(/"/g, "").trim()}|${cs.fontStyle}|${cs.fontWeight}`,
                    pt: Math.round(px * 0.75 * 100) / 100,
                    transform: cs.textTransform,
                    spacing: cs.letterSpacing,
                    numeric: cs.fontVariantNumeric,
                  };
          }
          styles.set(el, s);
        }
        return s;
      };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const other = {};
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const s = styleOf(n.parentElement);
        if (!s) continue;
        const text = n.data;
        if (!text.trim()) continue;
        const f = (faces[s.face] ??= { chars: 0, sizes: {} });
        f.chars += text.length;
        f.sizes[s.pt] = (f.sizes[s.pt] ?? 0) + text.length;
        for (const [k, v] of [
          ["text-transform", s.transform],
          ["letter-spacing", s.spacing],
          ["font-variant-numeric", s.numeric],
        ]) {
          if (v !== "none" && v !== "normal") other[`${k}: ${v}`] = (other[`${k}: ${v}`] ?? 0) + text.length;
        }
      }
      return { faces, other };
    });
  },
  { args: [...LAUNCH_ARGS, "--allow-file-access-from-files"] },
);

const rows = Object.entries(census.faces).sort((a, b) => b[1].chars - a[1].chars);
console.log("     chars  family | style | weight        sizes (pt: chars)");
for (const [face, { chars, sizes }] of rows) {
  const s = Object.entries(sizes)
    .sort((a, b) => b[1] - a[1])
    .map(([pt, n]) => `${pt}: ${n}`)
    .join(", ");
  console.log(`${String(chars).padStart(10)}  ${face.padEnd(32)} ${s}`);
}
console.log("\nother text properties in use (chars):");
for (const [k, n] of Object.entries(census.other)) console.log(`${String(n).padStart(10)}  ${k}`);
if (jsonPath) writeFileSync(jsonPath, `${JSON.stringify(census, null, 2)}\n`);
