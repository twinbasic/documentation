#!/usr/bin/env node
// Gate: every page's Common Errors section is what the run-time error data under errors/
// writes, and the data is in order.
//
//     node scripts/check_errors.mjs
//
// The data (errors/*.yml, its format in WIP.Errors.md) lists the cases that raise each
// error a documented procedure raises; scripts/errors.mjs run measures them in
// twinBASIC and VB6, and scripts/errors.mjs write writes each page's section between
// <!-- errors: ... --> and <!-- /errors -->. This gate needs neither runtime. It checks
// that:
//   * every data file and errors/messages.yml reads, with no unknown key, and every
//     error number the data names has its message;
//   * a row that differs from VB6 names its reproducer under bugs/, or says pending;
//   * every page the data names exists, in one data file only, and its section is
//     what write would make of it, or absent when the data gives it none;
//   * no page under docs/ has a section the data does not name;
//   * the index of the numbers on the central page, docs/Reference/Run-time-Errors.md,
//     is what write makes of the data and errors/messages.yml.
// It starts with probes of the library on inputs of its own.
//
// Exit codes:
//   0  all pass
//   1  a probe or the corpus failed
//   2  the gate could not run: a refused command line, or a crash

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import yaml from "js-yaml";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../modules/twinDocs/lib/cli.mjs";
import { markdownFiles } from "../modules/twinDocs/lib/markdown-files.mjs";
import { DOCS_DIR, REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import {
  CENTRAL_PAGE,
  CENTRAL_SHORTCUT,
  caseAtLine,
  compareMessages,
  expectedDescription,
  dataFiles,
  findSection,
  loadDataFile,
  loadMessages,
  messageProbeModule,
  pageLevel,
  pageMeta,
  pagePath,
  probeCases,
  probeModule,
  splitHarness,
  vb6Unattended,
  readData,
  readMessageOutput,
  readMessages,
  readProbeOutput,
  relativeLink,
  renderIndex,
  renderSection,
  spliceIndex,
  spliceSection,
} from "./lib/errors-data.mjs";
import { createProbes } from "../modules/twinDocs/scripts/lib/gate-probes.mjs";

exitOnCrash();

const USAGE = `usage: node scripts/check_errors.mjs [-h, --help]

Checks that every page's Common Errors section is what scripts/errors.mjs write makes
of the data under errors/, and that the data is in order. Needs no twinBASIC or
VB6; measuring the data is scripts/errors.mjs run.

  -h, --help  print this text and exit

Exit codes:
  0  all pass
  1  a probe or the corpus failed
  2  the gate could not run: a refused command line, or a crash`;

if (
  withUsageError(() =>
    parseCli(process.argv.slice(2), { options: { help: { type: "boolean", short: "h" } }, stopAt: ["help"] }),
  ).values.help
)
  printHelpAndExit(USAGE);

const { check, report } = createProbes(
  "check_errors",
  "run node scripts/errors.mjs write for a stale section; the data's format is in WIP.Errors.md",
);

// ------------------------------------------------------------------ probes

const data = (doc) => {
  const problems = [];
  const read = readData(yaml.load(doc), "probe.yml", problems);
  return { ...read, name: "probe.yml", problems };
};
const sample = data(`
beta: 1010
pages:
  A/B.md:
    rows:
      - error: 5
        when: "*x* is negative"
        cases: [F(-1), { decl: Dim X() As Long, run: "ReDim X(1)\\nX(2) = 1" }]
      - error: 9
        when: the index | is out
        vb6: 5
        bug: pending
        cases: [G(1)]
    quiet: [F(1)]
`);
const { messages, problems: sampleMessageProblems } = readMessages({
  5: "Invalid procedure call or argument",
  9: "Subscript out of range",
  "-2147467259": { raised: "Unspecified error", error: "Application-defined or object-defined error" },
});
check(
  "messages read, in both forms",
  sampleMessageProblems.length === 0 &&
    messages.get(-2147467259).raised === "Unspecified error" &&
    messages.get(5).error === messages.get(5).raised,
);
check(
  "a bad message is refused",
  readMessages({
    x: "a",
    1: "",
    2: { raised: "a" },
    3: { raised: "a", error: "a" },
    4: { raised: "a", error: "b", vb6: "c" },
  }).problems.length === 5,
);
check(
  "a sample reads with only the problem it has",
  sample.problems.length === 1 && /without \|/.test(sample.problems[0]),
  sample.problems.join("\n"),
);
check(
  "unknown keys, a missing when and vb6 without bug are refused",
  data(`
beta: 1
pages:
  A.md:
    rows:
      - { error: 5, cases: [x], vb6: 9, colour: red }
`).problems.length === 3,
);
check("a page with nothing to probe is refused", data("beta: 1\npages:\n  A.md: {}\n").problems.length === 1);

const page = sample.pages[0];
page.rows[1].when = "the index is out";
const section = renderSection(page, {
  name: "probe.yml",
  beta: 1010,
  messages,
  level: "###",
  permalink: "/tB/Modules/Strings/Mid",
});
check(
  "the section has the table, its numbers linked to the central page by its shortcut, and the note for VB6 and 64-bit VBA",
  section
    .join("\n")
    .includes(
      "| [5 (`&H5`)](tb:Errors#5), *Invalid procedure call or argument* | *x* is negative |\n| [9 (`&H9`)](tb:Errors#9), *Subscript out of range* | the index is out |\n\n> [!NOTE] BETA 1010\n> When the index is out, VB6 and 64-bit VBA raise error [5 (`&H5`)](tb:Errors#5), *Invalid procedure call or argument*, instead.",
    ),
);
const merged = renderSection(
  {
    rows: [
      { error: 5, when: "*x* is negative", cases: [] },
      { error: 9, when: "the index is out", cases: [] },
      { error: 5, when: "*y* is 0", cases: [] },
    ],
    quiet: [],
  },
  { name: "probe.yml", beta: 1010, messages, level: "##", permalink: "/A" },
).filter((l) => l.startsWith("| ["));
check(
  "rows that raise the same number share one row, their conditions a line each",
  merged.length === 2 && merged[0].endsWith("| *x* is negative<br>*y* is 0 |"),
  merged.join("\n"),
);
check("a page with only quiet cases gets no section", renderSection({ rows: [], quiet: [1] }, { messages }) === null);
const vb6Only = renderSection(
  { rows: [{ error: 0, when: "*x* is 2", vb6: 5, bug: "pending", cases: [{}] }], quiet: [] },
  { name: "probe.yml", beta: 1010, messages, level: "##", permalink: "/A" },
).join("\n");
check(
  "a row of error 0 has its note and no table",
  !vb6Only.includes("| Error |") &&
    vb6Only.includes(
      "## Common Errors\n\n> [!NOTE] BETA 1010\n> When *x* is 2, VB6 and 64-bit VBA raise error [5 (`&H5`)](tb:Errors#5), *Invalid procedure call or argument*; twinBASIC raises none.\n\n<!-- /errors -->",
    ),
  vb6Only,
);
const noteOf = (row) =>
  renderSection(
    { rows: [{ when: "*x* is 2", cases: [{}], ...row }], quiet: [] },
    { name: "probe.yml", beta: 1010, messages, level: "##", permalink: "/A" },
  ).find((l) => l.startsWith("> When"));
const messageRows = renderSection(
  {
    rows: [
      { error: 5, when: "*x* is 2", cases: [{}] },
      { error: 5, when: "*y* is 3", message: "expected an array", cases: [{}] },
    ],
    quiet: [],
  },
  { name: "probe.yml", beta: 1010, messages, level: "##", permalink: "/A" },
).filter((l) => l.startsWith("| ["));
check(
  "a row's message: is its text in the table, and rows of one number with two texts stay apart",
  messageRows.length === 2 && messageRows[1].includes("*expected an array* | *y* is 3 |"),
  messageRows.join("\n"),
);
check(
  "the description run checks: a row's message: in twinBASIC, none for an HRESULT in VB6 or VBA",
  expectedDescription({ error: 5, message: "expected an array" }, "win64", 5, messages) === "expected an array" &&
    expectedDescription({ error: 5, message: "expected an array" }, "vb6", 5, messages) ===
      "Invalid procedure call or argument" &&
    expectedDescription(null, "vba64", -2147467259, messages) === null &&
    expectedDescription(null, "tb", -2147467259, messages) === "Unspecified error",
);
check(
  "64-bit VBA's own difference has a sentence of its own, compared with twinBASIC 64-bit",
  noteOf({ error: 5, vba64: 9, bug: "pending" }) ===
    "> When *x* is 2, 64-bit VBA raises error [9 (`&H9`)](tb:Errors#9), *Subscript out of range*, instead." &&
    noteOf({ error: 5, vb6: 9, vba64: 0, bug: "pending" }) ===
      "> When *x* is 2, VB6 raises error [9 (`&H9`)](tb:Errors#9), *Subscript out of range*, instead; 64-bit VBA raises no error." &&
    noteOf({ error: 5, win64: 0, vba64: 9, bug: "pending" }) ===
      "> When *x* is 2, 64-bit VBA raises error [9 (`&H9`)](tb:Errors#9), *Subscript out of range*; twinBASIC raises none." &&
    noteOf({ error: 6, win64: 0 }) === undefined,
);
check(
  "a row none of whose cases runs in 64-bit VBA says nothing of it",
  noteOf({ error: 0, vb6: 5, bug: "x", cases: [{ only: ["tb", "vb6"] }] }) ===
    "> When *x* is 2, VB6 raises error [5 (`&H5`)](tb:Errors#5), *Invalid procedure call or argument*; twinBASIC raises none.",
);
const onlies = data(`
beta: 1
pages:
  A.md:
    quiet:
      - { expr: a, only: tb }
      - { expr: b, only: [tb, vba64] }
      - { expr: c, only: [tb, vb6] }
      - d
`);
check(
  "only: says which runtimes run a case, tb meaning both twinBASIC builds",
  onlies.problems.length === 0 &&
    ["tb", "win64", "vb6", "vba64"]
      .map((rt) =>
        probeCases([onlies], rt)
          .map((c) => c.label)
          .join(""),
      )
      .join() === "abcd,abcd,cd,bd",
  onlies.problems.join("; "),
);
check(
  "only: refuses a list without tb, an unknown runtime and all three",
  ["[vb6]", "[tb, win64]", "[tb, vb6, vba64]", "vba64"].every(
    (v) => data(`beta: 1\npages:\n  A.md:\n    quiet:\n      - { expr: a, only: ${v} }\n`).problems.length === 1,
  ),
);
check(
  "a vba64: that is its default is refused, and one that differs from twinBASIC 64-bit needs a bug:",
  data("beta: 1\npages:\n  A.md:\n    rows:\n      - { error: 5, vb6: 9, vba64: 9, bug: x, when: x, cases: [x] }\n")
    .problems.length === 1 &&
    data("beta: 1\npages:\n  A.md:\n    rows:\n      - { error: 5, vba64: 9, when: x, cases: [x] }\n").problems
      .length === 1 &&
    data("beta: 1\npages:\n  A.md:\n    rows:\n      - { error: 0, vba64: 9, bug: x, when: x, cases: [x] }\n").problems
      .length === 0,
);
check(
  "error 0 is refused without a vb6: number",
  data("beta: 1\npages:\n  A.md:\n    rows:\n      - { error: 0, when: x, cases: [x] }\n").problems.length === 1,
);

const doc = "# T\n\ntext\n\n```tb\n### Example\n<!-- errors: x -->\n```\n\n### Example\n\ncode\n\n### See Also\n";
const added = spliceSection(doc, section);
check(
  "a new section goes before the Example heading, not one in a fence",
  added.indexOf("### Common Errors") < added.lastIndexOf("### Example") &&
    added.indexOf("### Common Errors") > added.indexOf("```\n\n"),
);
check("writing it again changes nothing", spliceSection(added, section) === added);
check("removing it gives the page back", spliceSection(added, null) === doc);
check("a marker in a fence is not one", findSection(doc).section === null);
check("CRLF stays CRLF", spliceSection(doc.replace(/\n/g, "\r\n"), section) === added.replace(/\n/g, "\r\n"));
check("an unclosed section is reported", findSection("<!-- errors: x -->\n### Common Errors\n").problems.length === 1);
check(
  "the level follows the page's Example heading",
  pageLevel(doc) === "###" && pageLevel("# T\n## See Also\n") === "##",
);
check(
  "a page with an Example under each property takes its See Also's level",
  pageLevel("# T\n## P\n#### Example\n## Q\n#### Example\n### See Also\n") === "###",
);

const cases = probeCases([sample], "tb");
const vb6Cases = probeCases([sample], "vb6");
check(
  "cases carry what each runtime expects",
  cases.map((c) => c.expect).join() === "5,5,9,0" &&
    vb6Cases[2].expect === 5 &&
    probeCases([sample], "vba64")[2].expect === 5 &&
    probeCases([sample], "win64")[2].expect === 9,
);
for (const dialect of ["tb", "vb6", "vba"]) {
  const mod = probeModule(cases, dialect);
  const lines = mod.text.split("\r\n");
  check(
    `${dialect}: each case's span is its own Sub`,
    mod.spans.every((s) => lines[s.from - 1] === `Private Sub C${s.id}()` && lines[s.to - 1] === "End Sub") &&
      caseAtLine(mod.spans, mod.spans[1].from + 3) === 2,
  );
}
const harnessed = data(`
beta: 1010
pages:
  A.md:
    harness: one
    rows:
      - { error: 5, when: x, cases: [F(1), { expr: F(2), harness: two }] }
      - { error: 6, when: y, harness: two, cases: [F(3)] }
    quiet: [F(4)]
  B.md:
    quiet: [F(5)]
`);
check(
  "a case takes its own harness, else its row's, else its page's",
  harnessed.problems.length === 0 &&
    probeCases([harnessed], "tb")
      .map((c) => c.harness ?? "-")
      .join() === "one,two,two,one,-",
  harnessed.problems.join("; "),
);
check(
  "a harness is a lowercase name",
  data("beta: 1\npages:\n  A.md:\n    harness: Clock\n    quiet: [x]\n").problems.length === 1,
);
for (const dialect of ["tb", "vb6", "vba"]) {
  const hc = probeCases([harnessed], dialect);
  const code = new Map([
    ["one", "' one's code"],
    ["two", "' two's code\r\n"],
  ]);
  const mod = probeModule(hc, dialect, code);
  const lines = mod.text.split("\r\n");
  const c1 = lines.slice(mod.spans[0].from - 1, mod.spans[0].to);
  const c5 = lines.slice(mod.spans[4].from - 1, mod.spans[4].to);
  check(
    `${dialect}: each harness's code comes once, before Report, and its case runs between _Begin and _End`,
    lines.filter((l) => l === "' one's code").length === 1 &&
      lines.indexOf("' two's code") < lines.indexOf("Private Sub Report(ByVal S As String)") &&
      c1.indexOf("    one_Begin") > c1.indexOf("    On Error Resume Next") &&
      c1.indexOf("    one_End") === c1.indexOf("    Result = F(1)") + 1 &&
      c1.some((l) => l.startsWith("    If Err.Number <> 0 Then") && l.endsWith(": one_End: Exit Sub")) &&
      !c5.some((l) => l.includes("_Begin")),
  );
}
{
  const split = splitHarness([
    "' head",
    "#If VBA7 Then",
    'Private Declare PtrSafe Sub A Lib "k" ()',
    "#End If",
    "Private X As Long",
    "' the first procedure",
    "#If VBA7 Then",
    "Private Function F(ByVal P As LongPtr) As Long",
    "End Function",
    "#End If",
    "Private Sub G()",
    "End Sub",
  ]);
  check(
    "a harness splits before its first procedure, its comments and the #If it is in",
    split.declarations.length === 5 && split.procedures[0] === "' the first procedure",
    JSON.stringify(split),
  );
  const two = probeModule(
    probeCases([harnessed], "vb6"),
    "vb6",
    new Map([
      ["one", "Private A1 As Long\nPrivate Sub one_Begin()\nEnd Sub"],
      ["two", "Private A2 As Long\nPrivate Sub two_Begin()\nEnd Sub"],
    ]),
  ).text.split("\r\n");
  check(
    "every harness's declarations come before every harness's procedures",
    two.indexOf("Private A2 As Long") < two.indexOf("Private Sub one_Begin()"),
  );
  check(
    "VB6 builds a probe without Unattended Execution only when a case is under the dialog harness",
    vb6Unattended([{ harness: "clock" }, {}]) && !vb6Unattended([{}, { harness: "dialog" }]),
  );
}
check(
  "a harness without its file under errors/harnesses/ is reported",
  (() => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "check-errors-"));
    try {
      writeFileSync(
        path.join(dir, "x.yml"),
        "beta: 1\npages:\n  A.md:\n    harness: one\n    quiet: [F(1), { expr: F(2), harness: two }]\n",
      );
      mkdirSync(path.join(dir, "harnesses"));
      writeFileSync(path.join(dir, "harnesses", "one.bas"), "' one\n");
      const { problems } = loadDataFile("x.yml", dir);
      return problems.length === 1 && problems[0].includes("harness two");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  })(),
);
check(
  "a module whose cases name a harness it has no code for is refused",
  (() => {
    try {
      probeModule(probeCases([harnessed], "tb"), "tb", new Map());
      return false;
    } catch {
      return true;
    }
  })(),
);

check(
  "links are relative to the permalinks",
  relativeLink("/Reference/Run-time-Errors", "/tB/Core/ReDim") === "../tB/Core/ReDim" &&
    relativeLink("/tB/Modules/ErrObject/", "/Reference/Run-time-Errors") === "../../../Reference/Run-time-Errors" &&
    relativeLink("/Reference/Run-time-Errors", "/tB/Modules/ErrObject/") === "../tB/Modules/ErrObject/",
);
check(
  "the title and the permalink come from the front matter",
  pageMeta("---\ntitle: Mid\npermalink: /tB/Modules/Strings/Mid\n---\n# Mid\n").permalink ===
    "/tB/Modules/Strings/Mid" && pageMeta("# no front matter\n").title === null,
);

const index = renderIndex([sample], messages, new Map([["A/B.md", { title: "B", permalink: "/tB/B" }]]));
check(
  "the index has a row per number, in order, with its anchor and a link to its pages",
  index.slice(4, 7).join("\n") ===
    "| **5**{: #5 } (`&H5`) | *Invalid procedure call or argument* | [1 page](#listed-5) |\n| **9**{: #9 } (`&H9`) | *Subscript out of range* | [1 page](#listed-9) |\n| **-2147467259**{: #-2147467259 } (`&H80004005`) | *Unspecified error*; **Error** gives *Application-defined or object-defined error* | --- |",
  index.join("\n"),
);
check(
  "the section after the table lists each named number's pages, only those numbers",
  index
    .join("\n")
    .endsWith(
      "## Pages that list each error\n\n**5**{: #listed-5 } (`&H5`): [B](../tB/B)\n\n**9**{: #listed-9 } (`&H9`): [B](../tB/B)\n\n<!-- /errors-index -->",
    ),
  index.join("\n"),
);
const central = "# T\n\n<!-- errors-index: x -->\nold\n<!-- /errors-index -->\n\n## See Also\n";
const spliced = spliceIndex(central, index);
check(
  "the index goes between its markers, and writing it again changes nothing",
  spliced.problem === null &&
    spliced.text.includes("| **5**") &&
    spliceIndex(spliced.text, index).text === spliced.text,
);
check("a page without the index markers is refused", spliceIndex("# T\n", index).problem !== null);

const msgOut = readMessageOutput([
  "msg\t5\tInvalid procedure call or argument\t5\tInvalid procedure call or argument",
  "done",
]);
const msg5 = new Map([
  [5, { raised: "Invalid procedure call or argument", error: "Invalid procedure call or argument" }],
]);
check(
  "messages agree with a probe that says the same, and not with one that differs",
  msgOut.done &&
    compareMessages(msg5, { tb: msgOut.seen }).length === 0 &&
    compareMessages(new Map(), { tb: msgOut.seen }).length === 1 &&
    compareMessages(msg5, { tb: new Map() }).length === 1,
);
check(
  "VB6's Err.Raise of an HRESULT is not compared, its Error$ is",
  compareMessages(new Map([[-2147467259, { raised: "Unspecified error", error: "G" }]]), {
    vb6: new Map([[-2147467259, { error: "G", number: -2147467259, description: "Automation error" }]]),
  }).length === 0 &&
    compareMessages(new Map([[-2147467259, { raised: "Unspecified error", error: "G" }]]), {
      vb6: new Map([[-2147467259, { error: "H", number: -2147467259, description: "Automation error" }]]),
    }).length === 1,
);

for (const dialect of ["tb", "vb6", "vba"]) {
  const lines = messageProbeModule([-2147467259], dialect).split("\r\n");
  check(
    `${dialect}: the messages' probe runs every VB number, then the others, then ends`,
    lines.includes("    For N = 1 To 65535") &&
      lines.includes("    One -2147467259, True") &&
      lines.filter((l) => l === "Public Sub Main()").length === 1 &&
      (dialect !== "tb" || lines.includes("End Module")),
  );
}

const out = readProbeOutput(["case 1 5 Invalid procedure call or argument", "setup 2 9 x", "done"]);
check("probe output reads", out.done && out.seen.get(1).number === 5 && out.seen.get(2).setup);

// ------------------------------------------------------------------ the corpus

const { messages: known, problems: messageProblems } = loadMessages();
const files = dataFiles().map((n) => loadDataFile(n));
check("errors/ holds data", files.length > 0);
const problems = [...messageProblems, ...files.flatMap((f) => f.problems)];
const owner = new Map();
for (const f of files) {
  for (const p of f.pages) {
    if (owner.has(p.page)) problems.push(`${f.name}: ${p.page} is in ${owner.get(p.page)} too`);
    owner.set(p.page, f.name);
    for (const r of p.rows) {
      for (const n of [r.error, r.vb6]) {
        if (n !== undefined && n !== 0 && !known.has(n))
          problems.push(`${f.name}: ${p.page}: no message for ${n} in messages.yml`);
      }
      const slug = r.bug;
      if (
        slug &&
        slug !== "pending" &&
        ![
          ["bugs", slug],
          ["bugs", "filed", slug],
        ].some((s) => existsSync(path.join(REPO_ROOT, ...s)))
      ) {
        problems.push(`${f.name}: ${p.page}: no reproducer bugs/${slug}`);
      }
    }
  }
}
check("the data is in order", problems.length === 0, problems.join("\n"));

const stale = [];
for (const f of files) {
  for (const p of f.pages) {
    const file = pagePath(p.page);
    if (!existsSync(file)) {
      stale.push(`docs/${p.page}: no such page (${f.name})`);
      continue;
    }
    const text = readFileSync(file, "utf8");
    const marks = findSection(text).problems;
    const meta = pageMeta(text);
    if (!meta.title || !meta.permalink) marks.push("no title: or permalink: in the front matter, to link it by");
    if (marks.length) {
      stale.push(...marks.map((m) => `docs/${p.page}: ${m}`));
      continue;
    }
    const want = renderSection(p, {
      name: f.name,
      beta: f.beta,
      messages: known,
      level: pageLevel(text),
    });
    if (spliceSection(text, want) !== text) stale.push(`docs/${p.page}: the section is not what ${f.name} writes`);
  }
}
for (const rel of await markdownFiles(DOCS_DIR)) {
  if (owner.has(rel)) continue;
  const { section: at, problems: marks } = findSection(readFileSync(path.join(DOCS_DIR, rel), "utf8"));
  if (at || marks.length) stale.push(`docs/${rel}: an errors section that no data file names`);
}
check("every section is what the data writes", stale.length === 0, stale.join("\n"));

const metas = new Map();
for (const f of files) {
  for (const p of f.pages) {
    if (existsSync(pagePath(p.page))) metas.set(p.page, pageMeta(readFileSync(pagePath(p.page), "utf8")));
  }
}
const centralFile = pagePath(CENTRAL_PAGE);
const centralText = existsSync(centralFile) ? readFileSync(centralFile, "utf8") : null;
const indexed =
  centralText === null ? { problem: "no such page" } : spliceIndex(centralText, renderIndex(files, known, metas));
check(
  `the index on docs/${CENTRAL_PAGE} is what the data writes`,
  !indexed.problem && indexed.text === centralText,
  `docs/${CENTRAL_PAGE}: ${indexed.problem ?? "the index is stale"}`,
);
check(
  `docs/${CENTRAL_PAGE} has the shortcut the sections link to it by`,
  centralText !== null && pageMeta(centralText).shortcut === CENTRAL_SHORTCUT,
  `its front matter needs shortcut: ${CENTRAL_SHORTCUT}`,
);

process.exit(report());
