---
title: git2_common
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_common
has_toc: false
---

# git2_common module
{: .no_toc }

libgit2 as a whole: the version that is loaded, the features it was built with, and its global options.

The declarations of libgit2's header `git2/common.h`. libgit2's reference documents each name in C, under [git2/common.h](https://libgit2.org/docs/reference/v1.9.1/common/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_libgit2_feature_backend**](https://libgit2.org/docs/reference/v1.9.1/common/git_libgit2_feature_backend.html){: #git_libgit2_feature_backend } | Returns the address of the name of the library that provides a **git_feature_t** feature in this build of libgit2, in UTF-8, such as `winhttp` for **GIT_FEATURE_HTTPS** or `builtin` for one libgit2 provides itself. The result is 0 when the build does not have the feature. |
| [**git_libgit2_features**](https://libgit2.org/docs/reference/v1.9.1/common/git_libgit2_features.html){: #git_libgit2_features } | Returns the features of this build of libgit2, a combination of **git_feature_t** values. |
| [**git_libgit2_opts**](https://libgit2.org/docs/reference/v1.9.1/common/git_libgit2_opts.html){: #git_libgit2_opts } | Gets or sets a global option of libgit2, the **git_libgit2_opt_t** value *option*. The extra arguments depend on the option: a `GIT_OPT_SET_` option takes the new value, a `GIT_OPT_ENABLE_` option 1 or 0 to turn a behaviour on or off, and a `GIT_OPT_GET_` option the address of a variable, or of a **git_buf**, that receives the value. A few take two, such as **GIT_OPT_SET_SEARCH_PATH**, which takes a **git_config_level_t** value and a list of folders. |
| [**git_libgit2_prerelease**](https://libgit2.org/docs/reference/v1.9.1/common/git_libgit2_prerelease.html){: #git_libgit2_prerelease } | Returns the address of the prerelease name of this build of libgit2, such as `alpha` or `rc1`, in UTF-8, or 0 for a final release. |
| [**git_libgit2_version**](https://libgit2.org/docs/reference/v1.9.1/common/git_libgit2_version.html){: #git_libgit2_version } | Gives the version of the libgit2 that is loaded: its major version in *major*, its minor version in *minor* and its revision in *rev*. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_feature_t**](https://libgit2.org/docs/reference/v1.9.1/common/git_feature_t.html){: #git_feature_t } | The features that a build of libgit2 can have, as the bits that **git_libgit2_features** combines, such as **GIT_FEATURE_THREADS** (1), **GIT_FEATURE_HTTPS** (2) and **GIT_FEATURE_SSH** (4). **git_libgit2_feature_backend** names the library that provides each. |
| [**git_libgit2_opt_t**](https://libgit2.org/docs/reference/v1.9.1/common/git_libgit2_opt_t.html){: #git_libgit2_opt_t } | The global options that **git_libgit2_opts** gets or sets, most of them in pairs of `GIT_OPT_GET_` and `GIT_OPT_SET_`, such as **GIT_OPT_SET_SEARCH_PATH** (5), the folders where the configuration files of a level are looked for, and **GIT_OPT_SET_SERVER_TIMEOUT** (41), the time limit of a read from or write to a server, in milliseconds. A `GIT_OPT_ENABLE_` option turns a behaviour on or off. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_PATH_LIST_SEPARATOR**](https://libgit2.org/docs/reference/v1.9.1/common/GIT_PATH_LIST_SEPARATOR.html){: #GIT_PATH_LIST_SEPARATOR } | `59` | The character code of the separator in a list of paths, `;`, as in a search path given to **GIT_OPT_SET_SEARCH_PATH**. |
| [**GIT_PATH_MAX**](https://libgit2.org/docs/reference/v1.9.1/common/GIT_PATH_MAX.html){: #GIT_PATH_MAX } | `4096` | The limit on the length of a path in libgit2, in bytes. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
