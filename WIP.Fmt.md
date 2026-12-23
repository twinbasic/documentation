# Fmt --- working notes

The contributed Fmt package, documented at `docs/Reference/Contributed/Fmt/`. This file holds what
its section decided and what is known about the package beyond its pages; the rules for every
contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

Fmt documents its test code (`HelloWorldClass`, `HelloWorldModule`, `Pootle`) in one paragraph of its landing page, which `exclude_from_docs` names.

The causes of the 1.0.0.0 defects, for the author (each is a failing case):

- `\v`, `\f` and `\r` give codes 13, 14 and 15 (`StringHelper.cls:48-50`,
  `FormerEntryPoint.bas:403-405`), where C has 11, 12 and 13. The landing page keeps it a NOTE,
  as a difference from C rather than a wrong result.
- **FormerStringFormat** never expands `\xHH`: `If Not StringContains("\", return_value)`
  (`FormerEntryPoint.bas`, before the hex pass) has its arguments swapped, so the hex pass is always
  skipped.
- Its octal and hex passes run their regular expression on `format_string`, not on
  `return_value` (`FormerEntryPoint.bas:421`), so `\ooo` in a value is not expanded.
- Its `format_string` is **ByRef** (line 5), and lines 60 and 63 assign to it, so a caller's
  variable loses a leading `@`, or has each `\\` turned into `Chr$(27)`.
