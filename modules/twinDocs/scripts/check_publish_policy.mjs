// The gate on builder/publish-policy.mjs's gate.
//
// A build that passes says only "nothing in docs/ is currently refused",
// which is also what an allowlist widened until it refuses nothing says.
// The interesting assertion is the other one -- that the types worth
// refusing are still refused -- and a build over a clean tree can never
// make it. So it is made here, against named probes.
//
// No browser, no built tree, ~40 ms. It reads nothing under docs/ --
// every input is a probe this file plants -- so it is a test of the
// toolchain rather than of the site, and it runs first in test.bat
// rather than in check.bat.

import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import yaml from "js-yaml";

import { discover } from "../builder/discover.mjs";
import { loadPlugins, onlineFilesOf } from "../builder/plugins.mjs";
import {
  publishPolicyFor,
  unpublishableSourceFiles,
  unpublishableTreePaths,
  SOURCE_EXTENSIONS,
  BUILD_EXTENSIONS,
} from "../builder/publish-policy.mjs";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { DOCS_DIR, REPO_ROOT, engineRel } from "../lib/repo-paths.mjs";

exitOnCrash();

const USAGE = `usage: node ${engineRel("scripts/check_publish_policy.mjs")} [--src DIR] [-h, --help]

Checks that the publish allowlist of builder/publish-policy.mjs still refuses
the file types it should, and that the source tree holds nothing it refuses.

  --src DIR   the source tree to check (default the docs/ of the repository)
  -h, --help  print this text and exit

Exit codes:
  0  every assertion held, and the source tree holds no file the allowlist refuses
  1  an assertion failed, or the source tree holds a file the allowlist refuses
  2  the gate could not run: a refused command line, or a crash`;

const { values } = withUsageError(() =>
  parseCli(process.argv.slice(2), {
    options: { src: { type: "string" }, help: { type: "boolean", short: "h" } },
    stopAt: ["help"],
  }),
);
if (values.help) printHelpAndExit(USAGE);
// The site's own docs/ from any folder, not a docs/ of the working directory's: the
// engine's folder has one too, and checking that one would pass and say nothing.
const SRC = values.src ?? (path.relative(process.cwd(), DOCS_DIR).replaceAll(path.sep, "/") || ".");

// Each probe names why refusing it matters. A probe that starts passing
// is the allowlist having been widened -- deliberately or not -- and the
// failure should say which line of publish-policy.mjs to look at.
// biome-ignore format: a table, one entry per line
const MUST_REFUSE = [
  ["Reference/NOTES.md",          "markdown with no frontmatter is served as raw markdown (the AppGlobalClassObject bug)"],
  ["Reference/Core/Dim.md.bak",   "editor backup of a real page"],
  ["Features/sample.twin",        "twinBASIC source dropped beside a page it illustrates"],
  ["Features/secrets.json",       "credentials file"],
  ["assets/deploy.pem",           "private key"],
  ["Tutorials/draft.docx",        "working document"],
  ["IDE/build.log",               "build log"],
  ["Thumbs.db",                   "Windows shell cache, created without being asked"],
  ["desktop.ini",                 "Windows folder metadata, created without being asked"],
  ["archive.zip",                 "bulk attachment"],
  ["setup.exe",                   "executable"],
  ["LICENSE",                     "extensionless file that is not the CNAME marker"],
  [".env",                        "dotfile carrying secrets"],
];

// Passing these matters as much as refusing the others: a policy that
// refuses everything also reports a clean sweep over a tree it rejected.
const MUST_ALLOW = [
  ["Reference/Core/Dim.html", "a rendered page"],
  ["assets/images/x.png", "an image"],
  ["assets/images/X.PNG", "an image, shouting -- the extension test is case-insensitive"],
  ["assets/fonts/inter.woff2", "a webfont"],
  ["assets/fonts/Inter-LICENSE.txt", "the licence beside it"],
  ["CNAME", "GitHub Pages' custom-domain marker"],
];

let failures = 0;
const fail = (msg) => {
  failures++;
  console.error(`  FAIL  ${msg}`);
};

// ── 1. The real source tree is clean ────────────────────────────────
const config = yaml.load(await fs.readFile(path.join(SRC, "_config.yml"), "utf8"));
// The files the plug-ins' tasks write, as the build's dispatch task names them.
const pluginFiles = onlineFilesOf(await loadPlugins(config, REPO_ROOT), { config, srcRoot: path.resolve(SRC) }).map(
  (f) => f.rel,
);
const policy = publishPolicyFor(config, { generated: pluginFiles });
const { staticFiles } = await discover(SRC, config.exclude ?? []);
for (const entry of config.bundle_extra ?? []) {
  staticFiles.push({ srcPath: path.resolve(SRC, entry.src), destRel: entry.dest });
}
const live = unpublishableSourceFiles(staticFiles, policy);
if (live.length) {
  for (const f of live) fail(`${SRC}/${f.rel} -- ${f.why}`);
} else {
  console.log(`  ok    ${staticFiles.length} static files under ${SRC}/ are all publishable types`);
}

// ── 2. The probes ───────────────────────────────────────────────────
const asSource = (rels) => rels.map((r) => ({ destRel: r, srcPath: `${SRC}/${r}` }));

const refused = new Set(unpublishableSourceFiles(asSource(MUST_REFUSE.map((p) => p[0])), policy).map((f) => f.rel));
for (const [rel, why] of MUST_REFUSE) {
  if (!refused.has(rel)) fail(`${rel} is now publishable, but should not be: ${why}`);
}
if (refused.size === MUST_REFUSE.length) {
  console.log(`  ok    ${MUST_REFUSE.length} probe types still refused at source`);
}

const allowed = unpublishableSourceFiles(asSource(MUST_ALLOW.map((p) => p[0])), policy);
for (const f of allowed) {
  const why = MUST_ALLOW.find((p) => p[0] === f.rel)?.[1];
  fail(`${f.rel} is refused, but should publish (${why}): ${f.why}`);
}
if (!allowed.length) console.log(`  ok    ${MUST_ALLOW.length} legitimate types still publish`);

// ── 3. bundle_extra is exempt by PATH, not by extension ─────────────
// docs/_config.yml declares each entry with both ends spelled out. That is what makes them shippable; the
// same extension anywhere else must still fail, or declaring one entry
// would quietly bless a whole type.
for (const entry of config.bundle_extra ?? []) {
  const dest = String(entry.dest);
  const ext = dest.slice(dest.lastIndexOf("."));
  if (unpublishableSourceFiles(asSource([dest]), policy).length) {
    fail(`declared bundle_extra ${dest} is refused`);
  }
  const elsewhere = `Reference/stray${ext}`;
  if (!unpublishableSourceFiles(asSource([elsewhere]), policy).length) {
    fail(`${ext} publishes anywhere, not just at the declared ${dest}`);
  }
}
if (!failures) console.log(`  ok    bundle_extra exemptions are path-scoped`);

// ── 3b. A file a plug-in writes, the same way ────────────────────────
// The files the plug-ins' tasks write (onlineFiles, builder/plugins.mjs) must
// publish from the tree at their own paths. One of a type nothing else publishes
// must not anywhere else in a tree, and neither may one found in docs/, even at
// that path, since the build writes the file there. A made-up file stands beside
// the site's own, so that a site whose plug-ins write none still asks.
{
  const before = failures;
  const probe = "downloads/made.probe";
  const withProbe = publishPolicyFor(config, { generated: [...pluginFiles, probe] });
  const extOf = (rel) => path.posix.extname(rel).toLowerCase();
  const own = pluginFiles.filter((rel) => !SOURCE_EXTENSIONS.has(extOf(rel)) && !BUILD_EXTENSIONS.has(extOf(rel)));
  for (const dest of [...own, probe]) {
    if (unpublishableTreePaths([dest], withProbe).length) fail(`the generated file ${dest} is refused in a tree`);
    if (!unpublishableTreePaths([`Reference/stray${extOf(dest)}`], withProbe).length) {
      fail(`${extOf(dest)} publishes from a tree anywhere, not just at ${dest}`);
    }
    if (!unpublishableSourceFiles(asSource([dest]), withProbe).length) {
      fail(`a file in docs/ at ${dest} publishes, though the build writes that file`);
    }
  }
  if (failures === before) {
    const which = own.length ? own.join(", ") : "none of this site's";
    console.log(`  ok    a generated file's exemption is path-scoped and tree-only (${which}, and a probe)`);
  }
}

// ── 4. The two surfaces stay distinct ───────────────────────────────
// BUILD_EXTENSIONS exists so the build can emit sitemap.xml and
// search-data.json without blessing a stray docs/secrets.json. Folding
// the two sets together would pass every other assertion here.
for (const ext of BUILD_EXTENSIONS) {
  if (SOURCE_EXTENSIONS.has(ext)) {
    fail(`${ext} is in both SOURCE_EXTENSIONS and BUILD_EXTENSIONS -- ` + `the source surface no longer refuses it`);
  }
  const probe = [`Reference/probe${ext}`];
  if (!unpublishableSourceFiles(asSource(probe), policy).length) {
    fail(`${ext} publishes from source, not just from the build`);
  }
  if (unpublishableTreePaths(probe, policy).length) {
    fail(`${ext} is refused in a tree, but the build emits it`);
  }
}
if (!failures) console.log(`  ok    build-only types (${[...BUILD_EXTENSIONS].join(", ")}) are refused at source`);

// ── 4b. publish_types adds what it names, and nothing else ──────────
{
  const before = failures;
  if (config.publish_types !== undefined) {
    fail(`${SRC}/_config.yml sets publish_types, which publishes every file of those types; use bundle_extra`);
  }
  const wider = publishPolicyFor({ publish_types: [".pdf"] });
  if (unpublishableSourceFiles(asSource(["assets/a.PDF"]), wider).length)
    fail(".pdf in publish_types is refused at source");
  if (unpublishableTreePaths(["assets/a.pdf"], wider).length) fail(".pdf in publish_types is refused in a tree");
  if (!unpublishableSourceFiles(asSource(["assets/a.pdf"]), policy).length)
    fail(".pdf publishes though no config names it");
  const still = unpublishableSourceFiles(asSource(MUST_REFUSE.map((p) => p[0])), wider);
  if (still.length !== MUST_REFUSE.length) fail("publish_types: [.pdf] lets another type through");
  for (const bad of [".pdf", ["pdf"], [".PDF"], [".*"], [7], [".md"]]) {
    let threw = false;
    try {
      publishPolicyFor({ publish_types: bad });
    } catch {
      threw = true;
    }
    if (!threw) fail(`publish_types: ${JSON.stringify(bad)} is accepted`);
  }
  if (failures === before) console.log("  ok    publish_types adds only the types it names, and the site names none");
}

// ── 5. The .md refusal names a cause that can actually happen ───────
// The message for a `.md` tells the reader the opening `---` must be the
// first line. That is the right advice only while the two faults which
// come to mind first are handled elsewhere -- and an earlier draft named
// one of them, which would have sent every reader looking for something
// that cannot happen. Both halves are asserted here against real files,
// because nothing else in the repo does:
//
//   * a UTF-8 BOM is stripped before parsing, so a BOM'd page is a page;
//   * malformed YAML throws from discover.mjs and never falls through.
//
// If either stops holding, the message is wrong and this says so.
{
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "publish-policy-"));
  try {
    const probe = async (name, body) => {
      const dir = path.join(tmp, name);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, "probe.md"), body);
      try {
        const { pages } = await discover(dir, []);
        return pages.length ? "page" : "static";
      } catch (err) {
        return "throws: " + err.message.split("\n")[0];
      }
    };
    const FM = "---\ntitle: X\npermalink: /x\n---\nbody\n";

    // Written as an escape, not as the character: a literal BOM inside a
    // string literal is invisible, and an editor stripping it would turn
    // this assertion into a no-op that still passes.
    const bom = await probe("bom", "\u{FEFF}" + FM);
    if (bom !== "page") {
      fail(
        `a UTF-8 BOM now yields "${bom}", not a page -- discover.mjs's ` +
          `stripBom() is gone, and publish-policy.mjs's .md message should ` +
          `name the BOM again`,
      );
    }

    const bad = await probe("badyaml", "---\ntitle: [unclosed\n---\nbody\n");
    if (!bad.startsWith("throws:")) {
      fail(
        `malformed frontmatter YAML now yields "${bad}" instead of its own ` +
          `error -- it would reach the publish policy, whose .md message does ` +
          `not mention it`,
      );
    }

    const lead = await probe("leadingblank", "\n" + FM);
    if (lead !== "static") {
      fail(
        `a blank line before the opening delimiter now yields "${lead}" -- ` +
          `the .md message's advice no longer describes a real fault`,
      );
    }
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
  if (!failures) console.log("  ok    the .md refusal names a fault that can actually occur");
}

if (failures) {
  console.error(`\ncheck_publish_policy: ${failures} failure(s). ` + `See builder/publish-policy.mjs.`);
  process.exit(1);
}
console.log("check_publish_policy: ok");
