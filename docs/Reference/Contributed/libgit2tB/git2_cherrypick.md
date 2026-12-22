---
title: git2_cherrypick
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_cherrypick
has_toc: false
---

# git2_cherrypick module
{: .no_toc }

Cherry-picking: applying the changes of one commit to the working folder, or to an index in memory.

The declarations of libgit2's header `git2/cherrypick.h`. libgit2's reference documents each name in C, under [git2/cherrypick.h](https://libgit2.org/docs/reference/v1.9.1/cherrypick/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_cherrypick**](https://libgit2.org/docs/reference/v1.9.1/cherrypick/git_cherrypick.html){: #git_cherrypick } | Cherry-picks *commit*: applies the changes it made to the repository's index and working folder, with the options in *cherrypick_options*. |
| [**git_cherrypick_commit**](https://libgit2.org/docs/reference/v1.9.1/cherrypick/git_cherrypick_commit.html){: #git_cherrypick_commit } | Applies the changes of *cherrypick_commit* to *our_commit* in memory, and gives the result in *out*, a new **git_index** freed with **git_index_free**. *mainline* is 0 for a commit with one parent; for a merge commit, it is the number of the parent to compare with, counted from 1. |
| [**git_cherrypick_options_init**](https://libgit2.org/docs/reference/v1.9.1/cherrypick/git_cherrypick_options_init.html){: #git_cherrypick_options_init } | Fills a **git_cherrypick_options** with its default values; *version* is **GIT_CHERRYPICK_OPTIONS_VERSION**. |

## Types

| Name | Description |
|------|-------------|
| [**git_cherrypick_options**](https://libgit2.org/docs/reference/v1.9.1/cherrypick/git_cherrypick_options.html){: #git_cherrypick_options } | The options of **git_cherrypick**: **mainline**, the parent that a merge commit is compared with, and the options of the merge (**merge_opts**) and of the checkout (**checkout_opts**). Fill it with **git_cherrypick_options_init**. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_CHERRYPICK_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/cherrypick/GIT_CHERRYPICK_OPTIONS_VERSION.html){: #GIT_CHERRYPICK_OPTIONS_VERSION } | `1` | The version of **git_cherrypick_options**, to give **git_cherrypick_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
