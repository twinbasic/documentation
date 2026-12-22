---
title: git2_branch
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_branch
has_toc: false
---

# git2_branch module
{: .no_toc }

Creating, finding, renaming and deleting branches, and reading and setting the branch that each one follows.

The declarations of libgit2's header `git2/branch.h`. libgit2's reference documents each name in C, under [git2/branch.h](https://libgit2.org/docs/reference/v1.9.1/branch/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_branch_create**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_create.html){: #git_branch_create } | Creates a branch named *branch_name* that points at the commit *target*, and gives its new **git_reference** in *out*, freed with **git_reference_free**. A *force* other than 0 replaces a branch of the same name. Returns **GIT_EINVALIDSPEC** when the name is not valid. |
| [**git_branch_create_from_annotated**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_create_from_annotated.html){: #git_branch_create_from_annotated } | Creates a branch as **git_branch_create** does, from a **git_annotated_commit**, which gives the reflog a more exact message. |
| [**git_branch_delete**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_delete.html){: #git_branch_delete } | Deletes a branch. After a deletion that succeeds, the **git_reference** is no longer valid, and is freed with **git_reference_free** at once. |
| [**git_branch_is_checked_out**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_is_checked_out.html){: #git_branch_is_checked_out } | Returns 1 when the HEAD of the repository or of one of its worktrees points at the local branch, 0 when none does. |
| [**git_branch_is_head**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_is_head.html){: #git_branch_is_head } | Returns 1 when HEAD points at the local branch, 0 when it does not. |
| [**git_branch_iterator_free**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_iterator_free.html){: #git_branch_iterator_free } | Frees a **git_branch_iterator**. |
| [**git_branch_iterator_new**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_iterator_new.html){: #git_branch_iterator_new } | Gives a new **git_branch_iterator** in *out* over the branches of the kinds *list_flags* names (**GIT_BRANCH_LOCAL**, **GIT_BRANCH_REMOTE** or **GIT_BRANCH_ALL**), freed with **git_branch_iterator_free**. |
| [**git_branch_lookup**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_lookup.html){: #git_branch_lookup } | Looks up a branch by name: gives a new **git_reference** in *out*, freed with **git_reference_free**. *branch_type* is **GIT_BRANCH_LOCAL** or **GIT_BRANCH_REMOTE**. Returns **GIT_ENOTFOUND** when there is no such branch. |
| [**git_branch_move**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_move.html){: #git_branch_move } | Renames a local branch, and gives the **git_reference** of its new name in *out*. A *force* other than 0 replaces a branch of the same name. After a rename that succeeds, the old **git_reference** is no longer valid, and is freed with **git_reference_free** at once. |
| [**git_branch_name**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_name.html){: #git_branch_name } | Gives in *out* the address of the branch's short name in UTF-8, its reference name without `refs/heads/` or `refs/remotes/`. The text belongs to the reference. Returns **GIT_EINVALID** when the reference is not a branch. |
| [**git_branch_name_is_valid**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_name_is_valid.html){: #git_branch_name_is_valid } | Sets *valid* to 1 when *name* is a valid name for a branch, 0 when it is not. |
| [**git_branch_next**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_next.html){: #git_branch_next } | Gives the next branch of a **git_branch_iterator** in *out*, a new **git_reference** freed with **git_reference_free**, and its kind in *out_type*. Returns **GIT_ITEROVER** after the last branch. |
| [**git_branch_remote_name**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_remote_name.html){: #git_branch_remote_name } | Fills *out* with the name of the remote whose fetch refspec matches the remote-tracking branch *refname*, freed with **git_buf_dispose**. Returns **GIT_ENOTFOUND** when no remote matches, **GIT_EAMBIGUOUS** when several do. |
| [**git_branch_set_upstream**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_set_upstream.html){: #git_branch_set_upstream } | Sets the upstream of a branch in the repository's configuration to the branch *branch_name*, or removes it when *branch_name* is 0. Returns **GIT_ENOTFOUND** when there is no branch of that name. |
| [**git_branch_upstream**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_upstream.html){: #git_branch_upstream } | Gives in *out* a new **git_reference** to the remote-tracking branch of a local branch, freed with **git_reference_free**. Returns **GIT_ENOTFOUND** when it has none. |
| [**git_branch_upstream_merge**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_upstream_merge.html){: #git_branch_upstream_merge } | Fills *buf* with the local branch's `branch.<name>.merge` setting, freed with **git_buf_dispose**. |
| [**git_branch_upstream_name**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_upstream_name.html){: #git_branch_upstream_name } | Fills *out* with the full reference name of the remote-tracking branch of the local branch *refname*, freed with **git_buf_dispose**. Returns **GIT_ENOTFOUND** when it has none. |
| [**git_branch_upstream_remote**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_upstream_remote.html){: #git_branch_upstream_remote } | Fills *buf* with the local branch's `branch.<name>.remote` setting, freed with **git_buf_dispose**. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_branch_iterator**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_iterator.html){: #git_branch_iterator } | **LongPtr** | An iterator over a repository's branches, from **git_branch_iterator_new**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
