---
title: git2_reflog
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_reflog
has_toc: false
---

# git2_reflog module
{: .no_toc }

Reflogs, the logs of where a reference pointed: reading their entries, adding and removing entries, and renaming or deleting a reflog.

The declarations of libgit2's header `git2/reflog.h`. libgit2's reference documents each name in C, under [git2/reflog.h](https://libgit2.org/docs/reference/v1.9.1/reflog/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_reflog_append**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_append.html){: #git_reflog_append } | Adds an entry to a reflog in memory: the reference now points to *id*, *committer* made the change, and *msg*, which can be 0, is its message. **git_reflog_write** writes it to disk. |
| [**git_reflog_delete**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_delete.html){: #git_reflog_delete } | Deletes the reflog of the reference named *name*. |
| [**git_reflog_drop**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_drop.html){: #git_reflog_drop } | Removes the entry at position *idx*, where 0 is the newest, from a reflog in memory. With *rewrite_previous_entry* 1, the old id of the newer entry next to it is changed so that the history has no gap. Returns **GIT_ENOTFOUND** when there is no such entry. |
| [**git_reflog_entry_byindex**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_entry_byindex.html){: #git_reflog_entry_byindex } | Returns the entry at position *idx* of a reflog, where 0 is the newest: a **git_reflog_entry** that belongs to the reflog, or 0 when there is no such entry. |
| [**git_reflog_entry_committer**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_entry_committer.html){: #git_reflog_entry_committer } | Returns the address of the **git_signature** of the entry's committer. |
| [**git_reflog_entry_id_new**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_entry_id_new.html){: #git_reflog_entry_id_new } | Returns the address of the id that the reference pointed to after the change, a **git_oid**. |
| [**git_reflog_entry_id_old**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_entry_id_old.html){: #git_reflog_entry_id_old } | Returns the address of the id that the reference pointed to before the change, a **git_oid**. |
| [**git_reflog_entry_message**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_entry_message.html){: #git_reflog_entry_message } | Returns the address of the entry's message, in UTF-8. |
| [**git_reflog_entrycount**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_entrycount.html){: #git_reflog_entrycount } | Returns the number of entries in a reflog. |
| [**git_reflog_free**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_free.html){: #git_reflog_free } | Frees a **git_reflog**. |
| [**git_reflog_read**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_read.html){: #git_reflog_read } | Reads the reflog of the reference named *name*, and gives it in *out*, a new **git_reflog** freed with **git_reflog_free**. A reference that has no reflog yet gives an empty one. |
| [**git_reflog_rename**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_rename.html){: #git_reflog_rename } | Renames the reflog of the reference *old_name* to *name*. Returns **GIT_EINVALIDSPEC** when *name* is not a valid reference name. |
| [**git_reflog_write**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_write.html){: #git_reflog_write } | Writes a reflog in memory back to its file, which it locks while it writes. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
