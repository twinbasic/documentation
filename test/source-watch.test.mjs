// Unit tests for builder/source-watch.mjs, by which `serve` hears of an edit: what it
// reports of a small tree in a temporary folder, and that nothing written to an output
// tree reaches it, since a rebuild's own writes once hid the author's. No build, no
// server, no browser.
//
//     node --test test/source-watch.test.mjs

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { watchSources } from "../builder/source-watch.mjs";

describe("watchSources", () => {
  const root = mkdtempSync(path.join(tmpdir(), "tb-watch-"));
  const at = (rel) => path.join(root, rel);
  const ac = new AbortController();
  let seen = [];
  let watching;

  const until = async (what, holds) => {
    for (let i = 0; i < 200; i++) {
      if (holds()) return;
      await sleep(25);
    }
    assert.fail(`${what}; seen: ${JSON.stringify(seen.slice(0, 20))}`);
  };
  const reports = (rel) => until(`${rel} was not reported`, () => seen.includes(path.normalize(rel)));

  before(async () => {
    for (const dir of ["Reference/Core", "_sass/custom", "_serve"]) mkdirSync(at(dir), { recursive: true });
    writeFileSync(at("index.md"), "a");
    writeFileSync(at("_sass/custom/custom.scss"), "a");
    watching = watchSources(root, {
      signal: ac.signal,
      onChange: (name) => seen.push(name),
      ignored: (name) => name.startsWith("_serve"),
    });
    await sleep(200);
  });
  beforeEach(async () => {
    // What the test before it did is reported before this one starts.
    await sleep(100);
    seen = [];
  });
  after(async () => {
    ac.abort();
    await watching;
    rmSync(root, { recursive: true, force: true });
  });

  test("a file in the root and one deep in a folder are reported, relative to the root", async () => {
    writeFileSync(at("index.md"), "b");
    writeFileSync(at("Reference/Core/Dim.md"), "b");
    await reports("index.md");
    await reports("Reference/Core/Dim.md");
  });

  test("an edit is reported while an output tree is written, and none of that tree's files is", async () => {
    // With no pause for the events to be read, the root's watch loses names on Windows:
    // each file here also changes the entry of _serve in the root.
    for (let i = 0; i < 300; i++) {
      writeFileSync(at(`_serve/a-page-with-a-long-name-${i}.html`), "x");
      if (i === 150) {
        writeFileSync(at("_sass/custom/custom.scss"), "b");
        writeFileSync(at("index.md"), "c");
      }
    }
    await reports("_sass/custom/custom.scss");
    await reports("index.md");
    await sleep(100);
    assert.deepEqual(
      seen.filter((name) => name === null || name.startsWith("_serve")),
      [],
    );
  });

  test("a folder made later is watched, and one that is deleted and made again", async () => {
    mkdirSync(at("New"));
    await reports("New");
    writeFileSync(at("New/a.md"), "a");
    await reports("New/a.md");

    seen = [];
    rmSync(at("New"), { recursive: true });
    await reports("New");
    await sleep(100);
    seen = [];
    mkdirSync(at("New"));
    await reports("New");
    writeFileSync(at("New/b.md"), "b");
    await reports("New/b.md");
  });
});
