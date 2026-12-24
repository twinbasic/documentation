# Compares each SVG picture as the typesetter drew it with the PNG it stands for: renders
# every page of the PDF that perf/pictures-pdf.mjs wrote, with MuPDF, at the PNG's size,
# and counts the pixels that differ. A pixel differs where its lightness is 96 levels or
# more from the PNG's at the same place and at each of the eight places round it, which is
# how scripts/svgshot/diff.mjs judges an SVG against its PNG; the bar there is a quarter of
# a percent of the pixels.
#   python perf/compare-pictures.py <pictures.pdf> <pictures.json> <out-dir> [--show <n>] [--only <text>] [--poppler|--pdfium]
# It prints each picture's share of differing pixels, the worst first, and writes for the
# --show worst (20 unless said) a picture of three side by side: the PNG, the page, and
# the pixels that differ in red. --only keeps the pictures whose path holds the text.
# --poppler renders the pages with Poppler's pdftoppm, which must be on the PATH, in place
# of MuPDF: a second engine's reading of the same file. --pdfium renders them with
# PDFium, the engine of Chromium's viewer, through pypdfium2: a third.
# Needs PyMuPDF and numpy, and pypdfium2 for --pdfium.
import json
import subprocess
import sys
from pathlib import Path

import fitz
import numpy as np

BAR = 0.0025
LEVELS = 96


def lightness(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def over_white(pix):
    a = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n).astype(np.float32)
    if pix.n == 4:
        alpha = a[..., 3:4] / 255.0
        return a[..., :3] * alpha + 255.0 * (1.0 - alpha)
    if pix.n == 1:
        return np.repeat(a, 3, axis=2)
    return a[..., :3]


def differing(ours, theirs):
    """The pixels of `ours` that no pixel of `theirs` at or beside the same place is near."""
    a = lightness(ours)
    b = lightness(theirs)
    padded = np.pad(b, 1, mode="edge")
    best = np.full(a.shape, 255.0, dtype=np.float32)
    for dy in range(3):
        for dx in range(3):
            best = np.minimum(best, np.abs(a - padded[dy:dy + a.shape[0], dx:dx + a.shape[1]]))
    return best >= LEVELS


args = sys.argv[1:]
show = 20
only = None
if "--show" in args:
    at = args.index("--show")
    show = int(args[at + 1])
    del args[at:at + 2]
if "--only" in args:
    at = args.index("--only")
    only = args[at + 1]
    del args[at:at + 2]
poppler = "--poppler" in args
if poppler:
    args.remove("--poppler")
pdfium = "--pdfium" in args
if pdfium:
    args.remove("--pdfium")
pdf_path, list_path, out_dir = args
pdfium_doc = None
if pdfium:
    import pypdfium2

    pdfium_doc = pypdfium2.PdfDocument(pdf_path)


def page_by_pdfium(number, width):
    """A page as PDFium draws it, as an array of its pixels, at a width in pixels."""
    page = pdfium_doc[number]
    bitmap = page.render(scale=width / page.get_width(), rev_byteorder=True)
    return bitmap.to_numpy()[..., :3].astype(np.float32)


def page_by_poppler(number, width, height):
    """A page as Poppler draws it, at a size in pixels."""
    stem = str(out / "poppler-page")
    subprocess.run(
        ["pdftoppm", "-png", "-singlefile", "-f", str(number + 1), "-l", str(number + 1),
         "-scale-to-x", str(width), "-scale-to-y", str(height), pdf_path, stem],
        check=True, stdin=subprocess.DEVNULL,
    )
    pix = fitz.Pixmap(stem + ".png")
    Path(stem + ".png").unlink()
    return pix


out = Path(out_dir)
out.mkdir(parents=True, exist_ok=True)
doc = fitz.open(pdf_path)
results = []
for entry in json.loads(Path(list_path).read_text(encoding="utf-8")):
    if entry["page"] is None or (only and only not in entry["svg"]):
        continue
    theirs_pix = fitz.Pixmap(entry["png"])
    if theirs_pix.colorspace is not None and theirs_pix.colorspace.n != 3:
        theirs_pix = fitz.Pixmap(fitz.csRGB, theirs_pix)
    page = doc[entry["page"]]
    zoom_x = theirs_pix.width / page.rect.width
    zoom_y = theirs_pix.height / page.rect.height
    if pdfium:
        ours = page_by_pdfium(entry["page"], theirs_pix.width)
    elif poppler:
        ours = over_white(page_by_poppler(entry["page"], theirs_pix.width, theirs_pix.height))
    else:
        ours = over_white(page.get_pixmap(matrix=fitz.Matrix(zoom_x, zoom_y), alpha=False))
    theirs = over_white(theirs_pix)
    h = min(ours.shape[0], theirs.shape[0])
    w = min(ours.shape[1], theirs.shape[1])
    ours, theirs = ours[:h, :w], theirs[:h, :w]
    # Either picture may have what the other lacks, so each is asked of the other.
    off = differing(ours, theirs) | differing(theirs, ours)
    results.append((float(off.mean()), entry["svg"], ours, theirs, off))

results.sort(key=lambda r: -r[0])
over = [r for r in results if r[0] > BAR]
print(f"{len(results)} pictures compared; {len(over)} over the bar of {BAR:.2%}")
for share, name, *_ in results:
    if share > 0:
        print(f"{share:9.4%}  {name}")
for index, (share, name, ours, theirs, off) in enumerate(results[:show]):
    if share == 0:
        break
    marked = np.full(ours.shape, 255.0, dtype=np.float32)
    marked[off] = (255.0, 0.0, 0.0)
    gap = np.full((ours.shape[0], 8, 3), 128.0, dtype=np.float32)
    side = np.concatenate([theirs, gap, ours, gap, marked], axis=1).astype(np.uint8)
    pix = fitz.Pixmap(fitz.csRGB, side.shape[1], side.shape[0], side.tobytes(), False)
    pix.save(out / f"{index + 1:02d}-{Path(name).stem}.png")
sys.exit(1 if over else 0)
