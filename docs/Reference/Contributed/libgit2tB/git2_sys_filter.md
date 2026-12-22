---
title: git2_sys_filter
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_filter
has_toc: false
---

# git2_sys_filter module
{: .no_toc }

Writing and registering a custom filter, and building a list of filters by hand.

The declarations of libgit2's header `git2/sys/filter.h`. libgit2's reference documents each name in C, under [git2/sys/filter.h](https://libgit2.org/docs/reference/v1.9.1/sys/filter/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_filter_init**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_init.html){: #git_filter_init } | Fills a **git_filter** with its default values; *version* is **GIT_FILTER_VERSION**. |
| [**git_filter_list_length**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_list_length.html){: #git_filter_list_length } | Returns the number of filters in a **git_filter_list**. |
| [**git_filter_list_new**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_list_new.html){: #git_filter_list_new } | Gives in *out* a new empty **git_filter_list** for the direction *mode*, freed with **git_filter_list_free**. *options* is a combination of **git_filter_flag_t** values, and *repo* gives the configuration. |
| [**git_filter_list_push**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_list_push.html){: #git_filter_list_push } | Adds *filter* to the end of the list *fl*, with *payload* as the data that its **check** callback would otherwise make. |
| [**git_filter_lookup**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_lookup.html){: #git_filter_lookup } | Returns the address of the **git_filter** registered under *name*, or 0 when there is none. |
| [**git_filter_register**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_register.html){: #git_filter_register } | Registers *filter* under *name* with the priority *priority*: filters run from the lowest priority to the highest toward the working folder, and from the highest to the lowest toward the repository. Returns **GIT_EEXISTS** when *name* is taken. libgit2 keeps the address of *filter*, so the structure must stay where it is while the filter is registered. |
| [**git_filter_source_filemode**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_source_filemode.html){: #git_filter_source_filemode } | Returns the file mode of the file being filtered, or 0 when it is not known. |
| [**git_filter_source_flags**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_source_flags.html){: #git_filter_source_flags } | Returns the **git_filter_flag_t** flags of the filtering. |
| [**git_filter_source_id**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_source_id.html){: #git_filter_source_id } | Returns the address of the **git_oid** of the file being filtered, or 0 when it is not known, as is often the case toward the repository. |
| [**git_filter_source_mode**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_source_mode.html){: #git_filter_source_mode } | Returns the direction of the filtering, a **git_filter_mode_t** value. |
| [**git_filter_source_path**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_source_path.html){: #git_filter_source_path } | Returns the address of the path of the file being filtered, in UTF-8. |
| [**git_filter_source_repo**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_source_repo.html){: #git_filter_source_repo } | Returns the **git_repository** of the file being filtered. |
| [**git_filter_unregister**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_unregister.html){: #git_filter_unregister } | Removes the filter registered under *name*. The built-in filters cannot be removed. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_filter_apply_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_apply_fn.html){: #git_filter_apply_fn } | The type of **git_filter.apply**, the older form of **stream**: filters the content of *from* into *to*. It returns 0 when it wrote the result, **GIT_PASSTHROUGH** to leave the content as it is, or another error code to stop the filtering. |
| [**git_filter_check_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_check_fn.html){: #git_filter_check_fn } | The type of **git_filter.check**, which decides whether the filter applies to the file *src*: *attr_values* holds the values of the filter's attributes, and *payload* can be set to data for the other callbacks. It returns 0 to apply the filter, **GIT_PASSTHROUGH** to skip it, or an error code to stop the filtering. |
| [**git_filter_cleanup_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_cleanup_fn.html){: #git_filter_cleanup_fn } | The type of **git_filter.cleanup**, called after the filter is applied to a file, to free the *payload* that **check**, **apply** or **stream** made. |
| [**git_filter_init_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_init_fn.html){: #git_filter_init_fn } | The type of **git_filter.initialize**, called once, just before the filter is first used. A negative result is an error. |
| [**git_filter_shutdown_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_shutdown_fn.html){: #git_filter_shutdown_fn } | The type of **git_filter.shutdown**, called once, when the filter is unregistered or libgit2 shuts down, to free what the filter holds. |
| [**git_filter_stream_fn**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_stream_fn.html){: #git_filter_stream_fn } | The type of **git_filter.stream**: gives in *out* the address of a **git_writestream** that receives the file's content, filters it, and writes the result to *next*. |

## Types

| Name | Description |
|------|-------------|
| [**git_filter**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter.html){: #git_filter } | A filter to register with **git_filter_register**: **attributes**, the names of the attributes that select the files it applies to, such as `eol crlf text`, and its callbacks, **initialize**, **shutdown**, **check**, **stream** (or the older **apply**) and **cleanup**. Fill it with **git_filter_init**. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_FILTER_CRLF**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/GIT_FILTER_CRLF.html){: #GIT_FILTER_CRLF } | `"crlf"` | The name of the built-in filter that converts line endings, `crlf`. |
| [**GIT_FILTER_CRLF_PRIORITY**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/GIT_FILTER_CRLF_PRIORITY.html){: #GIT_FILTER_CRLF_PRIORITY } | `0` | The priority of the built-in filter `crlf`. |
| [**GIT_FILTER_DRIVER_PRIORITY**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/GIT_FILTER_DRIVER_PRIORITY.html){: #GIT_FILTER_DRIVER_PRIORITY } | `200` | The priority for a filter that acts as a Git filter driver: it then runs after the built-in filters toward the working folder, and before them toward the repository. |
| [**GIT_FILTER_IDENT**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/GIT_FILTER_IDENT.html){: #GIT_FILTER_IDENT } | `"ident"` | The name of the built-in filter that expands `$Id$` with the id of the file's blob, `ident`. |
| [**GIT_FILTER_IDENT_PRIORITY**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/GIT_FILTER_IDENT_PRIORITY.html){: #GIT_FILTER_IDENT_PRIORITY } | `100` | The priority of the built-in filter `ident`. |
| [**GIT_FILTER_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/GIT_FILTER_VERSION.html){: #GIT_FILTER_VERSION } | `1` | The version of **git_filter**, to give **git_filter_init**. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_filter_source**](https://libgit2.org/docs/reference/v1.9.1/sys/filter/git_filter_source.html){: #git_filter_source } | **LongPtr** | The file that a filter is applied to, as the filter's callbacks receive it: a handle that belongs to libgit2, read with the **git_filter_source_** functions. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
