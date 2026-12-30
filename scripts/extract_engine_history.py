#!/usr/bin/env python3
"""The history of the engine, twinDocs, out of this repository's (modules/twinDocs/WIP.Engine.md, phase 8).

    python scripts/extract_engine_history.py --filter-repo <folder> --work <new folder> [--ref <commit>]

Makes a bare clone of this repository in --work and rewrites it there with git-filter-repo, whose
git_filter_repo.py is in the folder --filter-repo names: this repository is only read, and nothing is
pushed. What stays is a file of the engine's at each path it has had, and the commits that touched one:

- a path under modules/twinDocs/ loses that prefix;
- the folders the engine had at this repository's root stay where they were (FOLDERS), less what was
  twinBASIC's in them (NOT_ENGINE);
- in the folders it shares with this site, a file is the engine's when a file now in modules/twinDocs
  was renamed from it, which is read from git, or when DELETED names it: it was deleted since;
- nothing before the first commit of the builder, when Jekyll built the site, but for the work on the
  PDF book, which was in Node before it (FROM_THE_START);
- a commit message loses a Co-Authored-By line (TRAILER), which the repository's policy forbids.

It ends by comparing the root it made with modules/twinDocs of --ref: they have to be one git tree.
Python, since git-filter-repo is a Python module. It goes when the engine is a submodule.

Exit codes: 0 made, and the same tree; 1 made, and the trees differ; 2 not made.
"""

import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE = "modules/twinDocs/"
FIRST_BUILDER_COMMIT = "7c12bd0f3"
# The theme's move. Its docs.scss was docs/_sass/custom/custom.scss, a name this site has used for a
# file of its own since.
THEME_MOVE = "2a16f394f"
REUSED = "docs/_sass/custom/custom.scss"

FOLDERS = ("builder/", "book/", "perf/", "lib/", "docs/lib/")
FROM_THE_START = ("perf/", "docs/lib/", "docs/render-book.mjs")
TRAILER = re.compile(rb"\n*^Co-Authored-By:.*$", re.I | re.M)
NOT_ENGINE = re.compile(
    r"""^(
      builder/(REVIEW-USECASES-.*|census_attributes\.mjs|package-api\.json|package-tests\.mjs|page-baseline\.json
        |symbol-baseline\.(json|mjs)|symbols\.mjs|addin-(index|project)\.mjs|twinbasic\.tmLanguage\.json
        |themes/(Light|Dark|Classic)\.theme|themes/README\.txt)
      |lib/(callout-labels|package-tests)\.mjs
    )$""",
    re.X,
)
DELETED = re.compile(
    r"""^(
      docs/render-book\.mjs
      |docs/Documentation/Fixes(-\w+)?\.md
      |docs/assets/css/(print|rouge)\.css|docs/assets/js/theme-switch\.js
      |docs/assets/images/(dot|mmd)/(pdf-render-pipeline|build-phases|scheduler-dag)\.(dot|mmd|svg)
      |scripts/(build_help_archive|check_pdf_shims_equiv|render_mermaid|lib/pdf-shims-side)\.mjs
      |scripts/convert_em_dash_separators\.py
      |test/fixtures/check-src/.*
      |jobs/(book|typeset|one|one-wide|one-timing)\.job\.json
    )$""",
    re.X,
)


def git(*args, cwd=ROOT):
    run = subprocess.run(["git", *args], cwd=cwd, capture_output=True, stdin=subprocess.DEVNULL)
    if run.returncode:
        raise SystemExit2(f"git {' '.join(args[:3])}: {run.stderr.decode(errors='replace').strip()}")
    return run.stdout.decode("utf-8", errors="surrogateescape")


class SystemExit2(Exception):
    """The history could not be made."""


def old_names(ref):
    """Every path a file now in the engine was renamed from, less those a file of this site has now."""
    alive = set(git("ls-tree", "-rz", "--name-only", ref).split("\0"))
    renames = []
    log = git("log", "--no-merges", "-M50%", "--diff-filter=R", "--name-status", "-z", "--format=", ref).split("\0")
    fields = [f.strip("\n") for f in log if f.strip("\n")]
    for i in range(0, len(fields) - 2, 3):
        if not re.fullmatch(r"R\d+", fields[i]):
            raise SystemExit2(f"git log: a rename expected, not {fields[i]!r}")
        renames.append((fields[i + 1], fields[i + 2]))
    names = set()
    for path in alive:
        if path.startswith(ENGINE):
            for before, after in renames:
                if after == path:
                    path = before
                    names.add(path)
    return {n for n in names if not n.startswith(ENGINE)} - alive


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--filter-repo", required=True, type=Path)
    parser.add_argument("--work", required=True, type=Path)
    parser.add_argument("--ref", default="HEAD")
    args = parser.parse_args()
    if args.work.exists():
        raise SystemExit2(f"{args.work} exists: name a new folder")
    if not (args.filter_repo / "git_filter_repo.py").is_file():
        raise SystemExit2(f"{args.filter_repo} has no git_filter_repo.py")
    sys.path.insert(0, str(args.filter_repo.resolve()))
    import git_filter_repo as fr

    ref = git("rev-parse", "--verify", f"{args.ref}^{{commit}}").strip()
    named = old_names(ref)
    early = set(git("rev-list", f"{FIRST_BUILDER_COMMIT}^").split())
    theme_move = git("rev-parse", THEME_MOVE).strip()
    reused = set(git("rev-list", f"{THEME_MOVE}^..{ref}").split())

    def new_name(path, commit):
        """The path in the engine's repository, or None for a path that is not the engine's then."""
        if path.startswith(ENGINE):
            return path[len(ENGINE) :]
        if commit in early and not path.startswith(FROM_THE_START):
            return None
        if path == REUSED:
            return None if commit in reused else path
        if path.startswith(FOLDERS):
            return None if NOT_ENGINE.match(path) else path
        return path if path in named or DELETED.match(path) else None

    def on_commit(commit, _metadata):
        commit.message = TRAILER.sub(b"", commit.message)
        original = commit.original_id.decode()
        changes = []
        for change in commit.file_changes:
            path = change.filename.decode("utf-8", errors="surrogateescape")
            # A merge's changes are from its first parent, which may still have the engine's file.
            if path == REUSED and (original == theme_move or (original in reused and len(commit.parents) > 1)):
                changes.append(fr.FileChange(b"D", change.filename))
                continue
            name = new_name(path, original)
            if name is not None:
                change.filename = name.encode("utf-8", errors="surrogateescape")
                changes.append(change)
        # a file that moved into the engine's folder under its old name is there once: added, not deleted
        written = {c.filename for c in changes if c.type != b"D"}
        commit.file_changes = [c for c in changes if c.type != b"D" or c.filename not in written]

    args.work.mkdir(parents=True)
    work = args.work.resolve()
    git("init", "--quiet", "--bare", str(work))
    git("fetch", "--quiet", "--no-tags", str(ROOT), f"{ref}:refs/heads/main", cwd=work)
    git("symbolic-ref", "HEAD", "refs/heads/main", cwd=work)

    options = fr.FilteringOptions.parse_args(["--force", "--quiet", "--source", str(work), "--target", str(work)])
    fr.RepoFilter(options, commit_callback=on_commit).run()

    made = git("rev-parse", "refs/heads/main^{tree}", cwd=work).strip()
    wanted = git("rev-parse", f"{ref}:{ENGINE.rstrip('/')}").strip()
    count = git("rev-list", "--count", "refs/heads/main", cwd=work).strip()
    print(f"{count} commits in {work}, from {ref}")
    if made == wanted:
        print(f"the same tree as {ENGINE.rstrip('/')}: {made}")
        return 0
    print(f"NOT the tree of {ENGINE.rstrip('/')}: {made}, not {wanted}")
    kept = set(git("ls-tree", "-r", made, cwd=work).splitlines())
    source = set(git("ls-tree", "-r", wanted).splitlines())
    for line in sorted(kept - source)[:40]:
        print(f"  only in the result: {line}")
    for line in sorted(source - kept)[:40]:
        print(f"  only in the engine: {line}")
    return 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SystemExit2 as e:
        print(f"extract_engine_history: {e}", file=sys.stderr)
        sys.exit(2)
