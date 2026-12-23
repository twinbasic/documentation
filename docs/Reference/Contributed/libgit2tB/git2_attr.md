---
title: git2_attr
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_attr
has_toc: false
---

# git2_attr module
{: .no_toc }

Attributes: the values that `.gitattributes` files give a path, and attribute macros.

The declarations of libgit2's header `git2/attr.h`. libgit2's reference documents each name in C, under [git2/attr.h](https://libgit2.org/docs/reference/v1.9.1/attr/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_attr_add_macro**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_add_macro.html){: #git_attr_add_macro } | Defines an attribute macro in the repository: the macro *name* stands for the attributes listed in *values*. |
| [**git_attr_cache_flush**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_cache_flush.html){: #git_attr_cache_flush } | Empties the repository's cache of attribute files, so that the next lookup reads them from disk again. |
| [**git_attr_foreach**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_foreach.html){: #git_attr_foreach } | Calls *callback* once for each attribute that applies to *path*, with its name and value; *flags* is a combination of the **GIT_ATTR_CHECK_** constants. A result other than 0 from the callback stops it, and is the function's result. |
| [**git_attr_foreach_ext**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_foreach_ext.html){: #git_attr_foreach_ext } | As **git_attr_foreach**, with the options *opts*, a **git_attr_options**, in place of the flags of **git_attr_foreach**. |
| [**git_attr_get**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_get.html){: #git_attr_get } | Gives in *value_out* the address of the value that the attribute *name* has for *path*; the value belongs to libgit2, and **git_attr_value** says what kind it is. *flags* is a combination of the **GIT_ATTR_CHECK_** constants, and a relative *path* starts at the repository's root folder. |
| [**git_attr_get_ext**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_get_ext.html){: #git_attr_get_ext } | As **git_attr_get**, with the options *opts*, a **git_attr_options**, in place of the flags of **git_attr_get**. |
| [**git_attr_get_many**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_get_many.html){: #git_attr_get_many } | Looks up *num_attr* attributes of *path* in one call: *names* is the first of an array of addresses of names, and *values_out* the first of an array that receives the address of each value. |
| [**git_attr_get_many_ext**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_get_many_ext.html){: #git_attr_get_many_ext } | As **git_attr_get_many**, with the options *opts*, a **git_attr_options**, in place of the flags of **git_attr_get_many**. |
| [**git_attr_value**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_value.html){: #git_attr_value } | Returns the kind of the attribute value at an address that **git_attr_get** gave, a **git_attr_value_t**, such as **GIT_ATTR_VALUE_STRING** for a text value. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_attr_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_foreach_cb.html){: #git_attr_foreach_cb } | The callback that **git_attr_foreach** calls once for each attribute of a path, with the addresses of its name and its value in UTF-8; a result other than 0 stops it. The value's address is 0 for an attribute made unspecified. |

## Types

| Name | Description |
|------|-------------|
| [**git_attr_options**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_options.html){: #git_attr_options } | The options of an attribute lookup: **version**, set to **GIT_ATTR_OPTIONS_VERSION**; **flags**, a combination of the **GIT_ATTR_CHECK_** constants; and **attr_commit_id**, the commit whose `.gitattributes` file **GIT_ATTR_CHECK_INCLUDE_COMMIT** reads. **commit_id** is an older field for the same commit, which holds its id's address. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_attr_value_t**](https://libgit2.org/docs/reference/v1.9.1/attr/git_attr_value_t.html){: #git_attr_value_t } | The kinds of attribute value that **git_attr_value** returns: set (**GIT_ATTR_VALUE_TRUE**, 1), unset (**GIT_ATTR_VALUE_FALSE**, 2), given a text value (**GIT_ATTR_VALUE_STRING**, 3), or none of these (**GIT_ATTR_VALUE_UNSPECIFIED**, 0). |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_ATTR_CHECK_FILE_THEN_INDEX**](https://libgit2.org/docs/reference/v1.9.1/attr/GIT_ATTR_CHECK_FILE_THEN_INDEX.html){: #GIT_ATTR_CHECK_FILE_THEN_INDEX } | `0` | The default place of an attribute lookup: the attribute files of the working folder first, then those of the index. |
| [**GIT_ATTR_CHECK_INCLUDE_COMMIT**](https://libgit2.org/docs/reference/v1.9.1/attr/GIT_ATTR_CHECK_INCLUDE_COMMIT.html){: #GIT_ATTR_CHECK_INCLUDE_COMMIT } | `16` | A flag of an attribute lookup: it also reads the `.gitattributes` file of the commit in **git_attr_options.attr_commit_id**. |
| [**GIT_ATTR_CHECK_INCLUDE_HEAD**](https://libgit2.org/docs/reference/v1.9.1/attr/GIT_ATTR_CHECK_INCLUDE_HEAD.html){: #GIT_ATTR_CHECK_INCLUDE_HEAD } | `8` | A flag of an attribute lookup: it also reads the `.gitattributes` file of the commit HEAD names. |
| [**GIT_ATTR_CHECK_INDEX_ONLY**](https://libgit2.org/docs/reference/v1.9.1/attr/GIT_ATTR_CHECK_INDEX_ONLY.html){: #GIT_ATTR_CHECK_INDEX_ONLY } | `2` | A place of an attribute lookup: the attribute files of the index only. |
| [**GIT_ATTR_CHECK_INDEX_THEN_FILE**](https://libgit2.org/docs/reference/v1.9.1/attr/GIT_ATTR_CHECK_INDEX_THEN_FILE.html){: #GIT_ATTR_CHECK_INDEX_THEN_FILE } | `1` | A place of an attribute lookup: the attribute files of the index first, then those of the working folder. |
| [**GIT_ATTR_CHECK_NO_SYSTEM**](https://libgit2.org/docs/reference/v1.9.1/attr/GIT_ATTR_CHECK_NO_SYSTEM.html){: #GIT_ATTR_CHECK_NO_SYSTEM } | `4` | A flag of an attribute lookup: it leaves out the system-wide attribute file. |
| [**GIT_ATTR_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/attr/GIT_ATTR_OPTIONS_VERSION.html){: #GIT_ATTR_OPTIONS_VERSION } | `1` | The version of **git_attr_options** that the package declares, for its **version** field. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
