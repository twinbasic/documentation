// Draws the pictures of the tbSkiaPackage section with the package itself, and writes them into
// docs/Reference/Contributed/tbSkiaPackage/Images/ (WIP.tbSkiaPackage.md, Pictures).
//
//     node scripts/skia_pictures.mjs [--drover] [--dry-run]
//
// The program is scripts/skia-pictures/Pictures.twin. It is staged in a copy of the
// contributed-tbSkiaPackage sample template (the console template, its Settings, and the package
// from the TWINSERV cache), with a module that names the folder it writes into, and run by tbrun
// for win64, the one target the package builds for. Each picture comes as <Name>.png, for the dark
// theme, and <Name>.light.png; both are twice the size the pages show them at.
//
// Not a gate: it needs a twinBASIC install, as check_examples does. Run it after changing the
// program or moving the package to a new version, and look at the pictures before committing them.

import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../modules/twinDocs/lib/cli.mjs";
import { DOCS_DIR, REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import { embeddedPackages, TEMPLATE_ARCH, templateChain, templateSettingsPath } from "./lib/example-batches.mjs";
import { ensurePackages } from "./lib/twinserv-cache.mjs";

exitOnCrash();

const USAGE = `usage: node scripts/skia_pictures.mjs [--drover] [--dry-run] [-h, --help]

Draws the pictures of the tbSkiaPackage section with the package, from
scripts/skia-pictures/Pictures.twin, and writes them into
docs/Reference/Contributed/tbSkiaPackage/Images/.

  --drover     run tbrun under Drover (WIP.md, Lanes)
  --dry-run    draw the pictures, and leave them in the temp folder
  -h, --help   print this text and exit

Exit codes:
  0  every picture was drawn (and copied, without --dry-run)
  1  the program did not run, or a picture is missing
  2  a refused command line, or the package could not be had`;

const cli = withUsageError(() =>
  parseCli(process.argv.slice(2), {
    options: {
      drover: { type: "boolean" },
      "dry-run": { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
    stopAt: ["help"],
  }),
);
if (cli.values.help) printHelpAndExit(USAGE);

const TEMPLATE = "contributed-tbSkiaPackage";
const TEMPLATES = path.join(REPO_ROOT, "test", "example-projects");
const PROGRAM = path.join(REPO_ROOT, "scripts", "skia-pictures", "Pictures.twin");
const IMAGES = path.join(DOCS_DIR, "Reference", "Contributed", "tbSkiaPackage", "Images");
// The process's own temp folder, never a Drover job's: the job's is emptied when it ends.
const WORK = path.join(os.tmpdir(), "skia-pictures");
const STAGE = path.join(WORK, "stage");
const OUT = path.join(WORK, "out");

// The stage: the template's chain, base first, then the package it embeds.
rmSync(WORK, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const name of templateChain(TEMPLATE)) cpSync(path.join(TEMPLATES, name), STAGE, { recursive: true });
let packages;
try {
  const list = embeddedPackages(JSON.parse(readFileSync(templateSettingsPath(TEMPLATES, TEMPLATE), "utf8")));
  const trees = await ensurePackages(list, { log: (line) => console.log(line) });
  packages = list.map((p, i) => ({ ...p, tree: trees[i] }));
} catch (e) {
  console.error(`skia_pictures: ${e.message}`);
  process.exit(2);
}
for (const p of packages) cpSync(p.tree, path.join(STAGE, "Packages", p.folder), { recursive: true });

// The program is a [RunAfterBuild] Sub; the template's empty Sub Main stays the startup object.
copyFileSync(PROGRAM, path.join(STAGE, "Sources", "Pictures.twin"));
const outLiteral = OUT.replaceAll("/", "\\").replaceAll('"', '""');
writeFileSync(
  path.join(STAGE, "Sources", "PicturesOut.twin"),
  `' Written by scripts/skia_pictures.mjs: the folder the pictures are written into.\r\nModule PicturesOut\r\n    Public Const OUT_DIR As String = "${outLiteral}"\r\nEnd Module\r\n`,
  "utf8",
);
const settingsPath = path.join(STAGE, "Settings");
const settings = JSON.parse(readFileSync(settingsPath, "utf8"));
settings["project.name"] = "SkiaPictures";
// An explicit file, never the ${SourcePath} template, which opens a Save dialog on a build.
settings["project.buildPath"] = path.join(STAGE, "SkiaPictures.exe").replaceAll("/", "\\");
writeFileSync(settingsPath, `${JSON.stringify(settings, null, "\t")}\n`, "utf8");

const args = [path.join(REPO_ROOT, "scripts", "tbrun.mjs"), STAGE, "--arch", TEMPLATE_ARCH[TEMPLATE] ?? "win64"];
if (cli.values.drover) args.push("--drover");
console.log(`skia_pictures: running ${PROGRAM} in ${STAGE}`);
const run = spawnSync(process.execPath, args, {
  cwd: REPO_ROOT,
  stdio: ["ignore", "pipe", "inherit"],
  encoding: "utf8",
  windowsHide: true,
});
process.stdout.write(run.stdout ?? "");
if (run.status !== 0) {
  console.error(`skia_pictures: tbrun exited with ${run.status ?? run.signal}`);
  process.exit(1);
}

// What the program says it wrote, and what is there. A light picture needs its dark one, which
// the build requires; a picture that is the same in both themes, as the tutorial's card, has none.
const said = [...(run.stdout ?? "").matchAll(/^picture (\S+\.png) (\d+)x(\d+)/gm)].map((m) => m[1]);
if (!/^pictures done/m.test(run.stdout ?? "")) {
  console.error("skia_pictures: the program did not finish (no 'pictures done' line)");
  process.exit(1);
}
const missing = said.filter((f) => !existsSync(path.join(OUT, f)));
const light = said.filter((f) => f.endsWith(".light.png"));
const unpaired = light.filter((f) => !said.includes(f.replace(/\.light\.png$/, ".png")));
if (missing.length || unpaired.length || !said.length) {
  for (const f of missing) console.error(`skia_pictures: ${f} was not written`);
  for (const f of unpaired) console.error(`skia_pictures: ${f} has no dark picture`);
  if (!said.length) console.error("skia_pictures: the program wrote no picture");
  process.exit(1);
}

// A PNG's size, from its IHDR chunk.
const pngSize = (file) => {
  const b = readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};
if (!cli.values.dryRun) mkdirSync(IMAGES, { recursive: true });
for (const f of readdirSync(OUT).sort()) {
  const { width, height } = pngSize(path.join(OUT, f));
  if (!cli.values.dryRun) copyFileSync(path.join(OUT, f), path.join(IMAGES, f));
  const shown = f.endsWith(".light.png") ? "" : `  {:width="${width / 2}" height="${height / 2}"}`;
  console.log(`  ${f}  ${width}x${height}${shown}`);
}
console.log(
  cli.values.dryRun
    ? `skia_pictures: ${said.length} pictures in ${OUT}`
    : `skia_pictures: ${said.length} pictures written into ${path.relative(REPO_ROOT, IMAGES)}`,
);
