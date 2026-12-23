---
title: git2_revparse
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_revparse
has_toc: false
---

# git2_revparse module
{: .no_toc }

Finding the objects that a revision text names, such as `HEAD~2`, a branch name or a range of commits.

The declarations of libgit2's header `git2/revparse.h`. libgit2's reference documents each name in C, under [git2/revparse.h](https://libgit2.org/docs/reference/v1.9.1/revparse/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_revparse**](https://libgit2.org/docs/reference/v1.9.1/revparse/git_revparse.html){: #git_revparse } | Reads the revision text *spec*, which can be a range, into the **git_revspec** *revspec*: the objects at its ends, and what kind of text it is. Returns **GIT_ENOTFOUND**, **GIT_EAMBIGUOUS** or **GIT_EINVALIDSPEC** when *spec* names nothing, names more than one object, or is not valid. |
| [**git_revparse_ext**](https://libgit2.org/docs/reference/v1.9.1/revparse/git_revparse_ext.html){: #git_revparse_ext } | Finds the object that the revision text *spec* names, and gives a new **git_object** in *object_out*, freed with **git_object_free**. When *spec* goes through a reference, as `main@{upstream}` does, it also gives a new **git_reference** in *reference_out*, freed with **git_reference_free**. |
| **git_revparse_single_**{: #git_revparse_single_ } | Finds the object that the revision text *spec*, such as `HEAD~2`, names, and gives a new **git_object** in *out*, freed with **git_object_free**. C's name is **git_revparse_single**; the package names it **git_revparse_single_** because twinBASIC names do not depend on case, and C's name would be the same as that of **GIT_REVPARSE_SINGLE**, a constant of **git2_deprecated**. |

## Types

| Name | Description |
|------|-------------|
| [**git_revspec**](https://libgit2.org/docs/reference/v1.9.1/revparse/git_revspec.html){: #git_revspec } | The result of **git_revparse**: **from** and **to**, the objects at the two ends of the text, each a **git_object** freed with **git_object_free**, and **flags**, of **git_revspec_t** values. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_revspec_t**](https://libgit2.org/docs/reference/v1.9.1/revparse/git_revspec_t.html){: #git_revspec_t } | What kind of revision text **git_revparse** read, in **git_revspec.flags**: **GIT_REVSPEC_SINGLE** (1) for one object, **GIT_REVSPEC_RANGE** (2) for a range of commits, and **GIT_REVSPEC_MERGE_BASE** (4) for a range written with `...`. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
