---
title: git2_refspec
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_refspec
has_toc: false
---

# git2_refspec module
{: .no_toc }

Refspecs, the rules that map the references of one repository to those of another in a fetch or a push: reading them, and applying them to reference names.

The declarations of libgit2's header `git2/refspec.h`. libgit2's reference documents each name in C, under [git2/refspec.h](https://libgit2.org/docs/reference/v1.9.1/refspec/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_refspec_direction**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_direction.html){: #git_refspec_direction } | Returns the direction of the refspec: **GIT_DIRECTION_FETCH** or **GIT_DIRECTION_PUSH**. |
| [**git_refspec_dst**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_dst.html){: #git_refspec_dst } | Returns the address of the refspec's destination, the part after its `:`, in UTF-8. |
| [**git_refspec_dst_matches**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_dst_matches.html){: #git_refspec_dst_matches } | Returns 1 when the reference name *refname* matches the refspec's destination, 0 when it does not. |
| [**git_refspec_force**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_force.html){: #git_refspec_force } | Returns 1 when the refspec allows updates that are not fast-forward (its text starts with `+`), 0 when it does not. |
| [**git_refspec_free**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_free.html){: #git_refspec_free } | Frees a **git_refspec** from **git_refspec_parse**. |
| [**git_refspec_parse**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_parse.html){: #git_refspec_parse } | Reads the refspec *input*, text in UTF-8, and gives a new **git_refspec** in *refspec*, freed with **git_refspec_free**. *is_fetch* is other than 0 for a fetch refspec and 0 for a push refspec. |
| [**git_refspec_rtransform**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_rtransform.html){: #git_refspec_rtransform } | Fills *out* with the name on the source side of the refspec that maps to the reference *name* on its destination side, to be freed with **git_buf_dispose**: the reverse of **git_refspec_transform**. |
| [**git_refspec_src**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_src.html){: #git_refspec_src } | Returns the address of the refspec's source, the part before its `:`, in UTF-8. |
| [**git_refspec_src_matches**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_src_matches.html){: #git_refspec_src_matches } | Returns 1 when the reference name *refname* matches the refspec's source, 0 when it does not. |
| [**git_refspec_src_matches_negative**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_src_matches_negative.html){: #git_refspec_src_matches_negative } | Returns 1 when the refspec is a negative one (its text starts with `^`) and the reference name *refname* matches its source, 0 otherwise. |
| [**git_refspec_string**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_string.html){: #git_refspec_string } | Returns the address of the refspec's whole text, as it was given, in UTF-8. |
| [**git_refspec_transform**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec_transform.html){: #git_refspec_transform } | Fills *out* with the name that the reference *name* maps to on the destination side of the refspec, to be freed with **git_buf_dispose**. *name* must match the refspec's source. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
