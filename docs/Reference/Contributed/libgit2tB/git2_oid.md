---
title: git2_oid
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_oid
has_toc: false
---

# git2_oid module
{: .no_toc }

Object ids: the **git_oid** structure, converting it to and from hexadecimal text, and comparing ids.

The declarations of libgit2's header `git2/oid.h`. libgit2's reference documents each name in C, under [git2/oid.h](https://libgit2.org/docs/reference/v1.9.1/oid/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_oid_cmp**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_cmp.html){: #git_oid_cmp } | Compares two ids: returns a negative number if *a* sorts before *b*, 0 if they are equal, and a positive number if *a* sorts after *b*. |
| [**git_oid_cpy**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_cpy.html){: #git_oid_cpy } | Copies the id *src* into *out*. |
| [**git_oid_equal**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_equal.html){: #git_oid_equal } | Returns 1 if two ids are equal, and 0 if not. |
| [**git_oid_fmt**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_fmt.html){: #git_oid_fmt } | Writes an id as 40 hexadecimal digits at the address *out*, with no null byte after them. |
| [**git_oid_fromraw**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_fromraw.html){: #git_oid_fromraw } | Sets *out* from the 20 bytes of an id at the address *raw*. |
| [**git_oid_fromstr**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_fromstr.html){: #git_oid_fromstr } | Sets *out* from the 40 hexadecimal digits at the address *str*, which need not end with a null byte. |
| [**git_oid_fromstrn**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_fromstrn.html){: #git_oid_fromstrn } | Sets *out* from the first *length* hexadecimal digits at the address *str*, the start of an id. |
| [**git_oid_fromstrp**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_fromstrp.html){: #git_oid_fromstrp } | Sets *out* from hexadecimal digits at the address *str* that end with a null byte. |
| [**git_oid_is_zero**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_is_zero.html){: #git_oid_is_zero } | Returns 1 if every byte of the id is 0, and 0 if not. |
| [**git_oid_ncmp**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_ncmp.html){: #git_oid_ncmp } | Compares the first *len* hexadecimal digits of two ids: returns 0 if they match. |
| [**git_oid_nfmt**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_nfmt.html){: #git_oid_nfmt } | Writes the first *n* hexadecimal digits of an id at the address *out*. Bytes past the 40th are set to 0, and no null byte is added otherwise. |
| [**git_oid_pathfmt**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_pathfmt.html){: #git_oid_pathfmt } | Writes an id at the address *out* as the path of its loose object file: two hexadecimal digits, `/`, and the other 38, with no null byte after them. |
| [**git_oid_shorten_add**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_shorten_add.html){: #git_oid_shorten_add } | Adds an id, as hexadecimal text at *text_id*, to a **git_oid_shorten**. Returns the fewest digits that tell apart every id added so far, or a negative error code. |
| [**git_oid_shorten_free**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_shorten_free.html){: #git_oid_shorten_free } | Frees a **git_oid_shorten**. |
| [**git_oid_shorten_new**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_shorten_new.html){: #git_oid_shorten_new } | Returns a new **git_oid_shorten**, freed with **git_oid_shorten_free**, whose lengths are never less than *min_length*; 0 when there is not enough memory. |
| [**git_oid_strcmp**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_strcmp.html){: #git_oid_strcmp } | Compares an id with the hexadecimal text at *str*: returns 0 if they match, a negative number if the id sorts first, and a positive one if it sorts after. It returns -1 too when *str* is not a valid id. |
| [**git_oid_streq**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_streq.html){: #git_oid_streq } | Returns 0 if an id equals the hexadecimal text at *str*, and -1 if not. |
| [**git_oid_tostr**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_tostr.html){: #git_oid_tostr } | Writes an id as hexadecimal text, ending with a null byte, into the *n* bytes at *out*, shortened if they are fewer than 41, and returns *out*. |
| [**git_oid_tostr_s**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_tostr_s.html){: #git_oid_tostr_s } | Returns the address of an id as hexadecimal text, ending with a null byte, in a buffer that belongs to libgit2, one for each thread; 0 on failure. |

## Types

| Name | Description |
|------|-------------|
| [**git_oid**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid.html){: #git_oid } | An object id: the 20 bytes of a SHA-1 hash, in **id**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_oid_t**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_t.html){: #git_oid_t } | The kinds of object id: only **GIT_OID_SHA1** (1), a SHA-1 hash. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_OID_DEFAULT**](https://libgit2.org/docs/reference/v1.9.1/oid/GIT_OID_DEFAULT.html){: #GIT_OID_DEFAULT } | `1` | The kind of object id used by default, **GIT_OID_SHA1**. |
| [**GIT_OID_MAX_HEXSIZE**](https://libgit2.org/docs/reference/v1.9.1/oid/GIT_OID_MAX_HEXSIZE.html){: #GIT_OID_MAX_HEXSIZE } | `40` | The most hexadecimal digits an object id has. |
| [**GIT_OID_MAX_SIZE**](https://libgit2.org/docs/reference/v1.9.1/oid/GIT_OID_MAX_SIZE.html){: #GIT_OID_MAX_SIZE } | `20` | The most bytes an object id has. |
| [**GIT_OID_MINPREFIXLEN**](https://libgit2.org/docs/reference/v1.9.1/oid/GIT_OID_MINPREFIXLEN.html){: #GIT_OID_MINPREFIXLEN } | `4` | The fewest hexadecimal digits of the start of an id that a lookup by prefix accepts. |
| [**GIT_OID_SHA1_HEXSIZE**](https://libgit2.org/docs/reference/v1.9.1/oid/GIT_OID_SHA1_HEXSIZE.html){: #GIT_OID_SHA1_HEXSIZE } | `40` | The number of hexadecimal digits of a SHA-1 id. |
| [**GIT_OID_SHA1_HEXZERO**](https://libgit2.org/docs/reference/v1.9.1/oid/GIT_OID_SHA1_HEXZERO.html){: #GIT_OID_SHA1_HEXZERO } | `"0000000000000000000000000000000000000000"` | A SHA-1 id of all zeros, as hexadecimal text. |
| [**GIT_OID_SHA1_SIZE**](https://libgit2.org/docs/reference/v1.9.1/oid/GIT_OID_SHA1_SIZE.html){: #GIT_OID_SHA1_SIZE } | `20` | The number of bytes of a SHA-1 id. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_oid_shorten**](https://libgit2.org/docs/reference/v1.9.1/oid/git_oid_shorten.html){: #git_oid_shorten } | **LongPtr** | An id shortener, which finds how many hexadecimal digits tell a set of ids apart: a handle freed with **git_oid_shorten_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
