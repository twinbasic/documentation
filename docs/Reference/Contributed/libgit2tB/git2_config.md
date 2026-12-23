---
title: git2_config
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_config
has_toc: false
---

# git2_config module
{: .no_toc }

Reading and writing Git's configuration files, at each of their levels.

The declarations of libgit2's header `git2/config.h`. libgit2's reference documents each name in C, under [git2/config.h](https://libgit2.org/docs/reference/v1.9.1/config/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_config_add_file_ondisk**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_add_file_ondisk.html){: #git_config_add_file_ondisk } | Adds the configuration file at *path* to *cfg* at the level *level*; a file that does not exist is created when it is first written to. Returns **GIT_EEXISTS** when *cfg* already has a file at that level and *force* is 0. *repo* is used for conditional includes, and can be 0. |
| [**git_config_backend_foreach_match**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_backend_foreach_match.html){: #git_config_backend_foreach_match } | Calls *callback* for each variable of the single backend *backend* whose name matches the regular expression *regexp*, or for each variable when *regexp* is 0. |
| [**git_config_delete_entry**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_delete_entry.html){: #git_config_delete_entry } | Deletes the variable *name* from the file that *cfg* writes to. |
| [**git_config_delete_multivar**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_delete_multivar.html){: #git_config_delete_multivar } | Deletes the values of the multivar *name* that the regular expression *regexp* matches, from the file that *cfg* writes to. |
| [**git_config_entry_free**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_entry_free.html){: #git_config_entry_free } | Frees a **git_config_entry** from **git_config_get_entry**. |
| [**git_config_find_global**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_find_global.html){: #git_config_find_global } | Fills *out* with the path of the global configuration file, `.gitconfig` in the user's home folder, freed with **git_buf_dispose**. Returns **GIT_ENOTFOUND** when there is no such file. |
| [**git_config_find_programdata**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_find_programdata.html){: #git_config_find_programdata } | Fills *out* with the path of the configuration file in `%PROGRAMDATA%\Git`, which portable Git uses, freed with **git_buf_dispose**. Returns **GIT_ENOTFOUND** when there is no such file. |
| [**git_config_find_system**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_find_system.html){: #git_config_find_system } | Fills *out* with the path of the system-wide configuration file, freed with **git_buf_dispose**. Returns **GIT_ENOTFOUND** when there is no such file. |
| [**git_config_find_xdg**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_find_xdg.html){: #git_config_find_xdg } | Fills *out* with the path of the XDG configuration file, `.config/git/config` in the user's home folder, freed with **git_buf_dispose**. Returns **GIT_ENOTFOUND** when there is no such file. |
| [**git_config_foreach**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_foreach.html){: #git_config_foreach } | Calls *callback* for each variable of *cfg*. A result other than 0 from the callback stops the calls, and the function returns it. |
| [**git_config_foreach_match**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_foreach_match.html){: #git_config_foreach_match } | Calls *callback* for each variable of *cfg* whose name matches the regular expression *regexp*. A result other than 0 from the callback stops the calls, and the function returns it. |
| [**git_config_free**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_free.html){: #git_config_free } | Frees a **git_config**. |
| [**git_config_get_bool**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_bool.html){: #git_config_get_bool } | Gives in *out* the value of the boolean variable *name*, 1 or 0. Returns **GIT_ENOTFOUND** when the variable is not set. |
| [**git_config_get_entry**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_entry.html){: #git_config_get_entry } | Gives in *out* the address of a new **git_config_entry** for the variable *name*, freed with **git_config_entry_free**. Returns **GIT_ENOTFOUND** when the variable is not set. |
| [**git_config_get_int32**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_int32.html){: #git_config_get_int32 } | Gives in *out* the value of the number variable *name*, as a **Long**. Returns **GIT_ENOTFOUND** when the variable is not set. |
| [**git_config_get_int64**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_int64.html){: #git_config_get_int64 } | Gives in *out* the value of the number variable *name*, as a **LongLong**. Returns **GIT_ENOTFOUND** when the variable is not set. |
| [**git_config_get_mapped**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_mapped.html){: #git_config_get_mapped } | Gives in *out* the number that the value of the variable *name* maps to, in the array of *map_n* **git_configmap** entries that starts at *maps*. Returns an error when no entry matches. |
| [**git_config_get_multivar_foreach**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_multivar_foreach.html){: #git_config_get_multivar_foreach } | Calls *callback* for each value of the multivar *name*, or for each value that the regular expression *regexp* matches when it is not 0. |
| [**git_config_get_path**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_path.html){: #git_config_get_path } | Fills *out* with the value of the path variable *name*, freed with **git_buf_dispose**. A leading `~` is replaced by the global search path, the user's home folder by default. |
| [**git_config_get_string**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_string.html){: #git_config_get_string } | Gives in *out* the address of the value of the variable *name*, in UTF-8; the text belongs to *cfg*, and lasts until *cfg* is freed. *cfg* must be a snapshot, from **git_config_snapshot**. |
| [**git_config_get_string_buf**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_get_string_buf.html){: #git_config_get_string_buf } | Fills *out* with a copy of the value of the variable *name*, freed with **git_buf_dispose**. Unlike **git_config_get_string**, it works on any **git_config**. |
| [**git_config_iterator_free**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_iterator_free.html){: #git_config_iterator_free } | Frees a **git_config_iterator**. |
| [**git_config_iterator_glob_new**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_iterator_glob_new.html){: #git_config_iterator_glob_new } | Gives in *out* the address of a new **git_config_iterator** over the variables of *cfg* whose name matches the regular expression *regexp*, freed with **git_config_iterator_free**. |
| [**git_config_iterator_new**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_iterator_new.html){: #git_config_iterator_new } | Gives in *out* the address of a new **git_config_iterator** over all the variables of *cfg*, freed with **git_config_iterator_free**. **git_config_next** reads it. |
| [**git_config_lock**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_lock.html){: #git_config_lock } | Locks the file that *cfg* writes to, so that no one else writes to it, and gives in *tx* a new **git_transaction**. The changes made after the lock are written by **git_transaction_commit**; committing or freeing the transaction unlocks the file. |
| [**git_config_lookup_map_value**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_lookup_map_value.html){: #git_config_lookup_map_value } | Gives in *out* the number that the text *value* maps to, in the array of *map_n* **git_configmap** entries that starts at *maps*. Returns an error when no entry matches. |
| [**git_config_multivar_iterator_new**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_multivar_iterator_new.html){: #git_config_multivar_iterator_new } | Gives in *out* the address of a new **git_config_iterator** over the values of the multivar *name*, or over those that the regular expression *regexp* matches when it is not 0, freed with **git_config_iterator_free**. |
| [**git_config_new**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_new.html){: #git_config_new } | Gives in *out* a new **git_config** with no file in it, freed with **git_config_free**. |
| [**git_config_next**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_next.html){: #git_config_next } | Gives in *entry* the address of the next **git_config_entry** of the iterator *iter*. The entry belongs to the iterator, and the program reads it before the next call. Returns **GIT_ITEROVER** when there is no more entry. |
| [**git_config_open_default**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_open_default.html){: #git_config_open_default } | Gives in *out* a new **git_config** of the global, XDG, system and ProgramData files, the configuration outside any repository, freed with **git_config_free**. |
| [**git_config_open_global**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_open_global.html){: #git_config_open_global } | Gives in *out* a new **git_config** of the one global file of *config* to write to: the XDG file when *config* has one, the global file when not. It is freed with **git_config_free**. |
| [**git_config_open_level**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_open_level.html){: #git_config_open_level } | Gives in *out* a new **git_config** of the file at the level *level* of *parent* alone, freed with **git_config_free**. Returns **GIT_ENOTFOUND** when *parent* has no file at that level. |
| [**git_config_open_ondisk**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_open_ondisk.html){: #git_config_open_ondisk } | Gives in *out* a new **git_config** of the one file at *path*, freed with **git_config_free**. |
| [**git_config_parse_bool**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_parse_bool.html){: #git_config_parse_bool } | Gives in *out* 1 or 0 for the text *value*, read as Git reads a boolean: `true`, `yes`, `on` and a number other than 0 give 1. |
| [**git_config_parse_int32**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_parse_int32.html){: #git_config_parse_int32 } | Gives in *out* the number in the text *value*, as a **Long**. A suffix `k`, `m` or `g` multiplies it by 1,024, 1,048,576 or 1,073,741,824. |
| [**git_config_parse_int64**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_parse_int64.html){: #git_config_parse_int64 } | Gives in *out* the number in the text *value*, as a **LongLong**. A suffix `k`, `m` or `g` multiplies it by 1,024, 1,048,576 or 1,073,741,824. |
| [**git_config_parse_path**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_parse_path.html){: #git_config_parse_path } | Fills *out* with the path *value*, freed with **git_buf_dispose**. A leading `~` is replaced by the global search path, the user's home folder by default. |
| [**git_config_set_bool**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_set_bool.html){: #git_config_set_bool } | Sets the variable *name* to the boolean *value* in the file that *cfg* writes to. |
| [**git_config_set_int32**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_set_int32.html){: #git_config_set_int32 } | Sets the variable *name* to the number *value* in the file that *cfg* writes to. |
| [**git_config_set_int64**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_set_int64.html){: #git_config_set_int64 } | Sets the variable *name* to the 64-bit number *value* in the file that *cfg* writes to. |
| [**git_config_set_multivar**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_set_multivar.html){: #git_config_set_multivar } | Sets to *value* the values of the multivar *name* that the regular expression *regexp* matches, in the file that *cfg* writes to. When no value matches, it adds *value* as a new value. |
| [**git_config_set_string**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_set_string.html){: #git_config_set_string } | Sets the variable *name* to a copy of the text *value* in the file that *cfg* writes to. |
| [**git_config_set_writeorder**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_set_writeorder.html){: #git_config_set_writeorder } | Sets the order in which the files of *cfg* are tried for writing, which is from the highest level down by default. *levels* is the first of *len* **git_config_level_t** values in an array, and a level left out of it is not written to. |
| [**git_config_snapshot**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_snapshot.html){: #git_config_snapshot } | Gives in *out* a new **git_config** that keeps the values that *config* has now, freed with **git_config_free**. **git_config_get_string** needs one. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_config_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_foreach_cb.html){: #git_config_foreach_cb } | The callback that **git_config_foreach**, **git_config_foreach_match**, **git_config_get_multivar_foreach** and **git_config_backend_foreach_match** call for each variable, with its **git_config_entry**. A result other than 0 stops the calls. |

## Types

| Name | Description |
|------|-------------|
| [**git_config_entry**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_entry.html){: #git_config_entry } | A configuration variable: **name** and **value**, the addresses of their text in UTF-8, **origin_path**, the path of the file it comes from, and **level**, the **git_config_level_t** of that file. |
| [**git_configmap**](https://libgit2.org/docs/reference/v1.9.1/config/git_configmap.html){: #git_configmap } | One entry of the table with which **git_config_get_mapped** and **git_config_lookup_map_value** turn a value into a number: **type**, a **git_configmap_t** value, **str_match**, the text to match when **type** is **GIT_CONFIGMAP_STRING**, and **map_value**, the number a match gives. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_config_level_t**](https://libgit2.org/docs/reference/v1.9.1/config/git_config_level_t.html){: #git_config_level_t } | The levels of the configuration files, from the lowest priority to the highest, such as **GIT_CONFIG_LEVEL_SYSTEM** (2), **GIT_CONFIG_LEVEL_GLOBAL** (4) for the user's file and **GIT_CONFIG_LEVEL_LOCAL** (5) for the repository's own; a program's own files start at **GIT_CONFIG_LEVEL_APP** (7). For a variable set at several levels, the highest level wins. **GIT_CONFIG_HIGHEST_LEVEL** (-1) stands for the highest level there is. |
| [**git_configmap_t**](https://libgit2.org/docs/reference/v1.9.1/config/git_configmap_t.html){: #git_configmap_t } | The kinds of **git_configmap** entry: **GIT_CONFIGMAP_FALSE** (0) and **GIT_CONFIGMAP_TRUE** (1) match any value that Git reads as false or true, **GIT_CONFIGMAP_INT32** (2) matches a number and gives that number, and **GIT_CONFIGMAP_STRING** (3) matches the text in **str_match**, in upper or lower case. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
