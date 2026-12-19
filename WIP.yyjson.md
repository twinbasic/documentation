# yyjson --- working notes

The contributed yyjson package, documented at `docs/Reference/Contributed/yyjson/`. This file holds
what its section decided and what is known about the package beyond its pages; the rules for every
contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

- The version documented is 1.0.0.1, published on 2026-12-12. Its code is that of 0.0.0.0
  (2026-12-10) byte for byte; only its settings changed, which now give the version and the MIT
  licence.
- No repository with the package's own code was found on GitHub (searched 2026-12-11 for the
  package's name and its native function names); the landing page links to the C library.
- `exclude_from_docs` names **JsonTests**, the package's public test module. **JsonDocument**,
  **JsonNative** and the enumerator classes are **Private**. `JsonBenchmarks.twin` is commented out.
- **JsonTests.Main** ended in an access violation in its last suite, **TestCollectionRuntime**, on
  BETA 1055, win32 and win64, in twinBASIC's **Collection**; the landing page had a WARNING. On
  BETA 1060 a built exe runs all fourteen suites to the end on both (checked 2026-12-13 with a
  marker file before and after, against a 1055 exe that wrote only the first), so the WARNING went.
- `For Each` over a scalar loses the package's error number (the NOTE on JsonValue's page). The
  package's tests keep that check apart as a "Deferred tB runtime issue", so the author knows it.
