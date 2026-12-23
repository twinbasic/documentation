---
title: git2_revwalk
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_revwalk
has_toc: false
---

# git2_revwalk module
{: .no_toc }

The revision walker: going through the commits of a history, from the commits chosen as starting points to their ancestors, in a chosen order.

The declarations of libgit2's header `git2/revwalk.h`. libgit2's reference documents each name in C, under [git2/revwalk.h](https://libgit2.org/docs/reference/v1.9.1/revwalk/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_revwalk_add_hide_cb**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_add_hide_cb.html){: #git_revwalk_add_hide_cb } | Sets the **git_revwalk_hide_cb** function that the walker calls for each commit, with *payload*, to ask whether to hide it; `vbNullPtr` as *hide_cb* removes the function. |
| [**git_revwalk_free**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_free.html){: #git_revwalk_free } | Frees a **git_revwalk**. A *walk* of 0 does nothing. |
| [**git_revwalk_hide**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_hide.html){: #git_revwalk_hide } | Hides the commit *commit_id* and its ancestors from the walker's output. |
| [**git_revwalk_hide_glob**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_hide_glob.html){: #git_revwalk_hide_glob } | Hides the commits that the references matching the pattern *glob* point to, and their ancestors. The pattern is completed as for **git_revwalk_push_glob**. |
| [**git_revwalk_hide_head**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_hide_head.html){: #git_revwalk_hide_head } | Hides the commit that `HEAD` points to, and its ancestors. |
| [**git_revwalk_hide_ref**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_hide_ref.html){: #git_revwalk_hide_ref } | Hides the commit that the reference named *refname* points to, and its ancestors. |
| [**git_revwalk_new**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_new.html){: #git_revwalk_new } | Creates a revision walker for a repository, and gives it in *out*, a new **git_revwalk** freed with **git_revwalk_free**. A walker is used on one thread only; reusing it for several traversals costs less than creating new ones. |
| [**git_revwalk_next**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_next.html){: #git_revwalk_next } | Gives in *out* the id of the walker's next commit. Returns **GIT_ITEROVER** when no commit is left, and the walker is then reset. |
| [**git_revwalk_push**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_push.html){: #git_revwalk_push } | Adds the commit *id* as a starting point of the walker. A walker needs at least one starting point. |
| [**git_revwalk_push_glob**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_push_glob.html){: #git_revwalk_push_glob } | Adds as starting points the commits that the references matching the pattern *glob* point to; references to other objects are skipped. A pattern that does not start with `refs/` gets it, and a pattern without `?`, `*` or `[` gets `/*` at its end. |
| [**git_revwalk_push_head**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_push_head.html){: #git_revwalk_push_head } | Adds the commit that `HEAD` points to as a starting point. |
| [**git_revwalk_push_range**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_push_range.html){: #git_revwalk_push_range } | Takes a range *range* of the form `<commit>..<commit>`, each commit as **git_revparse_single_** reads it: hides the commit on the left, and adds the one on the right as a starting point. |
| [**git_revwalk_push_ref**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_push_ref.html){: #git_revwalk_push_ref } | Adds the commit that the reference named *refname* points to as a starting point. |
| [**git_revwalk_repository**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_repository.html){: #git_revwalk_repository } | Returns the **git_repository** of the walker. |
| [**git_revwalk_reset**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_reset.html){: #git_revwalk_reset } | Clears the starting points and the hidden commits of a walker, ready for a new traversal. A walker that reaches the end of its traversal resets itself. |
| [**git_revwalk_simplify_first_parent**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_simplify_first_parent.html){: #git_revwalk_simplify_first_parent } | Makes the walker follow only the first parent of each commit. |
| [**git_revwalk_sorting**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_sorting.html){: #git_revwalk_sorting } | Sets the order in which the walker returns commits, a combination of **git_sort_t** values, and resets the walker. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_revwalk_hide_cb**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk_hide_cb.html){: #git_revwalk_hide_cb } | The function that **git_revwalk_add_hide_cb** sets: the walker calls it with the id of a commit and the payload, and a result other than 0 hides the commit and its ancestors. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_sort_t**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_sort_t.html){: #git_sort_t } | The order in which a revision walker returns commits, for **git_revwalk_sorting**. **GIT_SORT_NONE** (0), the default, returns the newest commits first, as git does; **GIT_SORT_TOPOLOGICAL** (1) returns each commit after all of its children; **GIT_SORT_TIME** (2) sorts by commit time. **GIT_SORT_REVERSE** (4) reverses the order, and combines with the others. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
