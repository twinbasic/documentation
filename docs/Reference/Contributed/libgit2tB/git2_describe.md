---
title: git2_describe
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_describe
has_toc: false
---

# git2_describe module
{: .no_toc }

Describing a commit by the nearest tag it comes from, as `git describe` does.

The declarations of libgit2's header `git2/describe.h`. libgit2's reference documents each name in C, under [git2/describe.h](https://libgit2.org/docs/reference/v1.9.1/describe/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_describe_commit**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_commit.html){: #git_describe_commit } | Describes a commit, or an object that leads to one, by the nearest tag or reference it comes from, as the `git describe` command does: gives a new **git_describe_result** in *result*, freed with **git_describe_result_free**. |
| [**git_describe_format**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_format.html){: #git_describe_format } | Fills *out* with the text of a **git_describe_result**, formatted by *opts*, to be freed with **git_buf_dispose**. |
| [**git_describe_format_options_init**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_format_options_init.html){: #git_describe_format_options_init } | Fills a **git_describe_format_options** with its default values; *version* is **GIT_DESCRIBE_FORMAT_OPTIONS_VERSION**. |
| [**git_describe_options_init**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_options_init.html){: #git_describe_options_init } | Fills a **git_describe_options** with its default values; *version* is **GIT_DESCRIBE_OPTIONS_VERSION**. |
| [**git_describe_result_free**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_result_free.html){: #git_describe_result_free } | Frees a **git_describe_result**. |
| [**git_describe_workdir**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_workdir.html){: #git_describe_workdir } | Describes the commit at HEAD as **git_describe_commit** does, and marks the description as dirty when the working folder has changes: gives a new **git_describe_result** in *out*, freed with **git_describe_result_free**. |

## Types

| Name | Description |
|------|-------------|
| [**git_describe_format_options**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_format_options.html){: #git_describe_format_options } | The options of **git_describe_format**, filled by **git_describe_format_options_init**. **abbreviated_size** is the least number of digits of an abbreviated commit id, and **always_use_long_format** asks for the long format even where a shorter one would do. **dirty_suffix** is the address of the text in UTF-8 added to the description of a working folder with changes. |
| [**git_describe_options**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_options.html){: #git_describe_options } | The options of **git_describe_commit** and **git_describe_workdir**, filled by **git_describe_options_init**. **describe_strategy** is a **git_describe_strategy_t** value, **max_candidates_tags** is the number of tags considered, and **pattern** is the address of a pattern in UTF-8 that a tag's name must match. With **show_commit_oid_as_fallback** not 0, a commit that no tag or reference matches is described by its id. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_describe_strategy_t**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_strategy_t.html){: #git_describe_strategy_t } | The references that a description can use, in **git_describe_options.describe_strategy**. **GIT_DESCRIBE_DEFAULT** (0) uses annotated tags only, **GIT_DESCRIBE_TAGS** (1) any tag, as the `--tags` option of `git describe` does, and **GIT_DESCRIBE_ALL** (2) any reference, as its `--all` option does. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_DESCRIBE_DEFAULT_ABBREVIATED_SIZE**](https://libgit2.org/docs/reference/v1.9.1/describe/GIT_DESCRIBE_DEFAULT_ABBREVIATED_SIZE.html){: #GIT_DESCRIBE_DEFAULT_ABBREVIATED_SIZE } | `7` | The default of **git_describe_format_options.abbreviated_size**. |
| [**GIT_DESCRIBE_DEFAULT_MAX_CANDIDATES_TAGS**](https://libgit2.org/docs/reference/v1.9.1/describe/GIT_DESCRIBE_DEFAULT_MAX_CANDIDATES_TAGS.html){: #GIT_DESCRIBE_DEFAULT_MAX_CANDIDATES_TAGS } | `10` | The default of **git_describe_options.max_candidates_tags**, and its largest value: a larger value counts as 10. |
| [**GIT_DESCRIBE_FORMAT_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/describe/GIT_DESCRIBE_FORMAT_OPTIONS_VERSION.html){: #GIT_DESCRIBE_FORMAT_OPTIONS_VERSION } | `1` | The version of **git_describe_format_options**, to give **git_describe_format_options_init**. |
| [**GIT_DESCRIBE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/describe/GIT_DESCRIBE_OPTIONS_VERSION.html){: #GIT_DESCRIBE_OPTIONS_VERSION } | `1` | The version of **git_describe_options**, to give **git_describe_options_init**. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_describe_result**](https://libgit2.org/docs/reference/v1.9.1/describe/git_describe_result.html){: #git_describe_result } | **LongPtr** | The result of **git_describe_commit** or **git_describe_workdir**, turned into text by **git_describe_format**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
