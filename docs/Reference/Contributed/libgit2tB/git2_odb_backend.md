---
title: git2_odb_backend
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_odb_backend
has_toc: false
---

# git2_odb_backend module
{: .no_toc }

The object database's built-in backends, for loose objects and for pack files, and the streams that read and write objects through a backend.

The declarations of libgit2's header `git2/odb_backend.h`. libgit2's reference documents each name in C, under [git2/odb_backend.h](https://libgit2.org/docs/reference/v1.9.1/odb_backend/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_odb_backend_loose**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_backend_loose.html){: #git_odb_backend_loose } | Creates a backend for the loose objects of the folder *objects_dir* and gives its address in *out*. *compression_level* is zlib's level, from 0 to 9, or -1 for the default, and a *do_fsync* other than 0 flushes each file it writes to disk. A *dir_mode* or *file_mode* of 0 keeps the default permissions. |
| [**git_odb_backend_one_pack**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_backend_one_pack.html){: #git_odb_backend_one_pack } | Creates a backend for one pack file, from the path of its `.idx` file, and gives its address in *out*. |
| [**git_odb_backend_pack**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_backend_pack.html){: #git_odb_backend_pack } | Creates a backend for the pack files of the folder *objects_dir* and gives its address in *out*. |

## Callbacks

| Name | Description |
|------|-------------|
| **git_odb_stream_finalize_write_cb**{: #git_odb_stream_finalize_write_cb } | The type of **git_odb_stream.finalize_write**: stores what was written to the stream as an object with the id *oid*. |
| **git_odb_stream_free_cb**{: #git_odb_stream_free_cb } | The type of **git_odb_stream.free**: frees the stream. |
| **git_odb_stream_read_cb**{: #git_odb_stream_read_cb } | The type of **git_odb_stream.read**: copies up to *len* bytes of the stream to *buffer*, and moves the stream past them. |
| **git_odb_stream_write_cb**{: #git_odb_stream_write_cb } | The type of **git_odb_stream.write**: adds the *len* bytes at *buffer* to the stream. |
| **git_odb_writepack_append_cb**{: #git_odb_writepack_append_cb } | The type of **git_odb_writepack.append**: adds the *size* bytes of pack data at *data*, and updates the progress in *stats*. |
| **git_odb_writepack_commit_cb**{: #git_odb_writepack_commit_cb } | The type of **git_odb_writepack.commit**: completes the pack, and updates the progress in *stats*. |
| **git_odb_writepack_free_cb**{: #git_odb_writepack_free_cb } | The type of **git_odb_writepack.free**: frees the stream. |

## Types

| Name | Description |
|------|-------------|
| [**git_odb_backend_loose_options**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_backend_loose_options.html){: #git_odb_backend_loose_options } | Options of a backend for loose objects: **version**, **flags** (**git_odb_backend_loose_flag_t** values), **compression_level**, **dir_mode**, **file_mode** and **oid_type**. No function the package declares takes it; libgit2's functions take one only when libgit2 is built with its experimental SHA-256 support. |
| [**git_odb_backend_pack_options**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_backend_pack_options.html){: #git_odb_backend_pack_options } | Options of a backend for pack files: **version** and **oid_type**, the kind of object id, 0 for the default. No function the package declares takes it; libgit2's functions take one only when libgit2 is built with its experimental SHA-256 support. |
| [**git_odb_stream**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_stream.html){: #git_odb_stream } | A stream that reads an object from a backend or writes one to it: **backend**, the backend's address; **mode**, a **git_odb_stream_t** value; **declared_size** and **received_bytes**, for an object being written; and **read**, **write**, **finalize_write** and **free**, the functions the backend supplies. |
| [**git_odb_writepack**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_writepack.html){: #git_odb_writepack } | A stream that writes a pack file to the object database: **backend**, the backend's address, and **append**, **commit** and **free**, the functions the backend supplies. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_odb_backend_loose_flag_t**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_backend_loose_flag_t.html){: #git_odb_backend_loose_flag_t } | The flags of **git_odb_backend_loose_options.flags**: **GIT_ODB_BACKEND_LOOSE_FSYNC** (1) flushes each file the backend writes to disk. |
| [**git_odb_stream_t**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/git_odb_stream_t.html){: #git_odb_stream_t } | The modes of a **git_odb_stream**, in its **mode** field: **GIT_STREAM_RDONLY** (2) to read, **GIT_STREAM_WRONLY** (4) to write, and **GIT_STREAM_RW** (6) for both. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_ODB_BACKEND_LOOSE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/GIT_ODB_BACKEND_LOOSE_OPTIONS_VERSION.html){: #GIT_ODB_BACKEND_LOOSE_OPTIONS_VERSION } | `1` | The version of **git_odb_backend_loose_options** that the package declares, for its **version** field. |
| [**GIT_ODB_BACKEND_PACK_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/odb_backend/GIT_ODB_BACKEND_PACK_OPTIONS_VERSION.html){: #GIT_ODB_BACKEND_PACK_OPTIONS_VERSION } | `1` | The version of **git_odb_backend_pack_options** that the package declares, for its **version** field. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
