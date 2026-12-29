# twinBASIC Documentation --- The Package Indexer

`indexer/twin-index.mjs` turns the sources of the twinBASIC packages into `api.json`
snapshots and lists the documentation work a new build leaves. **What to do** is under
[Rules](#rules) below; how to run it and the format of `api.json` are in
[indexer/README.md](indexer/README.md); the published account is the
[Tools-Documentation entry](docs/Documentation/Tools-Documentation.md#twin-index). This file says **why it is
built the way it is**, and keeps the decisions and open items that still decide something.

## Rules

- **Run `analyze` to find what a page set lacks**, before and after a batch of pages; see the
  [per-symbol workflow](WIP.Authoring.md#per-symbol-workflow). It ends at the report; the pages
  are written by that workflow, by hand or with the `document-symbol` skill.
- **`draft` places what `analyze` lists**: each page's file, parent and permalink, from the
  section's own layout, in `indexer/.packages/draft/`. To have Claude write the drafts, pass the
  parsed `indexer/.packages/draft/manifest.json` as `args` to the Workflow tool with `scriptPath:
  "indexer/draft/workflow.mjs"` --- only when the owner asks for it, since it runs one agent per
  batch of twelve pages and three per package. It writes pages and compiles their samples, and
  commits nothing; read every draft against its source before committing it. The workflow is
  described in this file only ([`draft` and the doc-draft workflow](#draft-and-the-doc-draft-workflow)):
  nothing under `docs/Documentation/` may require Claude.
- **A documented package is pinned at its `indexed_from`**: `sync` reads it at that version and
  writes its snapshot only of that version; **`sync --upgrade` (with `--package` for one) is the
  only way past the pin** (owner). A plain `sync` lists what is newer, and moves a package the
  store holds past its pin back to it ([Pinning](#pinning)). **`sync --query` (`--builtin` for
  the bundled packages) lists what changed upstream and writes nothing**: run it to see what
  work is waiting.
- **Bump a section's `indexed_from` when its package is re-indexed**: `sync --upgrade`,
  `analyze`, the pages, the bump, then a plain `sync`, which writes the new snapshots, and
  `derive`; commit the pages, the new `indexed_from`, the new snapshots and `derive`'s
  `plugins/twinbasic/package-api.json` together. `analyze` compares with the snapshot at `HEAD` and only
  when its `version` is the `indexed_from` tag; committing the snapshots on their own, or the
  bump without them, drops the next `analyze` into audit mode. The bump fails the build until
  each callout labelled with the old version is checked against the new one and its label
  moved, or the callout removed: `analyze` lists them as the package's `recheck_callout` tasks.
- **After a new twinBASIC build, check again every callout labelled with an older one**, with
  `node scripts/recheck_callouts.mjs` (`--plan` first; [Tools-Defects](docs/Documentation/Tools-Defects.md#recheck-callouts)).
  It moves the label of each callout whose evidence all holds, and lists the rest: *changed*
  (read the callout, then fix or remove it, rule 6 under *Plain-English prose* in
  WIP.Authoring.md), *not checked* (run again alone with `--from <report>` before believing it)
  and *by hand* (`none`). A full run takes hours; `--kinds` and `--only` cut it. An `analyze` of
  the whole reference (no `--package`) also lists the callouts labelled `BETA <n>` below the
  build the store's built-in packages come from, in `indexer/.packages/callouts.json`.
- **A change to `scripts/lib/twin-api.mjs`, `scripts/lib/twin-declarations.mjs`,
  `indexer/lib/api-model.mjs` or `indexer/lib/vb6-preprocess.mjs`, or to `format` in
  `api.json`, regenerates the committed snapshots in the same commit**, with a plain `sync`
  (never `--upgrade`), which indexes each documented package again at its pin. Otherwise
  `analyze` reports the scanner's changes as changes to the API. Run `derive --check` too,
  which reads the pinned build: a scanner change can change `plugins/twinbasic/package-api.json`.
- **There is one scanner, `parseTwin`.** A misread declaration is fixed in
  `scripts/lib/twin-api.mjs` and pinned in `scripts/check_symbol_index.mjs`, never worked
  around in `indexer/`.
- **`derive` regenerates `plugins/twinbasic/package-api.json`**, the packages' declared API that the
  build's symbol index (`tB/symbols.json`, for the IDE help add-in) is annotated from
  ([WIP.HelpAddin.md, Stage 3](WIP.HelpAddin.md#stage-3-the-symbol-index-generated-by-the-docs-build));
  it needs a twinBASIC install (or `--release`). It is a step of every re-index (the bump above).
- **No user name in a committed file** ([WIP.md](WIP.md#donts)): the manifest records the
  source (`install` or `release`) and the BETA number, and snapshot paths are relative to
  `Sources/`.

## Where the state lives

**The store, `indexer/.packages/`, is gitignored; the snapshots, `indexer/snapshots/`, are
committed.** The store is a git repository of its own, seeded with the committed snapshots as
its baseline commit, so that its history shows what changed in each package's API between
syncs. It keeps sources byte for byte (`core.autocrlf` off) and opens long paths
(`core.longpaths` on).

**`analyze` reads its baseline from `HEAD`** (`git show HEAD:indexer/snapshots/...`), never
from the working tree: a `sync` against a newer build rewrites the working-tree snapshots, and
the baseline has to stay what the pages say until the pages and the new snapshots are
committed together. It reads with a 1 GB buffer, because VB's snapshot is larger than the 1 MB
`execFile` default and VB falls back to an audit with the smaller one.

**The manifests live in the store, not in the repository.** A committed manifest says the new
build has been read after a pull, while the uncommitted store holds old sources, so `sync`
prints "Up to date" over stale data; and a `sync` limited by `--package` moves the whole
manifest to the new build, so the skipped packages look current. So the manifest says only
what was last fetched, a clone has none, and its first `sync` reads every package. Whether a
package is current is judged from what the store holds: its sources, an `api.json` in the
format this indexer writes, of the version wanted (its pin, or the newest), written by the
scanner this checkout has.

**The fingerprint.** The store records, beside each `api.json`, a SHA-256 over the scanner's
modules (the four files in the rule above, line ends made alike), because an `api.json` is a
function of the sources *and of the code that reads them*: without it a scanner fix would leave
every store "current". With it, `sync` indexes the package again from the stored sources, with
no download and under the version it had (so the store keeps each package's `Settings` file).
The list is every module `api-model.mjs` imports, and the unit test fails when an import is
added and the list is not; `package-files.mjs` is not on it, because its output is what the
store keeps.

## One scanner

**`parseTwin` in `scripts/lib/twin-api.mjs` is the only scanner**; the indexer has no lexer or
extractor of its own. Two scanners drift, and a second one misreads what the shared one reads
right (a field named for a keyword opening a container nothing closes, a `/*Private*/ Module`
missed, nested Enum values dropped). The scanner is pinned by `scripts/check_symbol_index.mjs`,
`scripts/check_twin_parsers.mjs` and `test/indexer.test.mjs`; its header comment lists the ways
to misread this corpus, and `twin-declarations.mjs` says why `Abstract`, `Virtual` and the
other words that are not modifiers stay on the shared list. What BETA 1010 answered about
`Declare` visibility, `Dim x = 5` without `As`, `[...]` lines in an Enum or Type, colon-joined
statements, non-ASCII identifiers and type characters is settled, and the scanner follows it.

Branches of an `#If` are read as alternatives that each start from the block structure the
`#If` found, nothing is evaluated, and branches that leave different blocks open are listed in
`problems`.

## api.json format 4 and the `#If` merge

`format` changes whenever the shape does, and `sync` indexes a package again when the store
holds another number. The declarations in the branches of an `#If`
(`#If VBA7 Then ... As LongPtr #Else ... As Long`) merge into **one member with a `signatures`
list**, a condition on each: separate members would make an `#If` pair look like overloads and
hide a changed condition from the differ, which reads the merged form, so that a changed
condition, a new branch or an edited signature each modifies the one symbol of that name and
kind. The rules for what counts as an alternative are in the README.

Format 4 (owner, 2026-11-15): **every declaration under an `#If` keeps its `cond`**, a member,
field or value the merge leaves alone included; otherwise a Declare under one branch alone
(tbKMode's `KfLowerIrql`) or a Sub and a Declare of one name in the two branches would read as
unconditional. And **a Declare records what it binds** (`lib`, `libConst`, `entry`, `cdecl`,
`fastcall`, `wide`, `params`, read by `declareParts`), so a tool checking a package's Declares
against Windows reads the snapshot rather than parsing twinBASIC again; `plugins/twinbasic/package-api.json`
keeps no signatures.

## Pinning

**A documented package is pinned at its section's `indexed_from`** (owner, 2026-11-16), and
`sync` reads it at that version unless `--upgrade` moves it. Without the pin, regenerating the
snapshots after a scanner change would move every section with a newer version on TWINSERV at
once, silently, in a commit about the scanner.

- **The pin is `indexed_from`, not the working-tree snapshot's `version`** (owner), because
  `indexed_from` is the one a person writes. A plain `sync` in the middle of an upgrade moves
  that package back to its pin, and says so; `--upgrade --package <name>` moves it forward
  again, from the download cache.
- **The snapshot follows the pin** (`syncSnapshots`): it is written only when the store holds
  the package at its pin, current, and differs. An upgrade writes no snapshot; bumping
  `indexed_from` and running `sync` writes the new one.
- **The store holds one version of each package**, the wanted one. Not pin and upgrade side by
  side: a second layout every reader of the store would have to know. The download cache,
  `downloads/<package>/<version>.twinpack`, outside the store's history, makes moving back and
  forth free.
- **Built-in and default packages are pinned too** (owner), each at its own build, read from
  the `twinBASIC_IDE_BETA_<n>` folder of that build (by the BETA its `ide/build.js` names),
  else from its GitHub release by tag. The packages no section documents (the two spare CEF
  builds) follow the newest build. `derive` reads the pinned build, and refuses sections pinned
  at more than one, since it writes one file of one build.
- **TWINSERV keeps old versions.** A version it drops can still be read from the store or the
  cache; with neither, `sync` fails that package, which is the right answer for a section
  documenting a version that can no longer be had.
- **`sync --query` writes nothing** (owner, 2026-11-17). The built-in packages are compared by
  content, since their only version is the build's; sources and public API are reported apart
  (a fix inside a procedure is no documentation work), and the API is that of the stored
  sources indexed by this scanner, so a scanner change is never reported as an upstream one.
  Contributed packages are compared by version only: comparing content would mean downloading
  every newer version, and a new version is worth a look either way.
- **The newest build is what `beta` in the built-in manifest names**, so `analyze`'s
  callouts.json lists the callouts labelled below the newest BETA installed, whatever the pins
  say.

## Decisions of the owner

- **Snapshots are committed only for the documented packages**, default, built-in and
  contributed. The others (and the extra CEF builds) are indexed into the store and left out of
  the repository. A package joins when its section does.
- **They are taken from the build each section's `indexed_from` names**, not from a newer
  one, so that the pages and the baseline agree and `analyze` of a newer build shows the real
  distance.
- **The twinBASIC "install" is the release zip unzipped**, so either gives the same sources and
  the same `api.json`, byte for byte. The local install is the default source and `--release`
  exists only for a machine without one. Nothing in the tool starts the IDE.
- **`analyze` covers the documented packages by default**; `--all` takes everything in the
  store, and `--package` and `--packages` name any. A package no section documents is audited
  against no pages, so every public symbol of it is work, and the report would otherwise be
  mostly the undocumented packages.
- **The group of a package is a constant, not something the install says.** `DEFAULT_PACKAGES`
  in `twin-index.mjs` (`VBA`, `VBRUN`, `VB`) are `default`; everything else in the install is
  `built-in`, and everything from TWINSERV `contributed`. A package the IDE starts to ship is
  `built-in` until someone adds it to the constant. The group decides the store folder, the
  snapshot folder and the folder of the reference.
- **CEF is one snapshot, `cefPackage145`.** `cefPackage49`, `cefPackage109` and `cefPackage145`
  are one source tree compiled against three CEF runtimes, and their `api.json` files differ
  only in the `package` key (BETA 1010). Naming all three would triple every CEF task. If a
  build ever declares an API of its own, it needs its name in `package_name:` and a snapshot.
- **CustomControls maps to two packages**, `CustomControls, CustomControlsPackage`.
  `package_name:` replaces the folder-name default, so the folder's own name is listed when it
  is a package too. The project name inside `api.json` is not always the package's:
  `TwinBasicAssertions` is the project `Assert`, `AppGlobalClassObject` is
  `AppGlobalClassProject`, and the three CEF builds are `cefPackage`.
- **A contributed package's version is written as the IDE shows it, Major.Minor.Build.Revision**
  (owner, 2026-12-19), although TWINSERV's fields name Revision before Build. `versionString`
  (`indexer/lib/sync.mjs`), `packageVersion` (`plugins/twinbasic/package-test-projects.mjs`) and `settingsVersion`
  (`scripts/lib/local-package.mjs`) write it. The one exception is the name of a package's
  folder in the shared TWINSERV cache (`embeddedPackages`'s `key`), which keeps Revision before
  Build: other checkouts and the tblaunch repository name the folders so, and in the other order
  one name would mean two versions.
- **A contributed package's `indexed_from` is the four-part TWINSERV version** (`1.3.0.0`),
  because that is the `version` of its snapshot; a three-part one never matches and `analyze`
  falls back to an audit.

## `derive`: the symbol index's packages

`twin-index derive` (`lib/package-api.mjs`) writes `plugins/twinbasic/package-api.json`, the input of the
help add-in's symbol index.

- **It reads the packages, not the snapshots or the store.** An `api.json` sorts types and
  members by name and drops line numbers, and `apiSnapshot` needs declaration order (the first
  declaration of a name gives a member its kind). The snapshots also hold only the documented
  packages, and the store only what the last `sync` read. So `derive` needs no `sync` first,
  and takes `--ide` and `--release` as `sync` does.
- **It is keyed by project name**, `cefPackage` and `Assert`, where the snapshots are keyed
  by package; each project lists its packages as `exports`. The three CEF builds must
  declare one API, or `derive` exits 2.
- **It stays committed.** It is a build input `check_tree_fresh.mjs` watches, and CI has no
  packages to derive it from. `derive --check` is outside every gate for the same reason.

## `draft` and the doc-draft workflow

`twin-index draft` turns `report.json` into page plans (`lib/draft-plan.mjs`), and
`indexer/draft/workflow.mjs` is the Claude Code workflow that writes the pages from them.

- **Placement is read from each section, not from a convention**, because the sections do not
  share one (enumerations in `Enumerations/` or beside the classes; a class as `X/index.md`,
  `X.md`, or `_App/_App.md`). Every rule in `draft-plan.mjs` is a majority over the section's
  own pages. The rule that places a type in the folder of the type returning it is limited to
  folders that already keep a type: without that limit it would move Printer under Printers,
  Dictionary under JsonConverter and eight others that the sections keep at their roots.
- **A new section borrows its model pages from its group**: a page of a kind its section lacks
  takes a model from the group's largest section that has one, of the same shape (a folder's
  `index.md` for a class that gets a folder, never a one-page class). Otherwise every task has
  `model: null` and the agents invent a layout.
- **A permalink is computed only where the rule holds for every existing page** of the
  section (`followsFolders`); VBA's pages, under `/tB/Modules/`, break it. A section that breaks
  the rule once gets no computed permalinks at all, rather than a guess a sibling page would
  contradict.
- **The prep is Node and the workflow is thin**, as Wisdom's extract is
  ([WIP.Wisdom.md](WIP.Wisdom.md)): a workflow script cannot read a file, so everything that
  needs the tree is decided by tested code, and the agents get finished decisions. The manifest
  passed as `args` names the batch files and nothing more, because `args` is written out by the
  calling session at output-token cost; each agent reads its own batch.
- **No two agents write one file.** A batch is a type with its new members, or one type's
  members; the lists several batches would all touch (the landing page's, a type page's list of
  its members) are left to one agent per package after its batches finish.
- **The check step compiles before a person reads.** One agent per package runs
  `check_examples --only` on the section, and fixes the pages. A contributed package without a
  `contributed-<Package>` template cannot be compiled, and the agent says so. **It also runs
  the doubts the other agents return** (the workflow passes their results into its prompt):
  each one a run can settle, on a scratch page (`zz-probe.md`, every line expecting `' ?`) and,
  for a package that replaces another object, on that object too (`cscript` for VBScript,
  `vb6run.mjs` for VB6). The Draft agents only list doubts, since they run concurrently and none
  compiles; the Lists agent also lists the claims of a new package's README (read through
  read-only `gh`).
- **The agents are Sonnet**; the drafts are read against the sources before they are committed,
  which no model choice replaces. The review still finds what no compile finds: where the
  package differs from the object it replaces (VBScript's **RegExp**) nothing says so, and
  claims read from the code but never run (`$0`, a lone `$`) need a probe page.
- **It is not in the published docs.** `draft` is (Tools-Documentation), because its plans serve a
  person writing pages by hand; the workflow is not ([Rules](#rules)).

## A Public Enum inside a Private Module

The indexer counts a Public Enum as public even inside a Private Module, because the members of a
built-in package's are reached qualified with the library name
(`WinNativeCommonCtls.ImlDrawTransparent`), and the enum's type name only through its library
symbol written with an asterisk (`*WinNativeCommonCtls`, as `ImlDrawConstants` says). On BETA 1042
the bare member and the bare type name of `ImlDrawConstants` are TB5079, as is
`As WinNativeCommonCtls.ImlDrawConstants` without the asterisk. An enum in a Public Module is
reachable bare in every form: `OrientationConstants`, in `Public Module Miscellaneous2`. A
contributed package whose internal module holds such an enum names that module in
`exclude_from_docs` (tbRegExp's `StaticRegex`; tbProjPacker's `modImpExp` and `modWin32`).

## Open items

- **`diffApi` reports `attributes` as changed as well as `signature` when only a property's
  accessors changed.** A symbol's attributes are compared as a list with one entry for each
  declaration of the name, and an added Let adds an entry. The report's `reason` is still
  right (`signature_changed`); `changes` lists both.
- **`#If` alternatives of Enum values and Type fields are not merged**, because their order is
  part of what they mean, and **alternative types carry no condition**: two `Class` headers in
  the branches of one `#If` are two types of one path, told apart as `#2` in file order, so a
  changed condition cannot be seen.
- **The audit matches by name.** `auditCoverage` looks a symbol's name up among the titles of
  every page in the section. A member documented inline on its container's page (the
  `Assert` functions on `Exact.md`) shows as undocumented, and a name shared by several types
  shows as documented once any page carries it. Update mode does not audit, but finds a
  changed symbol's `doc_page` the same way.
- **`indexer/TWINSERV-protocol.md` stays where it is, as reference beside the code.** It
  describes a third party's HTTP API, reverse-engineered from the IDE's own files (BETA 1010),
  of which it keeps no copy. Its one reader, `lib/twinserv-client.mjs`, calls only `query` and
  `download`; check the rest against the current IDE before relying on it.
