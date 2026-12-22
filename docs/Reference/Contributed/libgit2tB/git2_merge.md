---
title: git2_merge
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_merge
has_toc: false
---

# git2_merge module
{: .no_toc }

Merging: finding merge bases, analysing a merge, and merging commits, trees and single files.

The declarations of libgit2's header `git2/merge.h`. libgit2's reference documents each name in C, under [git2/merge.h](https://libgit2.org/docs/reference/v1.9.1/merge/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_merge**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge.html){: #git_merge } | Merges the *their_heads_len* commits of the array *their_heads*, **git_annotated_commit** handles, into HEAD, with the options *merge_opts* and *checkout_opts*. It writes the result into the working folder, stages the changes and records the conflicts in the index, for a commit to follow. The repository stays in the merging state until **git_repository_state_cleanup**. |
| [**git_merge_analysis**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_analysis.html){: #git_merge_analysis } | Works out how the *their_heads_len* commits of the array *their_heads* can be merged into HEAD, and gives **git_merge_analysis_t** flags in *analysis_out* and the repository's preference in *preference_out*. |
| [**git_merge_analysis_for_ref**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_analysis_for_ref.html){: #git_merge_analysis_for_ref } | Does as **git_merge_analysis**, for a merge into the reference *our_ref* instead of HEAD. |
| [**git_merge_base**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_base.html){: #git_merge_base } | Gives in *out* the id of a merge base of the commits *one* and *two*: a best common ancestor. Returns **GIT_ENOTFOUND** if they have none. |
| [**git_merge_base_many**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_base_many.html){: #git_merge_base_many } | Gives in *out* the id of a merge base of the *length* commits of the array *input_array*, as `git merge-base` finds it: a merge base of the first commit and a merge of the others. Returns **GIT_ENOTFOUND** if there is none. |
| [**git_merge_base_octopus**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_base_octopus.html){: #git_merge_base_octopus } | Gives in *out* the id of a common ancestor of all the *length* commits of the array *input_array*, for an octopus merge. Returns **GIT_ENOTFOUND** if there is none. |
| [**git_merge_bases**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_bases.html){: #git_merge_bases } | Gives in *out* the ids of every merge base of the commits *one* and *two*, freed with **git_oidarray_dispose**. Returns **GIT_ENOTFOUND** if they have none. |
| [**git_merge_bases_many**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_bases_many.html){: #git_merge_bases_many } | Gives in *out* the ids of every merge base of the *length* commits of the array *input_array*, found as by **git_merge_base_many**, freed with **git_oidarray_dispose**. |
| [**git_merge_commits**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_commits.html){: #git_merge_commits } | Merges the commits *our_commit* and *their_commit* into a new **git_index** in *out*, freed with **git_index_free**, with the options *opts*. The index can hold conflicts, which must be resolved before it is written as a tree. |
| [**git_merge_file**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file.html){: #git_merge_file } | Merges three versions of a file held in memory, the common *ancestor*, *ours* and *theirs*, into *out*, with the options *opts*; no repository takes part. *out* is freed with **git_merge_file_result_free**. |
| [**git_merge_file_from_index**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_from_index.html){: #git_merge_file_from_index } | Merges the three sides of a conflict, the index entries *ancestor*, *ours* and *theirs* of stages 1, 2 and 3, into *out*, with the options *opts*. *out* is freed with **git_merge_file_result_free**. |
| [**git_merge_file_input_init**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_input_init.html){: #git_merge_file_input_init } | Fills *opts* with the default values; *version* is **GIT_MERGE_FILE_INPUT_VERSION**. |
| [**git_merge_file_options_init**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_options_init.html){: #git_merge_file_options_init } | Fills *opts* with the default options; *version* is **GIT_MERGE_FILE_OPTIONS_VERSION**. |
| [**git_merge_file_result_free**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_result_free.html){: #git_merge_file_result_free } | Frees the path and the contents that a **git_merge_file_result** holds; the structure itself belongs to the program. |
| [**git_merge_options_init**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_options_init.html){: #git_merge_options_init } | Fills *opts* with the default options; *version* is **GIT_MERGE_OPTIONS_VERSION**. |
| [**git_merge_trees**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_trees.html){: #git_merge_trees } | Merges the trees *our_tree* and *their_tree*, whose common ancestor is *ancestor_tree* (0 if none), into a new **git_index** in *out*, freed with **git_index_free**, with the options *opts*. The index can hold conflicts, which must be resolved before it is written as a tree. |

## Types

| Name | Description |
|------|-------------|
| [**git_merge_file_input**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_input.html){: #git_merge_file_input } | One version of a file for **git_merge_file**: its contents, **ptr** and **size**, its **path** in UTF-8 or 0, and its **mode** or 0; a path or mode of 0 is left out of the merge. Fill it with **git_merge_file_input_init**. |
| [**git_merge_file_options**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_options.html){: #git_merge_file_options } | The options of a file merge: the labels **ancestor_label**, **our_label** and **their_label** of the conflict markers, **favor**, a **git_merge_file_favor_t** value, **flags**, of **git_merge_file_flag_t**, and **marker_size**. Fill it with **git_merge_file_options_init**. |
| [**git_merge_file_result**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_result.html){: #git_merge_file_result } | The result of a file merge: **automergeable**, not 0 if the merge has no conflict markers, the **path** and **mode** of the merged file, and its contents, **ptr** and **len**. Free what it holds with **git_merge_file_result_free**. |
| [**git_merge_options**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_options.html){: #git_merge_options } | The options of a merge: **flags**, of **git_merge_flag_t**, **rename_threshold** and **target_limit** for finding renamed files, **file_favor** and **file_flags** for merging each file's contents, and others. Fill it with **git_merge_options_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_merge_analysis_t**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_analysis_t.html){: #git_merge_analysis_t } | What **git_merge_analysis** finds, as bit flags: **GIT_MERGE_ANALYSIS_NORMAL** (1) when the histories diverged and need a merge, **GIT_MERGE_ANALYSIS_UP_TO_DATE** (2) when there is nothing to merge, **GIT_MERGE_ANALYSIS_FASTFORWARD** (4) when HEAD can move forward to the other commit, and **GIT_MERGE_ANALYSIS_UNBORN** (8) when HEAD has no commit yet. |
| [**git_merge_file_favor_t**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_favor_t.html){: #git_merge_file_favor_t } | How a file merge settles a region that both sides changed: **GIT_MERGE_FILE_FAVOR_NORMAL** (0) records a conflict, **GIT_MERGE_FILE_FAVOR_OURS** (1) and **GIT_MERGE_FILE_FAVOR_THEIRS** (2) take one side's lines, and **GIT_MERGE_FILE_FAVOR_UNION** (3) takes the lines of both. |
| [**git_merge_file_flag_t**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_file_flag_t.html){: #git_merge_file_flag_t } | The flags of a file merge, in **git_merge_file_options.flags** and **git_merge_options.file_flags**: the style of the conflict markers, such as **GIT_MERGE_FILE_STYLE_DIFF3** (2), how white space is compared, such as **GIT_MERGE_FILE_IGNORE_WHITESPACE** (8), and the diff algorithm, such as **GIT_MERGE_FILE_DIFF_PATIENCE** (64). |
| [**git_merge_flag_t**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_flag_t.html){: #git_merge_flag_t } | The flags of **git_merge_options.flags**, such as **GIT_MERGE_FIND_RENAMES** (1) to match renamed files, **GIT_MERGE_FAIL_ON_CONFLICT** (2) to stop at the first conflict, and **GIT_MERGE_NO_RECURSIVE** (8) to use the first of several merge bases. |
| [**git_merge_preference_t**](https://libgit2.org/docs/reference/v1.9.1/merge/git_merge_preference_t.html){: #git_merge_preference_t } | The merge preference that the repository's `merge.ff` setting states, which **git_merge_analysis** gives: **GIT_MERGE_PREFERENCE_NONE** (0), **GIT_MERGE_PREFERENCE_NO_FASTFORWARD** (1) for `false`, or **GIT_MERGE_PREFERENCE_FASTFORWARD_ONLY** (2) for `only`. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_MERGE_CONFLICT_MARKER_SIZE**](https://libgit2.org/docs/reference/v1.9.1/merge/GIT_MERGE_CONFLICT_MARKER_SIZE.html){: #GIT_MERGE_CONFLICT_MARKER_SIZE } | `7` | The default length of a conflict marker, such as `<<<<<<<`, for **git_merge_file_options.marker_size**. |
| [**GIT_MERGE_FILE_INPUT_VERSION**](https://libgit2.org/docs/reference/v1.9.1/merge/GIT_MERGE_FILE_INPUT_VERSION.html){: #GIT_MERGE_FILE_INPUT_VERSION } | `1` | The version of **git_merge_file_input**, to give **git_merge_file_input_init**. |
| [**GIT_MERGE_FILE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/merge/GIT_MERGE_FILE_OPTIONS_VERSION.html){: #GIT_MERGE_FILE_OPTIONS_VERSION } | `1` | The version of **git_merge_file_options**, to give **git_merge_file_options_init**. |
| [**GIT_MERGE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/merge/GIT_MERGE_OPTIONS_VERSION.html){: #GIT_MERGE_OPTIONS_VERSION } | `1` | The version of **git_merge_options**, to give **git_merge_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
