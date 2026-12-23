# yyjson --- working notes

The contributed yyjson package, documented at `docs/Reference/Contributed/yyjson/`. This file holds
what its section decided and what is known about the package beyond its pages; the rules for every
contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

- The version documented is 1.0.0.1.
- No repository with the package's own code was found on GitHub (searched 2026-12-11 for the
  package's name and its native function names); the landing page links to the C library.
- `exclude_from_docs` names **JsonTests**, the package's public test module. **JsonDocument**,
  **JsonNative** and the enumerator classes are **Private**. `JsonBenchmarks.twin` is commented out.
- `For Each` over a scalar loses the package's error number (the NOTE on JsonValue's page). The
  package's tests keep that check apart as a "Deferred tB runtime issue", so the author knows it.
  twinBASIC turns an error raised in an enumerator into -2147352567, which the reproducer
  `for-each-resume-next-loops` shows, so the NOTE names it and is labelled with the build too.
