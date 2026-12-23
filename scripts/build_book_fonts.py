#!/usr/bin/env python3
"""Make the static font instances the book's typesetter measures and embeds.

A PDF cannot hold a variable font, and cannot hold CFF2 outlines at all, so the
book needs one static font for each family, style and weight it sets text in.
This script makes them from the committed webfonts under docs/assets/fonts/,
which scripts/build_fonts.py produces: the book's fonts are those files with
the weight axis pinned, and nothing is downloaded.

    python -m pip install "fonttools[woff]"
    python scripts/build_book_fonts.py

Like build_fonts.py this is dev tooling: the files it writes under book/fonts/
are committed, and a build needs neither Python nor this script. Run it after
build_fonts.py has changed a webfont, or when INSTANCES changes.

Per instance:

  1. Read the variable .woff2 and pin `wght` (fontTools' instancer). Every
     table that varies is resolved: glyf or CFF2 outlines, hmtx, and the
     kerning in GPOS.
  2. Source Serif 4 only: convert its CFF2 outlines to CFF, the form a PDF
     embeds. The curves and hints are the same; only the container changes.
  3. Name the font, since a PDF names each font it embeds.
  4. Write it uncompressed, as .ttf (glyf outlines) or .otf (CFF outlines).

INSTANCES is the list of faces print.css sets text in, as
`node perf/census-faces.mjs docs/_site-pdf/book.html` reports it.
"""

import io
import sys
from pathlib import Path

from fontTools.cffLib.CFF2ToCFF import convertCFF2ToCFF
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

REPO = Path(__file__).resolve().parent.parent
SRC = REPO / "docs" / "assets" / "fonts"
DEST = REPO / "book" / "fonts"

WEIGHT_NAMES = {400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold"}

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
    if "CFF " in font:
        cff = font["CFF "].cff
        cff.fontNames[0] = psname
        top = cff.topDictIndex[0]
        top.FullName = f"{family} {sub}"
        top.FamilyName = family
        top.Weight = WEIGHT_NAMES[weight]


def cff2_to_cff(font):
    """The font with its CFF2 outlines as CFF.

    fontTools writes a CID-keyed CFF whose glyphs are named cid00001 and so on,
    in glyph order, which is the form a PDF's CIDFontType0 takes: a character
    code is the glyph's index. It leaves the font's own glyph order as it was,
    so that the font no longer saves: hhea looks each glyph up in the CFF by
    its old name. The font is therefore written and read again first, so that
    no table but hmtx holds a glyph name when the order changes; every other
    table is read afterwards, by glyph index, and gets the new names.
    """
    buf = io.BytesIO()
    font.save(buf)
    buf.seek(0)
    font = TTFont(buf)
    convertCFF2ToCFF(font)
    old = font.getGlyphOrder()
    new = list(font["CFF "].cff.topDictIndex[0].charset)
    if len(old) != len(new):
        sys.exit(f"CFF charset has {len(new)} glyphs, the font {len(old)}")
    # hmtx is renamed below, post is format 3 (no names), and the rest hold no glyph name.
    nameless = ("CFF ", "hmtx", "post", "head", "hhea", "maxp", "GlyphOrder")
    named = [tag for tag in font.keys() if font.isLoaded(tag) and tag not in nameless]
    if named:
        sys.exit(f"tables read before the glyphs were renamed: {named}")
    rename = dict(zip(old, new))
    font["hmtx"].metrics = {rename[name]: value for name, value in font["hmtx"].metrics.items()}
    font.setGlyphOrder(new)
    return font


def build(family, stem, ps_family, style, weight):
    src = SRC / f"{stem}-variable{'-italic' if style == 'italic' else ''}.woff2"
    font = TTFont(src)
    limits = {axis.axisTag: None for axis in font["fvar"].axes}
    if set(limits) != {"wght"}:
        sys.exit(f"{src.name}: axes {sorted(limits)}, expected wght alone")
    font = instancer.instantiateVariableFont(font, {"wght": weight})
    if "CFF2" in font:
        font = cff2_to_cff(font)
    left =[tag for tag in ("fvar", "gvar", "HVAR", "MVAR", "avar", "cvar", "CFF2", "STAT") if tag in font]
    for tag in left:
        if tag == "STAT":
            del font[tag]
        else:
            sys.exit(f"{src.name} at {weight}: table {tag} is still there")
    psname = ps_name(ps_family, style, weight)
    set_names(font, family, style, weight, psname)
    font.flavor = None
    ext = "otf" if "CFF " in font else "ttf"
    out = DEST / f"{stem}-{weight}{'-italic' if style == 'italic' else ''}.{ext}"
    font.save(out)
    print(f"  {out.name:36} {out.stat().st_size / 1024:7.1f} KB  {psname}")


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    for family, (stem, ps_family, styles) in FAMILIES.items():
        print(family)
        for style, weights in styles.items():
            for weight in weights:
                build(family, stem, ps_family, style, weight)


if __name__ == "__main__":
    main()
