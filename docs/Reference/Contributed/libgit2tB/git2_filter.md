---
title: git2_filter
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_filter
has_toc: false
---

# git2_filter module
{: .no_toc }

Filters, such as the conversion of line endings, that change a file's content between the repository and the working folder.

The declarations of libgit2's header `git2/filter.h`. libgit2's reference documents each name in C, under [git2/filter.h](https://libgit2.org/docs/reference/v1.9.1/filter/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_filter_list_apply_to_blob**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_apply_to_blob.html){: #git_filter_list_apply_to_blob } | Fills *out* with the content of *blob* after the filters of *filters*, to free with **git_buf_dispose**. |
| [**git_filter_list_apply_to_buffer**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_apply_to_buffer.html){: #git_filter_list_apply_to_buffer } | Fills *out* with the *in_len* bytes at *in* after the filters of *filters*, to free with **git_buf_dispose**. |
| [**git_filter_list_apply_to_file**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_apply_to_file.html){: #git_filter_list_apply_to_file } | Fills *out* with the content of the file at *path*, after the filters of *filters*, to free with **git_buf_dispose**. A relative *path* is relative to the working folder of *repo*. |
| [**git_filter_list_contains**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_contains.html){: #git_filter_list_contains } | Returns 1 when *filters* holds the filter named *name*, such as `crlf`, `ident` or the name of a filter driver, and 0 when it does not. |
| [**git_filter_list_free**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_free.html){: #git_filter_list_free } | Frees a **git_filter_list**. |
| [**git_filter_list_load**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_load.html){: #git_filter_list_load } | Gives in *filters* a new **git_filter_list** of the filters that apply to the file at *path* in the direction *mode*, freed with **git_filter_list_free**, or 0 when none applies. *blob* is the file's blob when it is known, or 0, and *flags* is a combination of **git_filter_flag_t** values. The functions that apply a list also take 0, and leave the content as it is. |
| [**git_filter_list_load_ext**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_load_ext.html){: #git_filter_list_load_ext } | Like **git_filter_list_load**, with the flags and the commit to read attributes from in *opts*, a **git_filter_options**. |
| [**git_filter_list_stream_blob**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_stream_blob.html){: #git_filter_list_stream_blob } | Writes the content of *blob*, after the filters of *filters*, to the stream *target*. |
| [**git_filter_list_stream_buffer**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_stream_buffer.html){: #git_filter_list_stream_buffer } | Writes the *len* bytes at *buffer*, after the filters of *filters*, to the stream *target*. |
| [**git_filter_list_stream_file**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list_stream_file.html){: #git_filter_list_stream_file } | Writes the content of the file at *path*, after the filters of *filters*, to the stream *target*. A relative *path* is relative to the working folder of *repo*. |

## Types

| Name | Description |
|------|-------------|
| [**git_filter_options**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_options.html){: #git_filter_options } | The options of **git_filter_list_load_ext**: **flags**, a combination of **git_filter_flag_t** values, and **attr_commit_id**, the commit to read `.gitattributes` from with **GIT_FILTER_ATTRIBUTES_FROM_COMMIT**; **commit_id**, the address of a **git_oid**, is its older form. No function fills it: set **version** to **GIT_FILTER_OPTIONS_VERSION**, and the other fields to 0 or to what is needed. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_filter_flag_t**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_flag_t.html){: #git_filter_flag_t } | The flags for loading filters, such as **GIT_FILTER_ALLOW_UNSAFE** (1) to allow line-ending conversions that the `core.safecrlf` setting would refuse, **GIT_FILTER_NO_SYSTEM_ATTRIBUTES** (2) to skip the system's attributes file, and **GIT_FILTER_ATTRIBUTES_FROM_HEAD** (4) to read `.gitattributes` from the HEAD commit. |
| [**git_filter_mode_t**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_mode_t.html){: #git_filter_mode_t } | The direction of filtering: **GIT_FILTER_TO_WORKTREE** (0), also named **GIT_FILTER_SMUDGE**, from the repository to the working folder, and **GIT_FILTER_TO_ODB** (1), also named **GIT_FILTER_CLEAN**, from the working folder to the repository. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_FILTER_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/filter/GIT_FILTER_OPTIONS_VERSION.html){: #GIT_FILTER_OPTIONS_VERSION } | `1` | The version of **git_filter_options**, to set in its **version** field. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_filter_list**](https://libgit2.org/docs/reference/v1.9.1/filter/git_filter_list.html){: #git_filter_list } | **LongPtr** | The filters to apply to the content of a file, in order: a handle freed with **git_filter_list_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
