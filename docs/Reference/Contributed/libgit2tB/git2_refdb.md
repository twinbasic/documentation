---
title: git2_refdb
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_refdb
has_toc: false
---

# git2_refdb module
{: .no_toc }

Creating, opening, compressing and freeing the reference database of a repository, the store that holds its references.

The declarations of libgit2's header `git2/refdb.h`. libgit2's reference documents each name in C, under [git2/refdb.h](https://libgit2.org/docs/reference/v1.9.1/refdb/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_refdb_compress**](https://libgit2.org/docs/reference/v1.9.1/refdb/git_refdb_compress.html){: #git_refdb_compress } | Asks the backend of a reference database to compress its references, in the way the backend defines. The default backend writes every loose reference into the packed references. |
| [**git_refdb_free**](https://libgit2.org/docs/reference/v1.9.1/refdb/git_refdb_free.html){: #git_refdb_free } | Frees a **git_refdb**. |
| [**git_refdb_new**](https://libgit2.org/docs/reference/v1.9.1/refdb/git_refdb_new.html){: #git_refdb_new } | Gives in *out* a new **git_refdb** of the repository with no backend, freed with **git_refdb_free**. The database can be read and written only after **git_refdb_set_backend** gives it a backend. |
| [**git_refdb_open**](https://libgit2.org/docs/reference/v1.9.1/refdb/git_refdb_open.html){: #git_refdb_open } | Gives in *out* a new **git_refdb** of the repository with its default backend, which reads and writes the loose and packed references in the repository's folder; freed with **git_refdb_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
