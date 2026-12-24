"""libwebp's side of test/webp.test.mjs, through Pillow: the reference encoder writes the
fixtures that scripts/lib/webp.mjs must read, and the reference decoder reads what
scripts/lib/webp.mjs wrote. It is Python because Pillow is how this machine has libwebp;
no gate runs it, and the fixtures it wrote are committed.

    python test/fixtures/webp/libwebp.py make
        writes the fixtures beside this file: <name>.webp, lossless, and the picture it
        was made from as <name>.png; <name>.m<method>.webp where one picture is written
        with several of libwebp's methods; anim.webp with its frames as anim.<n>.png

    python test/fixtures/webp/libwebp.py check <dir>
        reads each <name>.webp of <dir> and compares it with <name>.png beside it, or
        with <name>.<n>.png, its frames. WEBP_OUT=<dir> node --test test/webp.test.mjs
        writes such a folder: every file the tests had the module write.

    python test/fixtures/webp/libwebp.py frames <file.webp> <stem>
        writes each frame of an animation, as libwebp shows it, as <stem>.<n>.png. The
        fixture drawn.<n>.png is the frames of the drawn.webp that the tests build by
        hand and keep under WEBP_OUT: frames drawn over and cleared, which no encoder
        here writes.

Needs Pillow built with WebP (python -m pip install pillow).
"""
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).parent


def lossless(im, path, method):
    # exact: the colours of transparent pixels are kept, which the module keeps too
    im.save(path, lossless=True, method=method, quality=100, exact=True)


def make():
    random.seed(7)
    made = []

    def still(name, im, methods=(6,)):
        im.save(HERE / f"{name}.png")
        for method in methods:
            target = f"{name}.webp" if len(methods) == 1 else f"{name}.m{method}.webp"
            lossless(im, HERE / target, method)
            made.append(target)

    # few colours: the transform that names colours by number, several pixels packed in one
    for colours in (2, 3, 5, 16, 40, 200):
        im = Image.new("RGBA", (97, 61))
        palette = [tuple(random.randrange(256) for _ in range(3)) + (255,) for _ in range(colours)]
        im.putdata([palette[(x * 7 + y * 3 + (x * y) % 5) % colours] for y in range(61) for x in range(97)])
        still(f"colours{colours}", im)

    # gradients with transparency: the predictor and the cross-colour transform
    im = Image.new("RGBA", (120, 90))
    im.putdata([((x * 2 + y) % 256, (x + y * 3) % 256, (x * y) % 256, 255 if (x // 10 + y // 10) % 3 else (x * 3) % 256)
                for y in range(90) for x in range(120)])
    still("gradient", im, methods=(0, 3, 6))

    # text on flat grounds, as an IDE's picture is: repeats and the colour cache
    im = Image.new("RGBA", (220, 120), (30, 30, 30, 255))
    draw = ImageDraw.Draw(im)
    draw.rectangle((0, 0, 219, 21), fill=(0, 122, 204, 255))
    draw.rectangle((8, 60, 120, 84), fill=(60, 60, 60, 255), outline=(110, 110, 110, 255))
    for row, line in enumerate(("Private Sub Form_Load()", "    Web1.Navigate url", "End Sub")):
        draw.text((10, 26 + row * 11), line, fill=(212, 212, 212, 255))
    draw.text((6, 5), "MyForm.tbform", fill=(255, 255, 255, 255))
    draw.text((14, 66), "Web1  WebView2", fill=(156, 220, 254, 255))
    still("text", im, methods=(0, 3, 6))

    im = Image.new("RGBA", (32, 32))
    im.putdata([tuple(random.randrange(256) for _ in range(4)) for _ in range(32 * 32)])
    still("noise", im)
    still("one", Image.new("RGBA", (1, 1), (10, 20, 30, 40)))
    # narrower than the nearest places a reference can name are apart
    im = Image.new("RGBA", (3, 200))
    im.putdata([((x + y) % 7 * 30, (y // 5) % 3 * 80, x * 90, 255) for y in range(200) for x in range(3)])
    still("narrow", im)

    # an animation: a square that moves over a ground, one frame with a transparent hole
    frames = []
    for n in range(6):
        f = Image.new("RGBA", (80, 60), (40, 60, 90, 255))
        draw = ImageDraw.Draw(f)
        draw.rectangle((5 + n * 9, 10 + n * 3, 19 + n * 9, 24 + n * 3), fill=(250, 200 - n * 20, 20, 255))
        if n == 3:
            draw.rectangle((40, 40, 59, 49), fill=(0, 0, 0, 0))
        f.save(HERE / f"anim.{n}.png")
        frames.append(f)
    frames[0].save(HERE / "anim.webp", save_all=True, append_images=frames[1:],
                   duration=[100, 200, 300, 400, 500, 600], loop=3, lossless=True, method=6, exact=True,
                   minimize_size=True)
    made.append("anim.webp")
    print(f"wrote {len(made)} WebP files to {HERE}")


def check(folder):
    bad = 0
    count = 0
    for f in sorted(Path(folder).glob("*.webp")):
        stem = f.name[: -len(".webp")]
        count += 1
        try:
            im = Image.open(f)
            frames = sorted(Path(folder).glob(f"{stem}.[0-9]*.png"), key=lambda p: int(p.name.split(".")[-2]))
            if frames:
                ok = getattr(im, "n_frames", 1) == len(frames)
                for n, frame in enumerate(frames):
                    if not ok:
                        break
                    im.seek(n)
                    ok = im.convert("RGBA").tobytes() == Image.open(frame).convert("RGBA").tobytes()
            else:
                src = Path(folder) / f"{stem}.png"
                if not src.exists() and stem[-3:-1] == ".m":
                    src = Path(folder) / f"{stem[:-3]}.png"
                src = Image.open(src).convert("RGBA")
                got = im.convert("RGBA")
                ok = got.size == src.size and got.tobytes() == src.tobytes()
        except Exception as e:  # noqa: BLE001
            ok = False
            print(f"  {f.name}: {e!r}")
        if not ok:
            bad += 1
            print(f"NOT AS WRITTEN  {f.name}")
    print(f"{count} files; libwebp reads {'every one' if not bad else f'all but {bad}'} as written")
    return 1 if bad else 0


def frames(source, stem):
    im = Image.open(source)
    count = getattr(im, "n_frames", 1)
    for n in range(count):
        im.seek(n)
        im.convert("RGBA").save(f"{stem}.{n}.png")
    print(f"wrote {count} frames as {stem}.<n>.png")


if __name__ == "__main__":
    if sys.argv[1:] == ["make"]:
        make()
    elif len(sys.argv) == 4 and sys.argv[1] == "frames":
        frames(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 3 and sys.argv[1] == "check":
        sys.exit(check(sys.argv[2]))
    else:
        sys.exit(__doc__)
