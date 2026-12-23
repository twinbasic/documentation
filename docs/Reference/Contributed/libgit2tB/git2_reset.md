---
title: git2_reset
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_reset
has_toc: false
---

# git2_reset module
{: .no_toc }

Resetting HEAD to a commit, and with it the index and the working folder.

The declarations of libgit2's header `git2/reset.h`. libgit2's reference documents each name in C, under [git2/reset.h](https://libgit2.org/docs/reference/v1.9.1/reset/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_reset**](https://libgit2.org/docs/reference/v1.9.1/reset/git_reset.html){: #git_reset } | Sets HEAD to the commit *target*, a commit or a tag that leads to one, and resets the index and the working folder as far as *reset_type* says. *checkout_opts* is optional, and applies to a **GIT_RESET_HARD** reset only. |
| [**git_reset_default**](https://libgit2.org/docs/reference/v1.9.1/reset/git_reset_default.html){: #git_reset_default } | Resets the index entries that match *pathspecs* to their content in the commit *target*; with a *target* of 0, it removes them from the index. |
| [**git_reset_from_annotated**](https://libgit2.org/docs/reference/v1.9.1/reset/git_reset_from_annotated.html){: #git_reset_from_annotated } | As **git_reset**, with the commit given as a **git_annotated_commit**, so that the reflog entry can show the expression that named the commit. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_reset_t**](https://libgit2.org/docs/reference/v1.9.1/reset/git_reset_t.html){: #git_reset_t } | The kinds of reset: **GIT_RESET_SOFT** (1) moves HEAD only, **GIT_RESET_MIXED** (2) also resets the index, and **GIT_RESET_HARD** (3) also discards the changes in the working folder. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
