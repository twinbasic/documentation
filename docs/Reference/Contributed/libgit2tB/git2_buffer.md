---
title: git2_buffer
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_buffer
has_toc: false
---

# git2_buffer module
{: .no_toc }

The buffer in which libgit2 returns text or data for the caller to free.

The declarations of libgit2's header `git2/buffer.h`. libgit2's reference documents each name in C, under [git2/buffer.h](https://libgit2.org/docs/reference/v1.9.1/buffer/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_buf_dispose**](https://libgit2.org/docs/reference/v1.9.1/buffer/git_buf_dispose.html){: #git_buf_dispose } | Frees the memory of a **git_buf** that a libgit2 function filled. The structure itself is the caller's, and is not freed. |

## Types

| Name | Description |
|------|-------------|
| [**git_buf**](https://libgit2.org/docs/reference/v1.9.1/buffer/git_buf.html){: #git_buf } | A buffer in which a libgit2 function returns text or data, to be freed with **git_buf_dispose**: **ptr**, the address of the data, followed by a NUL byte, and **size**, its length in bytes without the NUL. **reserved** is not used. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
