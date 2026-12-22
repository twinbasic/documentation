#!/usr/bin/env node
// skia_docs: the comments of Skia's headers, matched to the members of tbSkiaPackage, as one
// worklist per type for the writer of the section's pages. See README.md beside it.
//
// Skia's API documentation is the comments of its public headers (api.skia.org is Doxygen run
// over them), and they are BSD-3-Clause, as the whole repository is. This tool reads them at one
// pinned commit through `gh api` (read-only), finds the comment above each declaration, and
// matches the declared name with a member of the package's type of the same Skia name: drawRect
// with DrawRect, kSrcOver with SrcOver. It writes nothing under docs/: a page is written by a
// person from the worklist, in twinBASIC's terms, and says `attribution: skia`.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "..", "..", "..", "..");
const SNAPSHOT = path.join(REPO_ROOT, "indexer", "snapshots", "contributed", "tbSkiaPackage", "api.json");
const STORE_API = path.join(REPO_ROOT, "indexer", ".packages", "contributed", "tbSkiaPackage", "api.json");

// The Skia commit the section's text is adapted from: google/skia's main on the day the
// section was written (2026-12-22). The package does not say which Skia it was made from.
export const SKIA_COMMIT = "1ae4b12f3c56e202749eccd2ec2adfbf7f2b01c6";

// The headers each type's members are looked for in, first match first. A type of the
// package that follows no Skia type has none.
// biome-ignore format: one type to a line
export const HEADERS = {
  SkAffinity: ["modules/skparagraph/include/DartTypes.h"],
  SkAlphaType: ["include/core/SkAlphaType.h"],
  SkBitmap: ["include/core/SkBitmap.h"],
  SkBlendMode: ["include/core/SkBlendMode.h"],
  SkBlurStyle: ["include/core/SkBlurTypes.h"],
  SkCanvas: ["include/core/SkCanvas.h"],
  SkClipOp: ["include/core/SkClipOp.h"],
  SkCodec: ["include/codec/SkCodec.h"],
  SkColor4f: ["include/core/SkColor.h"],
  SkColorFilter: ["include/core/SkColorFilter.h", "include/effects/SkColorMatrix.h", "include/effects/SkHighContrastFilter.h"],
  SkColorType: ["include/core/SkColorType.h"],
  SkCubicResampler: ["include/core/SkSamplingOptions.h"],
  SkData: ["include/core/SkData.h"],
  SkEncodedImageFormat: ["include/codec/SkEncodedImageFormat.h"],
  SkEncodedOrigin: ["include/codec/SkEncodedOrigin.h"],
  SkFilterMode: ["include/core/SkSamplingOptions.h"],
  SkFont: ["include/core/SkFont.h"],
  SkFontEdging: ["include/core/SkFontTypes.h"],
  SkFontHinting: ["include/core/SkFontTypes.h"],
  SkFontMetrics: ["include/core/SkFontMetrics.h"],
  SkFontMgr: ["include/core/SkFontMgr.h"],
  SkFontSlant: ["include/core/SkFontStyle.h"],
  SkFontStyle: ["include/core/SkFontStyle.h"],
  SkIRect: ["include/core/SkRect.h"],
  SkImage: ["include/core/SkImage.h"],
  SkImageFilter: ["include/core/SkImageFilter.h", "include/effects/SkImageFilters.h"],
  SkImageInfo: ["include/core/SkImageInfo.h"],
  SkImages: ["include/core/SkImage.h"],
  SkJpegEncoder: ["include/encode/SkJpegEncoder.h"],
  SkJpegEncoderOptions: ["include/encode/SkJpegEncoder.h"],
  SkLineMetrics: ["modules/skparagraph/include/Metrics.h"],
  SkMaskFilter: ["include/core/SkMaskFilter.h"],
  SkMatrix: ["include/core/SkMatrix.h"],
  SkMipmapMode: ["include/core/SkSamplingOptions.h"],
  SkPaint: ["include/core/SkPaint.h"],
  SkPaintStyle: ["include/core/SkPaint.h"],
  SkParagraph: ["modules/skparagraph/include/Paragraph.h"],
  SkParagraphBuilder: ["modules/skparagraph/include/ParagraphBuilder.h"],
  SkParagraphStyle: ["modules/skparagraph/include/ParagraphStyle.h"],
  SkPath: ["include/core/SkPath.h", "include/core/SkPathBuilder.h", "include/pathops/SkPathOps.h"],
  SkPathAddMode: ["include/core/SkPath.h", "include/core/SkPathTypes.h"],
  SkPathDirection: ["include/core/SkPathTypes.h"],
  SkPathEffect: ["include/core/SkPathEffect.h", "include/effects/SkDashPathEffect.h", "include/effects/SkCornerPathEffect.h", "include/effects/SkDiscretePathEffect.h", "include/effects/SkTrimPathEffect.h"],
  SkPathFillType: ["include/core/SkPathTypes.h"],
  SkPathIter: ["include/core/SkPath.h", "include/core/SkPathIter.h"],
  SkPathMeasure: ["include/core/SkPathMeasure.h", "include/core/SkContourMeasure.h"],
  SkPathOp: ["include/pathops/SkPathOps.h"],
  SkPathVerb: ["include/core/SkPathTypes.h"],
  SkPicture: ["include/core/SkPicture.h"],
  SkPictureRecorder: ["include/core/SkPictureRecorder.h"],
  SkPixelGeometry: ["include/core/SkSurfaceProps.h"],
  SkPixmap: ["include/core/SkPixmap.h"],
  SkPngEncoder: ["include/encode/SkPngEncoder.h"],
  SkPoint: ["include/core/SkPoint.h"],
  SkPointMode: ["include/core/SkCanvas.h"],
  SkRRect: ["include/core/SkRRect.h"],
  SkRRectCorner: ["include/core/SkRRect.h"],
  SkRect: ["include/core/SkRect.h"],
  SkSamplingOptions: ["include/core/SkSamplingOptions.h"],
  SkScaleToFit: ["include/core/SkMatrix.h"],
  SkShader: ["include/core/SkShader.h", "include/effects/SkGradient.h"],
  SkShaper: ["modules/skshaper/include/SkShaper.h"],
  SkSrcRectConstraint: ["include/core/SkCanvas.h"],
  SkStrokeCap: ["include/core/SkPaint.h"],
  SkStrokeJoin: ["include/core/SkPaint.h"],
  SkSurface: ["include/core/SkSurface.h"],
  SkSurfaceProps: ["include/core/SkSurfaceProps.h"],
  SkTextAlign: ["modules/skparagraph/include/DartTypes.h"],
  SkTextBlob: ["include/core/SkTextBlob.h"],
  SkTextDecoration: ["modules/skparagraph/include/TextStyle.h"],
  SkTextDirection: ["modules/skparagraph/include/DartTypes.h"],
  SkTextStyle: ["modules/skparagraph/include/TextStyle.h"],
  SkTileMode: ["include/core/SkTileMode.h"],
  SkTypeface: ["include/core/SkTypeface.h"],
  SkVertexMode: ["include/core/SkVertices.h"],
  SkVertices: ["include/core/SkVertices.h"],
};

/** The cache of fetched headers: one folder per commit, under the temp folder. */
const cacheDir = (commit) => path.join(tmpdir(), "skia-docs", commit);

/** A header's text at the commit, from the cache or through `gh api`; null when it is not there. */
export function fetchHeader(rel, commit) {
  const file = path.join(cacheDir(commit), "src", rel);
  const missing = `${file}.missing`;
  if (existsSync(file)) return readFileSync(file, "utf8");
  if (existsSync(missing)) return null;
  mkdirSync(path.dirname(file), { recursive: true });
  try {
    const text = execFileSync(
      "gh",
      ["api", "-H", "Accept: application/vnd.github.raw", `repos/google/skia/contents/${rel}?ref=${commit}`],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 },
    );
    writeFileSync(file, text, "utf8");
    return text;
  } catch (e) {
    if (/HTTP 404/.test(String(e.stderr ?? e.message))) {
      writeFileSync(missing, "", "utf8");
      return null;
    }
    throw e;
  }
}

/** The copyright lines of a header's opening comment: "Copyright 2006 The Android Open Source Project". */
export function copyrightLines(text) {
  const head = text.slice(0, 2000);
  return [...head.matchAll(/^\s*\*?\s*(Copyright\b.*?)\s*$/gm)].map((m) => m[1].replace(/\s*\*\/$/, ""));
}

/**
 * Each documented declaration of a header: the comment above it (a block comment or a run of
 * `//` lines, with nothing but blank lines between it and the declaration), the name it
 * declares and its line. The name is the one before the first `(` of a function, else the
 * last identifier before `=`, `,`, `;` or `{` (an enum value, a field, a class).
 */
export function documented(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let comment = null;
  let start = 0;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t.startsWith("/*")) {
      const body = [];
      let j = i;
      for (; j < lines.length; j++) {
        body.push(lines[j]);
        if (lines[j].includes("*/")) break;
      }
      comment = cleanBlock(body.join("\n"));
      start = i + 1;
      i = j;
      continue;
    }
    if (t.startsWith("//")) {
      const body = [];
      let j = i;
      for (; j < lines.length && lines[j].trim().startsWith("//"); j++)
        body.push(lines[j].trim().replace(/^\/\/+!?<?\s?/, ""));
      comment = body.join("\n").trim();
      start = i + 1;
      i = j - 1;
      continue;
    }
    if (t === "") continue;
    if (comment && !/^(#|public:|private:|protected:|namespace\b|}\s*;?$)/.test(t)) {
      let decl = t;
      for (let j = i + 1; j < lines.length && !/[;{]/.test(decl) && j < i + 6; j++) decl += ` ${lines[j].trim()}`;
      const name = declaredName(decl);
      if (name && !/^Copyright\b/.test(comment)) out.push({ name, comment, line: i + 1, commentLine: start, decl });
    }
    // A trailing comment on the same line as an enum value or a field documents it.
    const trailing = /^\s*(k?\w+)\s*(=[^,/]*)?,?\s*\/\/!?<?\s*(.+)$/.exec(lines[i]);
    if (!comment && trailing && !t.startsWith("//")) {
      out.push({ name: trailing[1], comment: trailing[3].trim(), line: i + 1, commentLine: i + 1, decl: t });
    }
    comment = null;
  }
  return out;
}

function cleanBlock(block) {
  return block
    .replace(/^\s*\/\*\*?/, "")
    .replace(/\*\/\s*$/, "")
    .split("\n")
    .map((l) => l.replace(/^\s*\*\s?/, ""))
    .join("\n")
    .trim();
}

export function declaredName(decl) {
  const d = decl.replace(/\btemplate\s*<[^>]*>/, "").replace(/\[\[[^\]]*\]\]/g, "");
  const call = /(~?\w+)\s*\(/.exec(d);
  if (call && !/^(if|for|while|return|sizeof|static_assert|SK_API|SK_SPI)$/.test(call[1])) {
    if (/^operator/.test(call[1])) return null;
    return call[1];
  }
  const plain = /(\w+)\s*(?:\[[^\]]*\])?\s*(?:=[^,;{]*)?[,;{]/.exec(d);
  return plain ? plain[1] : null;
}

/**
 * A name as the match compares it: no `k` prefix before a capital, no `_SkTypeName` suffix
 * of an old-style enum value (kPremul_SkAlphaType), no underscores (kRGBA_8888 is RGBA8888),
 * lower case.
 */
export const matchKey = (name) =>
  name
    .replace(/^k(?=[A-Z])/, "")
    .replace(/_Sk\w+$/, "")
    .replace(/_/g, "")
    .toLowerCase();

/**
 * The keys a member of the package is looked up by, in order: its name; without a Make, Try
 * or Get in front, since the package makes an object in place (MakeBlend for
 * SkColorFilters::Blend); without the Verb or Op that keeps an enum value from being a
 * keyword (MoveVerb for kMove, UnionOp for kUnion).
 */
export function memberKeys(name) {
  const keys = [name, name.replace(/^(Make|Try|Get)(?=[A-Z])/, ""), name.replace(/(Verb|Op)$/, "")];
  return [...new Set(keys.filter(Boolean).map(matchKey))];
}

/** The package's types, from the committed snapshot, else the indexer's store. */
function packageTypes() {
  const file = existsSync(SNAPSHOT) ? SNAPSHOT : STORE_API;
  if (!existsSync(file)) throw new Error(`no api.json of tbSkiaPackage: neither ${SNAPSHOT} nor ${STORE_API}`);
  return JSON.parse(readFileSync(file, "utf8")).types;
}

const publicOf = (list) => (list ?? []).filter((m) => !/^\s*Private\b/.test(m.signature ?? "") && m.vis !== "private");

/** One type's worklist: its members, each with the Skia comments of the same name. */
export function worklist(type, commit, fetch = fetchHeader) {
  const headers = HEADERS[type.name] ?? [];
  const docs = [];
  const copyrights = new Set();
  const missing = [];
  for (const rel of headers) {
    const text = fetch(rel, commit);
    if (text === null) {
      missing.push(rel);
      continue;
    }
    for (const c of copyrightLines(text)) copyrights.add(c);
    for (const d of documented(text)) docs.push({ ...d, header: rel });
  }
  // Each comment is found by its name and, after those, by its name without a get, set or is
  // in front, so that a field of the package (Color, StrokeWidth) finds Skia's accessors.
  const byKey = new Map();
  const add = (k, d) => {
    if (!byKey.has(k)) byKey.set(k, []);
    if (!byKey.get(k).includes(d)) byKey.get(k).push(d);
  };
  for (const d of docs) add(matchKey(d.name), d);
  for (const d of docs) {
    const bare = d.name.replace(/^(get|set|is)(?=[A-Z])/, "");
    if (bare !== d.name) add(matchKey(bare), d);
  }
  const typeName = type.name.replace(/^Sk/, "");
  const typeDocs = docs.filter((d) => d.name === type.name || d.name === typeName);
  const names = [
    ...publicOf(type.members).map((m) => ({ name: m.name, signature: m.signature })),
    ...(type.values ?? []).map((v) => ({ name: v.name, signature: `${v.name} = ${v.value}` })),
    ...(type.fields ?? [])
      .filter((f) => !/^m[A-Z]/.test(f.name))
      .map((f) => ({ name: f.name, signature: f.signature })),
  ];
  const seen = new Set();
  const members = [];
  for (const n of names) {
    if (seen.has(n.signature)) continue;
    seen.add(n.signature);
    const key = memberKeys(n.name).find((k) => byKey.has(k));
    members.push({ ...n, skia: key ? byKey.get(key) : [] });
  }
  return { type: type.name, kind: type.kind, headers, missing, copyrights: [...copyrights], typeDocs, members };
}

const blob = (commit, rel, line) => `https://github.com/google/skia/blob/${commit}/${rel}#L${line}`;

/** A worklist as markdown, for a person writing the page. */
export function worklistText(w, commit) {
  const out = [`# ${w.type} (${w.kind})`, ""];
  out.push(`Headers: ${w.headers.length ? w.headers.join(", ") : "none: no Skia type of this name"}`);
  if (w.missing.length) out.push(`Not at ${commit.slice(0, 12)}: ${w.missing.join(", ")}`);
  out.push("");
  for (const d of w.typeDocs) {
    out.push(
      `## About ${d.name} (${d.header}:${d.line})`,
      "",
      d.comment,
      "",
      `<${blob(commit, d.header, d.line)}>`,
      "",
    );
  }
  const unmatched = [];
  for (const m of w.members) {
    if (!m.skia.length) {
      unmatched.push(m);
      continue;
    }
    out.push(`## ${m.name}`, "", "```tb", m.signature, "```", "");
    for (const s of m.skia) {
      out.push(
        `From \`${s.decl.slice(0, 160)}\` (${s.header}:${s.line}):`,
        "",
        s.comment,
        "",
        `<${blob(commit, s.header, s.line)}>`,
        "",
      );
    }
  }
  if (unmatched.length) {
    out.push("## No Skia comment of the same name", "");
    for (const m of unmatched) out.push(`- \`${m.signature}\``);
    out.push("");
  }
  return out.join("\n");
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      commit: { type: "string", default: SKIA_COMMIT },
      out: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(
      "usage: node skia_docs.mjs [<Type> ...] [--commit <sha>] [--out <dir>]\n\n" +
        "Writes <out>/<Type>.md for each type of tbSkiaPackage (or those named): its public\n" +
        "members, each with the comments of Skia's headers of the same name, at the pinned\n" +
        "commit. Also writes <out>/copyrights.txt, the copyright lines of every header read,\n" +
        "and <out>/summary.json. <out> defaults to %TEMP%/skia-docs/<commit>/worklists.",
    );
    return 0;
  }
  const commit = values.commit;
  const outDir = values.out ?? path.join(cacheDir(commit), "worklists");
  mkdirSync(outDir, { recursive: true });
  const types = packageTypes().filter((t) => !/^\s*Private\b/.test(t.signature ?? "") && t.vis !== "private");
  const want = positionals.length ? new Set(positionals) : null;
  const copyrights = new Set();
  const summary = [];
  for (const t of types) {
    if (want && !want.has(t.name)) continue;
    const w = worklist(t, commit);
    writeFileSync(path.join(outDir, `${t.name}.md`), worklistText(w, commit), "utf8");
    for (const c of w.copyrights) copyrights.add(c);
    const matched = w.members.filter((m) => m.skia.length).length;
    summary.push({ type: t.name, kind: t.kind, members: w.members.length, matched, missing: w.missing });
    console.log(
      `${t.name.padEnd(24)} ${String(matched).padStart(3)} of ${String(w.members.length).padStart(3)} matched` +
        (w.missing.length ? `   missing: ${w.missing.join(", ")}` : ""),
    );
  }
  writeFileSync(path.join(outDir, "copyrights.txt"), `${[...copyrights].sort().join("\n")}\n`, "utf8");
  writeFileSync(path.join(outDir, "summary.json"), `${JSON.stringify({ commit, summary }, null, 2)}\n`, "utf8");
  console.log(`\nworklists in ${outDir}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
