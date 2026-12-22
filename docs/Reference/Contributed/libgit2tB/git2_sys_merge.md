---
title: git2_sys_merge
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_merge
has_toc: false
---

# git2_sys_merge module
{: .no_toc }

Merge drivers of a program's own, registered by name, that merge the files whose `merge` attribute names them.

The declarations of libgit2's header `git2/sys/merge.h`. libgit2's reference documents each name in C, under [git2/sys/merge.h](https://libgit2.org/docs/reference/v1.9.1/sys/merge/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_merge_driver_lookup**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_lookup.html){: #git_merge_driver_lookup } | Returns the address of the **git_merge_driver** registered as *name*, or 0 when there is none. |
| [**git_merge_driver_register**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_register.html){: #git_merge_driver_register } | Registers a merge driver as *name*, the name that the `merge` attribute of a file gives. libgit2 keeps the address of *driver*, so the structure lasts as long as the registration: a module-level variable, for example. Returns **GIT_EEXISTS** when the name is taken. The program registers drivers before any merge uses them, since the list of drivers is not thread-safe. |
| [**git_merge_driver_source_ancestor**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_source_ancestor.html){: #git_merge_driver_source_ancestor } | Returns the address of the **git_index_entry** of the file's common ancestor, or 0 when there is none. |
| [**git_merge_driver_source_file_options**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_source_file_options.html){: #git_merge_driver_source_file_options } | Returns the address of the **git_merge_file_options** that the merge was started with. |
| [**git_merge_driver_source_ours**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_source_ours.html){: #git_merge_driver_source_ours } | Returns the address of the **git_index_entry** of our side of the file, or 0 when there is none. |
| [**git_merge_driver_source_repo**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_source_repo.html){: #git_merge_driver_source_repo } | Returns the **git_repository** of the file to merge. |
| [**git_merge_driver_source_theirs**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_source_theirs.html){: #git_merge_driver_source_theirs } | Returns the address of the **git_index_entry** of their side of the file, or 0 when there is none. |
| [**git_merge_driver_unregister**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_unregister.html){: #git_merge_driver_unregister } | Removes the merge driver registered as *name*. libgit2's own drivers cannot be removed. Like **git_merge_driver_register**, it is called when no merge is running. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_merge_driver_apply_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_apply_fn.html){: #git_merge_driver_apply_fn } | The type of **git_merge_driver.apply**, which merges a file: on success it gives the path, the file mode and the merged content in *path_out*, *mode_out* and *merged_out*, and returns 0. It returns **GIT_PASSTHROUGH** to have the `text` driver merge the file instead, and **GIT_EMERGECONFLICT** to leave the file in conflict. |
| [**git_merge_driver_init_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_init_fn.html){: #git_merge_driver_init_fn } | The type of **git_merge_driver.initialize**, which libgit2 calls once, before the driver's first use. A negative result is a failure. |
| [**git_merge_driver_shutdown_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_shutdown_fn.html){: #git_merge_driver_shutdown_fn } | The type of **git_merge_driver.shutdown**, which libgit2 calls at most once, when the driver is removed or libgit2 shuts down, to free what the driver holds. |

## Types

| Name | Description |
|------|-------------|
| [**git_merge_driver**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver.html){: #git_merge_driver } | A merge driver, for **git_merge_driver_register**: its **version**, which is **GIT_MERGE_DRIVER_VERSION**, and its callbacks **initialize**, **shutdown** and **apply**, of which the first two can be 0. To give a driver data of its own, a program puts the structure at the start of a larger one, whose address the callbacks receive. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_MERGE_DRIVER_BINARY**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/GIT_MERGE_DRIVER_BINARY.html){: #GIT_MERGE_DRIVER_BINARY } | `"binary"` | The name of libgit2's `binary` merge driver, as a **String**: it leaves the file in conflict. |
| [**GIT_MERGE_DRIVER_TEXT**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/GIT_MERGE_DRIVER_TEXT.html){: #GIT_MERGE_DRIVER_TEXT } | `"text"` | The name of libgit2's `text` merge driver, as a **String**: it merges the lines of the file. |
| [**GIT_MERGE_DRIVER_UNION**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/GIT_MERGE_DRIVER_UNION.html){: #GIT_MERGE_DRIVER_UNION } | `"union"` | The name of libgit2's `union` merge driver, as a **String**: it keeps the lines of both sides. |
| [**GIT_MERGE_DRIVER_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/GIT_MERGE_DRIVER_VERSION.html){: #GIT_MERGE_DRIVER_VERSION } | `1` | The version of **git_merge_driver**, for its **version** field. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_merge_driver_source**](https://libgit2.org/docs/reference/v1.9.1/sys/merge/git_merge_driver_source.html){: #git_merge_driver_source } | **LongPtr** | The file that a merge driver merges, given to **git_merge_driver.apply**. The functions whose names start with **git_merge_driver_source_** read it. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
