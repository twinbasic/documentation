# tbSkiaPackage --- what the section decided

The section `docs/Reference/Contributed/tbSkiaPackage/`, at `/tB/Packages/Contributed/tbSkiaPackage/`,
documents tbSkiaPackage 0.0.2.0 (WaynePhillipsEA, published 2026-12-22), on BETA 1064.

## The package

- **A binding to a cut-down, raster-only Skia**, linked in as `Miscellaneous/tb_skia_x64.lib`
  (`Import Library ... As TBSKIA`). The library's build paths say `tb-skia-raster-kit\dist-cut`;
  nothing in it names the Skia version it was cut from. No repository on GitHub, and no README
  ships, though the source says "See README".
- **BETA 1064 or newer, win64 only.** `Skia.twin` opens with `#If TWINBASIC_BUILD < 1064 Then
  #Error`, and `#If WIN64 = False Then #Error Sorry, this Skia package currently only supports
  32-bit for now`: the message says 32-bit where it means 64-bit. A defect of the message only,
  not on any page; worth telling the author.
- **Licence**: the package's `Settings` says BSD-3 Clause, and its `Sources/LICENSE` is Skia's own
  (Google, 2011).
- **Every type is a UDT with methods** inside `Module Skia`; the encoders and SkImages are
  modules of their own files, and `SkHelper.SkPresent` copies a surface to an hDC with
  `StretchDIBits`. Every failure is run-time error 5, Source `"Skia"` (`SkCheck`, `SkRequire`,
  `CheckCodecResult`).

## Skia's text (owner, 2026-12-22)

The pages adapt the comments of Skia's public headers, at the google/skia commit pinned in
`test/package-tests/tbSkiaPackage/skia-docs/skia_docs.mjs` (`SKIA_COMMIT`), which writes a
worklist per type. They are BSD-3-Clause, as the whole repository is; the rendered skia.org pages
carry a "© Google, All Rights Reserved" footer, so the text is taken from the repository, never
from the site. BSD-3-Clause asks that the notice, conditions and disclaimer be kept with the text:
the section's `Skia-License.md` reproduces them with the headers' copyright lines, and each page
that uses Skia text says `attribution: skia` (`_config.yml`'s `attributions:`), whose footer links
there. The licence's third clause: nothing may say Google endorses the documentation.

## Samples and cases

- **The sample template builds as win64** (`TEMPLATE_ARCH` in `scripts/lib/example-batches.mjs`),
  compile-only samples included, since the package's `#Error` stops a win32 build.
- **The test project is win64 only** (`"arches": ["win64"]` in `expect.json`).
- **Copies** (`OwnershipTests`): SkPath, SkPathIter, SkPathMeasure and SkParagraphBuilder clone in
  `CopyFrom`; every other owning type shares one native object, reference-counted. `b = a` of a
  non-empty SkPath never returns (a WARNING on the landing page and SkPath); `b.CopyFrom a` works.
  A `ByVal` argument of a UDT runs neither `Type_Assignment` nor `Type_Terminate`, so a callee
  works on the caller's native object (a NOTE). Both are leads in WIP.BugHunt.md: whose defect
  the first is, and whether the second is by design, is not known.
- **Whether a type clones or shares** is a decision of the package, and follows Skia: what can
  change after it is made is copied.

## Callouts and their cases

`SkiaDifferenceTests` holds the cases of the NOTEs on what the package does otherwise than Skia, or
than another of its members: SkImage.MakeFromEncodedData (and SkImages.RasterFromEncodedData) do
not apply a JPEG's EXIF orientation where SkCodec.GetImage does; SkRRect.SetRect refuses an
unsorted rectangle and SetRectXY a negative radius (Skia sorts, and squares the corner);
SkColorFilter.MakeCompose refuses an empty operand (Skia gives the other filter). Each is a
failing case in `expect.json`, written to say what is correct.

The review of 2026-12-22 (three read-only agents, then fixes) added, each checked in Skia's own
`.cpp` at the pinned commit where it says what Skia does: SkImageFilter.MakeCompose,
SkPathEffect.MakeCompose and MakeSum refuse an empty operand (Skia's return the other);
SkPathEffect.MakeTrim refuses *stopT* < *startT* when not inverted (Skia only when inverted); a
new SkFont passes no hinting, subpixel or snap option until a Set method is called
(`Font_New_PassesTheHintingItReports`). And two twinBASIC WARNINGs on the landing page, labelled
BETA 1064 after `bug_repro verify` reproduced both: Type_Initialize does not run for an array
element or a UDT member (`udt-array-element-initialize-not-run`), and a method call on an
array element ends the program or hangs (`udt-array-element-method-call-crash`). Skia's
one-colour gradient could not be confirmed in that Skia, so SkShader states the error in prose.

## For the author, not on the pages

Seen on BETA 1064 while the section was written; each page states the behaviour, not a defect.

- **Error descriptions.** A failed allocation or a refused argument reports "<Type> is not
  initialized" (`SkRequire` after a native Make fails): WrapPixels with a short buffer,
  MakeRasterN32Premul of size 0, MakeRadial of radius 0, BeginRecording while recording,
  MakeFromName with an out-of-range weight. `RRectCommitNative` names SetRectRadii whatever was
  called; SkCodec.MakeFromFile and SkImages.RasterFromEncodedFrame name the inner method.
  `SkPresent` raises with Source "SkPresent", not "Skia", and returns silently when the surface
  has no pixels.
- **Limits.** SkBitmap.AllocN32Pixels has no 64 MB limit (16383 by 16383 is made), while
  PeekPixels refuses such a bitmap; the 64 MB check of SkImageInfo and SkPixmap counts 4 bytes a
  pixel whatever the colour type (Alpha8 of 4097 by 4096 is refused). DrawPoints of an unallocated
  array raises error 9 from `LBound`, not nothing; so do the SkVertices helpers. MakeFromBytes of
  an unallocated array raises error 9, though CopyToBytes of empty data gives one.
- **Fonts.** A new SkFont reports Normal hinting and baseline snapping but passes no render
  options until a Set method is called (`RenderOptions()` is 0 while `mDeviceFont` is False), and
  once on they never go off. Weight 1-999 and width 1-9 only; Skia takes 0-1000 and clamps.
  SkFontMgr: CountFamilies raises on a manager never made, TryMatchFamilyStyle returns False.
- **Drawing.** DrawString and DrawTextBlob ignore the paint's AntiAlias (the font's edging
  decides). GetLocalClipBounds widens by 1 even without antialiasing. SkPicture.Playback is
  DrawPicture. SaveLayer passes the colour and image filters, though its comment says alpha and
  blend mode only. The comment "Perspective is explicitly rejected by this raster backend" (line
  770) is not true of any member: SetMatrix, Concat, MapPoint and Transform all take one.
  GetLastTextRasterMode of an empty surface returns -1.
- **Paragraphs.** A paragraph from SkParagraphBuilder draws in its text styles' colours, the
  brush giving only its alpha; one from SkParagraph.Make takes the brush's colour. Skia's
  `Paragraph::paint` takes no paint at all. An unknown font family raises at once, so `UnknownFamilyRuns` is
  never counted.
- **Calling a method of an element of an array of SkPoint hangs** (`pts(0).SetXY`) where the
  twinBASIC defect behind `udt-array-element-method-call-crash` crashes; not narrowed.

## Pictures

The pictures under `Images/` are drawn by the package itself: `scripts/skia-pictures/Pictures.twin`,
run by `node scripts/skia_pictures.mjs --drover` ([Tools-Samples](docs/Documentation/Tools-Samples.md#skia-pictures)).
Never edit one by hand or take it from elsewhere; change the program and run the tool again.

- **Both themes, each opaque** (owner, 2026-12-23: "same pictures but with background and other
  colors set to be dark-ish"): `<Name>.png` on a dark panel with lighter shapes,
  `<Name>.light.png` on a light one. `Render` sets the colours of each theme. The panels are a
  little apart from the page behind them (`&HFF323137` and `&HFFF6F6F8`).
- **The tutorial's card is the one exception**, written once with transparent corners: it is
  the output of the tutorial's program, and its `DrawCard` is that program's drawing, changed
  together with `Tutorial.md`.
- **Drawn at twice the size shown**, as the screenshots are; the page's `{:width height}` is half
  the PNG's, which the tool prints. `check_shot_sizes` does not check them: they are not in
  the screenshot manifest, and the staging hook's ledger does not cover them either.
- **Labels are Segoe UI**, the font the package finds installed, not Inter: a picture shows
  what Skia draws, as a screenshot shows the IDE's fonts.
- **Where each is shown**: SkCanvas (shapes, matrix, clip), SkPaint (style, cap, join), SkShader
  (gradients), SkPathEffect, SkMaskFilter, and the enumerations SkPaintStyle, SkStrokeCap,
  SkStrokeJoin, SkTileMode, SkBlendMode and SkBlurStyle.
- **The program avoids the defects it documents**: no method of an array element, no path
  assigned to another, and every loop-local paint starts with `Reset`, since a `Dim` inside a
  loop runs once.

## Tutorial

`Tutorial.md`, at `/tB/Packages/Contributed/tbSkiaPackage/Tutorial`, inside the section rather
than under `docs/Tutorials/`: an Experimental section is left out of the book whole, and the
tutorial goes with it. Its steps are one `concat_group=card`, built and run; its whole program
and its form procedure are built.

## Status

**Experimental** (owner, 2026-12-23: "The package goes to Experimental for now"), after the
review, with TWINSERV's newest still 0.0.2.0. The owner moved it directly; no separate agent
reproduced the defects for the move, as the rule for a move for defects asks, since the owner's
word decided it. Its defects (the SkPath assignment hang, `ByVal` sharing the native object, and
twinBASIC's array-element defects) are each stated with a way round. It moves back to
Contributed on the owner's word: its line goes from `docs/Community/Experimental.md` to
`docs/Reference/Contributed.md`, its landing page's `parent:` and the sentence under its
version line change, and its book chapter returns from `left_out:` in `_book.yml`.
