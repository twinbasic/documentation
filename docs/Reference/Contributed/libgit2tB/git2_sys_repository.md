---
title: git2_sys_repository
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_repository
has_toc: false
---

# git2_sys_repository module
{: .no_toc }

Making a repository with no backends, and setting the object database, reference database, configuration and index that a repository uses.

The declarations of libgit2's header `git2/sys/repository.h`. libgit2's reference documents each name in C, under [git2/sys/repository.h](https://libgit2.org/docs/reference/v1.9.1/sys/repository/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_repository__cleanup**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository__cleanup.html){: #git_repository__cleanup } | Frees the memory and the objects that a repository holds, and leaves it empty. **git_repository_free** does it too. |
| [**git_repository_new**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_new.html){: #git_repository_new } | Gives in *out* a new **git_repository** with no object database, configuration or folder, freed with **git_repository_free**: a program gives it the ones it makes with **git_repository_set_odb** and **git_repository_set_config**. |
| [**git_repository_reinit_filesystem**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_reinit_filesystem.html){: #git_repository_reinit_filesystem } | Sets again the settings that depend on the file system the repository is on, such as `core.ignorecase` and `core.filemode`, after the repository is moved. A *recurse_submodules* other than 0 does it in the submodules too. |
| [**git_repository_set_bare**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_set_bare.html){: #git_repository_set_bare } | Makes a repository bare: sets `core.bare` to true and removes `core.worktree`. The repository no longer has a working folder, but the folder's files stay on disk. It keeps the index, which **git_repository_set_index** with 0 removes. |
| [**git_repository_set_config**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_set_config.html){: #git_repository_set_config } | Sets the configuration that the repository uses. The repository keeps its own reference, so the program still frees *config* with **git_config_free**. |
| [**git_repository_set_index**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_set_index.html){: #git_repository_set_index } | Sets the index that the repository uses. The repository keeps its own reference, so the program still frees *index* with **git_index_free**. |
| [**git_repository_set_odb**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_set_odb.html){: #git_repository_set_odb } | Sets the object database that the repository uses. The repository keeps its own reference, so the program still frees *odb* with **git_odb_free**. |
| [**git_repository_set_refdb**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_set_refdb.html){: #git_repository_set_refdb } | Sets the reference database that the repository uses. The repository keeps its own reference, so the program still frees *refdb* with **git_refdb_free**. |
| [**git_repository_submodule_cache_all**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_submodule_cache_all.html){: #git_repository_submodule_cache_all } | Loads every submodule of the repository and keeps them, so that **git_submodule_lookup** does not read them again for each one. |
| [**git_repository_submodule_cache_clear**](https://libgit2.org/docs/reference/v1.9.1/sys/repository/git_repository_submodule_cache_clear.html){: #git_repository_submodule_cache_clear } | Frees the submodules that **git_repository_submodule_cache_all** keeps. Changes to the configuration, the working folder, the index or HEAD can make them out of date. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
