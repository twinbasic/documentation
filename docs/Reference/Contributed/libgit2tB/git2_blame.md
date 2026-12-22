---
title: git2_blame
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_blame
has_toc: false
---

# git2_blame module
{: .no_toc }

Blame: which commit last changed each line of a file.

The declarations of libgit2's header `git2/blame.h`. libgit2's reference documents each name in C, under [git2/blame.h](https://libgit2.org/docs/reference/v1.9.1/blame/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_blame_file_from_buffer_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_blame_file_from_buffer**](#git_blame_file_from_buffer), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists the nine.

| Name | Description |
|------|-------------|
| [**git_blame_buffer**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_buffer.html){: #git_blame_buffer } | Gives in *out* a new **git_blame** for the *buffer_len* bytes at *buffer*, a changed copy of the file that the blame *base* covers, freed with **git_blame_free**. The lines that differ from *base* have an id of zeros as their **final_commit_id**. |
| [**git_blame_file**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_file.html){: #git_blame_file } | Gives in *out* a new **git_blame** of the file at *path* in *repo*, freed with **git_blame_free**. *options* is a **git_blame_options**, or `ByVal vbNullPtr` for the defaults. |
| [**git_blame_file_from_buffer**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_file_from_buffer.html){: #git_blame_file_from_buffer } | Like **git_blame_file**, but takes the *contents_len* bytes at *contents* as the file's content in the working folder, with changes not yet committed. |
| [**git_blame_free**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_free.html){: #git_blame_free } | Frees a **git_blame**. |
| [**git_blame_get_hunk_byindex**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_get_hunk_byindex.html){: #git_blame_get_hunk_byindex } | The older form of **git_blame_hunk_byindex**, with a 32-bit *index*. |
| [**git_blame_get_hunk_byline**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_get_hunk_byline.html){: #git_blame_get_hunk_byline } | The older form of **git_blame_hunk_byline**. |
| [**git_blame_get_hunk_count**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_get_hunk_count.html){: #git_blame_get_hunk_count } | The older form of **git_blame_hunkcount**, which returns a 32-bit count. |
| [**git_blame_hunk_byindex**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_hunk_byindex.html){: #git_blame_hunk_byindex } | Returns the address of the **git_blame_hunk** at *index*, counted from 0, or 0 when there is none; read it with `CType(Of git_blame_hunk)`. The hunk belongs to the blame. |
| [**git_blame_hunk_byline**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_hunk_byline.html){: #git_blame_hunk_byline } | Returns the address of the **git_blame_hunk** that holds the line *lineno*, counted from 1, or 0 when there is none. |
| [**git_blame_hunkcount**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_hunkcount.html){: #git_blame_hunkcount } | Returns the number of hunks in a blame. |
| [**git_blame_line_byindex**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_line_byindex.html){: #git_blame_line_byindex } | Returns the address of the **git_blame_line** of the line *idx*, counted from 1, or 0 when there is none. |
| [**git_blame_linecount**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_linecount.html){: #git_blame_linecount } | Returns the number of lines in a blame. |
| [**git_blame_options_init**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_options_init.html){: #git_blame_options_init } | Fills a **git_blame_options** with its default values; *version* is **GIT_BLAME_OPTIONS_VERSION**. |

## Types

| Name | Description |
|------|-------------|
| [**git_blame_hunk**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_hunk.html){: #git_blame_hunk } | A run of lines that the same commit last changed: **lines_in_hunk**, the number of lines, **final_start_line_number**, the first of them counted from 1, **final_commit_id**, the commit, **final_signature**, the address of its author's **git_signature**, and **orig_path**, the path of the file in that commit. |
| [**git_blame_line**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_line.html){: #git_blame_line } | A line of the blamed file: **ptr**, the address of its text, and **len**, its length in bytes without the line break. |
| [**git_blame_options**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_options.html){: #git_blame_options } | The options of **git_blame_file**: **flags**, a combination of **git_blame_flag_t** values, **newest_commit** and **oldest_commit**, the range of history to search, and **min_line** and **max_line**, the lines to blame. Fill it with **git_blame_options_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_blame_flag_t**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame_flag_t.html){: #git_blame_flag_t } | The flags of **git_blame_options.flags**, such as **GIT_BLAME_FIRST_PARENT** (16) to follow only the first parent of each commit, **GIT_BLAME_USE_MAILMAP** (32) to map names and email addresses through the `.mailmap` file, and **GIT_BLAME_IGNORE_WHITESPACE** (64). The four **GIT_BLAME_TRACK_COPIES_** flags are reserved: libgit2 does not implement them. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_BLAME_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/blame/GIT_BLAME_OPTIONS_VERSION.html){: #GIT_BLAME_OPTIONS_VERSION } | `1` | The version of **git_blame_options**, to give **git_blame_options_init**. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_blame**](https://libgit2.org/docs/reference/v1.9.1/blame/git_blame.html){: #git_blame } | **LongPtr** | The result of a blame, the lines of a file grouped in hunks by the commit that last changed them: a handle freed with **git_blame_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
