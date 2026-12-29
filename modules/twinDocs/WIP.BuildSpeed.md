# The build's speed --- Working Notes

What a session needs before it makes `tbdocs` faster: the rules, how to measure, and the
work that is open. What was done, and why each piece of the pipeline is built as it is, is in
[WIP.Build.md](WIP.Build.md#the-pipeline) and [WIP.Search.md](WIP.Search.md) (*The pre-built
index*). History is in git.

Paths are from the engine's folder, but for those of the twinBASIC documentation, the site these notes
mean by "this site": a path in the text that starts with `docs/`, `eval/`, `plugins/`, `indexer/` or
`add-in/` is that site's.

The owner's standard for this work: "Our build's performance was achieved by relentlessly
slicing every 0.1s off until it was perfect. So a 0.1s win is just fine in my book."

## Rules

- **Measure before and after, in the same session, more than once.** The dev box is rarely
  quiet: one-off builds of one commit range over a second, and a `git` process alone takes
  0.15 to 1.0 s. Compare the base checkout with the branch in alternating runs, read each run's
  chart, and report ranges, never one total.
- **Measure each kind of build**, because a change that helps one often does nothing for
  another: a one-off build on every CPU, one on four (`start /affinity F`, the nearest thing to
  a CI runner), and rebuilds on one pool as `--serve` runs them. Say which were not measured;
  CI never is until the owner pushes.
- **Look for a gap before optimising a bar.** The gains came mostly from a task waiting for
  something it did not need, a lane held by a wait, or the main thread claiming a long task just
  before a critical one became ready. Read which task ran in a gap from the build's timing line:
  the chart does not draw every main-thread task (`linkJoin`), and a `submit`'s time is the
  paler stretch after its bar, not in `<task>=`.
- **A task's time in a build is not its own work while the lanes boot.** Measure a function
  alone first, then in the build, and report both.
- **The output must not change unless it is meant to.** `node scripts/compare_trees.mjs` after
  every change to `builder/` or `lib/`; then `build.bat`, `check.bat`, `test.bat` and lint. A
  rewrite of an inner loop is compared with the old code over every page first (import both
  checkouts' modules in one script).
- **No task starts a thread**, and a new lane task or main-thread task needs its entry in
  `GANTT_SECTION` (`builder/gantt.mjs`), or the build fails after writing the trees
  ([WIP.Build.md](WIP.Build.md#no-task-starts-a-thread)).
- **A task that only waits does not belong on a lane**, and a main-thread task must not await a
  process: start it, keep the promise, and await it in the task that needs the answer
  ([WIP.Build.md](WIP.Build.md#git-is-started-by-the-main-thread-and-awaited-where-it-is-needed)).
- **Separate commits for code and for docs**, and the developer pages
  (`docs/Documentation/Builder.md`, `Pipeline-Stages.md`, `Extending.md`) are updated with the
  task graph.

## How to measure

`node scripts/build_speed.mjs` ([Tools-Build](docs/Documentation/Tools-Build.md#build-speed))
measures: `bench` and `serve` per tree, `times` and `png` on kept charts, `profile` by function,
`part` for one part of the build alone on one thread. It is outside every gate and CI. A
measuring run is a `timing` job: `node scripts/drover_one.mjs --timing -- node
scripts/build_speed.mjs bench ...`.

A base to compare with is the main checkout while the branch is ahead of it, or a detached
worktree of the commit with a `node_modules` junction. `part --tree <dir>` runs that tree's
modules, so a rewrite is timed against the old code by naming each checkout in turn.

**A new part goes into `scripts/build-speed/parts.mjs`** when a function is timed alone for the
second time; a one-off comparison of two checkouts' output over every page is a script in the
session's scratchpad.

What goes wrong when measuring:

- A build's timing line gives a lane task's duration as the main thread saw it; its bar in the
  chart is the lane's own.
- A profile inflates code that runs once and cannot tell one caller of a shared function from
  another: for a task's parts, marks printed to stderr are better.
- From Git Bash, `cmd //c "start \"\" /affinity F ..."` fails on quoting: run the four-CPU
  builds from PowerShell. `& .\test.bat` from PowerShell works; `cmd /c test.bat` does not.
- Never pipe a build into `Select-Object -First N`: it ends the process.
- `bench.ps1` copies the chart even when the build failed, so check each run's exit code.
- Two CI runners differ by a quarter in speed: compare a task's time with render's own length
  before believing a gain there.

## Where the time is

After render the critical path is `indexAdd:i` -> `indexMerge` -> `indexTerms` -> `searchIndex`
-> the late deflate -> `offlineArchive` -> `addinProject` -> `checkReport`, mostly on the main
thread while the lanes have little to do. The figures below are of the runs named (dev box, 16
logical CPUs); measure again before believing an order.

## Open work

None of these is started.

### Render takes twice the lane time on 16 lanes that it does on 4

About 70 lane-seconds against 34. It is the largest block of the build and nobody has looked
into why. Candidates: the sixteen are hyperthreads of eight cores, the garbage collector,
memory traffic, or the file writes in `flush` (three trees, and a markdown copy of each page).
First measurements: a build with eight lanes, and one whose flushes write nothing.

### The stylesheets are compiled in every build

`scssSource:0`, the light stylesheet (0.8 to 1.2 s), and `scssSource:1`, the dark one (0.9 to 2.4 s), each hold a lane that then starts
Shiki and joins the render late (about 0.7 s late on CI). In a serve rebuild they still held two
lanes until about 2 s in one run.

- A serve rebuild in which no `.scss` file changed could keep the previous result.
- A one-off build could take it from a cache on disk keyed by the sources' hash and the
  compiler's version. A larger decision: the build has no cache today.
- Not compiling later (the lanes render first): it moves the CPU and removes none; on four CPUs
  the lanes are idle only after `archivePlan`, which needs the stylesheet written.

### The main thread runs long tasks just before `searchIndex`

On sixteen CPUs `archivePlan` (0.1 to 0.25 s) and `linkJoin` (0.33 to 0.40 s) were claimed
between `indexTerms` and `searchIndex` (measured before 2026-12-27, when `archivePlan` moved ahead
of the index, below), which started 0.13 and 0.54 s late. The main thread
never interrupts a task, and claims ready tasks in declaration order. It does not arise on four
CPUs or in a serve build.

- Ways: let the scheduler prefer a main-thread task on the critical path; or reorder; or
  shorten the tasks. `F_RUN_WHEN_IDLE` exists for lane tasks only (`warmInit`).
- `linkJoin`: `checkChunk` over the redirect stubs and `nav.html` is about 0.2 s of htmlparser2
  on the main thread, a piece for the lanes (`fanOut`); `checkSearch` needs only the entries'
  URLs, which `searchEntries` has without parsing `search-data.json`.
- `bookPayload` (0.25 to 0.44 s): `packShared` makes JSON of every page's `renderedContent`;
  the render lanes hold that content and could pack it as they pack the search entries.
- `archivePlan`: done, 2026-12-27. It takes the files `flushJoin` and `scss` report writing, with
  their sizes, and walks no tree; it is declared before the index's tasks, and `indexSlices` waits
  for it, so the lanes deflate the pages first. `bookPayload` and `typesetPlan` are declared there
  too: the book is the build's longest work ([WIP.Build.md](WIP.Build.md#the-help-archive)).

### The index's main-thread end

- `indexTerms` (`invertedIndexJson`, 0.35 to 0.65 s) while the lanes idle. The merged postings
  are strings on the main thread, so a lane cannot build the JSON without a transfer that costs
  what the building does. What would work: each `indexAdd:i` writes its posting fragments
  (ASCII) into a SharedArrayBuffer, `indexMerge` numbers the terms only, and term-range tasks on
  the lanes build the JSON as bytes. Gain at most 0.4 s.
- `searchIndex` (0.35 to 0.45 s: escaping, `JSON.stringify(docs)`, `Buffer.byteLength` for a
  statistic, two 55 MB writes). The entries are packed as bytes already, so the `docs` part
  could be assembled from them as `search-data.json` is, and the file written as Buffers.
- **A faster replacement for lunr's `Builder.add`**, most of the index's CPU (4.5 to 5 s on one
  thread): of 3.9 s profiled, `Builder.add`'s own bookkeeping 1.6 s (a `Token` used as an object
  key becomes a string at every lookup; every posting is an `Object.create(null)`), the
  postings' JSON 1.2 s, tokenizing and stemming 0.84 s. A builder of our own with Maps and
  arrays could be two or three times faster. The test compares bytes with lunr's for any slice
  count, so the safety net exists. Keep lunr for the vectors and replace only `add` and the
  postings' JSON first.
- `deriveSymbolIndex` (about 45 ms after render): `placeOwnPages` goes through every page of a
  folder for every type and calls `cleanName` each time. The stem twins (about 20 ms) could run
  on a lane while the main thread settles the entries.
- About 0.2 s of idle lanes between the last render chunk and the first `indexAdd:i`
  (`symbolPlace`, `searchEntries`, `indexSlices`).

### The book

Profiled on 2026-12-27: a build under `node --cpu-prof` writes a profile for every lane as
well as the main thread, and a lane's book work is found under its entry points
(`assembleBook`, `bakePictures`, `setPiece`, `joinVolume`; `typesetPiece` loses its frame at
`setPiece`'s first `await`). V8 samples by the clock, so on a loaded machine a profile's times
are stretched: read them as shares.

Done the same day, 3 runs each against staging as a `timing` job (`drover_one --timing`):

- A picture's font key (`#font`, `picture.mjs`) is hashed once per face of a picture, not per
  text: the SHA-1 of the base64 font data was a quarter of the pieces' time and 8% of the
  bakes'. On every CPU the pieces' lane time fell from 93 to 108 s to 70 to 77 s, and the
  bakes' from 64 to 74 s to 57 to 65.
- `indexVectors:i` and `archiveLateDeflate:i` are of priority 5, above the book's pieces (3)
  and joins (4). A vectors task is pinned to its lane, and behind a piece there it held up
  `searchIndex` 8.8 s in a loaded run on 16 CPUs, and every time on four; the late deflate
  then waited behind the pieces as well. `checkReport` waits for both, `bookChart` for
  `checkReport`, and the last volume's `pieceChart` and join for `bookChart`. On four CPUs
  `searchIndex`'s end to `bookChart` went from 1.1 to 8.6 s to 2.0 to 3.3; what is left is
  lanes busy with pieces already started, which nothing preempts.
- Builds: every CPU 25.1 to 28.0 s against 26.1 to 30.5; four CPUs 35.1 to 42.0 against 36.2 to
  41.9, too noisy to read (one run's render alone ended 3.6 s late). CI not measured.
- The bakes are fanned out by `bookPayload`, after `bookAssemble`, and take their pictures from
  a shared buffer the assembly's lane writes (`bakeShare`). They were fanned out by
  `typesetPlan`, on the main thread after the assembly, and both it and `bookAssemble`'s
  `submit` waited for whatever the main thread was in: `indexTerms` held the bakes 0.33 s and
  0.09 s in two runs, and can hold them for all of its 0.35 to 0.8 s. In the first build after
  the change the bakes started 0.01 s after the assembly, 0.43 s before `indexTerms` ended.
- The plain pieces are fanned out heaviest first, and `pieceChart` is of priority 4. At one
  priority a lane takes the task fanned out first, so every lane that came free took a plain
  piece before `pieceChart`, which started 2.7 to 4.6 s after `bookBake` on 16 lanes and then
  held up its volume's join, the build's last task. Now it starts with `bookBake`, but beside 15
  other pieces it takes 7.5 s where it took 5 near the end, so `pieceChart` then `join4` still
  ends the build. `bookBake` to the end, 3 runs each against staging: every CPU 10.32 to 11.80 s
  against 10.39 to 14.37; four CPUs 11.83 to 14.24 against 12.98 to 15.07. CI not measured.
- The Build Info page is a chapter of its own in `_book.yml` (cut from Documentation Development
  with `except:`), and `bookChunks` always begins a piece at the divider before the chart, so
  `pieceChart` is that page alone, 0.09 of a weight of 2 (it was the whole developer chapter,
  5 to 8 s on 16 lanes, then `join4`). The book gains a silent divider and Build Info begins a
  page: volume 4 is two pages longer. Every CPU 23.39 to 24.90 s against 25.07 to 25.50, all four
  joins starting together; four CPUs, seven runs each, 33.29 to 35.26 against 34.72 to 38.16
  leaving out one run on each side whose render ended 2 s late. CI not measured.
- The bakes take the pictures one at a time from a counter in `bakeShare`, largest file first,
  and end within 0.2 s of each other (they were cut into groups by file size, which took 3.5 to
  11.0 s on 16 lanes). No measure of a picture's work came close: timed alone, 563 pictures
  12.3 s on one thread, the slowest 0.29 s, and the best fit of blur area, text and pixels was
  4% off ideal on 16 lanes where pulling is within a millisecond of it. Tried before the Build
  Info piece, it made the build 2 s slower on 16 lanes: the bakes ended before `bookChart`, every
  lane took a plain piece, the whole developer chapter's `pieceChart` waited for the first to
  end, and with every lane busy it and `join4` ran slower; it also left `writePdf` and
  `checkBook` waiting for a lane, hence their priority 5. On top of it, 3 runs each: every CPU
  24.77 to 25.97 s against 26.34 to 26.86, the last bake ending 1 s sooner; four CPUs 46.18 to
  47.48 against 44.52 to 46.51 on a loaded machine, where the bakes already ended nearly
  together and their last end did not move. CI not measured.

Open:
- **zlib's cost for a small stream is mostly its setup.** `putStream` deflates each stream with
  its own `deflateSync`, whose context is made and freed each time (`_close`,
  `createUnsafeBuffer`): in the pieces as much as the deflating, and in a join half its time,
  mostly the furniture stream `addToPage` writes on every page. A smaller window and memory
  level for a small stream would change the PDFs' bytes: the owner's call.
- **On 16 lanes the pieces take five to seven times the lane time they take on four** (70 to
  108 s against 12 to 17), more than render's two (above). Not looked into.
- The pieces' other costs, for when they are next: zlib 26%, the text's lines and shaping about
  20%, `readBook` about 5%. The joins': zlib 54%, `build` 17%, `#writeStructure` 11%.
  `bookAssemble` is 2.4 s on one lane (`bookChapterTransform`, `replaceOutsideCode`,
  `collapseWhitespace`), and `bookPayload`'s `packShared` 0.8 s on the main thread.

### Smaller things

- `markdownInit`'s two cold block parses (`deriveCounts`, `checkPlaceholders`): 50 to 70 ms in a
  build, about 10 ms alone and warm
  ([WIP.Build.md](WIP.Build.md#what-markdowninit-is-made-of)).
- On four CPUs `dispatch` waits a few hundredths of a second for `dot` in some runs.
- Start the late deflate from memory while `searchIndex` writes its files (about 0.2 s; it would
  tie the archive to the index's task); deflate the part of `search-index.js` that is known
  early during the adds (about 0.2 s, much wiring).

## Considered and not done

- **Adding the search entries during render** (owner asked twice). An entry has its final form
  only after every page is rendered, and on four CPUs every lane is busy through render, so the
  index's CPU would lengthen render by what it took off the tail. How it could be done if ever
  wanted is in WIP.Search.md.
- **`prepDest`** is on no critical path; it is long in a cold serve build only because it wipes
  the previous tree (owner: no action).

## Owner's decisions

- A 0.1 s gain is worth a slice.
- The source tree is read in four pieces from eight logical CPUs on, in two below.
- Orange in the Gantt chart is for write tasks; indexing has its own colour.
- A file the help archive deflates in pieces is at level 6 (2026-11-18).
