---
title: git2_global
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_global
has_toc: false
---

# git2_global module
{: .no_toc }

Starting libgit2 before its first use, and freeing its global state after its last.

The declarations of libgit2's header `git2/global.h`. libgit2's reference documents each name in C, under [git2/global.h](https://libgit2.org/docs/reference/v1.9.1/global/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: GlobalTests.git_libgit2_init_CountsItsCalls -->
| Name | Description |
|------|-------------|
| [**git_libgit2_init**](https://libgit2.org/docs/reference/v1.9.1/global/git_libgit2_init.html){: #git_libgit2_init } | Starts libgit2, before any other of its functions is called. Returns how many calls are not yet matched by **git_libgit2_shutdown**, this one included, or a negative error code. |
| [**git_libgit2_shutdown**](https://libgit2.org/docs/reference/v1.9.1/global/git_libgit2_shutdown.html){: #git_libgit2_shutdown } | Matches one call of **git_libgit2_init**, and frees libgit2's global state once every call is matched. Returns how many calls are still not matched, or a negative error code. |
<!-- /test -->

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
