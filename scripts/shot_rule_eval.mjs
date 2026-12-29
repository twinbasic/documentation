#!/usr/bin/env node
// Scores candidate decision rules for the screenshot review against what reviews decided
// (WIP.ShotReview.md, Open: adding the queue's region measure to the decision rules).
//
// The labels are the decisions every version of test/shots/manifest.json in git records: a PNG
// decision names the capture's SHA-1 and keeps "old" or "new", an SVG decision names the SVG's
// SHA-1 and accepts it or not. The verdicts are the events of the archived review sessions
// (.shot-review/archive, the main checkout's), each with the rule's state and the regions of
// change the queue measured, and the staged files they name. A capture no review decided about,
// in a session that was committed and that no later run of the session superseded, counts as
// the rule's verdict accepted.
//
// Each candidate rule says, from a verdict's regions (and, for some, its strength map's share),
// whether to take the capture or keep the old picture (accept the SVG or not), or leaves the
// rule's verdict as it is. The report counts, for each, the reviews' overrides it would have made
// unnecessary (fixes) and the verdicts it would have turned the wrong way (breaks), and lists
// both.
//
//   node scripts/shot_rule_eval.mjs [--archive <dir>] [--out <report.md>] [--json <file>]
//
// Reads only; writes the report (and --json) only. Defaults under %TEMP%\shot-rule-eval.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import { decodePng } from "./lib/png.mjs";
import { captionTextRects } from "./lib/shot-caption.mjs";
import { inRects, NOISE_LEVELS, shareOff, strengthWithinNoise } from "./lib/shot-change.mjs";
import { hashOf, SHOT_SCALE } from "./lib/shot-manifest.mjs";
import { entryAtScale, entryWithCarets, pngRule } from "./lib/shot-policy.mjs";
import { FAINT_LEVEL, pngRegions, SURVIVES, WORD_BLOCKS, WORD_CORE } from "./lib/shot-queue.mjs";
import { listArchived, readEvents, reviewRoots, runPaths } from "./lib/shot-session.mjs";
import { readStrength } from "./lib/shot-stage.mjs";

// A refused command line or a crash exits 2 (Tools-IDE.md).
process.on("uncaughtException", (e) => {
  console.error(`shot_rule_eval: ${e.message}`);
  process.exit(2);
});

const { values: opts } = parseArgs({
  options: {
    archive: { type: "string" },
    out: { type: "string" },
    json: { type: "string" },
  },
});
const outDir = path.join(tmpdir(), "shot-rule-eval");
const reportFile = path.resolve(opts.out ?? path.join(outDir, "report.md"));
const jsonFile = path.resolve(opts.json ?? path.join(outDir, "records.json"));
const shared = opts.archive ? path.dirname(path.resolve(opts.archive)) : reviewRoots().shared;

// ---- labels: every decision every version of the manifest recorded ----------------------------

const MANIFEST_PATH = "test/shots/manifest.json";

function manifestVersions() {
  const git = (...a) =>
    execFileSync("git", a, { cwd: REPO_ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
  const hashes = git("log", "--format=%H", "--", MANIFEST_PATH).split("\n").filter(Boolean);
  const versions = [];
  const working = path.join(REPO_ROOT, MANIFEST_PATH);
  if (existsSync(working)) versions.push({ commit: "working", text: readFileSync(working, "utf8") });
  for (const h of hashes) {
    try {
      versions.push({ commit: h.slice(0, 8), text: git("show", `${h}:${MANIFEST_PATH}`) });
    } catch {}
  }
  return versions; // newest first
}

const pngLabels = new Map(); // capture hash -> {out, keep, commit, changed}
const svgLabels = new Map(); // svg hash -> {out, accept, png, commit, changed}
for (const { commit, text } of manifestVersions()) {
  let m;
  try {
    m = JSON.parse(text);
  } catch {
    continue;
  }
  for (const [out, e] of Object.entries(m.pictures ?? {})) {
    const d = e?.png?.decision;
    if (d?.capture) {
      const had = pngLabels.get(d.capture);
      if (!had) pngLabels.set(d.capture, { out, keep: d.keep, commit });
      else if (had.keep !== d.keep) had.changed = true; // newest wins; an older one differed
    }
    const s = e?.svg?.decision;
    if (s?.svg) {
      const had = svgLabels.get(s.svg);
      if (!had) svgLabels.set(s.svg, { out, accept: s.accept, png: s.png, commit });
      else if (had.accept !== s.accept) had.changed = true;
    }
  }
}

// ---- verdicts: every picture and SVG event of every archived session -------------------------

const pictureRecs = []; // one per picture event judged by a state the regions bear on
const svgRecs = [];
const counts = { sessions: 0, uncommitted: 0, events: 0, svgEvents: 0, missingCapture: 0 };

const fileHash = (file, text = false) => {
  try {
    return hashOf(text ? readFileSync(file, "utf8") : readFileSync(file));
  } catch {
    return null;
  }
};

for (const a of listArchived(shared)) {
  counts.sessions++;
  const sessionFile = path.join(a.root, "session", "session.json");
  const session = JSON.parse(readFileSync(sessionFile, "utf8"));
  const committed = !!session.closed?.hash || /^[0-9a-f]{8}$/.test(a.id);
  if (!committed) counts.uncommitted++;
  const runs = [...session.runs].sort((x, y) => x.n - y.n);
  const lastPic = new Map(); // out -> rec, the session's final picture verdict
  const lastSvg = new Map();
  for (const run of runs) {
    const rp = runPaths(a.root, run.n);
    if (!existsSync(rp.events)) continue;
    for (const e of readEvents(rp.events)) {
      if (e.type === "picture") {
        counts.events++;
        const capture = e.capture ? path.join(rp.stage, e.capture) : null;
        const hash = capture ? fileHash(capture) : null;
        if (!hash) counts.missingCapture++;
        const rec = {
          session: a.id,
          run: run.n,
          out: e.out,
          state: e.state,
          by: e.by,
          scale: e.scale ?? SHOT_SCALE,
          carets: e.carets ?? null,
          strength: e.strength ? path.join(rp.stage, e.strength) : null,
          capture,
          // What the file held before the run's verdict on it was applied: the picture the
          // capture was compared with, when the verdict wrote it.
          held: path.join(rp.dir, "held", "files", ...e.out.split("/")),
          hash,
          committed,
          final: false,
        };
        pictureRecs.push(rec);
        lastPic.set(e.out, rec);
      } else if (e.type === "svg" && typeof e.faithful === "boolean") {
        counts.svgEvents++;
        const file = e.svg ? path.join(rp.stage, e.svg) : null;
        const rec = {
          session: a.id,
          run: run.n,
          out: e.out,
          faithful: e.faithful,
          by: e.by,
          share: e.share ?? null,
          regions: e.regions ?? null,
          regionCount: e.regionCount ?? null,
          hash: file ? fileHash(file, true) : null,
          committed,
          final: false,
        };
        svgRecs.push(rec);
        lastSvg.set(e.out, rec);
      }
    }
  }
  for (const r of lastPic.values()) r.final = committed;
  for (const r of lastSvg.values()) r.final = committed;
}

// ---- features ---------------------------------------------------------------------------------

/**
 * {survivors, maxCore, exact} of a list of regions, most core first: `exact` false when the
 * list was cut short (a verdict lists STAGED_REGIONS at most) while its last still survives.
 */
function regionFeatures(rs, regionCount = null) {
  const surv = rs.filter((r) => r.core >= SURVIVES);
  const cut = regionCount !== null && regionCount > rs.length && rs.length && rs.at(-1).core >= SURVIVES;
  return {
    survivors: surv.length,
    maxCore: rs.length ? rs[0].core : 0,
    small: surv.length > 0 && surv.length <= WORD_BLOCKS && surv.every((r) => r.core <= WORD_CORE),
    exact: !cut,
  };
}

const TAKE = "take";
const KEEP = "keep";
const ruleOf = (state) => (state === "updated" ? TAKE : state === "noise" || state === "restored" ? KEEP : null);

// Today's manifest: the allowances a capture is judged again with.
const today = JSON.parse(readFileSync(path.join(REPO_ROOT, MANIFEST_PATH), "utf8")).pictures ?? {};

const decoded = (file, w, h) => {
  try {
    const img = decodePng(readFileSync(file));
    return img.width === w && img.height === h ? img : null;
  } catch {
    return null;
  }
};

/**
 * A capture judged again from its strength map with today's allowances: the manifest's
 * rectangles and noise levels for the picture, the carets its event recorded (from 2026-12-21
 * only), and, for a program window's picture, the title text of its windows found in the capture
 * and in the picture it replaced (held), as shoot_docs.mjs judges it now. Its own decision is not
 * applied. Returns {rule, regions, share1}: the noise rule's verdict, the regions of change at the
 * level the queue measures them at for that verdict, and the share of pixels more than 1 level
 * off (percent), the rectangles left out.
 */
function judgeAgain(rec) {
  const strength = readStrength(rec.strength);
  let rule = pngRule(entryWithCarets(entryAtScale(today[rec.out] ?? null, rec.scale), rec.carets));
  if (rule.captions) {
    const imgs = [rec.capture, rec.held]
      .filter((f) => f && existsSync(f))
      .map((f) => decoded(f, strength.width, strength.height))
      .filter(Boolean);
    rule = { ...rule, rects: [...rule.rects, ...imgs.flatMap((img) => captionTextRects(img, rule.captions))] };
  }
  // The candidates are scored against the noise rule without its thin-change part, which is
  // itself a candidate (A2L); `shipped` is pngRule's verdict as it is, which must agree with A2L.
  const shipped = strengthWithinNoise(strength, rule) ? KEEP : TAKE;
  rule = { ...rule, thin: null };
  const verdict = strengthWithinNoise(strength, rule) ? KEEP : TAKE;
  return {
    rule: verdict,
    shipped,
    regions: pngRegions(strength, rule, verdict === KEEP ? FAINT_LEVEL : 1),
    share1: shareOff(strength, { level: 2, rects: rule.rects }),
    maxLevel: maxOff(strength, rule.rects),
  };
}

// The most levels any pixel of `strength` is off, those inside `rects` left out.
function maxOff({ width, data }, rects) {
  let most = 0;
  for (let i = 0; i < data.length; i++)
    if (data[i] > most && !(rects.length && inRects(rects, i % width, Math.floor(i / width)))) most = data[i];
  return most;
}

// ---- the PNG cases: one per capture, with the rule's verdict and the truth --------------------

const byHash = new Map();
for (const r of pictureRecs) {
  if (!r.hash || (ruleOf(r.state) === null && r.by === "rule")) continue;
  const list = byHash.get(r.hash) ?? [];
  list.push(r);
  byHash.set(r.hash, list);
}

const pngCases = [];
const pngSkipped = { noRuleEvent: 0, notFinal: 0, notRelevant: 0, noStrength: 0, superseded: 0 };
for (const [hash, recs] of byHash) {
  const label = pngLabels.get(hash) ?? null;
  const ruleRec = recs.find((r) => r.by === "rule" && ruleOf(r.state) !== null);
  if (!ruleRec) {
    if (label) pngSkipped.noRuleEvent++;
    else pngSkipped.notRelevant++;
    continue;
  }
  if (!ruleRec.strength || !existsSync(ruleRec.strength)) {
    pngSkipped.noStrength++;
    continue;
  }
  const then = ruleOf(ruleRec.state);
  let truth;
  let source;
  if (label) {
    truth = label.keep === "new" ? TAKE : KEEP;
    source = "label";
  } else if (recs.some((r) => r.final && r.by === "rule")) {
    truth = then;
    source = "accepted";
  } else {
    pngSkipped.notFinal++;
    continue;
  }
  const now = judgeAgain(ruleRec);
  // A verdict accepted under a rule since changed, that today's rule turns the other way: the
  // allowances added since (floor and rim 2026-12-12, title text 12-18, carets 12-21) were made
  // to stop just such verdicts, so the acceptance is no evidence either way.
  if (source === "accepted" && now.rule !== then) {
    pngSkipped.superseded++;
    continue;
  }
  pngCases.push({
    hash,
    out: ruleRec.out,
    session: ruleRec.session,
    run: ruleRec.run,
    state: ruleRec.state,
    scale: ruleRec.scale,
    carets: !!ruleRec.carets,
    then,
    rule: now.rule,
    truth,
    source,
    changedMind: !!label?.changed,
    ...regionFeatures(now.regions),
    share1: now.share1,
    maxLevel: now.maxLevel,
    shipped: now.shipped,
  });
}

// ---- candidate PNG rules: (case) => TAKE | KEEP, the rule's verdict where they say nothing ----

const pngCandidates = [
  { name: "rule now (today's allowances, without the thin part)", fn: (c) => c.rule },
  { name: "rule as shipped (pngRule, with the thin part)", fn: (c) => c.shipped },
  { name: "rule then (as the run judged)", fn: (c) => c.then },
  {
    name: "A: taken, nothing survives -> keep old",
    fn: (c) => (c.rule === TAKE && c.survivors === 0 ? KEEP : c.rule),
  },
  ...[0.5, 1, 2, 5].map((x) => ({
    name: `A${x}: as A, and under ${x}% of pixels >1 level off`,
    fn: (c) => (c.rule === TAKE && c.survivors === 0 && c.share1 !== null && c.share1 < x ? KEEP : c.rule),
  })),
  // A faint change over many pixels (a tint, a redrawn thin line) is within the levels however
  // much of the picture it covers.
  {
    name: `A2L: as A, and under 2% of pixels >1 level off or none more than ${NOISE_LEVELS} levels off`,
    fn: (c) => (c.rule === TAKE && c.survivors === 0 && (c.share1 < 2 || c.maxLevel <= NOISE_LEVELS) ? KEEP : c.rule),
  },
  {
    name: "B: kept as noise, something survives -> take new",
    fn: (c) => (c.rule === KEEP && c.survivors > 0 ? TAKE : c.rule),
  },
  ...[64, 256, 1200].map((n) => ({
    name: `B${n}: kept as noise, a core of ${n}+ px survives -> take new`,
    fn: (c) => (c.rule === KEEP && c.maxCore >= n ? TAKE : c.rule),
  })),
  {
    name: "A + B",
    fn: (c) => (c.rule === TAKE && c.survivors === 0 ? KEEP : c.rule === KEEP && c.survivors > 0 ? TAKE : c.rule),
  },
  // A word-sized change can be a renamed label, which would leave the picture misleading: shown
  // for the numbers, not proposed.
  {
    name: "C64: taken, every surviving core under 64 px -> keep old",
    fn: (c) => (c.rule === TAKE && c.maxCore < 64 ? KEEP : c.rule),
  },
];

// ---- the SVG cases ----------------------------------------------------------------------------

const svgByHash = new Map();
for (const r of svgRecs) {
  if (!r.hash) continue;
  const list = svgByHash.get(r.hash) ?? [];
  list.push(r);
  svgByHash.set(r.hash, list);
}
const svgCases = [];
const svgSkipped = { noRuleEvent: 0, notFinal: 0, noRegions: 0 };
for (const [hash, recs] of svgByHash) {
  const label = svgLabels.get(hash) ?? null;
  const ruleRec = recs.find((r) => r.by === "rule");
  if (!ruleRec) {
    if (label) svgSkipped.noRuleEvent++;
    continue;
  }
  if (!ruleRec.regions) {
    svgSkipped.noRegions++;
    continue;
  }
  let truth;
  let source;
  if (label) {
    truth = label.accept;
    source = "label";
  } else if (recs.some((r) => r.final && r.by === "rule")) {
    truth = ruleRec.faithful;
    source = "accepted";
  } else {
    svgSkipped.notFinal++;
    continue;
  }
  svgCases.push({
    hash,
    out: ruleRec.out,
    session: ruleRec.session,
    run: ruleRec.run,
    rule: ruleRec.faithful,
    truth,
    source,
    share: ruleRec.share,
    ...regionFeatures(ruleRec.regions, ruleRec.regionCount),
  });
}

const svgCandidates = [
  { name: "rule (as now)", fn: (c) => c.rule },
  { name: "S: accept iff nothing survives", fn: (c) => c.survivors === 0 },
  {
    name: "S-part: accepted but something survives -> refuse",
    fn: (c) => (c.rule && c.survivors > 0 ? false : c.rule),
  },
  { name: "S-fringe: refused, nothing survives -> accept", fn: (c) => (!c.rule && c.survivors === 0 ? true : c.rule) },
];

// ---- scoring ----------------------------------------------------------------------------------

// A take (PNG) or an accept (SVG): the verdict that writes a new file, so a wrong one is churn.
const writes = (v) => v === TAKE || v === true;

// Each candidate against the truth. `wrongWrites` are files written that a review kept (churn),
// `wrongKeeps` files kept that a review replaced (a picture possibly out of date). Fixes and
// breaks are counted against `c.rule`, the rule as it judges today.
function score(cases, candidates) {
  return candidates.map(({ name, fn }) => {
    const s = { name, right: 0, wrongWrites: 0, wrongKeeps: 0, fixes: [], breaks: [], misses: [] };
    for (const c of cases) {
      const v = fn(c);
      const ok = v === c.truth;
      if (ok) s.right++;
      else if (writes(v)) s.wrongWrites++;
      else s.wrongKeeps++;
      if (c.rule !== c.truth && ok) s.fixes.push(c);
      if (c.rule === c.truth && !ok) s.breaks.push(c);
      if (c.rule !== c.truth && !ok) s.misses.push(c);
    }
    return s;
  });
}

const pngScores = score(pngCases, pngCandidates);
const svgScores = score(svgCases, svgCandidates);

// ---- report -----------------------------------------------------------------------------------

// A bucket's label: "<a" below the first edge, "a-b" (b not included) between two, "z+" from the last.
const bucket = (n, edges) => {
  for (let i = 0; i < edges.length; i++)
    if (n < edges[i]) return i === 0 ? `<${edges[0]}` : `${edges[i - 1]}-<${edges[i]}`;
  return `${edges.at(-1)}+`;
};
const CORE_EDGES = [1, 16, 64, 256, 1200];
const SURV_EDGES = [1, 2, 3, 6];
const SHARE_EDGES = [0.1, 0.5, 1, 2, 5];
const shareBucket = (s) => (s === null ? "n/a" : bucket(s, SHARE_EDGES));

function histogram(cases, key, of) {
  const groups = new Map();
  for (const c of cases) {
    const g = key(c);
    const b = of(c);
    const m = groups.get(g) ?? new Map();
    m.set(b, (m.get(b) ?? 0) + 1);
    groups.set(g, m);
  }
  const cols = [...new Set(cases.map(of))].sort((a, b) => order(a) - order(b));
  const lines = [`| group | ${cols.join(" | ")} |`, `|---|${cols.map(() => "---:").join("|")}|`];
  for (const [g, m] of [...groups].sort()) lines.push(`| ${g} | ${cols.map((c) => m.get(c) ?? 0).join(" | ")} |`);
  return lines.join("\n");
}
// Sort bucket labels by their lower bound: "<16" < "16-63" < "1200+" < "n/a".
function order(label) {
  if (label === "n/a") return Number.POSITIVE_INFINITY;
  const m = /^<?([\d.]+)/.exec(label);
  return label.startsWith("<") ? -1 / (1 + Number(m[1])) : Number(m[1]);
}

// The cases of each session, by the rule's verdict and the truth: a few reviews can hold most labels.
function bySession(cases, groupFn) {
  const groups = [...new Set(cases.map(groupFn))].sort();
  const rows = new Map();
  for (const c of cases) {
    const r = rows.get(c.session) ?? new Map();
    r.set(groupFn(c), (r.get(groupFn(c)) ?? 0) + 1);
    rows.set(c.session, r);
  }
  return [
    `| session | ${groups.join(" | ")} |`,
    `|---|${groups.map(() => "---:").join("|")}|`,
    ...[...rows].sort().map(([s, r]) => `| ${s} | ${groups.map((g) => r.get(g) ?? 0).join(" | ")} |`),
  ].join("\n");
}

const groupOf = (c) => `rule ${c.rule} / ${c.source === "label" ? `review ${c.truth}` : "accepted"}`;
const svgGroupOf = (c) =>
  `rule ${c.rule ? "accept" : "refuse"} / ${c.source === "label" ? `review ${c.truth ? "accept" : "refuse"}` : "accepted"}`;

const caseLine = (c) =>
  `- \`${c.out}\` (${c.session} run ${c.run}; ${c.state ?? ""}${c.source === "label" ? `, review: ${c.truth}` : ""}) survivors ${c.survivors}, max core ${c.maxCore}${c.share1 !== undefined ? `, share>1 ${c.share1 ?? "n/a"}%` : `, share ${c.share}%`}${c.exact ? "" : " (regions cut short)"}`;

function scoreTable(scores, cases) {
  const labelled = cases.filter((c) => c.source === "label").length;
  const lines = [
    `${cases.length} cases, ${labelled} with a review's decision.`,
    "",
    "| candidate | right | wrong writes (churn) | wrong keeps | fixes | breaks |",
    "|---|---:|---:|---:|---:|---:|",
    ...scores.map(
      (s) => `| ${s.name} | ${s.right} | ${s.wrongWrites} | ${s.wrongKeeps} | ${s.fixes.length} | ${s.breaks.length} |`,
    ),
  ];
  return lines.join("\n");
}

function listing(scores, limit = 40) {
  const parts = [];
  for (const s of scores.filter((x) => !x.name.startsWith("rule "))) {
    parts.push(`### ${s.name}`, "");
    for (const [title, list] of [
      ["Breaks", s.breaks],
      ["Fixes", s.fixes],
    ]) {
      parts.push(`**${title}** (${list.length})`, "");
      for (const c of list.slice(0, limit)) parts.push(caseLine(c));
      if (list.length > limit) parts.push(`- ... ${list.length - limit} more in the JSON`);
      parts.push("");
    }
  }
  return parts.join("\n");
}

const labelledHit = pngCases.filter((c) => c.source === "label").length;
const report = [
  "# Candidate decision rules against the archived reviews",
  "",
  `Sessions read: ${counts.sessions} (${counts.uncommitted} not committed). Picture events ${counts.events}, SVG events judged ${counts.svgEvents}; captures missing from a stage: ${counts.missingCapture}.`,
  `Labels in the manifest's history: ${pngLabels.size} PNG decisions, ${svgLabels.size} SVG decisions. PNG decisions matched to a case: ${labelledHit}.`,
  `PNG captures left out: ${JSON.stringify(pngSkipped)}. SVGs left out: ${JSON.stringify(svgSkipped)}.`,
  `SVG regions cut short while still surviving: ${svgCases.filter((c) => !c.exact).length} (their survivor counts are lower bounds).`,
  "",
  "Each PNG case is judged again from its strength map with today's allowances: the manifest's rectangles and noise levels, the title text of a program's windows, and the carets its event recorded, which only events from 2026-12-21 carry. Its regions are measured again under that rule. The SVG cases keep the regions their events recorded.",
  `Cases whose verdict judging again changed: ${pngCases.filter((c) => c.rule !== c.then).length} (${pngCases.filter((c) => c.then === TAKE && c.rule === KEEP).length} taken then and kept as noise now). Cases with carets recorded: ${pngCases.filter((c) => c.carets).length}.`,
  "",
  "A fix is a case where today's rule and the review differ and the candidate agrees with the review; a break is one where they agree and the candidate does not. An unlabelled case counts the verdict of its run as accepted. A wrong write is a picture written that a review kept, churn in git; a wrong keep is one kept that a review replaced.",
  "",
  "## PNG",
  "",
  scoreTable(pngScores, pngCases),
  "",
  "### The cases by session",
  "",
  bySession(pngCases, groupOf),
  "",
  ...(() => {
    // The same scores without the session that holds the most labels, so that one review's
    // habits do not decide alone.
    const labels = new Map();
    for (const c of pngCases) if (c.source === "label") labels.set(c.session, (labels.get(c.session) ?? 0) + 1);
    const top = [...labels].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (!top) return [];
    const rest = pngCases.filter((c) => c.session !== top);
    return [`### Without session ${top}`, "", scoreTable(score(rest, pngCandidates), rest), ""];
  })(),
  "### Surviving regions, by group",
  "",
  histogram(pngCases, groupOf, (c) => bucket(c.survivors, SURV_EDGES)),
  "",
  "### Largest core, by group",
  "",
  histogram(pngCases, groupOf, (c) => bucket(c.maxCore, CORE_EDGES)),
  "",
  "### Share of pixels more than 1 level off (percent), by group",
  "",
  histogram(pngCases, groupOf, (c) => shareBucket(c.share1)),
  "",
  "## SVG",
  "",
  scoreTable(svgScores, svgCases),
  "",
  "### Surviving regions, by group",
  "",
  histogram(svgCases, svgGroupOf, (c) => bucket(c.survivors, SURV_EDGES)),
  "",
  "### Share at the bar's levels (percent), by group",
  "",
  histogram(svgCases, svgGroupOf, (c) => shareBucket(c.share)),
  "",
  "## The cases each candidate changes",
  "",
  "### PNG",
  "",
  listing(pngScores),
  "### SVG",
  "",
  listing(svgScores),
].join("\n");

mkdirSync(path.dirname(reportFile), { recursive: true });
writeFileSync(reportFile, report);
mkdirSync(path.dirname(jsonFile), { recursive: true });
writeFileSync(
  jsonFile,
  JSON.stringify(
    {
      counts,
      pngSkipped,
      svgSkipped,
      pngCases,
      svgCases,
      pngScores: pngScores.map((s) => ({
        ...s,
        fixes: s.fixes.map((c) => c.hash),
        breaks: s.breaks.map((c) => c.hash),
        misses: s.misses.map((c) => c.hash),
      })),
      svgScores: svgScores.map((s) => ({
        ...s,
        fixes: s.fixes.map((c) => c.hash),
        breaks: s.breaks.map((c) => c.hash),
        misses: s.misses.map((c) => c.hash),
      })),
    },
    null,
    1,
  ),
);

console.log(scoreTable(pngScores, pngCases));
console.log();
console.log(scoreTable(svgScores, svgCases));
console.log(`\nreport: ${reportFile}\njson:   ${jsonFile}`);
