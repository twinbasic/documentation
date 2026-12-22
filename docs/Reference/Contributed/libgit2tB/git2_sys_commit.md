---
title: git2_sys_commit
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_commit
has_toc: false
---

# git2_sys_commit module
{: .no_toc }

Creating a commit from the ids of its tree and its parents, which libgit2 does not check.

The declarations of libgit2's header `git2/sys/commit.h`. libgit2's reference documents each name in C, under [git2/sys/commit.h](https://libgit2.org/docs/reference/v1.9.1/sys/commit/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_commit_create_from_callback**](https://libgit2.org/docs/reference/v1.9.1/sys/commit/git_commit_create_from_callback.html){: #git_commit_create_from_callback } | As **git_commit_create_from_ids**, with the parents' ids given one at a time by *parent_cb*, which is called with *parent_payload*. |
| [**git_commit_create_from_ids**](https://libgit2.org/docs/reference/v1.9.1/sys/commit/git_commit_create_from_ids.html){: #git_commit_create_from_ids } | Creates a commit from the id of its tree and the ids of its parents, as **git_commit_create** does from objects, and sets *id* to the new commit's id. *parents* is the first of *parent_count* addresses of **git_oid**s, and libgit2 does not check that the tree and the parents exist. *update_ref*, if not 0, names a reference to move to the new commit. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_commit_parent_callback**](https://libgit2.org/docs/reference/v1.9.1/sys/commit/git_commit_parent_callback.html){: #git_commit_parent_callback } | The callback that **git_commit_create_from_callback** calls with *idx*, the number of parents given so far: it returns the address of the next parent's **git_oid**, or 0 when there are no more. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
