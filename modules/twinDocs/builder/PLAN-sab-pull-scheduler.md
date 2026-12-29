# SAB-based worker-pull scheduler

The build's scheduler. Workers resolve dependencies themselves through SharedArrayBuffer
atomics and claim the next task as soon as they finish one, with no main-thread round trip for
worker-to-worker transitions. It replaced the push-based scheduler
([PLAN-scheduler.md](PLAN-scheduler.md), kept for its reasoning), in which the main thread
decided what was ready and dispatched to workers.

This file is maintained as a reference, not a design record: it describes the code as it is, and
its worked examples are corrected when the code moves. Constants (`MAX_TASKS`, `MAX_EDGES`,
`MAX_LANES`, the handler ids) live in `builder/sab-scheduler.mjs` and change; read them there.
Task names are the pipeline's current ones.

## Problem

The push scheduler ran on the main thread. While a `runOnMain` task's `execute()` ran (e.g.
`discover`, ~135 ms), the event loop was blocked: worker completion messages queued and no new
task was dispatched. On a 16-core machine the idle time across threads summed to ~1 s, against
a build under 2 s; it was worse on CI (4 threads), where fewer workers share the same blocking
windows.

## Solution

The mutable scheduling state (dependency counts, task status) lives in a SharedArrayBuffer
visible to every thread. Workers update dep counts and claim ready tasks with `Atomics`. The
main thread takes part only for `runOnMain` tasks and for merging outputs into `SharedState`.

Task flags:

1. **`on_demand`**: a seed task (no prerequisites) not started at build start. It is triggered
   only when a dependent task would otherwise be ready to run. Worker or main-thread tasks.
2. **`unique_per_worker`**: a done flag per worker lane instead of one global flag; from worker
   W's side the task is done iff lane W's instance ran. Worker tasks only.
3. **`pin_to_predecessor`**: the task must run on the lane that ran a named predecessor.
4. **`run_when_idle`**: a worker with nothing claimable runs it speculatively before it sleeps.
   Distinct from `on_demand` (triggered by a dependent): this is triggered by idleness.
5. **`survives_reset`**: see [Phase 16](#phase-16-persistent-pool-and-survives_reset).

`warmInit` (Shiki highlighter start-up) is declared as an explicit task with `on_demand`,
`unique_per_worker` and `run_when_idle`; render chunks list it, through `renderEnvInit`, as a
per-worker dependency. There is no warm/cold idle queue, no `warmup()` call and no
`deferHighlighter` flag.

## SAB memory layout

One SharedArrayBuffer allocated by the main thread before the build starts. Every array is
Int32 for `Atomics`.

```
Status values:  NOT_READY = 0, READY = 1, CLAIMED = 2, DONE = 3, FAILED = 4
Flag bits:      F_ON_DEMAND = 1, F_UNIQUE_PER_WORKER = 2, F_RUN_ON_MAIN = 4,
                F_PIN_TO_PRED = 8, F_RUN_WHEN_IDLE = 16

taskCount                    [1]   registered tasks (atomic)
depCount      [MAX_TASKS]          remaining normal predecessors
status        [MAX_TASKS]
flags         [MAX_TASKS]
succOffset / succCount [MAX_TASKS], succList [MAX_EDGES]   successor adjacency list
affinityLane  [MAX_TASKS]          -1 = any worker, else pinned to this lane
pinnedTo      [MAX_TASKS]          -1 = none, else the predecessor whose lane to inherit
completedOnLane [MAX_TASKS]        lane that completed the task (-1 = not done / on main)
perWorkerDone [MAX_TASKS * MAX_LANES]   for unique_per_worker tasks
edgeCount, notify, firstReady, buildDone   [1] each
handlerIdx    [MAX_TASKS]          handler id; -1 = unassigned
perWorkerDep, expectedDep [MAX_TASKS * 2]   up to two each; -1 = none
idlePriority, priority [MAX_TASKS]
payloadOffset, payloadLength [MAX_TASKS]    byte range in the payload SAB; 0 = no payload
```

`notify` is a generation counter for worker wake-up; `firstReady` is a low-water mark (all tasks
below it are DONE); `buildDone` is 0 running, 1 done, 2 error (workers check it and exit).

**Every array that identifies a task or its metadata is pre-filled to `-1` over the whole
array, not only for static slots.** A `SharedArrayBuffer` is zero-initialised, so a dynamic
slot's `affinityLane` of 0 made `scanAndClaim` treat every dynamic task as pinned to lane 0:
only `w0` claimed work, the other workers idled through the whole render fan-out, and the build
still "succeeded" (about 4 s instead of ~250 ms on the render bar). This covers `affinityLane`,
`pinnedTo`, `completedOnLane`, `handlerIdx`, `perWorkerDep` and `expectedDep`.

### Task ids and metadata

The SAB uses integer indices; a name-to-index map (`idMapping`) is built at start-up for static
tasks and extended by `dispatch` for dynamic ones. Static tasks get indices `0..S-1` in
definition order; the rest of `MAX_TASKS` is a blank pool of dynamic slots.

Per-task metadata is in the SAB, not in a JS array sent to workers: `writeTaskMeta` /
`readTaskMeta` encapsulate the layout, so call sites never touch raw offsets.
`allocSchedulerSAB` writes static tasks' metadata (skipping `runOnMain` tasks, which workers
never claim); `dispatch.submit()` writes dynamic tasks'; workers read it after `scanAndClaim`
returns an index. Handlers are named by integer id (`HANDLERS` in `sab-scheduler.mjs`, resolved
from `def.handler ?? name`), and each worker builds the reverse table.

Workers also receive, in an init message once per build: the build context `ctx`
(`{ srcRoot, destRoot, opts, workerCount }`, small and immutable within a build), the
scheduling SAB, and the id mapping. **`ctx.opts` must not carry the `WorkerPool`** (its live
`Worker` handles cannot be structured-cloned): `runBuild` destructures `pool` out before building
`ctx`. In serve mode each rebuild sends a fresh init message with a new SAB and `ctx`; workers
switch to it, reset their per-build state (`_payloadSAB`, `_sharedSAB`, `_renderEnv`,
`_pendingFlush`) and re-enter the pull loop.

## Task definition format

```js
warmInit: {
  expected: [],
  on_demand: true, unique_per_worker: true, run_when_idle: true, survives_reset: true,
  handler: "warmInit",
  // no submit: unique_per_worker tasks do not take part in the normal dependency graph
},
renderEnvInit: {
  expected: ["dispatch"],         // precondition, not a counted dependency
  perWorkerDeps: ["warmInit"],
  on_demand: true, unique_per_worker: true,
  handler: "renderEnvInit",
},
someTask: { expected: ["priorTask"], pin_to_predecessor: "priorTask", handler: "someHandler" },
```

### `submit()` split

`submit()` does two things: (a) signal dependency completion, which moved to the SAB (the
completing thread atomically decrements successor dep counts through the adjacency list); and
(b) mutate `SharedState`, which stays in `submit()` on the main thread. Worker tasks
fire-and-forget their output with `postMessage`; the main thread runs `submit()` when it
processes the message. Main-thread tasks run `submit()` inline after `execute()`.

The worker posts its output message BEFORE it decrements successor dep counts. That keeps the
window below narrow. **It does not order the state, and reading it that way is the most
expensive mistake this document records.** The main thread reads dep counts straight out of
shared memory and does not have to drain its message queue first. Per-port FIFO orders only one
worker's own messages; it says nothing about the other workers feeding the same barrier. So a
`runOnMain` successor can become claimable while merge messages are still queued and their
`submit()` calls have not run. `_scheduleMainScan`'s `setImmediate` gives those messages a turn
to drain, which improves the odds; it is not a guarantee, and the code does not treat it as one.

What closes the window is `_claimMainTask`: it releases a freshly claimed task back to READY
whenever `_assembleInputs` finds a name in `def.expected` missing from the results map, and a
result lands in that map immediately before its `submit()` runs. A barrier therefore needs its
`expected` list as well as its dep count: see
[A dep count of zero does not mean the submits have run](#a-dep-count-of-zero-does-not-mean-the-submits-have-run).

For worker-to-worker chains (render:i to flush:i, pinned to one lane) the dep-count update
happens in the SAB with no main-thread involvement; the merge message does not gate the next
worker task because downstream workers do not read `SharedState`. `renderJoin` is not that
shape: it runs on the main thread, which is why its `expected` list carries weight.

## Worker pull loop

Each worker runs a persistent loop after receiving the SAB and init message:

```
loop:
  if buildDone !== 0: return
  taskIdx = scanAndClaim(views, myLane)
  if taskIdx === -1:
    idleTask = findIdleTask(views, myLane)            // run_when_idle, see Phase 9
    if idleTask !== -1: run it; mark perWorkerDone; post result; continue
    gen = load(notify); retry scanAndClaim            // double-check after reading gen
    if still -1: Atomics.wait(notify, 0, gen, 50); continue   // 50 ms fallback
  for each perWorkerDep D (and D's own perWorkerDeps and preconditions, recursively):
    if perWorkerDone[D][myLane] === 0:
      on_demand worker dep: release taskIdx to READY, bump+notify, run D here,
                            mark perWorkerDone, continue          // may reclaim taskIdx
      on_demand main dep:   set D READY, post { triggerMainTask }, release taskIdx,
                            look for other work, else Atomics.wait on D's status slot
      unique_per_worker, not on_demand: release taskIdx, spin-wait for perWorkerDone
  run handlers[handlerIdx](payload); post { done, output, timing }; onTaskDone(...)
```

**`scanAndClaim`** picks the best READY task, not the first:

```
loop:
  best = -1; bestPri = -1
  for i in firstReady .. taskCount-1:
    skip unless status READY, not F_RUN_ON_MAIN, and affinityLane is -1 or myLane
    if priority[i] > bestPri: best = i
  if best === -1: return -1
  if compareExchange(status, best, READY, CLAIMED) === READY: return best    // else rescan
```

**`onTaskDone`** stores DONE, records `completedOnLane`, advances `firstReady`, then for each
successor (skipping `unique_per_worker` ones, which are not counted): decrements `depCount`;
at zero, copies the pin lane into `affinityLane` if the successor is pinned, sets READY, and
counts it as a main wake-up (`F_RUN_ON_MAIN`) or a worker wake-up. It then bumps `notify` and
wakes that many workers, and posts `{ mainTaskReady }` if a main task became ready.

**`advanceFirstReady`** moves the monotonic low-water mark past consecutive DONE tasks when the
completed task is at the frontier; the CAS may lose to another thread, which is harmless. It
avoids re-checking the early spine tasks during the render fan-out and the write phase.

**Anti-thundering-herd for on-demand main-thread deps.** A worker that finds one unsatisfied
releases its own task, looks for other non-dependent work (one cheap scan), and otherwise waits
on the dep's status slot instead of cycling claim-release on render chunks while the main thread
runs the dep; completion wakes all waiters.

## Main thread protocol

The main thread is event-loop driven; it never spins or uses `Atomics.wait`.

- **Results map.** `Map<taskIndex, output>` holds every task's output, from worker `{ done }`
  messages and from inline main-thread tasks. A main-thread task's `inputs` object is assembled
  from it by predecessor name. Worker tasks never read it: they get their inputs from the SAB
  payload or from `ctx`.
- **Message handler.** `{ done, output }` stores the output and runs `submit()`;
  `{ mainTaskReady }` and `{ triggerMainTask }` call `scheduleMainScan()` (coalesced
  `setImmediate`); `{ taskFailed }` aborts.
- **`mainScan()`** scans for READY + `F_RUN_ON_MAIN` tasks, claims one by CAS, runs any
  unsatisfied on-demand main dep inline first, assembles inputs, runs `execute()`, `submit()`,
  `onTaskDone(…, -1)`, and re-schedules a scan.
- **Draining.** `setImmediate` lets messages already delivered in the turn be processed first.
  That is a scheduling courtesy, not an ordering guarantee (above). Messages that arrive while a
  `runOnMain` `execute()` runs queue until it yields: the irreducible cost of main-thread tasks;
  worker-to-worker transitions no longer pay it.

## Dynamic task registration (dispatch)

`dispatch` (main thread) is the one orchestration point; all render- and flush-specific
knowledge lives in its `submit()`, and the scheduler sees only generic dynamic tasks. The
primitives in `sab-scheduler.mjs`:

- `allocDynamicSlots(views, idMapping, count)`: reserves contiguous slots from the pool and
  bumps `taskCount`; writes no metadata or edges.
- `writeTaskMeta`: handler id, per-worker deps, preconditions, priorities.
- `wireDynamicEdges(views, edges)`: appends successor edges (`{ from, to: [...] }`) for tasks
  with no prior successors. `appendDynamicSuccessors` extends a task that already has static
  successors by relocating its old ones to the end of `succList` (the old slots become dead
  space), preserving the contiguous-range invariant; it is how `prepPageDirs` gains
  `flush:0..N-1` beside its static `writeAssets`.
- `setDepCount`, `activateDynamicTasks(views, base, count)` (READY only for tasks whose
  `depCount` is 0; the others are activated by `onTaskDone`), and
  `packPayloads(views, base, payloads)` (JSON-serialises each payload into one SAB and writes
  `payloadOffset` / `payloadLength` by task index).

`wireDynamicEdges` and `setDepCount` run before `activateDynamicTasks`, so no render task can
complete before its successor edges and the join dep counts exist.

### A dep count of zero does not mean the submits have run

**This is the easiest invariant in the scheduler to miss.** It removed about six pages from the
search index on roughly one build in three, silently, for as long as `renderJoin` existed.

A worker finishes a chunk and does two things, in this order: it `postMessage`s its result to
the main thread, then it decrements its successors' SAB dep counts. The main thread reads those
dep counts *directly out of shared memory*; it does not have to drain its message queue first.
So there is a window in which a barrier's dep count is zero while one or more result messages
are still queued, and the `submit()` calls that fold those results into `scheduler.state` have
not run. Anything a barrier's dependents read out of `scheduler.state` is therefore **not**
guaranteed to be there when the barrier fires. The SAB count orders the *work*; it does not
order the *state*.

The one thing that closes the window is `_claimMainTask`'s input check: it calls
`_assembleInputs(def)` and releases the task back to READY if any name in `def.expected` is
missing from the results map, and a result only lands in that map in `_onWorkerDone`,
immediately before `submit()`. So:

> **A dynamic barrier must list every chunk task in its `expected`, even when its `execute()`
> ignores the inputs.** Setting the SAB dep count is necessary and not sufficient.

Both halves go through one helper, `registerBarrier` in [tbdocs.mjs](tbdocs.mjs), which
`dispatch.submit` calls once per barrier. Pairing them in a single call is the point: the dep
count cannot be written without the `expected` list, because writing one without the other is
the bug.

```js
function registerBarrier(scheduler, views, join, joinIdx, prefix, n) {
  const def = scheduler.tasks.get(join);
  if (!def) throw new Error(`registerBarrier: no task def for '${join}'`);
  const expected = [];
  for (let i = 0; i < n; i++) expected.push(`${prefix}:${i}`);
  scheduler.tasks.set(join, { ...def, expected });   // clone, never mutate -- see below
  setDepCount(views, joinIdx, n);
}

// in dispatch.submit, after the per-chunk render:i / flush:i defs are registered:
registerBarrier(scheduler, views, "renderJoin", renderJoinIdx, "render", N);
registerBarrier(scheduler, views, "flushJoin",  flushJoinIdx,  "flush",  N);
```

**Replace the Map entry with a clone. Never rewrite `expected` on the def in place**: that is
the one rule, and there is no second form in the source. `scheduler.tasks` is
`new Map(Object.entries(TASKS))`, so the Map's `flushJoin` entry *is* `TASKS.flushJoin`, the
same object. Writing `expected = ["flush:0", ...]` onto it writes back into the module-level
`TASKS`; in serve mode the next rebuild hands that same `TASKS` to `allocSchedulerSAB`, which
walks `expected`, cannot resolve `"flush:0"`, and throws (found when Phase 16 made rebuilds
share the table).

`flushJoin` had an `expected` list from the start, because its `execute()` sums the per-chunk
write stats and so visibly needs the inputs. `renderJoin`'s `execute()` returns `{}` and reads
nothing from its inputs, which is exactly why the omission looked harmless and went unnoticed.

**The second half of the bug is what made it silent.** `render:i.submit()` fills
`scheduler.state.searchChunks[i]`, an array created as `new Array(N)` (holes, not `undefined`),
and `writeSearchDataFromChunks` flattens it. `Array.prototype.flat()` **skips holes without a
word**, so a late chunk did not throw, or log, or produce an `undefined` that something
downstream would choke on; it quietly removed that chunk's pages from `search-data.json`. Two
independent quiet failures composed into one invisible one.

So when adding a fan-out:

- give the barrier an `expected` list covering every chunk task;
- never store a per-chunk result in a sparse array that something later flattens: index into a
  pre-filled array, `push`, or assert completeness at the consumer.

### Where the completeness checks are

The ordering bug was one instance; what made it invisible was a habit of treating "this piece
is missing" as a condition to tolerate. Every such skip on the parallel-merge path has been
made loud. None of them can fire while the graph is wired correctly; each was provoked
deliberately to confirm it reports rather than shrugs.

| Where | Is |
|---|---|
| `renderJoin.execute` | throws unless every page has `renderedContent`: one central assertion at the barrier that claims it |
| `render:i.submit` | throws on an unknown `destPath` (the page list chunks were sliced from is the same one `pageByDest` is built from); not `continue`, since dropping the result loses that page without a word |
| `deriveSearchEntries` | throws on a page with no `renderedContent`; unlike the `search_exclude` and no-title skips beside it, this one is never a content decision |
| `writeSearchDataFromChunks` | throws naming the missing chunk indices |
| `emitChapter` (book) | separates an empty chapter (legitimate) from an absent one (throws) |
| `formatReport` (check) | an errored chunk fails the run; a pass reported over a partial examination is worse than no pass. The one deliberate exception: `TREES.pdf` sets `noFail`, so a `checkBook` chunk error prints `(informational)` and exits 0 |

### Task inputs

A render chunk gets its page data from the payload SAB: `dispatch` packs each chunk with
`packPayloads` into one `SharedArrayBuffer`, writes the per-task offsets into the scheduling
SAB, and broadcasts `{ payloadSAB, sharedSAB }` in one `postMessage` (the SABs are shared
references, not cloned). The shared payload (site data, `initData`, link tables) is packed
separately by `dispatch`. A worker busy with non-render work when the broadcast arrives queues
the message and reads it when it first needs it. `scssLight`, `scssDark`, `dot`, `buildInfo`
and the like need only `ctx`.

## Build start sequence

1. `allocSchedulerSAB(TASKS, workerCount)` assigns indices, inverts `expected` into the
   successor list, writes the static fields and metadata, and sets seed tasks (no `expected`,
   not `on_demand`) READY; on-demand seeds stay NOT_READY until triggered. It returns
   `{ sab, views, idMapping }`.
2. The pool is created for the build (or reused, in serve mode).
3. An init message goes to every worker: `{ init: true, sab, ctx, idMapping }`.
4. `scheduleMainScan()` runs once; seed `runOnMain` tasks (`config`) are claimed. Workers claim
   the READY seed worker tasks.
5. Workers and the main thread claim tasks independently; worker outputs flow to the main
   thread as fire-and-forget messages.
6. `dispatch` computes the chunks, packs the payload SAB and shared SAB, allocates and wires the
   dynamic tasks, broadcasts the data, and activates them (`notify` bumped and all workers
   woken).
7. Completion: the main thread sees every task DONE (or an `on_demand` task never triggered),
   sets `buildDone = 1`, notifies all workers, and `runBuild()` resolves.

## Serve mode

The pool persists across rebuilds ([Phase 16](#phase-16-persistent-pool-and-survives_reset)).
Per rebuild the main thread allocates a new scheduling SAB and posts a new init message; idle
workers (in `Atomics.wait`) wake and switch to it. The previous payload SAB is garbage-collected
once no worker holds it.

## Completion detection

The build is complete when every task is DONE or unreachable (an `on_demand` task never
triggered) and no worker is executing. The main thread checks after each completion. Workers
learn of it through `buildDone`, which they check in the pull loop.

## Error handling

- **Worker task failure.** The worker catches it, posts `{ taskFailed, message, stack }` and
  sets the task's status to `FAILED`. The main thread rejects the build promise and sets
  `buildDone` to the error sentinel. Workers do not abort on a sibling's failure; they keep
  processing ready tasks until `buildDone` changes.
- **Main-thread task failure.** The main thread rejects the build promise and signals workers
  through `buildDone`.
- **Worker crash.** The crashed worker is not respawned; the pool degrades. Its in-progress
  task stays CLAIMED, so no successor is released; the main thread detects the stalled build
  through the worker's `exit` event or the stall timeout
  ([WIP.Build.md](../../../WIP.Build.md#a-hung-build-times-out-and-says-where-it-hung)).

## Timing

The runner, not the handler, captures timing, in one place: the pull loop on the worker side,
`_executeMainTask` / `_onWorkerDone` on main. Two boundary stamps per task, a third on
main-thread tasks only:

| Stamp | Main-thread tasks | Worker tasks |
|---|---|---|
| t0 | before `execute()` | before the handler |
| t1 | after `execute()` | after the handler |
| t3 | after `submit()` | not captured |

t2 is reserved. t3 is main-only because a main task's `submit()` runs between t1 and
`onTaskDone` and so gates successor activation (it is on the critical path), whereas a worker
task's `submit()` runs later on the main thread, off the path. Handlers do not capture timing.
`unique_per_worker` tasks (`warmInit`, `renderEnvInit`) post a timing entry per lane,
consolidated like render chunks in the summary and Gantt chart.

## Features added after the skeleton

### Phase 9: speculative idle execution (`run_when_idle`)

`warmInit` is `on_demand`, so on its own it would run only when a render chunk finds it
missing. Workers that finish their seeds sit idle during the ~200 ms main-thread spine, so
`F_RUN_WHEN_IDLE` lets an idle worker run it early. `findIdleTask` scans tasks carrying the
flag and returns the first eligible one: for a `unique_per_worker` task that is one whose
`perWorkerDone` is 0 on this lane (no contention, no CAS), after checking its preconditions and
`perWorkerDeps`; for others, a CAS from NOT_READY to CLAIMED. Idle tasks run in `idlePriority`
order (lowest first). The render claim path is unchanged: if a chunk becomes ready before the
idle path ran, the on-demand claim-release protocol handles it. The two paths are complementary.

### Phase 10: explicit render environment (`renderEnvInit`)

The first render chunk on each worker used to pay a hidden start-up cost inside
`getOrInitRenderEnv`: unpack the ~300 KB shared payload, rebuild the link-table Maps,
instantiate markdown-it, build two Sets, and poll for the shared SAB. `renderEnvInit` is now an
explicit `unique_per_worker`, `on_demand` task that runs that, so the cost is visible in the
Gantt chart (`renderEnvInit:wN`, ~10-15 ms each) and the render handler reads `_renderEnv`
directly with no polling.

It needs `dispatch` done (the shared SAB does not exist before), so `unique_per_worker` tasks
may have `expected` predecessors. Those are **preconditions**: read-only SAB status checks
before the per-worker instance runs, not counted in `depCount`. The chain for a render chunk
is render, then `renderEnvInit`, then `warmInit`; the claiming worker releases `render:i`
before running each missing dependency, then reclaims. A task with a precondition that is not
yet DONE is released and the worker re-scans.

### Phase 11: amortising chunk packing into `discover`'s I/O gaps: declined

Pre-serialising pages during `discover` (to hide the ~40 ms `packChunkData` cost behind its
disk reads) depends on pages not being mutated between `discover` and `dispatch`. `nav` adds
`navPath`, `breadcrumbs`, `children` and `navLevels` to every page, and the SEO step added its
fields (now moved: Phase 18), so the serialisation would be stale; a debug assertion showed the
mismatch on the first chunk. Serialising only the discover-time fields couples the cache to
every future spine mutation; re-serialising afterwards puts the work back on the critical path.
Not worth it for ~40 ms.

### Phase 12: per-worker page flush

Writing the pages used to wait behind `renderJoin` and run on the main thread. Pages are now
written by the workers that rendered them: `render` keeps `{ destPath, html, offlineHtml }` in a
worker-local stash and returns only `{ destPath, renderedContent, offlineMisses }`, so the two
largest structured-clone payloads per chunk never cross the thread boundary. The first design
was one `unique_per_worker`, `run_when_idle` `flush` task per worker; it clustered all writes at
the tail (every worker goes idle at nearly the same moment), so Phase 15 replaced it with
per-chunk `flush:i` tasks. A worker that claims no render chunk has an empty stash and no
`flush:i` pinned to it; the joins count only tasks that exist, so that is safe.

### Phase 13: uniform task timing

See [Timing](#timing).

### Phase 14: `writePdf` and `checkBook` on workers

`assembleBook` is ~84 % of `writePdf` (the file writes are ~30 ms), and `writePdf` and the
offline pipeline both ran on main and so serialised. Two blockers kept `assembleBook` off a
worker, both removed at the boundary:

1. **Live page references.** `resolveBookChapters` stores page objects in `bookData`,
   identity-linked to `state.pages`. A main task, `bookPayload` (`builder/book-payload.mjs`),
   packs a projection of the pages (`permalink`, `canonicalPermalink`, `navPath`, `srcRel`,
   `destPath`, `frontmatter`, `renderedContent`) with `bookData`'s page references replaced by
   `{$page: i}` (the page's index in the list), plus the static files, config, build
   information, highlight CSS and check flag, into one SAB. The worker resolves each index back
   to the same object, so `bookCoverage`'s identity comparisons hold. `resolveBookChapters` is
   unchanged.
2. **`site.markdown`.** `prerenderPartText` (`book.mjs`) renders each part's subtitle and intro
   into `part._rendered` at `bookPayload`; `renderPartDivider` uses it when present.

`writePdf` waits for the `"book"` task data (`WorkerPool.broadcastTaskData`, posted in
`bookPayload`'s `submit` before the task is marked done, so it is queued on every lane before
any lane can claim `writePdf`), keeps the book HTML on its lane, and returns the counters only.
`checkBook` is pinned to that lane, so the 6.5-16 MB string never crosses back. `offlineArchive`
moved to a worker in the same change. The tail of the build (end of `flushJoin` to end of the
last task) fell from a median of 2,235 ms to 1,478 ms (five interleaved builds each, busy
16-lane machine); `bookPayload` costs ~95 ms on main. The remaining critical paths are
`writeOffline` to `offlineArchive` to `addinProject` (main) and `bookPayload` to `writePdf` to
`checkBook`. That overlapping main tasks gains nothing is in
[PLAN-scheduler.md](PLAN-scheduler.md), in its "Main-thread tasks do not overlap each other" entry.

### Phase 15: generic dynamic tasks and per-chunk flush

The scheduler knows about tasks and their metadata (handler, deps, successors, priority), not
about what any task does. The pieces, all described above: SAB task metadata, a generic dynamic
pool, a generic payload, and per-task `priority`.

Render and flush are N dynamic `render:i` and N `flush:i` tasks:

```
render:i [W]  stashes its pages locally; delta carries renderedContent + offlineMisses only
   |--> renderJoin [M]   barrier; execute asserts every page has renderedContent
   '--> flush:i [W, pin_to_predecessor, priority 1]   writes html to _site/, offlineHtml to _site-offline/
          '--> flushJoin [M]   aggregates write stats from the flush:i results

renderJoin + prepDest                              -> searchData [M]
flushJoin + mermaid/dot + prepPageDirs + highlighterInit -> writeAssets [M]
flushJoin + searchData + deriveRedirects + deriveSitemap -> writeAux [M]
writeAux + writeAssets                             -> writeOffline [M]
flushJoin + (book inputs)                          -> writePdf [W]
```

- **`flush:i` has `depCount` 2: it waits for `render:i` and for `prepPageDirs`.** The first
  design had 1 and trusted that `prepPageDirs` always finished before any render chunk. On
  Windows, `mkdir` over ~100 nested directories takes longer than the first render chunk, and the
  first `flush:i` failed with `ENOENT` on a missing output directory. `dispatch.submit` appends
  `prepPageDirs` to `flush:0..N-1` with `appendDynamicSuccessors`.
- **`searchData` depends on `renderJoin`, not `flushJoin`**: it needs `renderedContent` in
  memory, which `renderJoin` guarantees through its `expected` list and not through its dep count
  (see the invariant above).
- **Priority.** `scanAndClaim` prefers higher `priority`; `render:i` is 0 and `flush:i` is 1, so
  when both are READY on one worker the flush runs first, clearing the stash before the next
  render fills it.
- **FIFO stash invariant.** The worker-local stash is a FIFO queue `_pendingFlush`: `render`
  pushes one batch, `flush` shifts one. The pull loop is sequential, and after `render:i`
  completes on worker W, `onTaskDone` makes `flush:i` READY pinned to W before W scans again;
  `flush:i` (priority 1, pinned to W) beats any remaining `render:j` (priority 0). So the queue
  depth is exactly 1 when `flush` runs and 0 after; no second render can interleave.
- **Pinned tasks inherit the lane at activation.** `onTaskDone` copies the predecessor's
  `completedOnLane` into the successor's `affinityLane` when its count reaches zero.

### Phase 16: persistent pool and `survives_reset`

In serve mode every rebuild used to create and destroy the worker pool, paying the cold boot,
the `warmInit` scheduling chain and the loss of V8's optimised code. The pool now persists:
`runBuild()` accepts a `pool`, `serve.mjs` creates one at start-up (`createWorkerPool()` in
`tbdocs.mjs`) and passes it to every build, and `runBuild` skips `pool.destroy()` for an
external pool. `WorkerPool._buildCount` (incremented in `sendInit`) says whether this is a
rebuild.

`survives_reset` is a flag on `unique_per_worker` tasks whose handler's side effects are
build-independent (a loaded WASM module, the Shiki highlighter). On a rebuild
`allocSchedulerSAB` pre-fills their `perWorkerDone` slots to 1 for every lane, so the pull
loop's dep check passes at once, the handler never fires, the idle scan skips it, and chains
that depend on it proceed. It is the task author's declaration and the scheduler trusts it;
declaring it on a task that is not `unique_per_worker` is a definition error caught by
`allocSchedulerSAB`. `warmInit` has it; `renderEnvInit` does not, because it depends on
per-build data (link tables, config, site paths) and must re-run.

No worker-side change is needed: the init handler already resets only per-build state, and
module-scope singletons persist. Between builds the pull loop returns cleanly (`buildDone`
set and workers notified), and `runBuild()` is awaited, so the next init message cannot overlap
a previous `pullLoop()`. A crashed worker's lane is pre-filled too, harmlessly, as no task is
scheduled to a lane with no thread; a failed build rejects without destroying an external pool.
A first rebuild saved ~670 ms against a prediction of 100-200 ms.

### Phase 17: search-entry derivation on the render workers

`deriveSearchEntries` is per-page with no cross-page dependency and is ~80-90 % of
`searchData`'s runtime, so each `render:i` runs it after render, template and offline, and
returns the entries (stripped of `sourcePage` and the chunk-local `i`) beside the page delta.
`render:i.submit()` stores them at `state.searchChunks[chunkIdx]`, pre-allocated by `dispatch`
as `new Array(N)`; indexed assignment keeps page order. `searchData` (after `renderJoin` and
`prepDest`) flattens, assigns sequential `i`, formats with `renderEntryString` and writes. It
fell from ~140 ms to ~17 ms. That every slot is filled when `searchData` runs depends on
`renderJoin`'s `expected` list, not its dep count (above). `search-data.json` bytes already
varied run to run, because `state.pages` order follows filesystem traversal order in `discover`
(only basenames are sorted); the entry set is stable. Sorting pages by `srcRel` in `discover`
would make the bytes stable, and is not done.

### Phase 18: per-page SEO on the render workers

`precomputeSeo` is split: `computeSiteSeo(config, markdown)` (`seoSiteTitle`, `seoLogoUrl`) runs
once on main inside `markdownInit`, and `computeChunkSeo(pages, seoSiteTitle, config, markdown)`
sets the four per-page fields (`seoTitle`, `seoFullTitle`, `seoCanonical`, `seoIsHome`) on each
render worker between `renderPhase` and `templatePhase`. The `seo` task is deleted and
`dispatch` depends on `markdownInit`. It is safe because no main-thread task reads the per-page
fields after `dispatch` serialises the chunks (`search.mjs` and `writePdf` read `renderedContent`
and `frontmatter` only), and the worker's markdown-it instance is built from the same plugin
stack, so `renderTitle` is byte-identical. It also shrinks the chunk payload by ~130 KB.
