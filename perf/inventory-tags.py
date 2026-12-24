"""What a tagged PDF's structure holds, and whether it and the pages agree.

    python perf/inventory-tags.py <file.pdf> [--pages <n>]

Prints the structure elements by type, the bytes the structure costs, and what was
checked:

  - every element is reached from the root once, and names the parent it is under;
  - every piece of marked content a page has is a kid of the element the parent tree
    gives for it, and every kid that is marked content is a piece its page has;
  - every link's rectangle is a kid of the element the parent tree gives for it, and
    says in words where it goes;
  - nothing a page draws is outside marked content (an element's or an artifact's),
    no piece of marked content is inside another, and each holds whole text objects;
  - every figure has a description and a box, and no heading is more than one level
    deeper than the heading before it.

`--pages` reads the content of the first n pages only; the whole book takes a minute.
Exits with 1 where a check fails. Needs PyMuPDF.
"""

import re
import sys
from collections import Counter

import fitz

DRAWS = {b"f", b"F", b"f*", b"B", b"B*", b"b", b"b*", b"S", b"s", b"Do", b"Tj", b"TJ", b"'", b'"', b"sh"}
TOKEN = re.compile(
    rb"\((?:\\.|[^\\()])*\)|<<|>>|<[0-9A-Fa-f\s]*>|\[|\]|/[^\s<>\[\]()/%]*|[^\s<>\[\]()/%]+"
)


def main():
    args = sys.argv[1:]
    limit = None
    if "--pages" in args:
        at = args.index("--pages")
        limit = int(args[at + 1])
        del args[at : at + 2]
    if len(args) != 1:
        sys.exit(__doc__)
    doc = fitz.open(args[0])
    faults = []

    def fault(message):
        if len(faults) < 40:
            print("FAULT:", message)
        faults.append(message)

    def key(xref, name):
        return doc.xref_get_key(xref, name)

    def ref(value):
        kind, text = value
        return int(text.split()[0]) if kind == "xref" else None

    catalog = doc.pdf_catalog()
    if key(catalog, "MarkInfo/Marked") != ("bool", "true"):
        fault("the catalog does not say the file is marked")
    root = ref(key(catalog, "StructTreeRoot"))
    if root is None:
        sys.exit("the file has no structure tree")

    # A value's items where it is an array, the value alone where it is not.
    def items(text):
        text = text.strip()
        if not text.startswith("["):
            return [text]
        out, depth, start, i = [], 0, None, 1
        inner = text[1:-1]
        tokens = re.finditer(r"<<|>>|\d+ \d+ R|[^\s<>]+", inner)
        current = []
        for m in tokens:
            t = m.group(0)
            if t == "<<":
                depth += 1
            if depth:
                current.append(t)
            else:
                out.append(t)
            if t == ">>":
                depth -= 1
                if depth == 0:
                    out.append(" ".join(current))
                    current = []
        return out

    pages = {doc.page_xref(i): i for i in range(doc.page_count)}
    types = Counter()
    elements = {}  # xref -> parent xref
    marked = {}  # (page index, mcid) -> element xref
    objrs = {}  # annotation xref -> element xref
    order = []  # headings in reading order
    size = 0
    figures = 0

    stack = [(ref(key(root, "K")), root)]
    while stack:
        xref, parent = stack.pop()
        if xref in elements:
            fault(f"element {xref} is reached twice")
            continue
        elements[xref] = parent
        size += len(doc.xref_object(xref, compressed=True))
        kind = key(xref, "S")[1].lstrip("/")
        types[kind] += 1
        if ref(key(xref, "P")) != parent:
            fault(f"element {xref} ({kind}) does not name its parent {parent}")
        page = ref(key(xref, "Pg"))
        if kind == "Figure":
            figures += 1
            if key(xref, "Alt")[0] == "null":
                fault(f"figure {xref} has no description")
            if "BBox" not in doc.xref_object(xref, compressed=True):
                fault(f"figure {xref} has no box")
        if re.fullmatch(r"H[1-6]", kind):
            order.append((xref, int(kind[1])))
        kids = key(xref, "K")
        children = []
        for item in items(kids[1]) if kids[0] != "null" else []:
            if re.fullmatch(r"\d+", item):
                marked[(pages.get(page), int(item))] = xref
            elif item.endswith(" R"):
                children.append(int(item.split()[0]))
            elif "/MCR" in item:
                pg = re.search(r"/Pg (\d+) 0 R", item)
                mcid = int(re.search(r"/MCID (\d+)", item).group(1))
                marked[(pages.get(int(pg.group(1)) if pg else page), mcid)] = xref
            elif "/OBJR" in item:
                objrs[int(re.search(r"/Obj (\d+) 0 R", item).group(1))] = xref
            else:
                fault(f"element {xref} has a kid that is not understood: {item[:60]}")
        # The stack gives the last first, so the kids go on it in reverse.
        for child in reversed(children):
            stack.append((child, xref))

    # The headings were met in the order of the stack, which is the reading order.
    before = 0
    skipped = 0
    for xref, level in order:
        if before and level > before + 1:
            skipped += 1
            if skipped <= 5:
                fault(f"heading {xref} is H{level} after an H{before}")
        before = level
    if skipped > 5:
        fault(f"{skipped} headings in all are more than one level deeper than the one before")

    # The parent tree, as { key: value }.
    parents = {}

    def read_tree(xref):
        nonlocal size
        size += len(doc.xref_object(xref, compressed=True))
        kids = key(xref, "Kids")
        if kids[0] != "null":
            for item in items(kids[1]):
                read_tree(int(item.split()[0]))
        nums = key(xref, "Nums")
        if nums[0] != "null":
            flat = re.findall(r"(\d+) (\d+) 0 R", nums[1])
            for k, v in flat:
                parents[int(k)] = int(v)

    read_tree(ref(key(root, "ParentTree")))

    count = doc.page_count if limit is None else min(limit, doc.page_count)
    pieces = 0
    artifacts = 0
    links = 0
    for index in range(doc.page_count):
        page_xref = doc.page_xref(index)
        struct = key(page_xref, "StructParents")
        of_page = []
        if struct[0] != "null":
            array = parents.get(int(struct[1]))
            if array is None:
                fault(f"page {index + 1} has the key {struct[1]}, which the parent tree lacks")
            else:
                text = doc.xref_object(array, compressed=True)
                size += len(text)
                of_page = [int(n) for n in re.findall(r"(\d+) 0 R", text)]
        for mcid, element in enumerate(of_page):
            if marked.get((index, mcid)) != element:
                fault(f"page {index + 1}: piece {mcid} is of element {element} by the parent tree, "
                      f"and a kid of {marked.get((index, mcid))}")
        annots = key(page_xref, "Annots")
        for item in items(annots[1]) if annots[0] != "null" else []:
            annot = int(item.split()[0])
            if key(annot, "Subtype")[1] != "/Link":
                continue
            links += 1
            sp = key(annot, "StructParent")
            if sp[0] == "null":
                fault(f"page {index + 1}: the link {annot} is in no element")
            elif parents.get(int(sp[1])) != objrs.get(annot):
                fault(f"page {index + 1}: the link {annot} is of element {parents.get(int(sp[1]))} by the "
                      f"parent tree, and a kid of {objrs.get(annot)}")
            if key(annot, "Contents")[0] == "null":
                fault(f"page {index + 1}: the link {annot} does not say where it goes")
        if index >= count:
            continue
        # The page's content: what is drawn, and inside what.
        data = b"".join(doc.xref_stream(x) for x in doc[index].get_contents())
        open_mark = None
        in_text = False
        seen = set()
        operands = []
        for m in TOKEN.finditer(data):
            t = m.group(0)
            if t in (b"BDC", b"BMC"):
                if open_mark is not None:
                    fault(f"page {index + 1}: marked content inside marked content")
                if in_text:
                    fault(f"page {index + 1}: marked content begins inside a text object")
                tag = next((o for o in operands if o.startswith(b"/")), b"")
                if tag == b"/Artifact":
                    open_mark = "artifact"
                    artifacts += 1
                else:
                    joined = b" ".join(operands)
                    found = re.search(rb"/MCID (\d+)", joined)
                    if not found:
                        fault(f"page {index + 1}: content marked {tag.decode()} has no number")
                        open_mark = "?"
                    else:
                        open_mark = int(found.group(1))
                        seen.add(open_mark)
                        pieces += 1
                        if open_mark >= len(of_page):
                            fault(f"page {index + 1}: piece {open_mark} is in no element")
            elif t == b"EMC":
                if in_text:
                    fault(f"page {index + 1}: marked content ends inside a text object")
                open_mark = None
            elif t == b"BT":
                in_text = True
            elif t == b"ET":
                in_text = False
            elif t in DRAWS and open_mark is None:
                fault(f"page {index + 1}: {t.decode()} draws outside marked content")
            if re.fullmatch(rb"[A-Za-z'\"*]+", t) and t not in (b"true", b"false", b"null"):
                operands = []
            else:
                operands.append(t)
        if seen != set(range(len(of_page))):
            fault(f"page {index + 1}: the page has the pieces {sorted(seen)[:5]}... and the parent tree "
                  f"{len(of_page)} of them")

    print(f"{len(elements)} elements, {size / 1e6:.2f} MB as written (deflated in the file)")
    for kind, n in sorted(types.items(), key=lambda kv: -kv[1]):
        print(f"  {kind:<12}{n:>8}")
    print(f"{len(marked)} pieces of marked content are kids of an element; {links} links, {figures} figures")
    print(f"content read on {count} of {doc.page_count} pages: {pieces} pieces of an element, "
          f"{artifacts} artifacts")
    print(f"{len(faults)} faults")
    sys.exit(1 if faults else 0)


main()
