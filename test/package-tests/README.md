# Package test projects

Each contributed package the reference documents (`docs/Reference/Contributed/<Package>/`) has a
test project here: twinBASIC test cases for every claim its NOTEs and WARNINGs make. The build
publishes each project as `<Package>-tests.twinproj` beside the package's section, for a reader or
the package's author to open, add the package to, and run.

```
test/package-tests/
  Expect.twin              the checks every case makes; part of every project
  <Package>/
    Sources/
      <Fixture>.twin       [TestFixture] modules of [TestCase] Subs
      RunAll.twin          generated: Sub Main runs every case
    expect.json            how each case fails on the documented version
    environment.mjs        optional: variables every run of the package's cases is given
    compile/               optional: compile cases that expect an error
    exe/                   optional: cases that run in a built exe, and a server.mjs for them
    probe/                 optional: a harness for what only a built program shows
    <tool>/                optional: a tool of this package alone (see Tools of one package)
      publish.json         when the build publishes it as a zip
```

A project has no `Settings` of its own: it takes the package's sample template's,
`test/example-projects/contributed-<Package>/Settings`, which names the version the section
documents (`plugins/twinbasic/package-test-projects.mjs`). So a section moved to a new version moves its test project
with it.

## Writing a case

A case is a parameterless `[TestCase]` Sub of a `[TestFixture]` Module. It starts with
`Expect.Begin`, ends with `Expect.Done`, and checks with `Expect.AreEqual expected, actual, what`,
`Expect.IsTrue`, `Expect.IsFalse` and `Expect.Fail what`. A failed check does not stop the case;
`Expect.Done` reports every failed check at once.

```vb
[TestFixture]
Module FilesTests

    [TestCase]
    Public Sub Item_MissingName()
        Expect.Begin
        Dim fso As New FileSystemObject
        On Error Resume Next
        Dim f As File
        Set f = fso.GetFolder(Environ$("TEMP")).Files("no such file.txt")
        Expect.AreEqual 53, Err.Number, "Files.Item of a missing name raises"
        Expect.Done
    End Sub

End Module
```

- **A case checks what is correct**, not what the package does: a defect is a failing case, so the
  project tells the package's author what to fix. What *correct* is comes from the package's own
  description, the object it stands in for (VBScript's **RegExp**, the Scripting Runtime's
  **FileSystemObject**) or the standard it implements.
- **Name a case for the behaviour**, `<Member>_<What>`, one behaviour per case, so a failure names
  one defect. A callout that makes three claims gets three cases.
- **A case is self-contained**: it creates what it needs and removes it. Files go only under
  `%TEMP%\tbdocs-package-tests\<Package>\`; nothing in the registry, a special folder or the
  user's profile changes. No `MsgBox`, `InputBox`, `End`, no window left open, and nothing that
  starts a browser or explorer (`ShellExecute` or `OpenFile` with an empty path does).
- **The checks' `what` is read by the author**: say what was done, so that
  `Files.Item of a missing name raises: expected 53, got 5` is a bug report.
- A claim about what does not compile is a **compile case**: a line ending in
  `' CASE <Name>: TB5001` (or `: error`, `: none`), as `scripts/lib/tb-tests.mjs` describes.
  **A compile case that expects an error goes in the package folder's `compile/`**, a second
  project that holds compile cases only (`.twin` files directly in it, no `Sources/`): the
  compiler runs no `[TestCase]` in a project with errors, so one such line in `Sources/` stops
  every other case. `package_tests.mjs` stages `compile/` with the package embedded and judges
  its cases with the rest; a marker names them as `compile <Name>`, as any compile case. It is
  not published: the published project is `Sources/` only, and compiles.
- **A package that does not compile says so in compile cases too**: a comment
  `' CASE <Name>: package TB5001 Libs/cThing.twin:21` passes when the compiler reports that code at
  that line of a file under the package's `Sources/`. `win64 package ...` (or `win32`) runs the
  case for that architecture alone, even one `arches` leaves out (TBMANLIB, in a 64-bit build). A
  package with no test project (ArrayListLib, WinReg, Generics, NewTabCtl, VBSQLite12) has `compile/` and nothing else;
  `package_tests.mjs` runs it by name, and `--all-packages` includes it.
- **Resources** a case reads go in the package folder's `Resources/`, laid out as an exported
  project keeps them (`<TYPE>/<NAME>`, such as `BINARY/#101`). The runner stages them and the
  published project carries them, byte for byte.
- **A claim the IDE's own process changes goes in the package folder's `exe/`**: `[TestCase]` Subs
  written as any others, which `package_tests.mjs` builds and runs with `tbrun --exe`, in file
  order in one process, and judges with the rest, under the same names in `expect.json` and in the
  markers (GdiPlus: the IDE has already started GDI+). `Debug.Print` writes nothing there. A
  `server.mjs` in the folder is started first, prints its port on its first line, and the exe finds
  the port in `PACKAGE_TEST_PORT` (TBMANLIB: an HTTPS server whose certificate fails every check).
  A `prepare.mjs` there is imported before that, and its default export awaited with the
  architecture: it builds what the exe needs and returns `{env, beside}`, the variables that name
  it to the exe and the files `tbrun --beside` copies into the exe's folder (tbKMode: user-mode
  stand-ins for `ntoskrnl.exe` and, in a 32-bit build, `hal.dll`. The package binds its Declares
  in the exe's import table, and the loader looks in the exe's folder before System32, so that its
  `Lib "ntoskrnl.exe"` Declares never reach the kernel).
  The `exe/` folder is not published, and `RunAll` does not run its cases.
- **What a package needs from the machine**, such as a DLL it declares functions in and does not
  ship, is named to the cases by the package folder's `environment.mjs`: its default export, awaited
  once for each architecture before the first run, returns variables that `package_tests.mjs` adds
  to the environment of every run of the package's cases, in the IDE and in an exe. A case cannot
  find such a thing from `TEMP`, since each IDE is given a `TEMP` of its own. libgit2tB's names the
  folder of `libgit2tB.dll` in `LIBGIT2TB_DIR`, and builds the DLL there when it is missing.
- A claim that needs a dialog operated or a form shown goes in the package's `probe/` harness, as
  TBMANLIB_Dialog's and xCalendar's do, and so does one about what a program built with the package
  holds (tbKMode's builds small drivers and reads their import tables).

## Tying the pages to the cases

Every `> [!NOTE]` and `> [!WARNING]` of the section's pages has a marker on the line above it:

```md
<!-- test: FilesTests.Item_MissingName, FilesTests.Item_MissingIndex -->
> [!NOTE]
```

A NOTE or WARNING is for a real difference or limit: a defect, a difference from the object the
package replaces, a limit a program can meet. A statement that only describes how the package
works stays prose, and the cases that check it are tied to it by a **region**: the same marker on
a line of its own above the prose, and `<!-- /test -->` after it. A region can hold paragraphs,
lists, tables and samples; regions do not nest, and a callout inside one needs no marker of its
own. Both are HTML comments, invisible on the page.

```md
<!-- test: SearchGivesUpTests.Execute_CatastrophicPatternKeepsMatchesFound -->
A search that backtracks without end, such as `(a+)+b` on thirty `a`, gives up instead of hanging.
<!-- /test -->
```

An item is `Fixture.Sub`, `compile <Name>`, `probe <id>` (a scenario of `probe/`), or
`none -- <reason>` for a callout no program can check (a statement about the IDE, a licence).
A marker may also name what any page's marker can, such as `bug <slug>` for the reproducer of a
twinBASIC defect behind a callout labelled `BETA <n>` (`scripts/lib/test-markers.mjs` has the
grammar, and `scripts/check_callout_evidence.mjs` checks those items).
`node scripts/check_package_tests.mjs`, in `test.bat`, fails when a callout has neither a marker
nor a region around it, a region is not closed or opens inside another, an item names nothing, a
case is named by no marker, a case does not start with `Expect.Begin` and end with `Expect.Done`,
`expect.json` is for another version, or `RunAll.twin` is out of date. A section whose project is
not written yet is in the script's `PENDING` set; the package's project takes it out.

## Running

```
package-tests.bat tbregexp                  both architectures, judged against expect.json
package-tests.bat tbRegExp --arch win32
package-tests.bat tbRegExp --update         write expect.json from the run
package-tests.bat --all-packages            every project but GdiPlus, several minutes a package
package-tests.bat GdiPlus --package-from D:\src\GdiPlus\GdiPlus
                                            the package from a local tree, not TWINSERV's
package-tests.bat GdiPlus --drover          under Drover, as jobs/package-tests.job.json
```

`--drover` runs the same work under Drover, on a machine with Lanes (WIP.md, Lanes): the
run-time cases split by fixture module, each a unit, and run as the machine has room
(`scripts/lib/package-tests-drover.mjs`). GdiPlus's runs always use it (owner).

`--package-from` takes the package's exported folder (its `Settings` and `Sources/`, as the IDE
writes it beside the `.twinproj`) or a `.twinproj` or `.twinpack` file, for one package named,
whose project id it must have. It lets the package's author run the cases against a build that is
not published; the cases are judged against `expect.json` as usual, and `--update` is refused with
it. The tree is staged by `scripts/lib/local-package.mjs`, which leaves out the default packages
the IDE exports into its `Packages/`.

`--all-packages` leaves out the packages in `ALL_PACKAGES_SKIP` (`plugins/twinbasic/package-test-projects.mjs`),
which run only when named: GdiPlus (owner), whose known defects include cases that never return.
A package is named in any case. With no package named and no `--all-packages`, the run is
refused and lists the packages that have a test project.

`scripts/package_tests.mjs` stages the project with the package embedded (downloaded from TWINSERV
into `%LOCALAPPDATA%\tb-twinserv` once, `scripts/lib/twinserv-cache.mjs`) and runs it with `tbrun --tests`, which runs each case in the
compiler's test mode, so a crash or an access violation ends only its case. Each case is then:

- **documented**: as `expect.json` says: it passes, fails with the recorded report, or never
  returns;
- **fixed**: `expect.json` says it fails or never returns, and it passes. The page's callout goes
  (the documentation is not a record of past defects), and so does the entry;
- **changed**: anything else. A claim of the page is no longer true, or the case is wrong.

A case that never returns stops the compiler, so it is caught, recorded as `{ "hangs": true }` by
`--update`, run alone from then on, and skipped by `RunAll`. A case still running at `--timeout`
(60 s) counts as one that never returns: the compiler cannot stop it, and refuses everything else
until it ends, so `tbrun` reports the cases after it `not run` and the run sends those again in a
new IDE. A slow case that is meant to return is kept well under the limit. The run writes `RunAll.twin` again
whenever the cases or `expect.json` change.

A package in `CASES_PER_IDE` (`plugins/twinbasic/package-test-projects.mjs`) gets a new IDE every so many cases:
VBCCR18, whose controls a process can load only about ten thousand times
([WIP.VBCCR18.md](../../WIP.VBCCR18.md), *Samples and test cases*).

A fault of the harness can end a whole run: the IDE's page shows `chrome-error://` in place of the
IDE, and every case after it fails or is not run. Run it again before believing such a run, and
before `--update` writes anything from it.

`expect.json`:

```json
{
  "version": "1.9.0.0",
  "cases": {
    "FilesTests.Item_MissingName": { "fails": "1 of 1 checks failed: Files.Item of a missing name raises: expected 53, got 5" },
    "ListTests.ToString_Empty": { "hangs": true },
    "SubClassTests.Hook": { "win32": "pass", "win64": { "fails": "..." } }
  }
}
```

A case not named passes on both architectures. Write it with `--update`, then read every entry: an
entry is a claim that the package is defective, and each one must match a callout.

A package that compiles for one architecture only is tested on that one: `"arches": ["win32"]`
after `version`, written by hand once (owner: TBMANLIB 1.0.29.0, which does not compile for
win64). The run then skips the other architecture and `--update` keeps the field; the section
states the compile failure in a callout.

## In the IDE

`RunAll`'s `Sub Main` is the project's startup object: run the project and each case prints
`PASS`, `FAIL` or `SKIP` in the DEBUG CONSOLE, then a count. That is how a reader or the package's
author runs the published project. The download carries none of the package's code: it references
the package as a *linked* package, which the IDE loads from the package's `.twinpack` in
`%APPDATA%\twinBASIC\packages` (found by its project id) once the compiler has started. So the
reader puts the package's file there, of the version the section documents, or adds the package
from Available Packages with Embedded cleared, and restarts the compiler. The IDE takes the
version from that file, not from the reference, and nothing in the IDE downloads a missing package
by itself (BETA 1005).

## Tools of one package

A tool that serves one package alone lives in that package's folder here, with a `README.md` of its
own: tbKMode's `wdk/` (the WDK cases' generators), `exe/` and `probe/`, `verifier/`, and `writer/`
(the section's module pages, from a frame and a description of each name); tbCairo's `dlls/` (the
Cairo DLLs its exe cases run with, built with vcpkg) and `writer/` (the section's pages from Cairo's
own API reference, under the Mozilla Public License 1.1).
Rules (owner):

- **It is run when that package's section is updated, never on every change.** It is in no wrapper
  gate (`test.bat`, `check.bat`), not in CI, and not on the developer pages under
  `docs/Documentation/` (the Tools pages describe the documentation's own tools). Its own tests are
  run by hand, after a change to it (tbKMode's verifier: `node --test test/verifier.test.mjs` in its
  folder).
- **It is documented with the package.** Its README is its manual. A tool published for readers
  also has a page in the package's section (`docs/Reference/Contributed/tbKMode/Verifier.md`),
  linked from the landing page's See Also and *Test cases*, and a card on the Downloads page.
- **A published tool needs nothing outside its zip.** Its folder's `publish.json` makes the build
  zip it as `<zip>` beside the package's section (`plugins/twinbasic/package-tests.mjs`): every file of the
  folder but `publish.json`, under `<folder>/`; `rewrite` replaces a file's text, and `vendor` adds
  a file from outside the folder (its `from` relative to the tool's folder). tbKMode's verifier is
  given a copy of the shared twinBASIC scanner this way, so the repository keeps one scanner and
  the zip runs on its own. Text files are zipped with LF and a fixed time, so the same files give
  the same zip on any checkout.
