# yyjson --- working notes

The contributed yyjson package, documented at `docs/Reference/Contributed/yyjson/`. This file holds
what its section decided and what is known about the package beyond its pages; the rules for every
contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

- The version documented, 0.0.0.0, was published on 2026-12-10, so expect a newer one soon.
- No repository with the package's own code was found on GitHub (searched 2026-12-11 for the
  package's name and its native function names); the landing page links to the C library.
- `exclude_from_docs` names **JsonTests**, the package's public test module. **JsonDocument**,
  **JsonNative** and the enumerator classes are **Private**. `JsonBenchmarks.twin` is commented out.
- **JsonTests.Main** ends in an access violation in its last suite, **TestCollectionRuntime**, on
  BETA 1055, win32 and win64 (the landing page's WARNING). It is twinBASIC's **Collection**: `Items`
  and then `Add` crashed in a plain project too, in a `[RunAfterBuild]` run, where a procedure did it
  with 3 items and then with 100. The same calls pass as `[TestCase]`s (`tbrun --tests`), with 3 to
  22,000 items, with and without keys. The cause is not narrowed, so there is no entry in
  BUGS-TO-REPORT.md; once there is one, the WARNING's marker names it.
- `For Each` over a scalar loses the package's error number (the NOTE on JsonValue's page). The
  package's tests keep that check apart as a "Deferred tB runtime issue", so the author knows it.
