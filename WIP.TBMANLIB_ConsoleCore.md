# TBMANLIB_ConsoleCore --- working notes

The contributed TBMANLIB_ConsoleCore package, documented at
`docs/Reference/Contributed/TBMANLIB_ConsoleCore/`. This file holds what its section decided and
what is known about the package beyond its pages; the rules for every contributed package are in
[WIP.Contributed.md](WIP.Contributed.md).

TBMANLIB_ConsoleCore's console claims are checked by its test cases, each on a console screen buffer of its own with its input written by `WriteConsoleInput`.

**Listed under Experimental Packages** (owner): TBMANLIB_ConsoleCore reads keys wrongly.

**Unreproduced lead: ReadPassword tests its character with `Asc`, not `AscW`** (cConsole.twin 405,
`Asc(key.KeyChar) >= 32`). On a machine whose ANSI code page is 1252, a case that typed U+03A9,
U+4E2D and U+263A got all three back (BETA 1064), since `Asc` gives 63 for a character the code
page lacks. On a double-byte ANSI code page `Asc` returns a negative number for a double-byte
character, which the test would drop; no machine here has such a code page, so the page says
nothing about it.
