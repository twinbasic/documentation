# WinReg --- working notes

The contributed WinReg package, documented at `docs/Reference/Contributed/WinReg/`. This file holds
what its section decided and what is known about the package beyond its pages; the rules for every
contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

**Listed under Experimental Packages** (owner): WinReg does not compile on BETA 1055. It is documented from its source and a copy of it that builds. Its samples are marked `check_build` (owner, 2026-12-08): the harness prints the package's own compile errors, and those of the WinDevLib it embeds, as a note and blames no sample for them (`splitPackageFaults`). In a copy of WinReg's source with its four failing calls passed `ByVal`, ReadString, GetRegistryValueType and the first ConvertValueToString give wrong results.
