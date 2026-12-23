---
title: git2_strarray
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_strarray
has_toc: false
---

# git2_strarray module
{: .no_toc }

The array of strings that libgit2's functions take and fill, and freeing the strings that libgit2 fills it with.

The declarations of libgit2's header `git2/strarray.h`. libgit2's reference documents each name in C, under [git2/strarray.h](https://libgit2.org/docs/reference/v1.9.1/strarray/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_strarray_dispose**](https://libgit2.org/docs/reference/v1.9.1/strarray/git_strarray_dispose.html){: #git_strarray_dispose } | Frees the strings of a **git_strarray** that libgit2 filled. The structure itself belongs to the program, and libgit2 never allocates one. |

## Types

| Name | Description |
|------|-------------|
| [**git_strarray**](https://libgit2.org/docs/reference/v1.9.1/strarray/git_strarray.html){: #git_strarray } | An array of strings: **strings**, the address of an array of addresses of text in UTF-8, and **count**, the number of strings. A **git_strarray** that libgit2 fills is freed with **git_strarray_dispose**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
