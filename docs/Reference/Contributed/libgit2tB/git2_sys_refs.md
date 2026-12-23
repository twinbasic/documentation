---
title: git2_sys_refs
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_refs
has_toc: false
---

# git2_sys_refs module
{: .no_toc }

Making reference objects, for a reference database backend of a program's own.

The declarations of libgit2's header `git2/sys/refs.h`. libgit2's reference documents each name in C, under [git2/sys/refs.h](https://libgit2.org/docs/reference/v1.9.1/sys/refs/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_reference__alloc**](https://libgit2.org/docs/reference/v1.9.1/sys/refs/git_reference__alloc.html){: #git_reference__alloc } | Returns a new direct **git_reference** named *name* that points at the object *oid*, or 0 on an error; *peel* is the id of the first object that is not a tag, following *oid*. For a reference database backend. |
| [**git_reference__alloc_symbolic**](https://libgit2.org/docs/reference/v1.9.1/sys/refs/git_reference__alloc_symbolic.html){: #git_reference__alloc_symbolic } | Returns a new symbolic **git_reference** named *name* that points at the reference *target*, or 0 on an error. For a reference database backend. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
