---
title: git2_patch
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_patch
has_toc: false
---

# git2_patch module
{: .no_toc }

Patches, the text changes of one file of a diff, and the ways to read their hunks and lines.

The declarations of libgit2's header `git2/patch.h`. libgit2's reference documents each name in C, under [git2/patch.h](https://libgit2.org/docs/reference/v1.9.1/patch/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_patch_free**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_free.html){: #git_patch_free } | Frees a **git_patch**. |
| [**git_patch_from_blob_and_buffer**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_from_blob_and_buffer.html){: #git_patch_from_blob_and_buffer } | Compares the blob *old_blob* with the *buffer_len* bytes at *buffer*, as **git_diff_blob_to_buffer** does, and gives the result as a new **git_patch** in *out*, freed with **git_patch_free**. |
| [**git_patch_from_blobs**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_from_blobs.html){: #git_patch_from_blobs } | Compares two blobs, as **git_diff_blobs** does, and gives the result as a new **git_patch** in *out*, freed with **git_patch_free**. |
| [**git_patch_from_buffers**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_from_buffers.html){: #git_patch_from_buffers } | Compares two blocks of memory, as **git_diff_buffers** does, and gives the result as a new **git_patch** in *out*, freed with **git_patch_free**. |
| [**git_patch_from_diff**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_from_diff.html){: #git_patch_from_diff } | Gives in *out* a new **git_patch** of the delta at position *idx* (from 0) of a diff, freed with **git_patch_free**. *out* is 0 for a delta that the diff's options leave out, such as an unchanged file when they lack **GIT_DIFF_INCLUDE_UNMODIFIED**. The patch of a binary file has no hunks. |
| [**git_patch_get_delta**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_get_delta.html){: #git_patch_get_delta } | Returns the address of the **git_diff_delta** of a patch; read it with `CType(Of git_diff_delta)`. The structure belongs to the patch. |
| [**git_patch_get_hunk**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_get_hunk.html){: #git_patch_get_hunk } | Gives in *out* the address of the **git_diff_hunk** at position *hunk_idx* (from 0) of a patch, and its number of lines in *lines_in_hunk*. Returns **GIT_ENOTFOUND** when there is no such hunk. |
| [**git_patch_get_line_in_hunk**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_get_line_in_hunk.html){: #git_patch_get_line_in_hunk } | Gives in *out* the address of the **git_diff_line** at position *line_of_hunk* of the hunk at position *hunk_idx* of a patch, both from 0. |
| [**git_patch_line_stats**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_line_stats.html){: #git_patch_line_stats } | Gives the numbers of context lines, added lines and deleted lines of a patch in *total_context*, *total_additions* and *total_deletions*. |
| [**git_patch_num_hunks**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_num_hunks.html){: #git_patch_num_hunks } | Returns the number of hunks in a patch. |
| [**git_patch_num_lines_in_hunk**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_num_lines_in_hunk.html){: #git_patch_num_lines_in_hunk } | Returns the number of lines in the hunk at position *hunk_idx* (from 0) of a patch, or **GIT_ENOTFOUND** when there is no such hunk. |
| [**git_patch_owner**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_owner.html){: #git_patch_owner } | Returns the **git_repository** of a patch, or 0 when it has none. |
| [**git_patch_print**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_print.html){: #git_patch_print } | Writes a patch as text and calls *print_cb* with each line, the file and hunk headers included. A result other than 0 from *print_cb* stops it and is returned. |
| [**git_patch_size**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_size.html){: #git_patch_size } | Returns the size in bytes of the changed lines of a patch, with the context lines, the hunk headers and the file headers each added when its argument is not 0. |
| [**git_patch_to_buf**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch_to_buf.html){: #git_patch_to_buf } | Fills *out* with the text of a patch, freed with **git_buf_dispose**. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_patch**](https://libgit2.org/docs/reference/v1.9.1/patch/git_patch.html){: #git_patch } | **LongPtr** | A patch, the text changes of one delta of a diff: a handle freed with **git_patch_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
