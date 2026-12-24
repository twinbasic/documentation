# Checks book/typeset/woff2.mjs against fontTools: for each <name>.woff2 in a folder with the
# <name>.ttf the typesetter unpacked from it (node perf/inventory-pictures.mjs <site-pdf>
# --fonts-to <dir>), the two must be the same font. Every table but glyf, loca and head must
# have the same bytes; a glyph must have the same contours, points, flags, components,
# instructions and box; head may differ in its checksum of the file alone.
#   python perf/check-woff2.py <dir>
# Needs fontTools with brotli.
import sys
from pathlib import Path

from fontTools.ttLib import TTFont


def glyph_facts(font, name):
    glyph = font["glyf"][name]
    if glyph.numberOfContours == 0:
        return ("empty",)
    box = (glyph.xMin, glyph.yMin, glyph.xMax, glyph.yMax)
    if glyph.isComposite():
        parts = tuple(
            (c.glyphName, c.flags, c.x if hasattr(c, "x") else None, c.y if hasattr(c, "y") else None,
             getattr(c, "firstPt", None), getattr(c, "secondPt", None), getattr(c, "transform", None))
            for c in glyph.components
        )
        program = bytes(glyph.program.getBytecode()) if hasattr(glyph, "program") else b""
        return ("composite", box, parts, program)
    # The overlap flag and the on-curve flag are what a point's flag says; the rest of the
    # byte is how its coordinates are written.
    flags = tuple(f & 0x41 for f in glyph.flags)
    return ("simple", box, tuple(glyph.endPtsOfContours), tuple(glyph.coordinates), flags,
            bytes(glyph.program.getBytecode()))


def compare(packed, unpacked):
    theirs = TTFont(packed, lazy=False)
    ours = TTFont(unpacked, lazy=False)
    faults = []
    if sorted(theirs.keys()) != sorted(ours.keys()):
        return [f"tables {sorted(theirs.keys())} against {sorted(ours.keys())}"]
    for tag in theirs.keys():
        if tag in ("GlyphOrder", "glyf", "loca"):
            continue
        a = theirs.getTableData(tag) if tag != "hmtx" else theirs["hmtx"].compile(theirs)
        b = ours.getTableData(tag)
        if tag == "head":
            # Bytes 8 to 12 are the checksum of the whole file, which follows from how the
            # file is laid out; 50 and 51 say which form loca has.
            a = a[:8] + a[12:50] + a[52:]
            b = b[:8] + b[12:50] + b[52:]
        if a != b:
            faults.append(f"{tag} differs")
    if "glyf" in theirs:
        for name in theirs.getGlyphOrder():
            if glyph_facts(theirs, name) != glyph_facts(ours, name):
                faults.append(f"glyph {name} differs")
                if len(faults) > 5:
                    break
    return faults


folder = Path(sys.argv[1])
bad = 0
count = 0
for packed in sorted(folder.glob("*.woff2")):
    count += 1
    try:
        faults = compare(packed, packed.with_suffix(".ttf"))
    except Exception as e:  # a font fontTools or this script cannot read is a fault to look at
        faults = [f"{type(e).__name__}: {e}"]
    if faults:
        bad += 1
        print(packed.name, "; ".join(faults))
print(f"{count} fonts, {bad} that differ")
sys.exit(1 if bad else 0)
