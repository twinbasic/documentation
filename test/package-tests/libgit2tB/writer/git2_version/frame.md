---
title: git2_version
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_version
has_toc: false
---

# git2_version module
{: .no_toc }

The version of libgit2 that the package declares.

The declarations of libgit2's header `git2/version.h`. libgit2's reference documents each name in C, under [git2/version.h](https://libgit2.org/docs/reference/v1.9.1/version/index.html), and a name below links to its page there.

* TOC
{:toc}

## Constants

<!-- test: GlobalTests.git_libgit2_version_IsTheVersionOfTheConstants -->
{{table:consts}}
<!-- /test -->

[**git_libgit2_version**](git2_common#git_libgit2_version) gives the version of the DLL loaded, which a program can compare with these.

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
