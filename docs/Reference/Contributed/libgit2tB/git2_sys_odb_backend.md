---
title: git2_sys_odb_backend
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_odb_backend
has_toc: false
---

# git2_sys_odb_backend module
{: .no_toc }

Custom object database backends: the structure a program fills to store Git objects its own way, and the functions that initialize it and allocate the data of its objects.

The declarations of libgit2's header `git2/sys/odb_backend.h`. libgit2's reference documents each name in C, under [git2/sys/odb_backend.h](https://libgit2.org/docs/reference/v1.9.1/sys/odb_backend/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_odb_backend_data_alloc**](https://libgit2.org/docs/reference/v1.9.1/sys/odb_backend/git_odb_backend_data_alloc.html){: #git_odb_backend_data_alloc } | Allocates *len* bytes for the data of an object that a custom backend's **read** or **read_prefix** returns to libgit2, which frees the memory later. Returns the address of the memory, or 0 when there is not enough memory. |
| [**git_odb_backend_data_free**](https://libgit2.org/docs/reference/v1.9.1/sys/odb_backend/git_odb_backend_data_free.html){: #git_odb_backend_data_free } | Frees memory from **git_odb_backend_data_alloc** that the backend does not return to libgit2, after an error for example. |
| [**git_odb_backend_malloc**](https://libgit2.org/docs/reference/v1.9.1/sys/odb_backend/git_odb_backend_malloc.html){: #git_odb_backend_malloc } | Deprecated: an older name of **git_odb_backend_data_alloc**, which does the same. |
| [**git_odb_init_backend**](https://libgit2.org/docs/reference/v1.9.1/sys/odb_backend/git_odb_init_backend.html){: #git_odb_init_backend } | Fills a **git_odb_backend** with its default values; *version* is **GIT_ODB_BACKEND_VERSION**. |

## Callbacks

| Name | Description |
|------|-------------|
| **git_odb_backend_exists_cb**{: #git_odb_backend_exists_cb } | The type of **git_odb_backend.exists**: returns a value other than 0 when the backend has the object of the given id, and 0 when it does not. |
| **git_odb_backend_exists_prefix_cb**{: #git_odb_backend_exists_prefix_cb } | The type of **git_odb_backend.exists_prefix**: finds the one object whose id starts with the first *arg4* hexadecimal digits of the given id, and gives its full id in its first argument. |
| **git_odb_backend_foreach_cb**{: #git_odb_backend_foreach_cb } | The type of **git_odb_backend.foreach**: calls *cb*, a **git_odb_foreach_cb**, with *payload* for each object of the backend. |
| **git_odb_backend_free_cb**{: #git_odb_backend_free_cb } | The type of **git_odb_backend.free**: frees the backend, its **git_odb_backend** structure included. |
| **git_odb_backend_freshen_cb**{: #git_odb_backend_freshen_cb } | The type of **git_odb_backend.freshen**: updates the time an object was last used, when a write finds the object already stored. It returns 0 when the object exists and was updated, and a value other than 0 otherwise. |
| **git_odb_backend_read_cb**{: #git_odb_backend_read_cb } | The type of **git_odb_backend.read**: reads the object of the given id, and gives in its first three arguments the address of the object's data, allocated with **git_odb_backend_data_alloc**, its size, and its **git_object_t** type. |
| **git_odb_backend_read_header_cb**{: #git_odb_backend_read_header_cb } | The type of **git_odb_backend.read_header**: gives in its first two arguments the size and the **git_object_t** type of the object of the given id, without reading its data. |
| **git_odb_backend_read_prefix_cb**{: #git_odb_backend_read_prefix_cb } | The type of **git_odb_backend.read_prefix**: reads the one object whose id starts with the first *arg7* hexadecimal digits of the given id, and gives in its first four arguments its full id, the address of its data, allocated with **git_odb_backend_data_alloc**, its size and its type. |
| **git_odb_backend_readstream_cb**{: #git_odb_backend_readstream_cb } | The type of **git_odb_backend.readstream**: gives in its first argument the address of a new **git_odb_stream** that reads the object of the given id, and in the next two the object's size and type. |
| **git_odb_backend_refresh_cb**{: #git_odb_backend_refresh_cb } | The type of **git_odb_backend.refresh**: brings what the backend knows up to date with its store. **git_odb_refresh** calls it, and libgit2 also calls it when a lookup fails. |
| **git_odb_backend_write_cb**{: #git_odb_backend_write_cb } | The type of **git_odb_backend.write**: stores an object, given its id, the address and size of its data, and its **git_object_t** type. |
| **git_odb_backend_writemidx_cb**{: #git_odb_backend_writemidx_cb } | The type of **git_odb_backend.writemidx**: writes a `multi-pack-index` file, which indexes the objects of all the backend's pack files. |
| **git_odb_backend_writepack_cb**{: #git_odb_backend_writepack_cb } | The type of **git_odb_backend.writepack**: gives in its first argument the address of a new **git_odb_writepack** that writes a pack file into the backend, and reports its progress to *progress_cb* with *progress_payload*. |
| **git_odb_backend_writestream_cb**{: #git_odb_backend_writestream_cb } | The type of **git_odb_backend.writestream**: gives in its first argument the address of a new **git_odb_stream** that writes an object of the given size and type. |

## Types

| Name | Description |
|------|-------------|
| [**git_odb_backend**](https://libgit2.org/docs/reference/v1.9.1/sys/odb_backend/git_odb_backend.html){: #git_odb_backend } | An object database backend: the structure that a custom backend fills with its functions, such as **read**, **write**, **exists** and **free**, to store objects its own way. **odb** is the object database that the backend belongs to. Fill it with **git_odb_init_backend**. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_ODB_BACKEND_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/odb_backend/GIT_ODB_BACKEND_VERSION.html){: #GIT_ODB_BACKEND_VERSION } | `1` | The version of **git_odb_backend**, to give **git_odb_init_backend**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
