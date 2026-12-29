// Gate: every NOTE and WARNING of a contributed package's section is tied to the test cases
// behind it, and every package test project is in order.
//
// A contributed package's test project (test/package-tests/<Package>/, README there) holds a
// case for each claim the section's callouts make. A callout names its cases in an HTML comment
// on the line above it:
//
//     <!-- test: FileSystemTools.GetRelativePath_LongBase, compile NoWin64 -->
//     > [!WARNING]
//
// with `Fixture.Sub` for a [TestCase], `compile <Name>` for a compile case, `probe <id>` for a
// scenario of the package's probe/ harness, or `none -- <reason>` for a callout no program can
// check. A marker may also name what any page's marker can (scripts/lib/test-markers.mjs), a
// reproducer under bugs/ for a fact of twinBASIC, say: scripts/check_callout_evidence.mjs checks
// those items. This gate reads only the sources: the section's pages, the project's files and the
// template that names the package's version. It needs no twinBASIC install; running the cases is
// scripts/package_tests.mjs.
//
// For a package with a test project it checks that:
//   * every callout of the section's pages has a marker, and every item of it names something
//     that exists;
//   * every case is named by some marker, a compile case of the compile/ project included;
//   * compile/, when there is one, holds compile cases only;
//   * every [TestCase] Sub starts with Expect.Begin and ends with Expect.Done, and every
//     [TestCase] can be called;
//   * expect.json is for the version the section documents (its indexed_from, which the sample
//     template references) and names only cases that exist;
//   * RunAll.twin is what scripts/package_tests.mjs would write;
//   * the project does not carry its own copy of Expect.twin.
// A section listed in PENDING has no test project yet and is not checked; one listed there that
// has one, or one not listed that has none, fails the gate. A package joins it only when the newest
// version of it does not compile on the newest BETA (WIP.Contributed.md), and its compile/ folder
// then says so.
//
// Probes of the gate's own reading (markers, RunAll, expect.json, verdicts) run first, on inputs
// built here, so the gate means the same against a tree with no test project at all.
//
//     node scripts/check_package_tests.mjs

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../modules/twinDocs/lib/cli.mjs";
import { parseFrontmatter } from "../modules/twinDocs/lib/frontmatter.mjs";
import { markdownFiles } from "../modules/twinDocs/lib/markdown-files.mjs";
import {
  COMPILE_DIR,
  compileSources,
  EXE_DIR,
  exeSources,
  EXPECT_FILE,
  EXPECT_JSON,
  packageTestNames,
  packageVersion,
  RUNALL_FILE,
  templateSettings,
  testSources,
} from "../plugins/twinbasic/package-test-projects.mjs";
import { REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import { createProbes } from "../modules/twinDocs/scripts/lib/gate-probes.mjs";
import { findCases, judgeCompiles } from "./lib/tb-tests.mjs";
import {
  exeOutcomes,
  expectationFor,
  expectFrom,
  judge,
  malformedCases,
  outcomeOf,
  projectCases,
  runAllText,
  runExeText,
  skipReason,
} from "./lib/package-test-cases.mjs";
import { kindOf, markersOf, PACKAGE_KINDS, parseMarker } from "./lib/test-markers.mjs";

exitOnCrash();

const USAGE = `usage: node scripts/check_package_tests.mjs [-h, --help]

Checks that every NOTE and WARNING of a contributed package's section names the
test cases behind it, and that each package test project under
test/package-tests/ is in order: its cases named, well formed, in expect.json
for the documented version, and in its generated RunAll module.

  -h, --help  print this text and exit

Exit codes:
  0  every probe passed and every test project is in order
  1  a probe failed, or a section or test project is not in order
  2  the gate could not run: a refused command line, or a crash`;

if (
  withUsageError(() =>
    parseCli(process.argv.slice(2), {
      options: { help: { type: "boolean", short: "h" } },
      stopAt: ["help"],
    }),
  ).values.help
)
  printHelpAndExit(USAGE);

// The contributed sections that have no test project, because the package does not compile on the
// newest BETA (Generics since BETA 1042). A project of a version that compiles removes it from
// here; the gate fails on a name here with a project, and on a section neither here nor with one.
const PENDING = new Set(["ArrayListLib", "WinReg", "Generics", "NewTabCtl", "VBSQLite12"]);

const DOCS = path.join(REPO_ROOT, "docs");
const SECTIONS = path.join(DOCS, "Reference", "Contributed");
const ROOT = path.join(REPO_ROOT, "test", "package-tests");
const TEMPLATES = path.join(REPO_ROOT, "test", "example-projects");

const { check, report } = createProbes("check_package_tests", "see test/package-tests/README.md");

// ---------------------------------------------------------------- probes

{
  // A row of the package's own sources is not a row of the project's, and the reverse.
  const body = [
    "Module M",
    "    ' CASE InThePackage: package TB5001 Libs/cThing.twin:21",
    "    ' CASE OnlyWin64: win64 package TB5001 cOther.twin:7",
    "    ' CASE OnAnotherLine: package TB5001 cOther.twin:8",
    "    ' CASE OtherCode: package TB5079 cOther.twin:7",
    "End Module",
  ].join("\n");
  const { compiles } = findCases([{ name: "M.twin", text: body }]);
  check(
    "a compile case that names a package's row takes its file, line and architecture from the comment",
    compiles.length === 4 &&
      compiles[0].inPackage &&
      compiles[0].file === "Libs/cThing.twin" &&
      compiles[0].line === 21 &&
      !compiles[0].arch &&
      compiles[1].arch === "win64",
    JSON.stringify(compiles),
  );
  const judged = judgeCompiles(compiles, [
    "{ERROR} /Proj/Packages/Thing/Sources/Libs/cThing.twin [21,54]: TB5001 Validation of call",
    "{ERROR} /Proj/Packages/Thing/Sources/cOther.twin [7,1]: TB5001 Validation of call",
  ]);
  check(
    "a package's row passes on its file, line and code, and fails on any other",
    judged.map((r) => r.pass).join() === "true,true,false,false",
    JSON.stringify(judged),
  );
  const [local] = judgeCompiles(
    [{ name: "L", file: "cOther.twin", line: 7, codes: ["TB5001"], anyError: false }],
    ["{ERROR} /Proj/Packages/Thing/Sources/cOther.twin [7,1]: TB5001 x"],
  );
  check("a case of the project's own source is not met by a package's row", !local.pass, JSON.stringify(local));
  // A case that names its file without its folder fails, and says which path to give.
  const [bare] = judgeCompiles(
    [{ name: "B", file: "cThing.twin", line: 21, codes: ["TB5001"], anyError: false, inPackage: true }],
    ["{ERROR} /Proj/Packages/Thing/Sources/Libs/cThing.twin [21,54]: TB5001 Validation of call"],
  );
  check(
    "a package case that leaves out its file's folder is told the path to name",
    !bare.pass &&
      bare.detail.endsWith("; TB5001 is on that line of libs/cthing.twin: name the file by its path under Sources"),
    JSON.stringify(bare),
  );
  // A case that finds no row is told the rows the compiler did report in its half.
  const [elsewhere] = judgeCompiles(
    [{ name: "E", file: "cGone.twin", line: 3, codes: ["TB5001"], anyError: false, inPackage: true }],
    [
      "{ERROR} /Proj/Packages/Thing/Sources/cOther.twin [7,1]: TB5001 Validation of call",
      "{ERROR} /Proj/Sources/M.twin [2,1]: TB5079 Unrecognized symbol",
    ],
  );
  check(
    "a package case that finds no row is told the rows the compiler reported in the package",
    !elsewhere.pass && elsewhere.detail.endsWith("got none; the compiler reported TB5001 cother.twin:7"),
    JSON.stringify(elsewhere),
  );
}

{
  const text = runExeText([
    { fixture: "A", name: "One" },
    { fixture: "A", name: "Two" },
  ]);
  check(
    "the exe project's runner tells tbrun the build ended, and runs and prints each case in order",
    /\[RunAfterBuild\]/.test(text) &&
      /Public Sub Main\(\)/.test(text) &&
      text.indexOf('TbRun.Out "CASE A.One: "') > 0 &&
      text.indexOf('TbRun.Out "CASE A.One: "') < text.indexOf('TbRun.Out "CASE A.Two: "'),
    text,
  );
  const got = exeOutcomes(["built", "CASE A.One: ", "CASE A.Two: 1 of 1 checks failed: x: expected 1, got 2"]);
  check(
    "a case's line with nothing after its name passed, and one with a report failed with it, its colons kept",
    got.size === 2 &&
      got.get("A.One").kind === "pass" &&
      got.get("A.Two").kind === "fail" &&
      got.get("A.Two").detail === "1 of 1 checks failed: x: expected 1, got 2",
    JSON.stringify([...got]),
  );
}

{
  // The compiler counts a lone CR as a line end (BETA 1010), so a compile case
  // is numbered the same whichever of the three ends the lines above it.
  const body = ["Module M", "    Sub S()", "        x = 1 ' CASE C1: TB5079", "    End Sub", "End Module"];
  const lines = (eol) => findCases([{ name: "M.twin", text: body.join(eol) }]).compiles.map((c) => c.line);
  const mixed = findCases([{ name: "M.twin", text: `${body[0]}\r${body[1]}\r\n${body.slice(2).join("\n")}` }]);
  check(
    "a compile case is on the same line after CRLF, LF, a lone CR or a mix of them",
    [lines("\r\n"), lines("\n"), lines("\r"), mixed.compiles.map((c) => c.line)].every((l) => l.join() === "3"),
    JSON.stringify([lines("\r\n"), lines("\n"), lines("\r"), mixed.compiles]),
  );
  const [judged] = judgeCompiles(mixed.compiles, ["{ERROR} /P/Sources/M.twin [3,9]: TB5079 Unrecognized symbol 'x'"]);
  check("a compile case is judged by the diagnostic on its line", judged?.pass === true, JSON.stringify(judged));
}

{
  const page = [
    "Text.",
    "<!-- test: A.One, compile NoWin64 -->",
    "> [!WARNING]",
    "> Wrong.",
    "",
    "> [!NOTE]",
    "> Unmarked.",
    "",
    "```md",
    "> [!NOTE]",
    "```",
    "  <!-- test: none -- needs a person at the dialog -->",
    "  > [!NOTE]",
    "",
    "<!-- test: B.Two -->",
    "A paragraph the case checks.",
    "",
    "> [!NOTE]",
    "> Inside the region.",
    "<!-- /test -->",
  ].join("\n");
  const { callouts: c, markers: mk, problems } = markersOf(page);
  check("a callout in a fence is not a callout", c.length === 4, JSON.stringify(c));
  check(
    "a marker on the line above a callout is read, item by item, and marks it",
    c[0]?.kind === "WARNING" &&
      c[0].marked &&
      JSON.stringify(mk[0]?.items) === JSON.stringify([{ case: "A.One" }, { compile: "NoWin64" }]),
    JSON.stringify([c[0], mk[0]]),
  );
  check(
    "a callout with no marker above and no region around it is not marked",
    c[1]?.marked === false,
    JSON.stringify(c[1]),
  );
  check(
    "an indented callout and its marker are read, and none keeps its reason",
    c[2]?.marked && mk[1]?.items?.[0]?.none === "needs a person at the dialog",
    JSON.stringify([c[2], mk[1]]),
  );
  check(
    "a marker above a paragraph opens a region, which marks a callout inside it and closes cleanly",
    c[3]?.marked && JSON.stringify(mk[2]?.items) === JSON.stringify([{ case: "B.Two" }]) && problems.length === 0,
    JSON.stringify({ c3: c[3], mk2: mk[2], problems }),
  );
  const bad = markersOf(
    [
      "<!-- test: A.B -->",
      "Text.",
      "<!-- test: A.C -->",
      "More.",
      "<!-- /test -->",
      "<!-- /test -->",
      "<!-- test: A.D -->",
      "Open.",
    ].join("\n"),
  ).problems;
  check(
    "a region inside a region, a close with no region and a region left open are each reported",
    bad.length === 3 &&
      bad.some((p) => p.includes("inside")) &&
      bad.some((p) => p.includes("closes no")) &&
      bad.some((p) => p.includes("not closed")),
    bad.join("\n"),
  );
  check(
    "an item the marker grammar does not know is bad, and none without a reason is bad",
    parseMarker("A.B, whatever")[1].bad === "whatever" &&
      parseMarker("none").length === 1 &&
      !!parseMarker("none")[0].bad,
    JSON.stringify([parseMarker("A.B, whatever"), parseMarker("none")]),
  );
}

{
  const expect = {
    cases: {
      "F.Hangs": { hangs: true },
      "F.Fails": { fails: "1 of 1 checks failed: x: expected 1, got 2" },
      "F.Only64": { win32: "pass", win64: { fails: "boom" } },
    },
  };
  const text = runAllText({
    pkg: "Pkg",
    version: "1.2.3.4",
    tests: [
      { fixture: "F", name: "Passes" },
      { fixture: "F", name: "Hangs" },
    ],
    expect,
  });
  check(
    "RunAll calls a case and judges what it left, and skips one that never returns",
    text.includes('        F.Passes\n        Expect.EndCase "F.Passes", Err.Number, Err.Description') &&
      text.includes('Expect.Skip "F.Hangs", "it does not return in version 1.2.3.4"') &&
      !text.includes("        F.Hangs\n"),
    text,
  );
  check(
    "RunAll skips a case that ends in a crash: a native exception, an abort, or out of memory",
    [
      ["(runtime error -2147467259: NATIVE EXCEPTION: STACK_OVERFLOW)", "it ends in a native exception in version 1"],
      ["aborted", "the test runner aborts it in version 1"],
      ["(runtime error -2147024882: Automation error)", "it runs out of memory in version 1"],
      ["1 of 1 checks failed: x: expected 1, got 2", ""],
      ["(runtime error -21470248820: not this one)", ""],
    ].every(([detail, why]) => skipReason({ kind: "fail", detail }, "1") === why) &&
      skipReason({ kind: "pass", detail: "" }, "1") === "",
    "",
  );
  check(
    "expect.json: an unnamed case passes, an entry may differ by architecture",
    expectationFor(expect, "F.Passes", "win32").kind === "pass" &&
      expectationFor(expect, "F.Only64", "win32").kind === "pass" &&
      expectationFor(expect, "F.Only64", "win64").detail === "boom",
  );
  const assertion = outcomeOf({
    pass: false,
    detail: "ASSERTION FAILED: 1 of 1 checks failed: x: expected 1, got 2 (line 12)",
  });
  check(
    "a failure is judged without its line and the assertion prefix",
    judge(expectationFor(expect, "F.Fails", "win32"), assertion) === "documented",
    JSON.stringify(assertion),
  );
  check(
    "a case expected to fail that passes is fixed; one that fails otherwise is changed",
    judge(expectationFor(expect, "F.Fails", "win32"), { kind: "pass", detail: "" }) === "fixed" &&
      judge(expectationFor(expect, "F.Fails", "win32"), { kind: "fail", detail: "other" }) === "changed" &&
      judge(
        { kind: "pass", detail: "" },
        outcomeOf({ pass: false, detail: "no answer from the compiler after 20 s" }),
      ) === "changed",
  );
  const next = expectFrom({
    version: "1.2.3.4",
    names: ["F.Passes", "F.Only64"],
    outcomes: new Map([
      ["F.Passes", { win32: { kind: "pass" }, win64: { kind: "pass" } }],
      ["F.Only64", { win32: { kind: "pass" } }],
    ]),
    previous: expect,
  });
  check(
    "expect.json from a run of one architecture keeps the other's entry, and leaves out a case that passes",
    JSON.stringify(next) ===
      JSON.stringify({ version: "1.2.3.4", cases: { "F.Only64": { win32: "pass", win64: { fails: "boom" } } } }),
    JSON.stringify(next),
  );
  const files = [
    {
      name: "F.twin",
      text: "[TestFixture]\nModule F\n[TestCase]\nSub Good()\n  Expect.Begin\n  x = 1\n  Expect.Done ' end\nEnd Sub\n[TestCase]\nSub Bad()\n  x = 1\nEnd Sub\nEnd Module\n",
    },
  ];
  const bad = malformedCases(files, projectCases(files).tests);
  check(
    "a case that does not start with Expect.Begin and end with Expect.Done is reported, a comment after Done is not",
    bad.length === 2 && bad.every((b) => b.includes("F.Bad")),
    bad.join("\n"),
  );
}

// ---------------------------------------------------------------- the corpus

const problems = [];
const allPages = await markdownFiles(SECTIONS);
const sections = allPages.filter((rel) => /^[^/]+\/index\.md$/.test(rel)).map((rel) => rel.split("/")[0]);
const projects = packageTestNames(ROOT);

for (const name of projects) {
  if (!sections.includes(name))
    problems.push(`test/package-tests/${name}: no section docs/Reference/Contributed/${name}/`);
}
if (existsSync(path.join(ROOT, EXPECT_FILE)) === false) problems.push(`test/package-tests/${EXPECT_FILE} is missing`);

let covered = 0;
for (const pkg of sections) {
  const has = projects.includes(pkg);
  if (PENDING.has(pkg)) {
    if (has) problems.push(`${pkg} has a test project: remove it from PENDING in scripts/check_package_tests.mjs`);
    problems.push(...checkCompileOnly(pkg).map((p) => `${pkg}: ${p}`));
    continue;
  }
  if (!has) {
    problems.push(`${pkg}: no test project under test/package-tests/${pkg}/, and not in PENDING`);
    continue;
  }
  covered++;
  problems.push(...checkPackage(pkg).map((p) => `${pkg}: ${p}`));
}
for (const name of PENDING) {
  if (!sections.includes(name)) problems.push(`PENDING names ${name}, which has no section`);
}

check(
  `every contributed section's callouts name their cases (${covered} with a test project, ${PENDING.size} pending)`,
  problems.length === 0,
  problems.join("\n"),
);

process.exit(report());

// ---------------------------------------------------------------- one package

function checkPackage(pkg) {
  const out = [];
  const dir = path.join(ROOT, pkg);
  const landing = readFileSync(path.join(SECTIONS, pkg, "index.md"), "utf8");
  const indexedFrom = String(parseFrontmatter(landing).data?.indexed_from ?? "");
  let version;
  try {
    version = packageVersion(templateSettings(TEMPLATES, pkg), pkg);
  } catch (e) {
    return [e.message];
  }
  if (version !== indexedFrom)
    out.push(`the sample template references ${version}, the section documents ${indexedFrom}`);

  if (existsSync(path.join(dir, "Sources", EXPECT_FILE)))
    out.push(`Sources/${EXPECT_FILE} is a copy: the shared one is used`);
  const files = testSources(ROOT, pkg);
  const { tests, compiles: own, problems: callable } = projectCases(files);
  out.push(...callable, ...malformedCases(files, tests));
  const compileProject = projectCases(compileSources(ROOT, pkg));
  out.push(...compileProject.problems.map((p) => `${COMPILE_DIR}/: ${p}`));
  if (compileProject.tests.length) out.push(`${COMPILE_DIR}/ holds a [TestCase]: it holds compile cases only`);
  const exeFiles = exeSources(ROOT, pkg);
  const exeProject = projectCases(exeFiles);
  out.push(...exeProject.problems.map((p) => `${EXE_DIR}/: ${p}`), ...malformedCases(exeFiles, exeProject.tests));
  if (exeProject.compiles.length) out.push(`${EXE_DIR}/ holds a compile case: they go in ${COMPILE_DIR}/`);
  const allTests = [...tests, ...exeProject.tests];
  const compiles = [...own, ...compileProject.compiles];
  for (const c of compileProject.compiles)
    if (own.some((x) => x.name === c.name)) out.push(`two compile cases are named ${c.name}`);

  const expectFile = path.join(dir, EXPECT_JSON);
  let expect = { cases: {} };
  if (!existsSync(expectFile)) out.push(`${EXPECT_JSON} is missing`);
  else {
    try {
      expect = JSON.parse(readFileSync(expectFile, "utf8"));
    } catch (e) {
      out.push(`${EXPECT_JSON}: ${e.message}`);
    }
    if (expect.version !== version)
      out.push(`${EXPECT_JSON} is for version ${expect.version}, the section documents ${version}`);
    if (
      expect.arches !== undefined &&
      (!Array.isArray(expect.arches) ||
        !expect.arches.length ||
        expect.arches.some((a) => !["win32", "win64"].includes(a)))
    )
      out.push(`${EXPECT_JSON}: arches is a non-empty list of win32 and win64, or absent for both`);
  }
  const caseNames = new Set([...allTests.map((t) => `${t.fixture}.${t.name}`), ...compiles.map((c) => c.name)]);
  for (const name of Object.keys(expect.cases ?? {})) {
    if (!caseNames.has(name)) out.push(`${EXPECT_JSON} names ${name}, which is not a case`);
    try {
      expectationFor(expect, name, "win32");
      expectationFor(expect, name, "win64");
    } catch (e) {
      out.push(e.message);
    }
  }

  const runAll = files.find((f) => f.name === RUNALL_FILE)?.text ?? null;
  if (runAll !== runAllText({ pkg, version, tests, expect })) {
    out.push(
      `Sources/${RUNALL_FILE} is ${runAll === null ? "missing" : "out of date"}: run node scripts/package_tests.mjs ${pkg}`,
    );
  }

  const named = new Set();
  const hasProbe = existsSync(path.join(dir, "probe"));
  for (const rel of sectionPages(pkg)) {
    const text = readFileSync(path.join(SECTIONS, pkg, rel), "utf8");
    const { callouts, markers, problems: regionProblems } = markersOf(text);
    out.push(...regionProblems.map((p) => `${rel} ${p}`));
    for (const c of callouts) {
      if (c.kind !== "NOTE" && c.kind !== "WARNING") continue;
      if (!c.marked)
        out.push(
          `${rel} line ${c.line}: the ${c.kind} has no <!-- test: ... --> marker on the line above, nor a region around it`,
        );
    }
    for (const mk of markers) {
      const where = `${rel} line ${mk.line}`;
      if (!mk.items.length) out.push(`${where}: the marker names nothing`);
      // A bad item, and one that names something outside the project, are
      // check_callout_evidence.mjs's to report.
      for (const item of mk.items.filter((i) => PACKAGE_KINDS.has(kindOf(i)))) {
        if (item.case && !allTests.some((t) => `${t.fixture}.${t.name}` === item.case))
          out.push(`${where}: no [TestCase] ${item.case}`);
        else if (item.compile && !compiles.some((x) => x.name === item.compile))
          out.push(`${where}: no compile case ${item.compile}`);
        else if (item.probe && !hasProbe)
          out.push(`${where}: names probe ${item.probe}, and the project has no probe/ folder`);
        if (item.case) named.add(item.case);
        if (item.compile) named.add(item.compile);
      }
    }
  }
  for (const name of caseNames) if (!named.has(name)) out.push(`the case ${name} is named by no marker of the section`);
  return out;
}

// A package with no test project, which does not compile: its compile/ alone says so, each case
// named by a marker and each marker naming a case, and a marker names nothing else of a project.
function checkCompileOnly(pkg) {
  const out = [];
  const { tests, compiles, problems: bad } = projectCases(compileSources(ROOT, pkg));
  out.push(...bad.map((p) => `${COMPILE_DIR}/: ${p}`));
  if (tests.length) out.push(`${COMPILE_DIR}/ holds a [TestCase]: it holds compile cases only`);
  const named = new Set();
  for (const rel of sectionPages(pkg)) {
    for (const mk of markersOf(readFileSync(path.join(SECTIONS, pkg, rel), "utf8")).markers) {
      const where = `${rel} line ${mk.line}`;
      for (const item of mk.items.filter((i) => PACKAGE_KINDS.has(kindOf(i)))) {
        if (!item.compile)
          out.push(`${where}: the package has no test project, so a marker names no [TestCase] or probe`);
        else if (!compiles.some((c) => c.name === item.compile)) out.push(`${where}: no compile case ${item.compile}`);
        else named.add(item.compile);
      }
    }
  }
  for (const c of compiles) if (!named.has(c.name)) out.push(`the case ${c.name} is named by no marker of the section`);
  return out;
}

// The section's pages, relative to its folder.
function sectionPages(pkg) {
  const prefix = `${pkg}/`;
  return allPages.filter((rel) => rel.startsWith(prefix)).map((rel) => rel.slice(prefix.length));
}
