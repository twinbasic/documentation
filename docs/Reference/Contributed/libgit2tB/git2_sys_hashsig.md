---
title: git2_sys_hashsig
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_hashsig
has_toc: false
---

# git2_sys_hashsig module
{: .no_toc }

Similarity signatures of text, computed from its lines, which tell how alike two texts are.

The declarations of libgit2's header `git2/sys/hashsig.h`. libgit2's reference documents each name in C, under [git2/sys/hashsig.h](https://libgit2.org/docs/reference/v1.9.1/sys/hashsig/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_hashsig_compare**](https://libgit2.org/docs/reference/v1.9.1/sys/hashsig/git_hashsig_compare.html){: #git_hashsig_compare } | Returns how alike the texts of two similarity signatures are, from 0 to 100 (the most alike), or a negative error code. |
| [**git_hashsig_create**](https://libgit2.org/docs/reference/v1.9.1/sys/hashsig/git_hashsig_create.html){: #git_hashsig_create } | Computes the similarity signature of *buflen* bytes of text at *buf*, and gives a new **git_hashsig** in *out*, freed with **git_hashsig_free**. Returns **GIT_EBUFS** when the text is too short for a signature, unless *opts* has **GIT_HASHSIG_ALLOW_SMALL_FILES**. |
| [**git_hashsig_create_fromfile**](https://libgit2.org/docs/reference/v1.9.1/sys/hashsig/git_hashsig_create_fromfile.html){: #git_hashsig_create_fromfile } | Computes the similarity signature of the text file at *path*, reading at most 4096 bytes at a time, and gives a new **git_hashsig** in *out*, freed with **git_hashsig_free**. Returns **GIT_EBUFS** as **git_hashsig_create** does. |
| [**git_hashsig_free**](https://libgit2.org/docs/reference/v1.9.1/sys/hashsig/git_hashsig_free.html){: #git_hashsig_free } | Frees a **git_hashsig**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_hashsig_option_t**](https://libgit2.org/docs/reference/v1.9.1/sys/hashsig/git_hashsig_option_t.html){: #git_hashsig_option_t } | How a similarity signature treats whitespace: one of **GIT_HASHSIG_NORMAL** (0), **GIT_HASHSIG_IGNORE_WHITESPACE** (1) and **GIT_HASHSIG_SMART_WHITESPACE** (2), never two of them. **GIT_HASHSIG_ALLOW_SMALL_FILES** (4) can be added to any of them, to accept text too short for a full signature. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_hashsig**](https://libgit2.org/docs/reference/v1.9.1/sys/hashsig/git_hashsig.html){: #git_hashsig } | **LongPtr** | A handle to a similarity signature of text, computed from the hashes of its lines; two signatures tell how alike their texts are. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
