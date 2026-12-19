// Unit tests for wisdom/extract/merger.mjs: grafting the drafts of an extract
// run into staging.md, the file a person reviews.
//
// A draft the merge drops is lost without a word: the thread counts as read, so
// no later run brings the draft back. Two drafts of one run can share a key
// (page, section, threads), and the second must not replace the first.
//
// Runs with a bare `node --test test/wisdom-merge.test.mjs`: it writes only
// under the temp folder.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";
import { graftAdditions, parseStaging, renderSideband } from "../wisdom/extract/merger.mjs";

const PAGE = "docs/Reference/Core/Declare.md";

const draft = (text, more = {}) => ({
  target_page: PAGE,
  section: "after-remarks",
  draft: text,
  finding_ids: ["100"],
  confidence: "medium",
  date_earliest: "2026-01-02",
  date_latest: "2026-01-03",
  reviewer_note: null,
  ...more,
});

const noState = () => ({ version: 1, lastRun: null, processedThreads: {} });

let dir;
beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "wisdom-merge-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const staging = () => readFileSync(path.join(dir, "staging.md"), "utf8");
const sections = () => parseStaging(staging()).sections;

describe("drafts of one run that share a key", () => {
  test("are joined in one section, in order", () => {
    const stats = graftAdditions(dir, [draft("First."), draft("Second."), draft("Third.")], noState());
    const [s, ...rest] = sections();
    assert.equal(rest.length, 0);
    assert.deepEqual(s.body, ["First.", "", "Second.", "", "Third."]);
    assert.deepEqual([stats.inserted, stats.replaced, stats.joined, stats.total], [1, 0, 2, 3]);
  });

  test("keep the widest dates, the highest confidence and every note", () => {
    graftAdditions(
      dir,
      [
        draft("A.", { confidence: "low", reviewer_note: "Note A." }),
        draft("B.", { confidence: "high", date_earliest: "2025-12-01", date_latest: "2025-12-02" }),
        draft("C.", { date_latest: "2026-02-01", reviewer_note: "Note C." }),
      ],
      noState(),
    );
    const [s] = sections();
    assert.equal(s.confidence, "high");
    assert.deepEqual([s.date_earliest, s.date_latest], ["2025-12-01", "2026-02-01"]);
    assert.equal(s.reviewer_note, "Note A. // Note C.");
  });

  test("are one key whatever order their threads are named in", () => {
    graftAdditions(
      dir,
      [draft("A.", { finding_ids: ["1", "2"] }), draft("B.", { finding_ids: ["2", "1"] })],
      noState(),
    );
    assert.deepEqual(sections()[0].body, ["A.", "", "B."]);
  });

  test("said twice in the same words are kept once", () => {
    graftAdditions(dir, [draft("Same."), draft("Same.\n")], noState());
    assert.deepEqual(sections()[0].body, ["Same."]);
  });

  test("are joined in a sideband file too", () => {
    const text = renderSideband([draft("First."), draft("Second.")]);
    assert.match(text, /First\.\n\nSecond\./);
  });

  test("leave the caller's drafts as they were", () => {
    const first = draft("First.");
    graftAdditions(dir, [first, draft("Second.")], noState());
    assert.equal(first.draft, "First.");
  });
});

describe("drafts with different keys", () => {
  test("stay apart: another section, page or thread", () => {
    graftAdditions(
      dir,
      [
        draft("A."),
        draft("B.", { section: "example" }),
        draft("C.", { target_page: "UNMAPPED" }),
        draft("D.", { finding_ids: ["200"] }),
      ],
      noState(),
    );
    assert.equal(sections().length, 4);
  });
});

describe("a later run", () => {
  test("replaces the section of the same key, and leaves a locked one", () => {
    graftAdditions(dir, [draft("Old."), draft("Kept.", { finding_ids: ["200"] })], noState());
    const file = path.join(dir, "staging.md");
    const heading = `## ${PAGE} · after-remarks`;
    const at = staging().lastIndexOf(heading) + heading.length;
    writeFileSync(file, `${staging().slice(0, at)} [LOCKED]${staging().slice(at)}`);

    const stats = graftAdditions(
      dir,
      [draft("New 1."), draft("New 2."), draft("Sibling.", { finding_ids: ["200"] })],
      noState(),
    );
    const bodies = sections().map((s) => s.body.join("\n"));
    assert.deepEqual(bodies, ["New 1.\n\nNew 2.", "Kept.", "Sibling."]);
    assert.deepEqual([stats.replaced, stats.inserted, stats.joined], [1, 1, 1]);
  });

  test("marks a draft whose section was reviewed and removed", () => {
    const state = noState();
    state.processedThreads["100"] = {
      emitted: [{ target_page: PAGE, section: "after-remarks", finding_ids: ["100"] }],
    };
    const stats = graftAdditions(dir, [draft("Again."), draft("More.")], state);
    assert.equal(stats.refined, 1);
    assert.match(sections()[0].marker, /^REFINED\?/);
    assert.deepEqual(sections()[0].body, ["Again.", "", "More."]);
  });
});
