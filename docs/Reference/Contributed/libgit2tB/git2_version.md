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
| Name | Value | Description |
|------|-------|-------------|
| [**LIBGIT2_SOVERSION**](https://libgit2.org/docs/reference/v1.9.1/version/LIBGIT2_SOVERSION.html){: #LIBGIT2_SOVERSION } | `"1.9"` | The version of libgit2's binary interface, as text: it changes only when a change to the library breaks programs built against an older one, so it can differ from the version. |
| [**LIBGIT2_VERSION**](https://libgit2.org/docs/reference/v1.9.1/version/LIBGIT2_VERSION.html){: #LIBGIT2_VERSION } | `"1.9.1"` | The version of libgit2 the package declares, as text: major, minor and revision, separated by dots. |
| [**LIBGIT2_VERSION_MAJOR**](https://libgit2.org/docs/reference/v1.9.1/version/LIBGIT2_VERSION_MAJOR.html){: #LIBGIT2_VERSION_MAJOR } | `1` | The major version of libgit2 the package declares. |
| [**LIBGIT2_VERSION_MINOR**](https://libgit2.org/docs/reference/v1.9.1/version/LIBGIT2_VERSION_MINOR.html){: #LIBGIT2_VERSION_MINOR } | `9` | The minor version of libgit2 the package declares. |
| [**LIBGIT2_VERSION_NUMBER**](https://libgit2.org/docs/reference/v1.9.1/version/LIBGIT2_VERSION_NUMBER.html){: #LIBGIT2_VERSION_NUMBER } | `1090100` | The version as one number: major × 1,000,000 + minor × 10,000 + revision × 100. |
| [**LIBGIT2_VERSION_PATCH**](https://libgit2.org/docs/reference/v1.9.1/version/LIBGIT2_VERSION_PATCH.html){: #LIBGIT2_VERSION_PATCH } | `0` | The patch number of libgit2's Windows DLL, 0 for the version as published. |
| [**LIBGIT2_VERSION_REVISION**](https://libgit2.org/docs/reference/v1.9.1/version/LIBGIT2_VERSION_REVISION.html){: #LIBGIT2_VERSION_REVISION } | `1` | The revision of libgit2 the package declares, the third part of its version. |
<!-- /test -->

[**git_libgit2_version**](git2_common#git_libgit2_version) gives the version of the DLL loaded, which a program can compare with these.

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
