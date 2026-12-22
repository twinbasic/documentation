---
title: git2_annotated_commit
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_annotated_commit
has_toc: false
---

# git2_annotated_commit module
{: .no_toc }

Annotated commits: a commit together with how it was found, the form in which merge and rebase take their commits.

The declarations of libgit2's header `git2/annotated_commit.h`. libgit2's reference documents each name in C, under [git2/annotated_commit.h](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_annotated_commit_free**](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/git_annotated_commit_free.html){: #git_annotated_commit_free } | Frees a **git_annotated_commit**. |
| [**git_annotated_commit_from_fetchhead**](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/git_annotated_commit_from_fetchhead.html){: #git_annotated_commit_from_fetchhead } | Gives a new **git_annotated_commit** in *out* for the commit *id* fetched from the branch *branch_name* of the remote at the URL *remote_url*, freed with **git_annotated_commit_free**. |
| [**git_annotated_commit_from_ref**](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/git_annotated_commit_from_ref.html){: #git_annotated_commit_from_ref } | Gives a new **git_annotated_commit** in *out* for the commit that the reference *ref* points to, freed with **git_annotated_commit_free**. It records the reference, which merge and rebase can name in what they write. |
| [**git_annotated_commit_from_revspec**](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/git_annotated_commit_from_revspec.html){: #git_annotated_commit_from_revspec } | Gives a new **git_annotated_commit** in *out* for the commit that the revision text *revspec* names, in the syntax of `git rev-parse`, freed with **git_annotated_commit_free**. |
| [**git_annotated_commit_id**](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/git_annotated_commit_id.html){: #git_annotated_commit_id } | Returns the address of the **git_oid** of the commit that *commit* stands for. |
| [**git_annotated_commit_lookup**](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/git_annotated_commit_lookup.html){: #git_annotated_commit_lookup } | Gives a new **git_annotated_commit** in *out* for the commit whose id is *id*, freed with **git_annotated_commit_free**. Unlike **git_annotated_commit_from_ref**, it records no reference for merge or rebase to name. |
| [**git_annotated_commit_ref**](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/git_annotated_commit_ref.html){: #git_annotated_commit_ref } | Returns the address of the name of the reference that *commit* was found through, in UTF-8. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
