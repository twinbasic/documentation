# Screenshot review — the plan

A localhost tool for reviewing what `shoot_docs.mjs` and `replay.mjs` decided about each
picture, overriding it, starting retakes and replays, and committing the result:
`node scripts/shot_review.mjs`. It applies each verdict under `docs/` as it arrives, takes a
review's decisions and allowances, starts and stops its runs from its runs page, and commits
the session's own files from its commit page. Its tests and documentation are listed at the end
of [Where the code is](#where-the-code-is).

The tool covers everything the command-line screenshot tools do, interactively, with a person
deciding where a threshold cannot (owner). The tools that take and draw the pictures stay, and
both reach the same result for the same inputs: see [Factoring](#factoring). The tool's pages are
the one place to look at the pictures: there is no static page of them (owner, 2026-11-06).

## Why

Two decisions are made by fixed thresholds, and neither holds for every picture:

- **Did the PNG change?** `withinNoise` (`scripts/lib/shot-change.mjs`): no channel more than 16
  levels off (48 in the band 4 device pixels wide along the picture's edges), and no more than
  0.5% of the pixels more than 1 level off; a pixel 1 level off is no difference at all (owner,
  2026-12-12: the rule for every comparison of a capture with a picture). The edge band exists
  because a box whose edges fall between device pixels differs by the raster's rounding up to 48
  levels along its 1-px border (BETA 1055's Help > About, the 48 with no margin); a picture that
  needs more names its own (`png.noise`). A channel's difference is as seen over black and over
  white (`pixelDiff`), so a cut-out's shadow edge is 1 level off, not 255. A pixel more than 16
  levels off fails the rule at once, so a real change is always caught, at any size; the other
  way, one caret or clock pixel in a large window makes it "changed". So the usual override is
  *take new → keep old*; *keep old → take new* is for a faint change (16 levels or less).
  **Since 2026-12-22 a change of thin lines alone is within noise too** (`thinHolds`, owner):
  no region of change survives the queue's closing and erosion, and either under 2% of the pixels
  are more than 1 level off (`THIN_SHARE`) or none is more than the rule's levels off. See
  [Open](#open) for the evaluation it rests on. `pngRule` switches it on; the light-against-dark
  comparison of `decidePicture` passes the rule without it, since a light picture found to be the
  dark one is removed.
- **Is the SVG close enough?** `SVG_FAITHFUL` (`scripts/svgshot/keep.mjs`): no more than 0.25% of
  the pixels 96 levels or more off. This depends on size: a missing word (about 1,000 strongly-off
  px) is 0.02% of Options_Editor (4.5 M device pixels): accepted; 0.4% of Close_Question (256 k):
  rejected. Both directions need an override: a missing word accepted in a large picture, a
  half-pixel fringe rejected in a small one.

## Decisions (owner)

- **A separate localhost tool**, not part of `serve.bat`: it can show the Windows user name and
  works on files that are not under `docs/`.
- **Two decisions per picture, each theme on its own**: did the PNG change enough, and is the SVG
  close enough.
- **An override is remembered, as a decision or as an allowance.** Either the decision itself is
  overridden, or the parameters it was made on. See [Remembered overrides](#remembered-overrides).
- **The decision rules keep their parameters** (levels, shares, rectangles left out). The region
  measure of [the queue](#the-queue) chooses what is shown first; **the PNG rule also keeps a
  change of thin lines alone as noise** (owner, 2026-12-22: "Churn in git is best avoided. [...]
  As long as they stay representative of the behavior of the software without misleading, we
  keep them."). The SVG bar does not use the regions.
- **The queue shows pictures by regions, fringe against block**, not by a band of percentages
  round the bar, which has the size dependence of the bar itself.
- **A capture that differs from one already decided goes back to the queue**, showing the last
  decision, instead of having that decision applied to it.
- **The queue is persistent**, with backward and forward navigation; an overview page shows every
  picture at once and opens a detail page for any of them, which moves through the queue.
- **The tool starts and stops its own retakes and replays**, and their results show as they
  arrive. A picture can be decided as soon as it arrives, while the run goes on.
- **Which build a picture was taken on is recorded**, in a committed manifest.
- **The tool commits**, with a default message that can be edited and a button that puts the
  default back.
- **One session at a time.**
- **A picture only a person can take is retaken from the tool too** (owner, 2026-11-06): it brings
  the extension up to date on disk, opens the page in the default browser, says what to set up,
  and takes in the result the person saves. See [Runs](#runs).
- **No code is duplicated between the tool and the command-line tools** (owner): what they share
  is in modules both call. See [Factoring](#factoring).
- **The server listens on a fixed port, 4180, with `--port`** to choose another (owner,
  2026-10-31), so that a page's and a picture's address can be kept; not a port from `tbbroker`.
- **The overview also lists the pictures under `docs/` that differ from the baseline but that no
  run of the session wrote** (a retake from a terminal, an edit), as a group of their own (owner,
  2026-10-31): HEAD's picture against the file, with no verdict to override. **By file and by
  content** (owner, 2026-11-09): a PNG or SVG that differs from the baseline and that no layer of
  the session wrote is changed outside the runs, *whether a run reported the picture or not*, and
  an SVG that changed with its PNG unchanged is listed too. Each has **Keep it as it is**
  (recorded against its bytes) and **Put back the baseline's**, and the commit waits until each
  is one or the other: see [One way to take pictures](#one-way-to-take-pictures).
- **When HEAD moves under an open session** (a commit made outside the tool), the session keeps
  its baseline and the overview warns; and the overview offers to **move the session to the new
  HEAD on demand** (owner, 2026-10-31). Moving makes the new HEAD the baseline; a verdict judged
  against the old baseline goes back to the queue, since the picture it was judged against has
  changed.

## The pages

Every page and every picture has its own URL, so back and forward work and a picture's address
can be kept. Each change made on a page is shown as it happens: a status chip goes from the
tool's verdict, to the change in progress, to the result, or to a failure with a retry.

### Overview

Every picture of the session as cards (thumbnail, path, a chip for each of its two decisions).
Grouped, in this order:

1. **In progress**: a run is taking or drawing them now.
2. **Needs a look**: the queue's rules, below.
3. **Not taken yet** (owner, 2026-11-22): pictures the table of shots names with no file under
   docs, that no run of the session reported. The table is `shoot_docs.mjs --list`, kept for
   `SHOTS_FRESH`; a card opens the plain page with **Retake this picture**; a run's verdict takes
   the picture into the group it gives, a failure's included. A picture a run reported that the
   table no longer names, with no file under docs, is left out of every group and of **Retake
   what failed** (owner, 2026-12-17: a retake could only be refused). One changed outside the
   runs stays.
4. **Changed**, most changed first.
5. **Only noise**: within noise of `HEAD`'s, the file stays.
6. **Unchanged**, collapsed.
7. **Program windows: PNG only** (owner, 2026-11-01): a running program's window, which Windows
   draws, so there is no page to draw an SVG from (svgVerdict's `window`, `WINDOW_WHY`). One whose
   PNG changed or was added stays in that group; the *No SVG* filter leaves them out, and their
   page offers no replay.
8. **Added**, **deleted**.
9. **Needs a retake** (owner, 2026-11-01): pictures a replay could not draw again from their
   bundles (`retake` events), whatever their PNG's verdict, until a later run gives them one.
10. **Failed**.

Also a row of counts, filters (all, needs a look, PNG updated, overridden, no SVG), and **Resume
at *n* of *m***.

**PNG updated** (owner, 2026-12-18: "I want to be specifically able to go through the updated
ones, not every one that needs a look") is a second queue beside Needs a look: the pictures whose
chip says *PNG: updated* (`isUpdated`), whatever group each is in, in path order, so that a
decision that moves a picture between groups leaves the order as it was. It has its own **Resume
at** (`updatedPlace` in `session.json`).

### All pictures

Every picture `shoot_docs.mjs` takes, as the working tree has it, whatever any session did
(owner, 2026-11-01: after a commit the overview is empty, and the pictures with no SVG are worth
seeing). The pictures are the table's (`shoot_docs.mjs --list`, which starts no IDE; a shot of a
program's window says `window: true`, and a shot whose take and table disagree fails). A card
shows the PNG, whether it has an SVG, the manifest's build and allowances, and for a picture with
no SVG why: the table's for a window, else the newest SVG verdict that says (owner: no drawing;
`noSvgReason`), else "unknown". The No SVG group has **Judge their SVGs again from their
bundles**, a replay with `--recheck`. A card opens the picture's page of verdicts when the
session has one, else a plain page: the baseline's picture, the file, its SVG, why it has none,
and Retake and Replay.

**The images no shot takes** (owner, 2026-11-06) are in a group *No automated capture*: every
image under docs (`imagesUnder`) that is not a shot's PNG, SVG or light picture. They are there
to look at: no selection, no run, no chip, the file at its own size (a shot is 2x, shown at
half). Left out (`NOT_LISTED`, owner): what a script makes, a diagram's SVG beside its DOT, the
build's Gantt chart, a video's poster frame, the favicon. The file routes and the plain page take
any image type; a review's actions still take only a PNG or an SVG (`isDocsPath`).

### Detail

One picture: previous and next (in the overview's order, within the filter it was opened from),
its place, and the keys j and → for the next, k and ← for the previous (owner).

**The pager stays in the list the page was opened from** (owner, 2026-12-04): a decision that
moves the picture to another group leaves its place and neighbours as they were. Opened with a
filter the page keeps it (`?filter=look`); opened from a group its address names it
(`?group=look`). `pinnedList` (`lib/shot-review.mjs`) puts the picture back in that group; from
PNG updated, a picture a decision takes out stays in its place by path (`pinnedByPath`).

- **The comparison**: `HEAD` and the capture side by side, a swipe, blinking, the difference map,
  and the SVG against the PNG with its own map; below, a **loupe** for each region of change.
- **The PNG row**: the verdict and reason, the choice *keep old / take new* (not offered when the
  capture is HEAD's picture byte for byte), and the parameters (noise levels, share, rectangles
  left out, drawn on the picture). Changing a parameter applies it and judges again at once;
  there is no preview of an allowance's verdict without applying it.
- **The SVG row**: the share strongly off, the verdict, the choice *accept / no SVG*, and the
  parameters. When the SVG stays with its PNG (the PNG not written), the choice is *accept this
  SVG in place of the file's* alone, which writes it (owner, 2026-11-01): a refusal would refuse
  the run's SVG, not the file's. When the PNG goes back to `HEAD`'s, the row is greyed out and
  says the SVG goes back with it (an SVG changes with its PNG, owner,
  [WIP.Screenshots.md](WIP.Screenshots.md#pictures-as-svg)). A click on any of the row's three
  pictures opens a zoom of that place in all three (owner, 2026-11-01; `zoomedTrio`, the page
  script's `renderZoom`), at the device size, enlarged 2 to 16 times without smoothing.
- **An animation's frames** (owner, 2026-12-24; `filmHtml`, the server's `filmOf`), above the
  comparison, which for an animation is of the strip of its frames
  ([WIP.Screenshots.md](WIP.Screenshots.md#stop-frame-animations)):
  - both animations **playing**, the one judged against and the capture, each as the file it is
    (`?play=1` on a file's address; without it an animation is sent as its strip);
  - a **filmstrip**, a frame's picture cut from the strip, with its number, its step's name, its
    time and a chip for what the verdict's `frameChanges` says of it (same, changed, added,
    another time); frames only the old animation has are named in a line above;
  - a click on a frame opens the page with that frame chosen (`?frame=<n>`, from 1, beside the
    filter or the group): **the comparison a PNG has**, side by side, swipe, blink and a
    difference map the page's script draws, of that frame and the one it was held against
    (the verdict's `pairs`: the frame of the same name), each sent as a PNG (`?frame=<n>`,
    from 0, on a file's address), with a loupe for each region of change that lies in it.
  The decision stays the whole file's. The page of a picture no run reported shows the file's
  frames the same way, with nothing to hold them against. Animations with no change are a
  group of their own in the overview and on All pictures, as program windows are, and the
  *No SVG* filter leaves them out; their chips say "Animation" for "PNG" and none for the SVG.
- **Retake this picture** and **Replay its SVG**: a run of one picture. An animation has no
  replay. Replay is greyed out,
  with the reason, when the bundle cache has no bundle of the picture: a bundle goes there only
  with the SVG drawn from it (a retake whose PNG stays writes one only when the SVG it drew is the
  file's to the byte, line endings aside, `bundleFollowsSvg`, or when the cache's bundle cannot
  draw the picture again, `staleBundle`; owner, 2026-11-02). Accepting a run's SVG puts its
  bundle there. A picture's page fetches itself again on an update that says the runs changed, not
  only on one that names it, since its run buttons wait for a run to end.
- **Back to the tool's verdicts**.

### Runs

The session's runs, newest first, each with its kind, options, the command line it is the same as
(so it can be run from a terminal), and while it runs a progress bar per job and **Stop**.

- **Remove** (on a run that has ended) undoes it as if it had not run (owner): each picture it
  held is put back as its layer found it, later runs' layers on it applied again from there,
  judged anew (the applier's `undo`), its record moves to the session's `removed` (so its number
  is never given again), and its folder is deleted. **Forgetting a run while leaving its writes
  under `docs/` is not offered**: a picture only it changed would be changed outside the runs,
  which the commit leaves out. A running run is stopped first; while a clean-up runs or a commit
  is under way, Remove waits. A picture that cannot be put back keeps the run. A clean-up keeps
  no layers.
- **Retake what failed (N)**, on a retake that ended with failed pictures (a failure reported, a
  job that failed before reaching them, or a staged verdict that says so): a new retake of
  exactly those pictures, with the run's `--svg`, its `--drover` (owner, 2026-12-16) and its IDE
  (by build; disabled when that install is gone). A run that named no IDE is retaken on the build
  its run event records. **Continuing the failed run itself is not offered** (owner): its layers
  would come after a later run's, and a run has one start, one end and one summary. A replay
  that ended with failed or needs-a-retake pictures has it too (owner, 2026-11-01), on the newest
  install, since a replay runs no IDE.
- **Drover**: that one, and **Retake this picture**, go through Drover when the tool was started
  with `--drover` or the session's newest retake went through it; the form's box is then ticked,
  and a box ticked once stays ticked.
- **Share IDEs** (unticked, `--no-share-ide`) and **Through the pipe launcher**
  (`--pipe-launcher`) are two more boxes of the retake form, set from the web page only, never
  from the command line (owner, 2026-12-21). Share IDEs is ticked at the start, shared IDEs
  being `shoot_docs.mjs`'s default; the pipe is not. Then each follows the session's newest
  retake as Drover's box does, and Retake what failed keeps the failed run's. The launcher is the
  installed tblaunch, found by `scripts/lib/tblaunch-install.mjs`: the newest contract, 50 or
  later, under the main checkout's `.claude/*/out/launcher/installed.json`, with the client module
  from the same checkout (`tools/tb-control.mjs`), which the tool puts in `TB_PIPE_CLIENT` for its
  runs. The program and the client change together, so they always come from one install (the
  launcher session). There is no stable place for the install yet: when one is decided,
  `tblaunch-install.mjs` changes, and nothing else. When none is found, the box is disabled and
  says why.

A form starts a new run: **Retake** (`shoot_docs.mjs`; the IDE from the installs found, the newest
offered when newer than the baseline's; `--only` or the selected pictures; SVG; jobs), **Replay**
(`replay.mjs`, `--only`, `--recheck`) and **Clean up** (`--cleanup`, its `--dry-run` shown first).

### Commit

What the session changed, counted, with other working-tree changes listed as left out. **A picture
changed outside the runs that no review has kept or put back holds the commit back** (owner,
2026-11-09; `undecidedRefusal`): Commit is disabled with the reason, so that once the tool has
committed, no picture under `docs/` differs from HEAD. The message is one line by default
("Screenshots retaken on BETA 1501: 39 pictures changed, 3 kept at HEAD by review; 35 SVGs written
(2 by allowance), 1 removed"), can be edited, and **Back to the default message** is enabled once
it differs. **Commit** commits the session's own files and nothing else, named one by one (added
files added first, a removed SVG committed as a deletion). Never `--no-verify`, and no trailers
(WIP.md, Don'ts). A commit closes the session: the new commit is the next session's baseline, and
the old one is archived and can still be opened.

**A clean-up's pictures are not the session's to commit**: a clean-up puts a picture back as the
baseline has it, and the session is committed only while its baseline is HEAD, so git reports
nothing; with HEAD moved, committing them would undo the pictures of the commit made outside. A
PNG kept at HEAD by a review has nothing to commit either, but its decision is in the manifest,
which is, and the message counts it.

## The queue

Changed pixels are grouped into connected regions (gaps of up to 4 device pixels closed first),
and every region is eroded by 2 device pixels. A fringe (a line 1 to 3 px thick along an edge) or
a caret is gone after the erosion; changed text, or a part the SVG lacks, is a block and part of it
survives. **The closing is what makes text a block**: a stroke of the IDE's text at 2x is 2 or 3
px thick, so erosion alone takes every stroke of a word. A region survives with a core of 16 px or
more (`SURVIVES`). A PNG's regions count every pixel that differs at all, not only those beyond
noise (a retake on a new build often shifts a colour by a few levels over a whole window, which
counted beyond noise reads as noise). A capture kept as within noise counts the pixels 2 levels
off or more instead (`FAINT_LEVEL`, owner, 2026-10-31). An SVG's regions count the pixels at its
bar's levels. A picture is in **Needs a look** when:

- **PNG**: the tool took the new capture but nothing survives (most likely noise) or what survives
  is small (a real change small enough to miss); or the tool kept the old picture as within noise
  (`noise`, or `restored` to `HEAD`'s) but something survives at `FAINT_LEVEL` (owner, 2026-10-31;
  `pngLook`'s `faint`), which *keep old → take new* is for; or the tool kept it only by the
  thin-change rule, which the noise rule without it would have taken (`thin`, while that rule is
  new: see [Open](#open)). Its regions are those of the capture against the picture it was found
  within noise of (`reviewPicture`).
- **SVG**: the tool accepted it but something survives; or the tool rejected it and nothing
  survives (fringes only, most likely acceptable).

A decision a review made about other bytes of the picture sends it back too. "Small" is at most
two surviving regions (`WORD_BLOCKS`) of at most 1,200 px of core each (`WORD_CORE`). The same
regions give the loupes. The closing, the erosion and `SURVIVES` are in `scripts/lib/shot-change.mjs`,
since the thin-change rule measures with them too (`shot-queue.mjs` exports them again); "small"
is the queue's own (`shot-queue.mjs`).

## Remembered overrides

Two kinds, which last for different times:

- **A decision override** ("keep old", "accept this SVG") is tied to the exact files it was made
  on: the capture's hash for the PNG, the SVG's and its PNG's hashes for the SVG. A later capture
  with other bytes goes back to the queue, showing the decision. So a PNG decision mostly lasts
  within a session; an SVG decision lasts through replays.
- **An allowance** changes a parameter for one picture and one theme (a PNG's noise levels, share
  or rectangles left out; the SVG's likewise). It stays across retakes until removed. A rectangle
  is in the picture's device pixels, drawn by hand and shown on the picture, so that a layout that
  moved shows it misplaced. It is the manual counterpart of a shot's `unsteady` regions; both
  reach `withinNoise` as `rects`.
- **An automatic allowance: the title text of a program's window** (owner, 2026-12-18). A window's
  title bar comes out with its font at another size from one take to the next. A picture of a
  program's window, which the manifest records with a `scale` of its own (1.5, or 1 for a box
  drawn at 96 DPI; a page picture's is 2 and not recorded), has its rule's `captions` set to that
  scale (`pngRule`), and `withinNoise` leaves out the title text of every window it finds
  (`withCaptions`, `scripts/lib/shot-change.mjs`; `captionTextRects`, `shot-caption.mjs`, whose
  header says how a caption is found). Nothing is stored: it is worked out from the pixels at each
  comparison. Page pictures never have it. **The scale judged with is the capture's**
  (`entryAtScale`, in both `shoot_docs.mjs`'s `keep` and the applier's judging again), not only the
  manifest's: judging again puts back what the picture held, a held entry with no build has its
  scale cleared too (`unhold`) and putting one back restores the scale alone
  (`openManifest(...).setScale`), or a program window's picture would be judged as a page picture
  and the page resized to a page picture's size. Change regions leave the captions out too, and
  cards say "PNG: title text left out"; the Changed group's order still counts them.
- **An automatic allowance: a program window's text caret** (owner, 2026-12-21: "The caret has
  been a pain point. I would like an automatic allowance for it."). PrintWindow pictures the
  blinking caret on or off by chance. Each capture asks Windows where the window's caret is
  (`GetGUIThreadInfo`; `carets_of`, `scripts/lib/tb_windows.py`, in the window's own DPI context),
  `captureWindow` answers it as `carets`, `shoot_docs.mjs` carries the places with the picture
  through `crop` and every step that lays pictures together, and the capture is judged with them
  added to the rectangles left out (`entryWithCarets`, `shot-policy.mjs`). Nothing is stored: the
  verdict carries them (`pngVerdict`'s `carets`), a review's judging again reads them there, the
  Changed order leaves them out, and the card says "PNG: caret left out". Two captures in a row are
  equal when they differ only there (`sameOutside`), so `STABLE_GAP` is 200 ms. A manual allowance
  that only covers a caret is not needed.

Both are kept in **the manifest**, with the build each picture was taken on. **The command-line
tools read it too**: `shoot_docs.mjs` and `replay.mjs` judge with each picture's allowances and
honour its decisions, so that a terminal run and a tool run come out the same. It is
**`test/shots/manifest.json`** (owner, 2026-10-31), outside `docs/` so the publish allowlist never
meets it, read and written by `scripts/lib/shot-manifest.mjs` alone (its header has the format and
an example). A picture of each theme is an entry of its own (`X.light.png`). Shares are
percentages as the rules are stated. `build` is written when a capture is written to `docs/`,
stays when the file stays (noise, restored), and goes when the file is removed (a light picture
with the dark one's pixels, a `once` picture's light file); a picture with no entry shows "build
unknown". Only what differs from the defaults is stored, the file is written only when it changes,
in a fixed order, and with the line endings it had (LF for a new one), so a CRLF checkout does not
show it modified. An SVG's bar is at any level from 1 to 255, and `svg.ignore` takes rectangles as
`png.ignore` does. The manifest is read and written only for the default `--out`. A light picture
decided "new" is kept even with the dark one's pixels; one decided "old" is still found to be the
dark one by the rule.

## Sessions

A session is a folder in the gitignored `.shot-review/` (beside `.svgshot-bundles/`; it can hold
the user name): `session/session.json` (the baseline commit and build, the runs, every decision,
each queue's place), `session/lock` (the holder's process id), and `session/runs/<n>/` per run:
`stage/`, `events.jsonl` (each event, for what the stage does not hold) and `log.txt`. Closing the
tool loses nothing; opening it again opens the session, a run that had not ended marked
interrupted. A commit archives it into `archive/<id>/`.

**Every checkout of the clone shares one `.shot-review/`, the main checkout's** (owner,
2026-11-22). A worktree still has a session of its own (its runs write under that checkout's
`docs/`), in `.shot-review/checkouts/<name>/` (`<name>` the folder under `.git/worktrees/`); the
archive and the ledger are the shared folder's (`reviewRoots`, `lib/shot-session.mjs`). **Why:**
WIP.md's worktree workflow removes the worktree once `staging` has its commits; with a
`.shot-review/` inside each worktree, removing it deleted the session and its verdicts, and
pictures reached `staging` with nothing to show of their review.

## The ledger

`.shot-review/committed.jsonl` holds a line for each commit the tool makes, written before git
commits (`recordPictures`, `lib/shot-ledger.mjs`): each picture file of the commit with the git
blob it will have, or null for one it removes. A blob survives the rebase the worktree workflow
does before its fast-forward; a commit hash does not.

**`staging` moves only to commits whose screenshots are on record** (owner, 2026-11-22).
`.githooks/reference-transaction` runs `node scripts/shot_ledger.mjs --hook` when a transaction
moves `refs/heads/staging`, in the `prepared` state (the one in which a hook can still refuse).
`unrecordedPictures` lists the newest state of each screenshot file (a PNG the manifest names, and
its SVGs) in the commits the new tip reaches that neither the old tip nor a remote-tracking ref
does, whose blob no line holds. The hook covers a fast-forward, a reset, a rebase that ends on
`staging` and a commit made on it.

- **Published commits are left out** (a remote-tracking ref holds them). A branch pushed before it
  is merged would therefore pass; pushing is the owner's alone (WIP.md, Don'ts).
- **A picture outside the manifest is not checked** (vendored attachments, hand-made images).
- **`SHOT_LEDGER_ALLOW=1` and `shot_ledger.mjs record` are the owner's**, never a session's. A
  session that meets the refusal takes or reviews the pictures through the review tool in its
  checkout and commits them from it.
- **A worktree made before the hook has no `scripts/shot_ledger.mjs`**, and the hook (run from
  the top of whichever tree the command runs in) lets it through. Staging is fast-forwarded in the
  main checkout, which has the script.

## Runs

**The tool runs the command-line tools as child processes**, never their code in its own process:
`shoot_docs.mjs` is a script with effects at the top level (the registry tidy, `exitOnCrash`, exit
codes), and one code path for both is the point. Two options serve it:

- **`--stage <dir>`**: write nothing under `docs/`, nothing to the manifest and nothing to
  `.svgshot-bundles/` but the fonts' cuts in its `subsets` (a cache); write each candidate into
  `<dir>` instead (capture, SVG accepted or not, bundle, difference maps, strength map, verdict).
  **The tool is then the only writer under `docs/`**: it applies each verdict and each override
  through the same code the command-line tools use (`applyPicture`), one picture at a time, so an
  override and a run never write one picture at once.
- **`--events`**: a line per event on stdout, `@@shot-event {json}`, beside the lines meant for a
  person; the tool sends them to the pages over server-sent events. **The browser holds one stream
  for all the tool's pages**: the page that holds the Web Lock `shot-review-events` holds it and
  passes each update to the others over a BroadcastChannel of that name, the lock passing on when
  the page goes. Reason: a browser opens six HTTP/1.1 connections to a host at most, and a stream
  per page would leave a seventh page, or its pictures, waiting for minutes. A shared worker cannot
  do it: in the desktop app's browser pane (Electron 44) a shared worker's `fetch` and
  `EventSource` never reach the server. A picture is answered with an ETag and 304.

**Only a page that is shown holds the event stream** (owner, 2026-11-11): the lock is taken only
while `document.visibilityState` is "visible" and given up when hidden, with one fetch when shown
again; a stream the browser closed is reopened 2 s later; one that comes back after the server was
away fetches every page. A page holding the lock in a tab Chrome froze passes nothing on, and
every other page waits for the lock behind it.

**Each page says whether it follows the runs** (owner, 2026-11-11), so that a stream that stopped
is not taken for the tool's fault. The server sends a `ping` every 5 s (`createSseChannel`'s
`ping`, `lib/sse.mjs`, off for the builder's live reload), which the lock holder passes on
(`{kind: "update" | "ping" | "away"}`). A chip at the foot of every page (`#live`) says **live**,
or that the server does not answer (connecting again), or has sent nothing for N s, or, on a
shown page that has heard nothing for 15 s while another holds the stream, that this page has
taken the stream over (the lock with `steal: true`; the other closes its stream when it runs
again).

**Stop** is a line on the child's stdin: the child takes no further shot, finishes the one in
hand, ends its IDEs and puts the registry back, as at its normal end. Killing would skip that, so
a kill is offered only after a stop has not ended it, with that warning.

**A run is never `detached` on Windows.** There `detached: true` is `DETACHED_PROCESS`: no console
at all, so every console program it starts without `windowsHide` (`git` in `shot-revision.mjs`,
PowerShell, `reg`) opens a console window on the user's desktop. `windowsHide` with no stdio
inherited, as the lane runner spawns its children, is `CREATE_NO_WINDOW`: a console of its own with
no window, inherited by those programs, which the terminal's Ctrl+C does not reach. `startRun`
spawns that way (detached elsewhere only), and the `git` calls of `shot-revision.mjs` pass
`windowsHide` too (owner).

**A browser retake is `chromeshot.mjs --take`**, a run like the others (`--stage`, `--events`), a
capture going through `decidePicture`, `reviewPicture`, the stage and the verdicts. `runOf` makes
any retake of a picture of `chrome/shots.mjs` one; a retake of those and of the IDE's together is
refused, being two tools. It differs in waiting for a person: its `run` event has `setup:
"browser"` jobs, `await` says what it waits for and `refused` why a capture was no good, and a
refusal is no failure (the picture is waited for again; Stop ends the wait). A refusal names what
a look at the picture finds late: one theme, no marks, a dragged rectangle, or another repository.
Its verdicts carry `build: null`.

## Factoring

The rule: **the tool decides nothing and writes nothing by code of its own.** It runs the
command-line tools, and reads and writes through modules they call too. The modules, each of whose
headers has its API and rules:

| What | Module |
|---|---|
| The noise rule (`withinNoise`, its constants, regions: `strengthOf`, `shareOff`, `changeRegions`) | `scripts/lib/shot-change.mjs`; `pngsNear` in `shot-change-png.mjs` |
| A PNG's and an SVG's verdict (`decidePicture`, `decideSvg`, `svgFollowsPng`, `pngRule`, `svgRule`, `SVG_FAITHFUL`) | `scripts/lib/shot-policy.mjs` |
| The queue's rules (`pngLook`, `svgLook`, `reviewPicture`, `reviewSvg`, the queue constants) | `scripts/lib/shot-queue.mjs` |
| The review decisions that can no longer apply (`staleDecisions`, `pruneDecisions`), for the overview's button and `shot_prune_decisions.mjs` | `scripts/lib/shot-prune.mjs` |
| A run's stage, events and verdict shapes | `scripts/lib/shot-stage.mjs`; stop protocol in `record-lines.mjs` |
| The manifest | `scripts/lib/shot-manifest.mjs` |
| Writing a verdict (`applyPicture`, `applySvg`, `restorePictures`, `dropPicture`) | `scripts/lib/shot-apply.mjs` |
| A bundle into the cache | `copyBundle`, `BUNDLE_CACHE` in `scripts/svgshot/bundle.mjs` |
| The git listing, commit | `scripts/lib/shot-revision.mjs` (`changedPictures`, `workingChanges`, `commitPaths`) |
| A child's report | `scripts/lib/record-lines.mjs` |
| The pages' HTML, server-sent events, installs, a PNG's size | `shot-views.mjs`, `lib/sse.mjs`, `tb-install.mjs`, `png.mjs` |

Rules the headers cannot state:

- **What stays in `shoot_docs.mjs`'s `keep` and `keepSvg`**: the counts, the lines it prints, the
  `--diffs` pictures, the bundle written, the user-name check, and the rule that an SVG stays as
  it is when its PNG was not written. With `--stage`, `keepSvg` judges and stages the SVG of a
  picture whose PNG is not written too, so that a review that takes the capture can write the SVG
  as judged; the lines printed are the same.
- **`diffSvg` returns `strength`**, a byte per device pixel of the clip (the distance with the
  one-pixel shift allowed), from which `stats.pct8`, `pct32` and `pct96` are `shareOff`.
- **`builder/` keeps its own PNG-size readers** (`theme-pictures.mjs`, `vendor-assets.mjs`):
  `builder/` may import nothing under `scripts/` but `impexp.mjs` (`biome.jsonc`).
- **A chip shows a PNG look's `why` as it is**, but `earlier` as *decided before, other bytes*
  (`LOOK_LABELS`, `shot-pages.mjs`), since beside *PNG: updated* it read as a second state.

A change to a shared module is made with no change in behaviour first, in a commit of its own,
before the tool uses it, and checked as [Checking a move](#checking-a-move) says.

### Checking a move

`shoot_docs.mjs` cannot run in a gate. A change that touches what it decides or writes is checked
by its unit tests in `test/svgshot.test.mjs` (pure functions) and by these runs, before and after,
in a worktree (they write under `docs/`; `git checkout -- docs` after each). Every state line must
be the same, bytes and percentages aside. The setups (`no-project`, `projects`, `project`) do not
need the built site.

```sh
node scripts/shoot_docs.mjs --svg --only "Menu_Tools|Close_Question|Menu_File" --jobs 2
```

All `unchanged` (one light picture may be `unchanged but for a capture's noise`). Then, with
`Menu_Tools_IDEOptions` alone (`--only "Menu_Tools_IDEOptions" --jobs 1`):

- `Menu_File.png` copied over `Menu_Tools_IDEOptions.png` and `Menu_Tools_IDEOptions.light.svg`
  deleted: the dark picture `restored as HEAD has it`, its SVG `as HEAD has it`, the light SVG
  `new`.
- The same copy, with `--against-disk`: the dark picture `updated` and its SVG `updated`.

The same runs with `--stage` must print the same lines, write nothing under `docs/` (`git status`
clean) and stage verdicts that say the same.

Read the whole log, not lines filtered out of it: an error raised in the page arrives with the
page's own stack on the lines after `FAILED`. A tab the IDE is still loading or saving shows a
spinner in place of its close icon (`progressSpinnerIcon`, `ide/main.js`), so `closeTabs` waits
for the icon with a MutationObserver (`tabCloseIcon`).

## Where the code is

Every module's header says what it does; this is the map, with the rules it has to keep.

| Part | Where |
|---|---|
| The tool | `scripts/shot_review.mjs [--port N] [--retake <regex> \| --replay <regex>] [--jobs N] [--ide <exe>]`; command-line cases in `scripts/lib/cli-cases.mjs`. Ctrl+C stops the runs by their stdin and waits; a second kills them |
| Session | `scripts/lib/shot-session.mjs` |
| A run, and a run from a request (`runOf`) | `scripts/lib/shot-runs.mjs` |
| The model (pure) | `scripts/lib/shot-review.mjs` |
| The pages | `scripts/lib/shot-pages.mjs` over `shot-views.mjs` |
| The server | `scripts/lib/shot-server.mjs` |
| The git reads | `scripts/lib/shot-git-worker.mjs` |
| Applying verdicts, holding what a picture held | `scripts/lib/shot-verdicts.mjs` (`createApplier`) |
| Declared sizes | `scripts/lib/shot-sizes.mjs` |
| Terminal runs handed to the tool | `shot-front.mjs`, `shot-host.mjs` |

Rules the code's headers do not carry:

- **A run is spawned from the repository's root**, hidden, on a console of its own that the
  review tool's Ctrl+C does not reach (so that the run puts the registry back), its events
  appended to `events.jsonl` and its other lines to `log.txt`.
- **The server answers only a request whose Host is the loopback address at its port**, and **a
  POST is refused unless its Origin is the server's own and its body JSON**, since a page of any
  origin can send a form to the loopback address.
- **The pages never wait on git** (owner, 2026-11-11): read on the server's only thread (12 git
  processes, 1 to 2 s), the reads held a run's events in its pipe behind the pages. They run in a
  worker (`startGitReader`); `kept(read, fallback, onChange)` serves the last value at once.
- **A page fetches itself again 400 ms after an `update` that names a picture it shows**, once in
  400 ms at most, one fetch at a time (owner, 2026-11-01: a fetch put off by each update never
  happens while a replay reports several pictures a second).
- **Arrivals are applied one per turn of the event loop** (owner, 2026-11-01): a replay's
  arrivals (each 0.1 s or more) would otherwise hold every request up for the replay's length. A
  run that has exited stays live until its arrivals are applied.
- **An error whose code says another process holds the file** (UNKNOWN, EBUSY, EPERM, EACCES)
  names the holders from Windows' Restart Manager (`holderText`, `scripts/lib/file-holders.mjs`,
  owner, 2026-12-04).
- **Before a run's verdict on a picture is applied, `holdPicture` keeps its PNG, SVG, bundle and
  manifest build in `runs/<n>/held/`**; putting a picture back as its first layer found it undoes
  that layer and every later one, which is how a decision is applied and a run removed.
- **Every action changes the manifest, then `rejudge`s from the run the verdict is about.**
  `/api/judge` (`judgeAll`, owner, 2026-12-18) judges every picture with a verdict again, or every
  program window's, one at a time, naming any that fail and going on: for after the tool's rules
  change, without a retake.
- **Changed outside the runs**: `changedPictures(..., {svgs: true})` against the baseline;
  `reviewPictures` marks each file no layer wrote (`wroteOf`) as `outsideParts`, in the group
  `outside`. Every comparison on a page is `compareHtml`'s: side by side, a swipe, blinking and a
  map (owner, 2026-11-09: without them a change is almost impossible to see); an SVG's map is drawn
  by the page, since the server cannot draw an SVG. **Keep it as it is** records the files' hashes
  (`"absent"` for one removed) in `session.json`'s `outside`, holding while the files hold those
  bytes; **Put back the baseline's** writes the baseline's file (an SVG through `git restore`) or
  removes it, and applies every layer again from there (`putBack`).
- **Moving to HEAD** (`session.moveBaseline`) changes no file, so it is undone by moving back
  (`moved` records `fromHash`; the overview offers **Move back**). A verdict judged against another
  baseline's revision gets the look `baseline` only when `changedBetween(a, b)` (one `git diff
  --name-only` per pair of commits, kept) says the picture differs: judged by the baseline alone,
  a move to a commit that changed only code would send nearly every verdict back to the queue.
  `shot_review.mjs --retake` passes `--against <baseline>`, so a run judges against the session's
  baseline whatever HEAD is.
- **One run at a time**: `start` refuses while a run is live, because a picture's layers are
  applied in the runs' order. While a clean-up runs, a review's actions and the move to HEAD are
  refused; a clean-up (tool `cleanup`, not in `STAGED_TOOLS`) has no stage or events, only a log.
  Kill is offered only once a stop has been asked for.
- **Selecting pictures**: a checkbox on each card (browser `localStorage`) and on each group's
  heading (owner, 2026-11-01), which selects every picture the group shows or none, mixed while
  some are; the runs page's forms take the selection in place of a pattern.
- **A commit** (`commitPlan`, `commitMessage` in `shot-review.mjs`; the server's `commit(body)`) is
  refused while a run runs, while HEAD is not the baseline (the session is moved first), when
  `body.files` is not the list the page was drawn with, or for an empty message. An SVG is "by
  allowance" when its picture's entry changes its bar and its `stats.pct96` is not below
  `SVG_FAITHFUL`. A PNG counts as kept at HEAD only when its decision is "old". `commitPaths` is
  `async` (owner, 2026-11-01: the commit runs without blocking): git is spawned with stdio piped
  and its window hidden, and while it runs the server answers every request from
  `committing.plan`, with run buttons, reviews, the move to HEAD, runs and a second commit
  refused. Ctrl+C waits for the commit under way. Two short waits are left on the server's thread
  (the checks before git, `onCommit` after); making them asynchronous is not worth it.
- **Closing the session** (`session.archive`) moves `session/` to `archive/<id>/session/` (`<id>`
  the commit's short hash); `shot_review.mjs --archived <id>` opens one `readOnly`: no lock, no run,
  every POST refused (403).
- **The page of every picture**: `/picture/<out>` falls back to the plain page for a picture of
  the table no run reported; the table is read when `/all` is first asked for, again after
  `SHOTS_FRESH` (30 s), one read at a time; verdicts from archived sessions are read once each.

**Tests and documentation.** `test/shot-review.test.mjs` holds the tool's suites; the modules it
shares with the command-line tools are tested in `test/svgshot.test.mjs`. It is a step of
`test.bat`, of the `run-gates` action, of Tools.md's list and of Building.md's command, with an
entry of its own in `Tools-Toolchain-Tests.md` and a row in WIP.Build.md's roster. The tool is
`shot_review.mjs` in `Tools-IDE.md`, node `i10` in `Tools-Groups.dot` and `t29` for its tests, a
line on the landing page, and WIP.md's *Which file to open* row.

## One way to take pictures

Rules (owner, 2026-11-09), so that a retake from a terminal shows in the tool like any other run,
and the tool's commit leaves nothing behind:

1. **Every screenshot run is a run of the session**: `shoot_docs.mjs`, `replay.mjs`,
   `chromeshot.mjs --take` and `--cleanup`, typed in a terminal or started from the tool. A
   terminal run hands itself to the tool when the tool is open for the checkout, and otherwise
   opens the session itself (owner: open it itself, not refuse), runs the code the tool runs and
   records the run. There is no mode that writes under `docs/` outside a session.
2. **The tool shows every picture file that differs from the baseline**, PNG and SVG, light
   pictures included: each is explained by what a layer of the session wrote, or shown as changed
   outside the runs with Keep and Put back.
3. **After a commit from the tool, no picture under `docs/` differs from HEAD**: the commit takes
   what a review kept, and waits for every picture changed outside the runs to be kept or put
   back.
4. **When a picture's size changes, the tool updates its pages' `{:width height}`** in the same
   commit (owner: make the edits), and a build check fails a shot whose declared size is not its
   pixels' half.

And (c), owner: **a checkout's bundle cache is filled from the main checkout's** on first use
(`git rev-parse --git-common-dir`), so that a new worktree does not redraw every SVG whose bundle
it lacks. The cache is never committed: a bundle can hold the Windows user name. `seedBundleCache`
in `scripts/svgshot/bundle.mjs`, called through `defaultBundleCache`, copies only when the
worktree has no cache at all (one emptied has been used), never links (writeBundle rewrites a file
in place), and copies into a folder beside it renamed into place, so a copy cut short leaves
nothing that looks used.

**Rule 1, every run a session run.** `sessionRun` (`scripts/lib/shot-front.mjs`) is called by
`shoot_docs.mjs` (before the clean-up block for `--cleanup`, after the IDE is found for a retake),
`replay.mjs` (after the cache check) and `chromeshot.mjs` (after the revision is read): after every
check that needs no IDE, so that a mistake in the command line is said as before and no run is
recorded for it (`check_cli`'s cases reach none). It returns at once when the run writes nothing
under `docs/` (`--stage`, `--out` elsewhere, `--list`, `--cleanup --dry-run`, a replay's shard) or
is a session's run already (`SHOT_SESSION_RUN`, set by `startRun` in its child). The tool writes
`.shot-review/server.json` (`{pid, port}`) once it listens (not for `--archived`) and removes it as
it closes; `handToTool` POSTs to `/api/terminal-run` with the tool's own Origin and follows
`/api/run/<n>/follow` until `@@shot-exit {exit}` (Ctrl+C posts the run's stop, a second its kill);
with the tool closed, `runHere` takes the session's lock (a refusal names the holder), opens the
session, applies verdicts left unapplied, runs through the host, prints the lines on the stream they
came on and gives the lock back. `terminalRunOf` keeps the command line as typed, adds `--against
<baseline>`, and refuses `--stage`, `--events`, `--diffs`, `--bundles`, `--out`, `--against-disk`
and an `--against` that is not the baseline. `chromeshot.mjs <capture>...` takes `--stage`,
`--events` and `--against` too, each capture a job; its file paths are passed as full paths, since
a run starts in the repository's root.

**An SVG that draws the same pixels is the same picture** (owner, 2026-11-09): keep.mjs's
`sameSvgAs`, asked before an SVG is written, draws the SVG as `diffSvg` does beside the baseline's
and then the file's and compares them exactly, with no tolerance (a tolerance would bring back the
threshold this tool exists for). The same as the baseline's: its bytes go back (`restoreSvg`,
through git), state `restored`, counted as the session's write and grouped as Only noise. The same
as the file's: it stays. A staged verdict says so (`same`), and the applier honours it only while
that still holds.

**Rule 4, the declared sizes** (`scripts/lib/shot-sizes.mjs`):

- `shownSize([w, h], scale)` is round(pixels ÷ scale); `scaleOf(entry)` is the manifest's `scale`
  or `SHOT_SCALE` (2). The manifest records `scale` only when it is not 2; a program window's
  picture is at 1.5 (a display at 150%), or 1 for the compiler's boxes (a window unaware of the
  display's scaling draws at 96 DPI).
- `shoot_docs.mjs` sets sizes at the end of a run without `--stage`, for each dark picture new,
  updated or restored, and after `--cleanup` for each picture put back; the review tool's applier
  does after each change to a dark picture's file, the index read once per applier. A page that
  starts showing a picture while the tool is open is not in its index until the next session: the
  gate finds it. `withShownSizes` changes only the two numbers, or adds the list, every other
  character kept (CRLF too).
- **At commit**, for each dark PNG committed, each page whose text at the baseline declares
  another size than the file's, and whose working copy git reports changed, is committed with the
  baseline's text with those sizes set, in the working file's line endings (`sizedPages`,
  `commitPaths(root, {contents})`): the file is written, committed, and the working text put back
  whatever git did, a copy kept meanwhile under `%TEMP%\shot-commit-held-*`. A page with other
  changes is listed under Left out too, and its row says "without the page's other changes".
- **The gate** is `scripts/check_shot_sizes.mjs` (in `check.bat` and `run-gates`): every reference
  to a dark picture of the manifest declares `shownSize` of its file. It covers the manifest's
  pictures only, as the owner put it; a picture in the table but not yet in the manifest gets an
  entry the next time a run writes it.

## Open

**The thin-change rule's trial** (from 2026-12-22). The PNG rule keeps a change of thin lines
alone as noise (`thinHolds`; [Why](#why)), and the queue shows each capture kept only so, as
`thin`. **Drop the `thin` reason** (a consultant's advice, adopted with the rule) after two
full retakes across a build change in which no `thin` picture was overridden with *take new*,
one of them with a program window's picture at scale 1 among the `thin` ones: in a window at
scale 1 a stroke is 1 px, so a check box or a radio button changing state might leave no core.
The archive has no such case. `scripts/shot_rule_eval.mjs` scores candidate rules against the
archived sessions ([Tools-IDE](docs/Documentation/Tools-IDE.md#shot-rule-eval)); its row "rule as
shipped" is the rule as `pngRule` gives it, and agrees with A2L below case for case.

**Stale decisions** are removed by the overview's **Remove stale decisions** button (owner,
2026-12-22: the web interface rather than the command line), or by
`scripts/shot_prune_decisions.mjs` ([Tools-IDE](docs/Documentation/Tools-IDE.md#shot-prune-decisions));
both use `scripts/lib/shot-prune.mjs`. A PNG decision whose capture is neither the file nor the
picture's last capture in a session (the open one, then the archived ones) never applies again,
and sends its picture to Needs a look as `earlier` the next time it changes. The button judges
again each picture of the session whose decision went. Use it after a retake on a new build is
committed, and commit the manifest from the commit page. On 2026-12-22 it removed 271 of 362 (240 *keep old*, mostly naming BETA 1052
captures, and 31 *keep new*); 91 remain.

**The owner's measure** (2026-12-22): churn in git is best avoided. A picture is kept as long as
it stays representative of what the software does and does not mislead; nobody compares single
pixels. So a wrong take (churn) costs more than a wrong keep that misleads no one.

**What the first runs found** (2026-12-22, 34 archived sessions):

- Nearly all the reviews' PNG decisions (302 of 323 overrides) are from one review, 84686829 on
  BETA 1052. Later "kept at HEAD by review" counts are mostly those decisions applied again to a
  capture with the same bytes. Most of its overrides were rendering differences that later work
  absorbed: the floor and rim of the noise rule (12-12), the title-text allowance (12-18), the
  caret allowance (12-21). Judged again with today's allowances, 132 verdicts accepted under the
  old rule turn the other way; the tool leaves them out.
- With today's rule (without the thin part) there are no wrong keeps left, and 215 wrong takes,
  nearly all in 84686829: 84 are the panel header's drag-grip dots drawn with other antialiasing
  (one 18 by 24 block, core 52, the same in every panel picture), and 81 have nothing surviving
  the erosion. **The grip dots need nothing more**: all 86 of those pictures were taken in the
  BETA 1060 retake (a8b8e601) and have been `unchanged` in every full run since, so no remembered
  decision holds one back today.
- **Candidate A2**: a capture taken where nothing survives *and* under 2% of the pixels are more
  than 1 level off is kept as noise. It avoids 73 of those takes and keeps 37 captures that were
  taken, about 20 pictures once the repeats across sessions are counted once. Of the 37, 28 were
  accepted in a run and 9 were explicit *take new* decisions of 84686829 (`RightClick-File`,
  `Menu_Run`, `FindReplace_Direction`, `ccCOMCreatable`, each in both themes, and `94490c87`):
  antialiasing on an arrow, a chevron and rounded corners. The accepted ones are program windows
  whose difference is the dotted focus rectangle of a default button or tab, or an active against
  an inactive title bar. None misleads. The share guard lets small icon pictures be taken
  (`Folder`, `tB-*`, `File-Green`: drawn again whole, 8 to 24% of their pixels, no stroke thick
  enough to survive). **The share's value is not fixed by the archive**: six cases lie between 2%
  and 2.7%, and `Toolbox_MoreComponents` (1.7% kept by review, 2.1% taken) and
  `DebugConsole_AutoScroll` (2.2% kept, 2.7% taken) fall on both sides of it. 2%, the low end,
  is the value.
- **A2L, the rule as shipped**: A2, or nothing survives and no pixel is more than the rule's 16
  levels off. It adds 5 cases kept as the review kept them (`ComboBoxW`, `VirtualCombo`,
  `FontCombo`, at 5.4% but 15 levels; `DebugConsole_AutoScroll` twice) and keeps 6 captures the
  BETA 1060 bulk retake took, none more than 13 levels off anywhere (`tB-*.light`,
  `Toolbox_MoreComponents.light`, `DebugConsole_AutoScroll`): no reader sees such a change, and
  it brings both `DebugConsole_AutoScroll` cases to one verdict.
- **The labels are weak evidence**: essentially one review of one build change (84686829), and
  "accepted" in a8b8e601 means a bulk retake of 580 pictures, not each one looked at.
- Taking a capture kept as noise because something survives (B) never agrees with a review: the
  reviews have never overturned a kept-as-noise verdict. The queue's `faint` stays a flag.
- The SVG candidates disagree with the reviews: 29 SVGs left accepted had a surviving region. The
  share bar agrees with the reviews in 1,352 of 1,355 cases, and stays.
