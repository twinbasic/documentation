# WinReg --- working notes

The contributed WinReg package, documented at `docs/Reference/Contributed/WinReg/`. This file holds
what its section decided and what is known about the package beyond its pages; the rules for every
contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

**Listed under Experimental Packages** (owner): WinReg does not compile on BETA 1055. It is documented from its source and a copy of it that builds. Its samples are marked `check_build` (owner, 2026-12-08): on BETA 1052 WinReg 1.0.1.1 still has 10 errors in its own source and 6 in the WinDevLib it embeds, which the harness prints as a note and blames no sample for (`splitPackageFaults`), every sample compiles against it, and a full four-lane `examples.bat` run with them is clean, with no timeout (the template's compile had outrun the 10 s limit on an earlier build). In a copy of WinReg's source with its four failing calls passed `ByVal`, ReadString, GetRegistryValueType and the first ConvertValueToString give wrong results.
