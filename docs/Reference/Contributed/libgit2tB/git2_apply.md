---
title: git2_apply
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_apply
has_toc: false
---

# git2_apply module
{: .no_toc }

Applying a diff to the working folder and index of a repository, or to a tree.

The declarations of libgit2's header `git2/apply.h`. libgit2's reference documents each name in C, under [git2/apply.h](https://libgit2.org/docs/reference/v1.9.1/apply/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_apply**](https://libgit2.org/docs/reference/v1.9.1/apply/git_apply.html){: #git_apply } | Applies the **git_diff** *diff* to the working folder of *repo*, to its index, or to both, as *location*, a **git_apply_location_t** value, says. *options*, a **git_apply_options**, can set callbacks that skip a file or a hunk, or stop the apply. |
| [**git_apply_options_init**](https://libgit2.org/docs/reference/v1.9.1/apply/git_apply_options_init.html){: #git_apply_options_init } | Fills a **git_apply_options** with the default values; *version* is **GIT_APPLY_OPTIONS_VERSION**. |
| [**git_apply_to_tree**](https://libgit2.org/docs/reference/v1.9.1/apply/git_apply_to_tree.html){: #git_apply_to_tree } | Applies the **git_diff** *diff* to the tree *preimage*, and gives the result as a new **git_index** in *out*, freed with **git_index_free**. The repository's files and index do not change. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_apply_delta_cb**](https://libgit2.org/docs/reference/v1.9.1/apply/git_apply_delta_cb.html){: #git_apply_delta_cb } | The callback that **git_apply** and **git_apply_to_tree** call for each file of the diff, with its **git_diff_delta**: 0 applies the file, a positive result skips it, and a negative one stops the whole apply. |
| [**git_apply_hunk_cb**](https://libgit2.org/docs/reference/v1.9.1/apply/git_apply_hunk_cb.html){: #git_apply_hunk_cb } | The callback that **git_apply** and **git_apply_to_tree** call for each hunk, with its **git_diff_hunk**: 0 applies the hunk, a positive result skips it, and a negative one stops the whole apply. |

## Types

| Name | Description |
|------|-------------|
| [**git_apply_options**](https://libgit2.org/docs/reference/v1.9.1/apply/git_apply_options.html){: #git_apply_options } | The options of **git_apply** and **git_apply_to_tree**: the callbacks **delta_cb** and **hunk_cb**, the **payload** passed to both, and **flags**, of **git_apply_flags_t** values. Fill it with **git_apply_options_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_apply_flags_t**](https://libgit2.org/docs/reference/v1.9.1/apply/git_apply_flags_t.html){: #git_apply_flags_t } | The flags of **git_apply_options.flags**. Its one value, **GIT_APPLY_CHECK** (1), checks that the patch applies and changes nothing, as `git apply --check` does. |
| [**git_apply_location_t**](https://libgit2.org/docs/reference/v1.9.1/apply/git_apply_location_t.html){: #git_apply_location_t } | Where **git_apply** applies a diff: **GIT_APPLY_LOCATION_WORKDIR** (0) to the working folder alone, **GIT_APPLY_LOCATION_INDEX** (1) to the index alone, and **GIT_APPLY_LOCATION_BOTH** (2) to both. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_APPLY_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/apply/GIT_APPLY_OPTIONS_VERSION.html){: #GIT_APPLY_OPTIONS_VERSION } | `1` | The version of **git_apply_options**, to give **git_apply_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
