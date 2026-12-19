# GdiPlus --- the rework

**1.0.0, the reworked package, is on TWINSERV since 2026-12-19. What is left is the section here**, on
the branch `gdiplus-rework`: the steps are in the GdiPlus repository's `RESUME.md`, "The work left".
What follows was written while the package was being changed; where it speaks of a version "not yet
published", that is 1.0.0.

The GdiPlus package is being reworked, with breaking changes (owner, 2026-12-18): the package is
broken, and a redesign is wanted where it makes the product better overall. This file is what a
session needs to take the work up: where things are, the owner's decisions, what is wrong with the
package and why, and how to test. **The work left, and the decisions in their final form, are in
the GdiPlus repository's `RESUME.md`** (owner): read it first, and keep it, not this file, up to
date as the work goes on. It holds only what is ahead; git holds what was done. The rules for every contributed package are in
[WIP.Contributed.md](WIP.Contributed.md#rules); the GdiPlus section's own pages are under
`docs/Reference/Contributed/GdiPlus/`.

## Where things are

| What | Where |
|---|---|
| The package's repository | `D:\OCP\wc\GdiPlus` (GitHub `KubaO/GdiPlus`), branch `main`, the owner's. Its own `CLAUDE.md` describes the code. The rework is on the branch `rework`, not pushed. The `printcore` branch is not part of the rework (owner) |
| The package's sources | `GdiPlus/Sources/GdiPlus/*.twin` in that repository: the exported tree of `GdiPlus.twinproj`, which the IDE writes beside it (`project.exportPath`). `GdiPlus/Packages/` (VBA, VBRUN) is the IDE's export of the default packages, ignored by git |
| The published version | 0.9.45.0 on TWINSERV, the version the section documents (`indexed_from`). The repository's `CHANGELOG.md` calls it 0.9.0.45, and its `CLAUDE.md` still says 0.9.0.43 |
| The section | `docs/Reference/Contributed/GdiPlus/`, listed as Experimental (`docs/Community/Experimental.md`) |
| The test project | `test/package-tests/GdiPlus/`: `Sources/` (run-time cases, one fixture module per file), `compile/`, `exe/`, `expect.json` |
| The samples | the repository's `Samples/*.twinproj`, which link to a local GdiPlus package |

**The samples, `README.md` and `Documentation/` change along with the API** (owner, 2026-12-18);
the repository's `CLAUDE.md` says so in its scope. Its version and architecture notes are brought up
to date as the rework changes them.

## Every run goes under Drover

The owner's rule, in [WIP.md, Lanes](WIP.md#lanes): every test and probe of the GdiPlus work runs
under Drover.

- The package's cases: `package-tests.bat GdiPlus --drover`. Against a local build, not yet
  published: add `--package-from D:\OCP\wc\GdiPlus\GdiPlus` (the exported folder, or a `.twinproj`
  or `.twinpack`); `--update` is refused with it, since `expect.json` is for the published version.
  A whole run is about 13 minutes on a busy machine (2026-12-18, 78 units).
- One probe: `tbbuild.mjs --drover`, `tbrun.mjs --drover`, `bug_repro.mjs --drover`,
  `check_examples.mjs --drover`; anything else through `node scripts/drover_one.mjs -- <command>`.
- A tool that starts an IDE or the compiler and has no `--drover` gets one before it is used.
- Building the package itself: `tbbuild.mjs D:\OCP\wc\GdiPlus\GdiPlus.twinproj --build --drover`
  builds into the repository's `Build/`. A run of the cases needs no build: `--package-from` takes
  the exported folder.

**How a crash surfaces depends on what else ran in the IDE.** Under Drover each fixture module runs
in an IDE of its own, and three crash cases fail with other messages than among all the others
(`expect.json` records the Drover outcomes since 2026-12-18): a stack overflow becomes an
out-of-memory Automation error, and two access violations become "aborted". The generated `RunAll`
skips all three kinds for the published project's readers (`skipReason` in
`scripts/lib/package-test-cases.mjs`).

## The owner's decisions (2026-12-18)

All final; `RESUME.md` states each in full.

1. **A redesign with breaking changes is allowed** where the product is better overall.
2. **Colour parameters take `Color`**, never a bare `Long`. A VB colour goes through
   `ColorFromVB(OLE_COLOR)`, which translates system colours, and back through `Color.ToVB()`.
3. **The default error strategy becomes `RaiseErrors`** (`GdipErrorHandlingStrategy`).
4. **Returned arrays start at 0**, as `Split`, `Array` and `Filter` do.
5. **`Font` and `Image` become `GdiPlusFont` and `GdiPlusImage`**, since the old names hide `VB.Font`
   and `VB.Image` (compile case `NewFontWithoutPrefix`, run-time case `Font_VariableDeclaredAsFont`).
6. **The samples, `README.md` and `Documentation/` follow the API.**
7. **`GdipCreateStreamOnFile` is built on `SHCreateStreamOnFileEx`**: `gdiplus.dll`'s own returns
   `NotImplemented` for any argument.

## What is wrong, by cause

From `expect.json` of 0.9.45.0 (198 cases recorded as defects, BETA 1063) and a reading of the
sources. Most defects follow from a few patterns of the design, not from one-off slips; fixed one by
one inside the design they come back.

| Cause | About | Where it shows |
|---|---|---|
| **Memory and arrays fixed up by hand**: SAFEARRAY descriptors made by `StaticSA`, `InitStaticTrailingSA`, `AllocateStaticTrailingSA`, `ReDimOversized` (`Implementation.twin`); arrays from 1 in places (`Option Base 1` in `Types.twin`, `Matrix.twin`) and from 0 in others | 50 cases | the effects' parameters, `PathData`, `PathIterator`, the gradient blends, `Image.Save` with encoder parameters, palettes, the codec lists that never return |
| **Colours**: a `Long` is a COLORREF in some overloads, while `CColor` is a `Long` enum of ARGB values, so `SolidBrush(CColor.Transparent)` takes the COLORREF form; `SetFromCOLORREF` swaps red and blue (it takes `RGB_R`/`RGB_B` for ARGB functions, but they read a COLORREF); `AsCOLORREF` and `RGB` do no swap; system colours are never translated | 30 | every brush, `Pen`, `Graphics.Clear`, `VBGraphics`, `ImageAttributes.SetColorKey` |
| **Factory functions named as their class**: a module function `HatchBrush(...)` returns `HatchBrush(...)`, itself; `GdiPlusUser.TestControlNoICM` and `TestControlForceBilinear` call themselves; and, read from the code but not probed, `SurroundColors(1)` inside its own getter, and the module `Native` hiding the `Native` property (`InstalledFontCollection.New` calls `Native.Create()` and gets error 438) | 20 | stack overflows; the font collections cannot be created |
| **Output objects never created**: GDI+ fills an object the caller has made, and the wrapper passes an empty handle | 15 | every `Transform` getter, `Graphics.Clip`, `GraphicsPath.PathData`, `Pen.CustomEndCap`, `ArrowCap.Clone` |
| **Overloads told apart only by a whole-number type** | 10 | `Bitmap(64, 64)` takes the HBITMAP and HPALETTE form; `Metafile(filename)` is a type mismatch; `Graphics(Nothing)` reports no error |
| **The last status sticks**: `CloneImpl` and others test `LastResult`, which an earlier failure left, not the status of their own call | 5 | `Clone`, `TextureBrush.Image`, `Pen.Brush` after any earlier failure |

The rest are slips that need no redesign; those of 0.9.45.0 are fixed on `rework`, but for the VB
semantics of `VBGraphics` (`Line ... BF`, `PSet`, `DrawWidth`, `Circle` with start and end). The
patterns behind them are worth looking for in new code: `RESUME.md`, "What to watch for".

**The win32 access violations** (`DrawImage` with a `GpRectF`, `IsVisible` with a `GpPointF`) were
the compiler's: a 32-bit build corrupts the stack when a structure of more than 4 bytes that came in
by reference, or an element of an array, is passed on `ByVal` (`udt-array-element-byval-argument-stack`
in [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md)). The package now takes points, sizes and rectangles by
reference throughout, as C++ does.

## What a redesign keeps, and what it changes

Kept: **the object model of Microsoft's C++ wrapper** (`Graphics`, `Pen`, `Matrix`, ...), so that
C++ and .NET samples carry over nearly line for line; and, inside the package, **the handle types
with `Declare` members taking `ByVal Me`**, which are sound as long as no getter hands out a copy of
a handle that something then changes.

Changed, all breaking:

1. **Colours**: every colour parameter takes `Color`; named colours are `Color` values, not a
   `Long` enum; a VB colour goes through one named conversion, which translates system colours too
   (decision 2).
2. **Constructors**: a form that takes a handle is a named factory (`FromHBITMAP`, `FromHdc`, as
   C++ has them), not an overload of `New`; each factory function is one `Return New X(...)`, made
   or checked so that none can call itself; the module `Native` gets a name nothing else has.
3. **The clashing names** `Font` and `Image` (decision 5).
4. **Arrays**: no hand-made SAFEARRAY descriptors; data is copied into ordinary arrays; an input
   array may start anywhere; returned arrays follow one convention (decision 4); `Option Base 1`
   goes.
5. **Errors**: each method decides by its own call's status, and `LastResult` only records it; the
   default strategy is `RaiseErrors` (decision 3).
6. **Output objects**: each getter that GDI+ fills creates its target first.

## The test cases and the section, while the API changes

- **The cases follow the API.** A case checks what is correct, so most keep their meaning and
  change their spelling as the API changes. A run against the local tree (`--package-from`) judges
  them against `expect.json`, which stays the published version's until a new version is
  published: a case the rework fixes reports *fixed*, as it should.
- **A new case is recorded for the published version before the rework relies on it**: run
  `package-tests.bat GdiPlus --drover --update` without `--package-from`, then keep only the new
  case's entries from what `--update` wrote. Read each one.
- **The section stays at 0.9.45.0** until the owner publishes a version on TWINSERV. Then it moves
  to that version as [Updating a Contributed Package](docs/Documentation/Contributed-Packages.md)
  says, its `expect.json` is written with `--drover --update`, and its Experimental status is
  judged again.

## The rewritten cases live on `gdiplus-rework`

Cases written to the new API do not compile against 0.9.45.0, which `staging`'s test project
judges and the build publishes as the section's download. So the rewritten project lives on a
long-lived branch of this repository, **`gdiplus-rework`**, in the worktree
`.claude/worktrees/gdiplus-rework` (owner, 2026-12-18). `staging`'s project keeps the published
API until a new version is published; the branch is then merged with the section's move to that
version. A case added for the published API goes on `staging` first, and the branch takes it by a
merge of `staging`.

