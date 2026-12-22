---
title: git2_revert
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_revert
has_toc: false
---

# git2_revert module
{: .no_toc }

Reverting a commit: undoing its changes in the working folder and index, or in a new index.

The declarations of libgit2's header `git2/revert.h`. libgit2's reference documents each name in C, under [git2/revert.h](https://libgit2.org/docs/reference/v1.9.1/revert/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_revert**](https://libgit2.org/docs/reference/v1.9.1/revert/git_revert.html){: #git_revert } | Reverts the commit *commit*: makes the changes that undo it in the repository's index and working folder, with the options *given_opts*, a **git_revert_options**. |
| [**git_revert_commit**](https://libgit2.org/docs/reference/v1.9.1/revert/git_revert_commit.html){: #git_revert_commit } | Reverts the commit *revert_commit* against the commit *our_commit*, and gives the result as a new **git_index** in *out*, freed with **git_index_free**. When *revert_commit* is a merge, *mainline* is the number of its parent that is treated as the main line. |
| [**git_revert_options_init**](https://libgit2.org/docs/reference/v1.9.1/revert/git_revert_options_init.html){: #git_revert_options_init } | Fills a **git_revert_options** with the default values; *version* is **GIT_REVERT_OPTIONS_VERSION**. |

## Types

| Name | Description |
|------|-------------|
| [**git_revert_options**](https://libgit2.org/docs/reference/v1.9.1/revert/git_revert_options.html){: #git_revert_options } | The options of **git_revert**: **mainline**, the number of the parent treated as the main line when the commit is a merge, and **merge_opts** and **checkout_opts**, a **git_merge_options** and a **git_checkout_options**. Fill it with **git_revert_options_init**. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_REVERT_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/revert/GIT_REVERT_OPTIONS_VERSION.html){: #GIT_REVERT_OPTIONS_VERSION } | `1` | The version of **git_revert_options**, to give **git_revert_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
