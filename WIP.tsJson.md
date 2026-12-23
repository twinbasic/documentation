# tsJson --- working notes

The contributed tsJson package, documented at `docs/Reference/Contributed/tsJson/`. This file holds
what its section decided and what is known about the package beyond its pages; the rules for every
contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

tsJson's `exclude_from_docs` names its test and internal modules, which its landing page describes in a paragraph.

No `**On GitHub:**` line: `gh search repos tsJson --owner thosti` found no repository (2026-12-22).

The NOTE on JsonOptions' page rests on the twinBASIC defect `private-constructor-callable` (a
**Private** constructor does not stop **New**), so its marker names the reproducer and its label
the build. When a fixed build is released, the NOTE and the `OptionsTests.New_Object_*` cases go.
