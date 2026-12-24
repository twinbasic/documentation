// Tests for scripts/lib/webp.mjs: lossless WebP read and written, a still picture and an
// animation's frames; and for scripts/lib/shot-animation.mjs, which lays an animation's
// frames out as one picture and cuts them out of it again.
//
// The module is checked against libwebp from both sides. What libwebp wrote is in
// test/fixtures/webp/, each file beside the picture it was made from, and the module must
// read every one. What the module writes it must read back, here; libwebp's reading of the
// same files is by hand, since no gate has libwebp:
//
//   WEBP_OUT=<dir> node --test test/webp.test.mjs     every file the tests write, kept
//   python test/fixtures/webp/libwebp.py check <dir>  libwebp reads each as written
//
// Runs with a bare `node --test test/webp.test.mjs`: no tree, no build, no browser.

import assert from "node:assert/strict";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { REPO_ROOT } from "../lib/repo-paths.mjs";
import { decodePng, encodePng } from "../scripts/lib/png.mjs";
import { framesOf, stripOf } from "../scripts/lib/shot-animation.mjs";
import { decodeAnimation, decodeWebp, encodeAnimation, encodeWebp, webpInfo } from "../scripts/lib/webp.mjs";

const FIXTURES = path.join(REPO_ROOT, "test", "fixtures", "webp");
const OUT = process.env.WEBP_OUT || null;
if (OUT) mkdirSync(OUT, { recursive: true });

// A written file kept for libwebp to read, with the picture or the frames it holds.
function keepFile(name, bytes, pictures) {
  if (!OUT) return;
  writeFileSync(path.join(OUT, `${name}.webp`), bytes);
  if (pictures.length === 1) writeFileSync(path.join(OUT, `${name}.png`), encodePng(pictures[0]));
  else for (const [n, p] of pictures.entries()) writeFileSync(path.join(OUT, `${name}.${n}.png`), encodePng(p));
}

const samePixels = (got, want, what) => {
  assert.equal(got.width, want.width, `${what}: width`);
  assert.equal(got.height, want.height, `${what}: height`);
  assert.ok(Buffer.from(got.rgba).equals(Buffer.from(want.rgba)), `${what}: the pixels differ`);
};

// A picture from a function of a pixel's place that gives [red, green, blue, alpha].
function picture(width, height, at) {
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) rgba.set(at(x, y), i);
  return { width, height, rgba };
}

// Numbers from 0 to 1 that are the same on every run.
function numbers(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

// The chunks of a file, by name with their data, as the tests read a file's structure.
function chunksOf(bytes, start = 12) {
  const out = [];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = start; at + 8 <= bytes.length; ) {
    const size = view.getUint32(at + 4, true);
    out.push({
      type: Buffer.from(bytes.subarray(at, at + 4)).toString("latin1"),
      data: bytes.subarray(at + 8, at + 8 + size),
    });
    at += 8 + size + (size & 1);
  }
  return out;
}

const u24 = (d, i) => d[i] | (d[i + 1] << 8) | (d[i + 2] << 16);
// A frame's place, size, time and flags, from its ANMF chunk.
const frameHeads = (bytes) =>
  chunksOf(bytes)
    .filter((c) => c.type === "ANMF")
    .map(({ data: d }) => ({
      left: 2 * u24(d, 0),
      top: 2 * u24(d, 3),
      width: u24(d, 6) + 1,
      height: u24(d, 9) + 1,
      duration: u24(d, 12),
      blend: !(d[15] & 2),
      dispose: !!(d[15] & 1),
    }));

const GROUND = [30, 30, 30, 255];
const pictures = () => {
  const rnd = numbers(11);
  const twelve = Array.from({ length: 12 }, () => [rnd() * 256, rnd() * 256, rnd() * 256, 255].map(Math.floor));
  const pick = numbers(5);
  return {
    flat: picture(40, 30, () => [0, 122, 204, 255]),
    // bars, a frame and rows of marks like text, in greys: what an IDE's picture is made of
    ui: picture(96, 64, (x, y) => {
      if (y < 12) return [0, 122, 204, 255];
      if (x === 8 || x === 80 || y === 20 || y === 56) return [110, 110, 110, 255];
      if (y % 9 > 2 && y % 9 < 8 && (x * 7 + ((y / 9) | 0) * 13) % 5 < 2) {
        const grey = 120 + ((x * 31 + y * 17) % 4) * 30;
        return [grey, grey, grey, 255];
      }
      return GROUND;
    }),
    // a cut-out: transparent round a box with a soft edge
    alpha: picture(50, 40, (x, y) => {
      const edge = Math.min(x - 6, y - 6, 43 - x, 33 - y);
      if (edge < 0) return [0, 0, 0, 0];
      return [240, 240, 240, edge < 3 ? 60 + edge * 65 : 255];
    }),
    noise: picture(31, 17, () => [pick() * 256, pick() * 256, pick() * 256, pick() * 256].map(Math.floor)),
    // colours that come again and again with no order to them: the colour cache
    scattered: picture(64, 64, () => twelve[Math.floor(pick() * 12)]),
    one: picture(1, 1, () => [10, 20, 30, 40]),
    row: picture(300, 1, (x) => [x % 256, (x * 3) % 256, 7, 255]),
    column: picture(1, 300, (_x, y) => [y % 256, 9, (y * 5) % 256, 255]),
    // narrower than the nearest places a reference can name are apart
    narrow: picture(5, 400, (x, y) => [((x + y) % 7) * 30, (((y / 5) | 0) % 3) * 80, x * 50, 255]),
    // runs longer than one reference can hold
    runs: picture(200, 200, (x, y) => (y > 60 && y < 140 && x > 20 && x < 30 ? [255, 255, 255, 255] : GROUND)),
    // a picture that repeats from far back: references by distance, not by place
    tiled: picture(150, 90, (x, y) => {
      const v = ((x % 37) * 5 + (y % 11) * 19) % 256;
      return [v, (v * 3) % 256, 255 - v, 255];
    }),
  };
};

describe("pictures libwebp wrote are read", () => {
  const files = readdirSync(FIXTURES).filter((f) => f.endsWith(".webp"));

  test("there are fixtures of each kind", () => {
    for (const name of [
      "colours2.webp",
      "colours200.webp",
      "gradient.m6.webp",
      "text.m0.webp",
      "narrow.webp",
      "anim.webp",
    ])
      assert.ok(files.includes(name), name);
  });

  for (const name of files.filter((f) => f !== "anim.webp")) {
    test(name, () => {
      const stem = name.replace(/(?:\.m\d)?\.webp$/, "");
      const want = decodePng(readFileSync(path.join(FIXTURES, `${stem}.png`)));
      const bytes = readFileSync(path.join(FIXTURES, name));
      samePixels(decodeWebp(bytes), want, name);
      assert.deepEqual(webpInfo(bytes), {
        width: want.width,
        height: want.height,
        animated: false,
        frames: 1,
        lossless: true,
      });
    });
  }

  test("anim.webp: each frame as a viewer shows it, with its time", () => {
    const bytes = readFileSync(path.join(FIXTURES, "anim.webp"));
    const anim = decodeAnimation(bytes);
    assert.equal(anim.loop, 3);
    assert.deepEqual(
      anim.frames.map((f) => f.duration),
      [100, 200, 300, 400, 500, 600],
    );
    for (const [n, frame] of anim.frames.entries()) {
      const want = decodePng(readFileSync(path.join(FIXTURES, `anim.${n}.png`)));
      samePixels({ width: anim.width, height: anim.height, rgba: frame.rgba }, want, `frame ${n}`);
    }
    assert.deepEqual(webpInfo(bytes), { width: 80, height: 60, animated: true, frames: 6, lossless: true });
    assert.throws(() => decodeWebp(bytes), /is an animation/);
  });
});

describe("a picture written is read back", () => {
  for (const [name, image] of Object.entries(pictures())) {
    test(name, () => {
      const bytes = encodeWebp(image);
      keepFile(name, bytes, [image]);
      samePixels(decodeWebp(bytes), image, name);
      assert.ok(Buffer.from(bytes).equals(Buffer.from(encodeWebp(image))), "the same picture gives the same bytes");
      assert.deepEqual(webpInfo(bytes), {
        width: image.width,
        height: image.height,
        animated: false,
        frames: 1,
        lossless: true,
      });
      assert.equal(bytes.length % 2, 0, "a file is a whole number of byte pairs");
    });
  }

  test("each fixture's picture, written by the module, is read back", () => {
    for (const name of readdirSync(FIXTURES).filter((f) => /^[a-z]+\d*\.png$/.test(f))) {
      const image = decodePng(readFileSync(path.join(FIXTURES, name)));
      const bytes = encodeWebp(image);
      keepFile(`fixture-${name.replace(".png", "")}`, bytes, [image]);
      samePixels(decodeWebp(bytes), image, name);
    }
  });

  test("a picture of flat colour and text is smaller than its PNG and near libwebp's", () => {
    const png = readFileSync(path.join(FIXTURES, "text.png"));
    const ours = encodeWebp(decodePng(png)).length;
    const theirs = readFileSync(path.join(FIXTURES, "text.m6.webp")).length;
    assert.ok(ours < png.length * 0.7, `${ours} bytes against the PNG's ${png.length}`);
    assert.ok(ours < theirs * 1.3, `${ours} bytes against libwebp's ${theirs}`);
  });

  test("a picture that is not its size is refused", () => {
    assert.throws(() => encodeWebp({ width: 2, height: 2, rgba: new Uint8Array(15) }), /not four a pixel/);
    assert.throws(() => encodeWebp({ width: 0, height: 2, rgba: new Uint8Array(0) }), /0 by 2 pixels/);
    assert.throws(() => encodeWebp({ width: 20000, height: 1, rgba: new Uint8Array(80000) }), /a side is 1 to 16384/);
  });
});

describe("an animation written is read back", () => {
  const base = pictures().ui;
  const withChange = (image, change) => {
    const rgba = image.rgba.slice();
    change((x, y, colour) => rgba.set(colour, (y * image.width + x) * 4));
    return { ...image, rgba };
  };
  const block = (set, x0, y0, x1, y1, colour) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, colour);
  };
  // a block at odd places; the same picture again; a pixel made half transparent; two
  // changes far apart
  const second = withChange(base, (set) => block(set, 3, 5, 10, 9, [255, 200, 0, 255]));
  const fourth = withChange(second, (set) => set(41, 33, [9, 9, 9, 128]));
  const fifth = withChange(fourth, (set) => {
    set(1, 1, [1, 2, 3, 255]);
    set(94, 62, [4, 5, 6, 255]);
  });
  const shown = [base, second, second, fourth, fifth];
  const durations = [400, 150, 250, 1000, 70];
  const animation = {
    width: base.width,
    height: base.height,
    loop: 2,
    frames: shown.map((p, n) => ({ rgba: p.rgba, duration: durations[n] })),
  };
  const bytes = encodeAnimation(animation);
  keepFile("animation", bytes, [base, second, fourth, fifth]);

  test("the pictures and their times, a repeated picture's time added to the one before", () => {
    const back = decodeAnimation(bytes);
    assert.equal(back.width, base.width);
    assert.equal(back.height, base.height);
    assert.equal(back.loop, 2);
    assert.deepEqual(
      back.frames.map((f) => f.duration),
      [400, 400, 1000, 70],
    );
    for (const [n, want] of [base, second, fourth, fifth].entries())
      samePixels({ ...base, rgba: back.frames[n].rgba }, want, `frame ${n + 1}`);
    assert.deepEqual(webpInfo(bytes), { width: 96, height: 64, animated: true, frames: 4, lossless: true });
    assert.ok(
      Buffer.from(bytes).equals(Buffer.from(encodeAnimation(animation))),
      "the same frames give the same bytes",
    );
  });

  test("a frame holds only what changed, from an even place, drawn over where it can be", () => {
    assert.deepEqual(frameHeads(bytes), [
      { left: 0, top: 0, width: 96, height: 64, duration: 400, blend: false, dispose: false },
      // the block from 3,5 to 10,9, begun at 2,4
      { left: 2, top: 4, width: 9, height: 6, duration: 400, blend: true, dispose: false },
      // a pixel that is not opaque cannot be drawn over what was there
      { left: 40, top: 32, width: 2, height: 2, duration: 1000, blend: false, dispose: false },
      { left: 0, top: 0, width: 95, height: 63, duration: 70, blend: true, dispose: false },
    ]);
    const head = chunksOf(bytes).find((c) => c.type === "VP8X").data;
    assert.equal(head[0], 0x12, "the file says it is an animation and has transparency");
    assert.equal(chunksOf(bytes).find((c) => c.type === "ANIM").data[4], 2);
  });

  test("a still picture is an animation of one frame", () => {
    const still = encodeWebp(base);
    const back = decodeAnimation(still);
    assert.equal(back.frames.length, 1);
    assert.equal(back.frames[0].duration, 0);
    samePixels({ ...base, rgba: back.frames[0].rgba }, base, "the frame");
  });

  test("an animation of one frame, and one that never changes", () => {
    const one = encodeAnimation({ ...base, frames: [{ rgba: base.rgba, duration: 500 }] });
    assert.deepEqual(
      frameHeads(one).map((f) => f.duration),
      [500],
    );
    const frames = [100, 200, 300].map((duration) => ({ rgba: base.rgba, duration }));
    assert.deepEqual(
      frameHeads(encodeAnimation({ ...base, frames })).map((f) => f.duration),
      [600],
    );
  });

  test("with every frame kept, one that changes nothing is a frame of one transparent pixel", () => {
    const frames = [100, 200, 300].map((duration) => ({ rgba: base.rgba, duration }));
    const kept = encodeAnimation({ ...base, every: true, frames });
    keepFile("every", kept, [base, base, base]);
    assert.deepEqual(
      frameHeads(kept).map((f) => [f.width, f.height, f.duration, f.blend]),
      [
        [96, 64, 100, false],
        [1, 1, 200, true],
        [1, 1, 300, true],
      ],
    );
    const back = decodeAnimation(kept);
    assert.deepEqual(
      back.frames.map((f) => f.duration),
      [100, 200, 300],
    );
    for (const [n, frame] of back.frames.entries()) samePixels({ ...base, rgba: frame.rgba }, base, `frame ${n + 1}`);
  });

  test("what cannot be an animation is refused", () => {
    const frame = { rgba: base.rgba, duration: 100 };
    assert.throws(() => encodeAnimation({ ...base, frames: [] }), /needs a frame/);
    assert.throws(() => encodeAnimation({ ...base, frames: [{ ...frame, duration: 1.5 }] }), /frame 1 lasts 1.5 ms/);
    assert.throws(
      () => encodeAnimation({ ...base, frames: [frame, { ...frame, rgba: new Uint8Array(8) }] }),
      /frame 2 has 8 bytes/,
    );
    assert.throws(() => encodeAnimation({ ...base, loop: -1, frames: [frame] }), /cannot play -1 times/);
    const long = { rgba: base.rgba, duration: 0xffffff };
    assert.throws(() => encodeAnimation({ ...base, frames: [long, long] }), /last too long/);
  });
});

describe("an animation whose frames are drawn over and cleared", () => {
  // No encoder here writes these, so the file is put together by hand: a ground, then a
  // frame of every strength of alpha drawn over it and cleared after its time, then one
  // drawn over both the cleared part and the ground. What libwebp shows of it is in the
  // fixtures (drawn.<n>.png; test/fixtures/webp/libwebp.py says how they were made).
  const part = (image, left, top, duration, flags) => {
    const picture = encodeWebp(image).subarray(12);
    const data = Buffer.alloc(16 + picture.length);
    data.writeUIntLE(left / 2, 0, 3);
    data.writeUIntLE(top / 2, 3, 3);
    data.writeUIntLE(image.width - 1, 6, 3);
    data.writeUIntLE(image.height - 1, 9, 3);
    data.writeUIntLE(duration, 12, 3);
    data[15] = flags;
    data.set(picture, 16);
    return data;
  };
  const named = (type, data) => {
    const head = Buffer.alloc(8);
    head.write(type, 0, "latin1");
    head.writeUInt32LE(data.length, 4);
    return Buffer.concat([head, data, Buffer.alloc(data.length & 1)]);
  };
  const ground = picture(16, 12, (x, y) => [x * 16, y * 20, 255 - x * 9, 255]);
  const alphas = [0, 1, 64, 127, 128, 200, 254, 255];
  const veil = picture(8, 6, (x, y) => [255 - y * 40, x * 30, 255, alphas[(x + y) % 8]]);
  const patch = picture(10, 6, (x, y) => [x * 25, 255, y * 50, 40 + x * 20]);
  const head = Buffer.alloc(10);
  head[0] = 0x12;
  head.writeUIntLE(15, 4, 3);
  head.writeUIntLE(11, 7, 3);
  const body = Buffer.concat([
    named("VP8X", head),
    named("ANIM", Buffer.alloc(6)),
    // not drawn over; drawn over, then cleared; drawn over
    named("ANMF", part(ground, 0, 0, 100, 2)),
    named("ANMF", part(veil, 4, 2, 200, 1)),
    named("ANMF", part(patch, 0, 4, 300, 0)),
  ]);
  const start = Buffer.alloc(12);
  start.write("RIFF", 0, "latin1");
  start.writeUInt32LE(4 + body.length, 4);
  start.write("WEBP", 8, "latin1");
  const bytes = Buffer.concat([start, body]);

  test("each frame is what libwebp shows", () => {
    const anim = decodeAnimation(bytes);
    keepFile(
      "drawn",
      bytes,
      anim.frames.map((f) => ({ width: 16, height: 12, rgba: f.rgba })),
    );
    assert.deepEqual(
      anim.frames.map((f) => f.duration),
      [100, 200, 300],
    );
    for (const [n, frame] of anim.frames.entries()) {
      const want = decodePng(readFileSync(path.join(FIXTURES, `drawn.${n}.png`)));
      samePixels({ width: 16, height: 12, rgba: frame.rgba }, want, `frame ${n + 1}`);
    }
  });

  test("the second frame's place is clear in the third, but where the third is drawn", () => {
    const { frames } = decodeAnimation(bytes);
    const alphaAt = (frame, x, y) => frame.rgba[(y * 16 + x) * 4 + 3];
    assert.equal(alphaAt(frames[1], 11, 2), 255, "drawn over the ground, the frame is opaque");
    assert.equal(alphaAt(frames[2], 11, 2), 0, "cleared, and the third frame does not reach it");
    assert.equal(alphaAt(frames[2], 4, 4), 40 + 4 * 20, "over the cleared part the third frame is itself");
    assert.equal(alphaAt(frames[2], 0, 4), 255, "over the ground it is opaque");
  });
});

describe("an animation's frames as one picture, the strip", () => {
  const five = [10, 60, 110, 160, 210].map((v) => picture(4, 3, (x, y) => [v, x * 60, y * 100, 255]));

  test("the frames stand in reading order, and come out again as they went in", () => {
    const strip = stripOf(five, 2);
    assert.equal(strip.width, 8);
    assert.equal(strip.height, 9);
    const at = (x, y) => [...strip.rgba.subarray((y * 8 + x) * 4, (y * 8 + x) * 4 + 4)];
    assert.deepEqual(at(0, 0), [10, 0, 0, 255], "the first frame is at the top left");
    assert.deepEqual(at(4, 0), [60, 0, 0, 255], "the second beside it");
    assert.deepEqual(at(3, 5), [110, 180, 200, 255], "the third under the first");
    assert.deepEqual(at(4, 6), [0, 0, 0, 0], "a place with no frame is transparent");
    const back = framesOf(strip, 5, 2);
    assert.equal(back.length, 5);
    for (const [n, frame] of back.entries()) samePixels(frame, five[n], `frame ${n + 1}`);
  });

  test("fewer frames than a row holds make a strip no wider than they are", () => {
    const strip = stripOf(five.slice(0, 2), 4);
    assert.equal(strip.width, 8);
    assert.equal(strip.height, 3);
    for (const [n, frame] of framesOf(strip, 2, 4).entries()) samePixels(frame, five[n], `frame ${n + 1}`);
  });

  test("a strip's frames are an animation's", () => {
    const strip = stripOf(five, 3);
    const frames = framesOf(strip, 5, 3).map((f, n) => ({ rgba: f.rgba, duration: 100 * (n + 1) }));
    const back = decodeAnimation(encodeAnimation({ width: 4, height: 3, frames }));
    assert.deepEqual(
      back.frames.map((f) => f.duration),
      [100, 200, 300, 400, 500],
    );
    for (const [n, frame] of back.frames.entries())
      samePixels({ width: 4, height: 3, rgba: frame.rgba }, five[n], `frame ${n + 1}`);
  });

  test("what is no strip is refused", () => {
    assert.throws(() => stripOf([], 2), /needs a frame/);
    assert.throws(() => stripOf(five, 0), /0 frames to a row/);
    assert.throws(() => stripOf([five[0], picture(5, 3, () => [0, 0, 0, 255])], 2), /frame 2 is 5 by 3 pixels/);
    assert.throws(() => framesOf(stripOf(five, 2), 4, 3), /is not 4 frames, 3 to a row/);
    assert.throws(() => framesOf(stripOf(five, 2), 0, 2), /cannot hold 0 frames/);
  });
});

describe("what is not a lossless WebP", () => {
  const riff = (...chunks) => {
    const body = Buffer.concat(chunks);
    const head = Buffer.alloc(12);
    head.write("RIFF", 0, "latin1");
    head.writeUInt32LE(4 + body.length, 4);
    head.write("WEBP", 8, "latin1");
    return Buffer.concat([head, body]);
  };
  const chunk = (type, data) => {
    const head = Buffer.alloc(8);
    head.write(type, 0, "latin1");
    head.writeUInt32LE(data.length, 4);
    return Buffer.concat([head, data, Buffer.alloc(data.length & 1)]);
  };
  // the header of lossy data: a frame tag, the start code, and a size of 100 by 50
  const lossy = chunk("VP8 ", Buffer.from([0x10, 0x02, 0x00, 0x9d, 0x01, 0x2a, 100, 0, 50, 0, 0, 0]));

  test("lossy data is named and refused", () => {
    const bytes = riff(lossy);
    assert.deepEqual(webpInfo(bytes), { width: 100, height: 50, animated: false, frames: 1, lossless: false });
    assert.throws(() => decodeWebp(bytes), /is lossy/);
    assert.throws(() => decodeAnimation(bytes), /is lossy/);
  });

  test("the animation the documentation had before is lossy in part, and is said to be", () => {
    // 155 frames, of which the tool wrote none: a picture of what webpInfo is for
    const frame = Buffer.concat([Buffer.alloc(16), lossy]);
    const head = Buffer.alloc(10);
    head[0] = 0x02;
    head.writeUIntLE(999, 4, 3);
    head.writeUIntLE(529, 7, 3);
    const bytes = riff(chunk("VP8X", head), chunk("ANIM", Buffer.alloc(6)), chunk("ANMF", frame), chunk("ANMF", frame));
    assert.deepEqual(webpInfo(bytes), { width: 1000, height: 530, animated: true, frames: 2, lossless: false });
    assert.throws(() => decodeAnimation(bytes), /is lossy/);
  });

  test("bytes that are no WebP", () => {
    assert.equal(webpInfo(Buffer.from("not a picture at all")), null);
    assert.equal(webpInfo(readFileSync(path.join(FIXTURES, "one.png"))), null);
    assert.throws(() => decodeWebp(Buffer.from("not a picture at all")), /the signature is wrong/);
    assert.throws(() => decodeWebp(riff(chunk("EXIF", Buffer.alloc(4)))), /has no picture data/);
  });

  test("a file cut short", () => {
    const whole = Buffer.from(encodeWebp(pictures().ui));
    assert.throws(() => decodeWebp(whole.subarray(0, whole.length - 40)), /truncated inside its VP8L chunk/);
    // the container whole, the picture's data cut short
    const data = chunksOf(whole)[0].data;
    assert.throws(
      () => decodeWebp(riff(chunk("VP8L", Buffer.from(data.subarray(0, data.length >> 1))))),
      /ends before its picture does|reaches outside its picture/,
    );
  });

  test("data that is not what its header says", () => {
    assert.throws(
      () => decodeWebp(riff(chunk("VP8L", Buffer.from([0x2e, 0, 0, 0, 0])))),
      /does not begin with its signature/,
    );
    // a version that is not 0
    assert.throws(
      () => decodeWebp(riff(chunk("VP8L", Buffer.from([0x2f, 0, 0, 0, 0x20, 0, 0])))),
      /version this reader does not know/,
    );
  });
});
