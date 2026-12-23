---
title: git2_object
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_object
has_toc: false
---

# git2_object module
{: .no_toc }

Objects of any type: looking them up, their id and type, and following them to an object of another type.

The declarations of libgit2's header `git2/object.h`. libgit2's reference documents each name in C, under [git2/object.h](https://libgit2.org/docs/reference/v1.9.1/object/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_object_dup**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_dup.html){: #git_object_dup } | Copies a **git_object**: gives the copy in *dest*, freed with **git_object_free**. |
| [**git_object_free**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_free.html){: #git_object_free } | Frees a **git_object**. |
| [**git_object_id**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_id.html){: #git_object_id } | Returns the address of the object's id, a **git_oid**. |
| [**git_object_lookup**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_lookup.html){: #git_object_lookup } | Looks up an object by its id: gives a new **git_object** in *object*, freed with **git_object_free**. *type* is the object's type, or **GIT_OBJECT_ANY** for any type. |
| [**git_object_lookup_bypath**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_lookup_bypath.html){: #git_object_lookup_bypath } | Looks up the object of type *type* at *path* in the tree that *treeish* leads to: gives a new **git_object** in *out*, freed with **git_object_free**. |
| [**git_object_lookup_prefix**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_lookup_prefix.html){: #git_object_lookup_prefix } | As **git_object_lookup**, from the first *len* hexadecimal digits of the id; *len* must be at least **GIT_OID_MINPREFIXLEN**, and the digits must match one object only. |
| [**git_object_owner**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_owner.html){: #git_object_owner } | Returns the **git_repository** that holds the object, a handle that is not to be freed. |
| [**git_object_peel**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_peel.html){: #git_object_peel } | Follows an object to the object of type *target_type* it leads to, such as a tag to its commit or a commit to its tree: gives a new **git_object** in *peeled*, freed with **git_object_free**. Returns **GIT_EINVALIDSPEC** or **GIT_EPEEL** when the object cannot lead to that type. |
| [**git_object_rawcontent_is_valid**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_rawcontent_is_valid.html){: #git_object_rawcontent_is_valid } | Sets *valid* to 1 if the *len* bytes at *buf* are valid content for an object of type *object_type*, or to 0 if not. |
| [**git_object_short_id**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_short_id.html){: #git_object_short_id } | Writes into the **git_buf** *out* the shortest start of the object's id, in hexadecimal digits, that names no other object of the repository; it is at least `core.abbrev` digits long. |
| [**git_object_string2type**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_string2type.html){: #git_object_string2type } | Returns the **git_object_t** that a type name in UTF-8 stands for, such as **GIT_OBJECT_COMMIT** for `commit`. |
| [**git_object_type**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_type.html){: #git_object_type } | Returns the type of the object, a **git_object_t**. |
| [**git_object_type2string**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_type2string.html){: #git_object_type2string } | Returns the address of the name of a **git_object_t** in UTF-8, such as `commit`; the text belongs to libgit2 and is never freed. |
| [**git_object_typeisloose**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_typeisloose.html){: #git_object_typeisloose } | Returns 1 if a loose object, one stored in a file of its own, can be of type *type*, and 0 if not. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_OBJECT_SIZE_MAX**](https://libgit2.org/docs/reference/v1.9.1/object/GIT_OBJECT_SIZE_MAX.html){: #GIT_OBJECT_SIZE_MAX } | `-1^` | The largest size an object can have, C's **UINT64_MAX**: all 64 bits set, which read as -1 in a **LongLong**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
