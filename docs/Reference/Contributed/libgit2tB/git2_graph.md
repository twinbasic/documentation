---
title: git2_graph
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_graph
has_toc: false
---

# git2_graph module
{: .no_toc }

Comparing commits by their place in the history: counting the commits that separate two, and whether one descends from another.

The declarations of libgit2's header `git2/graph.h`. libgit2's reference documents each name in C, under [git2/graph.h](https://libgit2.org/docs/reference/v1.9.1/graph/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_graph_ahead_behind**](https://libgit2.org/docs/reference/v1.9.1/graph/git_graph_ahead_behind.html){: #git_graph_ahead_behind } | Counts the commits that the commit *local* reaches and the commit *upstream* does not, in *ahead*, and the reverse, in *behind*: the numbers Git shows for a branch and its upstream branch. |
| [**git_graph_descendant_of**](https://libgit2.org/docs/reference/v1.9.1/graph/git_graph_descendant_of.html){: #git_graph_descendant_of } | Returns 1 if the commit *commit* descends from the commit *ancestor*, 0 if not, or a negative error code. A commit does not descend from itself. |
| [**git_graph_reachable_from_any**](https://libgit2.org/docs/reference/v1.9.1/graph/git_graph_reachable_from_any.html){: #git_graph_reachable_from_any } | Returns 1 if the commit *commit* is reached by following the parents of any of the *length* commits of the array whose first **git_oid** is *descendant_array*, 0 if not, or a negative error code. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
