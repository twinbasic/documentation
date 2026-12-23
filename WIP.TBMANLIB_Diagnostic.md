# TBMANLIB_Diagnostic --- working notes

The contributed TBMANLIB_Diagnostic package, documented at
`docs/Reference/Contributed/TBMANLIB_Diagnostic/`. This file holds what its section decided and
what is known about the package beyond its pages; the rules for every contributed package are in
[WIP.Contributed.md](WIP.Contributed.md).

**Listed under Experimental Packages** (owner): TBMANLIB_Diagnostic cannot create its Dictionary and misplaces List items.

**The Dictionary member regions cannot be checked** until `New Dictionary` stops raising error
91: every case they name fails at construction.

**Leads not taken to a case: RuntimesCollector.** It labels the version under
`SOFTWARE\dotnet\Setup\InstalledVersions\x64\sharedhost` ".NET SDK" (RuntimesCollector.twin 120,
130), though that key holds the version of the shared host, and it reads only the `x64` key, so
an x86 or Arm64 install is not seen (lines 120 and 222). What a case would find depends on what
.NET the machine has installed, so no case is deterministic; the section describes the keys read.

