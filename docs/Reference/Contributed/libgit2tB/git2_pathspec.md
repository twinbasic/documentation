---
title: git2_pathspec
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_pathspec
has_toc: false
---

# git2_pathspec module
{: .no_toc }

Pathspecs: compiling a list of path patterns, and matching it against a path, the working folder, an index, a tree or a diff.

The declarations of libgit2's header `git2/pathspec.h`. libgit2's reference documents each name in C, under [git2/pathspec.h](https://libgit2.org/docs/reference/v1.9.1/pathspec/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_pathspec_free**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_free.html){: #git_pathspec_free } | Frees a **git_pathspec**. |
| [**git_pathspec_match_diff**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_diff.html){: #git_pathspec_match_diff } | Matches the pathspec against the files of a **git_diff**, and gives the matching deltas in *out*, a new **git_pathspec_match_list** freed with **git_pathspec_match_list_free**; **git_pathspec_match_list_diff_entry** reads them. With **GIT_PATHSPEC_NO_MATCH_ERROR** in *flags*, the result is **GIT_ENOTFOUND** when nothing matches. |
| [**git_pathspec_match_index**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_index.html){: #git_pathspec_match_index } | Matches the pathspec against the entries of a **git_index**, and gives the matches in *out*, a new **git_pathspec_match_list** freed with **git_pathspec_match_list_free**. The index's own case sensitivity applies, whatever the case flags in *flags*. With **GIT_PATHSPEC_NO_MATCH_ERROR** in *flags*, the result is **GIT_ENOTFOUND** when nothing matches. |
| [**git_pathspec_match_list_diff_entry**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_list_diff_entry.html){: #git_pathspec_match_list_diff_entry } | Returns the address of the **git_diff_delta** of the match at position *pos*, counted from 0, in a list from **git_pathspec_match_diff**. For any other list, the result is 0. |
| [**git_pathspec_match_list_entry**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_list_entry.html){: #git_pathspec_match_list_entry } | Returns the address of the path of the match at position *pos*, counted from 0, in UTF-8. For a list from **git_pathspec_match_diff**, the result is 0. |
| [**git_pathspec_match_list_entrycount**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_list_entrycount.html){: #git_pathspec_match_list_entrycount } | Returns the number of matches in a **git_pathspec_match_list**. |
| [**git_pathspec_match_list_failed_entry**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_list_failed_entry.html){: #git_pathspec_match_list_failed_entry } | Returns the address of the pattern at position *pos*, counted from 0, among those that matched nothing, in UTF-8, or 0 when *pos* is out of range. |
| [**git_pathspec_match_list_failed_entrycount**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_list_failed_entrycount.html){: #git_pathspec_match_list_failed_entrycount } | Returns the number of patterns of the pathspec that matched nothing. Only a match made with **GIT_PATHSPEC_FIND_FAILURES** counts them; for any other, the result is 0. |
| [**git_pathspec_match_list_free**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_list_free.html){: #git_pathspec_match_list_free } | Frees a **git_pathspec_match_list**. |
| [**git_pathspec_match_tree**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_tree.html){: #git_pathspec_match_tree } | Matches the pathspec against the files of a **git_tree**, and gives the matches in *out*, a new **git_pathspec_match_list** freed with **git_pathspec_match_list_free**. With **GIT_PATHSPEC_NO_MATCH_ERROR** in *flags*, the result is **GIT_ENOTFOUND** when nothing matches. |
| [**git_pathspec_match_workdir**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_workdir.html){: #git_pathspec_match_workdir } | Matches the pathspec against the files of the working folder, less the ignored files that are not tracked, and gives the matches in *out*, a new **git_pathspec_match_list** freed with **git_pathspec_match_list_free**. The repository cannot be bare. With **GIT_PATHSPEC_NO_MATCH_ERROR** in *flags*, the result is **GIT_ENOTFOUND** when nothing matches. |
| [**git_pathspec_matches_path**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_matches_path.html){: #git_pathspec_matches_path } | Returns 1 when *path* matches the pathspec, 0 when it does not. *flags* is a combination of **git_pathspec_flag_t** values; without **GIT_PATHSPEC_IGNORE_CASE**, the match is case-sensitive. |
| [**git_pathspec_new**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_new.html){: #git_pathspec_new } | Compiles the path patterns of a **git_strarray**, and gives the result in *out*, a new **git_pathspec** freed with **git_pathspec_free**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_pathspec_flag_t**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_flag_t.html){: #git_pathspec_flag_t } | The flags of a pathspec match. **GIT_PATHSPEC_IGNORE_CASE** (1) and **GIT_PATHSPEC_USE_CASE** (2) choose the case sensitivity, **GIT_PATHSPEC_NO_GLOB** (4) compares the patterns as plain text, and **GIT_PATHSPEC_NO_MATCH_ERROR** (8) makes a match that finds nothing an error. **GIT_PATHSPEC_FIND_FAILURES** (16) keeps the patterns that matched nothing, and **GIT_PATHSPEC_FAILURES_ONLY** (32) keeps only those. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_pathspec**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec.html){: #git_pathspec } | **LongPtr** | A compiled pathspec: a handle freed with **git_pathspec_free**. |
| [**git_pathspec_match_list**](https://libgit2.org/docs/reference/v1.9.1/pathspec/git_pathspec_match_list.html){: #git_pathspec_match_list } | **LongPtr** | The result of a pathspec match, its matches and the patterns that matched nothing: a handle freed with **git_pathspec_match_list_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
