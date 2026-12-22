---
title: git2_sys_config
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_config
has_toc: false
---

# git2_sys_config module
{: .no_toc }

Custom configuration backends: the structure a program fills to store configuration its own way, and the functions that add such a backend to a configuration.

The declarations of libgit2's header `git2/sys/config.h`. libgit2's reference documents each name in C, under [git2/sys/config.h](https://libgit2.org/docs/reference/v1.9.1/sys/config/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_config_backend_from_string_IsExported, ExportTests.git_config_backend_from_values_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_config_backend_from_string**](#git_config_backend_from_string) or [**git_config_backend_from_values**](#git_config_backend_from_values), which the package declares: a program that calls one compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists them all.

| Name | Description |
|------|-------------|
| [**git_config_add_backend**](https://libgit2.org/docs/reference/v1.9.1/sys/config/git_config_add_backend.html){: #git_config_add_backend } | Adds the backend *file* to the configuration *cfg* at the priority level *level*, a **git_config_level_t** value; the configuration then frees the backend. *repo*, which can be 0, is the repository whose conditional includes the backend reads. When the level already has a backend, a *force* of 1 replaces it, and a *force* of 0 gives **GIT_EEXISTS**. |
| [**git_config_backend_from_string**](https://libgit2.org/docs/reference/v1.9.1/sys/config/git_config_backend_from_string.html){: #git_config_backend_from_string } | Creates a configuration backend in memory from *len* bytes of text at *cfg*, in the format of a git configuration file, and gives its address in *out*. *opts* is a **git_config_backend_memory_options**. |
| [**git_config_backend_from_values**](https://libgit2.org/docs/reference/v1.9.1/sys/config/git_config_backend_from_values.html){: #git_config_backend_from_values } | Creates a configuration backend in memory from *len* settings, each a text of the form `key=value`, and gives its address in *out*. *values* is the first of an array of the texts' addresses, and *opts* is a **git_config_backend_memory_options**. |
| [**git_config_init_backend**](https://libgit2.org/docs/reference/v1.9.1/sys/config/git_config_init_backend.html){: #git_config_init_backend } | Fills a **git_config_backend** with its default values; *version* is **GIT_CONFIG_BACKEND_VERSION**. |

## Callbacks

| Name | Description |
|------|-------------|
| **git_config_backend_del_cb**{: #git_config_backend_del_cb } | The type of **git_config_backend.del**: deletes the setting *key*. |
| **git_config_backend_del_multivar_cb**{: #git_config_backend_del_multivar_cb } | The type of **git_config_backend.del_multivar**: deletes the values of the setting *key* that match the regular expression *regexp*. |
| **git_config_backend_entry_free_cb**{: #git_config_backend_entry_free_cb } | The type of **git_config_backend_entry.free**: frees the entry. A program frees an entry with **git_config_entry_free**, which calls it. |
| **git_config_backend_free_cb**{: #git_config_backend_free_cb } | The type of **git_config_backend.free**: frees the backend. |
| **git_config_backend_get_cb**{: #git_config_backend_get_cb } | The type of **git_config_backend.get**: gives in *entry* the address of a **git_config_backend_entry** that holds the setting *key*. |
| **git_config_backend_iterator_cb**{: #git_config_backend_iterator_cb } | The type of **git_config_backend.iterator**: gives in its first argument the address of a new **git_config_iterator** over the backend's settings. |
| **git_config_backend_lock_cb**{: #git_config_backend_lock_cb } | The type of **git_config_backend.lock**: locks the backend's store against writes. Changes made while it is locked stay hidden from other readers until **unlock**. |
| **git_config_backend_open_cb**{: #git_config_backend_open_cb } | The type of **git_config_backend.open**: opens the backend's store and reads it, for the priority level *level*. *repo* can be 0. |
| **git_config_backend_set_cb**{: #git_config_backend_set_cb } | The type of **git_config_backend.set**: sets the setting *key* to *value*. |
| **git_config_backend_set_multivar_cb**{: #git_config_backend_set_multivar_cb } | The type of **git_config_backend.set_multivar**: sets to *value* the values of the setting *name* that match the regular expression *regexp*. |
| **git_config_backend_snapshot_cb**{: #git_config_backend_snapshot_cb } | The type of **git_config_backend.snapshot**: gives in its first argument the address of a new backend, a read-only copy of the backend in its second. |
| **git_config_backend_unlock_cb**{: #git_config_backend_unlock_cb } | The type of **git_config_backend.unlock**: unlocks the backend's store, and keeps the changes made while it was locked when *success* is not 0, or drops them when it is 0. |
| **git_config_iterator_free_cb**{: #git_config_iterator_free_cb } | The type of **git_config_iterator.free**: frees the iterator. |
| **git_config_iterator_next_cb**{: #git_config_iterator_next_cb } | The type of **git_config_iterator.next**: gives in *entry* the address of the current **git_config_backend_entry**, and moves the iterator to the next one. It returns **GIT_ITEROVER** when no entry is left. |

## Types

| Name | Description |
|------|-------------|
| [**git_config_backend**](https://libgit2.org/docs/reference/v1.9.1/sys/config/git_config_backend.html){: #git_config_backend } | A configuration backend: the structure that a custom backend fills with its functions, such as **open**, **get**, **set**, **iterator** and **free**, to store configuration its own way. **readonly** is 1 for a snapshot, and **cfg** is the configuration that the backend belongs to. **git_config_init_backend** fills it. |
| [**git_config_backend_entry**](https://libgit2.org/docs/reference/v1.9.1/sys/config/git_config_backend_entry.html){: #git_config_backend_entry } | An entry of a configuration backend: **entry**, the **git_config_entry** that a program reads, and **free**, the function that frees it. |
| [**git_config_backend_memory_options**](https://libgit2.org/docs/reference/v1.9.1/sys/config/git_config_backend_memory_options.html){: #git_config_backend_memory_options } | The options of **git_config_backend_from_string** and **git_config_backend_from_values**: **backend_type**, the backend type its entries report, `in-memory` when 0, and **origin_path**, the path its entries report, none when 0. A program sets **version** to **GIT_CONFIG_BACKEND_MEMORY_OPTIONS_VERSION**. |
| [**git_config_iterator**](https://libgit2.org/docs/reference/v1.9.1/sys/config/git_config_iterator.html){: #git_config_iterator } | An iterator over a backend's settings: **backend**, the address of the **git_config_backend**, **flags**, and the functions **next** and **free**. A custom backend's iterator starts with this structure. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_CONFIG_BACKEND_MEMORY_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/config/GIT_CONFIG_BACKEND_MEMORY_OPTIONS_VERSION.html){: #GIT_CONFIG_BACKEND_MEMORY_OPTIONS_VERSION } | `1` | The version of **git_config_backend_memory_options**, to set in its **version**. |
| [**GIT_CONFIG_BACKEND_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/config/GIT_CONFIG_BACKEND_VERSION.html){: #GIT_CONFIG_BACKEND_VERSION } | `1` | The version of **git_config_backend**, to give **git_config_init_backend**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
