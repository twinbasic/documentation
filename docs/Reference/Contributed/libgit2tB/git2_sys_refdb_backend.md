---
title: git2_sys_refdb_backend
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_refdb_backend
has_toc: false
---

# git2_sys_refdb_backend module
{: .no_toc }

Reference database backends: the structure of functions through which libgit2 reads and writes references and their logs, for a program to supply its own.

The declarations of libgit2's header `git2/sys/refdb_backend.h`. libgit2's reference documents each name in C, under [git2/sys/refdb_backend.h](https://libgit2.org/docs/reference/v1.9.1/sys/refdb_backend/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_refdb_backend_fs**](https://libgit2.org/docs/reference/v1.9.1/sys/refdb_backend/git_refdb_backend_fs.html){: #git_refdb_backend_fs } | Gives in *backend_out* the address of a new **git_refdb_backend** that keeps the references of *repo* in files, the backend libgit2 gives a repository when it opens it. |
| [**git_refdb_init_backend**](https://libgit2.org/docs/reference/v1.9.1/sys/refdb_backend/git_refdb_init_backend.html){: #git_refdb_init_backend } | Fills a **git_refdb_backend** with the default values; *version* is **GIT_REFDB_BACKEND_VERSION**. |
| [**git_refdb_set_backend**](https://libgit2.org/docs/reference/v1.9.1/sys/refdb_backend/git_refdb_set_backend.html){: #git_refdb_set_backend } | Makes *backend* the backend of the reference database *refdb*. The database then owns the backend and frees it: the caller does not. |

## Callbacks

| Name | Description |
|------|-------------|
| **git_refdb_backend_compress_cb**{: #git_refdb_backend_compress_cb } | The type of **git_refdb_backend.compress**: makes the stored references more compact, for files by packing the loose ones. A backend can leave it out. |
| **git_refdb_backend_del_cb**{: #git_refdb_backend_del_cb } | The type of **git_refdb_backend.del**: deletes the reference *ref_name* and its log. When *old_id* or *old_target* is given, it first checks that the reference still has that value or target. |
| **git_refdb_backend_ensure_log_cb**{: #git_refdb_backend_ensure_log_cb } | The type of **git_refdb_backend.ensure_log**: makes sure the reference *refname* has a log, to which later writes add entries. |
| **git_refdb_backend_exists_cb**{: #git_refdb_backend_exists_cb } | The type of **git_refdb_backend.exists**: sets *exists* to 1 if the reference *ref_name* exists, or to 0 if not. |
| **git_refdb_backend_free_cb**{: #git_refdb_backend_free_cb } | The type of **git_refdb_backend.free**: frees all the backend holds, the structure included. |
| **git_refdb_backend_has_log_cb**{: #git_refdb_backend_has_log_cb } | The type of **git_refdb_backend.has_log**: returns 1 if the reference *refname* has a log, 0 if not, or a negative error code. |
| **git_refdb_backend_iterator_cb**{: #git_refdb_backend_iterator_cb } | The type of **git_refdb_backend.iterator**: gives in *iter* the address of a new **git_reference_iterator** over the references, only those that match *glob* when it is given. |
| **git_refdb_backend_lock_cb**{: #git_refdb_backend_lock_cb } | The type of **git_refdb_backend.lock**: locks the reference *refname*, and gives in *payload_out* a value that **unlock** receives. A backend can leave it out, but transactions need it. |
| **git_refdb_backend_lookup_cb**{: #git_refdb_backend_lookup_cb } | The type of **git_refdb_backend.lookup**: gives the reference *ref_name* in *out*, or returns **GIT_ENOTFOUND** when there is none. |
| **git_refdb_backend_reflog_delete_cb**{: #git_refdb_backend_reflog_delete_cb } | The type of **git_refdb_backend.reflog_delete**: deletes the log of the reference *name*. |
| **git_refdb_backend_reflog_read_cb**{: #git_refdb_backend_reflog_read_cb } | The type of **git_refdb_backend.reflog_read**: reads the log of the reference *name*, and gives it in *out*. |
| **git_refdb_backend_reflog_rename_cb**{: #git_refdb_backend_reflog_rename_cb } | The type of **git_refdb_backend.reflog_rename**: moves the log of the reference *old_name* to the name *new_name*. |
| **git_refdb_backend_reflog_write_cb**{: #git_refdb_backend_reflog_write_cb } | The type of **git_refdb_backend.reflog_write**: stores the whole log *reflog* of a reference, the entries already stored included. |
| **git_refdb_backend_rename_cb**{: #git_refdb_backend_rename_cb } | The type of **git_refdb_backend.rename**: renames the reference *old_name* to *new_name*, and gives the renamed reference in *out*. It replaces a reference of the new name only when *force* is not 0; *who* and *message* are for the log entry. |
| **git_refdb_backend_unlock_cb**{: #git_refdb_backend_unlock_cb } | The type of **git_refdb_backend.unlock**: ends a lock that **lock** made, with its *payload*. *success* is 1 to update the reference to *ref*, 2 to delete it, or 0 to discard the lock; when *update_reflog* is 1, *sig* and *message* make an entry of its log. |
| **git_refdb_backend_write_cb**{: #git_refdb_backend_write_cb } | The type of **git_refdb_backend.write**: stores the reference *ref*, and replaces one of the same name only when *force* is not 0. Without *force*, when *old* or *old_target* is given, it first checks that the reference still has that value or target; *who* and *message* are for the log entry. |
| **git_reference_iterator_free_cb**{: #git_reference_iterator_free_cb } | The type of **git_reference_iterator.free**: frees the iterator. |
| **git_reference_iterator_next_cb**{: #git_reference_iterator_next_cb } | The type of **git_reference_iterator.next**: gives the next reference in *ref*, or returns **GIT_ITEROVER** at the end. |
| **git_reference_iterator_next_name_cb**{: #git_reference_iterator_next_name_cb } | The type of **git_reference_iterator.next_name**: gives in *ref_name* the address of the next reference's name in UTF-8, or returns **GIT_ITEROVER** at the end. |

## Types

| Name | Description |
|------|-------------|
| [**git_refdb_backend**](https://libgit2.org/docs/reference/v1.9.1/sys/refdb_backend/git_refdb_backend.html){: #git_refdb_backend } | A backend of a reference database: **version**, and the functions libgit2 calls to find, list, write, rename and delete references and to read and write their logs, such as **exists**, **lookup**, **iterator**, **write** and **free**. Fill it with **git_refdb_init_backend**. |
| [**git_reference_iterator**](https://libgit2.org/docs/reference/v1.9.1/sys/refdb_backend/git_reference_iterator.html){: #git_reference_iterator } | An iterator over references, as a backend makes it: **db**, the **git_refdb**, and the functions **next**, **next_name** and **free**. A backend's own iterator structure begins with it. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_REFDB_BACKEND_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/refdb_backend/GIT_REFDB_BACKEND_VERSION.html){: #GIT_REFDB_BACKEND_VERSION } | `1` | The version of **git_refdb_backend**, to give **git_refdb_init_backend**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
