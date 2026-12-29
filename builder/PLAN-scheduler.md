# Task-graph scheduler -- the push-based design (superseded)

> **This is not the scheduler the build runs.** The build runs the pull-based
> one in [PLAN-sab-pull-scheduler.md](PLAN-sab-pull-scheduler.md): workers claim
> work from a SharedArrayBuffer instead of being handed it, and `submit()` takes
> `(output, state, scheduler)`, with no `emit()` callback. Read that file for
> the task definition format, the worker loop, dynamic registration, the phases
> and the tail of the graph. This file keeps only the reasoning that still
> holds under the pull model, and the decisions a session might otherwise
> reopen. The code (`worker-pool.mjs`, `scheduler.mjs`, `sab-scheduler.mjs`,
> `cpu-worker.mjs`) is the source of truth.

## What the design decided

- **The build is a DAG of tasks.** Each has a string ID and a list of
  predecessors, and is either a worker task or a main-thread task
  (`runOnMain: true`). No scheduler dependency was added: the scheduler and
  the pool are in-tree. A general pool library (piscina) was rejected, because
  the use is narrow (fixed size, one task per worker, no recycling, no abort)
  and a dependency widens the supply-chain surface.
- **Where a task runs follows what it mutates.** A task that mutates `pages[]`
  in place, or whose result cannot be structured-cloned (the `markdown-it`
  instance), stays on the main thread. Only the render fan-out ships page
  slices to workers, and what comes back is a delta keyed by `destPath`, merged
  onto the master page through `state.pageByDest` (built once when `discover`
  submits). `state.pages` is assigned once and mutated in place afterwards,
  which is what keeps `bookData._chapters` pointing at the same page objects
  `writePdf` later reads. A worker never sees the master, only a clone.
- **Main-thread tasks do not overlap each other.** The main scan awaits each
  main task before it claims the next, so two main tasks never interleave their
  I/O. An experiment that let them overlap gained nothing: the tail is CPU-bound
  on the main thread, and overlapping only stretched each task. Work that must
  overlap has to move to a worker; `writePdf` and `offlineArchive` did, behind the
  main task `bookPayload`, for about 0.75 s off the tail.
- **Workerizing `writeOffline` was declined** (it is still a main-thread task): the
  structured clone of `pages[]` costs 37--65 ms, the `offline` handler would
  add an `acorn` import to every worker's boot, and the premise (that
  `writeOffline` and `writePdf` overlapped on the main thread) was false.
  [PLAN-scheduler-offline.md](PLAN-scheduler-offline.md) is the design that
  moved the offline rewrite into the render workers instead.
- **Workers are spawned eagerly**, one per `os.availableParallelism()`, so that
  the Shiki WASM start-up overlaps with the main spine. A spawn costs about
  50--100 ms a worker, and about 100--200 ms before the first task can reach a
  free one. Each thread, main and worker, has its own highlighter singleton.
- **A crashed worker is not respawned.** A one-shot build aborts on the task's
  failure. In `--serve` the long-lived pool is then degraded for good, and the
  policy is "restart serve"; respawning is a follow-up if it ever happens.
- **Error classes of a task:** fatal (it throws, and the build exits 1);
  degraded (it returns `{ failed: true }`, as `scss` does on a Sass error, and
  the build sets a failing exit code afterwards); setup-skipped (a missing
  optional tool, not an error).
- **`serve` reuses the pool and builds a fresh scheduler state per rebuild**, so
  workers stay warm. Rebuilding only the changed tasks is a much later idea.
- **The link checks are not part of this graph's design**; they were added
  later as tasks, in [PLAN-checks.md](PLAN-checks.md).

## The broadcast of shared render data

The data every render task needs (site data, link tables, static files, base
URL, build info, the site's paths, the offline exclusions; about 310--330 KB)
is JSON-packed once on the main thread into a SharedArrayBuffer
(`sab-broadcast.mjs`, `packShared()`), and each worker unpacks it itself
(`unpackShared()`), in parallel. Measured at the time: the fan-out dropped from
about 19 ms to 9 ms, about 8 ms a build. The pull scheduler later extended the
same idea to the page chunks.
