#!/usr/bin/env python3
"""Make the static font instances the book's typesetter measures and embeds.

A PDF cannot hold a variable font, so the book needs one static font for each
family, style and weight it sets text in. This script makes them from the
committed webfonts under builder/themes/docs/assets/fonts/, which scripts/build_fonts.py
produces: the book's fonts are those files with the weight axis pinned, and
nothing is downloaded.

    python -m pip install "fonttools[woff]"
    python scripts/build_book_fonts.py

Like build_fonts.py this is dev tooling: the files it writes under book/fonts/
are committed, and a build needs neither Python nor this script. Run it after
build_fonts.py has changed a webfont, or when FAMILIES changes.

Per instance:

  1. Read the variable .woff2 and pin `wght` (fontTools' instancer). Every
     table that varies is resolved: the outlines, hmtx, and the kerning in
     GPOS.
  2. Source Serif 4 only: convert its CFF2 outlines to TrueType ones, so that
     every font of the book has TrueType outlines (see below).
  3. Name the font, since a PDF names each font it embeds.
  4. Write it uncompressed, as .ttf.

FAMILIES is the list of faces the book's design sets text in
(book/typeset/style.mjs). A face the design asks for and this list lacks is
refused by book/typeset/faces.mjs: add it here and run the script.

Why TrueType outlines for Source Serif 4 (owner, 2026-12-23). A PDF cannot
hold CFF2 outlines, so they become either CFF or TrueType. An instance of a
variable font keeps the overlapping contours the variable font is drawn with.
CFF does not allow them: Acrobat left parts of the letters unfilled, and
Firefox drew the text heavy and ragged at ordinary sizes. TrueType allows
them, with a flag on each glyph, which the instancer sets on Inter and
Cascadia Mono and this script sets on the converted glyphs. The cubic curves
become quadratic ones within MAX_ERR font units of the originals, and the
CFF hints are lost; WIP.BookTypeset.md has the comparison.
"""

import sys
from pathlib import Path

from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
from fontTools.varLib import instancer

REPO = Path(__file__).resolve().parent.parent
SRC = REPO / "builder" / "themes" / "docs" / "assets" / "fonts"
DEST = REPO / "book" / "fonts"

WEIGHT_NAMES = {400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold"}

# How far a converted curve may lie from the original, in font units. Source
# Serif 4 has 1000 to the em, so this is a thousandth of the type size.
MAX_ERR = 1.0

# family: (file stem, PostScript family name, {style: weights})
FAMILIES = {
    "Source Serif 4": (
        "source-serif-4",
        "SourceSerif4",
        {"normal": [400, 500, 600, 700], "italic": [400, 600, 700]},
    ),
    "Inter": (
        "inter",
        "Inter",
        {"normal": [400, 600, 700], "italic": [400, 600, 700]},
    ),
    "Cascadia Mono": (
        "cascadia-mono",
        "CascadiaMono",
        {"normal": [400, 600, 700], "italic": [400]},
    ),
}


def ps_name(ps_family, style, weight):
    """SourceSerif4-Regular, Inter-SemiBoldItalic, CascadiaMono-Italic."""
    name = WEIGHT_NAMES[weight]
    if style == "italic":
        name = "Italic" if weight == 400 else name + "Italic"
    return f"{ps_family}-{name}"


def set_names(font, family, style, weight, psname):
    sub = WEIGHT_NAMES[weight] + (" Italic" if style == "italic" else "")
    name = font["name"]
    for name_id, value in ((1, family), (2, sub), (4, f"{family} {sub}"), (6, psname)):
        name.setName(value, name_id, 3, 1, 0x409)
    # The typographic names would still say what the variable font was.
    for name_id in (16, 17, 25):
        name.removeNames(nameID=name_id)


def cff2_to_truetype(font):
    """Replace the font's CFF2 outlines with TrueType ones, in place.

    This is fontTools' own otf2ttf recipe: each glyph is drawn through a pen
    that turns cubic curves into quadratic ones and reverses the contours,
    since the two formats wind them opposite ways.
    """
    order = font.getGlyphOrder()
    glyph_set = font.getGlyphSet()
    glyphs = {}
    for name in order:
        pen = TTGlyphPen(glyph_set)
        glyph_set[name].draw(Cu2QuPen(pen, MAX_ERR, reverse_direction=True))
        glyphs[name] = pen.glyph()
    font["loca"] = newTable("loca")
    font["glyf"] = glyf = newTable("glyf")
    glyf.glyphOrder = order
    glyf.glyphs = glyphs
    del font["CFF2"]
    glyf.compile(font)
    # A TrueType font's left side bearing is its glyph's xMin.
    hmtx = font["hmtx"]
    for name, glyph in glyphs.items():
        if hasattr(glyph, "xMin"):
            hmtx[name] = (hmtx[name][0], glyph.xMin)
    font["maxp"] = maxp = newTable("maxp")
    maxp.tableVersion = 0x00010000
    maxp.maxZones = 1
    maxp.maxTwilightPoints = 0
    maxp.maxStorage = 0
    maxp.maxFunctionDefs = 0
    maxp.maxInstructionDefs = 0
    maxp.maxStackElements = 0
    maxp.maxSizeOfInstructions = 0
    maxp.maxComponentElements = 0
    maxp.compile(font)
    font.sfntVersion = "\000\001\000\000"
    # The contours of a glyph overlap, as the variable font draws them: say so
    # on each glyph, as the instancer does for a font that had glyf outlines.
    instancer.setMacOverlapFlags(glyf)


def build(family, stem, ps_family, style, weight):
    src = SRC / f"{stem}-variable{'-italic' if style == 'italic' else ''}.woff2"
    font = TTFont(src)
    axes = {axis.axisTag for axis in font["fvar"].axes}
    if axes != {"wght"}:
        sys.exit(f"{src.name}: axes {sorted(axes)}, expected wght alone")
    font = instancer.instantiateVariableFont(font, {"wght": weight})
    if "CFF2" in font:
        cff2_to_truetype(font)
    if "STAT" in font:
        del font["STAT"]
    left = [tag for tag in ("fvar", "gvar", "HVAR", "MVAR", "avar", "cvar", "CFF2", "CFF ") if tag in font]
    if left or "glyf" not in font:
        sys.exit(f"{src.name} at {weight}: not a static TrueType font, tables left {left}")
    psname = ps_name(ps_family, style, weight)
    set_names(font, family, style, weight, psname)
    font.flavor = None
    # Keep the webfont's own date, so that the same webfont gives the same bytes
    # on every run; fontTools would otherwise write the time of the run.
    font.recalcTimestamp = False
    out = DEST / f"{stem}-{weight}{'-italic' if style == 'italic' else ''}.ttf"
    font.save(out)
    print(f"  {out.name:36} {out.stat().st_size / 1024:7.1f} KB  {psname}")


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    for stale in DEST.glob("*.otf"):
        stale.unlink()
    for family, (stem, ps_family, styles) in FAMILIES.items():
        print(family)
        for style, weights in styles.items():
            for weight in weights:
                build(family, stem, ps_family, style, weight)


if __name__ == "__main__":
    main()
