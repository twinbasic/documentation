// What Firefox's own viewer, pdf.js, makes of a PDF: each page as a picture, its text,
// the outline and links pdf.js finds, and anything the viewer warns of. Firefox is the
// one installed on the machine, started headless with a profile of its own, so a Firefox
// the user has open is left alone.
//   node perf/view-pdf-firefox.mjs <file.pdf> <out-dir> [--firefox <firefox.exe>] [--pages 2] [--scale 3]
//     [--at <name>]
// --scale is how many device pixels a CSS pixel of the viewer is, for a closer look.
// --at opens the file at a named destination, as an address ending #nameddest=<name>
// does, and says which page the viewer then shows; it fails where that is not the page
// the name stands for.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : fallback;
};
const [input, outDir] = args;
const firefox = option("firefox", "C:/Program Files/Mozilla Firefox/firefox.exe");
const maxPages = Number(option("pages", 2));
const scale = Number(option("scale", 1));
const at = option("at", null);
if (!input || !outDir) {
  console.error(
    "usage: node perf/view-pdf-firefox.mjs <file.pdf> <out-dir> [--firefox <firefox.exe>] [--pages n] [--scale n] [--at <name>]",
  );
  process.exit(2);
}
if (!existsSync(firefox)) {
  console.error(`no Firefox at ${firefox}: name it with --firefox`);
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({ browser: "firefox", executablePath: firefox, headless: true });
let failed = false;
try {
  console.log(`Firefox ${await browser.version()}`);
  const page = await browser.newPage();
  await page.setViewport({ width: 1100, height: 1400, deviceScaleFactor: scale });
  const said = [];
  page.on("console", (m) => said.push(`${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => said.push(`error: ${e.message}`));
  const address = pathToFileURL(resolve(input)).href + (at ? `#nameddest=${encodeURIComponent(at)}` : "");
  await page.goto(address, { waitUntil: "load" });
  await page.waitForFunction(() => globalThis.PDFViewerApplication?.pdfDocument, { timeout: 60000 });
  if (at) {
    // The page the name stands for, as pdf.js reads the file's names, and the page at the
    // top of the viewer's window once it has gone to the address, which it does when its
    // first page is laid out. (The page the viewer calls current is the one it shows most
    // of, which is the next page for a place low on its own.)
    const meant = await page.evaluate(async (name) => {
      const doc = globalThis.PDFViewerApplication.pdfDocument;
      const dest = await doc.getDestination(name);
      return dest ? { page: (await doc.getPageIndex(dest[0])) + 1, top: dest[3] } : null;
    }, at);
    if (meant == null) {
      failed = true;
      console.log(`"${at}" names no destination in the file`);
    } else {
      const arrived = await page
        .waitForFunction(
          (n) => globalThis.PDFViewerApplication.pdfViewer._location?.pageNumber === n,
          { timeout: 30000 },
          meant.page,
        )
        .then(
          () => true,
          () => false,
        );
      const shown = await page.evaluate(() => {
        const at = globalThis.PDFViewerApplication.pdfViewer._location;
        return at ? { page: at.pageNumber, top: Math.round(at.top * 10) / 10 } : null;
      });
      failed ||= !arrived;
      console.log(
        `"${at}" is page ${meant.page}, ${meant.top}pt up it; opened at the name, the viewer's window begins on page ${shown?.page}, ${shown?.top}pt up it`,
      );
    }
  }
  const report = await page.evaluate(async (maxPages) => {
    const app = globalThis.PDFViewerApplication;
    const doc = app.pdfDocument;
    const pages = [];
    for (let n = 1; n <= Math.min(maxPages, doc.numPages); n++) {
      const p = await doc.getPage(n);
      const text = await p.getTextContent();
      const annotations = await p.getAnnotations();
      pages.push({
        text: text.items.map((i) => i.str + (i.hasEOL ? "\n" : "")).join(""),
        fonts: Object.keys(text.styles).length,
        links: annotations.filter((a) => a.subtype === "Link").map((a) => ({ url: a.url ?? null, dest: a.dest ? "a place in the file" : null })),
      });
    }
    const outline = (await doc.getOutline()) ?? [];
    const flat = (items, depth) => items.flatMap((i) => [`${"  ".repeat(depth)}${i.title}${i.count < 0 ? " (folded)" : ""}`, ...flat(i.items, depth + 1)]);
    const info = await doc.getMetadata();
    return { numPages: doc.numPages, title: info.info.Title, producer: info.info.Producer ?? null, outline: flat(outline, 0), pages };
  }, maxPages);
  console.log(`pages: ${report.numPages}; title: ${report.title}`);
  console.log(`outline:\n${report.outline.map((l) => `  ${l}`).join("\n") || "  (none)"}`);
  for (const [i, p] of report.pages.entries()) {
    writeFileSync(join(outDir, `firefox-${i + 1}.txt`), p.text);
    console.log(`page ${i + 1}: ${p.text.length} characters of text, ${p.links.length} links ${JSON.stringify(p.links)}`);
    // Each page is drawn when it is scrolled to; the picture is taken once its canvas is there.
    const handle = await page.waitForSelector(`.page[data-page-number="${i + 1}"]`);
    await handle.evaluate((el) => el.scrollIntoView());
    await page.waitForFunction(
      (n) => document.querySelector(`.page[data-page-number="${n}"]`)?.getAttribute("data-loaded") === "true",
      { timeout: 60000 },
      i + 1,
    );
    await handle.screenshot({ path: join(outDir, `firefox-${i + 1}.png`) });
  }
  const warnings = said.filter((s) => /warn|error/i.test(s));
  console.log(warnings.length ? `the viewer said:\n${warnings.map((w) => `  ${w}`).join("\n")}` : "the viewer warned of nothing");
} catch (e) {
  failed = true;
  console.error(`view-pdf-firefox: ${e.stack ?? e}`);
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
