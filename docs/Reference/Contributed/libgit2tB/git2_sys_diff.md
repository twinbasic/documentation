---
title: git2_sys_diff
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_diff
has_toc: false
---

# git2_sys_diff module
{: .no_toc }

Counts of the work a diff did, and two line callbacks of libgit2's own that print a diff to a buffer or a file.

The declarations of libgit2's header `git2/sys/diff.h`. libgit2's reference documents each name in C, under [git2/sys/diff.h](https://libgit2.org/docs/reference/v1.9.1/sys/diff/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: bug addressof-declare-calls-nothing -->
> [!WARNING] BETA 1064
> [**git_diff_print_callback__to_buf**](#git_diff_print_callback__to_buf) and [**git_diff_print_callback__to_file_handle**](#git_diff_print_callback__to_file_handle) are meant to be given as the callback of **git_diff_print** or **git_patch_print**, and `AddressOf` either compiles, but the address it gives calls nothing and returns 0. A program gives `AddressOf` a procedure of its own that calls the function ([Callbacks](Calling#callbacks)).

| Name | Description |
|------|-------------|
| [**git_diff_get_perfdata**](https://libgit2.org/docs/reference/v1.9.1/sys/diff/git_diff_get_perfdata.html){: #git_diff_get_perfdata } | Fills *out* with counts of the work that the **git_diff** *diff* did. |
| [**git_diff_print_callback__to_buf**](https://libgit2.org/docs/reference/v1.9.1/sys/diff/git_diff_print_callback__to_buf.html){: #git_diff_print_callback__to_buf } | A line callback of libgit2's own, made to be given to **git_diff_print** or **git_patch_print** rather than called: it appends each line to the **git_buf** whose address is the payload. |
| [**git_diff_print_callback__to_file_handle**](https://libgit2.org/docs/reference/v1.9.1/sys/diff/git_diff_print_callback__to_file_handle.html){: #git_diff_print_callback__to_file_handle } | A line callback of libgit2's own, made to be given to **git_diff_print** or **git_patch_print** rather than called: it writes each line to the C `FILE *` that is the payload, or to the standard output when the payload is 0. |
| [**git_status_list_get_perfdata**](https://libgit2.org/docs/reference/v1.9.1/sys/diff/git_status_list_get_perfdata.html){: #git_status_list_get_perfdata } | Fills *out* with counts of the work that the diffs of a **git_status_list** did. |

## Types

| Name | Description |
|------|-------------|
| [**git_diff_perfdata**](https://libgit2.org/docs/reference/v1.9.1/sys/diff/git_diff_perfdata.html){: #git_diff_perfdata } | Counts of the work a diff did: **stat_calls**, its calls to `stat()`, and **oid_calculations**, the object ids it computed. **version** is **GIT_DIFF_PERFDATA_VERSION**. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_DIFF_PERFDATA_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/diff/GIT_DIFF_PERFDATA_VERSION.html){: #GIT_DIFF_PERFDATA_VERSION } | `1` | The version of **git_diff_perfdata** that the package declares, for its **version** field. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
