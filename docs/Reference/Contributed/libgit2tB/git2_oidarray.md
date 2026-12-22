---
title: git2_oidarray
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_oidarray
has_toc: false
---

# git2_oidarray module
{: .no_toc }

The array of object ids that some functions fill, and the function that frees it.

The declarations of libgit2's header `git2/oidarray.h`. libgit2's reference documents each name in C, under [git2/oidarray.h](https://libgit2.org/docs/reference/v1.9.1/oidarray/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_oidarray_dispose**](https://libgit2.org/docs/reference/v1.9.1/oidarray/git_oidarray_dispose.html){: #git_oidarray_dispose } | Frees the ids of a **git_oidarray** that libgit2 filled. The structure itself is not freed. |

## Types

| Name | Description |
|------|-------------|
| [**git_oidarray**](https://libgit2.org/docs/reference/v1.9.1/oidarray/git_oidarray.html){: #git_oidarray } | An array of object ids that libgit2 fills: **ids**, the address of an array of **git_oid** structures, and **count**, their number. **git_oidarray_dispose** frees them. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
