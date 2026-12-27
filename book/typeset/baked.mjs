// The pictures' slowest work, done ahead of the volumes that draw them. A volume is set as
// one document, and its pictures are drawn into it in the order its pages show them, which
// is what numbers its objects; so the drawing stays with the volume. What is taken from
// here is only what a drawing works out from its inputs alone, with nothing of the
// document in it:
//
//   - a bitmap's streams: the PNG decoded, its rows filtered and deflated, by the key the
//     document stores the picture under (PdfDocument.image)
//   - a blurred shape's shade, by the inputs of the blur (PictureDrawer, #blurred), and
//     the shade's picture deflated, by the shade's key (PdfDocument.shade)
//
// The build's bake pieces draw the book's pictures into scratch documents whose `baked`
// records (bakePictures, volumes.mjs); their records are joined and every volume takes
// from them. A volume draws exactly as it would with none, taking each result in place of
// working it out, so its file is the same bytes. A result not recorded is worked out.
//
//   new Baked({ record: true })   records what is worked out
//   baked.pack()                  the records as one buffer
//   Baked.from(buffers)           the records of several packs, to take from

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export class Baked {
  #record;
  #images = new Map();
  #shades = new Map();
  #blurs = new Map();

  /** @param {{ record?: boolean }} [options] whether what is worked out is recorded */
  constructor({ record = false } = {}) {
    this.#record = record;
  }

  /** @returns {{ width: number, height: number, rgb: Buffer, alpha: Buffer | null } | undefined} */
  image(key) {
    return this.#images.get(key);
  }

  recordImage(key, streams) {
    if (this.#record) this.#images.set(key, streams);
  }

  /** @returns {Buffer | undefined} the shade's picture, deflated */
  shade(key) {
    return this.#shades.get(key);
  }

  recordShade(key, deflated) {
    if (this.#record) this.#shades.set(key, deflated);
  }

  /** @returns {string | null | undefined} the shade's key, null where the blur shows nothing */
  blur(key) {
    return this.#blurs.get(key);
  }

  recordBlur(key, shade) {
    if (this.#record) this.#blurs.set(key, shade);
  }

  get size() {
    return this.#images.size + this.#shades.size + this.#blurs.size;
  }

  /**
   * The records as one buffer: the length of a JSON index, the index, then the bytes it
   * places. The index holds [key, width, height, rgb, alpha] for an image, [key, bytes]
   * for a shade and [key, shade] for a blur, each place an [offset, length] in the bytes.
   */
  pack() {
    const chunks = [];
    let at = 0;
    const place = (bytes) => {
      if (!bytes) return null;
      chunks.push(bytes);
      at += bytes.length;
      return [at - bytes.length, bytes.length];
    };
    const index = {
      images: [...this.#images].map(([key, s]) => [key, s.width, s.height, place(s.rgb), place(s.alpha)]),
      shades: [...this.#shades].map(([key, bytes]) => [key, place(bytes)]),
      blurs: [...this.#blurs],
    };
    const head = encoder.encode(JSON.stringify(index));
    const out = Buffer.alloc(4 + head.length + at);
    out.writeUInt32LE(head.length, 0);
    out.set(head, 4);
    let to = 4 + head.length;
    for (const c of chunks) {
      out.set(c, to);
      to += c.length;
    }
    return out;
  }

  /**
   * The records of several packs, to take from. Each buffer may be a view of shared
   * memory: the bytes are taken as views of it, not copied.
   *
   * @param {Uint8Array[]} packs
   */
  static from(packs) {
    const baked = new Baked();
    for (const pack of packs) {
      const view = Buffer.from(pack.buffer, pack.byteOffset, pack.byteLength);
      const length = view.readUInt32LE(0);
      const index = JSON.parse(decoder.decode(view.subarray(4, 4 + length)));
      const bytes = view.subarray(4 + length);
      const at = (p) => (p ? bytes.subarray(p[0], p[0] + p[1]) : null);
      for (const [key, width, height, rgb, alpha] of index.images)
        baked.#images.set(key, { width, height, rgb: at(rgb), alpha: at(alpha) });
      for (const [key, p] of index.shades) baked.#shades.set(key, at(p));
      for (const [key, shade] of index.blurs) baked.#blurs.set(key, shade);
    }
    return baked;
  }
}
