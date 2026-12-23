# tsPwGen --- working notes

The contributed tsPwGen package, documented at `docs/Reference/Contributed/tsPwGen/`. This file
holds what its section decided and what is known about the package beyond its pages; the rules for
every contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

tsPwGen's `exclude_from_docs` names its test modules and its internal modules, which its landing page describes in a paragraph.

No `**On GitHub:**` line: `gh search repos tsPwGen --owner thosti` found no repository (2026-12-22).

The NOTEs on PwGenOptions' and PwGenError's pages rest on the twinBASIC defect
`private-constructor-callable` (a **Private** constructor does not stop **New**), so their markers
name the reproducer and their labels the build. When a fixed build is released, both NOTEs go, with
`FactoryTests.New_CreatesARecipeWithEveryPropertyEmpty` and `ErrorTests.NewPwGenError_ReportsTheSameError`.

The **NextInRange** WARNING is on PwGenCryptoSource's page only; the landing page's *Known
problems* links to it.
