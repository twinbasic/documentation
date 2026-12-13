# yyjson --- working notes

The contributed yyjson package, documented at `docs/Reference/Contributed/yyjson/`. This file holds
what its section decided and what is known about the package beyond its pages; the rules for every
contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

- The version documented is 1.0.1.0, published on 2026-12-12. Its code is that of 0.0.0.0
  (2026-12-10) byte for byte; only its settings changed, which now give the version and the MIT
  licence.
- No repository with the package's own code was found on GitHub (searched 2026-12-11 for the
  package's name and its native function names); the landing page links to the C library.
- `exclude_from_docs` names **JsonTests**, the package's public test module. **JsonDocument**,
  **JsonNative** and the enumerator classes are **Private**. `JsonBenchmarks.twin` is commented out.
- **JsonTests.Main** ends in an access violation in its last suite, **TestCollectionRuntime**, on
  BETA 1055, win32 and win64 (the landing page's WARNING). The cause is twinBASIC's **Collection**,
  a lead in [WIP.BugHunt.md](WIP.BugHunt.md#collection-from-the-yyjson-work); once it is a
  BUGS-TO-REPORT.md entry, the WARNING's marker names it.
- `For Each` over a scalar loses the package's error number (the NOTE on JsonValue's page). The
  package's tests keep that check apart as a "Deferred tB runtime issue", so the author knows it.
