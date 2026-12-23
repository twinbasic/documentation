# Writes the font that test/typeset.test.mjs unpacks: a few glyphs of the book's Inter as
# WOFF2, with glyf, loca and hmtx all in their packed forms. fontTools packs hmtx only when
# asked, so no font of a picture shows that the typesetter reads that form.
#   python perf/make-woff2-fixture.py
# It writes test/fixtures/typeset/inter-few.woff2 and prints what the test expects of it.
# The same fontTools gives the same bytes; the fixture is committed.
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.woff2 import WOFF2FlavorData

ROOT = Path(__file__).resolve().parent.parent
# A letter, an accented one (a glyph composed of two), a space, and a ligature's letters.
TEXT = "A\u00e9 fi"

# The font keeps its own date, so that the same fontTools gives the same bytes.
font = TTFont(ROOT / "book" / "fonts" / "inter-400.ttf", recalcTimestamp=False)
options = subset.Options()
options.layout_features = ["kern", "liga"]
options.notdef_outline = True
options.name_IDs = [1, 2, 4, 6]
subsetter = subset.Subsetter(options)
subsetter.populate(text=TEXT)
subsetter.subset(font)
font.flavor = "woff2"
font.flavorData = WOFF2FlavorData(transformedTables={"glyf", "loca", "hmtx"})
out = ROOT / "test" / "fixtures" / "typeset" / "inter-few.woff2"
out.parent.mkdir(parents=True, exist_ok=True)
font.save(out)

again = TTFont(out)
glyf = again["glyf"]
print(f"{out.relative_to(ROOT)}: {out.stat().st_size} bytes, {len(again.getGlyphOrder())} glyphs")
for name in again.getGlyphOrder():
    glyph = glyf[name]
    width, bearing = again["hmtx"][name]
    kind = "composite" if glyph.isComposite() else f"{glyph.numberOfContours} contours"
    print(f"  {name}: {kind}, advance {width}, left bearing {bearing}")
