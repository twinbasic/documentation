# Writes the fonts that test/typeset.test.mjs unpacks: two cuts of the book's Inter as
# WOFF2, each of a few glyphs, as two pictures would each embed one.
#   python perf/make-woff2-fixture.py
# - test/fixtures/typeset/inter-few.woff2 has glyf, loca and hmtx all in their packed
#   forms. fontTools packs hmtx only when asked, so no font of a picture shows that the
#   typesetter reads that form.
# - test/fixtures/typeset/inter-more.woff2 shares some of the first one's characters and
#   has others, so the two number their glyphs differently: what the typesetter joins.
# It prints what the test expects of each. The same fontTools gives the same bytes; the
# fixtures are committed.
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.woff2 import WOFF2FlavorData

ROOT = Path(__file__).resolve().parent.parent
# A letter, an accented one (a glyph composed of two), a space, and a ligature's letters.
FEW = "A\u00e9 fi"
# The accented letter again, a letter the first lacks, one it has, and a space of each kind.
MORE = "B\u00e9i \u00a0"


def cut(text, name, transformed):
    # The font keeps its own date, so that the same fontTools gives the same bytes.
    font = TTFont(ROOT / "book" / "fonts" / "inter-400.ttf", recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["kern", "liga"]
    options.notdef_outline = True
    options.name_IDs = [1, 2, 4, 6]
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    font.flavor = "woff2"
    if transformed:
        font.flavorData = WOFF2FlavorData(transformedTables=transformed)
    out = ROOT / "test" / "fixtures" / "typeset" / name
    out.parent.mkdir(parents=True, exist_ok=True)
    font.save(out)

    again = TTFont(out)
    glyf = again["glyf"]
    drawn = {}
    for code, glyph in again.getBestCmap().items():
        drawn.setdefault(glyph, []).append(f"U+{code:04X}")
    print(f"{out.relative_to(ROOT)}: {out.stat().st_size} bytes, {len(again.getGlyphOrder())} glyphs")
    for number, glyph_name in enumerate(again.getGlyphOrder()):
        glyph = glyf[glyph_name]
        width, bearing = again["hmtx"][glyph_name]
        kind = "composite" if glyph.isComposite() else f"{glyph.numberOfContours} contours"
        chars = " ".join(drawn.get(glyph_name, []))
        print(f"  {number} {glyph_name}: {kind}, advance {width}, left bearing {bearing}  {chars}")


cut(FEW, "inter-few.woff2", {"glyf", "loca", "hmtx"})
cut(MORE, "inter-more.woff2", None)
