---
title: git2_rebase
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_rebase
has_toc: false
---

# git2_rebase module
{: .no_toc }

Rebase: applying the commits of a branch again on top of another commit, one operation at a time.

The declarations of libgit2's header `git2/rebase.h`. libgit2's reference documents each name in C, under [git2/rebase.h](https://libgit2.org/docs/reference/v1.9.1/rebase/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_rebase_abort**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_abort.html){: #git_rebase_abort } | Stops the rebase, and puts the repository and the working folder back as they were before it began. Returns **GIT_ENOTFOUND** when no rebase is in progress. |
| [**git_rebase_commit**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_commit.html){: #git_rebase_commit } | Commits the changes of the current operation, and gives the new commit's id in *id*; *author* given as `ByVal vbNullPtr` keeps the author of the original commit, and *message* 0, with *message_encoding* 0, keeps its message. Returns **GIT_EUNMERGED** when the index has conflicts, and **GIT_EAPPLIED** when the changes are already in the upstream and there is nothing to commit. |
| [**git_rebase_finish**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_finish.html){: #git_rebase_finish } | Ends the rebase once every operation is applied. *signature*, who finishes the rebase, can be `ByVal vbNullPtr`. |
| [**git_rebase_free**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_free.html){: #git_rebase_free } | Frees a **git_rebase**. |
| [**git_rebase_init**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_init.html){: #git_rebase_init } | Starts a rebase that applies the commits of *branch* that are not in *upstream* on top of *onto*, and gives a new **git_rebase** in *out*, freed with **git_rebase_free**. *branch* 0 takes the current branch, *upstream* 0 takes every commit that can be reached, and *onto* 0 takes *upstream*. **git_rebase_next** applies the first operation. |
| [**git_rebase_inmemory_index**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_inmemory_index.html){: #git_rebase_inmemory_index } | Gives in *index* the index that the last operation of an in-memory rebase made, which **git_rebase_commit** commits, freed with **git_index_free**. |
| [**git_rebase_next**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_next.html){: #git_rebase_next } | Applies the next operation of the rebase, and gives the address of its **git_rebase_operation** in *operation*. Returns **GIT_ITEROVER** when no operation is left. |
| [**git_rebase_onto_id**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_onto_id.html){: #git_rebase_onto_id } | Returns the address of the **git_oid** of the commit that the rebase applies the commits onto. |
| [**git_rebase_onto_name**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_onto_name.html){: #git_rebase_onto_name } | Returns the address of the name of the reference that the rebase applies the commits onto, in UTF-8. |
| [**git_rebase_open**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_open.html){: #git_rebase_open } | Gives in *out* a **git_rebase** for the rebase in progress in *repo*, started by **git_rebase_init** or by another Git program, freed with **git_rebase_free**. Returns **GIT_ENOTFOUND** when no rebase is in progress. |
| [**git_rebase_operation_byindex**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_operation_byindex.html){: #git_rebase_operation_byindex } | Returns the address of the **git_rebase_operation** at *idx*, counted from 0, or 0 when there is none. |
| [**git_rebase_operation_current**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_operation_current.html){: #git_rebase_operation_current } | Returns the position of the operation being applied, counted from 0, or **GIT_REBASE_NO_OPERATION** before the first call of **git_rebase_next**. |
| [**git_rebase_operation_entrycount**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_operation_entrycount.html){: #git_rebase_operation_entrycount } | Returns the number of operations of the rebase. |
| [**git_rebase_options_init**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_options_init.html){: #git_rebase_options_init } | Fills a **git_rebase_options** with its default values; *version* is **GIT_REBASE_OPTIONS_VERSION**. |
| [**git_rebase_orig_head_id**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_orig_head_id.html){: #git_rebase_orig_head_id } | Returns the address of the **git_oid** of the commit that HEAD pointed to when the rebase began. |
| [**git_rebase_orig_head_name**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_orig_head_name.html){: #git_rebase_orig_head_name } | Returns the address of the name of the reference that HEAD pointed to when the rebase began, in UTF-8. |

## Callbacks

| Name | Description |
|------|-------------|
| **git_rebase_options_signing_cb_cb**{: #git_rebase_options_signing_cb_cb } | The type of **git_rebase_options.signing_cb**, an older way to sign each rebased commit, which is not called when **commit_create_cb** is set. It receives the commit's content in its third argument, and fills its first **git_buf** with the signature and its second with the name of the header field that holds it; a result of **GIT_PASSTHROUGH** makes the commit without a signature. |

## Types

| Name | Description |
|------|-------------|
| [**git_rebase_operation**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_operation.html){: #git_rebase_operation } | One operation of a rebase: **type**, a **git_rebase_operation_t** value, **id**, the commit to apply, and **exec**, the address of the command to run for **GIT_REBASE_OPERATION_EXEC**, in UTF-8. |
| [**git_rebase_options**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_options.html){: #git_rebase_options } | The options of a rebase: **inmemory**, 1 for a rebase that leaves the working folder and HEAD alone, the options of the merge (**merge_options**) and of the checkout (**checkout_options**), and **commit_create_cb**, a callback that makes each commit in place of **git_rebase_commit**. Fill it with **git_rebase_options_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_rebase_operation_t**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase_operation_t.html){: #git_rebase_operation_t } | The kinds of rebase operation: **GIT_REBASE_OPERATION_PICK** (0) applies a commit, **GIT_REBASE_OPERATION_REWORD** (1) and **GIT_REBASE_OPERATION_EDIT** (2) apply it so that its message or its changes can be changed, **GIT_REBASE_OPERATION_SQUASH** (3) and **GIT_REBASE_OPERATION_FIXUP** (4) join it to the previous commit, and **GIT_REBASE_OPERATION_EXEC** (5) runs a command. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_REBASE_NO_OPERATION**](https://libgit2.org/docs/reference/v1.9.1/rebase/GIT_REBASE_NO_OPERATION.html){: #GIT_REBASE_NO_OPERATION } | `-1^` (64-bit), `&HFFFFFFFF` (32-bit) | The value of **git_rebase_operation_current** before the first operation: the largest value of C's `size_t`, which is -1 in a **LongPtr**. |
| [**GIT_REBASE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/rebase/GIT_REBASE_OPTIONS_VERSION.html){: #GIT_REBASE_OPTIONS_VERSION } | `1` | The version of **git_rebase_options**, to give **git_rebase_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
