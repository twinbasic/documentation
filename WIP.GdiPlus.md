# GdiPlus

The section documents 1.0.2.0. GdiPlus is Contributed, not Experimental (owner, 2026-12-19). The rules for
every contributed package are in [WIP.Contributed.md](WIP.Contributed.md#rules). What to watch for in the
package's own code is in its repository's `RESUME.md`.

## Where things are

| What | Where |
|---|---|
| The package's repository | `D:\OCP\wc\GdiPlus` (GitHub `KubaO/GdiPlus`), the owner's, branch `main`. Its `CLAUDE.md` describes the code and how a version is numbered |
| The package's sources | `GdiPlus/Sources/GdiPlus/*.twin` there. `GdiPlus.twinproj` is packed from them with `scripts/impexp.mjs`, from a copy of `GdiPlus/` without `Packages/` and `References/`, before a version is published |
| The section | `docs/Reference/Contributed/GdiPlus/`, with `Types/` and `Enumerations/` |
| The test project | `test/package-tests/GdiPlus/`: `Sources/` (run-time cases, one fixture module per file), `compile/`, `exe/`, `expect.json` |

## Every run goes under Drover

The owner's rule, in [WIP.md, Lanes](WIP.md#lanes).

- The cases: `package-tests.bat GdiPlus --drover`. Against a build not yet published: add
  `--package-from D:\OCP\wc\GdiPlus\GdiPlus`; `--update` is refused with it. A run is 5 to 13 minutes,
  by what else the machine does.
- The samples: `check_examples.mjs --only "^Reference/Contributed/GdiPlus/" --drover`.
- One probe: `tbbuild.mjs --drover`, `tbrun.mjs --drover`, `bug_repro.mjs --drover`; anything else
  through `node scripts/drover_one.mjs -- <command>`.

**A run with `--package-from` before a version is published** shows what its cases say of the new
sources. Every case passes on 1.0.2.0, so a run against new sources may list new cases and nothing
else.

## What the section decided

- **The classes are GdiPlusFont and GdiPlusImage** and their pages are named so; `Font`, `Image`,
  `Enumerations/CColor` and `Enumerations/GraphicsFlags` are `redirect_from` addresses.
- **What holds for every member is on the landing page, under Failures and Conventions**: errors
  raised by default, colours, arrays from 0, points and sizes by reference, copies. A class page
  does not repeat it, and links there or to `GdiPlusBase#error-handling`.
- **The structures that GDI+ itself reads and fills** (`Gp...Native`, `GpRedEyeCorrectionParams`) have a
  short section on the page of the structure they belong to, and are in that page's `symbols:`.
- **A parameter has the name the source gives it**, so that a named argument written from a page
  compiles. Overloads whose parameter names differ have one syntax line each, with the source's
  names (owner): Region's constructors and combining methods (*rect*, *path*, *region*), and
  `EnumerateMetaFile` (*destPoint*, *destRect*, *destPoints*). Where a parameter has the name the
  page would use for the object (`rect`, `matrix`, `region`), the object is *r* on GpRect, GpRectF
  and Region and *m* on Matrix. The value of a property assignment keeps a descriptive name.
- **`GetNative` is private to the package** and is on no page.
- **A sample that shows the status of a failure** sets `IgnoreErrors` first and `RaiseErrors` again at its
  end: the samples of a batch share one process, so a strategy left behind changes the next one.
- **`ColorFromVB` refuses what Windows' `OleTranslateColor` refuses.** An opaque ARGB value is refused, and
  one with an alpha of 0, 2 or `&H80` can be a valid VB colour; the Color page says so.

## Compiler defects the section works round

- A method or a property of an element of an array of a user-defined type ends the program
  (`udt-array-element-method-call-crash`): the WARNINGs labelled with a BETA say to copy the element
  first.
- Naming `GpPointF.Normalized`, or `OffsetBy`, `OffsetByPt`, `InflatedBy` and `InflatedByPt` of the two
  rectangles, does not link (`udt-method-assign-me-codegen`): these NOTEs carry both labels, since a
  change of the package could avoid it too.
