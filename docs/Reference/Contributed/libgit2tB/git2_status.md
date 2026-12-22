---
title: git2_status
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_status
has_toc: false
---

# git2_status module
{: .no_toc }

Status: how each file of the index and of the working folder differs from HEAD.

The declarations of libgit2's header `git2/status.h`. libgit2's reference documents each name in C, under [git2/status.h](https://libgit2.org/docs/reference/v1.9.1/status/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_status_byindex**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_byindex.html){: #git_status_byindex } | Returns the address of the **git_status_entry** at *idx*, counted from 0, or 0 when there is none. The entry belongs to the list. |
| [**git_status_file**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_file.html){: #git_status_file } | Gives in *status_flags* the **git_status_t** flags of the one file at *path*, relative to the working folder, without looking for renames. Returns **GIT_ENOTFOUND** when the file is in none of HEAD, the index and the working folder, and **GIT_EAMBIGUOUS** when *path* matches several files or names a folder. |
| [**git_status_foreach**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_foreach.html){: #git_status_foreach } | Calls *callback* for each file that is changed, untracked or ignored, as **GIT_STATUS_OPT_DEFAULTS** selects. A result other than 0 from the callback stops the calls, and the function returns it. |
| [**git_status_foreach_ext**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_foreach_ext.html){: #git_status_foreach_ext } | Calls *callback* for each file that the options in *opts* select. A result other than 0 from the callback stops the calls, and the function returns it. |
| [**git_status_list_entrycount**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_list_entrycount.html){: #git_status_list_entrycount } | Returns the number of entries in a **git_status_list**. |
| [**git_status_list_free**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_list_free.html){: #git_status_list_free } | Frees a **git_status_list**. |
| [**git_status_list_new**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_list_new.html){: #git_status_list_new } | Gives in *out* a new **git_status_list** of the files that the options in *opts* select, freed with **git_status_list_free**. |
| [**git_status_options_init**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_options_init.html){: #git_status_options_init } | Fills a **git_status_options** with its default values; *version* is **GIT_STATUS_OPTIONS_VERSION**. |
| [**git_status_should_ignore**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_should_ignore.html){: #git_status_should_ignore } | Gives in *ignored* 1 when the ignore rules apply to the file at *path*, relative to the working folder, and 0 when not, whether or not the file is tracked. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_status_cb**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_cb.html){: #git_status_cb } | The callback that **git_status_foreach** and **git_status_foreach_ext** call for each file, with its *path* in UTF-8 and its **git_status_t** flags. A result other than 0 stops the calls. |

## Types

| Name | Description |
|------|-------------|
| [**git_status_entry**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_entry.html){: #git_status_entry } | The status of one file: **status**, its **git_status_t** flags, and **head_to_index** and **index_to_workdir**, the addresses of the **git_diff_delta** of each comparison, or 0 when that comparison has no entry for the file. |
| [**git_status_options**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_options.html){: #git_status_options } | The options of **git_status_list_new** and **git_status_foreach_ext**: **show**, the comparisons to make, **flags**, a combination of **git_status_opt_t** values, **pathspec**, the paths to report, and **baseline**, the tree to compare with in place of HEAD's. Fill it with **git_status_options_init**, which sets **flags** to 0, not to **GIT_STATUS_OPT_DEFAULTS**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_status_opt_t**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_opt_t.html){: #git_status_opt_t } | The flags of **git_status_options.flags**, such as **GIT_STATUS_OPT_INCLUDE_UNTRACKED** (1) and **GIT_STATUS_OPT_INCLUDE_IGNORED** (2) to report those files, **GIT_STATUS_OPT_RECURSE_UNTRACKED_DIRS** (16) to report the files in an untracked folder, and **GIT_STATUS_OPT_RENAMES_HEAD_TO_INDEX** (128) to look for renames. |
| [**git_status_show_t**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_show_t.html){: #git_status_show_t } | The comparisons that status makes: **GIT_STATUS_SHOW_INDEX_AND_WORKDIR** (0), the default, compares the index with HEAD and the working folder with the index; **GIT_STATUS_SHOW_INDEX_ONLY** (1) and **GIT_STATUS_SHOW_WORKDIR_ONLY** (2) make one of the two. |
| [**git_status_t**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_t.html){: #git_status_t } | The status flags of a file. The **GIT_STATUS_INDEX_** flags compare the index with HEAD, such as **GIT_STATUS_INDEX_NEW** (1), and the **GIT_STATUS_WT_** flags compare the working folder with the index, such as **GIT_STATUS_WT_MODIFIED** (256); **GIT_STATUS_IGNORED** (16384) and **GIT_STATUS_CONFLICTED** (32768) are the others, and **GIT_STATUS_CURRENT** (0) is a file with no change. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_STATUS_OPT_DEFAULTS**](https://libgit2.org/docs/reference/v1.9.1/status/GIT_STATUS_OPT_DEFAULTS.html){: #GIT_STATUS_OPT_DEFAULTS } | `19` | The flags that status uses when it is given no options, as **git_status_foreach** does: **GIT_STATUS_OPT_INCLUDE_IGNORED**, **GIT_STATUS_OPT_INCLUDE_UNTRACKED** and **GIT_STATUS_OPT_RECURSE_UNTRACKED_DIRS**. |
| [**GIT_STATUS_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/status/GIT_STATUS_OPTIONS_VERSION.html){: #GIT_STATUS_OPTIONS_VERSION } | `1` | The version of **git_status_options**, to give **git_status_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
