# Tooling review: decisions and rules

A software-engineering review of the repository's own tooling (`tbdocs`, the gates, the
compiler harness, the book renderer, the smaller tools) asked about factoring and repetition,
and about sound design against hacks. Its findings are in
[REVIEW-TOOLING-fe9ce12b.md](REVIEW-TOOLING-fe9ce12b.md), with the evidence beside it in
[REVIEW-TOOLING-fe9ce12b/](REVIEW-TOOLING-fe9ce12b/README.md). Every phase of the plan that
addressed it has landed; git keeps each commit's account. This file keeps the owner's decisions
and what still binds later work.

## Decisions

Made on 2026-09-25, before the review started.

1. **`perf/` is a lab notebook, and nothing moves out of it.** It is not reviewed, linted
   or formatted. The book build loads one file from it at run time, `perf/detach-pages.js`;
   moving that file would break five lab scripts that load it from beside themselves, so it
   stays, and its header and `perf/README.md` say that the book build depends on it. Four
   superseded pdf-lib shims were deleted from `book/lib/` rather than moved: pdf-lib is pinned
   at its final release, so the comparisons they served are settled, and their measurements are
   in `perf/notes/08-pdf-lib.md`.
2. **Fix in place first.** Splitting a large module is a separate pass after the in-place
   work, taken only where the evidence says good practice calls for it.
3. **The before-and-after tree comparison is a committed tool** (`scripts/compare_trees.mjs`),
   because every `builder/` refactor needs it.
4. **A linter and a formatter run before every commit**, with a gate in `test.bat` and both CI
   workflows as the backstop. The pre-commit hook runs Biome and nothing else (owner); it does
   not run the dash check unless the owner asks.
5. **`impexp.py` and `impexp.mjs` both stay**: both are published for readers' convenience.
   **`build_fonts.py` stays**: a JavaScript port is blocked by harfbuzzjs
   ([WIP.Fonts.md](../WIP.Fonts.md)). **The standalone link checker stays, as a thin wrapper**:
   `scripts/check_links.mjs` keeps its command line and its own reading of a tree from disk, and
   calls the functions `builder/check.mjs` exports for everything else; `check_links_diff.mjs`
   then compares one implementation reading a tree two ways.
6. **A gate checks that both CI workflows run the same gates as the wrappers**, rather than
   generating the workflows and wrappers from one list.

Taken on the review's recommendations; the letters are the review's:

- **(a) One shared markdown module, in the top-level `lib/`**: markdown-it block regions, one
  tested inline-code splitter, and a frontmatter splitter on js-yaml 4. gray-matter, and the
  js-yaml 3 it bundles, are dropped.
- **(b) A parity gate for `impexp.mjs` and `impexp.py`**, run unconditionally in CI. Without
  Python, `test.bat` skips it, loudly (owner).
- **(c) Load-time checks in each pdf-lib shim, and an equivalence test against stock
  pdf-lib**, modelled on the axe patch and `check_axe_patch_equiv.mjs`.
- **(d) A composite CI action for the two workflows' shared steps.**
- **(e) Command lines** go through `scripts/lib/cli.mjs`, on `node:util` `parseArgs`, with
  `impexp.mjs`'s discipline: `--help` to stdout and exit 0, errors to stderr and exit 2, one
  table of exit codes per tool.
- **(g) The pinning policy is stated** (exact where the code patches a dependency or relies on
  its internals, caret otherwise); its text is in Builder.md's Dependencies.

## Rules that outlive the review

- **A new gate is registered in the commit that adds it**: in `test.bat` or `check.bat`, in the
  composite action, in Tools.md's list, and in WIP.md's gate table and wrapper bullet.
  `check_gate_lists.mjs` and `check_ci_workflows.mjs` catch a miss in the first three; WIP.md is
  checked by hand.
- **A commit that changes `package.json`** follows the pinning policy and updates Builder.md's
  Dependencies in the same commit. `npm install` and `npm uninstall` wait for the owner's
  confirmation, and so does any change to git configuration.
- **A move or a rename** updates every citation `git grep` finds, in published pages and the
  WIP files included.
- **A commit that changes a gate shows the gate still failing on its reintroduced defect.**
- **A refactor of `builder/` is judged by `compare_trees.mjs`**: the three trees must match
  byte for byte. Known differences are normalised, each for a stated reason, never excluded:
  the build's own timings in `assets/images/gantt.svg` and in the copy of that chart inlined
  into `Documentation/Development/BuildInfo.html`, and the commit and date on the PDF title
  page, which differ only when the two sides are different commits.
- **`compare_trees.mjs` cannot see a dependency change**, because both its worktrees resolve
  packages from this checkout's one `node_modules`. For a dependency change, run it with
  `--keep` before, copy `.compare-trees/before/.compare-out` aside, run it again after, and
  compare the two `before` builds with the same three normalisers; they must agree.
- **`npm ls` can report a version that is not installed**: `node_modules/.package-lock.json`
  can be rewritten (by e.g. `npm audit fix --dry-run`) while the packages on disk stay old, and
  npm trusts that file when it is newer than every package folder. Read each package's own
  `package.json`.
- **A throwing `after` hook does not fail a `node --test` file** on Node 24.13.0 (it marks the
  suite failed but leaves `fail 0`, and the file exits 0, even when the hook sets
  `process.exitCode = 1`). Do not rely on an `after` hook to fail a lane.
- **Harness runs** (`examples.bat`, `addin-test.bat`, `tbbuild`, `tbrun`, `census_attributes`,
  `build_package_api`, `gen_attribute_probes`, `check_tb_registry`) go one at a time, never two
  at once.
- **A commit message is one line**, under 80 characters, no trailers (see WIP.md for the
  repository's rule).
- **A change to CI** says what CI must show, and waits for the owner's push to show it. A
  dispatch of `checks.yml` on `origin` tests a workflow change; a dispatch of the deploy
  workflow publishes a GitHub release, so it is not a test.

## Baseline survey

`scripts/survey_tooling.mjs` (a token-level clone detector, windows of 60 tokens, and an import
graph over the first-party JavaScript files) measures the tooling by hand; it is not a gate.
`--summary` prints the first six rows; `--root <dir>` measures another checkout, such as a
worktree at the baseline commit `fe9ce12b`, which does not contain the script.

| Measure | At `fe9ce12b` | After, at `532dd269` |
|---|---|---|
| clone regions of 60+ tokens | 680, of which 318 do not involve `perf/` | 1,759, of which 1,510 do not involve `perf/` |
| top-level function names defined in two or more files | 77, of which 57 outside `perf/` | 101, of which 81 outside `perf/` |
| command-line tools outside `perf/` that read `process.argv` | 32, none using `parseArgs` | 57, of which 46 parse through `lib/cli.mjs` |
| packages imported but not declared | 2 | 0 |

The clone count rose because of what was added after the baseline (search experiments, the
gates' probe tables), not because code was copied: among files present at both commits, the
non-lab clones fell from 262 regions to 177.

## Left open at the review's end

Each was left at the owner's choice; not re-checked since.

- Nothing checks that a pdf-lib shim's `checkTargets` table covers what the shim patches: the
  gate's `PATCHES` lists the members each shim patches and nothing compares that with the
  table. Each shim could export its table for the gate to compare.
- A failed self-test probe exits 1 in `check_gate_lists` but 2 in `check_ci_workflows` and
  `check_regex_safety`.
- A crash in a `check_regex_safety --shard` worker exits 1; the parent reports a failed shard
  and exits 2, so no user sees the 1.
