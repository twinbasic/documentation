---
title: git2_diff
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_diff
has_toc: false
---

# git2_diff module
{: .no_toc }

Differences between trees, the index, the working folder, blobs and buffers, and the ways to go through, count and print them.

The declarations of libgit2's header `git2/diff.h`. libgit2's reference documents each name in C, under [git2/diff.h](https://libgit2.org/docs/reference/v1.9.1/diff/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_diff_blob_to_buffer**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_blob_to_buffer.html){: #git_diff_blob_to_buffer } | Compares the blob *old_blob* with the *buffer_len* bytes at *buffer*, and calls the callbacks given for the file, its binary content, its hunks and its lines. *old_as_path* and *buffer_as_path* give each side a path; a callback's result other than 0 stops the comparison and is returned. |
| [**git_diff_blobs**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_blobs.html){: #git_diff_blobs } | Compares two blobs, either of which can be 0 for an empty one, and calls the callbacks given for the file, its binary content, its hunks and its lines. A callback's result other than 0 stops the comparison and is returned. |
| [**git_diff_buffers**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_buffers.html){: #git_diff_buffers } | Compares two blocks of memory, each given by its address and its length in bytes, and calls the callbacks given for the file, its binary content, its hunks and its lines. A callback's result other than 0 stops the comparison and is returned. |
| [**git_diff_find_options_init**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_find_options_init.html){: #git_diff_find_options_init } | Fills a **git_diff_find_options** with the default values; *version* is **GIT_DIFF_FIND_OPTIONS_VERSION**. |
| [**git_diff_find_similar**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_find_similar.html){: #git_diff_find_similar } | Looks for renamed and copied files in a diff, and changes its deltas to show them, as *options*, a **git_diff_find_options**, asks. It can also split a file with many changes into a deletion and an addition. |
| [**git_diff_foreach**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_foreach.html){: #git_diff_foreach } | Goes through the files of a diff and calls *file_cb* for each, and the optional *binary_cb*, *hunk_cb* and *line_cb* for its binary content, its hunks and its lines. The text of the changes is computed only when *hunk_cb* or *line_cb* is given; a callback's result other than 0 stops the iteration and is returned. |
| [**git_diff_free**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_free.html){: #git_diff_free } | Frees a **git_diff**. |
| [**git_diff_from_buffer**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_from_buffer.html){: #git_diff_from_buffer } | Reads a patch file that Git wrote, the *content_len* bytes at *content*, and gives a new **git_diff** in *out*, freed with **git_diff_free**. |
| [**git_diff_get_delta**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_get_delta.html){: #git_diff_get_delta } | Returns the address of the **git_diff_delta** at position *idx* (from 0) of a diff, or 0 when there is none; read it with `CType(Of git_diff_delta)`. The structure belongs to the diff. |
| [**git_diff_get_stats**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_get_stats.html){: #git_diff_get_stats } | Counts the changed files, inserted lines and deleted lines of a diff, and gives a new **git_diff_stats** in *out*, freed with **git_diff_stats_free**. |
| [**git_diff_index_to_index**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_index_to_index.html){: #git_diff_index_to_index } | Compares two indexes, *old_index* as the old side and *new_index* as the new, and gives a new **git_diff** in *diff*, freed with **git_diff_free**. |
| [**git_diff_index_to_workdir**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_index_to_workdir.html){: #git_diff_index_to_workdir } | Compares an index with the working folder, as `git diff` does, and gives a new **git_diff** in *diff*, freed with **git_diff_free**. An *index* of 0 stands for the repository's own index. |
| [**git_diff_is_sorted_icase**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_is_sorted_icase.html){: #git_diff_is_sorted_icase } | Returns 1 if the deltas of a diff are sorted without regard to case, or 0 if case counts. |
| [**git_diff_merge**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_merge.html){: #git_diff_merge } | Adds the deltas of the diff *from* to the diff *onto*. For a file in both, the old side comes from *onto* and the new side from *from*. |
| [**git_diff_num_deltas**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_num_deltas.html){: #git_diff_num_deltas } | Returns the number of deltas, the changed files, in a diff. |
| [**git_diff_num_deltas_of_type**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_num_deltas_of_type.html){: #git_diff_num_deltas_of_type } | Returns the number of deltas in a diff whose status is *type*, a **git_delta_t** value. |
| [**git_diff_options_init**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_options_init.html){: #git_diff_options_init } | Fills a **git_diff_options** with the default values; *version* is **GIT_DIFF_OPTIONS_VERSION**. |
| [**git_diff_patchid**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_patchid.html){: #git_diff_patchid } | Computes the patch ID of a diff, the stable one of `git patch-id`, in the **git_oid** *out*. *opts* is a **git_diff_patchid_options**. |
| [**git_diff_patchid_options_init**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_patchid_options_init.html){: #git_diff_patchid_options_init } | Fills a **git_diff_patchid_options** with the default values; *version* is **GIT_DIFF_PATCHID_OPTIONS_VERSION**. |
| [**git_diff_print**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_print.html){: #git_diff_print } | Writes a diff as text in the format *format*, a **git_diff_format_t** value, and calls *print_cb* with each line of the text. A result other than 0 from *print_cb* stops it and is returned. |
| [**git_diff_stats_deletions**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_stats_deletions.html){: #git_diff_stats_deletions } | Returns the number of deleted lines that a **git_diff_stats** counts. |
| [**git_diff_stats_files_changed**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_stats_files_changed.html){: #git_diff_stats_files_changed } | Returns the number of changed files that a **git_diff_stats** counts. |
| [**git_diff_stats_free**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_stats_free.html){: #git_diff_stats_free } | Frees a **git_diff_stats**. |
| [**git_diff_stats_insertions**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_stats_insertions.html){: #git_diff_stats_insertions } | Returns the number of inserted lines that a **git_diff_stats** counts. |
| [**git_diff_stats_to_buf**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_stats_to_buf.html){: #git_diff_stats_to_buf } | Fills *out* with the statistics of a **git_diff_stats** as text, in the format *format*, of **git_diff_stats_format_t** values, freed with **git_buf_dispose**. *width* is the width of the text, for **GIT_DIFF_STATS_FULL** only. |
| [**git_diff_status_char**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_status_char.html){: #git_diff_status_char } | Returns the character code of the letter that `git diff --name-status` shows for *status*, a **git_delta_t** value, such as `A`, `D` or `M`. |
| [**git_diff_to_buf**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_to_buf.html){: #git_diff_to_buf } | Fills *out* with the whole text of a diff in the format *format*, a **git_diff_format_t** value, freed with **git_buf_dispose**. |
| [**git_diff_tree_to_index**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_tree_to_index.html){: #git_diff_tree_to_index } | Compares a tree with an index, as `git diff --cached <tree>` does, and gives a new **git_diff** in *diff*, freed with **git_diff_free**. An *old_tree* of 0 stands for an empty tree, and an *index* of 0 for the repository's own index. |
| [**git_diff_tree_to_tree**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_tree_to_tree.html){: #git_diff_tree_to_tree } | Compares two trees, *old_tree* as the old side and *new_tree* as the new, and gives a new **git_diff** in *diff*, freed with **git_diff_free**. Either tree, but not both, can be 0 for an empty tree. |
| [**git_diff_tree_to_workdir**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_tree_to_workdir.html){: #git_diff_tree_to_workdir } | Compares a tree with the files of the working folder, without regard to the index, and gives a new **git_diff** in *diff*, freed with **git_diff_free**. **git_diff_tree_to_workdir_with_index** gives what `git diff <tree>` shows. |
| [**git_diff_tree_to_workdir_with_index**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_tree_to_workdir_with_index.html){: #git_diff_tree_to_workdir_with_index } | Compares a tree with the working folder and takes the index into account, a deletion staged there for example, as `git diff <tree>` does. Gives a new **git_diff** in *diff*, freed with **git_diff_free**. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_diff_binary_cb**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_binary_cb.html){: #git_diff_binary_cb } | The callback that **git_diff_foreach** and the blob and buffer comparisons call for a file of binary content, with its **git_diff_delta** and its **git_diff_binary**; a result other than 0 stops them. |
| [**git_diff_file_cb**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_file_cb.html){: #git_diff_file_cb } | The callback that **git_diff_foreach** and the blob and buffer comparisons call for each file, with its **git_diff_delta** and *progress*, the share of the diff's files that come before this one, 0 for the first; a result other than 0 stops them. |
| [**git_diff_hunk_cb**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_hunk_cb.html){: #git_diff_hunk_cb } | The callback that **git_diff_foreach** and the blob and buffer comparisons call for each hunk, with its file's **git_diff_delta** and its **git_diff_hunk**; a result other than 0 stops them. |
| [**git_diff_line_cb**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_line_cb.html){: #git_diff_line_cb } | The callback that **git_diff_foreach** and the blob and buffer comparisons call for each line, with its **git_diff_delta**, **git_diff_hunk** and **git_diff_line**; a result other than 0 stops them. **git_diff_print** and **git_patch_print** call it too, for the header lines of files and hunks as well. |
| [**git_diff_notify_cb**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_notify_cb.html){: #git_diff_notify_cb } | The callback of **git_diff_options.notify_cb**, called before each delta is added to a diff being built, with the delta and the pathspec it matched. 0 adds the delta, a positive result leaves it out, and a negative one stops the diff. |
| [**git_diff_progress_cb**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_progress_cb.html){: #git_diff_progress_cb } | The callback of **git_diff_options.progress_cb**, called before each file is compared while a diff is built, with the addresses of its old and new paths in UTF-8. An error code stops the diff. |
| **git_diff_similarity_metric_buffer_signature_cb**{: #git_diff_similarity_metric_buffer_signature_cb } | The type of **git_diff_similarity_metric.buffer_signature**: computes the signature of a file from its content in memory, the *buflen* bytes at *buf*, and gives the signature's address in *out*. |
| **git_diff_similarity_metric_file_signature_cb**{: #git_diff_similarity_metric_file_signature_cb } | The type of **git_diff_similarity_metric.file_signature**: computes the signature of a file from the file at *fullpath*, and gives the signature's address in *out*. |
| **git_diff_similarity_metric_free_signature_cb**{: #git_diff_similarity_metric_free_signature_cb } | The type of **git_diff_similarity_metric.free_signature**: frees a signature that **file_signature** or **buffer_signature** made. |
| **git_diff_similarity_metric_similarity_cb**{: #git_diff_similarity_metric_similarity_cb } | The type of **git_diff_similarity_metric.similarity**: compares the signatures *siga* and *sigb*, and gives in *score* how similar the two files are. |

## Types

| Name | Description |
|------|-------------|
| [**git_diff_binary**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_binary.html){: #git_diff_binary } | The binary content of a delta: **contains_data**, 1 when the structure holds the data and 0 when only the fact of a change is known, and **old_file** and **new_file**, each a **git_diff_binary_file**. |
| [**git_diff_binary_file**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_binary_file.html){: #git_diff_binary_file } | The binary content of one side of a delta: **type**, a **git_diff_binary_t** value, and **data**, the address of **datalen** bytes of compressed (deflated) data, which expand to **inflatedlen** bytes. |
| [**git_diff_delta**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_delta.html){: #git_diff_delta } | One changed file of a diff: **status**, a **git_delta_t** value, **flags**, of **git_diff_flag_t** values, **similarity**, from 0 to 100 for a rename or a copy, and **old_file** and **new_file**, the two sides, each a **git_diff_file**. |
| [**git_diff_file**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_file.html){: #git_diff_file } | One side of a delta: **id**, the **git_oid** of the object, **path**, the address of its path in UTF-8, **size**, **flags**, of **git_diff_flag_t** values, and **mode**, a **git_filemode_t** value. |
| [**git_diff_find_options**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_find_options.html){: #git_diff_find_options } | The options of **git_diff_find_similar**: **flags**, of **git_diff_find_t** values, the similarity thresholds of a rename (**rename_threshold**), a copy (**copy_threshold**) and a split (**break_rewrite_threshold**), **rename_limit**, and **metric**, the address of a **git_diff_similarity_metric** or 0 for libgit2's own. **git_diff_find_options_init** fills it. |
| [**git_diff_hunk**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_hunk.html){: #git_diff_hunk } | A hunk of a delta: **old_start** and **old_lines**, its first line and number of lines on the old side, **new_start** and **new_lines** on the new side, and **header**, its header line, **header_len** bytes long. |
| [**git_diff_line**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_line.html){: #git_diff_line } | A line of a diff: **origin**, a **git_diff_line_t** value as a character code, **old_lineno** and **new_lineno**, its number on each side (-1 on the side that lacks it), and **content**, the address of **content_len** bytes of text with no zero byte after them. |
| [**git_diff_options**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_options.html){: #git_diff_options } | The options of **git_diff_tree_to_tree** and the other diff functions: among them **flags**, of **git_diff_option_t** values, **pathspec**, the paths or patterns to compare, **context_lines** around each hunk, the callbacks **notify_cb** and **progress_cb**, and **old_prefix** and **new_prefix**, put before the paths in headers. **git_diff_options_init** fills it. |
| [**git_diff_parse_options**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_parse_options.html){: #git_diff_parse_options } | The options of reading a patch file: **version**, and **oid_type**, the kind of object ID. No function of the package takes it: only libgit2's experimental SHA-256 build gives **git_diff_from_buffer** a parameter for it. |
| [**git_diff_patchid_options**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_patchid_options.html){: #git_diff_patchid_options } | The options of **git_diff_patchid**, which hold only **version**. **git_diff_patchid_options_init** fills it. |
| [**git_diff_similarity_metric**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_similarity_metric.html){: #git_diff_similarity_metric } | A similarity measure of the program's own, for **git_diff_find_options.metric**: the callbacks **file_signature**, **buffer_signature**, **free_signature** and **similarity**, and **payload**, passed to each. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_delta_t**](https://libgit2.org/docs/reference/v1.9.1/diff/git_delta_t.html){: #git_delta_t } | The status of a delta, in **git_diff_delta.status**: **GIT_DELTA_UNMODIFIED** (0), **GIT_DELTA_ADDED** (1), **GIT_DELTA_DELETED** (2), **GIT_DELTA_MODIFIED** (3) and others, such as **GIT_DELTA_RENAMED** (4) and **GIT_DELTA_COPIED** (5), which only **git_diff_find_similar** sets. |
| [**git_diff_binary_t**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_binary_t.html){: #git_diff_binary_t } | The form of the data of a **git_diff_binary_file**: **GIT_DIFF_BINARY_NONE** (0), no data, **GIT_DIFF_BINARY_LITERAL** (1), the whole file, or **GIT_DIFF_BINARY_DELTA** (2), the changes from the other side. |
| [**git_diff_find_t**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_find_t.html){: #git_diff_find_t } | The flags of **git_diff_find_options.flags**: what **git_diff_find_similar** looks for, such as **GIT_DIFF_FIND_RENAMES** (1) and **GIT_DIFF_FIND_COPIES** (4), and how it compares files. **GIT_DIFF_FIND_BY_CONFIG** (0) follows the repository's `diff.renames` setting. |
| [**git_diff_flag_t**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_flag_t.html){: #git_diff_flag_t } | The flags of **git_diff_delta.flags** and **git_diff_file.flags**, such as **GIT_DIFF_FLAG_BINARY** (1) for binary content, **GIT_DIFF_FLAG_NOT_BINARY** (2) for text and **GIT_DIFF_FLAG_EXISTS** (8) for a side that exists. |
| [**git_diff_format_t**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_format_t.html){: #git_diff_format_t } | The text formats of **git_diff_print** and **git_diff_to_buf**, such as **GIT_DIFF_FORMAT_PATCH** (1), a whole patch, and the formats of `git diff --raw` (**GIT_DIFF_FORMAT_RAW**, 3), `--name-only` (**GIT_DIFF_FORMAT_NAME_ONLY**, 4) and `--name-status` (**GIT_DIFF_FORMAT_NAME_STATUS**, 5). |
| [**git_diff_line_t**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_line_t.html){: #git_diff_line_t } | Where a line of a diff comes from, in **git_diff_line.origin**. Each value is the character code of a sign, such as **GIT_DIFF_LINE_CONTEXT** (32, a space), **GIT_DIFF_LINE_ADDITION** (43, `+`) and **GIT_DIFF_LINE_DELETION** (45, `-`); **GIT_DIFF_LINE_FILE_HDR** (70) and **GIT_DIFF_LINE_HUNK_HDR** (72) mark header lines in printed text. |
| [**git_diff_option_t**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_option_t.html){: #git_diff_option_t } | The flags of **git_diff_options.flags**, such as **GIT_DIFF_REVERSE** (1), which swaps the two sides, **GIT_DIFF_INCLUDE_UNTRACKED** (8), which includes untracked files, and **GIT_DIFF_IGNORE_WHITESPACE** (4194304). **GIT_DIFF_NORMAL** (0) is none of them. |
| [**git_diff_stats_format_t**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_stats_format_t.html){: #git_diff_stats_format_t } | The formats of **git_diff_stats_to_buf**, flags that match options of `git diff`: **GIT_DIFF_STATS_FULL** (1) `--stat`, **GIT_DIFF_STATS_SHORT** (2) `--shortstat`, **GIT_DIFF_STATS_NUMBER** (4) `--numstat` and **GIT_DIFF_STATS_INCLUDE_SUMMARY** (8) `--summary`. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_DIFF_FIND_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/diff/GIT_DIFF_FIND_OPTIONS_VERSION.html){: #GIT_DIFF_FIND_OPTIONS_VERSION } | `1` | The version of **git_diff_find_options**, to give **git_diff_find_options_init**. |
| [**GIT_DIFF_HUNK_HEADER_SIZE**](https://libgit2.org/docs/reference/v1.9.1/diff/GIT_DIFF_HUNK_HEADER_SIZE.html){: #GIT_DIFF_HUNK_HEADER_SIZE } | `128` | The size in bytes of **git_diff_hunk.header**. |
| [**GIT_DIFF_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/diff/GIT_DIFF_OPTIONS_VERSION.html){: #GIT_DIFF_OPTIONS_VERSION } | `1` | The version of **git_diff_options**, to give **git_diff_options_init**. |
| [**GIT_DIFF_PARSE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/diff/GIT_DIFF_PARSE_OPTIONS_VERSION.html){: #GIT_DIFF_PARSE_OPTIONS_VERSION } | `1` | The version of **git_diff_parse_options**. |
| [**GIT_DIFF_PATCHID_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/diff/GIT_DIFF_PATCHID_OPTIONS_VERSION.html){: #GIT_DIFF_PATCHID_OPTIONS_VERSION } | `1` | The version of **git_diff_patchid_options**, to give **git_diff_patchid_options_init**. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_diff**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff.html){: #git_diff } | **LongPtr** | A diff, the list of changes between two states of a repository: a handle freed with **git_diff_free**. |
| [**git_diff_stats**](https://libgit2.org/docs/reference/v1.9.1/diff/git_diff_stats.html){: #git_diff_stats } | **LongPtr** | The statistics of a diff: a handle freed with **git_diff_stats_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
